import { TOTP } from "otpauth";
import { beginMfa, readMfaSession, readMfaSetup, verifyMfa } from "../services/mfa";
import { sessions } from "./schema";
import { EmailRateLimited, reserveLoginEmail } from "../services/auth-email-limit";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { organizations, users, categories, documents } from "./schema";
import { createOrganization, getOrganizationOverview, listOrganizations } from "../services/organizations";

import { mutateWorkspace, readAudit, readInventory, withManagedWorkspace } from "../services/workspace";

const client = new PGlite();
const db = drizzle(client);
let alice: string;
let bob: string;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const [first, second] = await db.insert(users).values([
    { email: "alice@example.test", emailVerified: new Date() },
    { email: "bob@example.test", emailVerified: new Date() },
  ]).returning({ id: users.id });
  alice = first.id;
  bob = second.id;
}, 30000);

afterAll(() => client.close());

const input = { name: "Empresa Exemplo", country: "BR", timezone: "America/Bahia", currency: "BRL", locale: "pt-BR" };

describe("persistência multiempresa", () => {
  it("cria a empresa e o vínculo de proprietário atomicamente", async () => {
    const organization = await createOrganization(db, alice, input);
    await expect(listOrganizations(db, alice)).resolves.toEqual([
      expect.objectContaining({ id: organization.id, role: "owner", name: input.name }),
    ]);
    await expect(listOrganizations(db, bob)).resolves.toEqual([]);
  });

  it("carrega o painel apenas para membros e conta apenas documentos da empresa selecionada", async () => {
    const first = await createOrganization(db, alice, input);
    const second = await createOrganization(db, bob, input);
    await db.insert(documents).values([
      { organizationId: first.id, title: "Documento ativo" },
      { organizationId: first.id, title: "Documento arquivado", archivedAt: new Date() },
      { organizationId: second.id, title: "Documento de outra empresa" },
    ]);

    await expect(getOrganizationOverview(db, alice, first.id)).resolves.toEqual(
      expect.objectContaining({ id: first.id, activeDocuments: 1 }),
    );
    await expect(getOrganizationOverview(db, alice, second.id)).resolves.toBeUndefined();
    await expect(getOrganizationOverview(db, alice, "inválido")).resolves.toBeUndefined();
  });

  it("bloqueia criação por usuário sem verificação e mantém a contagem", async () => {
    const [unverified] = await db.insert(users).values({ email: "pending@example.test" }).returning();
    const before = await db.$count(organizations);
    await expect(createOrganization(db, unverified.id, input)).rejects.toThrow("E-mail verificado");
    expect(await db.$count(organizations)).toBe(before);
  });

  it("rejeita categoria de outra empresa mesmo com UUID conhecido", async () => {
    const first = await createOrganization(db, alice, input);
    const second = await createOrganization(db, bob, { ...input, name: "Outra empresa" });
    const [category] = await db.insert(categories).values({
      organizationId: second.id, name: "Licenças",
    }).returning();
    await expect(db.insert(documents).values({
      organizationId: first.id, categoryId: category.id, title: "Alvará",
    })).rejects.toMatchObject({ cause: { code: "23503" } });
    await expect(db.insert(documents).values({
      organizationId: second.id, categoryId: category.id, title: "Alvará",
    }).returning()).resolves.toEqual([expect.objectContaining({ organizationId: second.id })]);
  });
  it("registra operações e inventário por empresa, impedindo alterações entre tenants", async () => {
    const organization = await createOrganization(db, alice, input);
    const categoryId = await mutateWorkspace(db, alice, organization.id, { action: "category", name: "Licença", requiresExpiry: "on" });
    const documentId = await mutateWorkspace(db, alice, organization.id, {
      action: "document", title: "Alvará operacional", categoryId, issueDate: "", expiryDate: "", issuer: "", number: "",
    });
    await expect(mutateWorkspace(db, bob, organization.id, { action: "archive", id: documentId })).resolves.toBeUndefined();
    await expect(withManagedWorkspace(db, bob, organization.id, readInventory)).resolves.toBeUndefined();
    await expect(withManagedWorkspace(db, alice, organization.id, readInventory)).resolves.toEqual([
      expect.objectContaining({ id: documentId, category: "Licença", status: "incomplete" }),
    ]);
    await mutateWorkspace(db, alice, organization.id, { action: "archive", id: documentId });
    await expect(withManagedWorkspace(db, alice, organization.id, readInventory)).resolves.toEqual([
      expect.objectContaining({ id: documentId, status: "archived" }),
    ]);
    const events = await readAudit(db, organization.id);
    expect(events.map(({ action }) => action).sort()).toEqual(["archive", "category", "document"]);
  });
  it("edita um documento da empresa e preserva o original se o vínculo pertencer a outro tenant", async () => {
    const first = await createOrganization(db, alice, input);
    const second = await createOrganization(db, bob, input);
    const values = { action: "document", title: "Título original", categoryId: "", issueDate: "", expiryDate: "", issuer: "", number: "" };
    const id = await mutateWorkspace(db, alice, first.id, values);
    await expect(mutateWorkspace(db, bob, second.id, { ...values, id, title: "Alteração cruzada" })).rejects.toThrow();
    await expect(mutateWorkspace(db, alice, first.id, { ...values, id, title: "Título atualizado" })).resolves.toBe(id);
    await expect(withManagedWorkspace(db, alice, first.id, readInventory)).resolves.toEqual([
      expect.objectContaining({ id, title: "Título atualizado" }),
    ]);
    const audit = await readAudit(db, first.id);
    expect(audit.map(({ action }) => action)).toContain("document.updated");
  });
  it("limita envios concorrentes ao mesmo destinatário e permite outro endereço", async () => {
    const result = await Promise.allSettled(Array.from({ length: 5 }, (_, index) =>
      reserveLoginEmail(db, index % 2 ? "  pessoa@EXAMPLE.test " : "pessoa@example.test", "segredo-de-teste")));
    expect(result.filter(({ status }) => status === "fulfilled")).toHaveLength(3);
    for (const attempt of result) {
      if (attempt.status === "rejected") expect(attempt.reason).toBeInstanceOf(EmailRateLimited);
    }
    await expect(reserveLoginEmail(db, "outra@example.test", "segredo-de-teste")).resolves.toBeUndefined();
  });
  it("ativa MFA por sessão, bloqueia reuso e consome cada código de recuperação uma vez", async () => {
    const master = "chave-exclusiva-para-este-teste";
    const now = new Date();
    const expires = new Date(now.getTime() + 60_000);
    await db.insert(sessions).values(["mfa-a", "mfa-b", "mfa-c"].map((sessionToken) => ({ sessionToken, userId: alice, expires })));
    await beginMfa(db, alice, master);
    const exposed = await readMfaSetup(db, alice, master);
    if (!exposed || exposed.confirmed) throw Error("Configuração inicial não encontrada");
    await beginMfa(db, alice, master, true);
    const setup = await readMfaSetup(db, alice, master);
    if (!setup || setup.confirmed) throw Error("Cadastro MFA não iniciado");
    expect(setup.secret).not.toBe(exposed.secret);
    expect(setup.recoveryCodes).not.toContain(exposed.recoveryCodes[0]);
    const otp = new TOTP({ secret: setup.secret }).generate({ timestamp: now.getTime() });
    await expect(verifyMfa(db, alice, "mfa-a", master, setup.recoveryCodes[0], now)).resolves.toBe("invalid");
    await expect(verifyMfa(db, alice, "mfa-a", master, otp, now)).resolves.toBe("verified");
    await beginMfa(db, alice, master, true);
    await expect(readMfaSetup(db, alice, master)).resolves.toEqual({ confirmed: true });
    await expect(readMfaSession(db, alice, "mfa-a")).resolves.toBe(true);
    await expect(readMfaSession(db, alice, "mfa-b")).resolves.toBe(false);
    await expect(verifyMfa(db, alice, "mfa-b", master, otp, now)).resolves.toBe("invalid");
    await expect(verifyMfa(db, alice, "mfa-b", master, setup.recoveryCodes[0], now)).resolves.toBe("verified");
    await expect(verifyMfa(db, alice, "mfa-c", master, setup.recoveryCodes[0], now)).resolves.toBe("invalid");
    for (let attempt = 0; attempt < 4; attempt++) {
      await expect(verifyMfa(db, alice, "mfa-c", master, "inválido", now)).resolves.toBe("invalid");
    }
    await expect(verifyMfa(db, alice, "mfa-c", master, setup.recoveryCodes[1], now)).resolves.toBe("limited");
  });
});
