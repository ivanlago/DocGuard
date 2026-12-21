import { and, eq, isNotNull, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { documents, memberships, organizations, users } from "../db/schema";
import { can } from "../domain/permissions";
import { startTrial } from "./billing";

function validTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const organizationInput = z.object({
  name: z.string().trim().min(2).max(160),
  country: z.string().regex(/^[A-Z]{2}$/),
  timezone: z.string().max(80).refine(validTimezone),
  currency: z.enum(["BRL", "USD", "EUR"]),
  locale: z.enum(["pt-BR", "en", "es"]),
  plan: z.enum(["starter", "pro", "business"]).optional(),
});

export async function createOrganization<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, authenticatedUserId: string, data: unknown,
) {
  const input = organizationInput.parse(data);
  return db.transaction(async (tx) => {
    const [user] = await tx.select({ id: users.id }).from(users)
      .where(and(eq(users.id, authenticatedUserId), isNotNull(users.emailVerified)))
      .for("update");
    if (!user) throw new Error("E-mail verificado obrigatório.");

    const { plan, ...organizationInput } = input;
    const [organization] = await tx.insert(organizations)
      .values({ ...organizationInput, selectedPlan: plan ?? null }).returning();
    await tx.insert(memberships).values({
      organizationId: organization.id,
      userId: user.id,
      role: "owner",
    });
    // Trial de 14 dias sem cartão; plano escolhido fica persistido.
    await startTrial(tx, organization.id, plan ?? "pro", input.currency);
    return organization;
  });
}

export function listOrganizations<T extends PgQueryResultHKT>(db: PgDatabase<T>, authenticatedUserId: string) {
  return db.select({ id: organizations.id, name: organizations.name, role: memberships.role })
    .from(memberships)
    .innerJoin(organizations, eq(organizations.id, memberships.organizationId))
    .where(eq(memberships.userId, authenticatedUserId))
    .orderBy(organizations.name, organizations.id);
}

export async function getOrganizationOverview<T extends PgQueryResultHKT>(
  db: PgDatabase<T>, authenticatedUserId: string, organizationId: string,
) {
  if (!z.uuid().safeParse(organizationId).success) return undefined;

  const [organization] = await db.select({
    id: organizations.id,
    name: organizations.name,
    // Idioma da organização: fallback do preferredLocale() no workspace.
    locale: organizations.locale,
    role: memberships.role,
  }).from(memberships)
    .innerJoin(organizations, eq(organizations.id, memberships.organizationId))
    .where(and(eq(memberships.userId, authenticatedUserId), eq(organizations.id, organizationId)));
  // Papéis sem leitura (manager/external, sem uso) não abrem o painel.
  if (!organization || !can(organization.role, "read")) return undefined;

  const activeDocuments = await db.$count(documents,
    and(eq(documents.organizationId, organization.id), isNull(documents.archivedAt)));
  return { ...organization, activeDocuments };
}
