# 07: Admin login: rate limit

**Phase:** A

**What to build:** Count recent failed logins by IP hash and refuse more. Reuse the hashing approach of `lib/contact-action.ts`. Proposed limit: 5 failures per hour per IP hash (the Owner confirms the number). A success does not reset the count of others. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 05, 06

**Status:** ready-for-agent

- [ ] The Owner confirmed the number.
- [ ] Logic is a function that takes a count and returns allow or deny, tested without a database.
- [ ] The database part is tested with `vi.mock('lib/db')`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
