import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, CircleAlert, FileCheck, Files, LayoutDashboard, Search } from "lucide-react";
import { daysBetween, documentStatus } from "../../domain/document-status";

export const metadata = { title: "Demonstração", robots: { index: false, follow: false } };

const today = "2026-12-08";
const groups = [
  { title: "Alvará de funcionamento", category: "Licenças", expiry: "2026-12-15", count: 1 },
  { title: "Seguro empresarial", category: "Seguros", expiry: "2026-12-20", count: 1 },
  { title: "Certificado digital A1", category: "Certificados", expiry: "2026-12-30", count: 1 },
  { title: "Licença operacional", category: "Licenças", expiry: "2027-01-04", count: 25 },
  { title: "Treinamento de segurança", category: "Treinamentos", expiry: "2027-05-30", count: 210 },
  { title: "Certidão cadastral", category: "Certidões", expiry: "2026-11-30", count: 10 },
];

const documents = groups.flatMap(({ count, ...document }) => Array.from({ length: count }, (_, index) => ({
  ...document,
  title: count === 1 ? document.title : document.title + " · " + (index + 1),
  status: documentStatus(document, today),
}))).sort((a, b) => a.expiry.localeCompare(b.expiry));

const metrics = [
  { label: "Documentos", filter: "all", icon: Files, color: "neutral" },
  { label: "Válidos", filter: "valid", icon: FileCheck, color: "valid" },
  { label: "A vencer", filter: "upcoming", icon: CalendarDays, color: "upcoming" },
  { label: "Vencidos", filter: "expired", icon: CircleAlert, color: "expired" },
];

export default async function Demo({ searchParams }: { searchParams: Promise<{ q?: string | string[]; status?: string | string[] }> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const filter = metrics.find((metric) => metric.filter === params.status)?.filter ?? "all";
  const rows = documents.filter((document) => (
    (filter === "all" || document.status === filter) &&
    (document.title + " " + document.category).toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))
  ));
  const resultsView = !!query || filter !== "all";
  const displayed = resultsView ? rows : rows.filter((row) => row.status === "upcoming").slice(0, 5);
  const count = (status: string) => status === "all" ? documents.length : documents.filter((document) => document.status === status).length;
  const formatDate = (value: string) => value.split("-").reverse().join("/");
  const upcomingEnd = (count("valid") + count("upcoming")) / documents.length * 100;
  const validEnd = count("valid") / documents.length * 100;
  const monthlyTotals = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"].map((month) => ({
    month,
    label: new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(new Date(month + "-01")).replace(".", ""),
    total: documents.filter((document) => document.expiry.startsWith(month)).length,
  }));
  const maximumMonthlyTotal = Math.max(1, ...monthlyTotals.map(({ total }) => total));

  return <div className="workspace">
    <aside className="sidebar"><Link href="/" aria-label="DocGuard"><Image src="/brand/logo-dark.svg" width={155} height={42} alt="DocGuard" /></Link>
      <nav aria-label="Menu da demonstração"><Link href="/demo"><LayoutDashboard size={19} /> Visão geral</Link><Link href="/demo#documentos"><Files size={19} /> Documentos</Link><Link href="/demo?status=upcoming#documentos"><CalendarDays size={19} /> Vencimentos</Link></nav>
      <div className="sidebar-company"><b>Empresa exemplo</b><small>Ambiente de demonstração</small></div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-header"><Link href="/"><ArrowLeft size={16} /> Página inicial</Link><span>Dados fictícios · Referência 08/12/2026</span></header>
      <main className="board">
        <div className="board-title"><div><h1>Visão geral</h1><p className="muted">Acompanhe a situação documental da sua empresa.</p></div></div>
        <div className="metrics" aria-label="Filtrar por situação">{metrics.map(({ label, filter: value, icon: Icon, color }) => <Link className="card metric" key={value} href={{ pathname: "/demo", query: { status: value, ...(query ? { q: query } : {}) }, hash: "documentos" }} aria-current={filter === value ? "true" : undefined}>
          <span>{label}<Icon size={20} /></span><strong className={color}>{count(value)}</strong>
        </Link>)}</div>
        <div className="charts">
          <section className="card panel"><h2>Situação documental</h2><div className="distribution">
            <div className="donut" aria-hidden="true" style={{ background: "conic-gradient(#0d9488 0 " + validEnd + "%, #d97706 " + validEnd + "% " + upcomingEnd + "%, #dc2626 " + upcomingEnd + "% 100%)" }}><div><b>{documents.length}</b><small>Documentos</small></div></div>
            <ul className="legend">{metrics.slice(1).map((metric) => <li key={metric.filter}><span className={metric.color}>●</span> {metric.label} <strong>{count(metric.filter)}</strong></li>)}</ul>
          </div></section>
          <section className="card panel"><h2>Vencimentos por mês</h2><ul className="month-bars">{monthlyTotals.map(({ month, label, total }) => <li key={month}><strong>{total}</strong><span className="bar" style={{ height: (total / maximumMonthlyTotal * 86 + 2) + "px" }} /><small>{label}</small></li>)}</ul></section>
        </div>
        <section className="card panel" id="documentos"><div className="table-heading"><h2>{resultsView ? "Documentos filtrados" : "Próximos vencimentos"}</h2><Link href="/demo?status=upcoming#documentos">Ver todos a vencer</Link></div>
          <form className="search" action="/demo#documentos"><label htmlFor="search">Buscar documentos</label><div><input id="search" name="q" defaultValue={query} placeholder="Nome ou categoria" /><input type="hidden" name="status" value={filter} /><button className="button" type="submit"><Search size={17} /> Buscar</button></div></form>
          {displayed.length === 0 ? <p>Nenhum documento encontrado. <Link href="/demo#documentos">Limpar filtros</Link></p> : <div className="table-scroll"><table><thead><tr><th>Documento</th><th>Categoria</th><th>Validade</th><th>Status</th></tr></thead>
            <tbody>{displayed.map((row) => <tr key={row.title}><th scope="row">{row.title}</th><td>{row.category}</td><td>{formatDate(row.expiry)}</td><td><span className={"status " + row.status}>{row.status === "upcoming" ? "Em " + daysBetween(today, row.expiry) + " dias" : row.status === "valid" ? "Válido" : "Vencido"}</span></td></tr>)}</tbody>
          </table></div>}
        </section>
      </main>
    </div>
  </div>;
}
