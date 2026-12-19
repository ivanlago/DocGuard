import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { redirect, RedirectType } from "next/navigation";
import { ZodError } from "zod";
import { getDatabase } from "../../db/client";
import { findCommercialPlan, registrationPath } from "../../domain/commercial-plans";
import { createOrganization, listOrganizations } from "../../services/organizations";
import { passkeyOrigin } from "../../services/passkey-config";
import { logout, requireSession } from "./session";
import { enabledSocialProviders } from "../../services/social-login";

export const dynamic = "force-dynamic";

async function onboard(planId: string | undefined, formData: FormData) {
  "use server";
  const session = await requireSession(planId);
  let organization;
  try {
    organization = await createOrganization(getDatabase(), session.user.id, Object.fromEntries(formData));
  } catch (error) {
    if (error instanceof ZodError) redirect(registrationPath("/workspace", planId, { nova: "1", error: "invalid" }));
    throw error;
  }
  redirect("/workspace/" + organization.id, RedirectType.replace);
}

export default async function Workspace({ searchParams }: { searchParams: Promise<{ error?: string; empresas?: string; nova?: string; plano?: string }> }) {
  const { error, empresas, nova, plano } = await searchParams;
  const plan = findCommercialPlan(plano);
  const user = (await requireSession(plan?.id)).user;
  const allOrganizations = await listOrganizations(getDatabase(), user.id);
  const organizations = allOrganizations.filter(({ role }) => role !== "external");
  if (organizations.length === 1 && empresas !== "1" && nova !== "1") {
    redirect("/workspace/" + organizations[0].id);
  }

  const creating = nova === "1" || allOrganizations.length === 0;
  return <main className="wrap section"><div className="card access">
    {enabledSocialProviders().length > 0 && <Link href="/conta">Minha conta</Link>}
    {passkeyOrigin() && <Link href="/passkeys">Gerenciar passkeys</Link>}
    {creating ? <>
      {organizations.length > 0 && <Link href="/workspace?empresas=1">← Minhas empresas</Link>}
      <h1>{organizations.length ? "Criar outra empresa" : "Cadastre sua empresa"}</h1>
      <p className="muted">Ao concluir, você será levado ao painel da empresa.</p>
      {error && <p role="alert">Verifique os dados da empresa e informe um fuso horário válido.</p>}
      {plan && <p className="access-plan">Plano de interesse <strong>{plan.name}</strong>. Nenhuma assinatura é ativada nesta etapa.</p>}
      <form action={onboard.bind(null, plan?.id)} className="access-form">
        <label htmlFor="name">Nome da empresa</label><input id="name" name="name" required minLength={2} maxLength={160} />
        <label htmlFor="country">Código do país</label><input id="country" name="country" required pattern="[A-Z]{2}" maxLength={2} defaultValue="BR" />
        <label htmlFor="timezone">Fuso horário (IANA)</label><input id="timezone" name="timezone" required maxLength={80} defaultValue="America/Sao_Paulo" />
        <label htmlFor="currency">Moeda</label><select id="currency" name="currency"><option>BRL</option><option>USD</option><option>EUR</option></select>
        <label htmlFor="locale">Idioma</label><select id="locale" name="locale"><option value="pt-BR">Português (Brasil)</option><option value="en">English</option><option value="es">Español</option></select>
        <button className="button" type="submit">Criar empresa e abrir painel <ArrowRight size={17} /></button>
      </form>
    </> : <>
      <h1>Minhas empresas</h1>
      <p className="muted">{organizations.length ? "Escolha a empresa que deseja abrir." : "Você ainda não tem acesso a um painel de empresa."}</p>
      <div className="organization-choices">
        {organizations.map(({ id, name }) => <Link className="organization-choice" key={id} href={"/workspace/" + id}>
          <strong>{name}</strong><span>Abrir painel <ArrowRight size={16} /></span>
        </Link>)}
      </div>
      <div className="workspace-actions">
        <Link className="button" href="/workspace?nova=1"><Plus size={17} /> Criar empresa</Link>
        <form action={logout}><button className="quiet-button" type="submit">Sair</button></form>
      </div>
    </>}
    {creating && <form className="workspace-actions" action={logout}><button className="quiet-button" type="submit">Sair</button></form>}
  </div></main>;
}
