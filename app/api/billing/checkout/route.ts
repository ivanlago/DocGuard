import { getDatabase } from "../../../../db/client";
import { findCommercialPlan } from "../../../../domain/commercial-plans";
import { BillingConfigError, createCheckoutSession, getStripe } from "../../../../services/stripe-billing";
import { logger } from "../../../../services/logger";
import { requireSession } from "../../../workspace/session";
import { preferredLocale } from "../../../../i18n/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(process.env.AUTH_URL ?? request.url).origin) {
    return new Response(null, { status: 403 });
  }
  const { user } = await requireSession();
  const form = await request.formData();
  const organizationId = String(form.get("organizationId") ?? "");
  const plan = findCommercialPlan(form.get("plan"));
  if (!plan || !organizationId) return new Response(null, { status: 400 });
  try {
    // Quem já tem assinatura no provedor é desviado para o Billing Portal
    // (ou de volta às configurações), nunca para um segundo Checkout.
    const result = await createCheckoutSession(getDatabase(), user.id, organizationId, plan.id, getStripe(), process.env, new Date(), await preferredLocale());
    if (!result) return new Response(null, { status: 404 });
    return Response.redirect(result.url, 303);
  } catch (error) {
    if (error instanceof BillingConfigError) {
      logger.warn("billing.checkout_unavailable", { route: "/api/billing/checkout", organizationId, error });
      return Response.redirect(
        new URL("/workspace/" + organizationId + "/configuracoes?assinatura=indisponivel#assinatura", request.url), 303);
    }
    // Contexto aqui; o erro em si é registrado pelo onRequestError.
      logger.warn("billing.checkout_failed", { route: "/api/billing/checkout", organizationId });
    throw error;
  }
}
