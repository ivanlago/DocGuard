import { timingSafeEqual } from "node:crypto";
import { getDatabase } from "../../../../db/client";
import { recordBatchNotices } from "../../../../services/batch-notices";
import { sendBatchNoticeMail } from "../../../../services/batch-notice-mail";
import { sendBatchNoticeWebhook } from "../../../../services/batch-notice-webhook";
import { recordDocumentNotices, sendDocumentNoticeMail } from "../../../../services/document-notices";
import { logger } from "../../../../services/logger";

// Job diário (cron da Vercel, 12h UTC): registra alertas de lotes e de
// documentos e envia e-mails/webhooks pendentes. Logs job.daily_started /
// _completed (com contagens) / _failed; a ausência do _completed do dia é o
// sinal de que o cron não rodou (ver docs/runbook-producao.md).
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    logger.warn("job.daily_rejected", {
      route: "/api/jobs/lotes", reason: !secret ? "cron_secret_missing" : "unauthorized",
    });
    return new Response(null, { status: 401 });
  }
  const startedAt = Date.now();
  logger.info("job.daily_started", { route: "/api/jobs/lotes" });
  try {
    const db = getDatabase();
    const created = await recordBatchNotices(db);
    const documentsCreated = await recordDocumentNotices(db);
    // allSettled: uma falha de canal não impede os demais envios do dia;
    // cada falha é logada e a resposta vira 500 para o cron registrar erro.
    const channels = [
      ["batch_email", sendBatchNoticeMail(db)],
      ["batch_webhook", sendBatchNoticeWebhook(db)],
      ["document_email", sendDocumentNoticeMail(db)],
    ] as const;
    const results = await Promise.allSettled(channels.map(([, task]) => task));
    const counts: Record<string, number> = { created, documentsCreated };
    let failures = 0;
    for (const [index, result] of results.entries()) {
      const channel = channels[index][0];
      if (result.status === "fulfilled") {
        counts[channel] = result.value;
      } else {
        failures++;
        counts[channel] = 0;
        await logger.error("job.daily_channel_failed", {
          route: "/api/jobs/lotes", channel, error: result.reason,
        });
      }
    }
    const summary = {
      created,
      emailed: counts.batch_email,
      webhooks: counts.batch_webhook,
      documentsCreated,
      documentsEmailed: counts.document_email,
    };
    if (failures > 0) {
      await logger.error("job.daily_failed", {
        route: "/api/jobs/lotes", ...summary, failures, durationMs: Date.now() - startedAt,
      });
      return Response.json(summary, { status: 500, headers: { "Cache-Control": "no-store" } });
    }
    logger.info("job.daily_completed", {
      route: "/api/jobs/lotes", ...summary, durationMs: Date.now() - startedAt,
    });
    return Response.json(summary, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await logger.error("job.daily_failed", {
      route: "/api/jobs/lotes", durationMs: Date.now() - startedAt, error,
    });
    return new Response(null, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
