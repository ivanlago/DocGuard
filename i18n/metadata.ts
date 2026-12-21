import type { Metadata } from "next";
import { getLandingCopy } from "./landing";
import { hreflangAlternates, localizedPath, type Locale } from "./locales";

/** Metadata pública com canonical + hreflang por idioma. */
export function publicMetadata(
  locale: Locale,
  path: string,
  title: string,
  description: string,
): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: localizedPath(locale, path),
      languages: hreflangAlternates(path),
    },
    openGraph: { title, description, locale: locale.replace("-", "_"), type: "website" },
  };
}

export function landingMetadata(locale: Locale): Metadata {
  const copy = getLandingCopy(locale);
  return publicMetadata(locale, "/", copy.meta.title, copy.meta.description);
}

export function pricingMetadata(locale: Locale): Metadata {
  const copy = getLandingCopy(locale);
  return publicMetadata(
    locale,
    "/precos",
    `${copy.pricingPage.metaTitle} | Expirion`,
    copy.pricingPage.metaDescription,
  );
}
