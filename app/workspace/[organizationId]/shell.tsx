import { Brand } from "../../public/brand";
import Link from "next/link";
import { Building2, CalendarDays, ClipboardList, Clock3, FileBarChart, Files, Handshake, History, LayoutDashboard, LogOut, Settings, Users } from "lucide-react";
import { logout } from "../session";
import { passkeyOrigin } from "../../../services/passkey-config";
import { enabledSocialProviders } from "../../../services/social-login";
import { PackageCheck } from "lucide-react";
import { productCopy } from "../../../domain/product-monitoring-copy";
import { can, type MemberRole, type PermissionAction } from "../../../domain/permissions";

export const sections = {
  documentos: { title: "Documentos", icon: Files },
  vencimentos: { title: "Vencimentos", icon: Clock3 },
  calendario: { title: "Calendário", icon: CalendarDays },
  entidades: { title: "Entidades", icon: Users },
  solicitacoes: { title: "Solicitações", icon: ClipboardList },
  contratos: { title: "Contratos", icon: Handshake },
  produtos: { title: productCopy.title, icon: PackageCheck },
  relatorios: { title: "Relatórios", icon: FileBarChart },
  auditoria: { title: "Auditoria", icon: History },
  configuracoes: { title: "Configurações", icon: Settings },
};
export type Section = keyof typeof sections;

// Permissão mínima por seção, da matriz em domain/permissions.ts.
export const sectionPermission: Record<Section, PermissionAction> = {
  documentos: "read", vencimentos: "read", calendario: "read", entidades: "read",
  solicitacoes: "read", contratos: "read", produtos: "read", relatorios: "read",
  auditoria: "settings", configuracoes: "settings",
};

export function Shell({ organization, section, children, role = "owner", productsEnabled = false }: {
  organization: { id: string; name: string }; section?: Section; children: React.ReactNode;
  role?: MemberRole; productsEnabled?: boolean;
}) {
  const base = "/workspace/" + organization.id;
  return <div className="workspace managed-workspace">
    <aside className="sidebar">
      <Brand href={base} />
      <nav aria-label="Área da empresa">
        <Link href={base} aria-current={!section ? "page" : undefined}><LayoutDashboard size={19} /> Visão geral</Link>
        {can(role, "read") && Object.entries(sections)
          .filter(([slug]) => can(role, sectionPermission[slug as Section]))
          .filter(([slug]) => slug !== "produtos" || productsEnabled).map(([slug, { title, icon: Icon }]) =>
          <Link key={slug} href={base + "/" + slug} aria-current={section === slug ? "page" : undefined}><Icon size={19} /> {title}</Link>)}
      </nav>
      <div className="sidebar-company"><b>{organization.name}</b><small>Área da empresa</small></div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-header">
        <Link href="/workspace?empresas=1"><Building2 size={17} /> Minhas empresas</Link>
        <div className="workspace-actions">
          {enabledSocialProviders().length > 0 && <Link href="/conta">Minha conta</Link>}
          {passkeyOrigin() && <Link href="/passkeys">Passkeys</Link>}
          <form action={logout}><button className="quiet-button" type="submit"><LogOut size={17} /> Sair</button></form>
        </div>
      </header>
      <main className="board">
        <div className="board-title"><div><p className="muted">{organization.name}</p><h1>{section ? sections[section].title : "Visão geral"}</h1></div></div>
        {children}
      </main>
    </div>
  </div>;
}
