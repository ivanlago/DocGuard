CREATE TABLE "batch_notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"expiry_date" date NOT NULL,
	"threshold" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_notices_once_per_threshold" UNIQUE("organization_id","batch_id","expiry_date","threshold"),
	CONSTRAINT "batch_notices_threshold_range" CHECK ("batch_notices"."threshold" between -1 and 3650)
);
--> statement-breakpoint
ALTER TABLE "batch_notices" ADD CONSTRAINT "batch_notices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_notices" ADD CONSTRAINT "batch_notices_batch_same_org_fk" FOREIGN KEY ("organization_id","batch_id") REFERENCES "public"."monitored_batches"("organization_id","id") ON DELETE no action ON UPDATE no action;