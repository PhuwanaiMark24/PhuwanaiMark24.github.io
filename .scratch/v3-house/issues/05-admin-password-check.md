# 05: Admin login: Zod schema and password check

**Phase:** A

**What to build:** One Zod schema (one password field). Check against `ADMIN_PASSWORD_HASH` with `crypto.scrypt` and a timing-safe compare. Document how the Owner makes the hash without installing anything. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Wrong, empty and over-long passwords give the same error.
- [ ] The password is never logged.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
