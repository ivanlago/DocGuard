"use client";

import { useEffect } from "react";
import type { Locale } from "../../i18n/locales";

/**
 * Ajusta lang/dir do <html> nas rotas localizadas. O layout raiz é único
 * (pt-BR); mover tudo para app/[locale] é a etapa que elimina este ajuste
 * no cliente — registrado no ADR 0008.
 */
export function HtmlLang({ locale }: { locale: Locale }) {
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [locale]);
  return null;
}
