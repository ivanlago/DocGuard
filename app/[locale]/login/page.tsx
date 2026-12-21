import { notFound } from "next/navigation";
import { getAuthCopy, localizedReturnPath } from "../../../i18n/auth";
import { isPrefixedLocale } from "../../../i18n/locales";
import { AccessForm } from "../../public/access-form";
import { LocaleCookie } from "../../public/locale-cookie";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) return {};
  return { title: getAuthCopy(locale).access.metaLoginTitle };
}

export default async function LocalizedLogin({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; retorno?: string }>;
}) {
  const [{ locale }, { error, retorno }] = await Promise.all([params, searchParams]);
  if (!isPrefixedLocale(locale)) notFound();
  return <>
    <LocaleCookie locale={locale} />
    <AccessForm mode="login" error={error} returnTo={localizedReturnPath(retorno, locale)} locale={locale} />
  </>;
}
