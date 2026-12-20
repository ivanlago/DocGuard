import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TOTP } from "otpauth";
import { toDataURL } from "qrcode";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { safeReturnPath } from "../../domain/return-path";
import { beginMfa, readMfaSetup, verifyMfa } from "../../services/mfa";
import { passkeyOrigin } from "../../services/passkey-config";
import { currentSessionToken, logout, mfaRequired, readEmailSession, verifiedWorkspaceSession } from "../workspace/session";
import { CopyButton } from "./copy-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Autenticação em duas etapas", robots: { index: false, follow: false } };

async function context(planId?: string, returnTo?: string) {
  const session = await readEmailSession();
  if (!session) redirect("/login" + (returnTo ? "?retorno=" + returnTo : ""));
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

function AuthenticatorApps() {
  return <span><a href="https://support.google.com/accounts/answer/1066447?hl=pt-BR" target="_blank" rel="noreferrer">Google Authenticator</a>
    {" ou "}<a href="https://support.microsoft.com/pt-br/authenticator/download-microsoft-authenticator" target="_blank" rel="noreferrer">Microsoft Authenticator</a></span>;
}

async function AuthenticatorSetup({ secret, label }: {
  secret: string; label: string;
}) {
  const qr = await toDataURL(new TOTP({ secret, issuer: "Expirion", label }).toString(),
    { width: 240, margin: 3, errorCorrectionLevel: "M" });

  return <section className="mfa-step" aria-labelledby="mfa-app">
      <h2 id="mfa-app">1. Escaneie o QR Code</h2>
      <p>No <AuthenticatorApps />, toque em <strong>Adicionar conta</strong> e escaneie o QR Code. O aplicativo vai mostrar um código de 6 dígitos.</p>
      <Image className="mfa-qr" src={qr} alt="QR Code para adicionar a conta Expirion ao aplicativo autenticador" width={240} height={240} unoptimized />
      <details className="mfa-details">
        <summary>Estou no mesmo celular ou não consigo escanear</summary>
        <p>No autenticador, escolha inserir a chave manualmente. Use Expirion como nome da conta e, se o aplicativo perguntar, selecione código baseado em tempo.</p>
        <p><code className="break-all">{secret}</code></p>
        <CopyButton value={secret} label="Copiar chave de configuração" />
      </details>
    </section>;
}

function RecoveryCodes({ recoveryCodes }: { recoveryCodes: string[] }) {
  const codes = recoveryCodes.map(code => code.match(/.{4}/g)?.join("-") ?? code);
  return <details className="mfa-details">
        <summary>Guardar códigos de recuperação antes de entrar</summary>
        <p>Guarde estes códigos em local seguro. Use um deles se perder acesso ao autenticador. Cada código funciona uma vez e só aparece nesta configuração.</p>
        <ul className="mfa-code-list">{codes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
        <CopyButton value={codes.join("\n")} label="Copiar códigos de recuperação" />
      </details>;
}

export default async function Mfa({ searchParams }: { searchParams: Promise<{ resultado?: string; plano?: string; metodo?: string; retorno?: string }> }) {
  const { resultado, plano, metodo, retorno } = await searchParams;
  const planId = findCommercialPlan(plano)?.id;
  const returnTo = safeReturnPath(retorno);
  const { userId, email, secret } = await context(planId, returnTo);
  const setup = await readMfaSetup(getDatabase(), userId, secret);
  const recovery = setup?.confirmed === true && metodo === "recuperacao";
  return <main className="wrap section"><div className="card access mfa-page">
    <h1>{setup?.confirmed ? (recovery ? "Entrar com código de recuperação" : "Digite o código do autenticador") : "Proteja seu primeiro acesso"}</h1>
    {!setup ? <>
      <p>Configure o <AuthenticatorApps /> no celular para gerar o código de segurança. Você faz essa configuração uma vez.</p>
      <form action={start.bind(null, planId, returnTo, false)}><button className="button" type="submit">Mostrar QR Code</button></form>
    </> : <>
      {!setup.confirmed && <AuthenticatorSetup secret={setup.secret} label={email ?? "Sua conta"} />}
      <section className="mfa-step">
        {!setup.confirmed && <h2>2. Digite o código do aplicativo</h2>}
        {setup.confirmed && <p>{recovery
          ? "Digite um dos códigos de recuperação que você guardou na configuração."
          : "No aplicativo autenticador, abra Expirion (ou DocGuard, se esse for o nome que aparece) e digite o código de 6 dígitos."}</p>}
        {resultado === "nova-chave" && <p role="status">Nova chave gerada. Escaneie o novo QR Code e guarde os novos códigos.</p>}
        {resultado && resultado !== "nova-chave" && <p role="alert">{resultado === "limite"
          ? "Limite de tentativas atingido. Aguarde até 15 minutos." : "Código inválido ou já usado. Confira e tente novamente."}</p>}
        <form action={confirm.bind(null, planId, returnTo, recovery)} className="access-form">
          <label htmlFor="mfa-code">{recovery ? "Código de recuperação" : "Código de 6 dígitos"}</label>
          <input id="mfa-code" name="code" autoComplete={recovery ? "off" : "one-time-code"}
            inputMode={recovery ? "text" : "numeric"} maxLength={recovery ? 19 : 6}
            pattern={recovery ? undefined : "[0-9]{6}"} required />
          {!setup.confirmed && <RecoveryCodes recoveryCodes={setup.recoveryCodes} />}
          <button className="button" type="submit">Confirmar e entrar</button>
        </form>
        {setup.confirmed && <Link href={registrationPath("/mfa", planId, recovery ? undefined : { metodo: "recuperacao" })}>
          {recovery ? "Usar o aplicativo autenticador" : "Usar código de recuperação"}
        </Link>}
      </section>
      {!setup.confirmed && <details className="mfa-details"><summary>Compartilhei a chave ou os códigos</summary>
        <p>Gere outra chave e escaneie o novo QR Code. Ele vem com novos códigos de recuperação.</p>
        <form action={start.bind(null, planId, returnTo, true)}><button className="quiet-button" type="submit">Gerar nova chave</button></form>
      </details>}
    </>}
    {passkeyOrigin() && (setup?.confirmed
      ? <p className="access-switch">Já cadastrou uma passkey? <Link href="/login">Entrar com passkey</Link>.</p>
      : <p className="access-switch">Depois de entrar, abra <strong>Passkeys</strong> no painel para usar a digital, o rosto ou o PIN nos próximos acessos.</p>)}
    <form className="workspace-actions" action={logout}><button className="quiet-button" type="submit">Sair</button></form>
  </div></main>;
}
