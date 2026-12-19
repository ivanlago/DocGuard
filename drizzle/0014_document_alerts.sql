CREATE TABLE "document_notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"expiry_date" date NOT NULL,
	"threshold" integer NOT NULL,
	"mail_state" text,
	"mail_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "document_notices_once_per_threshold" UNIQUE("organization_id","document_id","expiry_date","threshold"),
	CONSTRAINT "document_notices_threshold_range" CHECK ("document_notices"."threshold" between -1 and 3650)
);
--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "responsible_id" uuid;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "document_alerts_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "document_alert_days" integer[] DEFAULT ARRAY[30,15,7,1,0] NOT NULL;--> statement-breakpoint
ALTER TABLE "document_notices" ADD CONSTRAINT "document_notices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_notices" ADD CONSTRAINT "document_notices_document_same_org_fk" FOREIGN KEY ("organization_id","document_id") REFERENCES "public"."documents"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "document_notices_org_created_idx" ON "document_notices" USING btree ("organization_id","created_at");--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_responsible_same_organization_fk" FOREIGN KEY ("organization_id","responsible_id") REFERENCES "public"."memberships"("organization_id","user_id") ON DELETE no action ON UPDATE no action;