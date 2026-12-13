# 06: Migration: admin_login_attempts table

**Phase:** A

**What to build:** Add a table for failed logins (`ip_hash`, `created_at`, an index like `submission_attempts`) in `lib/db/schema.ts`, with RLS on and no policies. `drizzle-kit generate` the SQL. A custom migration deletes rows older than 1 hour with pg_cron, like `drizzle/0002`. The Owner runs the migration on dev, then prod. Never `drizzle-kit push`. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** —

**Status:** ready-for-agent

- [ ] Only a salted hash of the IP is stored, never the IP.
- [ ] Rows live about an hour (at most 1 hour 5 minutes), same as the contact form.
- [ ] The ticket tells the Owner the exact steps and order (dev first).
- [ ] Claude Code did not run migrate.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
