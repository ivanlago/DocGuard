import { cookies } from "next/headers";
import { isLocale, localeCookieName, type Locale } from "./locales";

/**
 * Idioma do app logado/autenticação: cookie de preferência do usuário
 * (seletor no app e nas páginas públicas) > idioma da organização >
 * pt-BR. Rotas /en e /es de login/cadastro/convite passam o locale
 * explicitamente e gravam o cookie (LocaleCookie), então a preferência
 * acompanha o usuário para dentro do workspace.
 */
export async function preferredLocale(fallback?: string | null): Promise<Locale> {
  const cookie = (await cookies()).get(localeCookieName)?.value;
  if (isLocale(cookie)) return cookie;
  if (isLocale(fallback)) return fallback;
  return "pt-BR";
}

export function formatAppDate(value: string | Date, locale: Locale): string {
  const date = typeof value === "string" ? new Date(`${value}T12:00:00Z`) : value;
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeZone: "UTC" }).format(date);
}

export function formatAppNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatAppCurrency(value: number, currency: string, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
}
