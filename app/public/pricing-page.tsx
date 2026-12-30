import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { commercialPlans, formatPlanPrice, registrationPath } from "../../domain/commercial-plans";
import { getLandingCopy } from "../../i18n/landing";
import { localeCurrency, localizedPath, type Locale } from "../../i18n/locales";
import { PublicFooter } from "./footer";
import { PublicHeader } from "./header";
import { formatCopy, formatLandingNumber } from "./landing-copy";

export function PricingPage({ locale = "pt-BR" }: { locale?: Locale }) {
  const copy = getLandingCopy(locale);
  return <>
    <PublicHeader locale={locale} path="/precos" />
    <main className="wrap section pricing">
      <div className="pricing-heading">
        <h1>{copy.pricingPage.heading}</h1>
        <p className="muted">{copy.pricingPage.intro}</p>
      </div>
      <div className="pricing-grid">
        {commercialPlans.map((plan) => <article className="card plan-card" key={plan.id}>
          <h2>{plan.name}</h2>
          <p className="muted">{copy.planDescriptions[plan.id]}</p>
          <p className="plan-price">{formatPlanPrice(plan.id, localeCurrency[locale], locale)} <span>{copy.pricing.perMonth}</span></p>
          <ul>
            <li><Check size={17} aria-hidden="true" /> {formatCopy(copy.pricing.members, { count: formatLandingNumber(plan.members, locale) })}</li>
            <li><Check size={17} aria-hidden="true" /> {formatCopy(copy.pricing.documents, { count: formatLandingNumber(plan.documents, locale) })}</li>
                <li><Check size={17} aria-hidden="true" /> {plan.companies === 1 ? copy.pricing.companiesOne : formatCopy(copy.pricing.companies, { count: formatLandingNumber(plan.companies, locale) })}</li>{plan.extraCompanyPrice && <li><Check size={17} aria-hidden="true" /> {copy.pricing.extraCompany}</li>}
          </ul>
          <Link className="button" href={localizedPath(locale, registrationPath("/cadastro", plan.id))}>{copy.pricing.cta} <ArrowRight size={17} aria-hidden="true" /></Link>
        </article>)}
      </div>
      <p className="muted pricing-note">{copy.pricingPage.note}</p>
      <section className="card plan-card enterprise-plan">
        <div><h2>Enterprise</h2><p className="muted">{copy.pricingPage.enterpriseText}</p></div>
        <a className="quiet-button" href="https://isl.digital/">{copy.pricingPage.enterpriseCta}</a>
      </section>
    </main>
    <PublicFooter locale={locale} copy={copy} path="/precos" />
  </>;
}
