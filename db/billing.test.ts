import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { billingEvents, documents, organizations, subscriptions, users } from "./schema";
import { createOrganization } from "../services/organizations";
import { mutateWorkspace } from "../services/workspace";
import {
  addOrganizationMember, BillingLimitError, processStripeEvent, readBillingOverview, readSubscription,
} from "../services/billing";
import {
  checkoutIdempotencyKey, createCheckoutSession, createPortalSession, type StripeBillingClient,
} from "../services/stripe-billing";

const client = new PGlite();
const db = drizzle(client);
const input = { name: "Empresa Exemplo", country: "BR", timezone: "America/Bahia", currency: "BRL", locale: "pt-BR" };
let owner: string;
let member: string;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const rows = await db.insert(users).values([
    { email: "billing-owner@example.test", emailVerified: new Date() },
    { email: "billing-member@example.test", emailVerified: new Date() },
    { email: "billing-third@example.test", emailVerified: new Date() },
    { email: "billing-fourth@example.test", emailVerified: new Date() },
  ]).returning({ id: users.id });
  owner = rows[0].id;
  member = rows[1].id;
  await db.insert(users).values({ email: "billing-extra@example.test", emailVerified: new Date() });
}, 30000);

afterAll(() => client.close());

async function setSubscription(organizationId: string, values: Partial<typeof subscriptions.$inferInsert>) {
  await db.update(subscriptions).set(values).where(eq(subscriptions.organizationId, organizationId));
}

it("cadastro persiste plano escolhido e abre trial de 14 dias com limites do Pro", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Trial", plan: "starter" });
  const [stored] = await db.select().from(organizations).where(eq(organizations.id, organization.id));
  expect(stored.selectedPlan).toBe("starter");
  const overview = await readBillingOverview(db, organization.id);
  expect(overview.subscription?.status).toBe("trialing");
  expect(overview.subscription?.plan).toBe("starter");
  expect(overview.limits).toEqual({ documents: 1000, members: 10, companies: 5 });
  expect(overview.access).toBe("full");
  const days = (overview.subscription!.trialEndsAt!.getTime() - Date.now()) / 86400000;
  expect(days).toBeGreaterThan(13.9);
  expect(days).toBeLessThanOrEqual(14);
});

it("limite de documentos conta só ativos; arquivar libera espaço", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Limite docs", plan: "starter" });
  await setSubscription(organization.id, { status: "active", trialEndsAt: null });
  const rows = await db.insert(documents).values(
    Array.from({ length: 200 }, (_, index) => ({ organizationId: organization.id, title: "Doc " + index })),
  ).returning({ id: documents.id });

  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "document", title: "Um a mais", categoryId: "", issueDate: "", expiryDate: "", issuer: "", number: "", responsibleId: "",
  })).rejects.toMatchObject({ reason: "documents" });

  await mutateWorkspace(db, owner, organization.id, { action: "archive", id: rows[0].id });
  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "document", title: "Agora cabe", categoryId: "", issueDate: "", expiryDate: "", issuer: "", number: "", responsibleId: "",
  })).resolves.toBeTruthy();
});

it("limite de membros é aplicado ao adicionar membro", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Limite membros", plan: "starter" });
  await setSubscription(organization.id, { status: "active", trialEndsAt: null });
  const others = await db.select({ id: users.id }).from(users);
  const candidates = others.map(({ id }) => id).filter((id) => id !== owner);
  await expect(addOrganizationMember(db, organization.id, candidates[0], "viewer")).resolves.toBeTruthy();
  await expect(addOrganizationMember(db, organization.id, candidates[1], "viewer")).resolves.toBeTruthy();
  await expect(addOrganizationMember(db, organization.id, candidates[2], "viewer"))
    .rejects.toBeInstanceOf(BillingLimitError);
});

it("trial vencido vira somente leitura, mas arquivar continua permitido", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Somente leitura", plan: "pro" });
  const [doc] = await db.insert(documents).values({ organizationId: organization.id, title: "Existente" })
    .returning({ id: documents.id });
  await setSubscription(organization.id, { trialEndsAt: new Date(Date.now() - 1000) });

  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "document", title: "Novo", categoryId: "", issueDate: "", expiryDate: "", issuer: "", number: "", responsibleId: "",
  })).rejects.toMatchObject({ reason: "readonly" });
  await expect(mutateWorkspace(db, owner, organization.id, { action: "archive", id: doc.id }))
    .resolves.toBe(doc.id);
  // Nada foi apagado.
  expect(await db.select().from(documents).where(eq(documents.organizationId, organization.id))).toHaveLength(1);
});

it("inadimplência tem carência de 7 dias antes do somente leitura", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Carência", plan: "pro" });
  const now = new Date();
  await setSubscription(organization.id, {
    status: "past_due", trialEndsAt: null,
    pastDueSince: new Date(now.getTime() - 6 * 86400000),
    currentPeriodEnd: new Date(now.getTime() - 6 * 86400000),
  });
  expect((await readBillingOverview(db, organization.id, now)).access).toBe("grace");
  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "document", title: "Na carência", categoryId: "", issueDate: "", expiryDate: "", issuer: "", number: "", responsibleId: "",
  })).resolves.toBeTruthy();

  await setSubscription(organization.id, { pastDueSince: new Date(now.getTime() - 8 * 86400000) });
  expect((await readBillingOverview(db, organization.id, now)).access).toBe("readonly");
});

it("empresa sem assinatura (legado) não tem limite nem somente leitura", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Legado" });
  await db.delete(subscriptions).where(eq(subscriptions.organizationId, organization.id));
  const overview = await readBillingOverview(db, organization.id);
  expect(overview.access).toBe("full");
  expect(overview.limits).toBeNull();
  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "document", title: "Sem limite", categoryId: "", issueDate: "", expiryDate: "", issuer: "", number: "", responsibleId: "",
  })).resolves.toBeTruthy();
});

it("webhook é idempotente e aplica transições de status", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Webhook", plan: "pro" });
  const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86400;
  const updated = {
    id: "evt_test_1", type: "customer.subscription.updated",
    data: { object: {
      id: "sub_test_1", customer: "cus_test_1", status: "active",
      current_period_end: periodEnd, trial_end: null, cancel_at: null,
      metadata: { organizationId: organization.id, plan: "business" },
      items: { data: [{ price: { id: "price_business_brl" }, current_period_end: periodEnd }] },
    } },
  };
  await expect(processStripeEvent(db, updated)).resolves.toBe("processed");
  await expect(processStripeEvent(db, updated)).resolves.toBe("duplicate");
  let subscription = await readSubscription(db, organization.id);
  expect(subscription?.status).toBe("active");
  expect(subscription?.plan).toBe("business");
  expect(subscription?.providerCustomerId).toBe("cus_test_1");
  expect(subscription?.providerSubscriptionId).toBe("sub_test_1");
  expect(await db.select().from(billingEvents).where(eq(billingEvents.eventId, "evt_test_1"))).toHaveLength(1);

  const failed = {
    id: "evt_test_2", type: "invoice.payment_failed",
    data: { object: { customer: "cus_test_1", subscription: "sub_test_1", metadata: {} } },
  };
  await expect(processStripeEvent(db, failed)).resolves.toBe("processed");
  subscription = await readSubscription(db, organization.id);
  expect(subscription?.status).toBe("past_due");
  expect(subscription?.pastDueSince).toBeTruthy();

  const paid = {
    id: "evt_test_3", type: "invoice.paid",
    data: { object: { customer: "cus_test_1", subscription: "sub_test_1", metadata: {} } },
  };
  await expect(processStripeEvent(db, paid)).resolves.toBe("processed");
  subscription = await readSubscription(db, organization.id);
  expect(subscription?.status).toBe("active");
  expect(subscription?.pastDueSince).toBeNull();

  const deleted = {
    id: "evt_test_4", type: "customer.subscription.deleted",
    data: { object: {
      id: "sub_test_1", customer: "cus_test_1", status: "canceled",
      current_period_end: periodEnd, metadata: { organizationId: organization.id },
      items: { data: [{ price: { id: "price_business_brl" } }] },
    } },
  };
  await expect(processStripeEvent(db, deleted)).resolves.toBe("processed");
  subscription = await readSubscription(db, organization.id);
  expect(subscription?.status).toBe("canceled");
  // Cancelado mas dentro do período pago: acesso mantido.
  expect((await readBillingOverview(db, organization.id)).access).toBe("full");
});

it("checkout e portal usam cliente mockado, preço da moeda e trial vigente", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Checkout", plan: "pro" });
  const calls: Record<string, unknown>[] = [];
  const stripe = {
    customers: { create: async (params: Record<string, unknown>) => { calls.push(params); return { id: "cus_mock" }; } },
    checkout: { sessions: { create: async (params: Record<string, unknown>) => { calls.push(params); return { url: "https://checkout.stripe.test/session" }; } } },
    billingPortal: { sessions: { create: async (params: Record<string, unknown>) => { calls.push(params); return { url: "https://billing.stripe.test/portal" }; } } },
  } as unknown as StripeBillingClient;
  const env = {
    AUTH_URL: "https://expirion.cloud",
    STRIPE_PRICE_PRO_BRL: "price_pro_brl",
  };

  await expect(createCheckoutSession(db, owner, organization.id, "pro", stripe, env))
    .resolves.toEqual({ kind: "checkout", url: "https://checkout.stripe.test/session" });
  const session = calls[1];
  expect(session.mode).toBe("subscription");
  expect(session.customer).toBe("cus_mock");
  expect(session.line_items).toEqual([{ price: "price_pro_brl", quantity: 1 }]);
  expect(session.payment_method_collection).toBe("if_required");
  expect((session.subscription_data as Record<string, unknown>).trial_end).toBeTypeOf("number");
  expect((await readSubscription(db, organization.id))?.providerCustomerId).toBe("cus_mock");

  await expect(createPortalSession(db, owner, organization.id, stripe, env))
    .resolves.toBe("https://billing.stripe.test/portal");
  // Quem não é owner/admin não abre checkout da empresa.
  await expect(createCheckoutSession(db, member, organization.id, "pro", stripe, env)).resolves.toBeNull();
});

it("quem já assina não ganha segundo checkout; cancelada/expirada pode assinar de novo", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Anti-duplicada", plan: "pro" });
  const checkoutCalls: { params: Record<string, unknown>; options?: Record<string, unknown> }[] = [];
  const portalCalls: Record<string, unknown>[] = [];
  const stripe = {
    customers: { create: async () => ({ id: "cus_dup" }) },
    checkout: { sessions: { create: async (params: Record<string, unknown>, options?: Record<string, unknown>) => {
      checkoutCalls.push({ params, options });
      return { url: "https://checkout.stripe.test/session" };
    } } },
    billingPortal: { sessions: { create: async (params: Record<string, unknown>) => {
      portalCalls.push(params);
      return { url: "https://billing.stripe.test/portal" };
    } } },
  } as unknown as StripeBillingClient;
  const env = { AUTH_URL: "https://expirion.cloud", STRIPE_PRICE_PRO_BRL: "price_pro_brl" };
  const now = new Date("2026-12-19T18:00:00Z");
  const future = new Date(now.getTime() + 10 * 86400000);
  const past = new Date(now.getTime() - 86400000);

  // Trial local sem assinatura no provedor: pode assinar, com idempotência.
  await expect(createCheckoutSession(db, owner, organization.id, "pro", stripe, env, now))
    .resolves.toEqual({ kind: "checkout", url: "https://checkout.stripe.test/session" });
  expect(checkoutCalls).toHaveLength(1);
  expect(checkoutCalls[0].options).toEqual({
    idempotencyKey: checkoutIdempotencyKey(organization.id, "pro", "BRL", now),
  });
  // Mesma janela = mesma chave (clique duplo); janela/plano novos = chave nova.
  expect(checkoutIdempotencyKey(organization.id, "pro", "BRL", new Date(now.getTime() + 60000)))
    .toBe(checkoutIdempotencyKey(organization.id, "pro", "BRL", now));
  expect(checkoutIdempotencyKey(organization.id, "pro", "BRL", new Date(now.getTime() + 16 * 60000)))
    .not.toBe(checkoutIdempotencyKey(organization.id, "pro", "BRL", now));
  expect(checkoutIdempotencyKey(organization.id, "starter", "BRL", now))
    .not.toBe(checkoutIdempotencyKey(organization.id, "pro", "BRL", now));

  // Assinatura vigente no provedor (trialing/active/past_due): vai ao portal.
  for (const status of ["trialing", "active", "past_due"] as const) {
    await setSubscription(organization.id, {
      status, providerCustomerId: "cus_dup", providerSubscriptionId: "sub_dup",
      currentPeriodEnd: future, cancelAt: null, trialEndsAt: status === "trialing" ? future : null,
    });
    await expect(createCheckoutSession(db, owner, organization.id, "business", stripe, env, now))
      .resolves.toEqual({ kind: "portal", url: "https://billing.stripe.test/portal" });
  }
  // Cancelamento agendado dentro do período também desvia para o portal.
  await setSubscription(organization.id, { status: "active", cancelAt: future });
  await expect(createCheckoutSession(db, owner, organization.id, "starter", stripe, env, now))
    .resolves.toMatchObject({ kind: "portal" });
  // Cancelada ainda dentro do período pago: sem nova cobrança em duplicidade.
  await setSubscription(organization.id, { status: "canceled", cancelAt: null, currentPeriodEnd: future });
  await expect(createCheckoutSession(db, owner, organization.id, "pro", stripe, env, now))
    .resolves.toMatchObject({ kind: "portal" });
  expect(checkoutCalls).toHaveLength(1);
  expect(portalCalls.length).toBeGreaterThanOrEqual(5);
  expect(portalCalls[0].customer).toBe("cus_dup");

  // Sem cliente no provedor para abrir o portal: volta às configurações.
  await setSubscription(organization.id, { status: "active", providerCustomerId: null });
  await expect(createCheckoutSession(db, owner, organization.id, "pro", stripe, env, now))
    .resolves.toMatchObject({ kind: "already-subscribed" });
  expect(checkoutCalls).toHaveLength(1);

  // Cancelada fora do período e incomplete_expired podem assinar de novo.
  await setSubscription(organization.id, {
    status: "canceled", providerCustomerId: "cus_dup", currentPeriodEnd: past,
  });
  await expect(createCheckoutSession(db, owner, organization.id, "pro", stripe, env, now))
    .resolves.toMatchObject({ kind: "checkout" });
  await setSubscription(organization.id, { status: "incomplete_expired", currentPeriodEnd: null });
  await expect(createCheckoutSession(db, owner, organization.id, "pro", stripe, env, now))
    .resolves.toMatchObject({ kind: "checkout" });
  expect(checkoutCalls).toHaveLength(3);
});

it("empresa legada sem linha de assinatura pode assinar normalmente", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Legado checkout" });
  await db.delete(subscriptions).where(eq(subscriptions.organizationId, organization.id));
  const stripe = {
    customers: { create: async () => ({ id: "cus_legado" }) },
    checkout: { sessions: { create: async () => ({ url: "https://checkout.stripe.test/session" }) } },
    billingPortal: { sessions: { create: async () => ({ url: "https://billing.stripe.test/portal" }) } },
  } as unknown as StripeBillingClient;
  const env = { AUTH_URL: "https://expirion.cloud", STRIPE_PRICE_STARTER_BRL: "price_starter_brl" };
  await expect(createCheckoutSession(db, owner, organization.id, "starter", stripe, env))
    .resolves.toEqual({ kind: "checkout", url: "https://checkout.stripe.test/session" });
});

it("limite de empresas conta entidades Empresa/Filial; outros kinds e edição livres", async () => {
  const organization = await createOrganization(db, owner, { ...input, name: "Limite empresas", plan: "starter" });
  await setSubscription(organization.id, { status: "active", trialEndsAt: null });
  const first = await mutateWorkspace(db, owner, organization.id, {
    action: "entity", name: "Cliente Um", kind: "Empresa",
  });
  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "entity", name: "Cliente Dois", kind: "Filial",
  })).rejects.toMatchObject({ reason: "companies" });
  // Outro kind não conta no limite.
  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "entity", name: "Fornecedor X", kind: "Fornecedor",
  })).resolves.toBeTruthy();
  // Editar a existente não barra.
  await expect(mutateWorkspace(db, owner, organization.id, {
    action: "entity", id: first, name: "Cliente Um Renomeado", kind: "Empresa",
  })).resolves.toBe(first);
  const overview = await readBillingOverview(db, organization.id);
  expect(overview.usage.companies).toBe(1);
  expect(overview.limits).toEqual({ documents: 200, members: 3, companies: 1 });
});
