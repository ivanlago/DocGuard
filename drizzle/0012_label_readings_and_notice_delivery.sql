CREATE TABLE "label_readings" (
	"file_id" uuid NOT NULL,
	"source_version" timestamp with time zone NOT NULL,
	"reading" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "label_readings_file_id_source_version_pk" PRIMARY KEY("file_id","source_version")
);
--> statement-breakpoint
ALTER TABLE "batch_notices" ADD COLUMN "mail_state" text;--> statement-breakpoint
ALTER TABLE "batch_notices" ADD COLUMN "mail_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "product_monitoring" ADD COLUMN "email_alerts" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "label_readings" ADD CONSTRAINT "label_readings_file_id_monitoring_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."monitoring_files"("id") ON DELETE no action ON UPDATE no action;