import { getDatabase } from "../../../../db/client";
import { BillingConfigError, createPortalSession, getStripe } from "../../../../services/stripe-billing";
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
  if (!organizationId) return new Response(null, { status: 400 });
  try {
    const url = await createPortalSession(getDatabase(), user.id, organizationId, getStripe(), process.env, await preferredLocale());
    if (!url) return new Response(null, { status: 404 });
    return Response.redirect(url, 303);
  } catch (error) {
    if (error instanceof BillingConfigError) {
      logger.warn("billing.portal_unavailable", { route: "/api/billing/portal", organizationId, error });
      return Response.redirect(
        new URL("/workspace/" + organizationId + "/configuracoes?assinatura=indisponivel#assinatura", request.url), 303);
    }
    // Contexto aqui; o erro em si é registrado pelo onRequestError.
      logger.warn("billing.portal_failed", { route: "/api/billing/portal", organizationId });
    throw error;
  }
}
