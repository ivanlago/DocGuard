import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import { getDatabase } from "../db/client";
import { batchNotices, memberships, monitoredBatches, organizations, productMonitoring, users } from "../db/schema";
import { alertResponsibleRoles } from "../domain/permissions";
import { buildBatchAlertEmail, resolveEmailLocale } from "../i18n/email";
import { logger } from "./logger";

export async function sendBatchNoticeMail(db:ReturnType<typeof getDatabase>, now = new Date()) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const appUrl = process.env.AUTH_URL;
  if (!key || !from || !appUrl || process.env.PRODUCT_ALERT_EMAIL_ENABLED !== "true") {
    logger.warn("email.batch_notices_disabled", {
      reason: process.env.PRODUCT_ALERT_EMAIL_ENABLED !== "true" ? "flag_off" : "not_configured",
    });
    return 0;
  }
  const pending = await db.select({notice:batchNotices,batch:monitoredBatches,enabled:productMonitoring.enabled,emailAlerts:productMonitoring.emailAlerts,organizationLocale:organizations.locale})
    .from(batchNotices).innerJoin(monitoredBatches,and(eq(monitoredBatches.id,batchNotices.batchId),
      eq(monitoredBatches.organizationId,batchNotices.organizationId)))
    .innerJoin(productMonitoring,eq(productMonitoring.organizationId,batchNotices.organizationId))
    .innerJoin(organizations,eq(organizations.id,batchNotices.organizationId))
    .where(eq(batchNotices.mailState,"pending")).orderBy(asc(batchNotices.createdAt)).limit(12);
  let sent = 0;
  for (const {notice,batch,enabled,emailAlerts,organizationLocale} of pending) {
    const scope = and(eq(batchNotices.id,notice.id),eq(batchNotices.mailState,"pending"));
    const finish = (mailState:"sent" | "failed" | "skipped") => db.update(batchNotices)
      .set({mailState,mailSentAt:mailState === "sent" ? now : null}).where(scope);
    if (!enabled || !emailAlerts || batch.closedAt || batch.expiryDate !== notice.expiryDate) {
      await finish("skipped");
      continue;
    }
    if (now.getTime() - notice.createdAt.getTime() >= 20 * 60 * 60 * 1000) {
      await finish("failed");
      continue;
    }
    // Responsável pode ser editor; lote vencido sem providência escala para
    // owner/admin.
    const recipients = await db.select({id:users.id,email:users.email,role:memberships.role}).from(memberships)
      .innerJoin(users,eq(users.id,memberships.userId)).where(and(eq(memberships.organizationId,notice.organizationId),
        isNotNull(users.emailVerified),inArray(memberships.role,alertResponsibleRoles)))
      .orderBy(asc(users.id));
    const recipient = (notice.threshold >= 0 ? recipients.find(member => member.id === batch.responsibleId) : undefined)
      ?? recipients.find(member => member.role === "owner") ?? recipients.find(member => member.role === "admin");
    if (!recipient) {
      await finish("skipped");
      continue;
    }
    const path = `/workspace/${notice.organizationId}/produtos?lote=${batch.id}`;
    // Job sem sessão: idioma do destinatário é o da organização. Ver i18n/email.ts.
    const email = buildBatchAlertEmail(resolveEmailLocale(organizationLocale), {
      overdue: notice.threshold < 0, url: new URL(path,appUrl).toString(),
    });
    const response = await fetch("https://api.resend.com/emails",{
      method:"POST",signal:AbortSignal.timeout(3000),headers:{Authorization:`Bearer ${key}`,
        "Content-Type":"application/json","Idempotency-Key":`batch-notice/${notice.id}`},
      body:JSON.stringify({from,to:[recipient.email],subject:email.subject,text:email.text}),
    }).catch(() => null);
    if (response?.ok) {
      await finish("sent");
      sent++;
      logger.info("email.batch_notice_sent", { organizationId: notice.organizationId, noticeId: notice.id });
    } else if (response && response.status < 500 && ![409,429].includes(response.status)) {
      await finish("failed");
      await logger.error("email.batch_notice_failed", {
        organizationId: notice.organizationId, noticeId: notice.id,
        providerStatus: response.status, retryable: false,
      });
    } else {
      logger.warn("email.batch_notice_deferred", {
        organizationId: notice.organizationId, noticeId: notice.id,
        providerStatus: response?.status ?? null, retryable: true,
      });
    }
  }
  return sent;
}
