import { timingSafeEqual } from "node:crypto";
import { getDatabase } from "../../../../db/client";
import { recordBatchNotices } from "../../../../services/batch-notices";
import { sendBatchNoticeMail } from "../../../../services/batch-notice-mail";
import { sendBatchNoticeWebhook } from "../../../../services/batch-notice-webhook";
import { recordDocumentNotices, sendDocumentNoticeMail } from "../../../../services/document-notices";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== provided.length || !timingSafeEqual(expected,provided)) {
    return new Response(null,{status:401});
  }
  const db = getDatabase();
  const created = await recordBatchNotices(db);
  const documentsCreated = await recordDocumentNotices(db);
  const [emailed,webhooks,documentsEmailed] = await Promise.all([sendBatchNoticeMail(db),sendBatchNoticeWebhook(db),sendDocumentNoticeMail(db)]);
  return Response.json({created,emailed,webhooks,documentsCreated,documentsEmailed},{headers:{"Cache-Control":"no-store"}});
}
