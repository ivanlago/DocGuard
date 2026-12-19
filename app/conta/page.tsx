import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { signIn } from "../../auth";
import { getDatabase } from "../../db/client";
import { accounts } from "../../db/schema";
import { googleLinkCookie, googleLinkLifetime, googleLinkProof } from "../../services/google-login";
import { enabledSocialProviders, isSocialProvider, socialCredentials, socialProviders, type SocialProvider } from "../../services/social-login";
import { currentSessionToken, requireSession } from "../workspace/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Minha conta", robots: { index: false, follow: false } };

async function linkProvider(provider: SocialProvider) {
  "use server";
  if (!isSocialProvider(provider) || !socialCredentials(provider)) notFound();
  await requireSession();
  const token = await currentSessionToken();
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret) notFound();
  const secure = new URL(process.env.AUTH_URL!).protocol === "https:";
  const expires = Date.now() + googleLinkLifetime * 1000;
  (await cookies()).set(googleLinkCookie + "-" + provider, googleLinkProof(token, secret, expires, provider), {
    httpOnly: true, secure, sameSite: "lax", path: "/api/auth/callback/" + provider, maxAge: googleLinkLifetime,
  });
  await signIn(provider, { redirectTo: "/conta" });
}

export default async function AccountPage() {
  const providers = enabledSocialProviders();
  if (!providers.length) notFound();
  const {user} = await requireSession();
  const linked = new Set((await getDatabase().select({provider:accounts.provider}).from(accounts)
    .where(eq(accounts.userId, user.id))).map(account => account.provider));
  return <main className="wrap section"><div className="card access">
    <Link href="/workspace">← Voltar ao Expirion</Link>
    <h1>Minha conta</h1>
    <p>Vincule os serviços que você quer usar para entrar no Expirion.</p>
    {providers.map(provider => {
      const {label} = socialProviders[provider];
      return <section key={provider} className="mfa-step">
        <h2>{label}</h2>
        {linked.has(provider) ? <p>Conta vinculada.</p> : <>
          {provider === "google" && <p>Selecione a conta Google que usa <strong>{user.email}</strong>.</p>}
          <form action={linkProvider.bind(null, provider)}><button className="button" type="submit">Vincular {label}</button></form>
        </>}
      </section>;
    })}
  </div></main>;
}
