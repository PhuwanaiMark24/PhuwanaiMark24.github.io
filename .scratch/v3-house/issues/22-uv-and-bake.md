# 22: UV unwrap and bake every room

**Phase:** B

**What to build:** One script in `tools/blender/` that unwraps and bakes each room at its time of day (TECH-PLAN §4), plus two sets for the living room (afternoon, evening) and two for the study (dark, lamp on). Lesson L4. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 15, 16, 17, 18, 19, 20, 21

**Status:** ready-for-human

- [ ] Every room has its baked texture set.
- [ ] Texture sizes within budget.
- [ ] One command re-runs the whole bake.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
