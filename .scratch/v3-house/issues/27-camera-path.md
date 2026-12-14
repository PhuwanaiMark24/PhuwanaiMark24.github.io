# 27: Scroll drives the camera along the path

**Phase:** C

**What to build:** `path.ts` turns scroll progress (0 to 1) into camera position and look direction from the exported path and stops (pure, tested). A tall track with a sticky stage and ScrollTrigger like v2. Smooth damping. Mobile fov wider. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 14, 25

**Status:** needs-triage

- [ ] Tests for start, end, each stop, and between stops.
- [ ] No camera number written in a component.
- [ ] Works with touch and keyboard scrolling.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
