// Matriz de permissões da equipe (Fase 3). Um lugar só decide; o resto
// pergunta. Papéis ativos no lançamento: owner, admin, editor e viewer.
// manager e external continuam no enum do banco, sem uso e sem acesso, até
// haver demanda.

export type MemberRole = "owner" | "admin" | "manager" | "editor" | "viewer" | "external";
export type ActiveRole = "owner" | "admin" | "editor" | "viewer";
// Papel que um convite pode conceder: nunca owner (propriedade só muda por
// transferência feita pelo owner atual).
export type InvitableRole = "admin" | "editor" | "viewer";

export type PermissionAction =
  // Ver documentos, lotes, calendário, relatórios e exportar.
  | "read"
  // Criar/editar/arquivar documentos, lotes e demais registros de conteúdo.
  | "write-content"
  // Configurações da empresa: alertas, categorias, preferências, auditoria.
  | "settings"
  // Convidar, remover e trocar papel de membros.
  | "team"
  // Assinatura/cobrança: Checkout e Billing Portal. Só o owner.
  | "billing"
  // Excluir a organização e transferir a propriedade. Só o owner.
  | "organization-owner";

const matrix: Record<PermissionAction, readonly ActiveRole[]> = {
  read: ["owner", "admin", "editor", "viewer"],
  "write-content": ["owner", "admin", "editor"],
  settings: ["owner", "admin"],
  team: ["owner", "admin"],
  billing: ["owner"],
  "organization-owner": ["owner"],
};

export function can(role: MemberRole, action: PermissionAction): boolean {
  return (matrix[action] as readonly MemberRole[]).includes(role);
}

// Papéis com a permissão, para consultas (inArray) sem repetir a matriz.
export function rolesWith(action: PermissionAction): ActiveRole[] {
  return [...matrix[action]];
}

export const activeRoles: readonly ActiveRole[] = ["owner", "admin", "editor", "viewer"];
export const invitableRoles: readonly InvitableRole[] = ["admin", "editor", "viewer"];

export const roleLabels: Record<MemberRole, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  manager: "Gerente",
  editor: "Editor",
  viewer: "Visualizador",
  external: "Externo",
};

export const roleDescriptions: Record<InvitableRole, string> = {
  admin: "Gerencia conteúdo, configurações e equipe. Não acessa a cobrança.",
  editor: "Cria e edita documentos e lotes e pode ser responsável por alertas.",
  viewer: "Somente leitura: vê documentos, lotes e calendário e exporta relatórios.",
};

// Responsável por alertas de documento/lote: quem escreve conteúdo e tem
// e-mail verificado (a verificação é conferida na consulta). Editor pode;
// viewer não, porque não consegue agir sobre o vencimento.
export function canBeAlertResponsible(role: MemberRole): boolean {
  return can(role, "write-content");
}

export const alertResponsibleRoles: ActiveRole[] = rolesWith("write-content");

// Admin não mexe no owner nem promove alguém a owner. Owner pode trocar o
// papel de qualquer membro, exceto rebaixar o último owner (a contagem de
// owners é conferida no serviço, dentro da transação).
export function canChangeMemberRole(
  actorRole: MemberRole, targetRole: MemberRole, newRole: MemberRole,
): boolean {
  if (!can(actorRole, "team")) return false;
  if (newRole === "owner") return false; // propriedade só por transferência
  if (!invitableRoles.includes(newRole as InvitableRole)) return false;
  if (targetRole === "owner") return actorRole === "owner";
  return true;
}

export function canRemoveMember(actorRole: MemberRole, targetRole: MemberRole): boolean {
  if (!can(actorRole, "team")) return false;
  if (targetRole === "owner") return actorRole === "owner";
  return true;
}
