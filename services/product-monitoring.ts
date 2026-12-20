import { and, asc, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { getDatabase } from "../db/client";
import { auditEvents, batchActions, batchNotices, documents, memberships, monitoredBatches, monitoredProductCategories, monitoredProducts, monitoringFiles, productMonitoring, users } from "../db/schema";
import { daysBetween, documentStatus, localDate } from "../domain/document-status";
import { alertResponsibleRoles, type PermissionAction } from "../domain/permissions";
import { withWorkspace, WorkspaceInputError } from "./workspace";

export const defaultAlertDays = [180, 90, 60, 30, 15, 7, 1, 0];
export const dispositions = ["Devolução ao fornecedor", "Segregação", "Recolhimento", "Descarte", "Consumo integral", "Encerramento", "Outra"] as const;

const required = z.string().trim().min(1).max(160);
const optional = z.string().trim().max(1000).transform(value => value || null);
const optionalDate = z.iso.date().or(z.literal("").transform(() => null));
const optionalId = z.uuid().or(z.literal("").transform(() => null));
const customFields = optional.refine(value => !value || value.split(/\r?\n/).every(
  line => !line.trim() || /^[^=]+=[^=].*$/.test(line.trim()),
)).optional();
const alertDays = z.string().trim().max(100)
  .refine(value => !value || /^\d{1,4}(\s*,\s*\d{1,4})*$/.test(value))
  .transform(value => value ? [...new Set(value.split(",").map(Number))].sort((a, b) => b - a) : null)
  .refine(value => value === null || value.every(day => day <= 3650));

const inputSchema = z.discriminatedUnion("action", [
  z.object({action:z.literal("toggle"), enabled:z.enum(["true", "false"])}),
  z.object({action:z.literal("email-alerts"), enabled:z.enum(["true", "false"])}),
  z.object({action:z.literal("category"), name:required, alertDays}),
  z.object({
    action:z.literal("product"), id:z.uuid().optional(), name:required, category:required, subcategory:optional,
    manufacturer:optional, brand:optional, description:optional, barcode:optional, internalCode:optional,
    registration:optional, unit:optional, storage:optional, alertDays:alertDays.optional(), customFields,
  }),
  z.object({
    action:z.literal("batch"), id:z.uuid().optional(), productId:z.uuid(), code:required, manufacturedOn:optionalDate,
    expiryDate:z.iso.date(), referenceQuantity:z.string().trim().regex(/^(?:\d{1,12}(?:[.,]\d{1,4})?)?$/)
      .transform(value => value.replace(",", ".") || null),
    supplier:optional, branch:optional, location:optional, responsibleId:optionalId, notes:optional, alertDays, customFields, documentId:optionalId.optional(),
  }).refine(input => !input.manufacturedOn || input.manufacturedOn <= input.expiryDate),
  z.object({action:z.literal("disposition"), id:z.uuid(), kind:z.enum(dispositions), notes:optional,
    customKind:required.or(z.literal("")).optional(), documentId:optionalId.optional()})
    .refine(input => input.kind !== "Outra" || (input.customKind ? !dispositions.some(kind =>
      kind.toLocaleLowerCase("pt-BR") === input.customKind?.toLocaleLowerCase("pt-BR")) : !!input.notes)),
]);

type Database = Pick<ReturnType<typeof getDatabase>, "select">;

export async function monitoringEnabled(db: Database, organizationId: string) {
  const [row] = await db.select().from(productMonitoring).where(eq(productMonitoring.organizationId, organizationId));
  return row?.enabled === true;
}

// Ligar o módulo, alertas por e-mail e categorias são configurações
// (owner/admin); produtos, lotes e providências são conteúdo
// (owner/admin/editor).
const mutationPermission: Record<string, PermissionAction> = {
  toggle: "settings", "email-alerts": "settings", category: "settings",
  product: "write-content", batch: "write-content", disposition: "write-content",
};

export async function mutateProductMonitoring<T extends PgQueryResultHKT>(db: PgDatabase<T>, actorId: string, organizationId: string, raw: unknown) {
  const input = inputSchema.parse(raw);
  return withWorkspace(db, actorId, organizationId, mutationPermission[input.action], async tx => {
    const now = new Date();
    let targetId: string | undefined;
    if (input.action === "toggle") {
      const enabled = input.enabled === "true";
      await tx.insert(productMonitoring).values({organizationId, enabled})
        .onConflictDoUpdate({target:productMonitoring.organizationId,set:{enabled}});
      targetId = organizationId;
    } else {
      const [settings] = await tx.select().from(productMonitoring)
        .where(eq(productMonitoring.organizationId, organizationId))
        .for(input.action === "email-alerts" ? "update" : "share");
      if (!settings?.enabled) throw new WorkspaceInputError();
      if ((input.action === "batch" || input.action === "disposition") && input.documentId) {
        const [document] = await tx.select({id:documents.id}).from(documents).where(and(
          eq(documents.organizationId,organizationId),eq(documents.id,input.documentId),isNull(documents.archivedAt),
        )).for("share");
        if (!document && input.action === "disposition") throw new WorkspaceInputError();
        if (!document && input.action === "batch") {
          const [existing] = input.id ? await tx.select({documentId:monitoredBatches.documentId}).from(monitoredBatches)
            .where(and(eq(monitoredBatches.organizationId,organizationId),eq(monitoredBatches.id,input.id))) : [];
          if (existing?.documentId !== input.documentId) throw new WorkspaceInputError();
        }
      }
      if (input.action === "email-alerts") {
        await tx.update(productMonitoring).set({emailAlerts:input.enabled === "true"})
          .where(eq(productMonitoring.organizationId,organizationId));
        targetId = organizationId;
      } else if (input.action === "category") {
        const { name, alertDays } = input;
        await tx.insert(monitoredProductCategories).values({organizationId,name,alertDays})
          .onConflictDoUpdate({target:[monitoredProductCategories.organizationId,monitoredProductCategories.name],set:{alertDays}});
        targetId = organizationId;
      } else if (input.action === "product") {
        const { action: _action, id, ...fields } = input;
        void _action;
        await tx.insert(monitoredProductCategories).values({organizationId,name:fields.category}).onConflictDoNothing();
        const [row] = id
          ? await tx.update(monitoredProducts).set({...fields,updatedAt:now})
            .where(and(eq(monitoredProducts.organizationId,organizationId),eq(monitoredProducts.id,id))).returning()
          : await tx.insert(monitoredProducts).values({...fields,organizationId}).returning();
        targetId = row?.id;
      } else if (input.action === "batch") {
        const { action: _action, id, ...fields } = input;
        void _action;
        const [product] = await tx.select({id:monitoredProducts.id}).from(monitoredProducts)
          .where(and(eq(monitoredProducts.organizationId,organizationId),eq(monitoredProducts.id,fields.productId)));
        if (!product) throw new WorkspaceInputError();
        if (fields.responsibleId) {
          // Responsável por alertas: owner/admin/editor com e-mail verificado.
          const [member] = await tx.select({id:memberships.userId}).from(memberships)
            .innerJoin(users,eq(users.id,memberships.userId))
            .where(and(eq(memberships.organizationId,organizationId),eq(memberships.userId,fields.responsibleId),
              inArray(memberships.role,alertResponsibleRoles),isNotNull(users.emailVerified)));
          if (!member) throw new WorkspaceInputError();
        }
        const scope = id ? and(eq(monitoredBatches.organizationId,organizationId),eq(monitoredBatches.id,id),isNull(monitoredBatches.closedAt)) : undefined;
        const [existing] = id ? await tx.select().from(monitoredBatches).where(scope).for("update") : [];
        if (id && !existing) throw new WorkspaceInputError();
        const quantityUpdatedAt = fields.referenceQuantity === null ? null
          : fields.referenceQuantity === existing?.referenceQuantity ? existing.quantityUpdatedAt : now;
        const values = {...fields, quantityUpdatedAt, updatedAt:now};
        const [row] = id ? await tx.update(monitoredBatches).set(values).where(scope).returning()
          : await tx.insert(monitoredBatches).values({...values,organizationId}).onConflictDoNothing().returning();
        targetId = row?.id;
      } else {
        const [batch] = await tx.select().from(monitoredBatches).where(and(
          eq(monitoredBatches.organizationId,organizationId),eq(monitoredBatches.id,input.id),
        )).for("update");
        if (!batch || batch.closedAt) throw new WorkspaceInputError();
        await tx.insert(batchActions).values({organizationId,batchId:batch.id,actorId,
          action:input.kind === "Outra" && input.customKind ? input.customKind : input.kind,
          notes:input.notes,documentId:input.documentId});
        if (input.kind === "Encerramento") {
          await tx.update(monitoredBatches).set({closedAt:now,updatedAt:now}).where(eq(monitoredBatches.id,batch.id));
        }
        targetId = batch.id;
      }
    }
    if (!targetId) throw new WorkspaceInputError();
    await tx.insert(auditEvents).values({organizationId,actorId,action:"product-monitoring."+input.action,targetId});
    return targetId;
  });
}

export async function readProductMonitoring(db: Database, organization: {id:string; timezone:string; expiryWindow:number}) {
  const {id} = organization;
  const [products, batches, people, actions, categories, organizationDocuments, files, notices, settings] = await Promise.all([
    db.select().from(monitoredProducts).where(eq(monitoredProducts.organizationId,id)).orderBy(asc(monitoredProducts.name)),
    db.select().from(monitoredBatches).where(eq(monitoredBatches.organizationId,id)).orderBy(asc(monitoredBatches.expiryDate)),
    db.select({id:users.id,name:users.name,email:users.email,role:memberships.role,emailVerified:users.emailVerified}).from(memberships)
      .innerJoin(users,eq(users.id,memberships.userId)).where(eq(memberships.organizationId,id)),
    db.select().from(batchActions).where(eq(batchActions.organizationId,id)).orderBy(desc(batchActions.createdAt)),
    db.select().from(monitoredProductCategories).where(eq(monitoredProductCategories.organizationId,id)).orderBy(asc(monitoredProductCategories.name)),
    db.select({id:documents.id,title:documents.title,archivedAt:documents.archivedAt}).from(documents)
      .where(eq(documents.organizationId,id)).orderBy(asc(documents.title)),
    db.select({id:monitoringFiles.id,name:monitoringFiles.name,mediaType:monitoringFiles.mediaType,productId:monitoringFiles.productId,batchId:monitoringFiles.batchId})
      .from(monitoringFiles).where(eq(monitoringFiles.organizationId,id)).orderBy(desc(monitoringFiles.createdAt)),
    db.select().from(batchNotices).where(eq(batchNotices.organizationId,id)).orderBy(desc(batchNotices.createdAt)),
    db.select({emailAlerts:productMonitoring.emailAlerts}).from(productMonitoring).where(eq(productMonitoring.organizationId,id)),
  ]);
  const byProduct = new Map(products.map(product => [product.id, product]));
  const categoryAlerts = new Map(categories.map(category => [category.name, category.alertDays]));
  const today = localDate(new Date(),organization.timezone);
  return { products, people, actions, categories, documents:organizationDocuments, files, notices,
    emailAlerts:settings[0]?.emailAlerts === true, today, batches: batches.map(batch => {
    const days = daysBetween(today,batch.expiryDate);
    const product = byProduct.get(batch.productId);
    const rules = batch.alertDays ?? product?.alertDays ?? categoryAlerts.get(product?.category ?? "") ?? defaultAlertDays;
    return {
      ...batch, days,
      status:documentStatus({expiry:batch.expiryDate},today,organization.expiryWindow),
      alert: rules.findLast(day => days <= day),
    };
  }) };
}

export type BatchFilters = {q?:string; status?:string; mes?:string; categoria?:string; unidade?:string; responsavel?:string; produtoId?:string};

export function filterMonitoredBatches(data: Awaited<ReturnType<typeof readProductMonitoring>>, filters: BatchFilters) {
  const products = new Map(data.products.map(product => [product.id, product]));
  const people = new Map(data.people.map(person => [person.id, person.name ?? person.email]));
  const query = typeof filters.q === "string" ? filters.q.trim().toLocaleLowerCase("pt-BR") : "";
  return data.batches.filter(batch => {
    const product = products.get(batch.productId);
    const status = batch.closedAt ? "closed" : batch.status;
    return (!filters.status || status === filters.status)
      && (!filters.mes || batch.expiryDate.startsWith(filters.mes + "-"))
      && (!filters.categoria || filters.categoria === product?.category)
      && (!filters.unidade || filters.unidade === batch.branch)
      && (!filters.responsavel || filters.responsavel === batch.responsibleId)
      && (!filters.produtoId || filters.produtoId === batch.productId)
      && (!query || [product?.name, product?.category, batch.code, batch.branch, people.get(batch.responsibleId ?? "")]
        .some(value => value?.toLocaleLowerCase("pt-BR").includes(query)));
  });
}
