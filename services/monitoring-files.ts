import { and, eq, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { auditEvents, monitoredBatches, monitoredProducts, monitoringFiles } from "../db/schema";
import { monitoringEnabled } from "./product-monitoring";
import { withWorkspace, WorkspaceInputError } from "./workspace";

const fileLimit = 500 * 1024;
const signatures = [
  {type:"image/png", extension:"png", bytes:[137,80,78,71,13,10,26,10]},
  {type:"image/jpeg", extension:"jpg", bytes:[255,216,255]},
  {type:"application/pdf", extension:"pdf", bytes:[37,80,68,70,45]},
];

export async function saveMonitoringFile<T extends PgQueryResultHKT>(db:PgDatabase<T>, actorId: string, organizationId: string, form: FormData) {
  const parentId = z.uuid().parse(form.get("parentId"));
  const kind = z.enum(["product", "batch"]).parse(form.get("kind"));
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > fileLimit) throw new WorkspaceInputError();
  return withWorkspace(db,actorId,organizationId,"write-content",async tx => {
    if (!await monitoringEnabled(tx,organizationId)) return undefined;
    const bytes = Buffer.from(await file.arrayBuffer());
    const format = signatures.find(signature => signature.bytes.every((byte,index) => bytes[index] === byte));
    if (!format || (kind === "product" && format.type === "application/pdf")) throw new WorkspaceInputError();
    const mediaType = format.type;
    const basename = file.name.replace(/\.[^.]*$/,"").replace(/[^\p{L}\p{N}_ -]/gu,"_").slice(0,110).trim() || "anexo";
    const name = `${basename}.${format.extension}`;
    const content = bytes.toString("base64");
    if (kind === "product") {
      const [product] = await tx.select({id:monitoredProducts.id}).from(monitoredProducts)
        .where(and(eq(monitoredProducts.organizationId,organizationId),eq(monitoredProducts.id,parentId))).for("share");
      if (!product) throw new WorkspaceInputError();
      await tx.insert(monitoringFiles).values({organizationId,productId:parentId,name,mediaType,content})
        .onConflictDoUpdate({target:[monitoringFiles.organizationId,monitoringFiles.productId],set:{name,mediaType,content,createdAt:new Date()}});
    } else {
      const [batch] = await tx.select({id:monitoredBatches.id}).from(monitoredBatches)
        .where(and(eq(monitoredBatches.organizationId,organizationId),eq(monitoredBatches.id,parentId),isNull(monitoredBatches.closedAt))).for("update");
      if (!batch) throw new WorkspaceInputError();
      const existing = await tx.select({id:monitoringFiles.id}).from(monitoringFiles)
        .where(and(eq(monitoringFiles.organizationId,organizationId),eq(monitoringFiles.batchId,parentId))).limit(10);
      if (existing.length >= 10) throw new WorkspaceInputError();
      await tx.insert(monitoringFiles).values({organizationId,batchId:parentId,name,mediaType,content});
    }
    await tx.insert(auditEvents).values({organizationId,actorId,action:"product-monitoring.file",targetId:parentId});
    return parentId;
  });
}
