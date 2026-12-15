# 25: Capability check and quality tiers

**Phase:** C

**What to build:** Pure function `tiers.ts`: WebGL, reduced motion, device memory, cores, screen, touch → `high`, `low` or `none`. `none` goes to `/story` or `/details`. `low` sets texture size, pixel ratio and turns off effects. Thresholds from DESIGN-v3. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 24

**Status:** ready-for-agent

**Decisions (2026-12-15, Owner)**
- `none` shows a short message and real links to `/details` and `/story` on `/house` itself. No redirect.
- Memory <= 2 GB or cores <= 2 gives `none` (ADR-0004). Missing values never count as bad.
- No manual switch in v3.0. Only a development-only `?tier=high|low|none` override.
- Reference phone for `low`: [[TODO: Owner phone model]] (notes only, never on the site).

- [ ] Tests for each tier and missing values.
- [ ] Reduced motion always gives `none`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
