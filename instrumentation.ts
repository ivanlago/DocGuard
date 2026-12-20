import type { Instrumentation } from "next";
import { logger } from "./services/logger";

// Observabilidade do servidor (Next 16): todo erro de requisição capturado
// pelo Next vira uma linha JSON (evento request.error) e, se SENTRY_DSN
// estiver definida, um evento no Sentry. Sem DSN, só o log da Vercel.
//
// Privacidade: registramos método, caminho SEM query string (links de
// convite/acesso carregam token na URL), rota do App Router e o digest que a
// página de erro mostra ao usuário — nunca cabeçalhos, cookies ou corpo.
export function register() {
  if (process.env.SENTRY_DSN?.trim()) {
    logger.info("observability.sentry_enabled", { runtime: process.env.NEXT_RUNTIME ?? "nodejs" });
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  await logger.error("request.error", {
    error,
    method: request.method,
    path: request.path.split("?")[0],
    routePath: context.routePath,
    routeType: context.routeType,
    routerKind: context.routerKind,
  });
};
