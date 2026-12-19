import { timingSafeEqual } from "node:crypto";
import { getDatabase } from "../../../../db/client";
import { recordBatchNotices } from "../../../../services/batch-notices";
import { sendBatchNoticeMail } from "../../../../services/batch-notice-mail";
import { sendBatchNoticeWebhook } from "../../../../services/batch-notice-webhook";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== provided.length || !timingSafeEqual(expected,provided)) {
    return new Response(null,{status:401});
  }
  const db = getDatabase();
  const created = await recordBatchNotices(db);
  const [emailed,webhooks] = await Promise.all([sendBatchNoticeMail(db),sendBatchNoticeWebhook(db)]);
  return Response.json({created,emailed,webhooks},{headers:{"Cache-Control":"no-store"}});
}
