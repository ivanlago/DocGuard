import { NextResponse, type NextRequest } from "next/server";
import { detectRootLocale, localeCookieName } from "./i18n/locales";

/**
 * Detecção de idioma só na raiz: cookie de preferência > Accept-Language.
 * Bots nunca são redirecionados (mesmo URL, mesmo conteúdo) e nenhuma
 * outra rota é tocada — quem abriu /en ou /es fica onde está.
 */
export function proxy(request: NextRequest) {
  const locale = detectRootLocale({
    cookieLocale: request.cookies.get(localeCookieName)?.value,
    acceptLanguage: request.headers.get("accept-language"),
    userAgent: request.headers.get("user-agent"),
  });
  if (!locale) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: "/" };
