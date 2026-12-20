import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { auditEvents, documents, invitations, memberships, subscriptions, users } from "./schema";
import { createOrganization, getOrganizationOverview } from "../services/organizations";
import { mutateWorkspace, readInventory, withWorkspace } from "../services/workspace";
import { mutateProductMonitoring } from "../services/product-monitoring";
import { BillingLimitError } from "../services/billing";
import { createCheckoutSession, createPortalSession, type StripeBillingClient } from "../services/stripe-billing";
import {
  acceptInvitation, changeMemberRole, createInvitation, hashInvitationToken,
  InvitationError, listTeam, readInvitationByToken, removeMember, resendInvitation,
  revokeInvitation, sendInvitationEmail, transferOwnership,
} from "../services/invitations";

const client = new PGlite();
const db = drizzle(client);
const input = { name: "Empresa Exemplo", country: "BR", timezone: "America/Bahia", currency: "BRL", locale: "pt-BR" };
const people: Record<string, string> = {};

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const rows = await db.insert(users).values([
    { email: "owner@equipe.test", emailVerified: new Date(), name: "Dona" },
    { email: "admin@equipe.test", emailVerified: new Date(), name: "Admin" },
    { email: "editor@equipe.test", emailVerified: new Date(), name: "Editora" },
    { email: "viewer@equipe.test", emailVerified: new Date(), name: "Leitor" },
    { email: "extra@equipe.test", emailVerified: new Date() },
    { email: "extra2@equipe.test", emailVerified: new Date() },
    { email: "outsider@equipe.test", emailVerified: new Date() },
    { email: "unverified@equipe.test" },
  ]).returning({ id: users.id, email: users.email });
  for (const row of rows) people[row.email.split("@")[0]] = row.id;
}, 30000);

afterAll(() => client.close());

async function inviteAndAccept(
  organizationId: string, email: string, role: string, userId: string, actor = people.owner,
) {
  const created = await createInvitation(db, actor, organizationId, { email, role });
  expect(created).toBeTruthy();
  return acceptInvitation(db, userId, created!.token);
}

const documentInput = {
  action: "document", title: "Alvará", categoryId: "", issueDate: "",
  expiryDate: "2027-01-31", issuer: "", number: "", responsibleId: "",
};

it("convite aceito vira membro com o papel; token puro nunca fica no banco", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe A" });
  const created = await createInvitation(db, people.owner, organization.id, {
    email: "  EDITOR@equipe.test ", role: "editor",
  });
  expect(created).toBeTruthy();
  expect(created!.invitation.email).toBe("editor@equipe.test");
  expect(created!.invitation.tokenHash).toBe(hashInvitationToken(created!.token));
  expect(created!.invitation.tokenHash).not.toContain(created!.token);
  const days = (created!.invitation.expiresAt.getTime() - Date.now()) / 86400000;
  expect(days).toBeGreaterThan(6.9);
  expect(days).toBeLessThanOrEqual(7);

  const preview = await readInvitationByToken(db, created!.token);
  expect(preview).toMatchObject({ organizationName: "Equipe A", role: "editor", status: "pending" });

  // E-mail diferente do convidado não aceita; link vazado não vira acesso.
  await expect(acceptInvitation(db, people.viewer, created!.token))
    .rejects.toMatchObject({ reason: "email-mismatch" });
  await expect(acceptInvitation(db, people.editor, created!.token))
    .resolves.toMatchObject({ organizationId: organization.id, role: "editor", alreadyMember: false });
  // Reutilizado não entra de novo.
  await expect(acceptInvitation(db, people.editor, created!.token))
    .rejects.toMatchObject({ reason: "accepted" });

  // Editor lê e escreve conteúdo, mas não configurações nem equipe.
  await expect(withWorkspace(db, people.editor, organization.id, "read", readInventory))
    .resolves.toEqual([]);
  await expect(mutateWorkspace(db, people.editor, organization.id, documentInput)).resolves.toBeTruthy();
  await expect(mutateWorkspace(db, people.editor, organization.id, {
    action: "settings", name: "Equipe A", expiryWindow: 30,
  })).resolves.toBeUndefined();
  await expect(mutateWorkspace(db, people.editor, organization.id, {
    action: "category", name: "Licenças",
  })).resolves.toBeUndefined();
  await expect(createInvitation(db, people.editor, organization.id, {
    email: "viewer@equipe.test", role: "viewer",
  })).rejects.toMatchObject({ reason: "forbidden" });
  await expect(getOrganizationOverview(db, people.editor, organization.id))
    .resolves.toMatchObject({ role: "editor", activeDocuments: 1 });
});

it("viewer só lê: não cria nem arquiva nem pela chamada direta ao serviço", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe B" });
  const docId = await mutateWorkspace(db, people.owner, organization.id, documentInput);
  await inviteAndAccept(organization.id, "viewer@equipe.test", "viewer", people.viewer);

  await expect(withWorkspace(db, people.viewer, organization.id, "read", readInventory))
    .resolves.toHaveLength(1);
  await expect(mutateWorkspace(db, people.viewer, organization.id, documentInput))
    .resolves.toBeUndefined();
  await expect(mutateWorkspace(db, people.viewer, organization.id, { action: "archive", id: docId }))
    .resolves.toBeUndefined();
  await expect(mutateProductMonitoring(db, people.viewer, organization.id, {
    action: "toggle", enabled: "true",
  })).resolves.toBeUndefined();
  await expect(changeMemberRole(db, people.viewer, organization.id, people.owner, "viewer"))
    .rejects.toMatchObject({ reason: "forbidden" });
});

it("admin gerencia equipe, mas não mexe no owner nem na cobrança", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe C" });
  await inviteAndAccept(organization.id, "admin@equipe.test", "admin", people.admin);

  // Admin convida, troca papel e remove.
  await inviteAndAccept(organization.id, "viewer@equipe.test", "viewer", people.viewer, people.admin);
  await expect(changeMemberRole(db, people.admin, organization.id, people.viewer, "editor"))
    .resolves.toBe(people.viewer);
  await expect(removeMember(db, people.admin, organization.id, people.viewer))
    .resolves.toBe(people.viewer);

  // Admin não altera/remove o owner nem promove alguém a owner.
  await expect(changeMemberRole(db, people.admin, organization.id, people.owner, "admin"))
    .rejects.toMatchObject({ reason: "owner-protected" });
  await expect(removeMember(db, people.admin, organization.id, people.owner))
    .rejects.toMatchObject({ reason: "owner-protected" });
  await expect(createInvitation(db, people.admin, organization.id, {
    email: "extra@equipe.test", role: "owner",
  })).rejects.toMatchObject({ reason: "invalid-role" });
  await expect(changeMemberRole(db, people.admin, organization.id, people.admin, "viewer"))
    .rejects.toMatchObject({ reason: "self" });

  // Cobrança só do owner: admin não abre checkout nem portal.
  const stripe = {
    customers: { create: async () => ({ id: "cus_equipe" }) },
    checkout: { sessions: { create: async () => ({ url: "https://checkout.stripe.test/s" }) } },
    billingPortal: { sessions: { create: async () => ({ url: "https://billing.stripe.test/p" }) } },
  } as unknown as StripeBillingClient;
  const env = { AUTH_URL: "https://expirion.cloud", STRIPE_PRICE_PRO_BRL: "price_pro_brl" };
  await expect(createCheckoutSession(db, people.admin, organization.id, "pro", stripe, env))
    .resolves.toBeNull();
  await expect(createPortalSession(db, people.admin, organization.id, stripe, env))
    .resolves.toBeNull();
  await expect(createCheckoutSession(db, people.owner, organization.id, "pro", stripe, env))
    .resolves.toMatchObject({ kind: "checkout" });
});

it("convite pendente conta no limite de membros; aceite não conta em dobro", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe D", plan: "starter" });
  await db.update(subscriptions).set({ status: "active", trialEndsAt: null })
    .where(eq(subscriptions.organizationId, organization.id));

  const first = await createInvitation(db, people.owner, organization.id, {
    email: "editor@equipe.test", role: "editor",
  });
  await createInvitation(db, people.owner, organization.id, {
    email: "viewer@equipe.test", role: "viewer",
  });
  // Owner + 2 pendentes = limite do Starter (3).
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "extra@equipe.test", role: "viewer",
  })).rejects.toBeInstanceOf(BillingLimitError);

  // Aceitar converte pendente em membro sem estourar.
  await acceptInvitation(db, people.editor, first!.token);
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "extra@equipe.test", role: "viewer",
  })).rejects.toMatchObject({ reason: "members" });

  // Revogar libera o lugar.
  const team = await listTeam(db, organization.id);
  const pendingViewer = team.invitations.find((row) => row.email === "viewer@equipe.test")!;
  await revokeInvitation(db, people.owner, organization.id, pendingViewer.id);
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "extra@equipe.test", role: "viewer",
  })).resolves.toBeTruthy();
});

it("expirado, revogado e reenviado: só o link vigente aceita", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe E" });
  const now = new Date();

  const expiring = await createInvitation(db, people.owner, organization.id, {
    email: "editor@equipe.test", role: "editor",
  }, now);
  const afterExpiry = new Date(now.getTime() + 8 * 86400000);
  await expect(acceptInvitation(db, people.editor, expiring!.token, afterExpiry))
    .rejects.toMatchObject({ reason: "expired" });
  expect((await readInvitationByToken(db, expiring!.token, afterExpiry))?.status).toBe("expired");

  // Reenviar renova e gira o token: o link antigo morre.
  const resent = await resendInvitation(
    db, people.owner, organization.id, expiring!.invitation.id, afterExpiry);
  expect(resent!.token).not.toBe(expiring!.token);
  await expect(acceptInvitation(db, people.editor, expiring!.token, afterExpiry))
    .rejects.toMatchObject({ reason: "invalid" });
  await expect(acceptInvitation(db, people.editor, resent!.token, afterExpiry))
    .resolves.toMatchObject({ role: "editor" });

  const revoked = await createInvitation(db, people.owner, organization.id, {
    email: "viewer@equipe.test", role: "viewer",
  });
  await revokeInvitation(db, people.owner, organization.id, revoked!.invitation.id);
  await expect(acceptInvitation(db, people.viewer, revoked!.token))
    .rejects.toMatchObject({ reason: "revoked" });
  await expect(resendInvitation(db, people.owner, organization.id, revoked!.invitation.id))
    .rejects.toMatchObject({ reason: "revoked" });

  // Já membro, já convidado, e-mail inválido e papel sem uso são recusados.
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "editor@equipe.test", role: "viewer",
  })).rejects.toMatchObject({ reason: "already-member" });
  await createInvitation(db, people.owner, organization.id, {
    email: "extra@equipe.test", role: "viewer",
  });
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "extra@equipe.test", role: "editor",
  })).rejects.toMatchObject({ reason: "already-invited" });
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "não-é-email", role: "viewer",
  })).rejects.toMatchObject({ reason: "invalid-email" });
  await expect(createInvitation(db, people.owner, organization.id, {
    email: "extra2@equipe.test", role: "manager",
  })).rejects.toMatchObject({ reason: "invalid-role" });

  // E-mail não verificado não aceita, mesmo sendo o convidado.
  const unverified = await createInvitation(db, people.owner, organization.id, {
    email: "unverified@equipe.test", role: "viewer",
  });
  await expect(acceptInvitation(db, people.unverified, unverified!.token))
    .rejects.toMatchObject({ reason: "unverified" });
});

it("remover revoga na hora, desvincula responsável e preserva histórico", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe F" });
  await inviteAndAccept(organization.id, "editor@equipe.test", "editor", people.editor);
  const docId = await mutateWorkspace(db, people.owner, organization.id, {
    ...documentInput, responsibleId: people.editor,
  });
  expect(docId).toBeTruthy();

  await removeMember(db, people.owner, organization.id, people.editor);
  await expect(withWorkspace(db, people.editor, organization.id, "read", readInventory))
    .resolves.toBeUndefined();
  const [doc] = await db.select().from(documents).where(eq(documents.id, docId!));
  expect(doc.responsibleId).toBeNull();
  const audit = await db.select().from(auditEvents)
    .where(eq(auditEvents.organizationId, organization.id));
  expect(audit.map((row) => row.action)).toContain("team.member.removed");
  expect(audit.map((row) => row.action)).toContain("team.invitation.accepted");
  expect(audit.some((row) => row.actorId === people.editor && row.action === "team.invitation.accepted")).toBe(true);
});

it("editor pode ser responsável por alertas de documento e lote; viewer não", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe G" });
  await inviteAndAccept(organization.id, "editor@equipe.test", "editor", people.editor);
  await inviteAndAccept(organization.id, "viewer@equipe.test", "viewer", people.viewer);

  await expect(mutateWorkspace(db, people.owner, organization.id, {
    ...documentInput, responsibleId: people.editor,
  })).resolves.toBeTruthy();
  await expect(mutateWorkspace(db, people.owner, organization.id, {
    ...documentInput, title: "Outro", responsibleId: people.viewer,
  })).rejects.toThrow();

  await mutateProductMonitoring(db, people.owner, organization.id, { action: "toggle", enabled: "true" });
  const productId = await mutateProductMonitoring(db, people.editor, organization.id, {
    action: "product", name: "Leite", category: "Laticínios", subcategory: "", manufacturer: "",
    brand: "", description: "", barcode: "", internalCode: "", registration: "", unit: "",
    storage: "", alertDays: "", customFields: "",
  });
  const batch = {
    action: "batch", productId, code: "L1", manufacturedOn: "", expiryDate: "2027-02-01",
    referenceQuantity: "", supplier: "", branch: "", location: "", notes: "",
    alertDays: "", customFields: "", documentId: "",
  };
  await expect(mutateProductMonitoring(db, people.editor, organization.id, {
    ...batch, responsibleId: people.editor,
  })).resolves.toBeTruthy();
  await expect(mutateProductMonitoring(db, people.editor, organization.id, {
    ...batch, code: "L2", responsibleId: people.viewer,
  })).rejects.toThrow();
  // Viewer não escreve lote; editor não liga/desliga o módulo.
  await expect(mutateProductMonitoring(db, people.viewer, organization.id, {
    ...batch, code: "L3", responsibleId: "",
  })).resolves.toBeUndefined();
  await expect(mutateProductMonitoring(db, people.editor, organization.id, {
    action: "toggle", enabled: "false",
  })).resolves.toBeUndefined();
});

it("transferência mantém um owner e move a cobrança; empresa nunca fica sem owner", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe H" });
  await inviteAndAccept(organization.id, "admin@equipe.test", "admin", people.admin);

  await expect(removeMember(db, people.owner, organization.id, people.owner))
    .rejects.toMatchObject({ reason: "self" });
  await expect(transferOwnership(db, people.admin, organization.id, people.owner))
    .rejects.toMatchObject({ reason: "forbidden" });

  await transferOwnership(db, people.owner, organization.id, people.admin);
  const rows = await db.select().from(memberships)
    .where(eq(memberships.organizationId, organization.id));
  expect(rows.filter((row) => row.role === "owner")).toHaveLength(1);
  expect(rows.find((row) => row.userId === people.admin)?.role).toBe("owner");
  expect(rows.find((row) => row.userId === people.owner)?.role).toBe("admin");

  const stripe = {
    customers: { create: async () => ({ id: "cus_h" }) },
    checkout: { sessions: { create: async () => ({ url: "https://checkout.stripe.test/s" }) } },
    billingPortal: { sessions: { create: async () => ({ url: "https://billing.stripe.test/p" }) } },
  } as unknown as StripeBillingClient;
  const env = { AUTH_URL: "https://expirion.cloud", STRIPE_PRICE_PRO_BRL: "price_pro_brl" };
  await expect(createCheckoutSession(db, people.owner, organization.id, "pro", stripe, env))
    .resolves.toBeNull();
  await expect(createCheckoutSession(db, people.admin, organization.id, "pro", stripe, env))
    .resolves.toMatchObject({ kind: "checkout" });
});

it("isolamento entre empresas na equipe e nos convites", async () => {
  const first = await createOrganization(db, people.owner, { ...input, name: "Equipe I" });
  const second = await createOrganization(db, people.outsider, { ...input, name: "Equipe J" });
  await inviteAndAccept(first.id, "editor@equipe.test", "editor", people.editor);

  // Quem não é membro não convida, não remove e não lê a outra empresa.
  await expect(createInvitation(db, people.editor, second.id, {
    email: "viewer@equipe.test", role: "viewer",
  })).resolves.toBeNull();
  await expect(removeMember(db, people.owner, second.id, people.outsider)).resolves.toBeNull();
  await expect(withWorkspace(db, people.editor, second.id, "read", readInventory))
    .resolves.toBeUndefined();
  await expect(getOrganizationOverview(db, people.editor, second.id)).resolves.toBeUndefined();

  // Mesmo e-mail pode ter convite pendente em empresas diferentes.
  await createInvitation(db, people.owner, first.id, { email: "extra@equipe.test", role: "viewer" });
  await expect(createInvitation(db, people.outsider, second.id, {
    email: "extra@equipe.test", role: "viewer",
  })).resolves.toBeTruthy();
  const team = await listTeam(db, first.id);
  expect(team.members.map((member) => member.email)).not.toContain("outsider@equipe.test");
  const stored = await db.select().from(invitations)
    .where(and(eq(invitations.email, "extra@equipe.test"), eq(invitations.status, "pending"),
      inArray(invitations.organizationId, [first.id, second.id])));
  expect(stored).toHaveLength(2);
});

it("e-mail do convite sai pelo Resend com link de uso único e remetente atual", async () => {
  const organization = await createOrganization(db, people.owner, { ...input, name: "Equipe K" });
  const created = await createInvitation(db, people.owner, organization.id, {
    email: "editor@equipe.test", role: "editor",
  });
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchMock = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response("{}", { status: 200 });
  }) as unknown as typeof fetch;
  const env = {
    RESEND_API_KEY: "re_test", EMAIL_FROM: "Expirion <acesso@expirion.cloud>",
    AUTH_URL: "https://expirion.cloud",
  };
  await expect(sendInvitationEmail(created!, env, fetchMock)).resolves.toBe(true);
  expect(calls).toHaveLength(1);
  expect(calls[0].url).toBe("https://api.resend.com/emails");
  const body = JSON.parse(String(calls[0].init.body));
  expect(body.from).toBe(env.EMAIL_FROM);
  expect(body.to).toEqual(["editor@equipe.test"]);
  expect(body.subject).toContain("Equipe K");
  expect(body.text).toContain("https://expirion.cloud/convite/" + created!.token);
  expect(body.text).toContain("Editor");
  expect((calls[0].init.headers as Record<string, string>)["Idempotency-Key"])
    .toContain(created!.invitation.id);

  // Sem configuração de envio, retorna false sem lançar.
  await expect(sendInvitationEmail(created!, {}, fetchMock)).resolves.toBe(false);
  expect(InvitationError).toBeTruthy();
});
