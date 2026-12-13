# 21: Capability check and quality tiers

**Phase:** C

**What to build:** A pure function that returns a tier (`high`, `low`, `none`) from inputs: WebGL available, reduced motion, device memory, CPU cores, screen size, touch. A small component that reads the real values in the browser and gives the tier. Tier `none` leads to the fallback (v2). Tier `low` sets smaller textures and a lower pixel ratio. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 20

**Status:** needs-triage

- [ ] The function has tests for each tier and for missing browser values.
- [ ] Reduced motion always gives `none`.
- [ ] The thresholds come from DESIGN-v3, not from guesses in code.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
