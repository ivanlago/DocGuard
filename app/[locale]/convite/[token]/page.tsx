import { notFound } from "next/navigation";
import { getAuthCopy } from "../../../../i18n/auth";
import { isPrefixedLocale } from "../../../../i18n/locales";
import { InviteScreen } from "../../../convite/[token]/invite-screen";
import { LocaleCookie } from "../../../public/locale-cookie";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isPrefixedLocale(locale)) return {};
  return { title: getAuthCopy(locale).invite.metaTitle, robots: { index: false, follow: false } };
}

export default async function LocalizedConvite({ params, searchParams }: {
  params: Promise<{ locale: string; token: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const [{ locale, token }, { erro }] = await Promise.all([params, searchParams]);
  if (!isPrefixedLocale(locale)) notFound();
  return <>
    <LocaleCookie locale={locale} />
    <InviteScreen locale={locale} token={token} erro={erro} />
  </>;
}
