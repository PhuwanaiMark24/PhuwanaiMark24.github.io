import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit settings (spec: Message store, CLAUDE.md "Migrations").
//
// - `npx drizzle-kit generate` (agent or Owner): reads lib/db/schema.ts and
//   writes SQL into drizzle/. Needs no database. Commit the SQL.
// - `npx drizzle-kit migrate` (Owner only, dev first, then prod): runs the SQL
//   against MIGRATION_DATABASE_URL. Never use `drizzle-kit push`.
//
// MIGRATION_DATABASE_URL is Supabase's Session pooler (port 5432), not the
// app's DATABASE_URL (Transaction pooler, port 6543). Only the Owner's machine
// needs it, not Vercel. It is read from the shell first, then .env.local.

if (existsSync(".env.local")) {
  // Does not replace a variable that is already set in the shell.
  process.loadEnvFile(".env.local");
}

const url = process.env.MIGRATION_DATABASE_URL;

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  // Left out when unset, so `generate` works without a database.
  ...(url ? { dbCredentials: { url } } : {}),
});
