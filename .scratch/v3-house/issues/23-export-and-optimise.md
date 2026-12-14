# 23: Export, optimise, size check

**Phase:** B

**What to build:** Export `house.glb` (geometry) and textures, run the optimise step (gltf-transform), put them in `public/house/`, and a script that fails if the files are over the DESIGN-v3 budget. Wire the size check into CI. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 22, 24

**Status:** needs-triage

- [ ] Sizes recorded and within budget.
- [ ] CI fails on an over-budget file (tested once).
- [ ] Low tier textures produced too.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
