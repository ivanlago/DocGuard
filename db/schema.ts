import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, foreignKey, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const memberRole = pgEnum("member_role", ["owner", "admin", "manager", "editor", "viewer", "external"]);

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  name: text(),
  image: text(),
  ...timestamps(),
});

export const accounts = pgTable("accounts", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text().notNull(),
  provider: text().notNull(),
  providerAccountId: text("provider_account_id").notNull(),
  access_token: text(),
  refresh_token: text(),
  expires_at: integer(),
  token_type: text(),
  scope: text(),
  id_token: text(),
  session_state: text(),
}, (table) => [primaryKey({ columns: [table.provider, table.providerAccountId] }), index("accounts_user_idx").on(table.userId)]);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp({ withTimezone: true }).notNull(),
  mfaVerifiedAt: timestamp("mfa_verified_at", { withTimezone: true }),
}, (table) => [index("sessions_user_idx").on(table.userId)]);

export const mfaCredentials = pgTable("mfa_credentials", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  encryptedSecret: text("encrypted_secret").notNull(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  lastPeriod: integer("last_period").notNull().default(-1),
  recoveryDigests: text("recovery_digests").array().notNull(),
  attemptCount: integer("attempt_count").notNull().default(0),
  attemptsExpireAt: timestamp("attempts_expire_at", { withTimezone: true }),
});

export const passkeyCredentials = pgTable("passkey_credentials", {
  id: text().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  publicKey: text("public_key").notNull(),
  counter: bigint({ mode: "number" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("passkey_credentials_user_idx").on(table.userId)]);

export const passkeyChallenges = pgTable("passkey_challenges", {
  id: text().primaryKey(),
  purpose: text({ enum: ["registration", "authentication"] }).notNull(),
  sessionTokenHash: text("session_token_hash"),
  challenge: text().notNull(),
  expires: timestamp({ withTimezone: true }).notNull(),
}, (table) => [index("passkey_challenges_expires_idx").on(table.expires)]);

export const verificationTokens = pgTable("verification_tokens", {
  identifier: text().notNull(),
  token: text().notNull(),
  expires: timestamp({ withTimezone: true }).notNull(),
}, (table) => [primaryKey({ columns: [table.identifier, table.token] })]);

export const organizations = pgTable("organizations", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  country: text().notNull(),
  timezone: text().notNull(),
  currency: text().notNull(),
  locale: text().notNull(),
  expiryWindow: integer("expiry_window").default(30).notNull(),
  selectedPlan: text("selected_plan", { enum: ["starter", "pro", "business"] }),
  documentAlertsEnabled: boolean("document_alerts_enabled").default(false).notNull(),
  documentAlertDays: integer("document_alert_days").array().default(sql`ARRAY[30,15,7,1,0]`).notNull(),
  ...timestamps(),
}, (table) => [check("organizations_expiry_window_nonnegative", sql`${table.expiryWindow} >= 0`)]);

export const memberships = pgTable("memberships", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  role: memberRole().notNull(),
  ...timestamps(),
}, (table) => [
  unique("memberships_organization_user_key").on(table.organizationId, table.userId),
  index("memberships_user_idx").on(table.userId),
]);

export const invitationStatus = pgEnum("invitation_status", ["pending", "accepted", "revoked", "expired"]);

// Convite de equipe (Fase 3): guarda só o hash do token, nunca o token puro.
// Um convite pendente por organização + e-mail (índice único parcial);
// convite pendente ocupa um lugar no limite de membros do plano.
export const invitations = pgTable("invitations", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  email: text().notNull(),
  role: memberRole().notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  status: invitationStatus().notNull().default("pending"),
  invitedById: uuid("invited_by_id").notNull().references(() => users.id),
  acceptedById: uuid("accepted_by_id").references(() => users.id),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("invitations_pending_organization_email_key")
    .on(table.organizationId, table.email)
    .where(sql`${table.status} = 'pending'`),
  index("invitations_organization_status_idx").on(table.organizationId, table.status),
  check("invitations_role_invitable", sql`${table.role} in ('admin', 'editor', 'viewer')`),
]);

export const categories = pgTable("categories", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  name: text().notNull(),
  requiresExpiry: boolean("requires_expiry").default(false).notNull(),
  ...timestamps(),
}, (table) => [
  unique("categories_organization_id_key").on(table.organizationId, table.id),
  unique("categories_organization_name_key").on(table.organizationId, table.name),
]);

export const documents = pgTable("documents", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  categoryId: uuid("category_id"),
  title: text().notNull(),
  issuer: text(),
  number: text(),
  issueDate: date("issue_date"),
  expiryDate: date("expiry_date"),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  needsReview: boolean("needs_review").default(false).notNull(),
  responsibleId: uuid("responsible_id"),
  ...timestamps(),
}, (table) => [
  foreignKey({
    name: "documents_category_same_organization_fk",
    columns: [table.organizationId, table.categoryId],
    foreignColumns: [categories.organizationId, categories.id],
  }),
  foreignKey({
    name: "documents_responsible_same_organization_fk",
    columns: [table.organizationId, table.responsibleId],
    foreignColumns: [memberships.organizationId, memberships.userId],
  }),
  index("documents_organization_expiry_idx").on(table.organizationId, table.expiryDate),
  unique("documents_organization_id_unique").on(table.organizationId, table.id),
  check("documents_date_order", sql`${table.expiryDate} >= ${table.issueDate}`),
]);

export const entities = pgTable("entities", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  name: text().notNull(),
  kind: text().notNull(),
  ...timestamps(),
}, (table) => [unique("entities_org_name_kind").on(table.organizationId, table.name, table.kind)]);

export const documentRequests = pgTable("document_requests", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  title: text().notNull(),
  recipient: text().notNull(),
  dueDate: date("due_date").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  ...timestamps(),
}, (table) => [index("document_requests_org_due_idx").on(table.organizationId, table.dueDate)]);

export const contracts = pgTable("contracts", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  title: text().notNull(),
  counterparty: text().notNull(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  noticeDays: integer("notice_days").notNull().default(30),
  ...timestamps(),
}, (table) => [
  index("contracts_org_end_idx").on(table.organizationId, table.endDate),
  check("contracts_date_order", sql`${table.endDate} >= ${table.startDate}`),
  check("contracts_notice_nonnegative", sql`${table.noticeDays} >= 0`),
]);

export const auditEvents = pgTable("audit_events", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  actorId: uuid("actor_id").notNull().references(() => users.id),
  action: text().notNull(),
  targetId: uuid("target_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("audit_events_org_created_idx").on(table.organizationId, table.createdAt)]);

export const authEmailLimits = pgTable("auth_email_limits", {
  key: text().primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  count: integer().notNull(),
}, (table) => [index("auth_email_limits_expires_idx").on(table.expiresAt)]);

export const emailAccessCodes = pgTable("email_access_codes", {
  id: text().primaryKey(),
  email: text().notNull(),
  purpose: text({ enum: ["login", "cadastro", "senha"] }).notNull(),
  digest: text().notNull(),
  attempts: integer().notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [index("email_access_codes_expires_idx").on(table.expiresAt)]);

export const userPasswords = pgTable("user_passwords", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  digest: text().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const productMonitoring = pgTable("product_monitoring", {
  organizationId: uuid("organization_id").primaryKey().references(() => organizations.id),
  enabled: boolean().notNull().default(false),
  emailAlerts: boolean("email_alerts").notNull().default(false),
});

export const monitoredProductCategories = pgTable("monitored_product_categories", {
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  name: text().notNull(),
  alertDays: integer("alert_days").array(),
}, (table) => [primaryKey({columns:[table.organizationId, table.name]})]);

export const monitoredProducts = pgTable("monitored_products", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  name: text().notNull(),
  category: text().notNull(),
  subcategory: text(),
  manufacturer: text(),
  brand: text(),
  description: text(),
  barcode: text(),
  internalCode: text("internal_code"),
  registration: text(),
  unit: text(),
  storage: text(),
  alertDays: integer("alert_days").array(),
  customFields: text("custom_fields"),
  ...timestamps(),
}, (table) => [unique("monitored_products_org_id").on(table.organizationId, table.id)]);

export const monitoredBatches = pgTable("monitored_batches", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  productId: uuid("product_id").notNull(),
  code: text().notNull(),
  manufacturedOn: date("manufactured_on"),
  expiryDate: date("expiry_date").notNull(),
  referenceQuantity: text("reference_quantity"),
  quantityUpdatedAt: timestamp("quantity_updated_at", { withTimezone: true }),
  supplier: text(),
  branch: text(),
  location: text(),
  responsibleId: uuid("responsible_id"),
  notes: text(),
  alertDays: integer("alert_days").array(),
  documentId: uuid("document_id"),
  customFields: text("custom_fields"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  ...timestamps(),
}, (table) => [
  foreignKey({columns:[table.organizationId, table.productId], foreignColumns:[monitoredProducts.organizationId, monitoredProducts.id]}),
  foreignKey({columns:[table.organizationId, table.responsibleId], foreignColumns:[memberships.organizationId, memberships.userId]}),
  foreignKey({name:"monitored_batches_document_same_org_fk",columns:[table.organizationId, table.documentId], foreignColumns:[documents.organizationId, documents.id]}),
  unique("monitored_batches_org_product_code").on(table.organizationId, table.productId, table.code),
  unique("monitored_batches_org_id").on(table.organizationId, table.id),
  check("monitored_batches_dates", sql`${table.expiryDate} >= ${table.manufacturedOn}`),
  index("monitored_batches_org_expiry").on(table.organizationId, table.expiryDate),
]);

export const batchActions = pgTable("batch_actions", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  batchId: uuid("batch_id").notNull(),
  actorId: uuid("actor_id").notNull().references(() => users.id),
  action: text().notNull(),
  notes: text(),
  documentId: uuid("document_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({columns:[table.organizationId, table.batchId], foreignColumns:[monitoredBatches.organizationId, monitoredBatches.id]}),
  foreignKey({name:"batch_actions_document_same_org_fk",columns:[table.organizationId, table.documentId], foreignColumns:[documents.organizationId, documents.id]}),
  index("batch_actions_org_batch").on(table.organizationId, table.batchId),
]);

export const monitoringFiles = pgTable("monitoring_files", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  productId: uuid("product_id"),
  batchId: uuid("batch_id"),
  name: text().notNull(),
  mediaType: text("media_type").notNull(),
  content: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("monitoring_files_one_parent", sql`(${table.productId} IS NULL) <> (${table.batchId} IS NULL)`),
  foreignKey({name:"monitoring_files_product_same_org_fk",columns:[table.organizationId,table.productId],foreignColumns:[monitoredProducts.organizationId,monitoredProducts.id]}),
  foreignKey({name:"monitoring_files_batch_same_org_fk",columns:[table.organizationId,table.batchId],foreignColumns:[monitoredBatches.organizationId,monitoredBatches.id]}),
  unique("monitoring_files_one_product_photo").on(table.organizationId,table.productId),
  index("monitoring_files_org_batch_idx").on(table.organizationId,table.batchId),
]);

export const batchNotices = pgTable("batch_notices", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  batchId: uuid("batch_id").notNull(),
  expiryDate: date("expiry_date").notNull(),
  threshold: integer().notNull(),
  mailState: text("mail_state",{enum:["pending","sent","failed","skipped"]}),
  mailSentAt: timestamp("mail_sent_at",{withTimezone:true}),
  webhookSentAt: timestamp("webhook_sent_at",{withTimezone:true}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  foreignKey({name:"batch_notices_batch_same_org_fk",columns:[table.organizationId,table.batchId],foreignColumns:[monitoredBatches.organizationId,monitoredBatches.id]}),
  unique("batch_notices_once_per_threshold").on(table.organizationId,table.batchId,table.expiryDate,table.threshold),
  check("batch_notices_threshold_range",sql`${table.threshold} between -1 and 3650`),
]);

export const documentNotices = pgTable("document_notices", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  documentId: uuid("document_id").notNull(),
  expiryDate: date("expiry_date").notNull(),
  threshold: integer().notNull(),
  mailState: text("mail_state",{enum:["pending","sent","failed","skipped"]}),
  mailSentAt: timestamp("mail_sent_at",{withTimezone:true}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  foreignKey({name:"document_notices_document_same_org_fk",columns:[table.organizationId,table.documentId],foreignColumns:[documents.organizationId,documents.id]}),
  unique("document_notices_once_per_threshold").on(table.organizationId,table.documentId,table.expiryDate,table.threshold),
  check("document_notices_threshold_range",sql`${table.threshold} between -1 and 3650`),
  index("document_notices_org_created_idx").on(table.organizationId,table.createdAt),
]);

export const labelReadings = pgTable("label_readings", {
  fileId: uuid("file_id").notNull().references(() => monitoringFiles.id),
  sourceVersion: timestamp("source_version",{withTimezone:true}).notNull(),
  reading: jsonb().notNull(),
  createdAt: timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
}, (table) => [primaryKey({columns:[table.fileId,table.sourceVersion]})]);

export const subscriptionStatus = pgEnum("subscription_status", [
  "trialing", "active", "past_due", "canceled", "incomplete", "incomplete_expired", "unpaid", "paused",
]);

// Assinatura local é a fonte da verdade do app; o provedor (Stripe hoje, outro
// depois) só alimenta esta tabela via Checkout/webhooks.
export const subscriptions = pgTable("subscriptions", {
  id: uuid().primaryKey().defaultRandom(),
  organizationId: uuid("organization_id").notNull().unique().references(() => organizations.id),
  provider: text().notNull().default("stripe"),
  providerCustomerId: text("provider_customer_id"),
  providerSubscriptionId: text("provider_subscription_id"),
  plan: text({ enum: ["starter", "pro", "business"] }).notNull(),
  status: subscriptionStatus().notNull().default("trialing"),
  currency: text().notNull().default("BRL"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  pastDueSince: timestamp("past_due_since", { withTimezone: true }),
  cancelAt: timestamp("cancel_at", { withTimezone: true }),
  ...timestamps(),
}, (table) => [
  unique("subscriptions_provider_subscription_key").on(table.provider, table.providerSubscriptionId),
  index("subscriptions_provider_customer_idx").on(table.provider, table.providerCustomerId),
]);

export const billingEvents = pgTable("billing_events", {
  id: uuid().primaryKey().defaultRandom(),
  provider: text().notNull(),
  eventId: text("event_id").notNull(),
  type: text().notNull(),
  organizationId: uuid("organization_id").references(() => organizations.id),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  unique("billing_events_provider_event_key").on(table.provider, table.eventId),
  index("billing_events_org_created_idx").on(table.organizationId, table.createdAt),
]);
