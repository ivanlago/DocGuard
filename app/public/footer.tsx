import Link from "next/link";
import type { LandingCopy } from "../../i18n/landing";
import { localizedPath, type Locale } from "../../i18n/locales";
import { LanguageSelector } from "./language-selector";

/**
 * Rodapé público. Termos/privacidade/exclusão existem nos três idiomas
 * (slugs mantidos), então os links apontam para a rota do idioma ativo.
 */
export function PublicFooter({
  locale,
  copy,
  path,
}: {
  locale: Locale;
  copy: LandingCopy;
  path: string;
}) {
  return (
    <footer className="wrap footer">
      <span>{copy.footer.brand}</span>
      <nav aria-label={copy.footer.navLabel}>
        <Link href={localizedPath(locale, "/termos")}>{copy.footer.terms}</Link>
        <Link href={localizedPath(locale, "/privacidade")}>{copy.footer.privacy}</Link>
        <Link href={localizedPath(locale, "/exclusao-de-dados")}>{copy.footer.dataDeletion}</Link>
      </nav>
      <LanguageSelector locale={locale} path={path} label={copy.language.label} />
    </footer>
  );
}
