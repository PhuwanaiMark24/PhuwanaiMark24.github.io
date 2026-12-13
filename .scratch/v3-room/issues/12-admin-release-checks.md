# 12: Admin: checks, Owner steps, and the v2.1.0 release

**Phase:** A

**What to build:** Extend `scripts/check-output.sh`: `/admin/login` answers and has `noindex`, `/admin` without a cookie does not show Messages. Write the Owner steps in `docs/RELEASE-admin.md`: set `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` in Vercel (Preview and Production), run the migration, try login on a Preview, then on Production. After the Owner confirms, he tags `v2.1.0`. Spec: `docs/adr/0003-admin-auth.md` (accepted 2026-12-09). Read `node_modules/next/dist/docs/` for cookies and Server Actions in Next.js 16 first.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 11

**Status:** ready-for-agent

- [ ] A real login and a real delete were tried on a Preview by the Owner.
- [ ] Secrets exist in Vercel for both environments (the Owner says yes, nobody pastes values into chat).
- [ ] `/admin` is not in any link, sitemap or the `/details` navbar.
- [ ] CI is green on the PR.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
