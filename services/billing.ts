import { and, count, eq, gt, inArray, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { billingEvents, documents, entities, invitations, memberships, organizations, subscriptions } from "../db/schema";
import { billingAccess, planLimits, trialEndFrom, type SubscriptionSnapshot, type SubscriptionStatus } from "../domain/billing";
import { findCommercialPlan, type BillingCurrency, type CommercialPlanId } from "../domain/commercial-plans";

export class BillingLimitError extends Error {
  constructor(public reason: "readonly" | "documents" | "members" | "companies") {
    super(reason);
  }
}

export type SubscriptionRow = typeof subscriptions.$inferSelect;

export function snapshotOf(row: SubscriptionRow | null | undefined): SubscriptionSnapshot | null {
  if (!row) return null;
  return {
    plan: row.plan, status: row.status, currentPeriodEnd: row.currentPeriodEnd,
    trialEndsAt: row.trialEndsAt, pastDueSince: row.pastDueSince, cancelAt: row.cancelAt,
  };
}

export async function readSubscription<T extends PgQueryResultHKT>(db: PgDatabase<T>, organizationId: string) {
  const [row] = await db.select().from(subscriptions)
    .where(eq(subscriptions.organizationId, organizationId)).limit(1);
  return row ?? null;
}

export async function readBillingUsage<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const [docs] = await db.select({ value: count() }).from(documents)
    .where(and(eq(documents.organizationId, organizationId), isNull(documents.archivedAt)));
  const [members] = await db.select({ value: count() }).from(memberships)
    .where(eq(memberships.organizationId, organizationId));
  // Convite pendente (ainda não expirado) ocupa um lugar no limite de
  // membros; ao aceitar, vira membro sem contagem dupla.
  const [pending] = await db.select({ value: count() }).from(invitations)
    .where(and(eq(invitations.organizationId, organizationId),
      eq(invitations.status, "pending"), gt(invitations.expiresAt, now)));
  // "Empresa" para o limite do plano: entidade Empresa/Filial da organização
  // (escritório de contabilidade separa clientes assim). Outros kinds livres.
  const [companies] = await db.select({ value: count() }).from(entities)
    .where(and(eq(entities.organizationId, organizationId), inArray(entities.kind, ["Empresa", "Filial"])));
  return { documents: docs.value, members: members.value, pendingInvitations: pending.value, companies: companies.value };
}

export async function readBillingOverview<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const subscription = await readSubscription(db, organizationId);
  const usage = await readBillingUsage(db, organizationId, now);
  return {
    subscription,
    usage,
    limits: planLimits(snapshotOf(subscription), now),
    access: billingAccess(snapshotOf(subscription), now),
  };
}

// Deve rodar dentro da transação da mutação para o limite valer sob concorrência.
export async function assertBillingWritable<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const subscription = await readSubscription(db, organizationId);
  if (billingAccess(snapshotOf(subscription), now) === "readonly") {
    throw new BillingLimitError("readonly");
  }
  return subscription;
}

export async function assertCanCreateDocument<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const subscription = await assertBillingWritable(db, organizationId, now);
  const limits = planLimits(snapshotOf(subscription), now);
  if (!limits) return;
  const usage = await readBillingUsage(db, organizationId);
  if (usage.documents >= limits.documents) throw new BillingLimitError("documents");
}

// Empresa adicional (R$ 19,90/mês no Pro/Business, extraCompanyPrice) ainda
// não é cobrada na Stripe: nesta etapa o limite do plano barra a criação e o
// upgrade resolve. Cobrança do adicional entra como item/quantidade depois.
export async function assertCanCreateCompany<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const subscription = await assertBillingWritable(db, organizationId, now);
  const limits = planLimits(snapshotOf(subscription), now);
  if (!limits) return;
  const usage = await readBillingUsage(db, organizationId);
  if (usage.companies >= limits.companies) throw new BillingLimitError("companies");
}

// O limite de membros conta membros atuais + convites pendentes não
// expirados, para o convite não estourar o plano no aceite.
export async function assertCanAddMember<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, now = new Date(),
) {
  const subscription = await assertBillingWritable(db, organizationId, now);
  const limits = planLimits(snapshotOf(subscription), now);
  if (!limits) return;
  const usage = await readBillingUsage(db, organizationId, now);
  if (usage.members + usage.pendingInvitations >= limits.members) {
    throw new BillingLimitError("members");
  }
}

// Porta única de entrada direta de membro com limite. A trava na linha da
// organização serializa entradas e convites concorrentes na mesma empresa.
export async function addOrganizationMember<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, userId: string,
  role: typeof memberships.$inferInsert.role, now = new Date(),
) {
  return db.transaction(async (tx) => {
    await tx.select({ id: organizations.id }).from(organizations)
      .where(eq(organizations.id, organizationId)).for("update");
    await assertCanAddMember(tx, organizationId, now);
    const [row] = await tx.insert(memberships).values({ organizationId, userId, role })
      .onConflictDoNothing().returning();
    return row ?? null;
  });
}

// Trial local de 14 dias sem cartão, criado junto com a empresa. O plano
// escolhido fica persistido; durante o trial valem os limites do Pro.
export async function startTrial<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, planId: CommercialPlanId, currency: BillingCurrency, now = new Date(),
) {
  const trialEndsAt = trialEndFrom(now);
  const [row] = await db.insert(subscriptions).values({
    organizationId, provider: "stripe", plan: planId, status: "trialing",
    currency, trialEndsAt, currentPeriodEnd: trialEndsAt,
  }).onConflictDoNothing().returning();
  return row ?? null;
}

export function stripePriceId(planId: CommercialPlanId, currency: BillingCurrency, env: Record<string, string | undefined> = process.env) {
  return env[`STRIPE_PRICE_${planId.toUpperCase()}_${currency}`]?.trim() || null;
}

export function planFromPriceId(priceId: string | null | undefined, env: Record<string, string | undefined> = process.env) {
  if (!priceId) return null;
  for (const plan of ["starter", "pro", "business"] as const) {
    for (const currency of ["BRL", "USD", "EUR"] as const) {
      if (stripePriceId(plan, currency, env) === priceId) return { plan, currency };
    }
  }
  return null;
}

type StripeEventLike = {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
};

function text(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}
function epochDate(value: unknown): Date | null {
  return typeof value === "number" && value > 0 ? new Date(value * 1000) : null;
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

const stripeStatuses: SubscriptionStatus[] = [
  "trialing", "active", "past_due", "canceled", "incomplete", "incomplete_expired", "unpaid", "paused",
];

async function organizationByProviderIds<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, metadata: Record<string, unknown>, customerId: string | null, subscriptionId: string | null,
) {
  const fromMetadata = text(metadata.organizationId);
  if (fromMetadata) {
    const [org] = await db.select({ id: organizations.id }).from(organizations)
      .where(eq(organizations.id, fromMetadata)).limit(1);
    if (org) return org.id;
  }
  if (subscriptionId) {
    const [row] = await db.select({ organizationId: subscriptions.organizationId }).from(subscriptions)
      .where(and(eq(subscriptions.provider, "stripe"), eq(subscriptions.providerSubscriptionId, subscriptionId))).limit(1);
    if (row) return row.organizationId;
  }
  if (customerId) {
    const [row] = await db.select({ organizationId: subscriptions.organizationId }).from(subscriptions)
      .where(and(eq(subscriptions.provider, "stripe"), eq(subscriptions.providerCustomerId, customerId))).limit(1);
    if (row) return row.organizationId;
  }
  return null;
}

async function upsertSubscription<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, organizationId: string, values: Partial<typeof subscriptions.$inferInsert>,
) {
  const now = new Date();
  await db.insert(subscriptions).values({
    organizationId, provider: "stripe",
    plan: values.plan ?? "pro", status: values.status ?? "incomplete",
    currency: values.currency ?? "BRL",
    providerCustomerId: values.providerCustomerId ?? null,
    providerSubscriptionId: values.providerSubscriptionId ?? null,
    currentPeriodEnd: values.currentPeriodEnd ?? null,
    trialEndsAt: values.trialEndsAt ?? null,
    pastDueSince: values.pastDueSince ?? null,
    cancelAt: values.cancelAt ?? null,
  }).onConflictDoUpdate({
    target: subscriptions.organizationId,
    set: { ...values, updatedAt: now },
  });
  if (values.plan) {
    await db.update(organizations).set({ selectedPlan: values.plan, updatedAt: now })
      .where(eq(organizations.id, organizationId));
  }
}

// Processa um evento já verificado. Idempotente: o mesmo event_id nunca é
// aplicado duas vezes (billing_events guarda provider + event_id único).
export async function processStripeEvent<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, event: StripeEventLike, now = new Date(),
): Promise<"processed" | "duplicate" | "ignored"> {
  return db.transaction(async (tx) => {
    const [recorded] = await tx.insert(billingEvents).values({
      provider: "stripe", eventId: event.id, type: event.type,
    }).onConflictDoNothing().returning({ id: billingEvents.id });
    if (!recorded) return "duplicate" as const;

    const object = event.data.object;
    const metadata = record(object.metadata);
    let organizationId: string | null = null;

    switch (event.type) {
      case "checkout.session.completed": {
        const customerId = text(object.customer);
        const subscriptionId = text(object.subscription);
        organizationId = await organizationByProviderIds(tx, metadata, customerId, subscriptionId);
        if (!organizationId) break;
        const plan = findCommercialPlan(metadata.plan)?.id;
        await upsertSubscription(tx, organizationId, {
          ...(plan ? { plan } : {}),
          providerCustomerId: customerId,
          providerSubscriptionId: subscriptionId,
        });
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const customerId = text(object.customer);
        const subscriptionId = text(object.id);
        organizationId = await organizationByProviderIds(tx, metadata, customerId, subscriptionId);
        if (!organizationId) break;
        const status = stripeStatuses.includes(object.status as SubscriptionStatus)
          ? object.status as SubscriptionStatus
          : event.type.endsWith("deleted") ? "canceled" : "incomplete";
        const items = record(record(object.items).data && Array.isArray(record(object.items).data)
          ? (record(object.items).data as unknown[])[0] : null);
        const price = record(items.price);
        const fromPrice = planFromPriceId(text(price.id));
        const plan = findCommercialPlan(metadata.plan)?.id ?? fromPrice?.plan;
        const currentPeriodEnd = epochDate(object.current_period_end) ?? epochDate(items.current_period_end);
        await upsertSubscription(tx, organizationId, {
          ...(plan ? { plan } : {}),
          ...(fromPrice ? { currency: fromPrice.currency } : {}),
          status: event.type.endsWith("deleted") ? "canceled" : status,
          providerCustomerId: customerId,
          providerSubscriptionId: subscriptionId,
          currentPeriodEnd,
          trialEndsAt: epochDate(object.trial_end),
          cancelAt: epochDate(object.cancel_at),
          pastDueSince: status === "past_due" ? (currentPeriodEnd ?? now) : null,
        });
        break;
      }
      case "invoice.paid":
      case "invoice.payment_failed": {
        const customerId = text(object.customer);
        const subscriptionId = text(object.subscription)
          ?? text(record(record(object.parent).subscription_details).subscription);
        organizationId = await organizationByProviderIds(tx, metadata, customerId, subscriptionId);
        if (!organizationId) break;
        if (event.type === "invoice.paid") {
          await upsertSubscription(tx, organizationId, {
            status: "active", providerCustomerId: customerId,
            ...(subscriptionId ? { providerSubscriptionId: subscriptionId } : {}),
            pastDueSince: null,
          });
        } else {
          const existing = await readSubscription(tx, organizationId);
          await upsertSubscription(tx, organizationId, {
            status: "past_due", providerCustomerId: customerId,
            ...(subscriptionId ? { providerSubscriptionId: subscriptionId } : {}),
            // Carência conta do primeiro vencimento não pago, não de cada retentativa.
            pastDueSince: existing?.pastDueSince ?? existing?.currentPeriodEnd ?? now,
          });
        }
        break;
      }
      default:
        break;
    }

    await tx.update(billingEvents).set({ organizationId, processedAt: now })
      .where(eq(billingEvents.id, recorded.id));
    return organizationId ? "processed" as const : "ignored" as const;
  });
}
