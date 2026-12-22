import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { authAvailable, sessionCookieName, sessionLifetime, signIn } from "../../auth";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { getAuthCopy } from "../../i18n/auth";
import { localizedPath, type Locale } from "../../i18n/locales";
import { EmailRateLimited } from "../../services/auth-email-limit";
import {
  codeLifetimeSeconds,
  emailCodeEnabled,
  enterWithPassword,
  issueEmailCode,
  loginEmail,
  newPassword,
} from "../../services/email-access";
import { logger } from "../../services/logger";
import { passkeyOrigin } from "../../services/passkey-config";
import { PasskeyButton } from "../passkeys/passkey-button";
import { mfaRequired } from "../workspace/session";
import { enabledSocialProviders, isSocialProvider, socialCredentials, type SocialProvider } from "../../services/social-login";
import { formatCopy } from "./landing-copy";
import { LanguageSelector } from "./language-selector";
import { AccessCredentials } from "./access-credentials";

const emailSchema = z.email().max(254);

function accessPath(locale: Locale, mode: "login" | "cadastro", planId: string | undefined, returnTo: string | undefined, error?: string) {
  const params = new URLSearchParams();
  const plan = findCommercialPlan(planId);
  if (plan) params.set("plano", plan.id);
  if (error) params.set("error", error);
  if (returnTo) params.set("retorno", returnTo);
  const query = params.toString();
  return localizedPath(locale, mode === "cadastro" ? "/cadastro" : "/login") + (query ? "?" + query : "");
}

async function continueWithProvider(locale: Locale, provider: SocialProvider, planId: string | undefined, returnTo: string | undefined) {
  "use server";
  if (!authAvailable() || !isSocialProvider(provider) || !socialCredentials(provider)) {
    redirect(accessPath(locale, "login", planId, returnTo));
  }
  await signIn(provider, { redirectTo: returnTo ?? registrationPath("/workspace", planId) });
}

async function requestAccess(locale: Locale, mode: "login" | "cadastro", planId: string | undefined, returnTo: string | undefined, formData: FormData) {
  "use server";
  const onError = (error: string) => accessPath(locale, mode, planId, returnTo, error);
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

function codeContext() {
  if (!authAvailable() || !emailCodeEnabled() || !process.env.AUTH_SECRET || !process.env.AUTH_URL) return null;
  return { secret: process.env.AUTH_SECRET, secure: new URL(process.env.AUTH_URL).protocol === "https:" };
}

/** Envia o código de acesso por e-mail e leva à tela de confirmação (/codigo). */
async function requestCode(locale: Locale, mode: "login" | "cadastro", planId: string | undefined, returnTo: string | undefined, formData: FormData) {
  "use server";
  const context = codeContext();
  if (!context) redirect(accessPath(locale, mode, planId, returnTo, "code-unavailable"));
  const email = loginEmail.safeParse(formData.get("email"));
  if (!email.success) redirect(accessPath(locale, mode, planId, returnTo, "invalid"));
  const copy = getAuthCopy(locale).code;
  let id: string;
  try {
    id = await issueEmailCode(getDatabase(), email.data, mode === "cadastro" ? "cadastro" : "login", context.secret, async (to, code) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM, to, subject: copy.emailSubject,
          text: formatCopy(copy.emailBody, { code }),
        }),
      });
      if (!response.ok) {
        await logger.error("email.access_code_provider_failed", { providerStatus: response.status });
        throw new Error("Falha no envio do código");
      }
    });
  } catch (error) {
    if (!(error instanceof EmailRateLimited)) {
      await logger.error("email.access_code_request_failed", { purpose: mode, error });
    }
    redirect(accessPath(locale, mode, planId, returnTo, "code-unavailable"));
  }
  (await cookies()).set((context.secure ? "__Host-" : "") + "expirion-email-code", id, {
    path: "/", httpOnly: true, secure: context.secure, sameSite: "lax", maxAge: codeLifetimeSeconds,
  });
  const params = new URLSearchParams({ finalidade: mode === "cadastro" ? "cadastro" : "login", etapa: "confirmar" });
  const plan = findCommercialPlan(planId);
  if (plan) params.set("plano", plan.id);
  if (returnTo) params.set("retorno", returnTo);
  redirect("/codigo?" + params.toString());
}

/** Login direto com e-mail e senha (mesma regra da tela /codigo?metodo=senha). */
async function signInWithPassword(locale: Locale, planId: string | undefined, returnTo: string | undefined, formData: FormData) {
  "use server";
  const context = codeContext();
  const onError = () => accessPath(locale, "login", planId, returnTo, "credentials");
  if (!context) redirect(onError());
  const email = loginEmail.safeParse(formData.get("email"));
  const password = newPassword.safeParse(formData.get("password"));
  if (!email.success || !password.success) redirect(onError());
  let token: string | null;
  try {
    token = await enterWithPassword(getDatabase(), email.data, password.data, context.secret, sessionLifetime);
  } catch (error) {
    if (!(error instanceof EmailRateLimited)) throw error;
    redirect(onError());
  }
  if (!token) redirect(onError());
  (await cookies()).set(sessionCookieName(context.secure), token, {
    path: "/", httpOnly: true, secure: context.secure, sameSite: "lax", maxAge: sessionLifetime,
  });
  redirect(returnTo ?? "/workspace");
}

function GoogleIcon() {
  return <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>;
}

function FacebookIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path fill="#1877F2" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3v-3.5h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" />
  </svg>;
}

function MicrosoftIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect x="2" y="2" width="9.5" height="9.5" fill="#f25022" />
    <rect x="12.5" y="2" width="9.5" height="9.5" fill="#7fba00" />
    <rect x="2" y="12.5" width="9.5" height="9.5" fill="#00a4ef" />
    <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#ffb900" />
  </svg>;
}

export function AccessForm({ mode, planId, error, returnTo, locale = "pt-BR" }: {
  mode: "login" | "cadastro"; planId?: string; error?: string; returnTo?: string; locale?: Locale;
}) {
  const copy = getAuthCopy(locale);
  const signup = mode === "cadastro";
  const plan = findCommercialPlan(planId);
  // Só o Google está ativo nesta tela; Facebook/Microsoft são espaço
  // reservado (desabilitados) até o Ivan confirmar a ativação.
  const googleEnabled = enabledSocialProviders().includes("google");
  const codes = emailCodeEnabled();
  const accountNotLinked = error === "OAuthAccountNotLinked";
  // /codigo ainda não tem rota localizada: idioma via cookie de preferência.
  const codePath = (signup ? "/codigo?finalidade=cadastro" + (plan ? "&plano=" + plan.id : "") : "/codigo")
    + (returnTo ? (signup ? "&" : "?") + "retorno=" + returnTo : "");
  const selectorParams = new URLSearchParams();
  if (plan) selectorParams.set("plano", plan.id);
  if (error) selectorParams.set("error", error);
  if (returnTo) selectorParams.set("retorno", returnTo);
  const selectorQuery = selectorParams.toString();
  const selectorPath = (signup ? "/cadastro" : "/login") + (selectorQuery ? "?" + selectorQuery : "");
  const errorMessage = error && !accountNotLinked
    ? error === "invalid"
      ? copy.access.invalidEmail
      : error === "credentials"
        ? copy.code.errors.credentials
        : error === "code-unavailable"
          ? copy.code.errors.unavailable
          : copy.access.accessFailed
    : undefined;
  const socialButton = (provider: "Facebook" | "Microsoft", icon: React.ReactNode) => (
    <button key={provider} type="button" className="auth-social" disabled aria-disabled="true"
      title={formatCopy(copy.access.continueWith, { provider }) + " — " + copy.access.comingSoon}>
      {icon}
      <span>{formatCopy(copy.access.continueWith, { provider })}</span>
      <span className="auth-soon">{copy.access.comingSoon}</span>
    </button>
  );
  return <main className="auth-page">
    <div className="auth-shell">
      <section className="auth-aside" aria-hidden="true">
        <span className="auth-brand auth-brand-light">
          <Image src="/brand/expirion-icon.png" width={40} height={40} alt="" />
          <span>Expir<span>ion</span></span>
        </span>
        <h2>{copy.access.asideTitle}</h2>
        <p>{copy.access.asideText}</p>
      </section>
      <div className="card access auth-card">
        <div className="auth-topbar">
          <Link className="auth-home" href={localizedPath(locale, signup && plan ? "/precos" : "/")}>← {signup && plan ? copy.access.viewPlans : copy.common.home}</Link>
          <LanguageSelector locale={locale} path={selectorPath} label={copy.common.languageLabel} />
        </div>
        <h1>{signup ? copy.access.signupTitle : copy.access.loginTitle}</h1>
        <nav className="auth-tabs" aria-label={copy.access.loginTitle}>
          <Link href={accessPath(locale, "login", plan?.id, returnTo)} aria-current={!signup ? "page" : undefined}>{copy.common.signIn}</Link>
          <Link href={accessPath(locale, "cadastro", plan?.id, returnTo)} aria-current={signup ? "page" : undefined}>{copy.common.createAccount}</Link>
        </nav>
        {signup && <p>{googleEnabled ? copy.access.signupWithGoogle : copy.access.signupWithEmail}</p>}
        {signup && plan && <p className="access-plan">{copy.access.planInterestPrefix}<strong>{plan.name}</strong>{copy.access.planInterestSuffix}</p>}
        {authAvailable() ? <>
          {accountNotLinked && <div role="alert" className="mfa-step">
            <strong>{copy.access.notLinkedTitle}</strong>
            <p>{signup ? copy.access.notLinkedSignup : copy.access.notLinkedLogin}{copy.access.notLinkedAfterPrefix}<strong>{copy.access.accountName}</strong>{copy.access.notLinkedAfterSuffix}</p>
            {codes && <Link className="button" href={codePath}>
              {signup ? copy.access.createWithCode : copy.access.signInWithCode}
            </Link>}
          </div>}
          {errorMessage && <p role="alert" className="auth-error">{errorMessage}</p>}
          <div className="auth-socials">
            {googleEnabled
              ? <form action={continueWithProvider.bind(null, locale, "google", plan?.id, returnTo)}>
                  <button className="auth-social" type="submit">
                    <GoogleIcon />
                    <span>{formatCopy(copy.access.continueWith, { provider: "Google" })}</span>
                  </button>
                </form>
              : <button type="button" className="auth-social" disabled aria-disabled="true">
                  <GoogleIcon />
                  <span>{formatCopy(copy.access.continueWith, { provider: "Google" })}</span>
                </button>}
            {socialButton("Facebook", <FacebookIcon />)}
            {socialButton("Microsoft", <MicrosoftIcon />)}
          </div>
          <div className="auth-divider" role="separator"><span>{copy.access.orDivider}</span></div>
          {codes
            ? <AccessCredentials
                mode={mode}
                forgotHref={"/codigo?finalidade=senha" + (returnTo ? "&retorno=" + returnTo : "")}
                passwordAction={signInWithPassword.bind(null, locale, plan?.id, returnTo)}
                codeAction={requestCode.bind(null, locale, mode, plan?.id, returnTo)}
                labels={{
                  email: copy.common.email,
                  emailPlaceholder: copy.access.emailPlaceholder,
                  password: copy.code.password,
                  signIn: copy.common.signIn,
                  showPassword: copy.access.showPassword,
                  hidePassword: copy.access.hidePassword,
                  forgotPassword: copy.code.defineOrRecover,
                  orDivider: copy.access.orDivider,
                  sendCodeToEmail: copy.access.sendCodeToEmail,
                  codeHint: copy.access.codeHint,
                  createWithCode: copy.access.createWithCode,
                  signupCodeHint: copy.access.signupCodeHint,
                }}
              />
            : <>
                {!signup && <p>{mfaRequired() ? copy.access.emailLinkMfa : copy.access.emailLink}</p>}
                <form action={requestAccess.bind(null, locale, mode, plan?.id, returnTo)} className="access-form auth-credentials">
                  <label htmlFor="email">{copy.common.email}</label>
                  <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder={copy.access.emailPlaceholder} />
                  <button className="button auth-submit" type="submit">{signup ? copy.access.sendSignupLink : copy.access.sendAccessLink}</button>
                </form>
              </>}
          {!signup && passkeyOrigin() && <section className="mfa-step auth-passkey">
            <p>{copy.access.passkeyPrompt}</p>
            <PasskeyButton returnTo={returnTo} labels={copy.passkeys.button} />
          </section>}
        </> : <><p>{copy.access.emailNotConfigured}</p><Link className="button" href={localizedPath(locale, "/demo")}>{copy.access.openDemo}</Link></>}
        {signup && <p className="muted auth-terms">{copy.access.termsPrefix}<Link href={localizedPath(locale, "/termos")}>{copy.access.terms}</Link>{copy.access.termsMiddle}<Link href={localizedPath(locale, "/privacidade")}>{copy.access.privacy}</Link>{copy.access.termsSuffix}</p>}
        <p className="access-switch">{signup ? copy.access.alreadyHaveAccount : copy.access.noAccountYet}
          <Link href={accessPath(locale, signup ? "login" : "cadastro", plan?.id, returnTo)}>{signup ? copy.common.signIn : copy.common.createAccount}</Link>
        </p>
      </div>
    </div>
  </main>;
}
