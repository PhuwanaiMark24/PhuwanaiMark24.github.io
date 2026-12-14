CREATE TABLE "admin_login_attempts" (
	"ip_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_login_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "admin_login_attempts_ip_hash_created_at_idx" ON "admin_login_attempts" USING btree ("ip_hash","created_at");