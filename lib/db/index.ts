import { desc, eq, sql } from "drizzle-orm";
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

// How many failed /admin logins `ipHash` has made in the last hour. Read only.
// Used by the login rate limit (ADR-0003, lib/admin-rate-limit.ts).
export async function countFailedAdminLogins(ipHash: string): Promise<number> {
  const rows = await getDb().execute<{ count: number }>(sql`
    select count(*)::int as count
    from admin_login_attempts
    where ip_hash = ${ipHash}
      and created_at >= now() - interval '1 hour'
  `);
  return rows[0].count;
}

// Records one failed /admin login from `ipHash`, and deletes every attempt
// older than one hour (from any hash) in the same statement. The scheduled job
// `delete-expired-admin-login-attempts` (every 5 minutes, drizzle/0004) is what
// keeps a hash for only about an hour when nobody fails a login.
export async function recordFailedAdminLogin(ipHash: string): Promise<void> {
  await getDb().execute(sql`
    with expired as (
      delete from admin_login_attempts
      where created_at < now() - interval '1 hour'
    )
    insert into admin_login_attempts (ip_hash) values (${ipHash})
  `);
}

// One Message as the Owner sees it in /admin: only what BRIEF §7.1 stores and
// the Owner needs. `consent` is always true, so it is not listed.
export type StoredMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: Date;
};

// The most Messages /admin shows at once. A cap keeps the page small if the
// table ever grows. Older ones can be deleted to make room.
export const MAX_LISTED_MESSAGES = 200;

// Messages, newest first. Read only. Throws if the database fails; the page
// decides what the Owner sees then.
export async function listMessages(): Promise<StoredMessage[]> {
  return getDb()
    .select({
      id: messages.id,
      name: messages.name,
      email: messages.email,
      message: messages.message,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .orderBy(desc(messages.createdAt))
    .limit(MAX_LISTED_MESSAGES);
}

// Deletes one Message for good. Returns false when there was no such Message
// (for example it was already deleted), true when a row was removed. Throws
// if the database fails.
export async function deleteMessage(id: string): Promise<boolean> {
  const removed = await getDb()
    .delete(messages)
    .where(eq(messages.id, id))
    .returning({ id: messages.id });
  return removed.length > 0;
}
