# 44: Living room decor sample (L1 and L2)

**Phase:** B

**What to build:** A sample of the decor pass for the living room only, so the Owner can judge how crowded the house should be. One script, `tools/blender/living_room_decor.py`, run headless (`blender.exe -b -P`). It opens the newest `house_NNN.blend` made by `living_room.py` (the one with the living room furniture; `house_027` on 2026-12-15, after the upstairs changed in ticket 14 part 3) twice, finds it the same way both times, and builds two variants, each saved as its own next numbered `house_NNN.blend` (never overwrite, never delete older files): **L1** (about 10 to 15 new pieces) and **L2** (about 25 to 40, all of L1 in the same places plus more). The triangle ceiling wins over the counts. Pieces: only Kenney Furniture Kit pieces not used yet (the kit is already in `sources\`, **download nothing**) and simple original low-poly props made in the script. Personal items (what the father likes, does or collects) are plain boxes named `lr_todo_<n>` with `[[TODO: Owner names it]]`. No story, no brand, no logo. Neutral props only: boxes, plants, cushions, rugs, lamps, cups, magazines, shoes.

Plan: `.scratch/v3-house/decor-spec.md` (decisions, triangle budget, backlog), `docs/v3/README.md` (rules), `docs/v3/blender-guide.md` sections 5, 6d and 7.

**Blocked by:** 16 (the Owner has reviewed it). The Owner approved the triangle ceilings in `decor-spec.md` section 3 (25,000 for the house and the table per room) on 2026-12-14 as a **working ceiling, not final**. The 59 bytes per triangle behind it was measured before UVs (ticket 22) and before optimise (ticket 23), so the ceiling must be re-checked in those tickets. The sample reports how many pieces fit under the ceiling for L1 and for L2 (simple original props cost far less than the kit median of 152 triangles).

**Status:** ready-for-agent

Rules for the objects:
- Names follow section 5 of the guide: collection `decor_living`, object prefix `lr_`, custom property `decor_level` 1 or 2. L1 holds level 1 only, L2 holds both. Add the prefix table to the guide.
- Stay inside `room_living` (x -9.75..-0.25, y 0.25..9.75) and outside the stairs and landings (x -9.75..-8.25, y 1.0..8.5) and the foyer opening (x -6..-4, y 0..1.0). Do not change walls, stairs, stops, or the ticket 16 objects.
- Camera path: at least 0.5 m (3D) from every piece, same seated exemption as ticket 16 (sofa and coffee table, 4.2 m of path). Report the numbers. Do not edit `camera_path.py` or move any stop.
- No prop between a stop camera and the hotspot it looks at (ray test), and 0.3 m free around every `hs_*`.
- Do not edit `living_room.py`, `blockout.py` or `camera_path.py`. Import what is needed from `living_room.py` (for example `render_previews`).

- [x] The script saves L1 and L2 as two separate numbered `house_NNN.blend`, both built from the newest `house_NNN` from `living_room.py` (L0), nothing overwritten or deleted.
- [x] Previews: `exports\living\decor\house_NNN_L1\` and `house_NNN_L2\`, with exactly the same camera angles as the ticket 16 previews (the same `render_previews`), so L0 (the base `house_NNN`), L1 and L2 compare. Each folder also has `clearance.txt` and `triangles.txt`.
- [x] Same checks as ticket 16, each with a self-test that fails on purpose: names (new rule), bounds and keep-out, no wall cut, path clearance 0.5 m, old objects unchanged, no text object, CC0 licence line of the kit read from `License.txt`. Plus the new ones: ray test (nothing between a stop and its hotspot), 0.3 m free around `hs_*`, `decor_level` present on every new prop, L2 contains every L1 piece at the same place.
- [x] The report says how many pieces fit under the living room ceiling for L1 and for L2 (pieces and triangles used, triangles left, average triangles per piece, split into kit pieces and original props).
- [x] Triangle count printed and written for each level: new decor pieces, living room props in total, and the whole house. The script fails when the living room props pass 5,000 or the house passes 25,000 (the approved ceilings). Report L0 (4,200 for `house_027`; the 3,960 of `house_018` is older, before the upstairs grew), L1 and L2.
- [x] Every new kit piece has a row in the asset table (section 7 of the guide): pack, piece, URL, download date, CC0. Original shapes are listed as originals.
- [x] No brand, logo or text on any prop. No invented story. Personal items are `lr_todo_<n>` placeholders. (The "no brand" check is a word list, so it only catches known names; the Owner still looks at the previews.)
- [x] Docs: `blender-guide.md` section 5 (prefix table and `decor_<room>` collections), section 6d or a short new section for the decor script, section 7 (licences).
- [x] The Owner compares L0, L1 and L2 from the previews and decides the density (a human step, not a script check). **Decided Dec 15: the living room uses L2 (the original one; a denser try was dropped, see round 2 below).**
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [x] Explanation (in Thai) of the script, its inputs and the idea it uses.

## Round 2 (Dec 15): denser version tried and dropped

The Owner tried a denser version for the living room (`house_030`: 54 new pieces, 4,598 triangles for the room, a "denser south half") and found it too much. **Decision: the living room uses the original L2** (29 new pieces, 1,754 new triangles, 3,638 for the room). The other rooms follow L2 unless the Owner says otherwise; the bathroom and the secret study choose their level when we get there. The 25 round 2 pieces and their builders were removed from the script. `house_030` stays on disk as a record.

What stays from round 2:

- [x] Walking lane rule: along the camera path (house-path.json, plan view, without the seated window) a lane 1.2 m wide where no piece taller than 0.4 m may stand (low rugs may). The sofa exemption stays. Self test: a tall box 0.1 m and 0.55 m from the path fails; 0.65 m, a low rug and a 0.4 m piece pass.
- [x] Moved out of the lane: `lr_armchair` (with `lr_rug_round` and `lr_cushion_3`), `lr_lamp_floor`, `lr_side_table` (with `lr_lamp_table`, `lr_books_1`, `lr_todo_1`).
- [x] Option `--only-l2` (checks both levels, saves and renders only L2) and `01_top_path.png` (the camera path as a red line in the top view).
- [x] Final L2 = `house_031.blend`, previews in `exports\living\decor\house_031_L2\`. Living room props 3,638 of 5,000 (1,362 left), house 5,954 of 25,000. All checks and self tests pass. `house_028`, `house_029` and `house_030` were not touched.
- [x] Docs: this file, `decor-spec.md`, `blender-guide.md` sections 6e and 7.
