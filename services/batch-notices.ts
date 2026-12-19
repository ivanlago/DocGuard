import { and, eq, isNull, lte } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { batchActions, batchNotices, monitoredBatches, monitoredProductCategories, monitoredProducts, organizations, productMonitoring } from "../db/schema";
import { daysBetween, localDate } from "../domain/document-status";
import { defaultAlertDays } from "./product-monitoring";

export async function recordBatchNotices<T extends PgQueryResultHKT>(db: PgDatabase<T>, now = new Date()) {
  const targets = await db.select({id:organizations.id,timezone:organizations.timezone}).from(productMonitoring)
    .innerJoin(organizations,eq(organizations.id,productMonitoring.organizationId)).where(eq(productMonitoring.enabled,true));
  let created = 0;
  for (const target of targets) {
    created += await db.transaction(async tx => {
      const [settings] = await tx.select().from(productMonitoring).where(eq(productMonitoring.organizationId,target.id)).for("share");
      if (!settings?.enabled) return 0;
      const today = localDate(now,target.timezone);
      const horizon = new Date(today + "T00:00:00Z");
      horizon.setUTCDate(horizon.getUTCDate() + 3650);
      const batches = await tx.select({id:monitoredBatches.id,expiryDate:monitoredBatches.expiryDate,
        batchRules:monitoredBatches.alertDays,productRules:monitoredProducts.alertDays,categoryRules:monitoredProductCategories.alertDays})
        .from(monitoredBatches)
        .innerJoin(monitoredProducts,and(eq(monitoredProducts.id,monitoredBatches.productId),eq(monitoredProducts.organizationId,target.id)))
        .leftJoin(monitoredProductCategories,and(eq(monitoredProductCategories.name,monitoredProducts.category),eq(monitoredProductCategories.organizationId,target.id)))
        .where(and(eq(monitoredBatches.organizationId,target.id),isNull(monitoredBatches.closedAt),
          lte(monitoredBatches.expiryDate,horizon.toISOString().slice(0,10))))
        .orderBy(monitoredBatches.id)
        .for("update",{of:monitoredBatches});
      const actions = await tx.selectDistinct({batchId:batchActions.batchId}).from(batchActions)
        .where(eq(batchActions.organizationId,target.id));
      const acted = new Set(actions.map(action => action.batchId));
      const pending: (typeof batchNotices.$inferInsert)[] = [];
      for (const batch of batches) {
        const remaining = daysBetween(today,batch.expiryDate);
        const rules = batch.batchRules ?? batch.productRules ?? batch.categoryRules ?? defaultAlertDays;
        const threshold = rules.findLast(days => remaining <= days);
        const item = {organizationId:target.id,batchId:batch.id,expiryDate:batch.expiryDate,createdAt:now,
          mailState:settings.emailAlerts ? "pending" as const : null};
        if (threshold !== undefined) pending.push({...item,threshold});
        if (remaining < 0 && !acted.has(batch.id)) pending.push({...item,threshold:-1});
      }
      let count = 0;
      for (let offset = 0; offset < pending.length; offset += 500) {
        const rows = await tx.insert(batchNotices).values(pending.slice(offset,offset+500)).onConflictDoNothing().returning({id:batchNotices.id});
        count += rows.length;
      }
      return count;
    });
  }
  return created;
}
