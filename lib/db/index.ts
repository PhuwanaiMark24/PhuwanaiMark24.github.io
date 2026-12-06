import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { messages } from "./schema";

// The message store (spec: Message store). The Server Action calls the
// functions below and never sees Drizzle or SQL. Tests mock this module.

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

// Records one send from `ipHash` and returns how many sends that hash has made
// in the last hour, this one included. Also deletes every attempt older than
// one hour (from any hash). That only happens when someone sends, so it is not
// what limits how long a hash is kept: the scheduled job
// `delete-expired-submission-attempts` (every 5 minutes, drizzle/0002) does,
// so a hash stays about 1 hour even when nobody sends.
// One round trip: the three steps run as one SQL statement.
export async function recordAttempt(ipHash: string): Promise<number> {
  const rows = await getDb().execute<{ count: number }>(sql`
    with
      expired as (
        delete from submission_attempts
        where created_at < now() - interval '1 hour'
      ),
      inserted as (
        insert into submission_attempts (ip_hash) values (${ipHash})
      )
    -- The select sees the table as it was before this statement, so it does
    -- not see the new row yet: add 1 for it.
    select count(*)::int + 1 as count
    from submission_attempts
    where ip_hash = ${ipHash}
      and created_at >= now() - interval '1 hour'
  `);
  return rows[0].count;
}
