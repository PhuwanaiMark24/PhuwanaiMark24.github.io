import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { messages } from "./schema";

// The message store (spec: Message store). The Server Action calls the
// functions below and never sees Drizzle or SQL. Tests mock this module.
// Ticket 06 adds `recordAttempt` here.

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set.");
  }
  // DATABASE_URL points at Supabase's Transaction pooler (port 6543), which
  // does not support prepared statements, so turn them off.
  return drizzle(postgres(url, { prepare: false }));
}

// Connect on first use, not on import, so `next build` and tests never need
// DATABASE_URL. Later calls in the same server instance reuse the connection.
let db: ReturnType<typeof connect> | undefined;

function getDb() {
  db ??= connect();
  return db;
}

export type NewMessage = {
  name: string;
  email: string;
  message: string;
};

// Saves one Message with consent = true and the time set by the database.
// Throws if saving fails; the Server Action decides what that means.
export async function saveMessage(message: NewMessage): Promise<void> {
  await getDb()
    .insert(messages)
    .values({ ...message, consent: true });
}
