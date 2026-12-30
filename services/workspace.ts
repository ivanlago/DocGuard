import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { auditEvents, categories, contracts, documentNotices, documentRequests, documents, entities, memberships, organizations, users } from "../db/schema";
import { defaultDocumentAlertDays, documentAlertDayOptions } from "./document-notices";
import { documentStatus, localDate } from "../domain/document-status";
import { alertResponsibleRoles, rolesWith, type MemberRole, type PermissionAction } from "../domain/permissions";
import { assertBillingWritable, assertCanCreateCompany, assertCanCreateDocument } from "./billing";

export const entityKinds = ["Empresa", "Filial", "Colaborador", "Fornecedor", "Veículo", "Equipamento", "Imóvel"] as const;
const title = z.string().trim().min(2).max(160);
const optionalText = z.literal("").transform(() => null).or(z.string().trim().max(160));
const optionalDate = z.literal("").transform(() => null).or(z.iso.date());
const optionalId = z.literal("").transform(() => null).or(z.uuid());
const id = z.uuid().optional();
const dateOrder = (start: string | null, end: string | null) => !start || !end || start <= end;
const mutation = z.discriminatedUnion("action", [
  z.object({ action: z.literal("document"), id, title, categoryId: optionalId, issueDate: optionalDate, expiryDate: optionalDate, issuer: optionalText, number: optionalText, responsibleId: optionalId.optional() })
    .refine((data) => dateOrder(data.issueDate, data.expiryDate)),
  z.object({ action: z.literal("archive"), id: z.uuid() }),
  z.object({ action: z.literal("entity"), id, name: title, kind: z.enum(entityKinds) }),
  z.object({ action: z.literal("request"), id, title, recipient: title, dueDate: z.iso.date() }),
  z.object({ action: z.literal("complete"), id: z.uuid() }),
  z.object({ action: z.literal("contract"), id, title, counterparty: title, startDate: optionalDate, endDate: optionalDate, noticeDays: z.coerce.number().int().min(0).max(3650) })
    .refine((data) => dateOrder(data.startDate, data.endDate)),
  z.object({ action: z.literal("category"), id, name: title, requiresExpiry: z.literal("on").optional() }),
  z.object({ action: z.literal("settings"), name: title, expiryWindow: z.coerce.number().int().min(0).max(3650),
    documentAlertsEnabled: z.literal("on").optional(),
    documentAlertDays: z.union([z.array(z.coerce.number().int()), z.coerce.number().int()]).optional()
      .transform((value) => value === undefined ? undefined : Array.isArray(value) ? value : [value])
      .refine((value) => value === undefined || value.every((day) => documentAlertDayOptions.includes(day))) }),
]);

export class WorkspaceInputError extends Error {}

// Escopo autorizado pela matriz de permissões (domain/permissions.ts):
// retorna undefined para quem não é membro ou não tem a permissão pedida,
// sem distinguir os dois casos para fora.
export async function withWorkspace<T extends PgQueryResultHKT, R>(
  db: PgDatabase<T>, actorId: string, organizationId: string, action: PermissionAction,
  work: (tx: PgDatabase<T>, organization: typeof organizations.$inferSelect, role: MemberRole) => Promise<R>,
): Promise<R | undefined> {
  if (!z.uuid().safeParse(organizationId).success) return undefined;
  return db.transaction(async (tx) => {
    const [scope] = await tx.select({ organization: organizations, role: memberships.role }).from(memberships)
      .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
      .where(and(eq(memberships.organizationId, organizationId), eq(memberships.userId, actorId),
        inArray(memberships.role, rolesWith(action))))
      .for("share", { of: memberships });
    return scope && work(tx, scope.organization, scope.role);
  });
}

// Leitura do painel (qualquer papel ativo). Mantido para as rotas de leitura
// e exportação; escrita e configurações pedem a permissão própria.
export async function withManagedWorkspace<T extends PgQueryResultHKT, R>(
  db: PgDatabase<T>, actorId: string, organizationId: string,
  work: (tx: PgDatabase<T>, organization: typeof organizations.$inferSelect, role: MemberRole) => Promise<R>,
): Promise<R | undefined> {
  return withWorkspace(db, actorId, organizationId, "read", work);
}

export async function readInventory<T extends PgQueryResultHKT>(db: PgDatabase<T>, organization: typeof organizations.$inferSelect) {
  const rows = await db.select({
    id: documents.id, title: documents.title, issuer: documents.issuer, number: documents.number, issueDate: documents.issueDate,
    expiry: documents.expiryDate, archivedAt: documents.archivedAt, needsReview: documents.needsReview,
    categoryId: documents.categoryId, category: categories.name, requiresExpiry: categories.requiresExpiry,
    responsibleId: documents.responsibleId, responsibleName: users.name, responsibleEmail: users.email,
  }).from(documents).leftJoin(categories, and(eq(categories.id, documents.categoryId), eq(categories.organizationId, documents.organizationId)))
    .leftJoin(users, eq(users.id, documents.responsibleId))
    .where(eq(documents.organizationId, organization.id)).orderBy(asc(documents.expiryDate), asc(documents.title), asc(documents.id));
  const today = localDate(new Date(), organization.timezone);
  return rows.map((row) => ({ ...row, status: documentStatus({
    expiry: row.expiry, archived: !!row.archivedAt, needsReview: row.needsReview, requiresExpiry: !!row.requiresExpiry,
  }, today, organization.expiryWindow) }));
}

export const documentLabels = {
  archived: "Arquivado", review: "Em revisão", incomplete: "Incompleto", "no-expiry": "Sem validade",
  expired: "Vencido", today: "Vence hoje", upcoming: "A vencer", valid: "Válido",
};

// Categorias e preferências são configurações (owner/admin); o restante é
// conteúdo (owner/admin/editor). Viewer não escreve nem pela API direta.
const mutationPermission: Record<string, PermissionAction> = {
  document: "write-content", archive: "write-content", entity: "write-content",
  request: "write-content", complete: "write-content", contract: "write-content",
  category: "settings", settings: "settings",
};

export async function mutateWorkspace<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string, raw: unknown,
) {
  const input = mutation.parse(raw);
  return withWorkspace(db, actorId, organizationId, mutationPermission[input.action], async (tx) => {
    const { action } = input;
    const now = new Date();
    // Somente-leitura (trial vencido, inadimplência além da carência ou
    // cancelamento): arquivar e ajustar configurações continuam permitidos.
    if (action !== "archive" && action !== "settings") {
      await assertBillingWritable(tx, organizationId, now);
    }
    let targetId: string | undefined;
    switch (input.action) {
      case "document": {
        const { title, categoryId, issueDate, expiryDate, issuer, number } = input;
        const responsibleId = input.responsibleId ?? null;
        if (responsibleId) {
          const [member] = await tx.select({ id: memberships.userId }).from(memberships)
            .innerJoin(users, eq(users.id, memberships.userId))
            .where(and(eq(memberships.organizationId, organizationId), eq(memberships.userId, responsibleId),
              inArray(memberships.role, alertResponsibleRoles), isNotNull(users.emailVerified)));
          if (!member) throw new WorkspaceInputError();
        }
        if (categoryId) {
          const [category] = await tx.select({ id: categories.id }).from(categories)
            .where(and(eq(categories.organizationId, organizationId), eq(categories.id, categoryId)));
          if (!category) throw new WorkspaceInputError();
        }
        if (!input.id) await assertCanCreateDocument(tx, organizationId, now);
        const values = { title, categoryId, issueDate, expiryDate, issuer, number, responsibleId };
        const [row] = input.id
          ? await tx.update(documents).set({ ...values, updatedAt: now })
            .where(and(eq(documents.organizationId, organizationId), eq(documents.id, input.id), isNull(documents.archivedAt))).returning({ id: documents.id })
          : await tx.insert(documents).values({ organizationId, ...values }).returning({ id: documents.id });
        targetId = row?.id;
        break;
      }
      case "archive":
        [targetId] = (await tx.update(documents).set({ archivedAt: now, updatedAt: now })
          .where(and(eq(documents.organizationId, organizationId), eq(documents.id, input.id), sql`${documents.archivedAt} is null`))
          .returning({ id: documents.id })).map(({ id }) => id);
        break;
      case "entity": {
        if (!input.id && (input.kind === "Empresa" || input.kind === "Filial")) {
          await assertCanCreateCompany(tx, organizationId, now);
        }
        const values = { name: input.name, kind: input.kind };
        const [row] = input.id
          ? await tx.update(entities).set({ ...values, updatedAt: now })
            .where(and(eq(entities.organizationId, organizationId), eq(entities.id, input.id))).returning({ id: entities.id })
          : await tx.insert(entities).values({ organizationId, ...values }).onConflictDoNothing().returning({ id: entities.id });
        targetId = row?.id;
        break;
      }
      case "request": {
        const values = { title: input.title, recipient: input.recipient, dueDate: input.dueDate };
        const [row] = input.id
          ? await tx.update(documentRequests).set({ ...values, updatedAt: now })
            .where(and(eq(documentRequests.organizationId, organizationId), eq(documentRequests.id, input.id), isNull(documentRequests.completedAt))).returning({ id: documentRequests.id })
          : await tx.insert(documentRequests).values({ organizationId, ...values }).returning({ id: documentRequests.id });
        targetId = row?.id;
        break;
      }
      case "complete":
        [targetId] = (await tx.update(documentRequests).set({ completedAt: now, updatedAt: now })
          .where(and(eq(documentRequests.organizationId, organizationId), eq(documentRequests.id, input.id), sql`${documentRequests.completedAt} is null`))
          .returning({ id: documentRequests.id })).map(({ id }) => id);
        break;
      case "contract": {
        const values = { title: input.title, counterparty: input.counterparty, startDate: input.startDate,
          endDate: input.endDate, noticeDays: input.noticeDays };
        const [row] = input.id
          ? await tx.update(contracts).set({ ...values, updatedAt: now })
            .where(and(eq(contracts.organizationId, organizationId), eq(contracts.id, input.id))).returning({ id: contracts.id })
          : await tx.insert(contracts).values({ organizationId, ...values }).returning({ id: contracts.id });
        targetId = row?.id;
        break;
      }
      case "category": {
        const values = { name: input.name, requiresExpiry: input.requiresExpiry === "on" };
        const [row] = input.id
          ? await tx.update(categories).set({ ...values, updatedAt: now })
            .where(and(eq(categories.organizationId, organizationId), eq(categories.id, input.id))).returning({ id: categories.id })
          : await tx.insert(categories).values({ organizationId, ...values }).onConflictDoNothing().returning({ id: categories.id });
        targetId = row?.id;
        break;
      }
      case "settings": {
        // Sem nenhuma faixa marcada, volta ao padrão em vez de deixar a empresa sem alertas.
        const chosen = [...new Set(input.documentAlertDays ?? [])].sort((a, b) => b - a);
        await tx.update(organizations).set({ name: input.name, expiryWindow: input.expiryWindow,
          documentAlertsEnabled: input.documentAlertsEnabled === "on",
          documentAlertDays: chosen.length ? chosen : defaultDocumentAlertDays, updatedAt: now })
          .where(eq(organizations.id, organizationId));
        targetId = organizationId;
        break;
      }
    }
    if (!targetId) throw new WorkspaceInputError();
    const editing = "id" in input && input.id && action !== "archive" && action !== "complete";
    await tx.insert(auditEvents).values({ organizationId, actorId, action: editing ? action + ".updated" : action, targetId });
    return targetId;
  });
}

export function readCategories<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select().from(categories).where(eq(categories.organizationId, organizationId)).orderBy(asc(categories.name));
}
export function readEntities<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select().from(entities).where(eq(entities.organizationId, organizationId)).orderBy(asc(entities.name));
}
export function readRequests<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select().from(documentRequests).where(eq(documentRequests.organizationId, organizationId)).orderBy(asc(documentRequests.dueDate));
}
export function readContracts<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select().from(contracts).where(eq(contracts.organizationId, organizationId)).orderBy(asc(contracts.endDate));
}
export function readAudit<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select({ id: auditEvents.id, date: auditEvents.createdAt, action: auditEvents.action, actor: auditEvents.actorId })
    .from(auditEvents).where(eq(auditEvents.organizationId, organizationId)).orderBy(desc(auditEvents.createdAt)).limit(100);
}


// Quem pode ser responsável por alertas de documento: owner/admin/editor
// com e-mail verificado.
export function readResponsibleMembers<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select({ id: users.id, name: users.name, email: users.email, role: memberships.role })
    .from(memberships).innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(memberships.organizationId, organizationId), inArray(memberships.role, alertResponsibleRoles),
      isNotNull(users.emailVerified)))
    .orderBy(asc(users.name), asc(users.email));
}
export function readDocumentNotices<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  return db.select({ id: documentNotices.id, title: documents.title, expiryDate: documentNotices.expiryDate,
      threshold: documentNotices.threshold, mailState: documentNotices.mailState,
      mailSentAt: documentNotices.mailSentAt, createdAt: documentNotices.createdAt })
    .from(documentNotices)
    .innerJoin(documents, and(eq(documents.id, documentNotices.documentId),
      eq(documents.organizationId, documentNotices.organizationId)))
    .where(eq(documentNotices.organizationId, organizationId))
    .orderBy(desc(documentNotices.createdAt), desc(documentNotices.id)).limit(30);
}
