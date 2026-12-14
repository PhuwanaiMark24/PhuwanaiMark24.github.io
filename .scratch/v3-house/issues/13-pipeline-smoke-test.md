# 13: Smoke test: Blender to the web in one go

**Phase:** B

**What to build:** A cube on a plane, one material, bake its light to a texture, export `.glb` plus texture with a script in `tools/blender/`, open it in a glTF viewer. Write down how long the bake took on the Owner's machine. Ticket 24 shows it on the page. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 12

**Status:** ready-for-human

- [x] `.glb` opens with the baked texture visible (not black, not pink).
- [x] Bake time recorded in the guide.
- [x] The script runs headless with `blender -b`.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [x] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
