import { AccessForm } from "../public/access-form";
import { getAuthCopy, localizedReturnPath } from "../../i18n/auth";
import { preferredLocale } from "../../i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await preferredLocale();
  return { title: getAuthCopy(locale).access.metaSignupTitle };
}

export default async function Cadastro({ searchParams }: { searchParams: Promise<{ plano?: string; error?: string; retorno?: string }> }) {
  const [{ plano, error, retorno }, locale] = await Promise.all([searchParams, preferredLocale()]);
  return <AccessForm mode="cadastro" planId={plano} error={error} returnTo={localizedReturnPath(retorno, locale)} locale={locale} />;
}
