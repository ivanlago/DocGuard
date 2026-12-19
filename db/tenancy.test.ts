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
import { monitoringEnabled, mutateProductMonitoring, readProductMonitoring } from "../services/product-monitoring";
import { enterWithPassword, issueEmailCode, redeemEmailCode } from "../services/email-access";
import { recordBatchNotices } from "../services/batch-notices";
import { saveMonitoringFile } from "../services/monitoring-files";
import { batchImportHeader, parseBatchCsv } from "../services/batch-import";
import { linkVerifiedGmail } from "../services/google-login";

const client = new PGlite();
const db = drizzle(client);

it("vincula o Google somente a um cadastro verificado e preserva o vínculo existente", async () => {
  await db.insert(users).values([
    {email:"gmail-link-test@gmail.com",emailVerified:new Date()},
    {email:"gmail-unverified-test@gmail.com"},
    {email:"gmail-other-test@gmail.com",emailVerified:new Date()},
  ]);
  await expect(linkVerifiedGmail(db,"gmail-unverified-test@gmail.com","test-sub-1")).resolves.toBe(false);
  await expect(linkVerifiedGmail(db,"gmail-link-test@gmail.com","test-sub-1")).resolves.toBe(true);
  await expect(linkVerifiedGmail(db,"gmail-link-test@gmail.com","test-sub-1")).resolves.toBe(true);
  await expect(linkVerifiedGmail(db,"gmail-link-test@gmail.com","test-sub-2")).resolves.toBe(false);
  await expect(linkVerifiedGmail(db,"gmail-other-test@gmail.com","test-sub-1")).resolves.toBe(false);
});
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

it("consome códigos uma vez e permite definir senha com prova de posse do e-mail", async () => {
  const email = "credenciais@example.test";
  const secret = "segredo de teste do acesso";
  const lifetime = 60;
  let code = "";
  const collect = async (_email: string, sent: string) => { code = sent; };
  const signup = await issueEmailCode(db,email,"cadastro",secret,collect);
  await expect(redeemEmailCode(db,signup,"login",code,secret,lifetime)).resolves.toBeNull();
  const first = await redeemEmailCode(db,signup,"cadastro",code,secret,lifetime);
  expect(first).toBeTruthy();
  await expect(redeemEmailCode(db,signup,"cadastro",code,secret,lifetime)).resolves.toBeNull();
  const reset = await issueEmailCode(db,email,"senha",secret,collect);
  const password = "Uma senha longa para testes";
  await expect(redeemEmailCode(db,reset,"senha",code,secret,lifetime,password)).resolves.toEqual(expect.any(String));
  await expect(enterWithPassword(db,email,"Uma senha longa incorreta",secret,lifetime)).resolves.toBeNull();
  await expect(enterWithPassword(db,email,password,secret,lifetime)).resolves.toEqual(expect.any(String));
  expect((await db.select().from(sessions)).some(row => row.sessionToken === first)).toBe(false);
});

it("isola validade de lotes por empresa e separa encerramento da validade", async () => {
  const [{id: manager}, {id: outsider}] = await db.insert(users).values([
    {email:"lotes-a@example.test",emailVerified:new Date()},
    {email:"lotes-b@example.test",emailVerified:new Date()},
  ]).returning();
  const owner = await createOrganization(db, manager, {...input,name:"Produtos A"});
  const other = await createOrganization(db, outsider, {...input,name:"Produtos B"});
  const product = {action:"product",name:"Reagente",category:"Insumos",subcategory:"",manufacturer:"",
    brand:"",description:"",barcode:"",internalCode:"",registration:"",unit:"frascos",storage:""};
  await expect(monitoringEnabled(db,owner.id)).resolves.toBe(false);
  await expect(mutateProductMonitoring(db,manager,owner.id,product)).rejects.toThrow();
  await expect(mutateProductMonitoring(db,outsider,owner.id,{action:"toggle",enabled:"true"})).resolves.toBeUndefined();
  await mutateProductMonitoring(db,manager,owner.id,{action:"toggle",enabled:"true"});
  await mutateProductMonitoring(db,manager,owner.id,{action:"email-alerts",enabled:"true"});
  await mutateProductMonitoring(db,outsider,other.id,{action:"toggle",enabled:"true"});
  const productId = await mutateProductMonitoring(db,manager,owner.id,product);
  await mutateProductMonitoring(db,manager,owner.id,{action:"category",name:"Insumos",alertDays:"30,14"});
  await mutateProductMonitoring(db,outsider,other.id,{action:"category",name:"Insumos",alertDays:"21"});
  const batch = {action:"batch",productId,code:"A01",manufacturedOn:"2020-01-01",expiryDate:"2020-12-31",
    referenceQuantity:"3,5",supplier:"",branch:"",location:"",responsibleId:manager,notes:"",alertDays:"30,7,0"};
  await expect(mutateProductMonitoring(db,outsider,other.id,batch)).rejects.toThrow();
  await expect(mutateProductMonitoring(db,manager,owner.id,{...batch,responsibleId:outsider})).rejects.toThrow();
  const id = await mutateProductMonitoring(db,manager,owner.id,batch);
  const jobTime = new Date("2021-01-02T12:00:00Z");
  await expect(recordBatchNotices(db,jobTime)).resolves.toBe(2);
  await expect(recordBatchNotices(db,jobTime)).resolves.toBe(0);
  const readAlert = async () => (await readProductMonitoring(db,owner)).batches[0]?.alert;
  expect(await readAlert()).toBe(0);
  await mutateProductMonitoring(db,manager,owner.id,{...batch,id,alertDays:""});
  expect(await readAlert()).toBe(14);
  await mutateProductMonitoring(db,manager,owner.id,{...product,id:productId,alertDays:"10,3"});
  expect(await readAlert()).toBe(3);
  await expect(mutateProductMonitoring(db,manager,owner.id,{...batch,id,documentId:crypto.randomUUID()})).rejects.toThrow();
  const [evidence, external] = await db.insert(documents).values([
    {organizationId:owner.id,title:"Comprovante interno"},
    {organizationId:other.id,title:"Comprovante externo"},
  ]).returning({id:documents.id});
  const disposition = {action:"disposition",id,kind:"Outra",customKind:"Inspeção interna",notes:"Rótulo revisado"};
  await expect(mutateProductMonitoring(db,manager,owner.id,{...disposition,documentId:external.id})).rejects.toThrow();
  await mutateProductMonitoring(db,manager,owner.id,{...disposition,documentId:evidence.id});
  await mutateProductMonitoring(db,manager,owner.id,{...batch,id,documentId:evidence.id});
  const upload = new FormData();
  upload.set("kind","batch");
  upload.set("parentId",id!);
  upload.set("file",new File(["<svg/>"],"malformado.png",{type:"image/png"}));
  await expect(saveMonitoringFile(db,manager,owner.id,upload)).rejects.toThrow();
  upload.set("file",new File(["%PDF-1.4\n%%EOF"],"evidencia.pdf",{type:"application/pdf"}));
  await expect(saveMonitoringFile(db,outsider,other.id,upload)).rejects.toThrow();
  await expect(saveMonitoringFile(db,manager,owner.id,upload)).resolves.toBe(id);
  await expect(mutateProductMonitoring(db,manager,owner.id,batch)).rejects.toThrow();
  await mutateProductMonitoring(db,manager,owner.id,{action:"disposition",id,kind:"Encerramento",notes:"Providência conferida"});
  const data = await readProductMonitoring(db,owner);
  expect(data.batches).toEqual([expect.objectContaining({id,status:"expired",closedAt:expect.any(Date),
    referenceQuantity:"3.5",quantityUpdatedAt:expect.any(Date),documentId:evidence.id})]);
  expect(data.actions).toEqual(expect.arrayContaining([
    expect.objectContaining({batchId:id,actorId:manager,action:"Encerramento"}),
    expect.objectContaining({batchId:id,actorId:manager,action:"Inspeção interna",documentId:evidence.id}),
  ]));
  expect(data.categories).toEqual([expect.objectContaining({name:"Insumos",alertDays:[30,14]})]);
  expect(data.notices.map(notice => notice.threshold).sort()).toEqual([-1,0]);
  expect(data.notices.every(notice => notice.mailState === "pending")).toBe(true);
  expect(data.files).toEqual([expect.objectContaining({batchId:id,name:"evidencia.pdf"})]);
  await expect(mutateProductMonitoring(db,manager,owner.id,{...batch,id})).rejects.toThrow();
  await mutateProductMonitoring(db,manager,owner.id,{action:"toggle",enabled:"false"});
  await expect(monitoringEnabled(db,owner.id)).resolves.toBe(false);
  expect((await readProductMonitoring(db,other)).batches).toEqual([]);
});

it("valida o CSV de lotes com células delimitadas e rejeita linhas incompletas", () => {
  expect(parseBatchCsv(`\uFEFF${batchImportHeader}\r\nP1;A01;2030-12-31;;"São Paulo; Anexo"\r\n`)).toEqual([
    {internalCode:"P1",code:"A01",expiryDate:"2030-12-31",manufacturedOn:"",branch:"São Paulo; Anexo"},
  ]);
  expect(() => parseBatchCsv(`${batchImportHeader}\nP1;A01;2030-12-31`)).toThrow();
});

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
