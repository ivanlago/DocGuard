import { getDatabase } from "../../../../db/client";
import { BillingConfigError, createPortalSession } from "../../../../services/stripe-billing";
import { requireSession } from "../../../workspace/session";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(process.env.AUTH_URL ?? request.url).origin) {
    return new Response(null, { status: 403 });
  }
  const { user } = await requireSession();
  const form = await request.formData();
  const organizationId = String(form.get("organizationId") ?? "");
  if (!organizationId) return new Response(null, { status: 400 });
  try {
    const url = await createPortalSession(getDatabase(), user.id, organizationId);
    if (!url) return new Response(null, { status: 404 });
    return Response.redirect(url, 303);
  } catch (error) {
    if (error instanceof BillingConfigError) {
      return Response.redirect(
        new URL("/workspace/" + organizationId + "/configuracoes?assinatura=indisponivel#assinatura", request.url), 303);
    }
    throw error;
  }
}
