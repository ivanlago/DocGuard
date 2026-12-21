import { Brand } from "../../public/brand";
import Link from "next/link";
import { Building2, CalendarDays, ClipboardList, Clock3, FileBarChart, Files, Handshake, History, LayoutDashboard, LogOut, Settings, Users } from "lucide-react";
import { logout } from "../session";
import { passkeyOrigin } from "../../../services/passkey-config";
import { enabledSocialProviders } from "../../../services/social-login";
import { PackageCheck } from "lucide-react";
import { can, type MemberRole, type PermissionAction } from "../../../domain/permissions";
import type { Locale } from "../../../i18n/locales";
import { preferredLocale } from "../../../i18n/server";
import { sectionTitle, workspaceCopyFor } from "../../../i18n/workspace";
import { WorkspaceLanguageSwitcher } from "../language-switcher";

// Títulos pt-BR (fonte). Para exibir em outro idioma use
// localizedSections(locale) / sectionTitles[locale] — as chaves (slugs de
// rota) são as mesmas em todos os idiomas.
export const sections = {
  documentos: { title: sectionTitle("pt-BR", "documentos"), icon: Files },
  vencimentos: { title: sectionTitle("pt-BR", "vencimentos"), icon: Clock3 },
  calendario: { title: sectionTitle("pt-BR", "calendario"), icon: CalendarDays },
  entidades: { title: sectionTitle("pt-BR", "entidades"), icon: Users },
  solicitacoes: { title: sectionTitle("pt-BR", "solicitacoes"), icon: ClipboardList },
  contratos: { title: sectionTitle("pt-BR", "contratos"), icon: Handshake },
  produtos: { title: sectionTitle("pt-BR", "produtos"), icon: PackageCheck },
  relatorios: { title: sectionTitle("pt-BR", "relatorios"), icon: FileBarChart },
  auditoria: { title: sectionTitle("pt-BR", "auditoria"), icon: History },
  configuracoes: { title: sectionTitle("pt-BR", "configuracoes"), icon: Settings },
};
export type Section = keyof typeof sections;

/** Título de cada seção por idioma (mesmos slugs de rota). */
export const sectionTitles: Record<Locale, Record<Section, string>> = {
  "pt-BR": workspaceCopyFor("pt-BR").shell.sections,
  en: workspaceCopyFor("en").shell.sections,
  es: workspaceCopyFor("es").shell.sections,
};

/** Como `sections`, mas com os títulos no idioma pedido. */
export function localizedSections(locale: Locale) {
  return Object.fromEntries(
    (Object.entries(sections) as [Section, (typeof sections)[Section]][]).map(
      ([slug, { icon }]) => [slug, { title: sectionTitles[locale][slug], icon }],
    ),
  ) as Record<Section, { title: string; icon: (typeof sections)[Section]["icon"] }>;
}

// Permissão mínima por seção, da matriz em domain/permissions.ts.
export const sectionPermission: Record<Section, PermissionAction> = {
  documentos: "read", vencimentos: "read", calendario: "read", entidades: "read",
  solicitacoes: "read", contratos: "read", produtos: "read", relatorios: "read",
  auditoria: "settings", configuracoes: "settings",
};

/**
 * Moldura da área da empresa. O idioma pode vir da página (`locale`);
 * sem ele, resolve aqui via preferredLocale(organization.locale)
 * (cookie do seletor > idioma da organização > pt-BR).
 */
export async function Shell({ organization, section, children, role = "owner", productsEnabled = false, locale: localeProp }: {
  organization: { id: string; name: string; locale?: string | null }; section?: Section; children: React.ReactNode;
  role?: MemberRole; productsEnabled?: boolean; locale?: Locale;
}) {
  const locale = localeProp ?? (await preferredLocale(organization.locale));
  const copy = workspaceCopyFor(locale);
  const titles = sectionTitles[locale];
  const base = "/workspace/" + organization.id;
  return <div className="workspace managed-workspace">
    <aside className="sidebar">
      <Brand href={base} />
      <nav aria-label={copy.shell.companyArea}>
        <Link href={base} aria-current={!section ? "page" : undefined}><LayoutDashboard size={19} /> {copy.shell.overview}</Link>
        {can(role, "read") && (Object.entries(sections) as [Section, (typeof sections)[Section]][])
          .filter(([slug]) => can(role, sectionPermission[slug]))
          .filter(([slug]) => slug !== "produtos" || productsEnabled).map(([slug, { icon: Icon }]) =>
          <Link key={slug} href={base + "/" + slug} aria-current={section === slug ? "page" : undefined}><Icon size={19} /> {titles[slug]}</Link>)}
      </nav>
      <div className="sidebar-company"><b>{organization.name}</b><small>{copy.shell.companyArea}</small></div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-header">
        <Link href="/workspace?empresas=1"><Building2 size={17} /> {copy.shell.myCompanies}</Link>
        <div className="workspace-actions">
          <WorkspaceLanguageSwitcher locale={locale} label={copy.languageLabel} />
          {enabledSocialProviders().length > 0 && <Link href="/conta">{copy.shell.myAccount}</Link>}
          {passkeyOrigin() && <Link href="/passkeys">{copy.shell.passkeys}</Link>}
          <form action={logout}><button className="quiet-button" type="submit"><LogOut size={17} /> {copy.shell.signOut}</button></form>
        </div>
      </header>
      <main className="board">
        <div className="board-title"><div><p className="muted">{organization.name}</p><h1>{section ? titles[section] : copy.shell.overview}</h1></div></div>
        {children}
      </main>
    </div>
  </div>;
}
