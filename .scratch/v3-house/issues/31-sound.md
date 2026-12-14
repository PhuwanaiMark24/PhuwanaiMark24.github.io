# 31: Sound: mute button, effects, radio

**Phase:** C

**What to build:** Off by default; a mute button always visible. Door, key, engine, alarm clock, radio music. Every sound has a bracket subtitle. Files lazy-loaded only when sound is on. Licences recorded. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 26, 30

**Status:** needs-triage

- [ ] No sound before a press.
- [ ] Every file has a recorded licence.
- [ ] Muting stops everything at once.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
