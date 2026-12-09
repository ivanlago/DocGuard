import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { authAvailable, signIn } from "../../auth";

export const dynamic = "force-dynamic";

const emailSchema = z.email().max(254);

async function requestAccess(formData: FormData) {
  "use server";
  if (!authAvailable()) redirect("/login");
  const raw = formData.get("email");
  const email = emailSchema.safeParse(typeof raw === "string" ? raw.trim().toLowerCase() : raw);
  if (!email.success) redirect("/login?error=invalid");
  try {
    await signIn("resend", { email: email.data, redirectTo: "/workspace" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=send");
    throw error;
  }
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="wrap section"><div className="card access">
    <Link href="/">← Página inicial</Link><h1>Entrar no DocGuard</h1>
    {authAvailable() ? <>
      <p>Informe seu e-mail para receber um link de acesso válido por 15 minutos.</p>
      {error && <p role="alert">{error === "invalid" ? "Informe um endereço de e-mail válido." : "Não foi possível concluir o acesso. Solicite um novo link."}</p>}
      <form action={requestAccess} className="access-form">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <button className="button" type="submit">Enviar link de acesso</button>
      </form>
    </> : <><p>O acesso por e-mail ainda não está configurado neste ambiente.</p><Link className="button" href="/demo">Abrir demonstração</Link></>}
  </div></main>;
}
