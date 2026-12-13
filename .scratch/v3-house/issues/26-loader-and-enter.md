# 26: Chapter 0: loading screen and Enter

**Phase:** C

**What to build:** Black screen, the loader quote, real loading progress, then Enter with sound on or off (the press unlocks audio). Load failure or a long wait goes to the fallback. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 25

**Status:** needs-triage

- [ ] Progress comes from the loader, not a timer.
- [ ] A failed load never leaves a blank page.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
