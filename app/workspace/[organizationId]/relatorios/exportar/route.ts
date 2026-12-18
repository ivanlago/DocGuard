import { getDatabase } from "../../../../../db/client";
import { documentLabels, readInventory, withManagedWorkspace } from "../../../../../services/workspace";
import { readEmailSession, verifiedWorkspaceSession } from "../../../session";
import { csvDownload } from "../../../../../services/csv";

export async function GET(_request: Request, { params }: { params: Promise<{ organizationId: string }> }) {
  const session = await readEmailSession();
  if (!session) return new Response(null, { status: 401 });
  if (!(await verifiedWorkspaceSession(session.user.id))) return new Response(null, { status: 403 });
  const { organizationId } = await params;
  const inventory = await withManagedWorkspace(getDatabase(), session.user.id, organizationId, readInventory);
  if (!inventory) return new Response(null, { status: 404 });

  const lines = [["Documento", "Categoria", "Emissor", "Número", "Emissão", "Validade", "Situação"]];
  for (const row of inventory) lines.push([row.title, row.category ?? "", row.issuer ?? "", row.number ?? "",
    row.issueDate ?? "", row.expiry ?? "", documentLabels[row.status]]);
  return csvDownload("docguard-inventario.csv", lines);
}
