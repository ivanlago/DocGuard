import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { passkeyCredentials, sessions, users } from "../../../db/schema";
import { POST } from "./route";

const client = new PGlite();
const db = drizzle(client);
const origin = "http://localhost:3000";
const mock = vi.hoisted(() => ({
  verifyRegistration: vi.fn(),
  verifyAuthentication: vi.fn(),
  verified: vi.fn(),
  token: vi.fn(),
  session: vi.fn(),
}));

vi.mock("../../../db/client", () => ({ getDatabase: () => db }));
vi.mock("../../../services/passkey-config", () => ({ passkeyOrigin: () => new URL(origin) }));
vi.mock("../../../auth", () => ({ sessionCookieName: () => "authjs.session-token", sessionLifetime: 604800 }));
vi.mock("../../workspace/session", () => ({
  currentSessionToken: mock.token,
  readEmailSession: mock.session,
  verifiedWorkspaceSession: mock.verified,
}));
vi.mock("@simplewebauthn/server", async (importOriginal) => ({
  ...await importOriginal<typeof import("@simplewebauthn/server")>(),
  verifyAuthenticationResponse: mock.verifyAuthentication,
  verifyRegistrationResponse: mock.verifyRegistration,
}));

let userId: string;
const sessionToken = "existing-session";
const credentialId = "VEVTVA";
const expires = new Date(Date.now() + 3600000);

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const [user] = await db.insert(users).values({ email: "passkey@example.test", emailVerified: new Date() }).returning();
  userId = user.id;
  await db.insert(sessions).values({ sessionToken, userId, expires, mfaVerifiedAt: new Date() });
  mock.session.mockResolvedValue({ user: { id: userId, email: user.email } });
  mock.token.mockResolvedValue(sessionToken);
}, 30000);

afterAll(() => client.close());

function post(action: string, cookie = "", response?: object, requestOrigin = origin) {
  return POST(new NextRequest(origin + "/api/passkeys", {
    method: "POST",
    headers: { origin: requestOrigin, cookie, "content-type": "application/json" },
    body: JSON.stringify({ action, response }),
  }));
}

function ticket(response: Awaited<ReturnType<typeof post>>) {
  return response.headers.getSetCookie()[0].split(";")[0];
}

describe("entrada por passkey", () => {
  it("recusa origens externas e cadastro sem segundo fator", async () => {
    expect((await post("authentication-options", "", undefined, "https://example.test")).status).toBe(403);
    mock.verified.mockResolvedValue(false);
    expect((await post("registration-options")).status).toBe(403);
  });

  it("vincula o desafio à sessão que iniciou o cadastro", async () => {
    mock.verified.mockResolvedValue(true);
    mock.verifyRegistration.mockResolvedValue({
      verified: true, registrationInfo: { credential: { id: credentialId, publicKey: new Uint8Array([1, 2]), counter: 0 } },
    });
    const options = await post("registration-options");
    expect((await options.json()).authenticatorSelection).toMatchObject({ residentKey: "required", userVerification: "required" });
    const cookie = ticket(options);
    mock.token.mockResolvedValueOnce("different-session");
    expect((await post("register", cookie, { id: credentialId })).status).toBe(400);
    expect((await post("register", cookie, { id: credentialId })).status).toBe(200);
    expect(await db.$count(passkeyCredentials)).toBe(1);
    expect((await post("register", cookie, { id: credentialId })).status).toBe(400);
  });

  it("abre sessão com MFA após verificar a passkey e bloqueia reutilização do desafio", async () => {
    mock.verifyAuthentication.mockResolvedValue({ verified: false });
    const assertion = { id: credentialId, response: { userHandle: Buffer.from(userId).toString("base64url") } };
    const rejected = ticket(await post("authentication-options"));
    expect((await post("authenticate", rejected, assertion)).status).toBe(401);
    expect(await db.$count(sessions)).toBe(1);

    mock.verifyAuthentication.mockResolvedValue({ verified: true, authenticationInfo: { newCounter: 1 } });
    const cookie = ticket(await post("authentication-options"));
    const [first, second] = await Promise.all([post("authenticate", cookie, assertion), post("authenticate", cookie, assertion)]);
    expect([first.status, second.status].sort()).toEqual([200, 400]);
    const [session] = (await db.select().from(sessions)).filter((row) => row.sessionToken !== sessionToken);
    expect(session).toMatchObject({ userId, mfaVerifiedAt: expect.any(Date) });
    expect((first.ok ? first : second).cookies.get("authjs.session-token")?.value).toBe(session.sessionToken);
    expect((await db.select().from(passkeyCredentials))[0].counter).toBe(1);
  });
});
