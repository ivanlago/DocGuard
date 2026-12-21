import { AccessForm } from "../public/access-form";
import { getAuthCopy, localizedReturnPath } from "../../i18n/auth";
import { preferredLocale } from "../../i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).access.metaLoginTitle };
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; retorno?: string }> }) {
  const [{ error, retorno }, locale] = await Promise.all([searchParams, preferredLocale()]);
  return <AccessForm mode="login" error={error} returnTo={localizedReturnPath(retorno, locale)} locale={locale} />;
}
