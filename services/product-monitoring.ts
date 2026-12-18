import { and, asc, desc, eq, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { getDatabase } from "../db/client";
import { auditEvents, batchActions, memberships, monitoredBatches, monitoredProducts, productMonitoring, users } from "../db/schema";
import { daysBetween, documentStatus, localDate } from "../domain/document-status";
import { withManagedWorkspace, WorkspaceInputError } from "./workspace";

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
  z.object({
    action:z.literal("product"), id:z.uuid().optional(), name:required, category:required, subcategory:optional,
    manufacturer:optional, brand:optional, description:optional, barcode:optional, internalCode:optional,
    registration:optional, unit:optional, storage:optional, customFields,
  }),
  z.object({
    action:z.literal("batch"), id:z.uuid().optional(), productId:z.uuid(), code:required, manufacturedOn:optionalDate,
    expiryDate:z.iso.date(), referenceQuantity:z.string().trim().regex(/^(?:\d{1,12}(?:[.,]\d{1,4})?)?$/)
      .transform(value => value.replace(",", ".") || null),
    supplier:optional, branch:optional, location:optional, responsibleId:optionalId, notes:optional, alertDays, customFields,
  }).refine(input => !input.manufacturedOn || input.manufacturedOn <= input.expiryDate),
  z.object({action:z.literal("disposition"), id:z.uuid(), kind:z.enum(dispositions), notes:optional})
    .refine(input => input.kind !== "Outra" || !!input.notes),
]);

type Database = Pick<ReturnType<typeof getDatabase>, "select">;

export async function monitoringEnabled(db: Database, organizationId: string) {
  const [row] = await db.select().from(productMonitoring).where(eq(productMonitoring.organizationId, organizationId));
  return row?.enabled === true;
}

export async function mutateProductMonitoring<T extends PgQueryResultHKT>(db: PgDatabase<T>, actorId: string, organizationId: string, raw: unknown) {
  return withManagedWorkspace(db, actorId, organizationId, async tx => {
    const input = inputSchema.parse(raw);
    const now = new Date();
    let targetId: string | undefined;
    if (input.action === "toggle") {
      const enabled = input.enabled === "true";
      await tx.insert(productMonitoring).values({organizationId, enabled})
        .onConflictDoUpdate({target:productMonitoring.organizationId,set:{enabled}});
      targetId = organizationId;
    } else {
      const [settings] = await tx.select().from(productMonitoring)
        .where(eq(productMonitoring.organizationId, organizationId)).for("share");
      if (!settings?.enabled) throw new WorkspaceInputError();
      if (input.action === "product") {
        const { action: _action, id, ...fields } = input;
        void _action;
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
          const [member] = await tx.select({id:memberships.userId}).from(memberships)
            .where(and(eq(memberships.organizationId,organizationId),eq(memberships.userId,fields.responsibleId)));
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
        await tx.insert(batchActions).values({organizationId,batchId:batch.id,actorId,action:input.kind,notes:input.notes});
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
  const [products, batches, people, actions] = await Promise.all([
    db.select().from(monitoredProducts).where(eq(monitoredProducts.organizationId,id)).orderBy(asc(monitoredProducts.name)),
    db.select().from(monitoredBatches).where(eq(monitoredBatches.organizationId,id)).orderBy(asc(monitoredBatches.expiryDate)),
    db.select({id:users.id,name:users.name,email:users.email}).from(memberships)
      .innerJoin(users,eq(users.id,memberships.userId)).where(eq(memberships.organizationId,id)),
    db.select().from(batchActions).where(eq(batchActions.organizationId,id)).orderBy(desc(batchActions.createdAt)),
  ]);
  const today = localDate(new Date(),organization.timezone);
  return { products, people, actions, today, batches: batches.map(batch => {
    const days = daysBetween(today,batch.expiryDate);
    return {
      ...batch, days,
      status:documentStatus({expiry:batch.expiryDate},today,organization.expiryWindow),
      alert: (batch.alertDays ?? defaultAlertDays).findLast(day => days <= day),
    };
  }) };
}
