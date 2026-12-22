import Stripe from "stripe";
import { and, eq, inArray } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { memberships, organizations, subscriptions, users } from "../db/schema";
import type { BillingCurrency, CommercialPlanId } from "../domain/commercial-plans";
import { hasProviderSubscription } from "../domain/billing";
import { rolesWith } from "../domain/permissions";
import { readSubscription, snapshotOf, stripePriceId } from "./billing";
import { resolveEmailLocale } from "../i18n/email";
import type { Locale } from "../i18n/locales";
import { logger } from "./logger";

export class BillingConfigError extends Error {}

let client: Stripe | undefined;

export function stripeConfigured(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.STRIPE_SECRET_KEY?.trim());
}

export function getStripe(env: Record<string, string | undefined> = process.env): Stripe {
  const key = env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new BillingConfigError("STRIPE_SECRET_KEY não configurada.");
  client ??= new Stripe(key);
  return client;
}

/** Locale da Stripe por idioma do Expirion (Checkout e Billing Portal). */
export const stripeLocales: Record<Locale, "pt-BR" | "en" | "es"> = {
  "pt-BR": "pt-BR",
  en: "en",
  es: "es",
};

export function stripeLocale(locale: Locale | string | null | undefined, fallback?: string | null) {
  return stripeLocales[resolveEmailLocale(locale, fallback)];
}

export type StripeBillingClient = Pick<Stripe, "customers" | "checkout" | "billingPortal">;

// Cobrança é só do owner (Fase 3): admin gerencia a empresa, mas não abre
// Checkout nem Billing Portal.
async function billingOrganization<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string,
) {
  const [row] = await db.select({ organization: organizations, email: users.email, name: users.name })
    .from(memberships)
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(memberships.organizationId, organizationId), eq(memberships.userId, actorId),
      inArray(memberships.role, rolesWith("billing"))))
    .limit(1);
  return row ?? null;
}

function appOrigin(env: Record<string, string | undefined>) {
  const url = env.AUTH_URL?.trim() || env.APP_URL?.trim();
  if (!url) throw new BillingConfigError("AUTH_URL não configurada.");
  return new URL(url).origin;
}

export type CheckoutResult =
  | { kind: "checkout"; url: string }
  | { kind: "portal"; url: string }
  | { kind: "already-subscribed"; url: string };

// Janela da chave de idempotência do Checkout: clique duplo ou retry dentro
// dela devolve a mesma sessão na Stripe, sem criar outra assinatura.
export const checkoutIdempotencyWindowMs = 15 * 60 * 1000;

export function checkoutIdempotencyKey(
  organizationId: string, planId: CommercialPlanId, currency: BillingCurrency, now: Date,
) {
  const window = Math.floor(now.getTime() / checkoutIdempotencyWindowMs);
  return `checkout:${organizationId}:${planId}:${currency}:${window}`;
}

// Checkout hospedado da Stripe: nenhum dado de cartão passa pelo Expirion.
// Upgrade/downgrade de assinatura existente é feito no Billing Portal, com
// efeito no próximo ciclo (configuração do portal na Stripe, sem pró-rata).
// Quem já tem assinatura no provedor nunca ganha um segundo Checkout: é
// desviado para o portal (ou de volta às configurações, se o portal não
// puder ser aberto), evitando assinatura/cobrança duplicada quando o
// webhook atrasa ou o usuário clica de novo.
export async function createCheckoutSession<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string, planId: CommercialPlanId,
  stripe: StripeBillingClient = getStripe(), env: Record<string, string | undefined> = process.env, now = new Date(),
  locale?: Locale | string | null,
): Promise<CheckoutResult | null> {
  const scope = await billingOrganization(db, actorId, organizationId);
  if (!scope) return null;
  const existing = await readSubscription(db, organizationId);
  const origin = appOrigin(env);
  const settings = origin + "/workspace/" + organizationId + "/configuracoes";
  if (hasProviderSubscription(
    existing ? { ...snapshotOf(existing)!, providerSubscriptionId: existing.providerSubscriptionId } : null, now,
  )) {
    logger.info("billing.checkout_diverted", { organizationId, planId, reason: "already_subscribed" });
    if (existing?.providerCustomerId) {
      const portal = await stripe.billingPortal.sessions.create({
        customer: existing.providerCustomerId,
        return_url: settings + "#assinatura",
        locale: stripeLocale(locale, scope.organization.locale),
      });
      if (portal.url) return { kind: "portal", url: portal.url };
    }
    return { kind: "already-subscribed", url: settings + "?assinatura=ja-assinante#assinatura" };
  }
  const currency = (["BRL", "USD", "EUR"].includes(scope.organization.currency)
    ? scope.organization.currency : "BRL") as BillingCurrency;
  const priceId = stripePriceId(planId, currency, env);
  if (!priceId) throw new BillingConfigError(`Preço Stripe não configurado para ${planId}/${currency}.`);

  let customerId = existing?.providerCustomerId ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: scope.email, name: scope.organization.name,
      metadata: { organizationId },
    }, { idempotencyKey: `customer:${organizationId}` });
    customerId = customer.id;
    if (existing) {
      await db.update(subscriptions).set({ providerCustomerId: customerId, updatedAt: now })
        .where(eq(subscriptions.organizationId, organizationId));
    }
  }

  // Trial local ainda vigente vira trial na Stripe, sem pedir cartão antes.
  const trialEnd = existing?.status === "trialing" && existing.trialEndsAt && existing.trialEndsAt > now
    && !existing.providerSubscriptionId
    ? Math.floor(existing.trialEndsAt.getTime() / 1000)
    : undefined;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    locale: stripeLocale(locale, scope.organization.locale),
    customer: customerId,
    client_reference_id: organizationId,
    line_items: [{ price: priceId, quantity: 1 }],
    // Métodos vêm da configuração da conta na Stripe (cartão + boleto);
    // boleto só existe em BRL e Pix recorrente não está disponível para
    // conta brasileira no lançamento.
    ...(currency === "BRL" ? {} : { excluded_payment_method_types: ["boleto"] }),
    payment_method_collection: trialEnd ? "if_required" : "always",
    subscription_data: {
      metadata: { organizationId, plan: planId },
      ...(trialEnd ? { trial_end: trialEnd } : {}),
    },
    metadata: { organizationId, plan: planId },
    success_url: settings + "?assinatura=sucesso#assinatura",
    cancel_url: settings + "?assinatura=cancelado#assinatura",
  }, { idempotencyKey: checkoutIdempotencyKey(organizationId, planId, currency, now) });
  if (!session.url) {
    await logger.error("billing.checkout_failed", { organizationId, planId, currency, reason: "session_without_url" });
    return null;
  }
  // Nunca logar a URL da sessão: ela é um link de acesso à cobrança.
  logger.info("billing.checkout_created", { organizationId, planId, currency });
  return { kind: "checkout", url: session.url };
}

export async function createPortalSession<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, actorId: string, organizationId: string,
  stripe: StripeBillingClient = getStripe(), env: Record<string, string | undefined> = process.env,
  locale?: Locale | string | null,
) {
  const scope = await billingOrganization(db, actorId, organizationId);
  if (!scope) return null;
  const existing = await readSubscription(db, organizationId);
  if (!existing?.providerCustomerId) return null;
  const session = await stripe.billingPortal.sessions.create({
    customer: existing.providerCustomerId,
    return_url: appOrigin(env) + "/workspace/" + organizationId + "/configuracoes#assinatura",
    locale: stripeLocale(locale, scope.organization.locale),
  });
  logger.info("billing.portal_created", { organizationId });
  return session.url;
}
