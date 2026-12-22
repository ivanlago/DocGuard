import { notFound } from "next/navigation";
import { legalMetadata } from "../../../i18n/metadata";
import { isPrefixedLocale } from "../../../i18n/locales";
import { LegalPage } from "../../public/legal-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) return {};
  return legalMetadata(locale, "privacy");
}

export default async function LocalizedPrivacy({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) notFound();
  return <LegalPage locale={locale} doc="privacy" />;
}
