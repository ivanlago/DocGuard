import { getDatabase } from "../../../../db/client";
import { processStripeEvent } from "../../../../services/billing";
import { logger } from "../../../../services/logger";
import { BillingConfigError, getStripe } from "../../../../services/stripe-billing";

// Webhook da Stripe: assinatura verificada sobre o corpo bruto e
// idempotência por event_id em billing_events (ver services/billing.ts).
// Logs: stripe.webhook_received / _processed / _duplicate / _ignored /
// _rejected / _failed, sempre com eventId e tipo — nunca o payload.
export async function POST(request: Request) {
  const startedAt = Date.now();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) {
    logger.warn("stripe.webhook_rejected", {
      route: "/api/webhooks/stripe",
      reason: !secret ? "webhook_secret_missing" : "signature_missing",
    });
    return new Response(null, { status: 400 });
  }
  const payload = await request.text();
  let event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    if (error instanceof BillingConfigError) {
      await logger.error("stripe.webhook_failed", {
        route: "/api/webhooks/stripe", reason: "stripe_not_configured", error,
      });
      return new Response(null, { status: 503 });
    }
    logger.warn("stripe.webhook_rejected", {
      route: "/api/webhooks/stripe", reason: "invalid_signature",
    });
    return new Response(null, { status: 400 });
  }
  logger.info("stripe.webhook_received", {
    route: "/api/webhooks/stripe", eventId: event.id, eventType: event.type,
    livemode: event.livemode,
  });
  try {
    const outcome = await processStripeEvent(getDatabase(), event as never);
    const context = {
      route: "/api/webhooks/stripe", eventId: event.id, eventType: event.type,
      durationMs: Date.now() - startedAt,
    };
    if (outcome === "duplicate") logger.info("stripe.webhook_duplicate", context);
    else if (outcome === "ignored") logger.warn("stripe.webhook_ignored", context);
    else logger.info("stripe.webhook_processed", context);
    return Response.json({ received: true });
  } catch (error) {
    // 500 faz a Stripe reenviar o evento; a idempotência por event_id torna
    // o reenvio seguro. Detalhe só no log, nunca na resposta.
    await logger.error("stripe.webhook_failed", {
      route: "/api/webhooks/stripe", eventId: event.id, eventType: event.type,
      durationMs: Date.now() - startedAt, error,
    });
    return new Response(null, { status: 500 });
  }
}
