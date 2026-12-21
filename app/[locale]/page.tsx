import { notFound } from "next/navigation";
import { landingMetadata } from "../../i18n/metadata";
import { isPrefixedLocale } from "../../i18n/locales";
import { LandingPage } from "../public/landing-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) return {};
  return landingMetadata(locale);
}

export default async function LocalizedHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) notFound();
  return <LandingPage locale={locale} />;
}
