import { describe, expect, it } from "vitest";
import { formatDueInDays } from "../app/public/landing-copy";
import { landingDictionaries } from "./landing";
import {
  detectRootLocale,
  hreflangAlternates,
  localizedPath,
  matchAcceptLanguage,
  stripLocalePrefix,
} from "./locales";

function collectStrings(value: unknown, path = "", out = new Map<string, string>()) {
  if (typeof value === "string") {
    out.set(path, value);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => collectStrings(item, `${path}[${index}]`, out));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      collectStrings(item, path ? `${path}.${key}` : key, out);
    }
  }
  return out;
}

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe("dicionários en/es", () => {
  const pt = collectStrings(landingDictionaries["pt-BR"]);

  it.each(["en", "es"] as const)("%s tem as mesmas chaves e placeholders do pt-BR", (locale) => {
    const dict = collectStrings(landingDictionaries[locale]);
    expect([...dict.keys()].sort()).toEqual([...pt.keys()].sort());
    for (const [key, text] of pt) {
      expect(placeholders(dict.get(key) ?? ""), key).toEqual(placeholders(text));
      // brandAlt é vazio de propósito; o resto precisa de texto.
      if (text) expect(dict.get(key), key).toBeTruthy();
    }
  });

  it("pseudo-localização: nenhuma string en/es é cópia crua do pt-BR fora de nomes próprios", () => {
    // Cognatos legítimos pt/es e nomes próprios podem coincidir.
    const allowed = new Set([
      "panel.domain",
      "footer.brand",
      "nav.faq",
      "demo.metrics.expired",
      "panel.dueIn",
      "panel.dueToday",
      "segments.items[3].title",
      "segments.items[4].title",
      "segments.items[5].title",
      "nav.howItWorks",
      "language.label",
      "demo.columns.document",
      "demo.groups.businessInsurance.title",
      "panel.items.lote-clinica.name",
      "panel.items.licenca-hospital.owner",
      "panel.items.calibracao-hospital.owner",
      "panel.items.licenca-obra.owner",
      "demo.filtered",
      "demo.searchLabel",
      "demo.groups.digitalCertificate.title",
    ]);
    for (const locale of ["en", "es"] as const) {
      const dict = collectStrings(landingDictionaries[locale]);
      const identical = [...pt.entries()]
        .filter(([key, text]) => text.length > 12 && dict.get(key) === text && !allowed.has(key))
        .map(([key]) => key);
      expect(identical, locale).toEqual([]);
    }
  });
});

describe("rotas localizadas", () => {
  it("pt-BR na raiz, en/es com prefixo", () => {
    expect(localizedPath("pt-BR", "/")).toBe("/");
    expect(localizedPath("pt-BR", "/precos")).toBe("/precos");
    expect(localizedPath("en", "/")).toBe("/en");
    expect(localizedPath("es", "/precos")).toBe("/es/precos");
    expect(localizedPath("en", "/#faq")).toBe("/en#faq");
  });

  it("stripLocalePrefix devolve a rota canônica", () => {
    expect(stripLocalePrefix("/en")).toEqual({ locale: "en", path: "/" });
    expect(stripLocalePrefix("/es/precos")).toEqual({ locale: "es", path: "/precos" });
    expect(stripLocalePrefix("/precos")).toEqual({ locale: "pt-BR", path: "/precos" });
  });

  it("hreflang cobre os três idiomas e x-default", () => {
    expect(hreflangAlternates("/precos")).toEqual({
      "pt-BR": "/precos",
      en: "/en/precos",
      es: "/es/precos",
      "x-default": "/en/precos",
    });
  });
});

describe("detecção na raiz", () => {
  it("casa Accept-Language com q-values e regiões", () => {
    expect(matchAcceptLanguage("es-MX,es;q=0.9,en;q=0.8")).toBe("es");
    expect(matchAcceptLanguage("fr-FR,fr;q=0.9,en-US;q=0.7")).toBe("en");
    expect(matchAcceptLanguage("pt-PT,pt;q=0.9")).toBe("pt-BR");
    expect(matchAcceptLanguage("de-DE")).toBeNull();
    expect(matchAcceptLanguage(null)).toBeNull();
  });

  it("cookie vence Accept-Language; pt-BR e bots não redirecionam", () => {
    expect(detectRootLocale({ cookieLocale: "es", acceptLanguage: "en" })).toBe("es");
    expect(detectRootLocale({ cookieLocale: "pt-BR", acceptLanguage: "en" })).toBeNull();
    expect(detectRootLocale({ acceptLanguage: "en-US" })).toBe("en");
    expect(detectRootLocale({ acceptLanguage: "pt-BR" })).toBeNull();
    expect(
      detectRootLocale({ acceptLanguage: "en", userAgent: "Googlebot/2.1" }),
    ).toBeNull();
  });
});

describe("formatos Intl por idioma", () => {
  it("prazos relativos en/es", () => {
    expect(formatDueInDays(3, "en", landingDictionaries.en.panel)).toBe("expires in 3 days");
    expect(formatDueInDays(-2, "en", landingDictionaries.en.panel)).toBe("expired 2 days ago");
    expect(formatDueInDays(0, "es", landingDictionaries.es.panel)).toBe("vence hoy");
    expect(formatDueInDays(1, "es", landingDictionaries.es.panel)).toBe("vence dentro de 1 día");
  });
});
