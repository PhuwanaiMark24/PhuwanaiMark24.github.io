# 05: Admin login: Zod schema and password check

**Phase:** A

**What to build:** One Zod schema for the login form (one password field). A function that checks a typed password against `ADMIN_PASSWORD_HASH` using Node's `crypto.scrypt` (no new package) and a timing-safe compare. Say how the Owner makes the hash (a short script or a documented one-liner in the ticket comments). Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Wrong, empty and over-long passwords all fail with the same error text.
- [ ] The hash format is documented, and the Owner can generate one without installing anything.
- [ ] The password is never logged or put in an error.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
