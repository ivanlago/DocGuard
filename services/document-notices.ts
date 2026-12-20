import { createHash } from "node:crypto";
import { and, asc, eq, inArray, isNotNull, isNull, lte } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { documentNotices, documents, memberships, organizations, users } from "../db/schema";
import { daysBetween, localDate } from "../domain/document-status";
import { alertResponsibleRoles } from "../domain/permissions";
import { logger } from "./logger";

export const defaultDocumentAlertDays = [30, 15, 7, 1, 0];
export const documentAlertDayOptions = [90, 60, 30, 15, 7, 1, 0];

export async function recordDocumentNotices<T extends PgQueryResultHKT>(db: PgDatabase<T>, now = new Date()) {
  const targets = await db.select({ id: organizations.id, timezone: organizations.timezone })
    .from(organizations).where(eq(organizations.documentAlertsEnabled, true));
  let created = 0;
  for (const target of targets) {
    created += await db.transaction(async tx => {
      const [organization] = await tx.select().from(organizations)
        .where(eq(organizations.id, target.id)).for("share");
      if (!organization?.documentAlertsEnabled) return 0;
      const days = [...organization.documentAlertDays].sort((a, b) => b - a);
      const today = localDate(now, organization.timezone);
      const horizon = new Date(today + "T00:00:00Z");
      horizon.setUTCDate(horizon.getUTCDate() + Math.max(0, ...days));
      const rows = await tx.select({ id: documents.id, expiryDate: documents.expiryDate })
        .from(documents)
        .where(and(eq(documents.organizationId, target.id), isNull(documents.archivedAt),
          isNotNull(documents.expiryDate), lte(documents.expiryDate, horizon.toISOString().slice(0, 10))))
        .orderBy(documents.id)
        .for("update", { of: documents });
      const pending: (typeof documentNotices.$inferInsert)[] = [];
      for (const row of rows) {
        if (!row.expiryDate) continue;
        const remaining = daysBetween(today, row.expiryDate);
        const threshold = remaining < 0 ? -1 : days.findLast(day => remaining <= day);
        if (threshold !== undefined) {
          pending.push({ organizationId: target.id, documentId: row.id, expiryDate: row.expiryDate,
            threshold, mailState: "pending", createdAt: now });
        }
      }
      let count = 0;
      for (let offset = 0; offset < pending.length; offset += 500) {
        const inserted = await tx.insert(documentNotices).values(pending.slice(offset, offset + 500))
          .onConflictDoNothing().returning({ id: documentNotices.id });
        count += inserted.length;
      }
      return count;
    });
  }
  return created;
}

const civil = (value: string) => value.split("-").reverse().join("/");

function situation(remaining: number) {
  if (remaining < 0) return `vencido há ${-remaining} ${-remaining === 1 ? "dia" : "dias"}`;
  if (remaining === 0) return "vence hoje";
  return `vence em ${remaining} ${remaining === 1 ? "dia" : "dias"}`;
}

export async function sendDocumentNoticeMail<T extends PgQueryResultHKT>(db: PgDatabase<T>, now = new Date()) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const appUrl = process.env.AUTH_URL;
  if (!key || !from || !appUrl || process.env.DOCUMENT_ALERT_EMAIL_ENABLED !== "true") {
    logger.warn("email.document_notices_disabled", {
      reason: process.env.DOCUMENT_ALERT_EMAIL_ENABLED !== "true" ? "flag_off" : "not_configured",
    });
    return 0;
  }
  const pending = await db.select({ notice: documentNotices, document: documents, organization: organizations })
    .from(documentNotices)
    .innerJoin(documents, and(eq(documents.id, documentNotices.documentId),
      eq(documents.organizationId, documentNotices.organizationId)))
    .innerJoin(organizations, eq(organizations.id, documentNotices.organizationId))
    .where(eq(documentNotices.mailState, "pending")).orderBy(asc(documentNotices.createdAt)).limit(200);
  const finish = (ids: string[], mailState: "sent" | "failed" | "skipped") => ids.length
    ? db.update(documentNotices).set({ mailState, mailSentAt: mailState === "sent" ? now : null })
      .where(and(inArray(documentNotices.id, ids), eq(documentNotices.mailState, "pending")))
    : Promise.resolve();
  type Group = { email: string; organization: typeof organizations.$inferSelect;
    items: { noticeId: string; title: string; expiryDate: string }[] };
  const groups = new Map<string, Group>();
  const recipientsByOrganization = new Map<string, { id: string; email: string; role: string }[]>();
  for (const { notice, document, organization } of pending) {
    if (!organization.documentAlertsEnabled || document.archivedAt || document.expiryDate !== notice.expiryDate) {
      await finish([notice.id], "skipped");
      continue;
    }
    if (now.getTime() - notice.createdAt.getTime() >= 20 * 60 * 60 * 1000) {
      await finish([notice.id], "failed");
      continue;
    }
    let recipients = recipientsByOrganization.get(organization.id);
    if (!recipients) {
      // Responsável pode ser editor; sem responsável válido, o alerta vai ao
      // owner ou a um admin.
      recipients = await db.select({ id: users.id, email: users.email, role: memberships.role }).from(memberships)
        .innerJoin(users, eq(users.id, memberships.userId)).where(and(eq(memberships.organizationId, organization.id),
          isNotNull(users.emailVerified), inArray(memberships.role, alertResponsibleRoles)))
        .orderBy(asc(users.id));
      recipientsByOrganization.set(organization.id, recipients);
    }
    const recipient = recipients.find(member => member.id === document.responsibleId)
      ?? recipients.find(member => member.role === "owner") ?? recipients.find(member => member.role === "admin");
    if (!recipient) {
      await finish([notice.id], "skipped");
      continue;
    }
    const groupKey = organization.id + ":" + recipient.id;
    const group = groups.get(groupKey) ?? { email: recipient.email, organization, items: [] };
    group.items.push({ noticeId: notice.id, title: document.title, expiryDate: notice.expiryDate });
    groups.set(groupKey, group);
  }
  let sent = 0;
  for (const group of groups.values()) {
    const today = localDate(now, group.organization.timezone);
    const items = [...group.items].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.title.localeCompare(b.title));
    const lines = items.map(item =>
      `- ${item.title} — validade ${civil(item.expiryDate)} (${situation(daysBetween(today, item.expiryDate))})`);
    const path = `/workspace/${group.organization.id}/vencimentos`;
    const idempotency = createHash("sha256").update(items.map(item => item.noticeId).sort().join(",")).digest("hex");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(3000), headers: { Authorization: `Bearer ${key}`,
        "Content-Type": "application/json", "Idempotency-Key": `document-notices/${idempotency}` },
      body: JSON.stringify({ from, to: [group.email],
        subject: items.length === 1 ? "Expirion — alerta de vencimento de documento"
          : `Expirion — ${items.length} documentos com vencimento próximo`,
        text: [`Há alertas de vencimento de documentos em ${group.organization.name}:`, "", ...lines, "",
          `Consulte os detalhes com sua conta: ${new URL(path, appUrl)}`].join("\n") }),
    }).catch(() => null);
    const ids = items.map(item => item.noticeId);
    if (response?.ok) {
      await finish(ids, "sent");
      sent += ids.length;
      logger.info("email.document_notices_sent", {
        organizationId: group.organization.id, notices: ids.length,
      });
    } else if (response && response.status < 500 && ![409, 429].includes(response.status)) {
      await finish(ids, "failed");
      await logger.error("email.document_notices_failed", {
        organizationId: group.organization.id, notices: ids.length,
        providerStatus: response.status, retryable: false,
      });
    } else {
      // 5xx/409/429 ou rede: continua "pending" e tenta de novo no próximo
      // job (até o limite de 20h, quando vira "failed").
      logger.warn("email.document_notices_deferred", {
        organizationId: group.organization.id, notices: ids.length,
        providerStatus: response?.status ?? null, retryable: true,
      });
    }
  }
  return sent;
}
