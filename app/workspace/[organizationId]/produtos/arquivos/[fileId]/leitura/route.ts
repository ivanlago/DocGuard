import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "../../../../../../../db/client";
import { auditEvents, labelReadings, monitoringFiles } from "../../../../../../../db/schema";
import { labelReading } from "../../../../../../../domain/label-reading";
import { extractLabel } from "../../../../../../../services/label-reading";
import { monitoringEnabled } from "../../../../../../../services/product-monitoring";
import { withWorkspace } from "../../../../../../../services/workspace";
import { readEmailSession, verifiedWorkspaceSession } from "../../../../../session";

export async function POST(request:Request,{params}:{params:Promise<{organizationId:string;fileId:string}>}) {
  const session = await readEmailSession();
  if (!session) return new Response(null,{status:401});
  if (request.headers.get("origin") !== new URL(process.env.AUTH_URL ?? request.url).origin
    || !await verifiedWorkspaceSession(session.user.id)) return new Response(null,{status:403});
  const key = process.env.OPENAI_API_KEY;
  if (!key || process.env.PRODUCT_LABEL_OCR_ENABLED !== "true") return new Response(null,{status:503});
  if ((await request.text()) !== "review-label") return new Response(null,{status:400});
  const {organizationId,fileId} = await params;
  if (!z.uuid().safeParse(fileId).success) return new Response(null,{status:404});
  const db = getDatabase();
  const file = await withWorkspace(db,session.user.id,organizationId,"write-content",async tx => {
    if (!await monitoringEnabled(tx,organizationId)) return undefined;
    const [row] = await tx.select().from(monitoringFiles).where(and(
      eq(monitoringFiles.id,fileId),eq(monitoringFiles.organizationId,organizationId),
    ));
    return row;
  });
  if (!file) return new Response(null,{status:404});
  if (file.mediaType !== "image/png" && file.mediaType !== "image/jpeg") return new Response(null,{status:415});
  const scope = and(eq(labelReadings.fileId,file.id),eq(labelReadings.sourceVersion,file.createdAt));
  const [previous] = await db.select({reading:labelReadings.reading}).from(labelReadings).where(scope);
  const cached = labelReading.safeParse(previous?.reading);
  const headers = {"Cache-Control":"private, no-store"};
  if (cached.success) return Response.json({source:file.name,reading:cached.data},{headers});
  let reading;
  try {
    reading = await extractLabel(file,key);
  } catch {
    return new Response(null,{status:502});
  }
  const saved = await withWorkspace(db,session.user.id,organizationId,"write-content",async tx => {
    if (!await monitoringEnabled(tx,organizationId)) return false;
    const [inserted] = await tx.insert(labelReadings).values({fileId:file.id,sourceVersion:file.createdAt,reading})
      .onConflictDoNothing().returning({id:labelReadings.fileId});
    if (inserted) await tx.insert(auditEvents).values({organizationId,actorId:session.user.id,action:"product-monitoring.label-read",targetId:file.id});
    return true;
  });
  return saved ? Response.json({source:file.name,reading},{headers}) : new Response(null,{status:404});
}
