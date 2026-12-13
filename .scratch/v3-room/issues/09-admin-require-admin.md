# 09: requireAdmin(), the /admin layout, and logout

**Phase:** A

**What to build:** One function `requireAdmin()` that reads and verifies the cookie. Call it in the `/admin` layout and page and at the start of every admin Server Action. A logout Server Action that clears the cookie. No middleware. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] A request without a valid cookie is sent to `/admin/login`.
- [ ] A test calls an admin action without a session and it is rejected.
- [ ] The word middleware does not appear in the diff.
- [ ] The `/admin` layout is `noindex`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
