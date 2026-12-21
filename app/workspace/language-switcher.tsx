"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isLocale, localeCookieName, localeNames, locales, type Locale } from "../../i18n/locales";

/**
 * Seletor de idioma do app logado. O workspace não tem prefixo de rota:
 * trocar o idioma grava a preferência no cookie (1 ano, samesite=lax),
 * ajusta o lang do <html> e recarrega os server components
 * (router.refresh), que resolvem o idioma via preferredLocale().
 *
 * Só a troca explícita grava o cookie: quando o idioma exibido veio do
 * fallback da organização, montar o seletor não cria preferência do
 * usuário. O lang é ajustado já na montagem (o layout raiz é pt-BR).
 */
export function WorkspaceLanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [locale]);

  return (
    <label>
      <span className="sr-only">{label}</span>
      <select
        className="quiet-button"
        aria-label={label}
        value={locale}
        onChange={(event) => {
          const next = event.target.value;
          if (!isLocale(next) || next === locale) return;
          document.cookie = `${localeCookieName}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
          document.documentElement.lang = next;
          router.refresh();
        }}
      >
        {locales.map((option) => (
          <option key={option} value={option} lang={option}>
            {localeNames[option]}
          </option>
        ))}
      </select>
    </label>
  );
}
