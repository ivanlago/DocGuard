import { and, asc, eq, gt } from "drizzle-orm";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { readEmailSession, verifiedWorkspaceSession } from "../../../../../workspace/session";
import { getDatabase } from "../../../../../../db/client";
import { monitoredBatches, monitoredProducts } from "../../../../../../db/schema";
import { monitoringEnabled } from "../../../../../../services/product-monitoring";
import { withManagedWorkspace } from "../../../../../../services/workspace";

export async function GET(request:Request,{params}:{params:Promise<{organizationId:string}>}) {
  const {organizationId} = await params;
  const authorization = request.headers.get("authorization");
  let userId: string | undefined;
  if (authorization !== null) {
    const token = process.env.PRODUCT_BATCH_API_TOKEN;
    const expected = Buffer.from("Bearer " + (token ?? ""));
    const provided = Buffer.from(authorization);
    if (!token || token.length < 32 || expected.length !== provided.length || !timingSafeEqual(expected,provided)) {
      return new Response(null,{status:401});
    }
    if (!z.uuid().safeParse(organizationId).success || organizationId !== process.env.PRODUCT_BATCH_API_ORGANIZATION_ID) {
      return new Response(null,{status:404});
    }
  } else {
    const session = await readEmailSession();
    if (!session) return new Response(null,{status:401});
    if (!await verifiedWorkspaceSession(session.user.id)) return new Response(null,{status:403});
    userId = session.user.id;
  }
  const cursor = new URL(request.url).searchParams.get("cursor");
  if (cursor && !z.uuid().safeParse(cursor).success) return new Response(null,{status:400});
  const read = async (tx:Pick<ReturnType<typeof getDatabase>,"select">) => {
    if (!await monitoringEnabled(tx,organizationId)) return undefined;
    return tx.select({id:monitoredBatches.id,code:monitoredBatches.code,productId:monitoredProducts.id,
      productName:monitoredProducts.name,internalCode:monitoredProducts.internalCode,category:monitoredProducts.category,
      expiryDate:monitoredBatches.expiryDate,manufacturedOn:monitoredBatches.manufacturedOn,
      branch:monitoredBatches.branch,closedAt:monitoredBatches.closedAt})
      .from(monitoredBatches).innerJoin(monitoredProducts,and(eq(monitoredProducts.id,monitoredBatches.productId),
        eq(monitoredProducts.organizationId,organizationId)))
      .where(and(eq(monitoredBatches.organizationId,organizationId),cursor ? gt(monitoredBatches.id,cursor) : undefined))
      .orderBy(asc(monitoredBatches.id)).limit(101);
  };
  const db = getDatabase();
  const data = userId ? await withManagedWorkspace(db,userId,organizationId,read) : await read(db);
  if (!data) return new Response(null,{status:404});
  return Response.json({items:data.slice(0,100),nextCursor:data.length > 100 ? data[99].id : null},
    {headers:{"Cache-Control":"private, no-store"}});
}
