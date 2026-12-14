# 28: Chapters, stops and the two locks

**Phase:** C

**What to build:** `beats.ts` maps progress to chapter, room and time of day, and says which stops are locks (Open the door, the lamp). Scroll cannot pass a lock until its button is pressed, with fail-safes like v2's `useScrollLock`. The house map in the HUD ticks rooms and can jump to a passed room. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 27

**Status:** needs-triage

- [ ] Locks release by button and by fail-safe.
- [ ] Map is keyboard usable with `aria-current`.
- [ ] Pure functions tested.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
