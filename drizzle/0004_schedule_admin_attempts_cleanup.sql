-- Scheduled cleanup for the /admin login rate limit (ADR-0003, ticket 06).
-- Hand-written ("drizzle-kit generate --custom"), like 0002: drizzle-kit cannot
-- create jobs from lib/db/schema.ts. pg_cron is already enabled by 0002. Safe
-- to run again: cron.schedule with an existing job name replaces that job
-- instead of adding a second one.
-- Every 5 minutes: a salted IP hash of a failed login is kept for about 1 hour,
-- at most 1 hour 5 minutes, even when nobody tries to log in (CLAUDE.md
-- "Personal data").
select cron.schedule(
  'delete-expired-admin-login-attempts',
  '*/5 * * * *',
  $$delete from public.admin_login_attempts where created_at < now() - interval '1 hour'$$
);
