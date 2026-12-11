import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDatabase } from "../../db/client";
import { passkeyCredentials } from "../../db/schema";
import { passkeyOrigin } from "../../services/passkey-config";
import { requireSession } from "../workspace/session";
import { PasskeyButton } from "./passkey-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Passkeys", robots: { index: false, follow: false } };

async function remove(form: FormData) {
  "use server";
  if (!passkeyOrigin()) notFound();
  const { user } = await requireSession();
  const id = form.get("id");
  if (typeof id === "string" && id.length <= 2048) {
    await getDatabase().delete(passkeyCredentials).where(and(
      eq(passkeyCredentials.id, id), eq(passkeyCredentials.userId, user.id),
    ));
  }
  redirect("/passkeys");
}

export default async function Passkeys({ searchParams }: { searchParams: Promise<{ criada?: string }> }) {
  if (!passkeyOrigin()) notFound();
  const { user } = await requireSession();
  const { criada } = await searchParams;
  const keys = await getDatabase().select({ id: passkeyCredentials.id, createdAt: passkeyCredentials.createdAt })
    .from(passkeyCredentials).where(eq(passkeyCredentials.userId, user.id)).orderBy(desc(passkeyCredentials.createdAt));
  const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  return <main className="wrap section"><div className="card access">
    <Link href="/workspace">← Voltar ao DocGuard</Link>
    <h1>Passkeys</h1>
    <p>Cadastre uma passkey para entrar usando a digital, o rosto ou o PIN do seu dispositivo.</p>
    {criada === "1" && <p role="status">Passkey cadastrada. Ela já pode ser usada na tela de login.</p>}
    <PasskeyButton registration />
    <section className="mfa-step">
      <h2>Suas passkeys</h2>
      {keys.length === 0 ? <p>Nenhuma passkey cadastrada.</p> : <ul>{keys.map((key) => <li key={key.id}>
        <form action={remove} className="workspace-actions">
          <input type="hidden" name="id" value={key.id} />
          <span>Adicionada em {date.format(key.createdAt)}</span>
          <button className="quiet-button" type="submit">Remover</button>
        </form>
      </li>)}</ul>}
      <p>Você também pode entrar com um link por e-mail e o código do seu autenticador.</p>
    </section>
  </div></main>;
}
