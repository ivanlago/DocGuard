import { eq } from "drizzle-orm";
import { getDatabase } from "../db/client";
import { monitoredProducts } from "../db/schema";
import { monitoringEnabled, mutateProductMonitoring } from "./product-monitoring";
import { withWorkspace, WorkspaceInputError } from "./workspace";

export const batchImportHeader = "codigo_produto;lote;validade;fabricacao;unidade";

export function parseBatchCsv(text:string) {
  // The template uses semicolons and one record per line. Cells may be quoted.
  const [header,...rows] = text.replace(/^\uFEFF/, "").trimEnd().split(/\r?\n/);
  if (header !== batchImportHeader || rows.length === 0 || rows.length > 100) throw new WorkspaceInputError();
  const parseCell = (cell:string) => cell.startsWith('"') ? cell.slice(1,-1).replaceAll('""','"').trim() : cell.trim();
  return rows.map(row => {
    const cells = row.match(/(?:^|;)(?:"(?:[^"\r\n]|"")*"|[^;"\r\n]*)(?=;|$)/g);
    if (!cells || cells.length !== 5 || cells.join("") !== row) throw new WorkspaceInputError();
    const [internalCode,code,expiryDate,manufacturedOn,branch] = cells.map((cell,index) => parseCell(index ? cell.slice(1) : cell));
    return {internalCode,code,expiryDate,manufacturedOn,branch};
  });
}

export async function importBatchCsv(userId:string,organizationId:string,file:FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size > 64 * 1024) throw new WorkspaceInputError();
  const rows = parseBatchCsv(await file.text());
  return withWorkspace(getDatabase(),userId,organizationId,"write-content",async tx => {
    if (!await monitoringEnabled(tx,organizationId)) return undefined;
    const products = await tx.select({id:monitoredProducts.id,code:monitoredProducts.internalCode}).from(monitoredProducts)
      .where(eq(monitoredProducts.organizationId,organizationId));
    for (const {internalCode,...fields} of rows) {
      const matches = products.filter(product => internalCode && product.code === internalCode);
      if (matches.length !== 1) throw new WorkspaceInputError();
      const saved = await mutateProductMonitoring(tx,userId,organizationId,{action:"batch",productId:matches[0].id,...fields,
        supplier:"",location:"",responsibleId:"",notes:"",alertDays:"",referenceQuantity:""});
      if (!saved) throw new WorkspaceInputError();
    }
    return rows.length;
  });
}
