# 33: Fallbacks and the always-visible plain link

**Phase:** D

**What to build:** Tier `none` (no WebGL, reduced motion, a weak device) sends `/room` to `/story`. A small link to `/details` is on screen in every state of the room. Test each path (no WebGL, reduced motion, failed load).

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 21, 22

**Status:** needs-triage

- [ ] Each fallback path has a test or a documented manual check.
- [ ] The `/details` link is reachable by keyboard from the first Tab.
- [ ] Nothing in the room is only in 3D.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
