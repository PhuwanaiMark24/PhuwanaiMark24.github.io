# 11: Admin: delete a Message

**Phase:** A

**What to build:** A delete button per Message with a confirm step (a second press or a native `<dialog>`). A Server Action that calls `requireAdmin()` first and then deletes one row by id (validated with Zod). Delete is permanent, so the confirm text says so. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 10

**Status:** ready-for-agent

- [ ] The action checks admin access before anything else.
- [ ] An id that does not exist does not crash.
- [ ] Tested with a mocked database: allowed, not logged in, bad id.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
