# 06: Migration: admin_login_attempts

**Phase:** A

**What to build:** Table `ip_hash`, `created_at`, index, RLS on with no policies. `drizzle-kit generate`, plus a pg_cron cleanup of rows older than 1 hour like `drizzle/0002`. The Owner runs migrate on dev, then prod. Never push. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** —

**Status:** done

- [ ] Only a salted IP hash is stored, for about an hour.
- [ ] Owner steps written in order.
- [x] Owner runs migrate. (The Owner confirmed on Dec 14 that he ran the migration on production and the three SQL checks passed: table with RLS, 4 cron jobs, 5 migrations. This comes from the Owner, there is no commit for it.)
- [ ] Claude Code did not run migrate.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
