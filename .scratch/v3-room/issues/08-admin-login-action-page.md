# 08: Admin login: Server Action and /admin/login

**Phase:** A

**What to build:** A Server Action with `useActionState` that checks the rate limit, then the password, then sets the signed httpOnly, secure, sameSite cookie with an expiry. A `/admin/login` page built from `components/ui/` and the v1 tokens (not the story layer). The page is `noindex`. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 04, 05, 07

**Status:** ready-for-agent

- [ ] A wrong password and a rate-limited try show a plain message.
- [ ] The cookie is httpOnly, secure and sameSite.
- [ ] The login page is not linked from anywhere and has `noindex`.
- [ ] Works without JavaScript (the form posts to the Server Action).
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
