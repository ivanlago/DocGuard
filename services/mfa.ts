import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Secret, TOTP } from "otpauth";
import { mfaCredentials, sessions } from "../db/schema";

function key(master: string) {
  return createHash("sha256").update("DocGuard MFA encryption\0" + master).digest();
}

function encrypt(secret: string, master: string, userId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(master), iv);
  cipher.setAAD(Buffer.from(userId));
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

function decrypt(encoded: string, master: string, userId: string) {
  const bytes = Buffer.from(encoded, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key(master), bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8");
}

function recoveryCodes(secret: string) {
  return Array.from({ length: 8 }, (_, index) => createHmac("sha256", secret)
    .update("DocGuard recovery " + index).digest("hex").slice(0, 16).toUpperCase());
}

function digest(code: string, master: string, userId: string) {
  return createHmac("sha256", master).update("DocGuard recovery\0" + userId + "\0" + code).digest("hex");
}

const sessionScope = (userId: string, token: string, now: Date) => and(
  eq(sessions.userId, userId), eq(sessions.sessionToken, token), gt(sessions.expires, now),
);

export async function readMfaSession<T extends PgQueryResultHKT>(db: PgDatabase<T>, userId: string, token: string) {
  const [session] = await db.select({ verified: sessions.mfaVerifiedAt }).from(sessions)
    .where(sessionScope(userId, token, new Date()));
  return !!session?.verified;
}

export async function beginMfa<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, userId: string, master: string, replacePending = false,
) {
  const secret = new Secret({ size: 20 }).base32;
  const values = {
    userId, encryptedSecret: encrypt(secret, master, userId),
    recoveryDigests: recoveryCodes(secret).map((code) => digest(code, master, userId)),
  };
  const insertion = db.insert(mfaCredentials).values(values);
  if (replacePending) {
    await insertion.onConflictDoUpdate({
      target: mfaCredentials.userId,
      set: { encryptedSecret: values.encryptedSecret, recoveryDigests: values.recoveryDigests },
      setWhere: isNull(mfaCredentials.confirmedAt),
    });
  } else {
    await insertion.onConflictDoNothing();
  }
}

export async function readMfaSetup<T extends PgQueryResultHKT>(db: PgDatabase<T>, userId: string, master: string) {
  const [row] = await db.select().from(mfaCredentials).where(eq(mfaCredentials.userId, userId));
  if (!row) return null;
  if (row.confirmedAt) return { confirmed: true as const };
  const secret = decrypt(row.encryptedSecret, master, userId);
  return { confirmed: false as const, secret, recoveryCodes: recoveryCodes(secret) };
}

export async function verifyMfa<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, userId: string, token: string, master: string, submitted: string, now = new Date(),
) {
  return db.transaction(async (tx) => {
    const [session] = await tx.select({ verified: sessions.mfaVerifiedAt }).from(sessions)
      .where(sessionScope(userId, token, now)).for("update");
    if (!session) return "invalid";
    if (session.verified) return "verified";
    const [row] = await tx.select().from(mfaCredentials).where(eq(mfaCredentials.userId, userId)).for("update");
    if (!row) return "invalid";

    const currentWindow = !!row.attemptsExpireAt && row.attemptsExpireAt > now;
    if (currentWindow && row.attemptCount >= 5) return "limited";
    const code = submitted.trim().replaceAll("-", "").toUpperCase();
    const secret = decrypt(row.encryptedSecret, master, userId);
    const timestamp = now.getTime();
    const delta = /^\d{6}$/.test(code) ? new TOTP({ secret }).validate({ token: code, timestamp, window: 1 }) : null;
    const period = delta === null ? -1 : Math.floor(timestamp / 30000) + delta;
    const hashed = Buffer.from(digest(code, master, userId), "hex");
    const recoveryIndex = row.confirmedAt && /^[0-9A-F]{16}$/.test(code)
      ? row.recoveryDigests.findIndex((value) => timingSafeEqual(Buffer.from(value, "hex"), hashed)) : -1;
    if (period <= row.lastPeriod && recoveryIndex < 0) {
      await tx.update(mfaCredentials).set({
        attemptCount: (currentWindow ? row.attemptCount : 0) + 1,
        attemptsExpireAt: currentWindow ? row.attemptsExpireAt : new Date(timestamp + 15 * 60_000),
      }).where(eq(mfaCredentials.userId, userId));
      return "invalid";
    }
    await tx.update(mfaCredentials).set({
      confirmedAt: row.confirmedAt ?? now,
      lastPeriod: Math.max(row.lastPeriod, period),
      recoveryDigests: row.recoveryDigests.filter((_, index) => index !== recoveryIndex),
      attemptCount: 0, attemptsExpireAt: null,
    }).where(eq(mfaCredentials.userId, userId));
    await tx.update(sessions).set({ mfaVerifiedAt: now }).where(sessionScope(userId, token, now));
    return "verified";
  });
}
