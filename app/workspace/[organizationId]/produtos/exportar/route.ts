import { getDatabase } from "../../../../../db/client";
import { productCopy as copy } from "../../../../../domain/product-monitoring-copy";
import { csvDownload } from "../../../../../services/csv";
import { filterMonitoredBatches, monitoringEnabled, readProductMonitoring } from "../../../../../services/product-monitoring";
import { documentLabels, withManagedWorkspace } from "../../../../../services/workspace";
import { readEmailSession, verifiedWorkspaceSession } from "../../../session";

export async function GET(request: Request, {params}: {params:Promise<{organizationId:string}>}) {
  const session = await readEmailSession();
  if (!session) return new Response(null,{status:401});
  if (!(await verifiedWorkspaceSession(session.user.id))) return new Response(null,{status:403});
  const {organizationId} = await params;
  const data = await withManagedWorkspace(getDatabase(),session.user.id,organizationId,async (db,org) =>
    await monitoringEnabled(db,organizationId) ? readProductMonitoring(db,org) : undefined);
  if (!data) return new Response(null,{status:404});
  const products = new Map(data.products.map(product => [product.id,product]));
  const people = new Map(data.people.map(person => [person.id,person.name ?? person.email]));
  const lines = [[copy.product, copy.productFields.category, copy.batchFields.code, copy.batchFields.branch,
    copy.responsible, copy.date, copy.status, copy.operational, copy.batchFields.referenceQuantity, copy.savedQuantityAt]];
  const query = new URL(request.url).searchParams;
  const rows = filterMonitoredBatches(data, {
    q:query.get("q") ?? undefined, status:query.get("status") ?? undefined, mes:query.get("mes") ?? undefined,
    produtoId:query.get("produtoId") ?? undefined, categoria:query.get("categoria") ?? undefined,
    unidade:query.get("unidade") ?? undefined, responsavel:query.get("responsavel") ?? undefined,
  }).map(batch => {
    const product = products.get(batch.productId);
    return [product?.name ?? "", product?.category ?? "", batch.code, batch.branch ?? "",
      people.get(batch.responsibleId ?? "") ?? "", batch.expiryDate, documentLabels[batch.status],
      batch.closedAt ? copy.closed : copy.active, batch.referenceQuantity ?? "", batch.quantityUpdatedAt?.toISOString() ?? ""];
  });
  return csvDownload("expirion-lotes.csv", [...lines,...rows]);
}
