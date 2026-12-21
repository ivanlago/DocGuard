import Link from "next/link";
import type { LandingCopy } from "../../i18n/landing";
import type { Locale } from "../../i18n/locales";
import { LanguageSelector } from "./language-selector";

/**
 * Rodapé público. Termos/privacidade/exclusão ainda só existem em pt-BR
 * (tradução legal é etapa seguinte da Onda 1), então os links apontam
 * para as versões atuais em qualquer idioma.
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
        <Link href="/termos">{copy.footer.terms}</Link>
        <Link href="/privacidade">{copy.footer.privacy}</Link>
        <Link href="/exclusao-de-dados">{copy.footer.dataDeletion}</Link>
      </nav>
      <LanguageSelector locale={locale} path={path} label={copy.language.label} />
    </footer>
  );
}
