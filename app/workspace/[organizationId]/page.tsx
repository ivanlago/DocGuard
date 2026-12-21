import Link from "next/link";
import { notFound } from "next/navigation";
import { getDatabase } from "../../../db/client";
import { getOrganizationOverview } from "../../../services/organizations";
import { readInventory, withManagedWorkspace } from "../../../services/workspace";
import { requireSession } from "../session";
import { Shell } from "./shell";
import { monitoringEnabled, readProductMonitoring } from "../../../services/product-monitoring";
import { can } from "../../../domain/permissions";
import { formatAppDate, formatAppNumber, preferredLocale } from "../../../i18n/server";
import { productCopyFor, workspaceCopyFor } from "../../../i18n/workspace";

export const dynamic = "force-dynamic";

// Título no idioma preferido do usuário (cookie > pt-BR). O fallback do
// idioma da organização entra no corpo da página, que já carrega a empresa.
export async function generateMetadata() {
  const copy = workspaceCopyFor(await preferredLocale());
  return { title: copy.shell.overview, robots: { index: false, follow: false } };
}

export default async function OrganizationDashboard({ params }: { params: Promise<{ organizationId: string }> }) {
  const user = (await requireSession()).user;
  const { organizationId } = await params;
  const db = getDatabase();
  const organization = await getOrganizationOverview(db, user.id, organizationId);
  if (!organization) notFound();
  const locale = await preferredLocale(organization.locale);
  const copy = workspaceCopyFor(locale);
  const productCopy = productCopyFor(locale);
  const base = "/workspace/" + organization.id;
  const inventory = await withManagedWorkspace(db, user.id, organizationId, readInventory);
  const productBatches = inventory && await withManagedWorkspace(db,user.id,organizationId,async (tx,scope) =>
    await monitoringEnabled(tx,organizationId) ? (await readProductMonitoring(tx,scope)).batches.filter(batch => !batch.closedAt) : undefined);
  const active = inventory?.filter(({ status }) => status !== "archived");
  const metrics = active && [
    { label: copy.dashboard.activeDocuments, value: active.length, link: "documentos" },
    { label: copy.dashboard.valid, value: active.filter(({ status }) => status === "valid").length, link: "documentos?status=valid" },
    { label: copy.dashboard.upcoming, value: active.filter(({ status }) => status === "upcoming" || status === "today").length, link: "vencimentos?status=soon" },
    { label: copy.dashboard.expired, value: active.filter(({ status }) => status === "expired").length, link: "vencimentos?status=expired" },
    { label: copy.dashboard.pending, value: active.filter(({ status }) => status === "review" || status === "incomplete").length, link: "documentos?status=pending" },
  ];

  return <Shell organization={organization} role={organization.role} productsEnabled={!!productBatches} locale={locale}>
    {metrics ? <>
      <div className="metrics dashboard-metrics">{metrics.map(({ label, value, link }) =>
        <Link key={label} className="card metric" href={base + "/" + link}><span>{label}</span><strong>{formatAppNumber(value, locale)}</strong></Link>
      )}</div>
      {productBatches && <section className="card panel">
        <div className="table-heading"><h2>{productCopy.title}</h2><Link href={base+"/produtos"}>{productCopy.batches}</Link></div>
        <dl className="metrics dashboard-metrics">
          <div><dt>{productCopy.monitored}</dt><dd>{formatAppNumber(productBatches.length, locale)}</dd></div>
          <div><dt>{productCopy.upcoming}</dt><dd>{formatAppNumber(productBatches.filter(batch => ["today","upcoming"].includes(batch.status)).length, locale)}</dd></div>
          <div><dt>{productCopy.expired}</dt><dd>{formatAppNumber(productBatches.filter(batch => batch.status === "expired").length, locale)}</dd></div>
        </dl>
      </section>}
      <section className="card panel">
        <div className="table-heading"><h2>{copy.dashboard.upcomingExpiries}</h2><Link href={base + "/vencimentos"}>{copy.dashboard.viewExpiries}</Link></div>
        {active?.some(({ status }) => status === "today" || status === "upcoming") ?
          <ul className="deadline-list">{active.filter(({ status }) => status === "today" || status === "upcoming").slice(0, 5).map(({ id, title, expiry }) =>
            <li key={id}><b>{title}</b><time dateTime={expiry!}>{expiry ? formatAppDate(expiry, locale) : null}</time></li>)}</ul> :
          <p className="muted">{copy.dashboard.noUpcoming}</p>}
        {can(organization.role, "write-content") &&
          <Link className="button" href={base + "/documentos#novo-documento"}>{copy.dashboard.newDocument}</Link>}
      </section>
    </> : <p className="card panel">{copy.dashboard.noAccess}</p>}
  </Shell>;
}
