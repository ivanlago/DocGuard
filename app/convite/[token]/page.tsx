import { getAuthCopy } from "../../../i18n/auth";
import { preferredLocale } from "../../../i18n/server";
import { InviteScreen } from "./invite-screen";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).invite.metaTitle, robots: { index: false, follow: false } };
}

export default async function Convite({ params, searchParams }: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const [{ token }, { erro }, locale] = await Promise.all([params, searchParams, preferredLocale()]);
  return <InviteScreen locale={locale} token={token} erro={erro} />;
}
