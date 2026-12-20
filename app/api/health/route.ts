import { checkDatabase } from "../../../db/client";
import { logger } from "../../../services/logger";

// Health check público e sem autenticação (monitor externo e conferência
// rápida pós-deploy): responde só "ok" ou "degraded", sem nome de serviço,
// versão, host ou qualquer detalhe de infraestrutura. O detalhe da falha vai
// para o log estruturado (evento db.health_check_failed), nunca para a
// resposta. 503 quando o banco não responde, para o monitor alertar.
export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const databaseOk = await checkDatabase();
  const durationMs = Date.now() - startedAt;
  if (!databaseOk) {
    logger.warn("health.degraded", { route: "/api/health", durationMs });
    return Response.json(
      { status: "degraded" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  logger.debug("health.ok", { route: "/api/health", durationMs });
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
