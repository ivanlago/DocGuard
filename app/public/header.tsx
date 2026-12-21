import Link from "next/link";
import { getLandingCopy } from "../../i18n/landing";
import { localizedPath, type Locale } from "../../i18n/locales";
import { Brand } from "./brand";
import { LanguageSelector } from "./language-selector";

export function PublicHeader({
  locale = "pt-BR",
  path = "/",
}: {
  locale?: Locale;
  path?: string;
}) {
  const copy = getLandingCopy(locale);
  return <header className="site-header"><nav className="wrap nav" aria-label={copy.nav.ariaLabel}>
    <Brand href={localizedPath(locale, "/")} />
    <div className="nav-links">
      <Link href={localizedPath(locale, "/#recursos")}>{copy.nav.features}</Link>
      <Link href={localizedPath(locale, "/#como-funciona")}>{copy.nav.howItWorks}</Link>
      <Link href={localizedPath(locale, "/#segmentos")}>{copy.nav.segments}</Link>
      <Link href={localizedPath(locale, "/#faq")}>{copy.nav.faq}</Link>
    </div>
    <div className="public-nav-actions">
      <LanguageSelector locale={locale} path={path} label={copy.language.label} />
      <Link className="public-nav-link" href={localizedPath(locale, "/precos")}>{copy.nav.pricing}</Link>
      <Link className="public-nav-link" href={localizedPath(locale, "/login")}>{copy.nav.signIn}</Link>
      <Link className="button" href={localizedPath(locale, "/cadastro")}>{copy.nav.createAccount}</Link>
    </div>
  </nav></header>;
}
