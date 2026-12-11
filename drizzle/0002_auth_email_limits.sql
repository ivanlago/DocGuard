CREATE TABLE "auth_email_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX "auth_email_limits_expires_idx" ON "auth_email_limits" USING btree ("expires_at");