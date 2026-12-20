import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { commercialPlans, formatPlanPrice, registrationPath } from "../../domain/commercial-plans";
import { PublicHeader } from "../public/header";
import { formatCopy, formatLandingNumber, landingCopy, landingLocale } from "../public/landing-copy";

export const metadata = {
  title: "Planos e contratação",
  description: "Compare os planos do Expirion e comece com 14 dias de teste grátis, sem cartão de crédito.",
};

export default function Pricing() {
  return <>
    <PublicHeader />
    <main className="wrap section pricing">
      <div className="pricing-heading">
        <h1>Planos do Expirion</h1>
        <p className="muted">Todos os planos começam com 14 dias de teste grátis, sem cartão de crédito. Você só assina se fizer sentido.</p>
      </div>
      <div className="pricing-grid">
        {commercialPlans.map((plan) => <article className="card plan-card" key={plan.id}>
          <h2>{plan.name}</h2>
          <p className="muted">{plan.description}</p>
          <p className="plan-price">{formatPlanPrice(plan.id, "BRL", landingLocale)} <span>{landingCopy.pricing.perMonth}</span></p>
          <ul>
            <li><Check size={17} aria-hidden="true" /> {formatCopy(landingCopy.pricing.members, { count: formatLandingNumber(plan.members) })}</li>
            <li><Check size={17} aria-hidden="true" /> {formatCopy(landingCopy.pricing.documents, { count: formatLandingNumber(plan.documents) })}</li>
          </ul>
          <Link className="button" href={registrationPath("/cadastro", plan.id)}>Começar grátis <ArrowRight size={17} aria-hidden="true" /></Link>
        </article>)}
      </div>
      <p className="muted pricing-note">Durante o teste valem os limites do plano Pro. Depois, a assinatura é mensal e o cancelamento, feito no próprio painel, vale a partir do próximo ciclo.</p>
      <section className="card plan-card enterprise-plan">
        <div><h2>Enterprise</h2><p className="muted">Converse com a ISL Digital sobre volume, acesso e condições comerciais.</p></div>
        <a className="quiet-button" href="https://isl.digital/">Falar com a ISL Digital</a>
      </section>
    </main>
    <footer className="wrap footer">
      <span>Expirion · ISL Digital</span>
      <nav aria-label="Termos, privacidade e dados">
        <Link href="/termos">Termos de Uso</Link>
        <Link href="/privacidade">Política de Privacidade</Link>
        <Link href="/exclusao-de-dados">Exclusão de dados</Link>
      </nav>
    </footer>
  </>;
}
