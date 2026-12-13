# 07: Admin login: rate limit

**Phase:** A

**What to build:** Count failed logins per IP hash in the last hour and refuse over the limit (proposal 5; the Owner confirms). Decision logic is a pure function. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 05, 06

**Status:** ready-for-agent

- [ ] Pure function tested without a database.
- [ ] Database part tested with `vi.mock`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
