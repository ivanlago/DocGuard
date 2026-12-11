import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { commercialPlans, monthlyPrice, registrationPath } from "../../domain/commercial-plans";
import { PublicHeader } from "../public/header";

export const metadata = {
  title: "Planos e contratação",
  description: "Compare os planos previstos para o Expirion e comece o cadastro da sua empresa.",
};

export default function Pricing() {
  return <>
    <PublicHeader />
    <main className="wrap section pricing">
      <div className="pricing-heading">
        <h1>Planos do Expirion</h1>
        <p className="muted">Compare as condições previstas. Você pode criar sua conta sem cartão ou cobrança.</p>
      </div>
      <div className="pricing-grid">
        {commercialPlans.map((plan) => <article className="card plan-card" key={plan.id}>
          <h2>{plan.name}</h2>
          <p className="muted">{plan.description}</p>
          <p className="plan-price">{monthlyPrice.format(plan.price / 100)} <span>/ mês</span></p>
          <ul>
            <li><Check size={17} aria-hidden="true" /> Até {plan.members} membros</li>
            <li><Check size={17} aria-hidden="true" /> Até {plan.documents.toLocaleString("pt-BR")} documentos ativos</li>
          </ul>
          <Link className="button" href={registrationPath("/cadastro", plan.id)}>Começar cadastro <ArrowRight size={17} /></Link>
        </article>)}
      </div>
      <p className="muted pricing-note">Os preços e limites são de referência. O pagamento e a ativação de assinaturas ainda não estão disponíveis.</p>
      <section className="card plan-card enterprise-plan">
        <div><h2>Enterprise</h2><p className="muted">Converse com a ISL Digital sobre volume, acesso e condições comerciais.</p></div>
        <a className="quiet-button" href="https://isl.digital/">Falar com a ISL Digital</a>
      </section>
    </main>
    <footer className="wrap footer">Expirion · ISL Digital</footer>
  </>;
}
