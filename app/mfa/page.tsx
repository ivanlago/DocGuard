import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TOTP } from "otpauth";
import { toDataURL } from "qrcode";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { beginMfa, readMfaSetup, verifyMfa } from "../../services/mfa";
import { currentSessionToken, logout, mfaRequired, readEmailSession, verifiedWorkspaceSession } from "../workspace/session";
import { CopyButton } from "./copy-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Autenticação em duas etapas", robots: { index: false, follow: false } };

async function context(planId?: string) {
  const session = await readEmailSession();
  if (!session) redirect("/login");
  if (!mfaRequired() || await verifiedWorkspaceSession(session.user.id)) redirect(registrationPath("/workspace", planId));
  const secret = process.env.MFA_ENCRYPTION_KEY?.trim();
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret)) {
    throw new Error("MFA_ENCRYPTION_KEY deve conter 32 bytes em base64url.");
  }
  return { userId: session.user.id, email: session.user.email, secret };
}

async function start(planId: string | undefined, replacePending: boolean) {
  "use server";
  const { userId, secret } = await context(planId);
  await beginMfa(getDatabase(), userId, secret, replacePending);
  redirect(registrationPath("/mfa", planId, replacePending ? { resultado: "nova-chave" } : undefined));
}

async function confirm(planId: string | undefined, recovery: boolean, form: FormData) {
  "use server";
  const { userId, secret } = await context(planId);
  const code = form.get("code");
  const route = (resultado: string) => registrationPath("/mfa", planId,
    recovery ? { resultado, metodo: "recuperacao" } : { resultado });
  if (typeof code !== "string" || code.length > 24) redirect(route("invalido"));
  const result = await verifyMfa(getDatabase(), userId, await currentSessionToken(), secret, code);
  if (result === "verified") redirect(registrationPath("/workspace", planId));
  redirect(route(result === "limited" ? "limite" : "invalido"));
}

function AuthenticatorApps() {
  return <span><a href="https://support.google.com/accounts/answer/1066447?hl=pt-BR" target="_blank" rel="noreferrer">Google Authenticator</a>
    {" ou "}<a href="https://support.microsoft.com/pt-br/authenticator/download-microsoft-authenticator" target="_blank" rel="noreferrer">Microsoft Authenticator</a></span>;
}

async function Enrollment({ setup, label, planId }: {
  setup: { secret: string; recoveryCodes: string[] }; label: string; planId?: string;
}) {
  const qr = await toDataURL(new TOTP({ secret: setup.secret, issuer: "Expirion", label }).toString(),
    { width: 240, margin: 3, errorCorrectionLevel: "M" });
  const codes = setup.recoveryCodes.map((code) => code.match(/.{4}/g)?.join("-") ?? code);

  return <>
    <section className="mfa-step" aria-labelledby="mfa-app">
      <h2 id="mfa-app">1. Abra um aplicativo autenticador</h2>
      <p>Use um app como <AuthenticatorApps />. Nele, toque em adicionar uma conta e escolha escanear um QR Code.</p>
      <Image className="mfa-qr" src={qr} alt="QR Code para adicionar a conta Expirion ao aplicativo autenticador" width={240} height={240} unoptimized />
      <details className="mfa-details">
        <summary>Estou no mesmo celular ou não consigo escanear</summary>
        <p>No autenticador, escolha inserir a chave manualmente. Use Expirion como nome da conta e, se o aplicativo perguntar, selecione código baseado em tempo.</p>
        <p><code className="break-all">{setup.secret}</code></p>
        <CopyButton value={setup.secret} label="Copiar chave de configuração" />
      </details>
    </section>
    <section className="mfa-step" aria-labelledby="mfa-recovery">
      <h2 id="mfa-recovery">2. Guarde seus códigos de emergência</h2>
      <p>Use um deles se perder o celular ou o acesso ao autenticador. Cada código funciona uma vez. Guarde em um gerenciador de senhas ou imprima e mantenha em local seguro.</p>
      <details className="mfa-details"><summary>Mostrar os oito códigos de recuperação</summary>
        <p>Guarde agora. Eles só aparecem durante a configuração.</p>
        <ul className="mfa-code-list">{codes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
        <CopyButton value={codes.join("\n")} label="Copiar códigos de recuperação" />
      </details>
      <details className="mfa-details"><summary>Compartilhei a chave ou os códigos</summary>
        <p>Gere outra chave e escaneie o QR Code novo. A chave e os códigos de recuperação anteriores deixam de funcionar.</p>
        <form action={start.bind(null, planId, true)}><button className="quiet-button" type="submit">Gerar nova chave</button></form>
      </details>
    </section>
  </>;
}

export default async function Mfa({ searchParams }: { searchParams: Promise<{ resultado?: string; plano?: string; metodo?: string }> }) {
  const { resultado, plano, metodo } = await searchParams;
  const planId = findCommercialPlan(plano)?.id;
  const { userId, email, secret } = await context(planId);
  const setup = await readMfaSetup(getDatabase(), userId, secret);
  const recovery = setup?.confirmed === true && metodo === "recuperacao";
  return <main className="wrap section"><div className="card access mfa-page">
    <h1>{setup?.confirmed ? (recovery ? "Entrar com código de recuperação" : "Confirme seu acesso") : "Configure a verificação em duas etapas"}</h1>
    {!setup ? <>
      <p>Você vai usar um aplicativo autenticador no celular para gerar um código de seis dígitos ao entrar. Exemplos incluem <AuthenticatorApps />.</p>
      <form action={start.bind(null, planId, false)}><button className="button" type="submit">Começar configuração</button></form>
    </> : <>
      {!setup.confirmed && <Enrollment setup={setup} label={email ?? "Sua conta"} planId={planId} />}
      <section className="mfa-step" aria-labelledby="mfa-confirm">
        {!setup.confirmed && <h2 id="mfa-confirm">3. Confirme com o código do aplicativo</h2>}
        <p id={setup.confirmed ? "mfa-confirm" : undefined}>{recovery
          ? "Digite um dos códigos de emergência que você guardou na configuração."
          : "Abra a conta Expirion no autenticador (DocGuard, se cadastrada antes da mudança) e digite os seis dígitos que aparecem agora."}</p>
        {resultado === "nova-chave" && <p role="status">Nova chave gerada. Escaneie o novo QR Code e guarde os novos códigos.</p>}
        {resultado && resultado !== "nova-chave" && <p role="alert">{resultado === "limite"
          ? "Limite de tentativas atingido. Aguarde até 15 minutos." : "Código inválido ou já usado. Confira e tente novamente."}</p>}
        <form action={confirm.bind(null, planId, recovery)} className="access-form">
          <label htmlFor="mfa-code">{recovery ? "Código de recuperação" : "Código de 6 dígitos"}</label>
          <input id="mfa-code" name="code" autoComplete={recovery ? "off" : "one-time-code"}
            inputMode={recovery ? "text" : "numeric"} maxLength={recovery ? 19 : 6}
            pattern={recovery ? undefined : "[0-9]{6}"} required />
          <button className="button" type="submit">{setup.confirmed ? "Confirmar acesso" : "Ativar e entrar"}</button>
        </form>
        {setup.confirmed && <Link href={registrationPath("/mfa", planId, recovery ? undefined : { metodo: "recuperacao" })}>
          {recovery ? "Usar o aplicativo autenticador" : "Não tenho acesso ao aplicativo"}
        </Link>}
      </section>
    </>}
    <form className="workspace-actions" action={logout}><button className="quiet-button" type="submit">Sair</button></form>
  </div></main>;
}
