import { redirect } from "next/navigation";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { beginMfa, readMfaSetup, verifyMfa } from "../../services/mfa";
import { currentSessionToken, logout, mfaRequired, readEmailSession, verifiedWorkspaceSession } from "../workspace/session";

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
  return { userId: session.user.id, secret };
}

async function start(planId: string | undefined) {
  "use server";
  const { userId, secret } = await context(planId);
  await beginMfa(getDatabase(), userId, secret);
  redirect(registrationPath("/mfa", planId));
}

async function confirm(planId: string | undefined, form: FormData) {
  "use server";
  const { userId, secret } = await context(planId);
  const code = form.get("code");
  if (typeof code !== "string" || code.length > 24) redirect(registrationPath("/mfa", planId, { resultado: "invalido" }));
  const result = await verifyMfa(getDatabase(), userId, await currentSessionToken(), secret, code);
  if (result === "verified") redirect(registrationPath("/workspace", planId));
  redirect(registrationPath("/mfa", planId, { resultado: result === "limited" ? "limite" : "invalido" }));
}

export default async function Mfa({ searchParams }: { searchParams: Promise<{ resultado?: string; plano?: string }> }) {
  const { resultado, plano } = await searchParams;
  const planId = findCommercialPlan(plano)?.id;
  const { userId, secret } = await context(planId);
  const setup = await readMfaSetup(getDatabase(), userId, secret);
  return <main className="wrap section"><div className="card access">
    <h1>Autenticação em duas etapas</h1>
    {!setup ? <><p>Configure um aplicativo autenticador para proteger seu acesso ao DocGuard.</p>
      <form action={start.bind(null, planId)}><button className="button" type="submit">Configurar autenticador</button></form></>
      : <>
        {setup.confirmed ? <p>Use o código do aplicativo autenticador ou um código de recuperação.</p> : <>
          <p>Adicione uma conta baseada em tempo no aplicativo autenticador e informe esta chave.</p>
          <p><code className="break-all">{setup.secret}</code></p>
          <p>Guarde os códigos de recuperação em local seguro. Cada código funciona uma vez.</p>
          <ul>{setup.recoveryCodes.map((code) => <li key={code}><code>{code.match(/.{4}/g)?.join("-")}</code></li>)}</ul>
        </>}
        {resultado && <p role="alert">{resultado === "limite" ? "Limite de tentativas atingido. Aguarde até 15 minutos." : "Código inválido ou já utilizado."}</p>}
        <form action={confirm.bind(null, planId)} className="access-form">
          <label htmlFor="mfa-code">Código</label><input id="mfa-code" name="code" autoComplete="one-time-code" maxLength={24} required />
          <button className="button" type="submit">Confirmar e entrar</button>
        </form>
      </>}
    <form className="workspace-actions" action={logout}><button className="quiet-button" type="submit">Sair</button></form>
  </div></main>;
}
