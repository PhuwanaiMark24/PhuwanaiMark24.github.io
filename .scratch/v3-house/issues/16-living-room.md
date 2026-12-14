# 16: Living room

**Phase:** B

**What to build:** Sofa, TV with `tv_screen` as a flat plane, shelf with photo frames, coffee table with the book, a white game controller, curtains. Front door as `door_front` for the open animation. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 14

**Status:** ready-for-human

- [x] Every hotspot object named `hs_*`. (`tools/blender/living_room.py` check, with a self test; five hotspots)
- [x] No game brand on the controller. (generic white shape, no text object in the scene; checked by the script and by eye in the previews)
- [x] Frames are empty planes (the web shows the real photos). (4 vertices, 1 face, no picture, normal facing the room)
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets). (not run: this diff has no web code)
- [x] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
