import { timingSafeEqual } from "node:crypto";
import { getDatabase } from "../../../../db/client";
import { recordBatchNotices } from "../../../../services/batch-notices";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== provided.length || !timingSafeEqual(expected,provided)) {
    return new Response(null,{status:401});
  }
  return Response.json({created:await recordBatchNotices(getDatabase())},{headers:{"Cache-Control":"no-store"}});
}
