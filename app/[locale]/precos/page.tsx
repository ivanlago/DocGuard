import { notFound } from "next/navigation";
import { pricingMetadata } from "../../../i18n/metadata";
import { isPrefixedLocale } from "../../../i18n/locales";
import { PricingPage } from "../../public/pricing-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) return {};
  return pricingMetadata(locale);
}

export default async function LocalizedPricing({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) notFound();
  return <PricingPage locale={locale} />;
}
