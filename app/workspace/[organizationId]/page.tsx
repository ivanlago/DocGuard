import Link from "next/link";
import { notFound } from "next/navigation";
import { getDatabase } from "../../../db/client";
import { getOrganizationOverview } from "../../../services/organizations";
import { readInventory, withManagedWorkspace } from "../../../services/workspace";
import { requireSession } from "../session";
import { Shell } from "./shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Visão geral", robots: { index: false, follow: false } };

export default async function OrganizationDashboard({ params }: { params: Promise<{ organizationId: string }> }) {
  const user = (await requireSession()).user;
  const { organizationId } = await params;
  const db = getDatabase();
  const organization = await getOrganizationOverview(db, user.id, organizationId);
  if (!organization) notFound();
  const base = "/workspace/" + organization.id;
  const inventory = await withManagedWorkspace(db, user.id, organizationId, readInventory);
  const active = inventory?.filter(({ status }) => status !== "archived");
  const metrics = active && [
    { label: "Documentos ativos", value: active.length, link: "documentos" },
    { label: "Válidos", value: active.filter(({ status }) => status === "valid").length, link: "documentos?status=valid" },
    { label: "A vencer", value: active.filter(({ status }) => status === "upcoming" || status === "today").length, link: "vencimentos?status=soon" },
    { label: "Vencidos", value: active.filter(({ status }) => status === "expired").length, link: "vencimentos?status=expired" },
    { label: "Pendentes", value: active.filter(({ status }) => status === "review" || status === "incomplete").length, link: "documentos?status=pending" },
  ];

  return <Shell organization={organization} managed={!!metrics}>
    {metrics ? <>
      <div className="metrics dashboard-metrics">{metrics.map(({ label, value, link }) =>
        <Link key={label} className="card metric" href={base + "/" + link}><span>{label}</span><strong>{value}</strong></Link>
      )}</div>
      <section className="card panel">
        <div className="table-heading"><h2>Próximos vencimentos</h2><Link href={base + "/vencimentos"}>Ver vencimentos</Link></div>
        {active?.some(({ status }) => status === "today" || status === "upcoming") ?
          <ul className="deadline-list">{active.filter(({ status }) => status === "today" || status === "upcoming").slice(0, 5).map(({ id, title, expiry }) =>
            <li key={id}><b>{title}</b><time dateTime={expiry!}>{expiry?.split("-").reverse().join("/")}</time></li>)}</ul> :
          <p className="muted">Nenhum vencimento próximo no período configurado.</p>}
        <Link className="button" href={base + "/documentos#novo-documento"}>Novo documento</Link>
      </section>
    </> : <p className="card panel">Seu perfil ainda não tem acesso às ferramentas de gestão desta empresa.</p>}
  </Shell>;
}
