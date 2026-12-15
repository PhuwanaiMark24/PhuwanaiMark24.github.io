# 11: Admin: checks, Owner steps, v2.1.0

**Phase:** A

**What to build:** Extend `check-output.sh` (`/admin/login` answers with `noindex`, `/admin` shows no Messages without a cookie). `docs/RELEASE-admin.md` with Owner steps (Vercel env for Preview and Production, migration, try on Preview, then Production). The Owner tags `v2.1.0`. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 10

**Status:** done (tag `v2.1.0` is pushed to origin and points to `9a093b8`; the Owner tested login, the message list and delete on production on Dec 14, told to Claude in chat, no commit records it)

- [ ] The Owner logged in and deleted a test Message on a Preview.
- [ ] No secret value was pasted in any chat.
- [ ] CI green.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
