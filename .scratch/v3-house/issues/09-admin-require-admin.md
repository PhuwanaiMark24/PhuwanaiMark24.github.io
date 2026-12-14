# 09: requireAdmin(), /admin layout, logout

**Phase:** A

**What to build:** `requireAdmin()` reads and verifies the cookie; called in the `/admin` layout, the page, and first in every admin action. Logout action clears the cookie. No middleware. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] No session sends to `/admin/login`.
- [ ] An admin action without a session is rejected in a test.
- [ ] `/admin` is `noindex`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
