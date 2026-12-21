"use client";

import Link from "next/link";
import {
  localeCookieName,
  localeNames,
  locales,
  localizedPath,
  type Locale,
} from "../../i18n/locales";

/**
 * Seletor de idioma: nome no próprio idioma, grava o cookie de preferência
 * e navega para a mesma página no novo locale.
 */
export function LanguageSelector({
  locale,
  path,
  label,
}: {
  locale: Locale;
  /** Rota canônica atual sem prefixo (ex.: "/", "/precos"). */
  path: string;
  label: string;
}) {
  return (
    <nav className="language-selector" aria-label={label}>
      {locales.map((option) => (
        <Link
          key={option}
          href={localizedPath(option, path)}
          hrefLang={option}
          lang={option}
          aria-current={option === locale ? "true" : undefined}
          onClick={() => {
            document.cookie = `${localeCookieName}=${option}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
          }}
        >
          {localeNames[option]}
        </Link>
      ))}
    </nav>
  );
}
