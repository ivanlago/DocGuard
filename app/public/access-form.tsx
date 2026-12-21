import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { authAvailable, signIn } from "../../auth";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { getAuthCopy } from "../../i18n/auth";
import { localizedPath, type Locale } from "../../i18n/locales";
import { passkeyOrigin } from "../../services/passkey-config";
import { PasskeyButton } from "../passkeys/passkey-button";
import { mfaRequired } from "../workspace/session";
import { enabledSocialProviders, isSocialProvider, socialCredentials, socialProviders, type SocialProvider } from "../../services/social-login";
import { emailCodeEnabled } from "../../services/email-access";
import { formatCopy } from "./landing-copy";
import { LanguageSelector } from "./language-selector";

const emailSchema = z.email().max(254);

async function continueWithProvider(locale: Locale, provider: SocialProvider, planId: string | undefined, returnTo: string | undefined) {
  "use server";
  if (!authAvailable() || !isSocialProvider(provider) || !socialCredentials(provider)) {
    redirect(localizedPath(locale, "/login") + (returnTo ? "?retorno=" + returnTo : ""));
  }
  await signIn(provider, { redirectTo: returnTo ?? registrationPath("/workspace", planId) });
}

async function requestAccess(locale: Locale, mode: "login" | "cadastro", planId: string | undefined, returnTo: string | undefined, formData: FormData) {
  "use server";
  const onError = (error: string) => localizedPath(locale, mode === "cadastro"
    ? registrationPath("/cadastro", planId, { error })
    : "/login?error=" + error) + (returnTo ? "&retorno=" + returnTo : "");
  if (!authAvailable()) redirect(onError("unavailable"));
  const raw = formData.get("email");
  const email = emailSchema.safeParse(typeof raw === "string" ? raw.trim().toLowerCase() : raw);
  if (!email.success) redirect(onError("invalid"));
  try {
    await signIn(mode === "cadastro" ? "resend-cadastro" : "resend", {
      email: email.data,
      redirectTo: returnTo ?? (mode === "cadastro" ? registrationPath("/workspace", planId) : "/workspace"),
    });
  } catch (error) {
    if (error instanceof AuthError) redirect(onError("send"));
    throw error;
  }
}

export function AccessForm({ mode, planId, error, returnTo, locale = "pt-BR" }: {
  mode: "login" | "cadastro"; planId?: string; error?: string; returnTo?: string; locale?: Locale;
}) {
  const copy = getAuthCopy(locale);
  const signup = mode === "cadastro";
  const plan = findCommercialPlan(planId);
  const providers = enabledSocialProviders().filter(provider => !signup || provider === "google");
  const codes = emailCodeEnabled();
  const accountNotLinked = error === "OAuthAccountNotLinked";
  // /codigo ainda não tem rota localizada: idioma via cookie de preferência.
  const codePath = (signup ? "/codigo?finalidade=cadastro" + (plan ? "&plano=" + plan.id : "") : "/codigo")
    + (returnTo ? (signup ? "&" : "?") + "retorno=" + returnTo : "");
  const selectorParams = new URLSearchParams();
  if (signup && plan) selectorParams.set("plano", plan.id);
  if (error) selectorParams.set("error", error);
  if (returnTo) selectorParams.set("retorno", returnTo);
  const selectorQuery = selectorParams.toString();
  const selectorPath = (signup ? "/cadastro" : "/login") + (selectorQuery ? "?" + selectorQuery : "");
  return <main className="wrap section"><div className="card access">
    <Link href={localizedPath(locale, signup && plan ? "/precos" : "/")}>← {signup && plan ? copy.access.viewPlans : copy.common.home}</Link>
    <h1>{signup ? copy.access.signupTitle : copy.access.loginTitle}</h1>
    {signup && <p>{providers.length ? copy.access.signupWithGoogle : copy.access.signupWithEmail}</p>}
    {signup && plan && <p className="access-plan">{copy.access.planInterestPrefix}<strong>{plan.name}</strong>{copy.access.planInterestSuffix}</p>}
    {authAvailable() ? <>
      {accountNotLinked && <div role="alert" className="mfa-step">
        <strong>{copy.access.notLinkedTitle}</strong>
        <p>{signup ? copy.access.notLinkedSignup : copy.access.notLinkedLogin}{copy.access.notLinkedAfterPrefix}<strong>{copy.access.accountName}</strong>{copy.access.notLinkedAfterSuffix}</p>
        {codes && <Link className="button" href={codePath}>
          {signup ? copy.access.createWithCode : copy.access.signInWithCode}
        </Link>}
      </div>}
      {providers.map(provider => <form key={provider} className="workspace-actions" action={continueWithProvider.bind(null, locale, provider, plan?.id, returnTo)}>
        <button className="button" type="submit">{formatCopy(copy.access.continueWith, { provider: socialProviders[provider].label })}</button>
      </form>)}
      {!signup && passkeyOrigin() && <section className="mfa-step">
        <p>{copy.access.passkeyPrompt}</p>
        <PasskeyButton returnTo={returnTo} labels={copy.passkeys.button} />
      </section>}
      {!signup && !codes && <p>{mfaRequired() ? copy.access.emailLinkMfa : copy.access.emailLink}</p>}
      {error && !accountNotLinked && <p role="alert">{error === "invalid"
        ? copy.access.invalidEmail
        : copy.access.accessFailed}</p>}
      {codes ? <div className="workspace-actions">
        {!accountNotLinked && <Link className="quiet-button" href={codePath}>{copy.access.receiveCode}</Link>}
        {!signup && <Link className="quiet-button" href={"/codigo?metodo=senha" + (returnTo ? "&retorno=" + returnTo : "")}>{copy.access.signInWithPassword}</Link>}
      </div> : <form action={requestAccess.bind(null, locale, mode, plan?.id, returnTo)} className="access-form">
        <label htmlFor="email">{copy.common.email}</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <button className="button" type="submit">{signup ? copy.access.sendSignupLink : copy.access.sendAccessLink}</button>
      </form>}
    </> : <><p>{copy.access.emailNotConfigured}</p><Link className="button" href={localizedPath(locale, "/demo")}>{copy.access.openDemo}</Link></>}
    {signup && <p className="muted">{copy.access.termsPrefix}<Link href="/termos">{copy.access.terms}</Link>{copy.access.termsMiddle}<Link href="/privacidade">{copy.access.privacy}</Link>{copy.access.termsSuffix}</p>}
    <p className="access-switch">{signup ? copy.access.alreadyHaveAccount : copy.access.noAccountYet}
      <Link href={localizedPath(locale, signup ? "/login" : "/cadastro") + (returnTo ? "?retorno=" + returnTo : "")}>{signup ? copy.common.signIn : copy.common.createAccount}</Link>
    </p>
    <LanguageSelector locale={locale} path={selectorPath} label={copy.common.languageLabel} />
  </div></main>;
}
