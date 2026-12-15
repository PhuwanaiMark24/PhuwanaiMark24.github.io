# 14: Blockout of the whole world and the camera path

**Phase:** B

**What to build:** Plain shapes only: street and a few city blocks, the front yard and mailbox, a two floor house (living room, kitchen, bathroom, back garden; stairs; bedroom and the secret study upstairs), the TV and sofa. Draw `cam_path` through the 11 chapters in `STORY-TIMELINE.md` with `cam_stop_*` empties. Export the path data with a script. Lesson L5. Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 13

**Status:** done

- [x] Every room and stop exists with the names in TECH-PLAN §2.4. (`blockout.py` and `camera_path.py` check the names, with self tests; commits 7374f1c, f5688ad, f8bc1b7)
- [x] The Owner walked the path in Blender and approved the order. (Owner approved the order on Dec 15, told to Claude in chat; no commit records it)
- [x] Path data exported to a JSON file the web can read. (`camera_path.py` writes `house-path.json`; the file exists in `exports\path\` outside the repo; commit f5688ad)
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets). (not run: no web code in parts 1 to 3)
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.

## Part 3: new first floor layout (Owner request, Dec 15)

Changed in `tools/blender/blockout.py` and `tools/blender/camera_path.py` (stops and via points of chapters 8 to 10 only). `living_room.py` got one line: its name rule now accepts `door_balcony` and `zone_study_*` (Owner approved). The ground floor, wall thickness (0.25 m), wall height (3.0 m), the stairs and the stair landings are the same as before.

- The corridor runs from the top of the stairs to the east end of the house (x -10 to 10, y 7 to 10). At the far end there is a plain window in the east wall: 1.2 m wide, sill 0.9 m, 1.2 m high, no frame model.
- The study is x 2 to 10, y -4 to 7 (8 x 11 m outer, 7.5 x 10.5 m inside). Its south wall is the front facade. The only door, `door_study`, is in the middle of the north wall (x 6). The old door in the west wall is gone. The east wall is now full height (it was low).
- Four empty wire boxes reserve the wall zones, no modelling: `zone_study_desk` (straight ahead, with the laptop), `zone_study_bookshelf` (left, east wall), `zone_study_kanban` and `zone_study_certificates` (right, west wall). The door wall has no zone and each side wall keeps more than 3 m free next to it.
- The bedroom is x -7.75 to 1.75, y -2 to 7 (9.5 x 9 m). Its south wall is now full height and holds `door_balcony` (in the middle of the balcony, x -3.875) and a big window opening `window_bedroom` for large curtains (2.5 m wide, floor to 2.4 m, x -2.9 to -0.4). The balcony is x -7.75 to 0, y -4 to -2 (7.75 x 2 m), inside the house footprint, over the foyer, with a 1.0 m parapet on three sides.
- Bedroom and study are 0.25 m apart (one wall thickness).
- New checks, each with a self test that fails on purpose: `door_study` is in the middle of the study wall that faces the corridor and `door_balcony` is in the middle of the balcony (within 5 cm, object and the opening that holds it), the corridor end window exists with the right size, the `window_bedroom` opening (size, 0.3 m from the door and the walls, marker fits), the balcony parapet is 1.0 m on all three sides, bedroom to study gap, the study zones (places, free wall, no overlap), and no camera stop is closer than 0.5 m to a wall (0.6 m for chapters 8 to 10).
- Chapter 8 to 10 path (Owner decisions, Dec 15): chapter 8 has only `cam_stop_08_alarm` (the certificate is the one in the study, so `cam_stop_09_certificate` replaces `cam_stop_08_certificate`). The path goes bedroom, out to the corridor, east along the corridor, a right turn at the study door (x 6), then the study stops ordered by place: the west wall walking south (frame, certificate, kanban board), the desk group (laptop, notebook, lamp), the bookshelf, then the screen. The final table is in `docs/v3/blender-guide.md` section 6c.
