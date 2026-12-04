import {
  boolean,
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
