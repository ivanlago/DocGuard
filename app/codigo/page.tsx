import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { authAvailable, sessionCookieName, sessionLifetime } from "../../auth";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { codeLifetimeSeconds, emailCodeEnabled, enterWithPassword, issueEmailCode, loginEmail, newPassword, redeemEmailCode, type EmailAccessPurpose } from "../../services/email-access";
import { EmailRateLimited } from "../../services/auth-email-limit";
import { getAuthCopy, localizedReturnPath } from "../../i18n/auth";
import { localizedPath } from "../../i18n/locales";
import { preferredLocale } from "../../i18n/server";
import { formatCopy } from "../public/landing-copy";
import { logger } from "../../services/logger";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).code.metaTitle, robots: { index: false, follow: false } };
}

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
  const copy = getAuthCopy(await preferredLocale()).code;
  const response = await fetch("https://api.resend.com/emails",{
    method:"POST",
    headers:{ Authorization:`Bearer ${process.env.RESEND_API_KEY}`, "Content-Type":"application/json" },
    body:JSON.stringify({
      from:process.env.EMAIL_FROM, to:email, subject:copy.emailSubject,
      text:formatCopy(copy.emailBody, { code }),
    }),
  });
  if (!response.ok) {
    await logger.error("email.access_code_provider_failed", { providerStatus: response.status });
    throw new Error("Falha no envio do código");
  }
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
    if (!(error instanceof EmailRateLimited)) {
      await logger.error("email.access_code_request_failed", { purpose, error });
    }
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
  const [{finalidade,plano,etapa,metodo,retorno}, locale] = await Promise.all([searchParams, preferredLocale()]);
  const copy = getAuthCopy(locale);
  const returnTo = localizedReturnPath(retorno, locale);
  const purpose = finalidade === "cadastro" || finalidade === "senha" ? finalidade : "login";
  const passwordForm = etapa === "credenciais" || metodo === "senha";
  const confirm = etapa === "confirmar" || etapa === "codigo-invalido" || etapa === "senha-invalida";
  const errors: Record<string,string> = {
    "email-invalido":copy.code.errors.invalidEmail,
    "codigo-invalido":copy.code.errors.invalidCode,
    "senha-invalida":copy.code.errors.invalidPassword,
    expirado:copy.code.errors.expired,
    credenciais:copy.code.errors.credentials,
    indisponivel:copy.code.errors.unavailable,
  };
  const error = etapa && Object.hasOwn(errors,etapa) ? errors[etapa] : undefined;
  return <main className="wrap section"><div className="card access">
    <Link href={localizedPath(locale, "/login") + (returnTo ? "?retorno=" + returnTo : "")}>← {copy.code.backToLogin}</Link>
    <h1>{passwordForm ? copy.code.titlePassword : purpose === "senha" ? copy.code.titleSetPassword : confirm ? copy.code.titleEnterCode : copy.code.titleReceiveCode}</h1>
    {error && <p role="alert">{error}</p>}
    {passwordForm ? <>
      <form className="access-form" action={checkPassword.bind(null,returnTo)}>
        <label htmlFor="email">{copy.common.email}</label><input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
        <label htmlFor="password">{copy.code.password}</label><input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
        <button className="button">{copy.common.signIn}</button>
      </form>
      <p className="access-switch"><Link href={"/codigo?finalidade=senha" + (returnTo ? "&retorno=" + returnTo : "")}>{copy.code.defineOrRecover}</Link></p>
    </> : confirm ? <>
      <p>{copy.code.codeSent}</p>
      <form className="access-form" action={checkCode.bind(null,purpose,plano,returnTo)}>
        <label htmlFor="code">{copy.code.codeLabel}</label><input id="code" name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={8} pattern="[0-9]{8}" />
        {purpose === "senha" && <>
          <label htmlFor="password">{copy.code.newPasswordLabel}</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={15} maxLength={128} required />
          <label htmlFor="confirmation">{copy.code.repeatPasswordLabel}</label>
          <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={15} maxLength={128} required />
        </>}
        <button className="button">{purpose === "senha" ? copy.code.savePasswordAndSignIn : copy.code.confirmAndSignIn}</button>
      </form>
      <p className="access-switch"><Link href={formPath(purpose,plano,undefined,returnTo)}>{copy.code.requestAnother}</Link></p>
    </> : <form className="access-form" action={sendCode.bind(null,purpose,plano,returnTo)}>
      <label htmlFor="email">{copy.common.email}</label><input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
      <button className="button">{copy.code.sendCode}</button>
    </form>}
  </div></main>;
}
