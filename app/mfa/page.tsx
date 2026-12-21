import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TOTP } from "otpauth";
import { toDataURL } from "qrcode";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { getAuthCopy, localizedReturnPath, type AuthCopy } from "../../i18n/auth";
import { localizedPath } from "../../i18n/locales";
import { preferredLocale } from "../../i18n/server";
import { beginMfa, readMfaSetup, verifyMfa } from "../../services/mfa";
import { passkeyOrigin } from "../../services/passkey-config";
import { currentSessionToken, logout, mfaRequired, readEmailSession, verifiedWorkspaceSession } from "../workspace/session";
import { CopyButton } from "./copy-button";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).mfa.metaTitle, robots: { index: false, follow: false } };
}

async function context(planId?: string, returnTo?: string) {
  const session = await readEmailSession();
  if (!session) {
    const locale = await preferredLocale();
    redirect(localizedPath(locale, "/login") + (returnTo ? "?retorno=" + returnTo : ""));
  }
  if (!mfaRequired() || await verifiedWorkspaceSession(session.user.id)) {
    redirect(returnTo ?? registrationPath("/workspace", planId));
  }
  const secret = process.env.MFA_ENCRYPTION_KEY?.trim();
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret)) {
    throw new Error("MFA_ENCRYPTION_KEY deve conter 32 bytes em base64url.");
  }
  return { userId: session.user.id, email: session.user.email, secret };
}

async function start(planId: string | undefined, returnTo: string | undefined, replacePending: boolean) {
  "use server";
  const { userId, secret } = await context(planId, returnTo);
  await beginMfa(getDatabase(), userId, secret, replacePending);
  const path = registrationPath("/mfa", planId, replacePending ? { resultado: "nova-chave" } : undefined);
  redirect(path + (returnTo ? (path.includes("?") ? "&" : "?") + "retorno=" + returnTo : ""));
}

async function confirm(planId: string | undefined, returnTo: string | undefined, recovery: boolean, form: FormData) {
  "use server";
  const { userId, secret } = await context(planId, returnTo);
  const code = form.get("code");
  const route = (resultado: string) => {
    const path = registrationPath("/mfa", planId,
      recovery ? { resultado, metodo: "recuperacao" } : { resultado });
    return path + (returnTo ? "&retorno=" + returnTo : "");
  };
  if (typeof code !== "string" || code.length > 24) redirect(route("invalido"));
  const result = await verifyMfa(getDatabase(), userId, await currentSessionToken(), secret, code);
  if (result === "verified") redirect(returnTo ?? registrationPath("/workspace", planId));
  redirect(route(result === "limited" ? "limite" : "invalido"));
}

function AuthenticatorApps({ copy }: { copy: AuthCopy["mfa"] }) {
  return <span><a href={copy.googleAuthenticatorUrl} target="_blank" rel="noreferrer">Google Authenticator</a>
    {copy.or}<a href={copy.microsoftAuthenticatorUrl} target="_blank" rel="noreferrer">Microsoft Authenticator</a></span>;
}

async function AuthenticatorSetup({ secret, label, copy }: {
  secret: string; label: string; copy: AuthCopy["mfa"];
}) {
  const qr = await toDataURL(new TOTP({ secret, issuer: "Expirion", label }).toString(),
    { width: 240, margin: 3, errorCorrectionLevel: "M" });

  return <section className="mfa-step" aria-labelledby="mfa-app">
      <h2 id="mfa-app">{copy.step1}</h2>
      <p>{copy.scanPrefix}<AuthenticatorApps copy={copy} />{copy.scanMiddle}<strong>{copy.addAccount}</strong>{copy.scanSuffix}</p>
      <Image className="mfa-qr" src={qr} alt={copy.qrAlt} width={240} height={240} unoptimized />
      <details className="mfa-details">
        <summary>{copy.cantScan}</summary>
        <p>{copy.manualKey}</p>
        <p><code className="break-all">{secret}</code></p>
        <CopyButton value={secret} label={copy.copySetupKey} copiedLabel={copy.copied} manualLabel={copy.copyManually} />
      </details>
    </section>;
}

function RecoveryCodes({ recoveryCodes, copy }: { recoveryCodes: string[]; copy: AuthCopy["mfa"] }) {
  const codes = recoveryCodes.map(code => code.match(/.{4}/g)?.join("-") ?? code);
  return <details className="mfa-details">
        <summary>{copy.recoverySummary}</summary>
        <p>{copy.recoveryText}</p>
        <ul className="mfa-code-list">{codes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
        <CopyButton value={codes.join("\n")} label={copy.copyRecoveryCodes} copiedLabel={copy.copied} manualLabel={copy.copyManually} />
      </details>;
}

export default async function Mfa({ searchParams }: { searchParams: Promise<{ resultado?: string; plano?: string; metodo?: string; retorno?: string }> }) {
  const [{ resultado, plano, metodo, retorno }, locale] = await Promise.all([searchParams, preferredLocale()]);
  const copy = getAuthCopy(locale);
  const planId = findCommercialPlan(plano)?.id;
  const returnTo = localizedReturnPath(retorno, locale);
  const { userId, email, secret } = await context(planId, returnTo);
  const setup = await readMfaSetup(getDatabase(), userId, secret);
  const recovery = setup?.confirmed === true && metodo === "recuperacao";
  const togglePath = registrationPath("/mfa", planId, recovery ? undefined : { metodo: "recuperacao" });
  return <main className="wrap section"><div className="card access mfa-page">
    <h1>{setup?.confirmed ? (recovery ? copy.mfa.titleRecovery : copy.mfa.titleEnterCode) : copy.mfa.titleProtect}</h1>
    {!setup ? <>
      <p>{copy.mfa.configurePrefix}<AuthenticatorApps copy={copy.mfa} />{copy.mfa.configureSuffix}</p>
      <form action={start.bind(null, planId, returnTo, false)}><button className="button" type="submit">{copy.mfa.showQr}</button></form>
    </> : <>
      {!setup.confirmed && <AuthenticatorSetup secret={setup.secret} label={email ?? copy.mfa.accountLabel} copy={copy.mfa} />}
      <section className="mfa-step">
        {!setup.confirmed && <h2>{copy.mfa.step2}</h2>}
        {setup.confirmed && <p>{recovery ? copy.mfa.recoveryPrompt : copy.mfa.authenticatorPrompt}</p>}
        {resultado === "nova-chave" && <p role="status">{copy.mfa.newKey}</p>}
        {resultado && resultado !== "nova-chave" && <p role="alert">{resultado === "limite"
          ? copy.mfa.attemptLimit : copy.mfa.invalidCode}</p>}
        <form action={confirm.bind(null, planId, returnTo, recovery)} className="access-form">
          <label htmlFor="mfa-code">{recovery ? copy.mfa.recoveryCodeLabel : copy.mfa.codeLabel}</label>
          <input id="mfa-code" name="code" autoComplete={recovery ? "off" : "one-time-code"}
            inputMode={recovery ? "text" : "numeric"} maxLength={recovery ? 19 : 6}
            pattern={recovery ? undefined : "[0-9]{6}"} required />
          {!setup.confirmed && <RecoveryCodes recoveryCodes={setup.recoveryCodes} copy={copy.mfa} />}
          <button className="button" type="submit">{copy.mfa.confirmAndSignIn}</button>
        </form>
        {setup.confirmed && <Link href={togglePath + (returnTo ? (togglePath.includes("?") ? "&" : "?") + "retorno=" + returnTo : "")}>
          {recovery ? copy.mfa.useAuthenticator : copy.mfa.useRecovery}
        </Link>}
      </section>
      {!setup.confirmed && <details className="mfa-details"><summary>{copy.mfa.sharedSummary}</summary>
        <p>{copy.mfa.sharedText}</p>
        <form action={start.bind(null, planId, returnTo, true)}><button className="quiet-button" type="submit">{copy.mfa.generateNewKey}</button></form>
      </details>}
    </>}
    {passkeyOrigin() && (setup?.confirmed
      ? <p className="access-switch">{copy.mfa.passkeyAlreadyPrefix}<Link href={localizedPath(locale, "/login") + (returnTo ? "?retorno=" + returnTo : "")}>{copy.mfa.signInWithPasskey}</Link>.</p>
      : <p className="access-switch">{copy.mfa.passkeyLaterPrefix}<strong>{copy.mfa.passkeysName}</strong>{copy.mfa.passkeyLaterSuffix}</p>)}
    <form className="workspace-actions" action={logout}><button className="quiet-button" type="submit">{copy.common.signOut}</button></form>
  </div></main>;
}
