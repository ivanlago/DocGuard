import { createHmac } from "node:crypto";
import { lte, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { authEmailLimits } from "../db/schema";

export class EmailRateLimited extends Error {}

export async function reserveLoginEmail<T extends PgQueryResultHKT>(
  database: PgDatabase<T>, identifier: string, secret: string,
) {
  const recipientKey = createHmac("sha256", secret).update(identifier.trim().toLowerCase()).digest("hex");
  await database.transaction(async (tx) => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60_000);
    for (const [key, limit] of [["global", 60], [recipientKey, 3]] as const) {
      const expired = sql`${authEmailLimits.expiresAt} <= ${now.toISOString()}::timestamptz`;
      const [reserved] = await tx.insert(authEmailLimits).values({ key, expiresAt, count: 1 })
        .onConflictDoUpdate({
          target: authEmailLimits.key,
          set: {
            expiresAt: sql`case when ${expired} then excluded.expires_at else ${authEmailLimits.expiresAt} end`,
            count: sql`case when ${expired} then 1 else ${authEmailLimits.count} + 1 end`,
          },
          setWhere: sql`${expired} or ${authEmailLimits.count} < ${limit}`,
        }).returning({ key: authEmailLimits.key });
      if (!reserved) throw new EmailRateLimited();
    }
    await tx.delete(authEmailLimits).where(lte(authEmailLimits.expiresAt, now));
  });
}
