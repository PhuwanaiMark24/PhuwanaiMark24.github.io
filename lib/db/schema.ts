import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Database tables (spec: Message store). drizzle-kit reads this file to
// generate the SQL migrations in drizzle/.

// One row per Message a Visitor sends (BRIEF §7.1). Store nothing else here.
// RLS is on with no policies: Supabase's public API cannot read or write the
// table. The app connects as the table owner, so RLS does not block it.
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  // Always true: proof of consent, together with created_at.
  consent: boolean("consent").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

// One row per counted send, for the 3-per-hour limit (BRIEF §7.1). Holds only
// a salted SHA-256 hash of the IP, never the IP itself. Rows older than one
// hour are deleted by a scheduled job every 5 minutes (drizzle/0002) and also
// whenever someone sends. RLS on, no policies (as above).
export const submissionAttempts = pgTable(
  "submission_attempts",
  {
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("submission_attempts_ip_hash_created_at_idx").on(
      table.ipHash,
      table.createdAt,
    ),
  ],
).enableRLS();

// One row per failed /admin login, for the login rate limit (ADR-0003). Same
// idea as submission_attempts: only a salted SHA-256 hash of the IP, never the
// IP itself, kept for about one hour (the scheduled job
// `delete-expired-admin-login-attempts`, every 5 minutes) and also deleted
// whenever someone fails a login. RLS on, no policies (as above).
export const adminLoginAttempts = pgTable(
  "admin_login_attempts",
  {
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("admin_login_attempts_ip_hash_created_at_idx").on(
      table.ipHash,
      table.createdAt,
    ),
  ],
).enableRLS();
