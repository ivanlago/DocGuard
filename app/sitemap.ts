import type { MetadataRoute } from "next";
import { hreflangAlternates, localizedPath, locales } from "../i18n/locales";

const siteUrl = "https://expirion.cloud";
const publicPaths = ["/", "/precos"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.flatMap((path) =>
    locales.map((locale) => ({
      url: `${siteUrl}${localizedPath(locale, path) === "/" ? "" : localizedPath(locale, path)}`,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(hreflangAlternates(path)).map(([lang, href]) => [
            lang,
            `${siteUrl}${href === "/" ? "" : href}`,
          ]),
        ),
      },
    })),
  );
}
