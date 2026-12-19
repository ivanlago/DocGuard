ALTER TABLE "batch_actions" ADD COLUMN "document_id" uuid;--> statement-breakpoint
ALTER TABLE "monitored_batches" ADD COLUMN "document_id" uuid;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_organization_id_unique" UNIQUE("organization_id","id");--> statement-breakpoint
ALTER TABLE "batch_actions" ADD CONSTRAINT "batch_actions_document_same_org_fk" FOREIGN KEY ("organization_id","document_id") REFERENCES "public"."documents"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monitored_batches" ADD CONSTRAINT "monitored_batches_document_same_org_fk" FOREIGN KEY ("organization_id","document_id") REFERENCES "public"."documents"("organization_id","id") ON DELETE no action ON UPDATE no action;
