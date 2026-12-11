import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lte } from "drizzle-orm";
import { getDatabase } from "../db/client";
import { passkeyChallenges } from "../db/schema";

export const challengeLifetime = 300;
type Purpose = typeof passkeyChallenges.$inferInsert.purpose;

function hashSession(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueChallenge(purpose: Purpose, challenge: string, sessionToken?: string) {
  const db = getDatabase();
  const now = new Date();
  const id = randomBytes(32).toString("base64url");
  await db.delete(passkeyChallenges).where(lte(passkeyChallenges.expires, now));
  await db.insert(passkeyChallenges).values({
    id, purpose, challenge,
    expires: new Date(now.getTime() + challengeLifetime * 1000),
    sessionTokenHash: sessionToken ? hashSession(sessionToken) : null,
  });
  return id;
}

export async function consumeChallenge(id: string, purpose: Purpose, sessionToken?: string) {
  const [entry] = await getDatabase().delete(passkeyChallenges).where(and(
    eq(passkeyChallenges.id, id),
    eq(passkeyChallenges.purpose, purpose),
    gt(passkeyChallenges.expires, new Date()),
    sessionToken ? eq(passkeyChallenges.sessionTokenHash, hashSession(sessionToken)) : isNull(passkeyChallenges.sessionTokenHash),
  )).returning({ challenge: passkeyChallenges.challenge });
  return entry?.challenge;
}
