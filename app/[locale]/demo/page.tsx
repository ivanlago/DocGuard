import { notFound } from "next/navigation";
import { getLandingCopy } from "../../../i18n/landing";
import { isPrefixedLocale } from "../../../i18n/locales";
import { DemoPage } from "../../public/demo-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) return {};
  return {
    title: getLandingCopy(locale).demo.metaTitle,
    robots: { index: false, follow: false },
  };
}

export default async function LocalizedDemo({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[]; status?: string | string[] }>;
}) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) notFound();
  return <DemoPage locale={locale} searchParams={searchParams} />;
}
