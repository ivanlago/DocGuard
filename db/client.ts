import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { logger } from "../services/logger";

let pool: Pool | undefined;
let database: ReturnType<typeof drizzle<Record<string, never>>>;

function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL não configurada.");
    pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 5000 });
    pool.on("error", error => {
      void logger.error("db.pool_idle_error", { error });
    });
  }
  return pool;
}

export function getDatabase() {
  database ??= drizzle<Record<string, never>>(getPool());
  return database;
}

// Consulta leve para o health check: `select 1` com teto de tempo próprio,
// para o endpoint responder "degradado" rápido em vez de pendurar quando o
// Neon está inacessível. Retorna só boolean — detalhe vai para o log.
export async function checkDatabase(timeoutMs = 2000): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const query = getPool().query("select 1");
    // Se o timeout vencer, a consulta continua em segundo plano; o catch
    // evita rejeição não tratada quando ela finalmente falhar.
    query.catch(() => undefined);
    await Promise.race([
      query,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("health check do banco excedeu o tempo limite")), timeoutMs);
      }),
    ]);
    return true;
  } catch (error) {
    // warn, não error: monitor externo bate aqui a cada minuto e o alerta
    // é o 503; error geraria um evento no Sentry por sondagem.
    logger.warn("db.health_check_failed", { error, timeoutMs });
    return false;
  } finally {
    clearTimeout(timer);
  }
}
