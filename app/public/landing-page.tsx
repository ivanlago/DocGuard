import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarCheck,
  Check,
  CirclePlay,
  Files,
  HardHat,
  HeartPulse,
  Landmark,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { commercialPlans, formatPlanPrice, registrationPath } from "../../domain/commercial-plans";
import { PublicHeader } from "./header";
import { PublicFooter } from "./footer";
import { HeroPanel } from "./hero-panel";
import { getLandingCopy } from "../../i18n/landing";
import { localeCurrency, localizedPath, type Locale } from "../../i18n/locales";
import { alertTimelineDays, formatCopy, formatLandingNumber, formatPluralDays } from "./landing-copy";

const featureIcons = { centralized: Files, visible: CalendarCheck, alerts: Bell, team: Users } as const;
const segmentIcons = {
  health: HeartPulse,
  accounting: Landmark,
  construction: HardHat,
  security: ShieldCheck,
  logistics: Truck,
  condos: Building2,
} as const;

export function LandingPage({ locale = "pt-BR" }: { locale?: Locale }) {
  const copy = getLandingCopy(locale);
  return <>
    <PublicHeader locale={locale} path="/" />
    <main>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{copy.hero.badge}</p>
            <h1>{copy.hero.title}</h1>
            <p className="lead">{copy.hero.subtitle}</p>
            <div className="hero-actions">
              <Link className="button" href={localizedPath(locale, "/cadastro")}>{copy.hero.primaryCta} <ArrowRight size={20} aria-hidden="true" /></Link>
              <Link className="hero-demo" href={localizedPath(locale, "/demo")}><CirclePlay size={26} aria-hidden="true" /> {copy.hero.secondaryCta}</Link>
            </div>
            <ul className="hero-proof">
              {copy.hero.proof.map((item) => <li key={item}><Check size={18} aria-hidden="true" /> {item}</li>)}
            </ul>
          </div>
          <HeroPanel locale={locale} dictionary={copy} />
        </div>
      </section>

      <section className="wrap section" id="recursos">
        <h2>{copy.features.heading}</h2>
        <p className="muted">{copy.features.intro}</p>
        <div className="cards feature-cards">
          {copy.features.items.map((feature) => {
            const Icon = featureIcons[feature.id];
            return <article className="card feature" key={feature.id}>
              <Icon size={24} aria-hidden="true" />
              <h3>{feature.title}</h3>
              <p className="muted">{feature.text}</p>
            </article>;
          })}
        </div>
      </section>

      <section className="section strip" id="como-funciona">
        <div className="wrap">
          <h2>{copy.howItWorks.heading}</h2>
          <ol className="steps">
            {copy.howItWorks.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <ol className="alert-timeline" aria-label={copy.howItWorks.timelineLabel}>
            {alertTimelineDays.map((days) => <li key={days}>
              {formatPluralDays(days, locale, copy.howItWorks.timelineUnit)}
            </li>)}
            <li className="alert-timeline-due">{copy.howItWorks.timelineDue}</li>
          </ol>
          <p className="muted">{copy.howItWorks.timelineNote}</p>
        </div>
      </section>

      <section className="wrap section" id="segmentos">
        <h2>{copy.segments.heading}</h2>
        <p className="muted">{copy.segments.intro}</p>
        <div className="cards segment-cards">
          {copy.segments.items.map((segment) => {
            const Icon = segmentIcons[segment.id];
            return <article className="card feature" key={segment.id}>
              <Icon size={24} aria-hidden="true" />
              <h3>{segment.title}</h3>
              <p className="muted">{segment.examples}</p>
            </article>;
          })}
        </div>
      </section>

      <section className="section strip" id="precos">
        <div className="wrap">
          <h2>{copy.pricing.heading}</h2>
          <p className="muted">{copy.pricing.intro}</p>
          <div className="pricing-grid landing-pricing">
            {commercialPlans.map((plan) => <article className="card plan-card" key={plan.id}>
              <h3>{plan.name}</h3>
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
          <p className="landing-pricing-more"><Link href={localizedPath(locale, "/precos")}>{copy.pricing.allPlans}</Link></p>
        </div>
      </section>

      <section className="wrap section faq" id="faq">
        <h2>{copy.faq.heading}</h2>
        {copy.faq.items.map((item) => <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>)}
      </section>

      <section className="strip section">
        <div className="wrap final-cta">
          <h2>{copy.finalCta.heading}</h2>
          <p className="muted">{copy.finalCta.text}</p>
          <Link className="button" href={localizedPath(locale, "/cadastro")}>{copy.finalCta.cta} <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
    <PublicFooter locale={locale} copy={copy} path="/" />
  </>;
}
