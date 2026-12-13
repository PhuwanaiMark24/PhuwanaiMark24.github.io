# 25: Hotspots as 3D shapes and as real buttons

**Phase:** C

**What to build:** Each hotspot has a soft highlight in 3D on hover or focus, **and** a real `<button>` in the page (a visually quiet list) so Tab and screen readers reach it. Names come from the `hs_` objects and labels come from `content/`. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 22, 23

**Status:** needs-triage

- [ ] Tab order is the same as the story order in STORY-TIMELINE.
- [ ] Every hotspot has an accessible name.
- [ ] Pressing the DOM button and clicking the 3D shape do the same thing.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
