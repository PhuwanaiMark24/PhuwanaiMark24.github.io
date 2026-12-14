# 04: Admin session: env names and signed cookie helper

**Phase:** A

**What to build:** Add `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` names to `.env.example`. Sign and verify a session value with expiry using Node `crypto` (no package). Pure functions. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions first.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** —

**Status:** ready-for-agent

- [ ] Constant-time compare; expired or tampered values rejected.
- [ ] Tests: valid, expired, tampered, wrong secret.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
