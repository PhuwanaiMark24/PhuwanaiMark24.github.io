CREATE TABLE "submission_attempts" (
	"ip_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "submission_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "submission_attempts_ip_hash_created_at_idx" ON "submission_attempts" USING btree ("ip_hash","created_at");