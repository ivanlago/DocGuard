import { notFound } from "next/navigation";
import { isPrefixedLocale } from "../../i18n/locales";
import { HtmlLang } from "../public/html-lang";

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "es" }];
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) notFound();
  return (
    <>
      <HtmlLang locale={locale} />
      {children}
    </>
  );
}
