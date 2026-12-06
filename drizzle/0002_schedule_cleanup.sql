-- Scheduled cleanup with Supabase pg_cron (spec: Message store, ticket 10).
-- Hand-written ("drizzle-kit generate --custom"): drizzle-kit cannot create
-- extensions or jobs from lib/db/schema.ts. Safe to run again: the extension
-- uses "if not exists", and cron.schedule with an existing job name replaces
-- that job instead of adding a second one.
create extension if not exists pg_cron with schema pg_catalog;
--> statement-breakpoint
grant usage on schema cron to postgres;
--> statement-breakpoint
grant all privileges on all tables in schema cron to postgres;
--> statement-breakpoint
-- Every 5 minutes: a salted IP hash is kept for about 1 hour, at most
-- 1 hour 5 minutes, even when nobody sends the form (CLAUDE.md "Personal data").
select cron.schedule(
  'delete-expired-submission-attempts',
  '*/5 * * * *',
  $$delete from public.submission_attempts where created_at < now() - interval '1 hour'$$
);
--> statement-breakpoint
-- Every day at 03:00 UTC: Messages are kept for 12 months (Privacy page).
select cron.schedule(
  'delete-old-messages',
  '0 3 * * *',
  $$delete from public.messages where created_at < now() - interval '12 months'$$
);
--> statement-breakpoint
-- Every day at 03:30 UTC: pg_cron never cleans its own run history, so keep
-- only the last 7 days.
select cron.schedule(
  'delete-old-cron-run-details',
  '30 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$
);
