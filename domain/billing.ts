import { findCommercialPlan, type CommercialPlanId } from "./commercial-plans";

export const trialDays = 14;
export const graceDays = 7;
// Durante o trial valem os limites do Pro, qualquer que seja o plano escolhido.
export const trialPlanId: CommercialPlanId = "pro";

export type SubscriptionStatus =
  | "trialing" | "active" | "past_due" | "canceled"
  | "incomplete" | "incomplete_expired" | "unpaid" | "paused";

export type SubscriptionSnapshot = {
  plan: CommercialPlanId;
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
  trialEndsAt: Date | null;
  pastDueSince: Date | null;
  cancelAt: Date | null;
};

// full: uso normal. grace: fatura vencida dentro da carência (uso normal, com aviso).
// readonly: sem criar/editar; nada é apagado e arquivar continua permitido.
export type BillingAccess = "full" | "grace" | "readonly";

const dayMs = 24 * 60 * 60 * 1000;

export function trialEndFrom(start: Date) {
  return new Date(start.getTime() + trialDays * dayMs);
}

// Sem linha de assinatura = empresa anterior à cobrança (legado): acesso total
// até assinar, para a Fase 2 não bloquear quem já usava o produto.
export function billingAccess(subscription: SubscriptionSnapshot | null | undefined, now = new Date()): BillingAccess {
  if (!subscription) return "full";
  switch (subscription.status) {
    case "active":
      return "full";
    case "trialing":
      return subscription.trialEndsAt && subscription.trialEndsAt > now ? "full" : "readonly";
    case "past_due": {
      const since = subscription.pastDueSince ?? subscription.currentPeriodEnd;
      if (!since) return "grace";
      return now.getTime() <= since.getTime() + graceDays * dayMs ? "grace" : "readonly";
    }
    default:
      // canceled, incomplete, incomplete_expired, unpaid, paused
      // Cancelamento agendado ainda dentro do período pago mantém acesso.
      if (subscription.status === "canceled" && subscription.currentPeriodEnd && subscription.currentPeriodEnd > now) {
        return "full";
      }
      return "readonly";
  }
}

// Assinatura já existente no provedor: novo Checkout criaria uma segunda
// assinatura/cobrança, então troca de plano e regularização são no Billing
// Portal. Trial local (sem providerSubscriptionId) ainda pode assinar, assim
// como canceled/incomplete_expired fora do período pago.
export function hasProviderSubscription(
  subscription: (SubscriptionSnapshot & { providerSubscriptionId?: string | null }) | null | undefined,
  now = new Date(),
) {
  if (!subscription?.providerSubscriptionId) return false;
  if (subscription.cancelAt && subscription.cancelAt > now) return true;
  switch (subscription.status) {
    case "trialing":
    case "active":
    case "past_due":
    // Pagamento em andamento/pendente ou coleta pausada também já têm uma
    // assinatura no provedor; o caminho é o portal, não outro Checkout.
    case "incomplete":
    case "unpaid":
    case "paused":
      return true;
    case "canceled":
      // Cancelada mas ainda dentro do período pago: assinar de novo agora
      // cobraria em duplicidade pelo período já pago.
      return Boolean(subscription.currentPeriodEnd && subscription.currentPeriodEnd > now);
    case "incomplete_expired":
      return false;
  }
}

export function effectivePlan(subscription: SubscriptionSnapshot | null | undefined, now = new Date()) {
  if (!subscription) return null; // legado: sem limite
  if (subscription.status === "trialing" && billingAccess(subscription, now) === "full") {
    return findCommercialPlan(trialPlanId)!;
  }
  return findCommercialPlan(subscription.plan)!;
}

export function planLimits(subscription: SubscriptionSnapshot | null | undefined, now = new Date()) {
  const plan = effectivePlan(subscription, now);
  return plan ? { documents: plan.documents, members: plan.members, companies: plan.companies } : null;
}

export const subscriptionStatusLabels: Record<SubscriptionStatus, string> = {
  trialing: "Período de teste",
  active: "Ativa",
  past_due: "Pagamento pendente",
  canceled: "Cancelada",
  incomplete: "Pagamento incompleto",
  incomplete_expired: "Pagamento expirado",
  unpaid: "Não paga",
  paused: "Pausada",
};
