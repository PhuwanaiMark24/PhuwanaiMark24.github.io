# 10: Admin: list of Messages

**Phase:** A

**What to build:** `/admin` shows the Messages newest first (name, email, text, time). Read only. Static layout from `components/ui/`. Empty state and an error state. Do not show IP hashes (they are in another table anyway). Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Shows only what BRIEF §7.1 says is stored.
- [ ] Long text wraps and does not break the layout on a phone.
- [ ] Reads through `lib/db`, mocked in tests.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
