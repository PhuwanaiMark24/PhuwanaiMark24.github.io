# 10: Admin: list and delete Messages

**Phase:** A

**What to build:** `/admin` lists Messages newest first (name, email, text, time). Delete per Message with a confirm step that says it is permanent; the action calls `requireAdmin()` first and validates the id with Zod. Empty and error states. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Shows only what BRIEF §7.1 stores.
- [ ] Tests with a mocked database: allowed, not logged in, bad id.
- [ ] Works on a phone.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
