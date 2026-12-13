# 04: Admin session: env names and signed cookie helper

**Phase:** A

**What to build:** Add `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` names (no values) to `.env.example`. Write a small module that signs and verifies a session value with Node's built-in `crypto` (no new package), with an expiry. Pure functions, no cookies here. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** —

**Status:** ready-for-agent

- [ ] Signature check is constant-time and an expired or changed value is rejected.
- [ ] No secret is read at import time, so tests do not need one.
- [ ] Tests cover: valid, expired, tampered, wrong secret.
- [ ] `.env.example` has names only.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
