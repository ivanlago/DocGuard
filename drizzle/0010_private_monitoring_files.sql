CREATE TABLE "monitoring_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"product_id" uuid,
	"batch_id" uuid,
	"name" text NOT NULL,
	"media_type" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monitoring_files_one_product_photo" UNIQUE("organization_id","product_id"),
	CONSTRAINT "monitoring_files_one_parent" CHECK (("monitoring_files"."product_id" IS NULL) <> ("monitoring_files"."batch_id" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "monitoring_files" ADD CONSTRAINT "monitoring_files_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_files" ADD CONSTRAINT "monitoring_files_product_same_org_fk" FOREIGN KEY ("organization_id","product_id") REFERENCES "public"."monitored_products"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitoring_files" ADD CONSTRAINT "monitoring_files_batch_same_org_fk" FOREIGN KEY ("organization_id","batch_id") REFERENCES "public"."monitored_batches"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "monitoring_files_org_batch_idx" ON "monitoring_files" USING btree ("organization_id","batch_id");