import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { authAvailable, signIn } from "../../auth";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { passkeyOrigin } from "../../services/passkey-config";
import { PasskeyButton } from "../passkeys/passkey-button";
import { mfaRequired } from "../workspace/session";

const emailSchema = z.email().max(254);

async function requestAccess(mode: "login" | "cadastro", planId: string | undefined, formData: FormData) {
  "use server";
  const onError = (error: string) => mode === "cadastro"
    ? registrationPath("/cadastro", planId, { error })
    : "/login?error=" + error;
  if (!authAvailable()) redirect(onError("unavailable"));
  const raw = formData.get("email");
  const email = emailSchema.safeParse(typeof raw === "string" ? raw.trim().toLowerCase() : raw);
  if (!email.success) redirect(onError("invalid"));
  try {
    await signIn(mode === "cadastro" ? "resend-cadastro" : "resend", {
      email: email.data,
      redirectTo: mode === "cadastro" ? registrationPath("/workspace", planId) : "/workspace",
    });
  } catch (error) {
    if (error instanceof AuthError) redirect(onError("send"));
    throw error;
  }
}

export function AccessForm({ mode, planId, error }: {
  mode: "login" | "cadastro"; planId?: string; error?: string;
}) {
  const signup = mode === "cadastro";
  const plan = findCommercialPlan(planId);
  return <main className="wrap section"><div className="card access">
    <Link href={signup && plan ? "/precos" : "/"}>← {signup && plan ? "Ver planos" : "Página inicial"}</Link>
    <h1>{signup ? "Crie sua conta no Expirion" : "Entrar no Expirion"}</h1>
    {signup && <p>Confirme seu e-mail, configure o autenticador e cadastre sua empresa.</p>}
    {signup && plan && <p className="access-plan">Plano de interesse <strong>{plan.name}</strong>. O cadastro não gera cobrança.</p>}
    {authAvailable() ? <>
      {!signup && passkeyOrigin() && <section className="mfa-step">
        <p>Já cadastrou uma passkey? Use a digital, o rosto ou o PIN do seu dispositivo.</p>
        <PasskeyButton />
      </section>}
      {!signup && <p>{mfaRequired()
        ? "Para entrar por e-mail, abra o link de acesso e digite o código do aplicativo autenticador. O link vale por 15 minutos."
        : "Para entrar por e-mail, solicite um link de acesso válido por 15 minutos."}</p>}
      {error && <p role="alert">{error === "invalid" ? "Informe um endereço de e-mail válido." : "Não foi possível concluir o acesso. Solicite um novo link."}</p>}
      <form action={requestAccess.bind(null, mode, plan?.id)} className="access-form">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <button className="button" type="submit">{signup ? "Enviar link de cadastro" : "Enviar link de acesso"}</button>
      </form>
    </> : <><p>O acesso por e-mail ainda não está configurado neste ambiente.</p><Link className="button" href="/demo">Abrir demonstração</Link></>}
    <p className="access-switch">{signup ? "Já tem conta? " : "Ainda não tem conta? "}
      <Link href={signup ? "/login" : "/cadastro"}>{signup ? "Entrar" : "Criar conta"}</Link>
    </p>
  </div></main>;
}
