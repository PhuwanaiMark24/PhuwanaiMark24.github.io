# 08: Admin login: Server Action and /admin/login

**Phase:** A

**What to build:** `useActionState` action: rate limit, password, then httpOnly secure sameSite cookie with expiry. Page from `components/ui/` and v1 tokens, `noindex`, not linked anywhere, works without JavaScript. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 04, 05, 07

**Status:** ready-for-agent

- [ ] Clear message on wrong password and on rate limit.
- [ ] Cookie flags checked in a test.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
