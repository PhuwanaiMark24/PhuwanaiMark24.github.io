# 20: /room route with an empty 3D canvas

**Phase:** C

**What to build:** Add `/room` (noindex, not linked). A client-only 3D canvas (loaded without server rendering) that shows a simple stand-in room. Show the smoke-test `.glb` from ticket 14 once to prove the pipeline. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 19

**Status:** needs-triage

- [ ] `/room` has `noindex` and is in no link.
- [ ] The canvas is created and destroyed cleanly in React Strict Mode.
- [ ] The page build and `check-output.sh` still pass.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
