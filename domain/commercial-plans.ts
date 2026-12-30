export const commercialPlans = [
  { id: "starter", name: "Starter", price: 4990, prices: { BRL: 4990, USD: 1200, EUR: 1200 }, members: 3, documents: 200, companies: 1, extraCompanyPrice: null, description: "Para equipes pequenas que estão organizando a gestão de documentos." },
  { id: "pro", name: "Pro", price: 14990, prices: { BRL: 14990, USD: 3900, EUR: 3900 }, members: 10, documents: 1000, companies: 5, extraCompanyPrice: { BRL: 1990, USD: 500, EUR: 500 }, description: "Para equipes com mais responsáveis e documentos para acompanhar." },
  { id: "business", name: "Business", price: 39990, prices: { BRL: 39990, USD: 9900, EUR: 9900 }, members: 30, documents: 5000, companies: 20, extraCompanyPrice: { BRL: 1990, USD: 500, EUR: 500 }, description: "Para operações com um inventário maior e várias equipes." },
] as const;

export function findCommercialPlan(id: unknown) {
  return commercialPlans.find((plan) => plan.id === id);
}

export function registrationPath(route: "/cadastro" | "/workspace" | "/mfa", input: unknown, extra?: Record<string, string>) {
  const query = new URLSearchParams(extra);
  const plan = findCommercialPlan(input);
  if (plan) query.set("plano", plan.id);
  const suffix = query.toString();
  return suffix ? route + "?" + suffix : route;
}

export const monthlyPrice = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export type CommercialPlanId = (typeof commercialPlans)[number]["id"];
export type BillingCurrency = "BRL" | "USD" | "EUR";

export function formatPlanPrice(planId: CommercialPlanId, currency: BillingCurrency, locale = "pt-BR") {
  const plan = findCommercialPlan(planId)!;
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(plan.prices[currency] / 100);
}
