import { and, asc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { readEmailSession, verifiedWorkspaceSession } from "../../../../../workspace/session";
import { getDatabase } from "../../../../../../db/client";
import { monitoredBatches, monitoredProducts } from "../../../../../../db/schema";
import { monitoringEnabled } from "../../../../../../services/product-monitoring";
import { withManagedWorkspace } from "../../../../../../services/workspace";

export async function GET(request:Request,{params}:{params:Promise<{organizationId:string}>}) {
  const session = await readEmailSession();
  if (!session) return new Response(null,{status:401});
  if (!await verifiedWorkspaceSession(session.user.id)) return new Response(null,{status:403});
  const {organizationId} = await params;
  const cursor = new URL(request.url).searchParams.get("cursor");
  if (cursor && !z.uuid().safeParse(cursor).success) return new Response(null,{status:400});
  const data = await withManagedWorkspace(getDatabase(),session.user.id,organizationId,async tx => {
    if (!await monitoringEnabled(tx,organizationId)) return undefined;
    return tx.select({id:monitoredBatches.id,code:monitoredBatches.code,productId:monitoredProducts.id,
      productName:monitoredProducts.name,internalCode:monitoredProducts.internalCode,category:monitoredProducts.category,
      expiryDate:monitoredBatches.expiryDate,manufacturedOn:monitoredBatches.manufacturedOn,
      branch:monitoredBatches.branch,closedAt:monitoredBatches.closedAt})
      .from(monitoredBatches).innerJoin(monitoredProducts,and(eq(monitoredProducts.id,monitoredBatches.productId),
        eq(monitoredProducts.organizationId,organizationId)))
      .where(and(eq(monitoredBatches.organizationId,organizationId),cursor ? gt(monitoredBatches.id,cursor) : undefined))
      .orderBy(asc(monitoredBatches.id)).limit(101);
  });
  if (!data) return new Response(null,{status:404});
  return Response.json({items:data.slice(0,100),nextCursor:data.length > 100 ? data[99].id : null},
    {headers:{"Cache-Control":"private, no-store"}});
}
