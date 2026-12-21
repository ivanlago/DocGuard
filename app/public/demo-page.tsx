import { Brand } from "./brand";
import { getLandingCopy } from "../../i18n/landing";
import { localizedPath, type Locale } from "../../i18n/locales";
import { formatCopy, formatLandingNumber } from "./landing-copy";
import Link from "next/link";
import { ArrowLeft, CalendarDays, CircleAlert, FileCheck, Files, LayoutDashboard, Search } from "lucide-react";
import { daysBetween, documentStatus } from "../../domain/document-status";

const today = "2026-12-08";
const groups = [
  { key: "operatingPermit", expiry: "2026-12-15", count: 1 },
  { key: "businessInsurance", expiry: "2026-12-20", count: 1 },
  { key: "digitalCertificate", expiry: "2026-12-30", count: 1 },
  { key: "operatingLicense", expiry: "2027-01-04", count: 25 },
  { key: "safetyTraining", expiry: "2027-05-30", count: 210 },
  { key: "registryCertificate", expiry: "2026-11-30", count: 10 },
] as const;

const documents = groups.flatMap(({ count, ...document }) => Array.from({ length: count }, (_, index) => ({
  ...document,
  suffix: count === 1 ? "" : " · " + (index + 1),
  status: documentStatus(document, today),
}))).sort((a, b) => a.expiry.localeCompare(b.expiry));

const metrics = [
  { filter: "all", icon: Files, color: "neutral" },
  { filter: "valid", icon: FileCheck, color: "valid" },
  { filter: "upcoming", icon: CalendarDays, color: "upcoming" },
  { filter: "expired", icon: CircleAlert, color: "expired" },
] as const;

export async function DemoPage({ locale = "pt-BR", searchParams }: { locale?: Locale; searchParams: Promise<{ q?: string | string[]; status?: string | string[] }> }) {
  const copy = getLandingCopy(locale).demo;
  const demoPath = localizedPath(locale, "/demo");
  const titleOf = (row: (typeof documents)[number]) => copy.groups[row.key].title + row.suffix;
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const filter = metrics.find((metric) => metric.filter === params.status)?.filter ?? "all";
  const rows = documents.filter((document) => (
    (filter === "all" || document.status === filter) &&
    (titleOf(document) + " " + copy.groups[document.key].category).toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale))
  ));
  const resultsView = !!query || filter !== "all";
  const displayed = resultsView ? rows : rows.filter((row) => row.status === "upcoming").slice(0, 5);
  const count = (status: string) => status === "all" ? documents.length : documents.filter((document) => document.status === status).length;
  const formatDate = (value: string) => new Intl.DateTimeFormat(locale, { timeZone: "UTC" }).format(new Date(value + "T00:00:00Z"));
  const upcomingEnd = (count("valid") + count("upcoming")) / documents.length * 100;
  const validEnd = count("valid") / documents.length * 100;
  const monthlyTotals = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"].map((month) => ({
    month,
    label: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(new Date(month + "-01")).replace(".", ""),
    total: documents.filter((document) => document.expiry.startsWith(month)).length,
  }));
  const maximumMonthlyTotal = Math.max(1, ...monthlyTotals.map(({ total }) => total));

  return <div className="workspace">
    <aside className="sidebar"><Brand href={localizedPath(locale, "/")} />
      <nav aria-label={copy.navLabel}><Link href={demoPath}><LayoutDashboard size={19} /> {copy.overview}</Link><Link href={`${demoPath}#documentos`}><Files size={19} /> {copy.documents}</Link><Link href={`${demoPath}?status=upcoming#documentos`}><CalendarDays size={19} /> {copy.expirations}</Link></nav>
      <div className="sidebar-company"><b>{copy.exampleCompany}</b><small>{copy.demoEnvironment}</small></div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-header"><Link href={localizedPath(locale, "/")}><ArrowLeft size={16} /> {copy.home}</Link><span>{formatCopy(copy.fictionalData, { date: formatDate(today) })}</span></header>
      <main className="board">
        <div className="board-title"><div><h1>{copy.heading}</h1><p className="muted">{copy.intro}</p></div></div>
        <div className="metrics" aria-label={copy.metricsLabel}>{metrics.map(({ filter: value, icon: Icon, color }) => <Link className="card metric" key={value} href={{ pathname: demoPath, query: { status: value, ...(query ? { q: query } : {}) }, hash: "documentos" }} aria-current={filter === value ? "true" : undefined}>
          <span>{copy.metrics[value]}<Icon size={20} /></span><strong className={color}>{formatLandingNumber(count(value), locale)}</strong>
        </Link>)}</div>
        <div className="charts">
          <section className="card panel"><h2>{copy.distribution}</h2><div className="distribution">
            <div className="donut" aria-hidden="true" style={{ background: "conic-gradient(#0d9488 0 " + validEnd + "%, #d97706 " + validEnd + "% " + upcomingEnd + "%, #dc2626 " + upcomingEnd + "% 100%)" }}><div><b>{documents.length}</b><small>{copy.documents}</small></div></div>
            <ul className="legend">{metrics.slice(1).map((metric) => <li key={metric.filter}><span className={metric.color}>●</span> {copy.metrics[metric.filter]} <strong>{formatLandingNumber(count(metric.filter), locale)}</strong></li>)}</ul>
          </div></section>
          <section className="card panel"><h2>{copy.byMonth}</h2><ul className="month-bars">{monthlyTotals.map(({ month, label, total }) => <li key={month}><strong>{total}</strong><span className="bar" style={{ height: (total / maximumMonthlyTotal * 86 + 2) + "px" }} /><small>{label}</small></li>)}</ul></section>
        </div>
        <section className="card panel" id="documentos"><div className="table-heading"><h2>{resultsView ? copy.filtered : copy.upcomingTitle}</h2><Link href={`${demoPath}?status=upcoming#documentos`}>{copy.viewAllUpcoming}</Link></div>
          <form className="search" action={`${demoPath}#documentos`}><label htmlFor="search">{copy.searchLabel}</label><div><input id="search" name="q" defaultValue={query} placeholder={copy.searchPlaceholder} /><input type="hidden" name="status" value={filter} /><button className="button" type="submit"><Search size={17} /> {copy.search}</button></div></form>
          {displayed.length === 0 ? <p>{copy.noneFound} <Link href={`${demoPath}#documentos`}>{copy.clearFilters}</Link></p> : <div className="table-scroll"><table><thead><tr><th>{copy.columns.document}</th><th>{copy.columns.category}</th><th>{copy.columns.expiry}</th><th>{copy.columns.status}</th></tr></thead>
            <tbody>{displayed.map((row) => <tr key={titleOf(row)}><th scope="row">{titleOf(row)}</th><td>{copy.groups[row.key].category}</td><td>{formatDate(row.expiry)}</td><td><span className={"status " + row.status}>{row.status === "upcoming" ? formatCopy(copy.statusUpcoming, { days: formatLandingNumber(daysBetween(today, row.expiry), locale) }) : row.status === "valid" ? copy.statusValid : copy.statusExpired}</span></td></tr>)}</tbody>
          </table></div>}
        </section>
      </main>
    </div>
  </div>;
}
