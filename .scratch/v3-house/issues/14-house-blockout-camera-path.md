# 14: Blockout of the whole world and the camera path

**Phase:** B

**What to build:** Plain shapes only: street and a few city blocks, the front yard and mailbox, a two floor house (living room, kitchen, bathroom, back garden; stairs; bedroom and the secret study upstairs), the TV and sofa. Draw `cam_path` through the 11 chapters in `STORY-TIMELINE.md` with `cam_stop_*` empties. Export the path data with a script. Lesson L5. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 13

**Status:** ready-for-human

- [ ] Every room and stop exists with the names in TECH-PLAN §2.4.
- [ ] The Owner walked the path in Blender and approved the order.
- [ ] Path data exported to a JSON file the web can read.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
