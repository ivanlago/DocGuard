import { createHash, randomBytes } from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { auditEvents, documents, invitations, memberships, monitoredBatches, organizations, users } from "../db/schema";
import {
  can, canChangeMemberRole, canRemoveMember, invitableRoles, roleLabels,
  type InvitableRole, type MemberRole,
} from "../domain/permissions";
import { assertCanAddMember } from "./billing";
import { loginEmail } from "./email-access";
import { logger } from "./logger";

export const invitationLifetimeDays = 7;

export type InvitationErrorReason =
  | "forbidden" | "invalid-email" | "invalid-role" | "already-member"
  | "already-invited" | "invalid" | "expired" | "revoked" | "accepted"
  | "email-mismatch" | "unverified" | "last-owner" | "owner-protected"
  | "self" | "not-found";

export class InvitationError extends Error {
  constructor(public reason: InvitationErrorReason) {
    super(reason);
  }
}

export type InvitationRow = typeof invitations.$inferSelect;

export function hashInvitationToken(token: string) {
  return createHash("sha256").update("expirion-invitation:" + token).digest("hex");
}

function newToken() {
  return randomBytes(32).toString("base64url");
}

export function validInvitationToken(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

function expiryFrom(now: Date) {
  return new Date(now.getTime() + invitationLifetimeDays * 24 * 60 * 60 * 1000);
}

// Estado efetivo: pendente vencido conta como expirado mesmo antes de a
// linha ser marcada (a marcação acontece na próxima escrita da equipe).
export function effectiveInvitationStatus(
  invitation: Pick<InvitationRow, "status" | "expiresAt">, now = new Date(),
) {
  return invitation.status === "pending" && invitation.expiresAt <= now
    ? "expired" as const
    : invitation.status;
}

type Tx<T extends PgQueryResultHKT> = PgDatabase<T>;

// Trava a linha da organização primeiro em toda escrita da equipe: serializa
// convites, aceites e remoções da mesma empresa (limite de membros e último
// owner valem sob concorrência) e mantém uma ordem de travas única.
async function lockOrganization<T extends PgQueryResultHKT>(tx: Tx<T>, organizationId: string) {
  const [organization] = await tx.select().from(organizations)
    .where(eq(organizations.id, organizationId)).for("update");
  return organization ?? null;
}

// Escopo de gestão da equipe. Retorna null para quem não é membro (a tela
// responde 404, sem vazar a empresa) e lança "forbidden" para membro sem a
// permissão de equipe (editor/viewer).
async function teamScope<T extends PgQueryResultHKT>(
  tx: Tx<T>, actorId: string, organizationId: string,
) {
  const organization = await lockOrganization(tx, organizationId);
  if (!organization) return null;
  const [actor] = await tx.select({ role: memberships.role }).from(memberships)
    .where(and(eq(memberships.organizationId, organizationId), eq(memberships.userId, actorId)));
  if (!actor) return null;
  if (!can(actor.role, "team")) throw new InvitationError("forbidden");
  return { organization, actorRole: actor.role };
}

async function audit<T extends PgQueryResultHKT>(
  tx: Tx<T>, organizationId: string, actorId: string, action: string, targetId: string,
) {
  await tx.insert(auditEvents).values({ organizationId, actorId, action, targetId });
}

export type CreatedInvitation = {
  invitation: InvitationRow;
  token: string;
  organizationName: string;
};

// Cria o convite e devolve o token puro uma única vez, para o e-mail. No
// banco fica só o hash. Convite pendente conta no limite de membros.
export async function createInvitation<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string,
  raw: { email: unknown; role: unknown }, now = new Date(),
): Promise<CreatedInvitation | null> {
  const email = loginEmail.safeParse(raw.email);
  if (!email.success) throw new InvitationError("invalid-email");
  if (!invitableRoles.includes(raw.role as InvitableRole)) {
    throw new InvitationError("invalid-role");
  }
  const role = raw.role as InvitableRole;
  return db.transaction(async (tx) => {
    const scope = await teamScope(tx, actorId, organizationId);
    if (!scope) return null;

    const [member] = await tx.select({ id: memberships.id }).from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(and(eq(memberships.organizationId, organizationId),
        sql`lower(${users.email}) = ${email.data}`));
    if (member) throw new InvitationError("already-member");

    const [pending] = await tx.select().from(invitations)
      .where(and(eq(invitations.organizationId, organizationId),
        eq(invitations.email, email.data), eq(invitations.status, "pending")))
      .for("update");
    if (pending) {
      if (pending.expiresAt > now) throw new InvitationError("already-invited");
      await tx.update(invitations).set({ status: "expired", updatedAt: now })
        .where(eq(invitations.id, pending.id));
    }

    await assertCanAddMember(tx, organizationId, now);

    const token = newToken();
    const [invitation] = await tx.insert(invitations).values({
      organizationId, email: email.data, role,
      tokenHash: hashInvitationToken(token),
      invitedById: actorId, expiresAt: expiryFrom(now),
    }).returning();
    await audit(tx, organizationId, actorId, "team.invitation.created", invitation.id);
    return { invitation, token, organizationName: scope.organization.name };
  });
}

// Reenviar gira o token (o link anterior morre) e renova os 7 dias. Convite
// expirado pode ser reenviado; aceito ou revogado, não.
export async function resendInvitation<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string, invitationId: string,
  now = new Date(),
): Promise<CreatedInvitation | null> {
  return db.transaction(async (tx) => {
    const scope = await teamScope(tx, actorId, organizationId);
    if (!scope) return null;
    const [invitation] = await tx.select().from(invitations)
      .where(and(eq(invitations.organizationId, organizationId), eq(invitations.id, invitationId)))
      .for("update");
    if (!invitation) throw new InvitationError("not-found");
    if (invitation.status === "accepted") throw new InvitationError("accepted");
    if (invitation.status === "revoked") throw new InvitationError("revoked");
    if (invitation.status === "expired") {
      const [other] = await tx.select({ id: invitations.id }).from(invitations)
        .where(and(eq(invitations.organizationId, organizationId),
          eq(invitations.email, invitation.email), eq(invitations.status, "pending")));
      if (other) throw new InvitationError("already-invited");
    }
    const token = newToken();
    const [updated] = await tx.update(invitations).set({
      tokenHash: hashInvitationToken(token), status: "pending",
      expiresAt: expiryFrom(now), updatedAt: now,
    }).where(eq(invitations.id, invitation.id)).returning();
    await audit(tx, organizationId, actorId, "team.invitation.resent", invitation.id);
    return { invitation: updated, token, organizationName: scope.organization.name };
  });
}

export async function revokeInvitation<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string, invitationId: string,
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    const scope = await teamScope(tx, actorId, organizationId);
    if (!scope) return null;
    const [invitation] = await tx.select().from(invitations)
      .where(and(eq(invitations.organizationId, organizationId), eq(invitations.id, invitationId)))
      .for("update");
    if (!invitation) throw new InvitationError("not-found");
    if (invitation.status === "accepted") throw new InvitationError("accepted");
    if (invitation.status === "revoked") throw new InvitationError("revoked");
    await tx.update(invitations).set({ status: "revoked", updatedAt: now })
      .where(eq(invitations.id, invitation.id));
    await audit(tx, organizationId, actorId, "team.invitation.revoked", invitation.id);
    return invitation.id;
  });
}

// Leitura para a tela de aceite: quem tem o link vê empresa, papel e e-mail
// convidado. O aceite em si exige sessão com esse e-mail verificado.
export async function readInvitationByToken<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, token: string, now = new Date(),
) {
  if (!validInvitationToken(token)) return null;
  const [row] = await db.select({
    id: invitations.id, organizationId: invitations.organizationId,
    organizationName: organizations.name, email: invitations.email,
    role: invitations.role, status: invitations.status, expiresAt: invitations.expiresAt,
  }).from(invitations)
    .innerJoin(organizations, eq(organizations.id, invitations.organizationId))
    .where(eq(invitations.tokenHash, hashInvitationToken(token)));
  if (!row) return null;
  return { ...row, status: effectiveInvitationStatus(row, now) };
}

// Aceite amarrado ao e-mail convidado: link vazado não vira acesso de outra
// pessoa. O lugar no plano já foi reservado no convite, então o aceite não
// reconfere limite nem somente-leitura — o convite vira membro, sem dupla
// contagem.
export async function acceptInvitation<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, userId: string, token: string, now = new Date(),
) {
  if (!validInvitationToken(token)) throw new InvitationError("invalid");
  const tokenHash = hashInvitationToken(token);
  const [found] = await db.select({ organizationId: invitations.organizationId })
    .from(invitations).where(eq(invitations.tokenHash, tokenHash));
  if (!found) throw new InvitationError("invalid");
  return db.transaction(async (tx) => {
    await lockOrganization(tx, found.organizationId);
    const [invitation] = await tx.select().from(invitations)
      .where(eq(invitations.tokenHash, tokenHash)).for("update");
    if (!invitation) throw new InvitationError("invalid");
    const status = effectiveInvitationStatus(invitation, now);
    if (status === "accepted") throw new InvitationError("accepted");
    if (status === "revoked") throw new InvitationError("revoked");
    if (status === "expired") throw new InvitationError("expired");

    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("share");
    if (!user) throw new InvitationError("invalid");
    if (user.email.trim().toLowerCase() !== invitation.email) {
      throw new InvitationError("email-mismatch");
    }
    if (!user.emailVerified) throw new InvitationError("unverified");

    const [existing] = await tx.select({ role: memberships.role }).from(memberships)
      .where(and(eq(memberships.organizationId, invitation.organizationId),
        eq(memberships.userId, userId)));
    await tx.update(invitations).set({
      status: "accepted", acceptedById: userId, acceptedAt: now, updatedAt: now,
    }).where(eq(invitations.id, invitation.id));
    if (existing) {
      await audit(tx, invitation.organizationId, userId, "team.invitation.accepted", invitation.id);
      return { organizationId: invitation.organizationId, role: existing.role, alreadyMember: true };
    }
    await tx.insert(memberships).values({
      organizationId: invitation.organizationId, userId, role: invitation.role,
    });
    await audit(tx, invitation.organizationId, userId, "team.invitation.accepted", invitation.id);
    return { organizationId: invitation.organizationId, role: invitation.role, alreadyMember: false };
  });
}

// Membros e convites em aberto para a tela Equipe. Quem chama já conferiu a
// permissão de equipe no escopo da tela.
export async function listTeam<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const members = await db.select({
    id: users.id, name: users.name, email: users.email,
    emailVerified: users.emailVerified, role: memberships.role,
    joinedAt: memberships.createdAt,
  }).from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.organizationId, organizationId))
    .orderBy(asc(users.name), asc(users.email));
  const pending = await db.select().from(invitations)
    .where(and(eq(invitations.organizationId, organizationId),
      sql`${invitations.status} in ('pending', 'expired')`))
    .orderBy(desc(invitations.createdAt));
  const roleOrder: Record<MemberRole, number> = {
    owner: 0, admin: 1, editor: 2, viewer: 3, manager: 4, external: 5,
  };
  return {
    members: [...members].sort((a, b) => roleOrder[a.role] - roleOrder[b.role]),
    invitations: pending.map((invitation) => ({
      ...invitation, status: effectiveInvitationStatus(invitation, now),
    })),
  };
}

async function targetMembership<T extends PgQueryResultHKT>(
  tx: Tx<T>, organizationId: string, targetUserId: string,
) {
  const [target] = await tx.select().from(memberships)
    .where(and(eq(memberships.organizationId, organizationId),
      eq(memberships.userId, targetUserId)))
    .for("update");
  if (!target) throw new InvitationError("not-found");
  return target;
}

async function ownerCount<T extends PgQueryResultHKT>(tx: Tx<T>, organizationId: string) {
  const owners = await tx.select({ id: memberships.id }).from(memberships)
    .where(and(eq(memberships.organizationId, organizationId), eq(memberships.role, "owner")));
  return owners.length;
}

export async function changeMemberRole<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string,
  targetUserId: string, newRole: unknown, now = new Date(),
) {
  return db.transaction(async (tx) => {
    const scope = await teamScope(tx, actorId, organizationId);
    if (!scope) return null;
    if (targetUserId === actorId) throw new InvitationError("self");
    const target = await targetMembership(tx, organizationId, targetUserId);
    if (!canChangeMemberRole(scope.actorRole, target.role, newRole as MemberRole)) {
      throw new InvitationError(
        target.role === "owner" && scope.actorRole !== "owner" ? "owner-protected" : "invalid-role",
      );
    }
    if (target.role === "owner" && await ownerCount(tx, organizationId) <= 1) {
      throw new InvitationError("last-owner");
    }
    await tx.update(memberships).set({ role: newRole as InvitableRole, updatedAt: now })
      .where(eq(memberships.id, target.id));
    await audit(tx, organizationId, actorId, "team.member.role-changed", targetUserId);
    return targetUserId;
  });
}

// Remover revoga o acesso na hora, sem apagar histórico: auditoria e
// registros criados pela pessoa ficam; só a responsabilidade por alertas é
// desvinculada (a FK composta impediria excluir o vínculo com responsável).
export async function removeMember<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string, targetUserId: string,
) {
  return db.transaction(async (tx) => {
    const scope = await teamScope(tx, actorId, organizationId);
    if (!scope) return null;
    if (targetUserId === actorId) throw new InvitationError("self");
    const target = await targetMembership(tx, organizationId, targetUserId);
    if (!canRemoveMember(scope.actorRole, target.role)) {
      throw new InvitationError("owner-protected");
    }
    if (target.role === "owner" && await ownerCount(tx, organizationId) <= 1) {
      throw new InvitationError("last-owner");
    }
    await tx.update(documents).set({ responsibleId: null })
      .where(and(eq(documents.organizationId, organizationId),
        eq(documents.responsibleId, targetUserId)));
    await tx.update(monitoredBatches).set({ responsibleId: null })
      .where(and(eq(monitoredBatches.organizationId, organizationId),
        eq(monitoredBatches.responsibleId, targetUserId)));
    await tx.delete(memberships).where(eq(memberships.id, target.id));
    await audit(tx, organizationId, actorId, "team.member.removed", targetUserId);
    return targetUserId;
  });
}

// Transferência: o novo owner assume também a cobrança; quem transfere vira
// admin. A empresa nunca fica sem owner.
export async function transferOwnership<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string, targetUserId: string,
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    const organization = await lockOrganization(tx, organizationId);
    if (!organization) return null;
    const [actor] = await tx.select({ id: memberships.id, role: memberships.role })
      .from(memberships)
      .where(and(eq(memberships.organizationId, organizationId), eq(memberships.userId, actorId)))
      .for("update");
    if (!actor) return null;
    if (!can(actor.role, "organization-owner")) throw new InvitationError("forbidden");
    if (targetUserId === actorId) throw new InvitationError("self");
    const target = await targetMembership(tx, organizationId, targetUserId);
    if (!invitableRoles.includes(target.role as InvitableRole)) {
      throw new InvitationError("invalid-role");
    }
    await tx.update(memberships).set({ role: "owner", updatedAt: now })
      .where(eq(memberships.id, target.id));
    await tx.update(memberships).set({ role: "admin", updatedAt: now })
      .where(eq(memberships.id, actor.id));
    await audit(tx, organizationId, actorId, "team.ownership.transferred", targetUserId);
    return targetUserId;
  });
}

const escapeHtml = (value: string) => value
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

// E-mail do convite pelo Resend, com o remetente atual (EMAIL_FROM). Retorna
// false sem lançar quando o envio não está configurado ou falha: o convite
// continua válido e pode ser reenviado pela tela Equipe.
export async function sendInvitationEmail(
  created: CreatedInvitation,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const key = env.RESEND_API_KEY;
  const from = env.EMAIL_FROM;
  const appUrl = env.AUTH_URL;
  if (!key || !from || !appUrl) {
    logger.warn("email.invitation_disabled", {
      organizationId: created.invitation.organizationId, reason: "not_configured",
    });
    return false;
  }
  const { invitation, token, organizationName } = created;
  const link = new URL("/convite/" + token, appUrl).toString();
  const role = roleLabels[invitation.role];
  const expires = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" })
    .format(invitation.expiresAt);
  const subject = `Convite para participar de ${organizationName} no Expirion`;
  const text = [
    `Você foi convidado para participar de ${organizationName} no Expirion como ${role}.`,
    "",
    `Aceite o convite entrando ou criando uma conta com este e-mail (${invitation.email}):`,
    link,
    "",
    `O link é de uso único e expira em ${expires} (${invitationLifetimeDays} dias).`,
    "Se você não esperava este convite, pode ignorá-lo.",
  ].join("\n");
  const html = `<html lang="pt-BR"><body><h1>${escapeHtml(subject)}</h1>`
    + `<p>Você foi convidado para participar de <strong>${escapeHtml(organizationName)}</strong> `
    + `no Expirion como <strong>${escapeHtml(role)}</strong>.</p>`
    + `<p>Aceite o convite entrando ou criando uma conta com este e-mail (${escapeHtml(invitation.email)}):</p>`
    + `<p><a href="${escapeHtml(link)}">Aceitar convite</a></p>`
    + `<p>O link é de uso único e expira em ${escapeHtml(expires)} (${invitationLifetimeDays} dias). `
    + `Se você não esperava este convite, pode ignorá-lo.</p></body></html>`;
  const response = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `invitation/${invitation.id}/${invitation.tokenHash.slice(0, 16)}`,
    },
    body: JSON.stringify({ from, to: [invitation.email], subject, text, html }),
  }).catch(() => null);
  if (response?.ok) {
    logger.info("email.invitation_sent", {
      organizationId: invitation.organizationId, invitationId: invitation.id,
    });
    return true;
  }
  await logger.error("email.invitation_failed", {
    organizationId: invitation.organizationId, invitationId: invitation.id,
    providerStatus: response?.status ?? null,
  });
  return false;
}
