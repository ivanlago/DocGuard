import { getDatabase } from "../../../../db/client";
import { findCommercialPlan } from "../../../../domain/commercial-plans";
import { BillingConfigError, createCheckoutSession } from "../../../../services/stripe-billing";
import { requireSession } from "../../../workspace/session";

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
    const result = await createCheckoutSession(getDatabase(), user.id, organizationId, plan.id);
    if (!result) return new Response(null, { status: 404 });
    return Response.redirect(result.url, 303);
  } catch (error) {
    if (error instanceof BillingConfigError) {
      return Response.redirect(
        new URL("/workspace/" + organizationId + "/configuracoes?assinatura=indisponivel#assinatura", request.url), 303);
    }
    throw error;
  }
}
