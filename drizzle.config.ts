import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";

for (const file of [".env.local", ".env"]) {
  try {
    loadEnvFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

const url = process.env.DATABASE_URL_DIRECT;
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  ...(url ? { dbCredentials: { url } } : {}),
});

