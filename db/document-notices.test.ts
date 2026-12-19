import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { documentNotices, documents, organizations, users } from "./schema";
import { createOrganization } from "../services/organizations";
import { mutateWorkspace } from "../services/workspace";
import { recordDocumentNotices } from "../services/document-notices";

const client = new PGlite();
const db = drizzle(client);
const input = { name: "Empresa Exemplo", country: "BR", timezone: "America/Bahia", currency: "BRL", locale: "pt-BR" };
const now = new Date("2026-12-19T12:00:00Z"); // 19/12/2026 em America/Bahia
let owner: string;
let outsider: string;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const [first, second] = await db.insert(users).values([
    { email: "alertas-a@example.test", emailVerified: new Date() },
    { email: "alertas-b@example.test", emailVerified: new Date() },
  ]).returning({ id: users.id });
  owner = first.id;
  outsider = second.id;
}, 30000);

afterAll(() => client.close());

async function enableAlerts(actorId: string, organizationId: string, name: string) {
  await mutateWorkspace(db, actorId, organizationId, {
    action: "settings", name, expiryWindow: 30, documentAlertsEnabled: "on",
    documentAlertDays: ["30", "15", "7", "1", "0"],
  });
}

it("cria alertas por faixa uma única vez, ignora arquivados e isola empresas", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Alertas A" });
  const disabled = await createOrganization(db, outsider, { ...input, name: "Alertas desligados" });
  const other = await createOrganization(db, outsider, { ...input, name: "Alertas B" });
  await enableAlerts(owner, organization.id, "Alertas A");
  await enableAlerts(outsider, other.id, "Alertas B");
  const rows = await db.insert(documents).values([
    { organizationId: organization.id, title: "Vence em 30 dias", expiryDate: "2027-01-18" },
    { organizationId: organization.id, title: "Vence em 10 dias", expiryDate: "2026-12-29" },
    { organizationId: organization.id, title: "Vence em 7 dias", expiryDate: "2026-12-26" },
    { organizationId: organization.id, title: "Vence amanhã", expiryDate: "2026-12-20" },
    { organizationId: organization.id, title: "Vence hoje", expiryDate: "2026-12-19" },
    { organizationId: organization.id, title: "Vencido", expiryDate: "2026-12-16" },
    { organizationId: organization.id, title: "Fora das faixas", expiryDate: "2027-01-19" },
    { organizationId: organization.id, title: "Arquivado", expiryDate: "2026-12-20", archivedAt: new Date() },
    { organizationId: organization.id, title: "Sem validade" },
    { organizationId: disabled.id, title: "Empresa desligada", expiryDate: "2026-12-20" },
    { organizationId: other.id, title: "Outra empresa", expiryDate: "2026-12-20" },
  ]).returning({ id: documents.id, title: documents.title });

  await expect(recordDocumentNotices(db, now)).resolves.toBe(7);
  await expect(recordDocumentNotices(db, now)).resolves.toBe(0);

  const notices = await db.select().from(documentNotices)
    .where(eq(documentNotices.organizationId, organization.id));
  expect(notices.map((notice) => notice.threshold).sort((a, b) => a - b)).toEqual([-1, 0, 1, 7, 15, 30]);
  expect(notices.every((notice) => notice.mailState === "pending")).toBe(true);
  await expect(db.select().from(documentNotices)
    .where(eq(documentNotices.organizationId, disabled.id))).resolves.toEqual([]);
  const otherNotices = await db.select().from(documentNotices)
    .where(eq(documentNotices.organizationId, other.id));
  expect(otherNotices.map((notice) => notice.threshold)).toEqual([1]);

  // Editar a validade gera uma nova faixa para a nova data, sem duplicar as antigas.
  const edited = rows.find((row) => row.title === "Vence em 30 dias")!;
  await db.update(documents).set({ expiryDate: "2026-12-24" }).where(eq(documents.id, edited.id));
  await expect(recordDocumentNotices(db, now)).resolves.toBe(1);
  await expect(recordDocumentNotices(db, now)).resolves.toBe(0);
  const editedNotices = (await db.select().from(documentNotices)
    .where(eq(documentNotices.documentId, edited.id)))
    .map((notice) => [notice.expiryDate, notice.threshold]).sort();
  expect(editedNotices).toEqual([["2026-12-24", 7], ["2027-01-18", 30]]);
});

it("valida responsável e faixas nas configurações", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Alertas C" });
  const values = { action: "document", title: "Alvará", categoryId: "", issueDate: "",
    expiryDate: "2027-01-18", issuer: "", number: "" };
  await expect(mutateWorkspace(db, owner, organization.id, { ...values, responsibleId: outsider }))
    .rejects.toThrow();
  await expect(mutateWorkspace(db, owner, organization.id, { ...values, responsibleId: owner }))
    .resolves.toEqual(expect.any(String));
  await mutateWorkspace(db, owner, organization.id, { action: "settings", name: "Alertas C",
    expiryWindow: 30, documentAlertsEnabled: "on", documentAlertDays: ["7", "30", "7"] });
  let [row] = await db.select().from(organizations).where(eq(organizations.id, organization.id));
  expect(row.documentAlertsEnabled).toBe(true);
  expect(row.documentAlertDays).toEqual([30, 7]);
  await expect(mutateWorkspace(db, owner, organization.id, { action: "settings", name: "Alertas C",
    expiryWindow: 30, documentAlertDays: ["8"] })).rejects.toThrow();
  await mutateWorkspace(db, owner, organization.id, { action: "settings", name: "Alertas C",
    expiryWindow: 30, documentAlertDays: [] });
  [row] = await db.select().from(organizations).where(eq(organizations.id, organization.id));
  expect(row.documentAlertsEnabled).toBe(false);
  expect(row.documentAlertDays).toEqual([30, 15, 7, 1, 0]);
});
