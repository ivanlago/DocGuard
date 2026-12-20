import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, isNotNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { emailAccessCodes, sessions, userPasswords, users } from "../db/schema";
import { reserveLoginEmail, reservePasswordAttempt } from "./auth-email-limit";
import { logger } from "./logger";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

export type EmailAccessPurpose = typeof emailAccessCodes.$inferInsert.purpose;
export const codeLifetimeSeconds = 600;
export const loginEmail = z.string().trim().normalize("NFKC").toLowerCase().pipe(z.email().max(254));
export const newPassword = z.string().min(15).max(128);
const derive = promisify(scrypt);
const maxAttempts = 5;

export function emailCodeEnabled() {
  return process.env.EMAIL_CODE_ENABLED === "true";
}

function codeDigest(id: string, code: string, secret: string) {
  return createHmac("sha256", secret).update("expirion-email-code:" + id + ":" + code).digest();
}

export async function issueEmailCode<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, email: string, purpose: EmailAccessPurpose, secret: string,
  send: (email: string, code: string) => Promise<void>,
) {
  await reserveLoginEmail(db, email, secret);
  const [existing] = await db.select({ id: users.id }).from(users)
    .where(and(eq(users.email,email),isNotNull(users.emailVerified)));
  const id = randomBytes(32).toString("base64url");
  if (purpose === "cadastro" ? !!existing : !existing) return id;
  const code = String(randomInt(100_000_000)).padStart(8,"0");
  const now = new Date();
  await db.delete(emailAccessCodes).where(lte(emailAccessCodes.expiresAt,now));
  await db.insert(emailAccessCodes).values({
    id,email,purpose,digest:codeDigest(id,code,secret).toString("hex"),
    expiresAt:new Date(now.getTime()+codeLifetimeSeconds*1000),
  });
  try {
    await send(email,code);
    // Sem o e-mail no log: finalidade basta para diagnosticar o canal.
    logger.info("email.access_code_sent", { purpose });
  } catch (error) {
    await db.delete(emailAccessCodes).where(eq(emailAccessCodes.id,id));
    await logger.error("email.access_code_failed", { purpose, error });
    throw error;
  }
  return id;
}

async function passwordHash(password: string, salt: string) {
  return (await derive(password,salt,64) as Buffer);
}

async function createPasswordDigest(password: string) {
  const salt = randomBytes(24).toString("base64url");
  return salt + "." + (await passwordHash(newPassword.parse(password),salt)).toString("hex");
}

export async function redeemEmailCode<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, id: string, purpose: EmailAccessPurpose, code: string, secret: string,
  sessionLifetime: number, password?: string,
) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(id) || !/^\d{8}$/.test(code)) return null;
  return db.transaction(async tx => {
    const now = new Date();
    const scope = and(
      eq(emailAccessCodes.id,id),eq(emailAccessCodes.purpose,purpose),gt(emailAccessCodes.expiresAt,now),
    );
    if (purpose === "senha") {
      const [target] = await tx.select({email:emailAccessCodes.email}).from(emailAccessCodes).where(scope);
      if (!target) return null;
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"expirion-password:" + target.email})::bigint)`);
    }
    const [entry] = await tx.select().from(emailAccessCodes).where(scope).for("update");
    if (!entry || entry.attempts >= maxAttempts) return null;
    if (!timingSafeEqual(Buffer.from(entry.digest,"hex"),codeDigest(id,code,secret))) {
      await tx.update(emailAccessCodes).set({attempts:entry.attempts+1}).where(eq(emailAccessCodes.id,id));
      return null;
    }
    await tx.delete(emailAccessCodes).where(eq(emailAccessCodes.id,id));
    const [user] = purpose === "cadastro"
      ? await tx.insert(users).values({email:entry.email,emailVerified:now}).onConflictDoNothing().returning({id:users.id})
      : await tx.select({id:users.id}).from(users).where(and(eq(users.email,entry.email),isNotNull(users.emailVerified))).for("update");
    if (!user) return null;
    if (purpose === "senha") {
      const digest = await createPasswordDigest(password ?? "");
      await tx.insert(userPasswords).values({userId:user.id,digest,updatedAt:now})
        .onConflictDoUpdate({target:userPasswords.userId,set:{digest,updatedAt:now}});
      await tx.delete(sessions).where(eq(sessions.userId,user.id));
      await tx.delete(emailAccessCodes).where(and(eq(emailAccessCodes.email,entry.email),eq(emailAccessCodes.purpose,"senha")));
    }
    return createSession(tx,user.id,sessionLifetime,now);
  });
}

export async function enterWithPassword<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, email: string, password: string, secret: string, sessionLifetime: number,
) {
  await reservePasswordAttempt(db,email,secret);
  return db.transaction(async tx => {
    const [user] = await tx.select({id:users.id}).from(users)
      .where(and(eq(users.email,email),isNotNull(users.emailVerified))).for("update");
    const [row] = user ? await tx.select().from(userPasswords).where(eq(userPasswords.userId,user.id)) : [];
    const [salt,hash] = (row?.digest ?? "AAAA.").split(".");
    const derived = await passwordHash(newPassword.parse(password),salt);
    if (!user || !hash || !timingSafeEqual(derived,Buffer.from(hash,"hex"))) return null;
    return createSession(tx,user.id,sessionLifetime,new Date());
  });
}

async function createSession<T extends PgQueryResultHKT>(db: PgDatabase<T>, userId: string, maxAge: number, now: Date) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({sessionToken:token,userId,expires:new Date(now.getTime()+maxAge*1000)});
  return token;
}
