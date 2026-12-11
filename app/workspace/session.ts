import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth, authAvailable, signOut } from "../../auth";
import { getDatabase } from "../../db/client";
import { readMfaSession } from "../../services/mfa";
import { registrationPath } from "../../domain/commercial-plans";

export function mfaRequired() {
  return process.env.MFA_REQUIRED === "true";
}

export async function readEmailSession() {
  if (!authAvailable()) return null;
  const session = await auth();
  return session?.user.id ? session : null;
}

export async function currentSessionToken() {
  const secure = new URL(process.env.AUTH_URL!).protocol === "https:";
  return (await cookies()).get((secure ? "__Secure-" : "") + "authjs.session-token")?.value ?? "";
}

export async function verifiedWorkspaceSession(userId: string) {
  if (!mfaRequired()) return true;
  const token = await currentSessionToken();
  return token !== "" && readMfaSession(getDatabase(), userId, token);
}

export async function requireSession(planId?: string) {
  const session = await readEmailSession();
  if (!session) redirect("/login");
  if (!(await verifiedWorkspaceSession(session.user.id))) redirect(registrationPath("/mfa", planId));
  return session;
}

export async function logout() {
  "use server";
  if (!(await readEmailSession())) redirect("/login");
  await signOut({ redirectTo: "/" });
}
