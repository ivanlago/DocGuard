import { createHmac } from "node:crypto";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "../db/client";
import { batchNotices, monitoredBatches, productMonitoring } from "../db/schema";
import { logger } from "./logger";

export async function sendBatchNoticeWebhook(db:ReturnType<typeof getDatabase>, now = new Date()) {
  const secret = process.env.PRODUCT_ALERT_WEBHOOK_SECRET;
  const organization = z.uuid().safeParse(process.env.PRODUCT_ALERT_WEBHOOK_ORGANIZATION_ID);
  const endpoint = URL.parse(process.env.PRODUCT_ALERT_WEBHOOK_URL ?? "");
  if (!secret || !organization.success || !endpoint || endpoint.protocol !== "https:" || endpoint.username || endpoint.password) return 0;
  const pending = await db.select({id:batchNotices.id,batchId:batchNotices.batchId,expiryDate:batchNotices.expiryDate,
    threshold:batchNotices.threshold,createdAt:batchNotices.createdAt})
    .from(batchNotices).innerJoin(productMonitoring,eq(productMonitoring.organizationId,batchNotices.organizationId))
    .innerJoin(monitoredBatches,and(eq(monitoredBatches.id,batchNotices.batchId),
      eq(monitoredBatches.organizationId,batchNotices.organizationId),eq(monitoredBatches.expiryDate,batchNotices.expiryDate)))
    .where(and(eq(batchNotices.organizationId,organization.data),eq(productMonitoring.enabled,true),isNull(monitoredBatches.closedAt),
      isNull(batchNotices.webhookSentAt),gt(batchNotices.createdAt,new Date(now.getTime()-72*60*60*1000))))
    .orderBy(asc(batchNotices.createdAt)).limit(12);
  let sent = 0;
  for (const event of pending) {
    const body = JSON.stringify({version:1,event:"batch.expiry_notice",organizationId:organization.data,...event});
    const timestamp = String(Math.floor(now.getTime()/1000));
    const signature = createHmac("sha256",secret).update(timestamp + "." + body).digest("hex");
    const response = await fetch(endpoint,{method:"POST",body,redirect:"error",signal:AbortSignal.timeout(2000),headers:{
      "Content-Type":"application/json","Idempotency-Key":event.id,"X-Expirion-Timestamp":timestamp,"X-Expirion-Signature":`sha256=${signature}`,
    }}).catch(() => null);
    if (response?.ok) {
      await db.update(batchNotices).set({webhookSentAt:now}).where(and(eq(batchNotices.id,event.id),
        eq(batchNotices.organizationId,organization.data),isNull(batchNotices.webhookSentAt)));
      sent++;
      logger.info("webhook.batch_notice_sent", { organizationId: organization.data, noticeId: event.id });
    } else {
      // Sem webhookSentAt, o próximo job tenta de novo (janela de 72h).
      logger.warn("webhook.batch_notice_deferred", {
        organizationId: organization.data, noticeId: event.id,
        providerStatus: response?.status ?? null, retryable: true,
      });
    }
  }
  return sent;
}
