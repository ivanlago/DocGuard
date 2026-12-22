// Infraestrutura de idiomas do Expirion (Onda 1: pt-BR + en + es).
//
// Decisões (ADR 0008): pt-BR continua na raiz sem prefixo para não quebrar
// URLs atuais; en/es ganham prefixo de rota (/en, /es). API sem prefixo.
// Detecção só na raiz, nunca para bots; depois disso a URL manda.

export const locales = ["pt-BR", "en", "es"] as const;
export type Locale = (typeof locales)[number];

/** Idiomas com prefixo de rota (pt-BR fica na raiz). */
export const prefixedLocales = ["en", "es"] as const;
export type PrefixedLocale = (typeof prefixedLocales)[number];

export const defaultLocale: Locale = "pt-BR";
export const localeCookieName = "expirion-locale";

/** Nome de cada idioma no próprio idioma (nunca bandeira como rótulo). */
export const localeNames: Record<Locale, string> = {
  "pt-BR": "Português (Brasil)",
  en: "English",
  es: "Español",
};

/**
 * Moeda de exibição/padrão por idioma. Moeda != idioma: é escolha comercial.
 * Espanhol em USD (decisão do Ivan, foco LatAm); EUR continua no catálogo
 * Stripe para uso futuro, só não é mais o padrão do es.
 */
export const localeCurrency: Record<Locale, "BRL" | "USD" | "EUR"> = {
  "pt-BR": "BRL",
  en: "USD",
  es: "USD",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function isPrefixedLocale(value: unknown): value is PrefixedLocale {
  return typeof value === "string" && (prefixedLocales as readonly string[]).includes(value);
}

/** Prefixo de rota do idioma: "" para pt-BR, "/en" e "/es" para os demais. */
export function localePrefix(locale: Locale): string {
  return locale === defaultLocale ? "" : `/${locale}`;
}

/**
 * Gera link interno no idioma ativo. `path` é a rota canônica sem prefixo
 * (ex.: "/", "/precos", "/#recursos"). Rotas do app ainda sem versão
 * localizada (cadastro, login, workspace) devem ser passadas com
 * `localized: false` até a extração de strings do app.
 */
export function localizedPath(locale: Locale, path: string): string {
  const prefix = localePrefix(locale);
  if (!prefix) return path;
  if (path === "/") return prefix;
  if (path.startsWith("/#")) return `${prefix}${path.slice(1)}`;
  return `${prefix}${path}`;
}

/** Remove o prefixo de idioma de um caminho, devolvendo a rota canônica. */
export function stripLocalePrefix(pathname: string): { locale: Locale; path: string } {
  for (const locale of prefixedLocales) {
    if (pathname === `/${locale}`) return { locale, path: "/" };
    if (pathname.startsWith(`/${locale}/`)) {
      return { locale, path: pathname.slice(locale.length + 1) };
    }
  }
  return { locale: defaultLocale, path: pathname };
}

/**
 * Casa um Accept-Language contra os idiomas suportados, respeitando q-values.
 * pt-* cai em pt-BR (PT-PT entra em onda futura); sem casamento, null.
 */
export function matchAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const entries = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const quality = q ? Number.parseFloat(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), quality: Number.isNaN(quality) ? 0 : quality };
    })
    .filter((entry) => entry.tag && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of entries) {
    if (tag === "*") continue;
    const base = tag.split("-")[0];
    if (base === "pt") return "pt-BR";
    if (base === "en") return "en";
    if (base === "es") return "es";
  }
  return null;
}

const botPattern =
  /bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|preview/i;

/** Bots recebem a versão do URL, sem redirecionamento por idioma (SEO). */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  return !!userAgent && botPattern.test(userAgent);
}

/**
 * Decide o idioma da raiz: cookie de preferência > Accept-Language.
 * Retorna null quando deve ficar em pt-BR na raiz (sem redirecionar).
 */
export function detectRootLocale(input: {
  cookieLocale?: string | null;
  acceptLanguage?: string | null;
  userAgent?: string | null;
}): PrefixedLocale | null {
  if (isBotUserAgent(input.userAgent)) return null;
  if (isPrefixedLocale(input.cookieLocale)) return input.cookieLocale;
  if (input.cookieLocale === defaultLocale) return null;
  const matched = matchAcceptLanguage(input.acceptLanguage);
  return isPrefixedLocale(matched) ? matched : null;
}

/** Alternates hreflang de uma rota pública canônica (sem prefixo). */
export function hreflangAlternates(path: string): Record<string, string> {
  return {
    "pt-BR": localizedPath("pt-BR", path),
    en: localizedPath("en", path),
    es: localizedPath("es", path),
    "x-default": localizedPath("en", path),
  };
}
