import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { authAvailable, sessionCookieName, sessionLifetime } from "../../auth";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { codeLifetimeSeconds, emailCodeEnabled, enterWithPassword, issueEmailCode, loginEmail, newPassword, redeemEmailCode, type EmailAccessPurpose } from "../../services/email-access";
import { EmailRateLimited } from "../../services/auth-email-limit";
import { safeReturnPath } from "../../domain/return-path";

export const metadata = { title: "Acesso por e-mail", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function context() {
  if (!authAvailable() || !emailCodeEnabled()) notFound();
  return { secret:process.env.AUTH_SECRET!, secure:new URL(process.env.AUTH_URL!).protocol === "https:" };
}

function formPath(purpose: EmailAccessPurpose, planId?: string, step?: string, returnTo?: string) {
  const params = new URLSearchParams({ finalidade:purpose });
  const plan = findCommercialPlan(planId);
  if (plan) params.set("plano",plan.id);
  if (step) params.set("etapa",step);
  if (returnTo) params.set("retorno",returnTo);
  return "/codigo?" + params.toString();
}

function challengeCookie(secure: boolean) {
  return (secure ? "__Host-" : "") + "expirion-email-code";
}

async function deliverCode(email: string, code: string) {
  const response = await fetch("https://api.resend.com/emails",{
    method:"POST",
    headers:{ Authorization:`Bearer ${process.env.RESEND_API_KEY}`, "Content-Type":"application/json" },
    body:JSON.stringify({
      from:process.env.EMAIL_FROM, to:email, subject:"Seu código do Expirion",
      text:`Seu código para o Expirion é ${code}. Ele vale por 10 minutos. Se você não solicitou o código, ignore este e-mail.`,
    }),
  });
  if (!response.ok) throw new Error("Falha no envio do código");
}

async function sendCode(purpose: EmailAccessPurpose, planId: string | undefined, returnTo: string | undefined, form: FormData) {
  "use server";
  const {secret,secure} = context();
  const email = loginEmail.safeParse(form.get("email"));
  if (!email.success) redirect(formPath(purpose,planId,"email-invalido",returnTo));
  let id;
  try {
    id = await issueEmailCode(getDatabase(),email.data,purpose,secret,deliverCode);
  } catch (error) {
    if (!(error instanceof EmailRateLimited)) console.error("Falha ao solicitar código de acesso");
    redirect(formPath(purpose,planId,"indisponivel",returnTo));
  }
  (await cookies()).set(challengeCookie(secure),id,{
    path:"/",httpOnly:true,secure,sameSite:"lax",maxAge:codeLifetimeSeconds,
  });
  redirect(formPath(purpose,planId,"confirmar",returnTo));
}

async function openSession(token: string, secure: boolean, planId?: string, returnTo?: string) {
  (await cookies()).set(sessionCookieName(secure),token,{
    path:"/",httpOnly:true,secure,sameSite:"lax",maxAge:sessionLifetime,
  });
  redirect(returnTo ?? registrationPath("/workspace",planId));
}

async function checkCode(purpose: EmailAccessPurpose, planId: string | undefined, returnTo: string | undefined, form: FormData) {
  "use server";
  const {secret,secure} = context();
  const code = form.get("code");
  const password = purpose === "senha" ? newPassword.safeParse(form.get("password")) : undefined;
  if (password && (!password.success || password.data !== form.get("confirmation"))) redirect(formPath(purpose,planId,"senha-invalida",returnTo));
  const jar = await cookies();
  const id = jar.get(challengeCookie(secure))?.value;
  if (!id) redirect(formPath(purpose,planId,"expirado",returnTo));
  if (typeof code !== "string") redirect(formPath(purpose,planId,"codigo-invalido",returnTo));
  const token = await redeemEmailCode(getDatabase(),id,purpose,code.trim(),secret,sessionLifetime,password?.data);
  if (!token) redirect(formPath(purpose,planId,"codigo-invalido",returnTo));
  jar.delete(challengeCookie(secure));
  await openSession(token,secure,planId,returnTo);
}

async function checkPassword(returnTo: string | undefined, form: FormData) {
  "use server";
  const {secret,secure} = context();
  const email = loginEmail.safeParse(form.get("email"));
  const password = newPassword.safeParse(form.get("password"));
  if (!email.success || !password.success) redirect("/codigo?etapa=credenciais" + (returnTo ? "&retorno=" + returnTo : ""));
  let token;
  try {
    token = await enterWithPassword(getDatabase(),email.data,password.data,secret,sessionLifetime);
  } catch (error) {
    if (!(error instanceof EmailRateLimited)) throw error;
    redirect("/codigo?etapa=credenciais" + (returnTo ? "&retorno=" + returnTo : ""));
  }
  if (!token) redirect("/codigo?etapa=credenciais" + (returnTo ? "&retorno=" + returnTo : ""));
  await openSession(token,secure,undefined,returnTo);
}

export default async function EmailAccess({searchParams}:{
  searchParams:Promise<{finalidade?:string;plano?:string;etapa?:string;metodo?:string;retorno?:string}>;
}) {
  context();
  const {finalidade,plano,etapa,metodo,retorno} = await searchParams;
  const returnTo = safeReturnPath(retorno);
  const purpose = finalidade === "cadastro" || finalidade === "senha" ? finalidade : "login";
  const passwordForm = etapa === "credenciais" || metodo === "senha";
  const confirm = etapa === "confirmar" || etapa === "codigo-invalido" || etapa === "senha-invalida";
  const errors: Record<string,string> = {
    "email-invalido":"Informe um e-mail válido.",
    "codigo-invalido":"Código inválido ou expirado. Confira o código ou solicite outro.",
    "senha-invalida":"Use uma senha de 15 a 128 caracteres e repita a mesma senha.",
    expirado:"O código expirou. Solicite outro.",
    credenciais:"Não foi possível entrar. Confira os dados ou solicite um código por e-mail.",
    indisponivel:"Não foi possível emitir um código agora. Aguarde alguns minutos e tente novamente.",
  };
  const error = etapa && Object.hasOwn(errors,etapa) ? errors[etapa] : undefined;
  return <main className="wrap section"><div className="card access">
    <Link href="/login">← Voltar para o login</Link>
    <h1>{passwordForm ? "Entrar com e-mail e senha" : purpose === "senha" ? "Definir ou recuperar senha" : confirm ? "Digite o código do e-mail" : "Receber código por e-mail"}</h1>
    {error && <p role="alert">{error}</p>}
    {passwordForm ? <>
      <form className="access-form" action={checkPassword.bind(null,returnTo)}>
        <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
        <label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
        <button className="button">Entrar</button>
      </form>
      <p className="access-switch"><Link href={"/codigo?finalidade=senha" + (returnTo ? "&retorno=" + returnTo : "")}>Definir ou recuperar senha</Link></p>
    </> : confirm ? <>
      <p>Se o endereço puder continuar nesta etapa, você receberá um código de 8 dígitos válido por 10 minutos.</p>
      <form className="access-form" action={checkCode.bind(null,purpose,plano,returnTo)}>
        <label htmlFor="code">Código de 8 dígitos</label><input id="code" name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={8} pattern="[0-9]{8}" />
        {purpose === "senha" && <>
          <label htmlFor="password">Nova senha (mínimo de 15 caracteres)</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={15} maxLength={128} required />
          <label htmlFor="confirmation">Repita a nova senha</label>
          <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={15} maxLength={128} required />
        </>}
        <button className="button">{purpose === "senha" ? "Salvar senha e entrar" : "Confirmar e entrar"}</button>
      </form>
      <p className="access-switch"><Link href={formPath(purpose,plano,undefined,returnTo)}>Solicitar outro código</Link></p>
    </> : <form className="access-form" action={sendCode.bind(null,purpose,plano,returnTo)}>
      <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
      <button className="button">Enviar código</button>
    </form>}
  </div></main>;
}
