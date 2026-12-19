import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "../../../../../../db/client";
import { monitoringFiles } from "../../../../../../db/schema";
import { monitoringEnabled } from "../../../../../../services/product-monitoring";
import { withManagedWorkspace } from "../../../../../../services/workspace";
import { readEmailSession, verifiedWorkspaceSession } from "../../../../session";

export async function GET(_request: Request, {params}: {params:Promise<{organizationId:string;fileId:string}>}) {
  const session = await readEmailSession();
  if (!session) return new Response(null,{status:401});
  if (!await verifiedWorkspaceSession(session.user.id)) return new Response(null,{status:403});
  const {organizationId,fileId} = await params;
  if (!z.uuid().safeParse(fileId).success) return new Response(null,{status:404});
  const file = await withManagedWorkspace(getDatabase(),session.user.id,organizationId,async tx => {
    if (!await monitoringEnabled(tx,organizationId)) return undefined;
    const [row] = await tx.select().from(monitoringFiles).where(and(
      eq(monitoringFiles.organizationId,organizationId),eq(monitoringFiles.id,fileId),
    ));
    return row;
  });
  if (!file) return new Response(null,{status:404});
  const name = encodeURIComponent(file.name).replace(/['()*]/g,character => `%${character.charCodeAt(0).toString(16)}`);
  return new Response(Uint8Array.from(Buffer.from(file.content,"base64")),{headers:{
    "Content-Type":file.mediaType,
    "Content-Disposition":`attachment; filename*=UTF-8''${name}`,
    "Cache-Control":"private, no-store",
    "X-Content-Type-Options":"nosniff",
  }});
}
