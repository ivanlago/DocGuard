import { getDatabase } from "../../../../db/client";
import { processStripeEvent } from "../../../../services/billing";
import { BillingConfigError, getStripe } from "../../../../services/stripe-billing";

// Webhook da Stripe: assinatura verificada sobre o corpo bruto e
// idempotência por event_id em billing_events (ver services/billing.ts).
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response(null, { status: 400 });
  const payload = await request.text();
  let event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    if (error instanceof BillingConfigError) return new Response(null, { status: 503 });
    return new Response(null, { status: 400 });
  }
  await processStripeEvent(getDatabase(), event as never);
  return Response.json({ received: true });
}
