import { getDatabase } from "../../../../../db/client";
import { documentLabels, readInventory, withManagedWorkspace } from "../../../../../services/workspace";
import { readEmailSession, verifiedWorkspaceSession } from "../../../session";

function csvCell(raw: string | null) {
  const value = raw ?? "";
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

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
  return new Response("\uFEFF" + lines.map((line) => line.map(csvCell).join(";")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="docguard-inventario.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
