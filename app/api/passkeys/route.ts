import { randomBytes } from "node:crypto";
import { and, eq, gt, isNotNull } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { sessionCookieName, sessionLifetime } from "../../../auth";
import { getDatabase } from "../../../db/client";
import { passkeyCredentials, sessions, users } from "../../../db/schema";
import { passkeyOrigin } from "../../../services/passkey-config";
import { challengeLifetime, consumeChallenge, issueChallenge } from "../../../services/passkeys";
import { currentSessionToken, readEmailSession, verifiedWorkspaceSession } from "../../workspace/session";

function json(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function rejected(status: number) {
  return json({ ok: false }, status);
}

function userHandle(userId: string) {
  return Buffer.from(userId, "utf8");
}

async function readBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 32768) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
    action?: unknown;
    response?: RegistrationResponseJSON | AuthenticationResponseJSON;
  } | null;
}

export async function POST(request: NextRequest) {
  const origin = passkeyOrigin();
  if (!origin) return rejected(404);
  if (request.headers.get("origin") !== origin.origin) return rejected(403);
  const body = await readBody(request).catch(() => null);
  const action = body?.action;
  const registration = action === "registration-options" || action === "register";
  const options = action === "registration-options" || action === "authentication-options";
  if (!registration && action !== "authentication-options" && action !== "authenticate") return rejected(400);

  const db = getDatabase();
  const secure = origin.protocol === "https:";
  const purpose = registration ? "registration" : "authentication";
  const cookieName = (secure ? "__Host-" : "") + "docguard-passkey-" + purpose;
  const cookie = { httpOnly: true, secure, path: "/", sameSite: "strict" } as const;
  const rpID = origin.hostname;
  const session = registration ? await readEmailSession() : null;
  const token = session ? await currentSessionToken() : undefined;
  if (registration && (!session?.user.email || !token || !(await verifiedWorkspaceSession(session.user.id)))) {
    return rejected(403);
  }

  if (options) {
    const previous = request.cookies.get(cookieName)?.value;
    if (previous) await consumeChallenge(previous, purpose, token);
    const optionsJSON = session?.user.email
      ? await generateRegistrationOptions({
          rpName: "Expirion", rpID, userName: session.user.email,
          userID: new Uint8Array(userHandle(session.user.id)),
          attestationType: "none",
          authenticatorSelection: { residentKey: "required", userVerification: "required" },
          excludeCredentials: await db.select({ id: passkeyCredentials.id }).from(passkeyCredentials)
            .where(eq(passkeyCredentials.userId, session.user.id)),
        })
      : await generateAuthenticationOptions({ rpID, userVerification: "required" });
    const ticket = await issueChallenge(purpose, optionsJSON.challenge, token);
    const response = json(optionsJSON);
    response.cookies.set(cookieName, ticket, { ...cookie, maxAge: challengeLifetime });
    return response;
  }

  const assertion = body?.response;
  if (typeof assertion?.id !== "string" || assertion.id.length > 2048) return rejected(400);
  const ticket = request.cookies.get(cookieName)?.value;
  if (!ticket) return rejected(400);
  const challenge = await consumeChallenge(ticket, purpose, token);
  if (!challenge) return rejected(400);
  const expected = {
    expectedChallenge: challenge, expectedOrigin: origin.origin, expectedRPID: rpID, requireUserVerification: true,
  };
  const success = json({ ok: true });
  success.cookies.set(cookieName, "", { ...cookie, maxAge: 0 });

  if (session && token) {
    const result = await verifyRegistrationResponse({
      ...expected, response: assertion as RegistrationResponseJSON,
    }).catch(() => undefined);
    if (!result?.verified || !result.registrationInfo) return rejected(401);
    const { id, publicKey, counter } = result.registrationInfo.credential;
    const inserted = await db.transaction(async (tx) => {
      const [active] = await tx.select({ token: sessions.sessionToken }).from(sessions).where(and(
        eq(sessions.sessionToken, token), eq(sessions.userId, session.user.id),
        gt(sessions.expires, new Date()), isNotNull(sessions.mfaVerifiedAt),
      )).for("update");
      if (!active) return [];
      return tx.insert(passkeyCredentials).values({
        id, userId: session.user.id, publicKey: Buffer.from(publicKey).toString("base64url"), counter,
      }).onConflictDoNothing().returning({ id: passkeyCredentials.id });
    });
    return inserted.length ? success : rejected(409);
  }

  const credentialResponse = assertion as AuthenticationResponseJSON;
  const newSession = await db.transaction(async (tx) => {
    const [stored] = await tx.select({ credential: passkeyCredentials }).from(passkeyCredentials)
      .innerJoin(users, and(eq(users.id, passkeyCredentials.userId), isNotNull(users.emailVerified)))
      .where(eq(passkeyCredentials.id, assertion.id)).for("update", { of: passkeyCredentials });
    if (!stored) return null;
    const { id, userId, publicKey, counter } = stored.credential;
    if (credentialResponse.response?.userHandle !== userHandle(userId).toString("base64url")) return null;
    const result = await verifyAuthenticationResponse({
      ...expected, response: credentialResponse,
      credential: { id, counter, publicKey: new Uint8Array(Buffer.from(publicKey, "base64url")) },
    }).catch(() => undefined);
    if (!result?.verified) return null;
    const now = new Date();
    const sessionToken = randomBytes(32).toString("base64url");
    await tx.update(passkeyCredentials).set({ counter: result.authenticationInfo.newCounter })
      .where(eq(passkeyCredentials.id, id));
    await tx.insert(sessions).values({
      sessionToken, userId, expires: new Date(now.getTime() + sessionLifetime * 1000), mfaVerifiedAt: now,
    });
    return sessionToken;
  });
  if (!newSession) return rejected(401);
  success.cookies.set(sessionCookieName(secure), newSession, { ...cookie, sameSite: "lax", maxAge: sessionLifetime });
  return success;
}
