# Spec: decor pass ("a house that looks lived in")

Status: **draft** (2026-12-14). Asked for by the Owner: the rooms are too empty. It is the house the father built himself, for himself, so it should be crowded and personal, not a new empty house. Settled with the Owner in chat on 2026-12-14 (grilling). This file does not replace `spec.md` of v3 and does not change any existing ticket.

Rules for every ticket: `docs/v3/README.md`. Naming and licences: `docs/v3/blender-guide.md` sections 5 and 7.

## 1. What we are doing

Add props to the rooms in steps, so the Owner can judge the look before we spend time on every room. **Only the living room sample is a ticket now (ticket 44).** The Owner decides the density after seeing the previews. Everything else is the backlog in section 6.

## 2. Decisions (settled)

- **Sources (allowed):** Kenney, Quaternius free packs, KayKit Furniture Bits, and OpenGameArt single pieces only when the page clearly says CC0. No Poly Haven (too realistic). Every page is checked for CC0 before a piece is used. **The sample downloads nothing new.** It uses only Kenney Furniture Kit pieces that are not used yet, plus simple original low-poly props made in the script. After the Owner judges the previews, we decide if the kit is enough or if other sources need a style test (backlog 6.1).
- **Licence:** CC0 only. CC-BY or a page without a clear licence is dropped unless the Owner approves that one piece. Every piece used has a row in the table in `blender-guide.md` section 7 (pack, piece, URL, download date, licence).
- **Levels** (counted as new decor pieces on top of the ticket 16 objects): **L0** is the newest `house_NNN` from `living_room.py` as it is (`house_027` on 2026-12-15; the first draft named `house_018`, which has the old, smaller upstairs). **L1** "someone lives here": about 10 to 15 pieces. **L2** "crowded and personal": about 25 to 40 pieces. L2 contains all of L1 (same pieces, same places), so they compare directly. **The triangle ceiling wins over the piece counts** (section 3): if 25 pieces already reach the ceiling, L2 has fewer than 25 and the ticket says so.
- **Owner decision (Dec 15, after the sample): the living room uses the original L2** (29 new pieces, 1,754 new triangles, 3,638 for the room; `house_031`). The Owner also tried a denser version with a "denser south half" (`house_030`: 54 new pieces, 4,598 room triangles) and found it too much, so it was dropped. **The other rooms follow L2 unless the Owner says otherwise. The bathroom and the secret study get their level when we reach them.** One rule stays from that try: a **walking lane**, along the camera path (plan view, without the seated window of the sofa) a strip 1.2 m wide where only pieces up to 0.4 m may stand (rugs and floor cushions may). Pieces that were in the lane were moved (`lr_armchair` with its rug and cushion, `lr_lamp_floor`, `lr_side_table` with what stands on it). The triangle ceiling still wins.
- **Father's things:** two groups. *Neutral* (says nothing about the father: boxes, plants, cushions, rugs, lamps, cups, magazines, shoes) Claude may place. *Personal* (says what he likes, does or collects: hobbies, photos, collections) is a plain placeholder box named `<prefix>todo_<n>` with `[[TODO: Owner names it]]`. Claude does not decide what the father owns and writes no story.
- **Naming:** one collection per room, `decor_<room>` (for example `decor_living`). Object prefix per room: `lr_` living, `fy_` foyer, `kt_` kitchen, `ba_` bath, `bd_` bedroom, `st_` study, `gd_` garden. Every prop has a custom property `decor_level` (1 or 2). L1 holds level 1 only, L2 holds level 1 and 2.
- **Rules that stay:** the camera path keeps 0.5 m from every piece (the sofa exemption from ticket 16 stays, 4.2 m of path); no real brand, logo or game name; `.blend` files outside the repo; no invented story. New in this pass: no prop between a stop camera and the hotspot it looks at (ray test), and 0.3 m free around every `hs_*` (no other prop inside it).
- **L1 and L2 start from the newest `house_NNN` from `living_room.py`** (a file that has the living room furniture and no decor yet; the script finds it by looking at the object names, so a decor file that comes later is never the base), so L2 is not built on top of L1. Each is saved as its own next numbered `house_NNN.blend` and has its own preview folder, with the same camera angles as the ticket 16 previews, so L0, L1 and L2 compare.

## 3. Triangle budget (measured, with a proposal for the Owner to approve)

**Where the numbers come from.**
- **From the docs (TECH-PLAN section 4, DESIGN-v3 section 5):** `house.glb` (shape only) is at most **1.5 MB**. This is itself marked "proposed, confirmed by measuring in tickets 23 and 36".
- **Not in the docs, my own measurement (2026-12-14):** the test export of `house_018.blend` (glTF, no textures, no UVs, not optimised) is 235,108 bytes for 3,960 triangles, about 59 bytes per triangle. 1.5 MB divided by 59 gives about **25,000 triangles for the whole house**. **This 25,000 is a proposal, not a TECH-PLAN number. The Owner approves it** (or changes it). It will move: UV maps add bytes (ticket 22) and gltf-transform (ticket 23) takes some away.

**Measured triangles of `house_018` (3,960 in total; the newest base `house_027` has 4,200 because the upstairs grew in ticket 14 part 3, the living room numbers are the same):**

| Part | Triangles |
|---|---|
| `room_front` | 828 |
| `room_living` (walls, floor, stairs) | 324 |
| `room_kitchen` (with the back hall) | 168 |
| `room_foyer` | 156 |
| `room_bedroom` (with the corridor) | 156 |
| `room_city` | 132 |
| `room_bath` | 84 |
| `room_study` | 84 |
| `room_garden` | 84 |
| `mailbox` 24, `door_front` 12, `door_study` 12, `taxi` 12 | 60 |
| **Structure, all rooms (without living room props)** | **2,076** |
| Living room props of ticket 16 (`lr_*` and `tv_screen`) | 1,884 |

The biggest ticket 16 pieces: the three shelves 960, the controller 228, the TV stand 154, the sofa 128, the coffee table 124. Kenney Furniture Kit: 140 pieces, median 152 triangles, most are 60 to 250, the heaviest are the washer dryer 992 and the shower 960.

**Proposed ceiling for props per room** (set from the structure above, 2,076, so the total stays under 25,000):

| Room | Ceiling | Note |
|---|---|---|
| Living | 5,000 | includes the 1,884 of ticket 16, so 3,116 are left for new decor |
| Kitchen | 4,000 | |
| Study | 4,000 | |
| Bedroom | 3,000 | |
| Bath | 2,000 | |
| Foyer | 2,000 | |
| Garden | 2,000 | |
| **Total props** | **22,000** | |
| Structure | 2,076 | |
| **Whole house** | **24,076** | 924 left of 25,000 for what the structure grows (windows, city detail) |

**Approved by the Owner on 2026-12-14 as a working ceiling, not final.** The 59 bytes per triangle was measured before UVs (ticket 22) and before optimise (ticket 23), so the ceiling must be re-checked in those tickets, and the sample (ticket 44) must report how many pieces fit under the ceiling for L1 and for L2 (simple original props cost far less than the kit median of 152 triangles).

Consequence for the sample: 3,116 new triangles at a kit median of 152 is about 20 pieces, so L2 will be made mostly of small pieces (pillows 50, plants 60 to 100, books 62, boxes 60, lamps 60 to 76, rugs 28). The script prints the real numbers and fails when the ceiling is passed.

## 4. Out of scope of ticket 44

Other rooms, new downloads, other sources, a window in the north wall, moving stops, the shared-helpers cleanup, the export and size check (ticket 23), story text. Existing tickets 15 to 21 are not changed.

## 5. Files and tools

The sample script is `tools/blender/living_room_decor.py`. It imports `render_previews` and the helper functions it needs from `living_room.py` (which is not changed), so the cameras are exactly the same. Outputs outside the repo: `D:\Projects\portfolio-assets\v3\blend\house_NNN.blend` (two files), previews in `exports\living\decor\house_NNN_L1\` and `house_NNN_L2\`, each with `clearance.txt` and `triangles.txt`.

## 6. Backlog (no tickets yet, the Owner decides after the previews)

1. **Style test of other sources** (only if the Owner says the kit is not enough): one piece of the same kind from each source in the living room, scale in metres, same Workbench view, triangle count, recolour to one palette allowed. Page by page CC0 check first. Nothing is downloaded before the Owner agrees.
2. **Decor for the other rooms**, in this order: foyer, kitchen, bath, bedroom, study, garden. Each at the level the Owner chooses after ticket 44. The study is last because it waits for the Owner's personal information (`STORY-TIMELINE.md` chapter 9). Not the same as tickets 17 to 21, which are the room models.
3. **The Owner's list of personal items** that replace the `todo` placeholders. This is the Owner's input, not code.
4. **Shared helpers cleanup:** `ASSETS_ROOT`, `log`, `fail`, `newest_blend` and the Workbench setup are repeated across `blockout.py`, `camera_path.py`, `preview_path.py`, `smoke_test.py` and `living_room.py`. Move them into one module. The "two real uses" rule is met. Do it as its own ticket so no behaviour changes by accident.
5. **Cut a window in the north wall of the living room.** The curtains hang on a plain wall now. This is a blockout change (and `blockout.py` and the walls checks) and must not happen inside ticket 44.
6. **Tune the stops that look slightly off the real objects** after all rooms exist: `cam_stop_03_cedt`, `03_tv`, `07_sofa`, `07_tv`, `03_frames`, `03_controller` (0.10 to 0.28 m off). The stops are placeholders. Edit through `camera_path.py` in that ticket only.
7. **Size check of the real `.glb`** against 25,000 triangles and 1.5 MB, in ticket 23. Also re-check the ceiling in ticket 22 (UVs add bytes).
8. **The 50-ticket cap** in `spec.md` ("cap 50 for all of v3") will be reached when the room decor tickets are created (ticket 44 is number 44, and six room tickets would reach 50). The Owner must decide before then: raise the cap, merge rooms into fewer tickets, or move some to v3.1. `spec.md` is not edited here.
9. **(d) The study south wall.** In v2 the study has 4 arched windows with a city view. The south wall is the front facade now and has no opening. Reserve the windows and cut them in a later window ticket, together with the living room north window (item 5).
10. **(e) Close the 0.25 m floor gap** between the bedroom slab and the study slab (x 1.75 to 2.0) before baking.
11. **(f) The study door sits in a double wall of 0.5 m** (the study north wall plus the corridor south wall, as the bedroom door does). Merge it into one wall when the rooms are modelled for real.
