# 23: Camera stops and limits as pure functions

**Phase:** C

**What to build:** `components/room/camera.ts`: the camera position and target for the start, each hotspot and the TV, the allowed look-around angles, and the easing. All numbers in one place, with tests, like `motion.ts`. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 21

**Status:** needs-triage

- [ ] Angle limits are clamped and tested (inside, at the edge, outside).
- [ ] Every hotspot has a stop and a way back.
- [ ] No number is repeated in a component.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
