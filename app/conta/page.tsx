import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { signIn } from "../../auth";
import { getDatabase } from "../../db/client";
import { accounts } from "../../db/schema";
import { googleLinkCookie, googleLinkLifetime, googleLinkProof, googleLoginAvailable } from "../../services/google-login";
import { currentSessionToken, requireSession } from "../workspace/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Minha conta", robots: { index: false, follow: false } };

async function linkGoogle() {
  "use server";
  if (!googleLoginAvailable()) notFound();
  await requireSession();
  const token = await currentSessionToken();
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret) notFound();
  const secure = new URL(process.env.AUTH_URL!).protocol === "https:";
  const expires = Date.now() + googleLinkLifetime * 1000;
  (await cookies()).set(googleLinkCookie, googleLinkProof(token, secret, expires), {
    httpOnly: true, secure, sameSite: "lax", path: "/api/auth/callback/google", maxAge: googleLinkLifetime,
  });
  await signIn("google", { redirectTo: "/conta" });
}

export default async function AccountPage() {
  if (!googleLoginAvailable()) notFound();
  const {user} = await requireSession();
  const [linked] = await getDatabase().select({id:accounts.providerAccountId}).from(accounts)
    .where(and(eq(accounts.userId, user.id), eq(accounts.provider, "google"))).limit(1);
  return <main className="wrap section"><div className="card access">
    <Link href="/workspace">← Voltar ao Expirion</Link>
    <h1>Minha conta</h1>
    {linked ? <p>Conta Google vinculada. Na próxima vez, você pode escolher <strong>Continuar com Google</strong>.</p> : <>
      <p>Vincule a conta Google que usa <strong>{user.email}</strong> para entrar na sua conta do Expirion.</p>
      <form action={linkGoogle}><button className="button" type="submit">Vincular Google</button></form>
    </>}
  </div></main>;
}
