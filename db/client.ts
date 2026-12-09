import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

let database: ReturnType<typeof drizzle<Record<string, never>>>;

export function getDatabase() {
  if (!database) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL não configurada.");
    const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 5000 });
    pool.on("error", () => console.error("Falha em uma conexão ociosa com o banco."));
    database = drizzle<Record<string, never>>(pool);
  }
  return database;
}

