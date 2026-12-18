CREATE TABLE "batch_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"action" text NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "monitored_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"code" text NOT NULL,
	"manufactured_on" date,
	"expiry_date" date NOT NULL,
	"reference_quantity" text,
	"quantity_updated_at" timestamp with time zone,
	"supplier" text,
	"branch" text,
	"location" text,
	"responsible_id" uuid,
	"notes" text,
	"alert_days" integer[],
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monitored_batches_org_product_code" UNIQUE("organization_id","product_id","code"),
	CONSTRAINT "monitored_batches_org_id" UNIQUE("organization_id","id"),
	CONSTRAINT "monitored_batches_dates" CHECK ("monitored_batches"."expiry_date" >= "monitored_batches"."manufactured_on")
);
--> statement-breakpoint
CREATE TABLE "monitored_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"subcategory" text,
	"manufacturer" text,
	"brand" text,
	"description" text,
	"barcode" text,
	"internal_code" text,
	"registration" text,
	"unit" text,
	"storage" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monitored_products_org_id" UNIQUE("organization_id","id")
);
--> statement-breakpoint
CREATE TABLE "product_monitoring" (
	"organization_id" uuid PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "batch_actions" ADD CONSTRAINT "batch_actions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_actions" ADD CONSTRAINT "batch_actions_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_actions" ADD CONSTRAINT "batch_actions_organization_id_batch_id_monitored_batches_organization_id_id_fk" FOREIGN KEY ("organization_id","batch_id") REFERENCES "public"."monitored_batches"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitored_batches" ADD CONSTRAINT "monitored_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitored_batches" ADD CONSTRAINT "monitored_batches_organization_id_product_id_monitored_products_organization_id_id_fk" FOREIGN KEY ("organization_id","product_id") REFERENCES "public"."monitored_products"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitored_batches" ADD CONSTRAINT "monitored_batches_organization_id_responsible_id_memberships_organization_id_user_id_fk" FOREIGN KEY ("organization_id","responsible_id") REFERENCES "public"."memberships"("organization_id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitored_products" ADD CONSTRAINT "monitored_products_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_monitoring" ADD CONSTRAINT "product_monitoring_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "batch_actions_org_batch" ON "batch_actions" USING btree ("organization_id","batch_id");--> statement-breakpoint
CREATE INDEX "monitored_batches_org_expiry" ON "monitored_batches" USING btree ("organization_id","expiry_date");