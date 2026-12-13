# 36: Make / the 3D room

**Phase:** E

**What to build:** `/` shows the room. Tier `none` shows v2 as today's home does. `/story` is v2. Remove `noindex` from the room. Update metadata and the share image if the Owner wants it changed. Update `check-output.sh` and `check-browser.mjs` for `/`, `/story` and the room. Keep the `/skip` redirect.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 33, 34, 28

**Status:** needs-triage

- [ ] A Visitor on a phone and on a desktop both get a working page.
- [ ] Old links to `/#...` do not 404.
- [ ] The browser script passes on `/` and `/story`.
- [ ] `/room` either redirects to `/` or is removed.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
