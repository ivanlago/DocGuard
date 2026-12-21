import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { signIn } from "../../auth";
import { getDatabase } from "../../db/client";
import { accounts } from "../../db/schema";
import { getAuthCopy } from "../../i18n/auth";
import { preferredLocale } from "../../i18n/server";
import { googleLinkCookie, googleLinkLifetime, googleLinkProof } from "../../services/google-login";
import { enabledSocialProviders, isSocialProvider, socialCredentials, socialProviders, type SocialProvider } from "../../services/social-login";
import { formatCopy } from "../public/landing-copy";
import { currentSessionToken, requireSession } from "../workspace/session";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).account.metaTitle, robots: { index: false, follow: false } };
}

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
  const [{user}, locale] = await Promise.all([requireSession(), preferredLocale()]);
  const copy = getAuthCopy(locale);
  const linked = new Set((await getDatabase().select({provider:accounts.provider}).from(accounts)
    .where(eq(accounts.userId, user.id))).map(account => account.provider));
  return <main className="wrap section"><div className="card access">
    <Link href="/workspace">← {copy.common.backToExpirion}</Link>
    <h1>{copy.account.title}</h1>
    <p>{copy.account.subtitle}</p>
    {providers.map(provider => {
      const {label} = socialProviders[provider];
      return <section key={provider} className="mfa-step">
        <h2>{label}</h2>
        {linked.has(provider) ? <p>{copy.account.linked}</p> : <>
          {provider === "google" && <p>{copy.account.selectGooglePrefix}<strong>{user.email}</strong>{copy.account.selectGoogleSuffix}</p>}
          <form action={linkProvider.bind(null, provider)}><button className="button" type="submit">{formatCopy(copy.account.linkProvider, { provider: label })}</button></form>
        </>}
      </section>;
    })}
  </div></main>;
}
