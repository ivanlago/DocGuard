"use client";

import { useEffect } from "react";
import { localeCookieName, type Locale } from "../../i18n/locales";

/** Grava a preferência de idioma ao abrir uma rota /en ou /es do app. */
export function LocaleCookie({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.cookie = `${localeCookieName}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
