CREATE TABLE "monitored_product_categories" (
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"alert_days" integer[],
	CONSTRAINT "monitored_product_categories_organization_id_name_pk" PRIMARY KEY("organization_id","name")
);
--> statement-breakpoint
ALTER TABLE "monitored_products" ADD COLUMN "alert_days" integer[];--> statement-breakpoint
ALTER TABLE "monitored_product_categories" ADD CONSTRAINT "monitored_product_categories_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
INSERT INTO "monitored_product_categories" ("organization_id", "name")
SELECT DISTINCT "organization_id", "category" FROM "monitored_products";
