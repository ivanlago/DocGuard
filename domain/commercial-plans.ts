export const commercialPlans = [
  { id: "starter", name: "Starter", price: 7990, members: 3, documents: 100, description: "Para equipes pequenas que estão organizando a gestão de documentos." },
  { id: "pro", name: "Pro", price: 14990, members: 10, documents: 500, description: "Para equipes com mais responsáveis e documentos para acompanhar." },
  { id: "business", name: "Business", price: 39990, members: 30, documents: 2500, description: "Para operações com um inventário maior e várias equipes." },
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
