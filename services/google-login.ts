import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, isNotNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { accounts, users } from "../db/schema";
import type { SocialProvider } from "./social-login";

export const googleLinkCookie = "expirion-google-link";
export const googleLinkLifetime = 600;

export function verifiedGmailAddress(profile: Record<string,unknown> | undefined, subject: string) {
  if (!subject || profile?.sub !== subject || profile.email_verified !== true || typeof profile.email !== "string") return null;
  const email = profile.email.trim().toLowerCase();
  return /^[^@\s]+@gmail\.com$/.test(email) ? email : null;
}

export function linkVerifiedGmail<T extends PgQueryResultHKT>(db:PgDatabase<T>,email:string,subject:string) {
  return db.transaction(async tx => {
    const [user] = await tx.select({id:users.id}).from(users)
      .where(and(eq(users.email,email),isNotNull(users.emailVerified))).for("update");
    if (!user) return false;
    const sameSubject = and(eq(accounts.provider,"google"),eq(accounts.providerAccountId,subject));
    const existing = await tx.select({subject:accounts.providerAccountId}).from(accounts)
      .where(and(eq(accounts.provider,"google"),eq(accounts.userId,user.id)));
    if (existing.length) return existing.some(account => account.subject === subject);
    await tx.insert(accounts).values({userId:user.id,provider:"google",providerAccountId:subject,type:"oidc"}).onConflictDoNothing();
    const [link] = await tx.select({userId:accounts.userId}).from(accounts).where(sameSubject);
    return link?.userId === user.id;
  });
}

export function googleLinkProof(sessionToken: string, secret: string, expires: number, provider: SocialProvider = "google") {
  const signature = createHmac("sha256", secret).update(`expirion:oauth-link:v2:${provider}:${expires}:${sessionToken}`).digest("hex");
  return expires + "." + signature;
}

export function validGoogleLink(proof: string | undefined, sessionToken: string, secret: string, now = Date.now(), provider: SocialProvider = "google") {
  if (!proof || !/^\d{13}\.[a-f0-9]{64}$/.test(proof)) return false;
  const expires = Number(proof.slice(0, 13));
  return expires > now && expires <= now + googleLinkLifetime * 1000
    && timingSafeEqual(Buffer.from(proof), Buffer.from(googleLinkProof(sessionToken, secret, expires, provider)));
}
