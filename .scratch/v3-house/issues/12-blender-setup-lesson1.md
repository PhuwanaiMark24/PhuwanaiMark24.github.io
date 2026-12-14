# 12: Blender 5.1+, the Blender connector, lesson L1

**Phase:** B

**What to build:** The Owner installs Blender (5.1 or newer, from blender.org) and the official Blender Lab add-on, and connects Claude. Fallback: community `mcp-for-blender`. Claude teaches lesson L1 (navigate, move, rotate, scale, names, collections) on a test file. Claude writes `docs/v3/blender-guide.md` with versions, naming rules from TECH-PLAN §2.4 and export settings. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** —

**Status:** ready-for-human

- [ ] Claude can create and name an object in the Owner's Blender.
- [ ] The guide records the Blender and add-on versions.
- [ ] The Owner can move around the scene alone.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
