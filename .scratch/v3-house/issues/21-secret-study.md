# 21: The secret study (Owner models, learns L2 and L3)

**Phase:** B

**What to build:** Rebuild the v2 room in 3D from `public/story/rooms/` pictures: white desk with hairpin legs, laptop with `laptop_screen`, black bookshelf, the kanban board (the v2 cork board), the certificate frame (a blank plane, on the right wall next to the kanban board, moved here from the bedroom), big frame, bay window with the night city, pink alarm clock spot, lamp with `lamp_bulb`. The Owner models with Claude guiding (lessons L2 and L3); Claude may finish small details. Pick one size for the kanban board and frame (the v2 pictures disagree). The layout comes from ticket 14 part 3: the room is x 2 to 10, y -4 to 7; `door_study` is in the middle of the wall that faces the corridor (x 6), and the wall next to the door is kept free on both sides for more items later (3 m or more). Facing south from the door: the desk with the laptop straight ahead, the bookshelf on the left (east wall), the kanban board and the certificate frame on the right (west wall). The reserved places are the wire boxes `zone_study_*`. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 14

**Status:** ready-for-human

- [ ] Looks like the v2 room from the camera stop.
- [ ] The Owner modelled at least the desk, laptop and lamp himself.
- [ ] `hs_*` names set.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
