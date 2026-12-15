# Blender guide (v3 "Dad's House")

Working notes for the Blender side of v3. Source of truth for naming and pipeline: `docs/v3/TECH-PLAN.md` §2. Rules for process, assets and secrets: `docs/v3/README.md`.

## 1. Versions

| Tool | Version | Notes |
|---|---|---|
| Blender | 5.3.1 | The plan needs 5.1 or newer (TECH-PLAN §2.1). |
| Blender Lab MCP add-on | 1.0.3 | Official connector. Listens on port `9876`. |
| Fallback | community `mcp-for-blender` | Only if the official connector cannot do the job (TECH-PLAN §2.1). Not installed. |

Record a new row here whenever the Owner updates Blender or the add-on.

## 2. Working folders (outside the repo)

```
D:\Projects\portfolio-assets\v3\
  blend\     .blend files, numbered copies
  exports\   raw exports before optimising
  sources\   downloaded asset packs, original photos
```

- `.blend` files, raw renders and original photos stay **outside** the repo (`docs/v3/README.md`).
- Only the optimised `.glb`, its textures and audio go in `public/house/`.
- Python scripts for repeatable steps go in `tools/blender/` (in the repo, not created yet).
- Before Claude runs a big change through the connector, the Owner saves a numbered copy of the `.blend`.
  - File name pattern for numbered copies: [[TODO: Owner to choose, for example `house_001.blend`]]

## 3. Connector

- Claude works in the Owner's open Blender through the Blender Lab add-on (port 9876). The Owner watches the screen and can press Ctrl+Z at any time.
- Start the add-on / connect from Blender: [[TODO: record the exact menu path and the Claude-side connector step the Owner used]]
- Any step that will repeat becomes a script in `tools/blender/`, run like `blender -b house.blend -P tools/blender/<script>.py` (TECH-PLAN §2.1).

## 4. Lesson L1 (done)

L1 covers: navigate the viewport, move, rotate, scale, names, collections (TECH-PLAN §2.2).

- [[TODO: key and mouse cheat sheet the Owner wants to keep, written from the Owner's own notes]]
- [[TODO: name of the test `.blend` used for L1]]

Next lessons (not done): L2 Edit mode, L3 Material and UV, L4 Bake, L5 Camera path and glTF export.

## 5. Naming rules

The web code depends on these names. Copied from TECH-PLAN §2.4. Do not rename without updating the code.

| Name | What it is |
|---|---|
| `room_city`, `room_front`, `room_foyer`, `room_living`, `room_kitchen`, `room_bath`, `room_garden`, `room_bedroom`, `room_study` | One merged mesh per area |
| `door_front`, `door_study`, `taxi`, `key`, `alarm_clock`, `mirror_glass`, `tv_screen`, `laptop_screen`, `lamp_bulb` | Objects that move or have their own effect |
| `door_balcony` | Door from the bedroom to the balcony (added in ticket 14 part 3, placeholder box like `door_study`) |
| `window_bedroom` | Wire box that fills the big bedroom window opening, next to `door_balcony` (ticket 14 part 3). Marks the place for the curtains. The web does not look it up |
| `zone_study_desk`, `zone_study_bookshelf`, `zone_study_kanban`, `zone_study_certificates` | Wire boxes that reserve a place in the study (ticket 14 part 3). No modelling. They are replaced by the real objects later. The web does not look them up |
| `hs_<name>` | Empty that marks a hotspot position and its label |
| `lr_<part>` | A part of the living room (sofa, shelf, curtain, ...). The web does not look these up by name (ticket 16). Decor props use the same prefix (see the decor table below) |
| `lr_todo_<n>` | A plain placeholder box for something personal that the Owner has not named yet (ticket 44). Custom property `todo` = `[[TODO: Owner names it]]`. Never a real item, never a story |
| `cam_path` | Curve for the camera route |
| `cam_stop_<chapter>_<name>` | Empty for a camera stop (its direction is where the camera looks) |

Decor props (the "lived in" pass, `.scratch/v3-house/decor-spec.md` section 2). The web does not look any of these up by name:

| Room | Collection | Object prefix | Done in |
|---|---|---|---|
| living | `decor_living` | `lr_` | ticket 44 (sample) |
| foyer | `decor_foyer` | `fy_` | not yet |
| kitchen | `decor_kitchen` | `kt_` | not yet |
| bath | `decor_bath` | `ba_` | not yet |
| bedroom | `decor_bedroom` | `bd_` | not yet |
| study | `decor_study` | `st_` | not yet |
| garden | `decor_garden` | `gd_` | not yet |

- Names are `<prefix><words>` in lower case with underscores, for example `lr_rug_main`, `lr_cushion_2`. A copy of the same prop gets a number (`lr_cup_1`, `lr_cup_2`), not `.001`.
- Every decor prop has the custom property `decor_level` (1 or 2) and `decor_source` (`kit:<file>` or `original`). The file for level 1 (L1) holds the props of level 1 only, the file for level 2 (L2) holds level 1 and level 2 in the same places.
- Personal things are `<prefix>todo_<n>` boxes (for the living room `lr_todo_<n>`), nothing else.

Other collections: [[TODO: the names of the older collections (`living_room`, `blockout_*`, `camera_path`) are not described in the docs yet]]

## 6. Export settings

The pipeline (TECH-PLAN §2): merge meshes per room, UV, bake with Cycles, export glTF, then optimise with `scripts/optimise-glb` (gltf-transform). The web side loads it with `meshBasicMaterial` and the baked map, so no lighting is computed in the browser.

Targets from `docs/v3/DESIGN-v3.md` (budgets):

| Item | Full tier | Reduced tier |
|---|---|---|
| `house.glb` (shape only) | ≤ 1.5 MB | same file |
| All textures | ≤ 6 MB (2048 px per room) | ≤ 2.5 MB (1024 px per room) |
| All audio | ≤ 1.5 MB | same |

Output files: `public/house/house.glb` and `public/house/textures/*.webp`.

Blender glTF exporter options (format, apply modifiers, Draco, texture handling, +Y up, and so on): [[TODO: not in the docs. Decide in ticket 14 (L5) and ticket 23, then record here]]

## 6a. Smoke test (ticket 13)

Script: `tools/blender/smoke_test.py`. Run from the repo root:

```
D:\Blender3D\blender.exe -b -P tools\blender\smoke_test.py
```

It builds a cube on a plane (joined into one mesh), one sun, one material, UV unwraps (smart project), bakes the light with Cycles into one 1024 px image, saves a numbered `.blend` copy, exports a `.glb`, and exits with code 1 if the image is black or the `.glb` is missing or has no texture on its material.

Bake time on the Owner's machine (Blender 5.3.1):

| Run | Seconds | Device | Samples | Image |
|---|---|---|---|---|
| First run (includes OptiX start-up) | 11.32 | GPU OPTIX, NVIDIA GeForce RTX 5060 Laptop GPU | 64 | 1024 px |
| Later runs (the latest is in `bake_time.json`) | 7.56 and 8.05 | same | 64 | 1024 px |

This is one tiny scene. Do not scale it up to the house by multiplying: [[TODO: measure a real room in ticket 22]].

glTF export options the script sets on purpose (all others are Blender's defaults for 5.3.1):

```
export_format = GLB
export_image_format = AUTO   (the baked PNG is embedded in the .glb)
export_yup = True
```

Not decided yet (left at Blender's default, still open for the real export): Draco or meshopt compression, apply modifiers, WebP textures, lights, cameras.

Outputs, all outside the repo:
- `D:\Projects\portfolio-assets\v3\exports\smoke\house-smoke.glb`, `smoke_bake.png`, `bake_time.json`
- `D:\Projects\portfolio-assets\v3\blend\smoke_NNN.blend` (a new number each run, never overwritten). `smoke_001` came from a failed first run (black bake). It can be deleted.

Opening the `.glb` in a glTF viewer: [[TODO: Owner checks by eye in a viewer that the texture is not black or pink]]

## 6b. Blockout sizes (Owner decision, Dec 14)

Script: `tools/blender/blockout.py`. Run from the repo root:

```
D:\Blender3D\blender.exe -b -P tools\blender\blockout.py
```

It checks names, room sizes, doors, stairs landings, walking space and sealed outer walls, then writes (outside the repo) `D:\Projects\portfolio-assets\v3\blend\house_NNN.blend` and four Workbench previews `D:\Projects\portfolio-assets\v3\exports\blockout\house_NNN_{top,front,side_cut,corner}.png`. NNN is one more than the highest number found, so nothing is overwritten. It exits with code 1 and writes nothing if a check fails.

All numbers live in its `PLAN` table and the script fails if a room is below the minimum. Plan view, metres, `(x0, x1, y0, y1)` are outer edges. "Inside" is the outer size minus the walls (0.25 m each).

| Area | Rectangle | Outer W x D | Inside W x D | Minimum asked |
|---|---|---|---|---|
| House footprint | (-10, 10, -4, 10) | 20 x 14 | 20 x 14 | 18 x 12 |
| `room_foyer` (new) | (-10, 0, -4, 0) | 10 x 4 | 9.5 x 3.5 | 4.5 x 3.5 |
| `room_living` | (-10, 0, 0, 10) | 10 x 10 | 9.5 x 9.5 | 9 x 8 |
| `room_kitchen` (kitchen) | (0, 10, -4, 3.5) | 10 x 7.5 | 9.5 x 7 | 9 x 7 |
| `room_kitchen` (back hall, the L) | (5, 10, 3.5, 10) | 5 x 6.5 | 4.5 x 6 | 4.5 x 5 |
| `room_bath` | (0, 5, 3.5, 10) | 5 x 6.5 | 4.5 x 6 | 4.5 x 5 |
| `room_bedroom` (bedroom, part 3) | (-7.75, 1.75, -2, 7) | 9.5 x 9 | 9 x 8.5 | 9 x 6 |
| `room_bedroom` (balcony, part 3) | (-7.75, 0, -4, -2) | 7.75 x 2 | | parapet 1.0 m, door `door_balcony` |
| `room_bedroom` (corridor, part 3) | (-10, 10, 7, 10) | 20 x 3 | 19.5 x 2.5 | 2.5 wide |
| Stairs (in `room_living`) | (-9.75, -8.25, 2.5, 7) | 1.5 x 4.5 | | 1.5 wide |
| Stairwell hole (no slab, no wall) | (-10, -7.75, 2.5, 7) | 2.25 x 4.5 | | |
| `room_study` (part 3) | (2, 10, -4, 7) | 8 x 11 | 7.5 x 10.5 | 6.5 x 7 |
| `room_garden` | (-14, 14, 10, 24) | 28 x 14 | 28 x 14 | 24 x 14 |
| Front yard and fence line | (-14, 14, -12, -4) | 28 x 8 | 27.5 x 7.5 | wide enough for the house |

Other numbers: wall height 3.0 m per floor, floor slab 0.2 m, first floor top at z = 3.2 m, door and opening width 1.1 m (height 2.1 m), low walls 0.6 m. Stairs: 18 steps, rise 0.178 m, run 0.25 m, 1.5 m wide. A clear 1.5 m landing sits at the bottom (y 1.0 to 2.5) and at the top (y 7.0 to 8.5, in the corridor). The foyer opens into the living room through a 2.0 m wide opening (x -6 to -4), in line with the front door at x -5. The foyer holds four unnamed plain boxes (small sofa, shoe rack, coat and hat hooks, display shelf), merged into `room_foyer`. The first floor stays inside the house footprint. The bathroom opens only to the back hall.

First floor, part 3 (Owner request, Dec 15): the corridor runs to the east end of the house and ends in a plain window in the east wall (1.2 m wide, sill 0.9 m, 1.2 m high, no frame model yet, centred in the corridor at y 8.5). You enter the study by turning right (south) from the corridor through `door_study`, in the middle of the study wall that faces the corridor (x 6.0, the wall is x 2 to 10). The door sits in two layers of wall: the study north wall (y 6.75 to 7.0) and the corridor south wall (y 7.0 to 7.25), the same way as the bedroom door. Bedroom and study are 0.25 m apart (x 1.75 to 2.0). The study south wall is the front facade of the house; its east wall is now full height (it was low) and the bedroom south wall is full height with `door_balcony` (it was low). The balcony is a slab at floor level (z 3.2) over the foyer, x -7.75 to 0, y -4 to -2, with a 1.0 m parapet on the south, west and east sides; `door_balcony` is in the middle of the balcony (x -3.875), not in the middle of the bedroom wall (x -3.0). East of it, in the same wall, is `window_bedroom`: a big opening for large curtains (modelled later in ticket 20), 2.5 m wide (x -2.9 to -0.4), from the floor up to 2.4 m, 0.42 m from the door opening and 1.9 m from the east wall. It opens onto the balcony. `window_bedroom` is a wire box that fills the opening.

Study wall zones (empty wire boxes, no modelling, heights above the study floor). Facing south from the door: ahead the desk, left (east wall) the bookshelf, right (west wall) the kanban board and the certificates:

| Zone | Rectangle (x0, x1, y0, y1) | Height |
|---|---|---|
| `zone_study_desk` (with the laptop) | (4.5, 7.5, -3.75, -2.75) | 0 to 0.75 |
| `zone_study_bookshelf` | (9.35, 9.75, -2.5, 1.0) | 0 to 2.2 |
| `zone_study_kanban` | (2.25, 2.35, -2.5, 0.5) | 0.9 to 2.4 |
| `zone_study_certificates` | (2.25, 2.35, 0.9, 2.3) | 1.2 to 2.2 |

The door wall has no zone. Each side wall is free from its last zone to the door wall: 5.75 m on the east wall and 4.45 m on the west wall (minimum asked 3 m), for more items later. The v2 names used: dark bookshelf on the left, cork board (kanban) on the right, certificate (`content/story.ts`: `certificate`).

The checks of part 3 (each has a self test that feeds it bad data): `door_study` is within 5 cm of the middle of the study wall that faces the corridor and `door_balcony` within 5 cm of the middle of the balcony (the object and the real opening that holds it, measured in the boxes), the corridor window exists with the right width, sill and height, the bedroom window is 2.5 m wide, from the floor to 2.4 m, at least 0.3 m from the door opening and from the side walls, and the `window_bedroom` marker fills it, the balcony parapet is 1.0 m high on all three sides, bedroom to study is at least one wall thickness, the study zones are in the right places and do not overlap, and the front facade rule (study south wall at y -4). One more preview is written: `house_NNN_top_first_floor.png` (the first floor from above, everything else hidden).

## 6c. Camera path (ticket 14)

Scripts: `tools/blender/camera_path.py` and `tools/blender/preview_path.py`. Run from the repo root, one after the other:

```
D:\Blender3D\blender.exe -b -P tools\blender\camera_path.py
D:\Blender3D\blender.exe -b -P tools\blender\preview_path.py
```

`camera_path.py` opens the newest `house_NNN.blend`, adds `cam_path` and the `cam_stop_<chapter>_<name>` empties (collection `camera_path`), checks everything in memory, saves the next numbered `house_NNN.blend` and writes `D:\Projects\portfolio-assets\v3\exports\path\house-path.json`. It exits with code 1 and writes nothing if a check fails. It can be run again on its own output: it removes the old path first and saves a new number.

`preview_path.py` does not save the `.blend`. It writes into `exports\path\previews\house_NNN\` (one folder per blend, nothing is deleted): one 960 x 540 image from every stop (`NN_cam_stop_CC_name.png`, NN is the order on the path), `path_top_all.png`, `path_top_ground.png`, `path_top_upstairs.png` (red line, blue dots, numbers) and `index.txt` (which number is which stop).
Chapter 2 has three stops in the foyer: `cam_stop_02_door`, `cam_stop_02_shoes` (the shoe rack, the father's shoes lined up) and `cam_stop_02_collection` (the display shelf). Both foyer stops stand 1.1 m or more from the object. After them the path goes through the 2.0 m opening into the living room, then `cam_stop_03_frames`. Chapter 2 spans 8 to 12 percent and chapter 3 spans 12 to 22 percent (Owner approved, `STORY-TIMELINE.md` section 3).

- Owner decision (Dec 14, 2026) for `cam_stop_02_collection`: the father's collection on the foyer display shelf is statues and figurines from different countries, unique and unusual pieces. The stop only looks at the display shelf. No story text is written for it.
- [[TODO: Owner lists which countries and which statues, and what Look-closer text each one gets]]
- Note for later modelling (ticket 16 or a later foyer ticket): the statues are small, simple placeholder shapes on the shelf. Original designs only, no copies of real artworks.

Path of chapters 8 to 10 (ticket 14 part 3): up the stairs, into the bedroom (`cam_stop_08_alarm`, the only chapter 8 stop: the certificate is the one in the study, Owner decision Dec 15), out of the bedroom door, east along the corridor (the end window is straight ahead), a right turn at the study door (x 6, 4 m before the end of the corridor, no walk to the end first), through `door_study`, then the study stops, ordered by place so the camera does not zig-zag: the west wall walking south, the desk group walking east, the bookshelf on the east wall, then the push into the screen.

| Stop | Progress | Position (x, y) | Looks at |
|---|---|---|---|
| `cam_stop_08_alarm` | 65.00% | (-0.6, 3.5) | the alarm clock, bedroom |
| `cam_stop_09_frame` | 71.79% | (4.6, 3.2) | the west wall in the free space after the certificates (the big frame has no zone yet) |
| `cam_stop_09_certificate` | 75.36% | (4.6, 1.6) | `zone_study_certificates`, west wall |
| `cam_stop_09_cork` | 78.93% | (4.6, -1.0) | `zone_study_kanban` (the kanban board), west wall |
| `cam_stop_09_laptop` | 82.50% | (5.8, -0.9) | the desk with the laptop |
| `cam_stop_09_notebook` | 86.07% | (6.5, -1.0) | the desk, right part |
| `cam_stop_09_lamp` | 89.64% | (7.2, -1.1) | the lamp on the desk (the look target is x 7.3, inside the desk zone x 4.5 to 7.5) |
| `cam_stop_09_bookshelf` | 93.21% | (7.8, -0.75) | `zone_study_bookshelf`, east wall |
| `cam_stop_10_screen` | 100.00% | (6.0, -2.85) | the laptop screen |

The only way back is the last step, from the bookshelf to the screen (about 2.8 m). The stop name `cork` is kept for the kanban board so the names in the code do not change. Two new checks: no stop is closer than 0.5 m to a wall, and the stops of chapters 8 to 10 keep 0.6 m (the self test feeds a stop 0.55 m from a wall).

What the checks cover: every stop name matches `cam_stop_NN_word`, chapters 01 to 10 each have a stop, progress rises along the path, the path never goes through a wall (tested every 0.1 m against the blockout meshes, floors, stair treads and the `door_*` placeholders ignored, plus a self test that a known wall is seen), the eye is 0.9 to 2.2 m above the floor (the stairs are exempt), and the camera stays over the street, the yard, the house or the garden.

Known limit: the wall check does not cover the walls beside the stairs (the stair meshes are not in the wall test), so the stair part of the path is checked by eye in the previews.

Stop positions are placeholders. The objects (fridge, laptop, ...) are not modelled yet, so each stop stands in the right room near a wall. Move an empty in Blender and the script's numbers are the starting point, not a rule. Rotation: the empty's rotation is the camera rotation and the camera looks along the empty's local minus Z (the same as a Blender camera). Each empty has custom properties `progress` (0 to 1) and `chapter`.

### Preview the path in Blender

Menu and button names below are from Blender 4.x and are not checked on 5.3.1: [[TODO: Owner confirms the steps on 5.3.1 and fixes any name that differs]]

1. Open the newest `house_NNN.blend` (File > Open).
2. In the Outliner, open the collection `camera_path`. You see `cam_path` (the curve) and the `cam_stop_*` empties.
3. Add a camera: Add > Camera. In the Object properties, set its Location and Rotation to 0.
4. With the camera selected, open the Object Constraint properties, Add Object Constraint > Follow Path, and set Target to `cam_path`. Turn on Follow Curve so the camera turns with the curve.
5. Click Animate Path on the constraint. The path is set to 1000 frames, so the timeline runs 1 to 1000.
6. Scrub the timeline. Check the camera view with Numpad 0.

The Follow Path view turns the camera along the curve. The stop directions (the look direction at each stop) are not used by it. To see a stop's view, select the empty and look through a camera copied to its position, or open the images in `previews\`. The speed along the curve may not be constant.

### JSON format (`house-path.json`)

Plain data, no code. Version 1.

| Key | Meaning |
|---|---|
| `format_version` | `1` |
| `unit` | `"metres"` |
| `coordinate_system`, `look_note`, `progress_note` | The same rules as in this section, in words |
| `source_blend` | The `.blend` the data came from |
| `path_length`, `sample_spacing` | Length of the path (m) and the distance between `path` points (0.25 m) |
| `stops[]` | One per `cam_stop_*`, in path order: `name`, `chapter` (1 to 10), `progress` (0 to 1), `position` `[x, y, z]`, `look` (unit vector `[x, y, z]`), `eye_height` (m above the floor) |
| `path[]` | The curve sampled every 0.25 m: `position`, `look` (unit vector) and `progress` |

`progress`: each stop is spread evenly inside its chapter range from `STORY-TIMELINE.md` section 3 (stop k of n in a range lo to hi is at lo + (k + 0.5) / n x (hi - lo)). The first stop of the path is 0 and the last is 1. A `path` point between two stops gets a progress on a straight line in distance between them. `look` on a `path` point is the walking direction, blended into the stop's direction within 1.5 m of the stop (less where two stops are close).

### Coordinate conversion

Blender is Z up, glTF is Y up. The JSON uses the glTF axes, the same conversion as the glTF exporter with `export_yup = True`: the JSON x is the Blender x, the JSON y is the Blender z (up), and the JSON z is minus the Blender y. A direction is converted the same way. In Three.js the numbers can be used as they are, with the same axes as the `.glb`.

## 6d. Living room (ticket 16)

Script: `tools/blender/living_room.py`. Run from the repo root:

```
D:\Blender3D\blender.exe -b -P tools\blender\living_room.py
```

It opens the newest `house_NNN.blend` and reads `exports\path\house-path.json`. It saves the next numbered `house_NNN.blend` (never overwrites) and writes Workbench previews and `clearance.txt` into `exports\living\previews\house_NNN\` (a plan view, three overviews, the open front door, and one picture from each chapter 3 and chapter 7 stop). It can run again on its own output (it removes its old `lr_*` and `hs_*` objects first). It exits with code 1 and saves nothing if a check fails.

What it changes:

- `room_living`: the two blockout boxes (sofa, TV) are taken out. Nothing else in the mesh changes (walls, stairs, the opening are checked to be identical).
- `tv_screen` (an old object): resized to the glass of the new TV and moved 4 mm in front of it.
- `door_front` (an old object): its origin moves to the hinge, the corner where the west jamb meets the foyer side face of the door, so the thickness of the door swings away from the wall. It gets the action `door_front_open`: frame 1 closed, frame 2 slid 1.2 cm along +X and turned 15 degrees, frame 24 open 90 degrees into the foyer. The closed door does not move. The closed door fills the 1.1 m opening exactly (the blockout fit), so at frame 1 it touches the jambs; the slide and the first turn free both jambs by frame 2. A run replaces any older hinge or animation.
- New collection `living_room` with the objects below. Every part is named `lr_<part>`; the five hotspots are empties named `hs_<name>`.

| Object | Source | Notes |
|---|---|---|
| `lr_sofa` | Kenney `loungeSofa`, scale 2.05, turned to face the TV | seat centre at (-4.25, 5.62), where the chapter 7 sofa stop is |
| `lr_coffee_table` | Kenney `tableCoffee`, scale 2.1 | centre (-4.25, 7.2) |
| `lr_tv_stand` | Kenney `cabinetTelevision`, scale 1.65 | holds the TV and the controller. See the note below |
| `lr_tv` | Kenney `televisionModern`, scale 1.87 | on the stand |
| `tv_screen` | original (the old plane, resized) | 1.25 x 0.69 m, flat, dark |
| `lr_shelf_1`, `lr_shelf_2`, `lr_shelf_3` | Kenney `bookcaseOpen`, scale 2.05, turned to face west | three units against the east wall, y 3.30 to 5.76 |
| `lr_frame_1`, `lr_frame_2`, `lr_frame_3`, `lr_frame_cedt` | original | empty planes (4 vertices, no picture, no text) standing on the 1.25 m board. The web puts the real photos on them |
| `lr_book` | original | hardback on the coffee table, no title |
| `lr_controller` | original | white, generic shape, no mark, no text, on the front of the stand top |
| `lr_curtain_left`, `lr_curtain_right` | original | zig-zag ribbon with a rod, on the north wall either side of the TV |
| `hs_frames`, `hs_cedt`, `hs_book`, `hs_controller`, `hs_tv` | empties | names follow the chapter 3 stop names |

Scale: Kenney pieces are about half of real size and their front faces -Y, so each one is scaled up (uniform) and turned.

Checks (all run in memory before anything is saved, each one has a self test that feeds it bad data): names follow the rule (`lr_*`, `hs_*`, TECH-PLAN names, no `Cube.001`), `tv_screen` and the five `hs_*` exist, everything is inside the room walls (x -9.75 to -0.25, y 0.25 to 9.75) and outside the stairs with their landings (x -9.75 to -8.25, y 1.0 to 8.5) and the foyer opening (x -6 to -4, y 0 to 1.0), nothing cuts through a wall, the camera path stays 0.5 m (3D distance) from every piece, the frames are single planes without a picture, the controller is white and the scene has no text object, the door hook works (closed at frame 1, open 90 degrees at frame 24, origin on the hinge), the door swing is sampled at frame 1 and then every half frame from 2 to 24 (the whole door slab, every 1 cm, read from the real animation) and must never go into the door frame walls, the other foyer walls or the foyer items, and from frame 2 on it keeps at least 1 cm from them (the result of the last run: 1.2 cm), and no old object other than the three above changed.

Path clearance: the sitting stops of chapter 7 put the camera on the sofa. Along the 4.2 m of path from 1.5 m before `cam_stop_07_sofa` to `cam_stop_07_tv` the sofa and the coffee table are exempt from the 0.5 m rule (the camera is 0.29 m from the sofa there, on purpose). Every other piece is checked along the whole path, and the sofa and table are checked everywhere else (0.95 m and 0.99 m). `clearance.txt` lists all numbers.

[[TODO: Owner decides if the TV stand (`lr_tv_stand`) stays. It is not on the ticket list; the controller stop looks at a point 0.5 m above the floor, so the controller needs a surface at that height]]
[[TODO: Owner chooses what the CEDT frame (`lr_frame_cedt`) shows and how many photo frames there are. Three is a guess]]

### Known issues (ticket 16)

- The north wall has no window, so the curtains hang on a plain wall. A window opening needs a blockout change later.
- The stops `cam_stop_03_cedt`, `cam_stop_03_tv`, `cam_stop_07_sofa` and `cam_stop_07_tv` look about 0.1 to 0.17 m off the real object (`cam_stop_03_frames` is 0.16 m off, `cam_stop_03_controller` 0.28 m). The stops are placeholders and are tuned once all rooms exist. `camera_path.py` was not changed.
- Sofa clearance exemption: along 4.2 m of path, from 1.5 m before `cam_stop_07_sofa` to `cam_stop_07_tv`, the sofa and the coffee table are exempt from the 0.5 m rule, because the camera sits on the sofa in the story. The camera is 0.29 m from the sofa there. Everywhere else both are checked.

## 6e. Living room decor sample (ticket 44)

Script: `tools/blender/living_room_decor.py`. Run from the repo root (the first command checks everything and saves nothing):

```
D:\Blender3D\blender.exe -b -P tools\blender\living_room_decor.py -- --dry-run
D:\Blender3D\blender.exe -b -P tools\blender\living_room_decor.py
D:\Blender3D\blender.exe -b -P tools\blender\living_room_decor.py -- --only-l2
```

`--only-l2` still builds and checks both levels in memory (so L2 is checked to contain L1), but saves and renders only L2. Without it both levels are saved. **The living room uses L2 (Owner decision, Dec 15).** Final run with `--only-l2`: `house_031.blend`, previews in `exports\living\decor\house_031_L2\`. (`house_028` is L1, `house_029` the first L2, `house_030` a denser try that the Owner dropped. They stay on disk.)

It finds the newest `house_NNN.blend` made by `living_room.py` (a file with `lr_sofa` and `hs_tv` and none of the decor names; this is **L0**), builds **L1** and **L2** from that same file (L2 is not built on top of L1), checks both in memory, and only then saves each as its own next numbered `house_NNN.blend` (never overwrites). Previews go to `exports\living\decor\house_NNN_L1\` and `house_NNN_L2\` with the same camera angles as ticket 16 (it calls `living_room.render_previews`), plus `clearance.txt` and `triangles.txt`. It imports `living_room.py`, `blockout.py` and does not change them.

Previews also include `01_top_path.png`: the top view with the camera path as a red line (a bevelled curve made after the file is saved, so it is not in the blend), to check the walking lane by eye.

Walking lane (Owner decision, Dec 15): along the camera path (`house-path.json`, plan view, the first floor part, without the seated window of the sofa) a strip 1.2 m wide (0.6 m each side) where no piece taller than 0.4 m may stand. Rugs and floor cushions may lie in it. The sofa exemption stays. `clearance.txt` lists the plan distance of every piece to the path. When the rule was added (round 2) these were moved out of the lane: `lr_armchair` (with `lr_rug_round` and `lr_cushion_3`, now at (-5.2, 3.9)), `lr_lamp_floor` (now at (-5.75, 2.9)) and `lr_side_table` (with `lr_lamp_table`, `lr_books_1`, `lr_todo_1`, now at the west end of the sofa, x -5.6). They are L1 pieces, so L1 changes too if it is made again.

Denser try (round 2, dropped): the Owner tried 25 more pieces for the south half (`house_030`: 54 new pieces, 4,598 triangles for the room) and found it too much, so the living room uses the original L2: 29 new pieces, 1,754 new triangles, 3,638 triangles for the room (5,000 working ceiling, 1,362 left), 5,954 for the house. The extra pieces and their builders are gone from the script.

Pieces: Kenney Furniture Kit pieces that ticket 16 did not use (nothing is downloaded) and simple original props made in the script (stacks of books, magazines, a box, cups, shoes, a round rug, `lr_todo_<n>` placeholders). The table of pieces is `PIECES` at the top of the script, the numbers of the last run are in `triangles.txt`.

Checks (in memory, before anything is saved; each new check has a self test that feeds it bad data): the ticket 16 checks and their self test (names, inside the walls, outside the stairs and the foyer opening, no wall cut, 0.5 m from the camera path with the same seated exemption for the sofa and the coffee table only, frames, controller, door hook and door swing), plus: names follow section 5 (`lr_<words>`, `lr_todo_<n>`), no brand or logo word in a name, `decor_level` 1 or 2 on every prop and the prop is in `decor_living`, no prop in the kitchen opening (x -2.5 to -0.25, y 0.95 to 2.65) or in the sweep of `door_front`, no old object changed (not even an `lr_` one), no piece taller than 0.4 m in the walking lane (self test: a tall box 0.1 m and 0.55 m from the path fails, 0.65 m, a low rug and a 0.4 m piece pass), no prop between a stop camera and its hotspot (five rays, 0.1 m apart), 0.3 m free around every `hs_*`, every L1 piece is in L2 at the same place, at most 5,000 triangles for the living room props and 25,000 for the house (working ceilings, [[TODO: re-check in tickets 22 and 23]]), no text object, the kit `License.txt` says CC0, and every kit piece used has a row in the table of section 7.

## 7. Assets and licences

- CC0 only unless the Owner approves another licence. Planned sources: Kenney and Quaternius (TECH-PLAN §2.3). Check the licence of each pack and record it for `/credits`.
- No real brand, logo or game name on any model or texture.
- Keep one low-poly style across all assets.
- The kit files stay outside the repo, in `D:\Projects\portfolio-assets\v3\sources\`. Only what is exported to `public/house/` goes in the repo.

Asset log:

| Pack | Pieces used | Source | Licence | Used in |
|---|---|---|---|---|
| Kenney Furniture Kit 2.0 (`kenney_furniture-kit`) | `loungeSofa`, `tableCoffee`, `cabinetTelevision`, `televisionModern`, `bookcaseOpen` (three times) | https://kenney.nl/assets/furniture-kit, downloaded 2026-12-14 (confirmed by the Owner) | CC0. The kit's `License.txt` says `License: (Creative Commons Zero, CC0)` with http://creativecommons.org/publicdomain/zero/1.0/. Credit is not required but the `/credits` page will name Kenney | ticket 16, living room |

Ticket 44 (decor sample) used more pieces of the same kit. The kit is the one already in `sources\` (downloaded 2026-12-14); nothing new was downloaded for ticket 44. One row per piece:

| Pack | Piece | Source | Licence | Used in |
|---|---|---|---|---|
| Kenney Furniture Kit 2.0 | `rugRectangle` | https://kenney.nl/assets/furniture-kit, downloaded 2026-12-14 | CC0 (kit `License.txt`) | ticket 44, `lr_rug_main` (L1) |
| Kenney Furniture Kit 2.0 | `pillow` | same kit, same download | CC0 | ticket 44, `lr_cushion_1` (L1) |
| Kenney Furniture Kit 2.0 | `pillowBlue` | same kit, same download | CC0 | ticket 44, `lr_cushion_2` (L1) |
| Kenney Furniture Kit 2.0 | `lampRoundFloor` | same kit, same download | CC0 | ticket 44, `lr_lamp_floor` (L1) |
| Kenney Furniture Kit 2.0 | `pottedPlant` | same kit, same download | CC0 | ticket 44, `lr_plant_1` (L1), `lr_plant_3` (L2) |
| Kenney Furniture Kit 2.0 | `sideTable` | same kit, same download | CC0 | ticket 44, `lr_side_table` (L1) |
| Kenney Furniture Kit 2.0 | `loungeChair` | same kit, same download | CC0 | ticket 44, `lr_armchair` (L1) |
| Kenney Furniture Kit 2.0 | `lampSquareTable` | same kit, same download | CC0 | ticket 44, `lr_lamp_table` (L2) |
| Kenney Furniture Kit 2.0 | `loungeSofaOttoman` | same kit, same download | CC0 | ticket 44, `lr_ottoman` (L2) |
| Kenney Furniture Kit 2.0 | `pillowLong` | same kit, same download | CC0 | ticket 44, `lr_cushion_3` (L2) |
| Kenney Furniture Kit 2.0 | `plantSmall2` | same kit, same download | CC0 | ticket 44, `lr_plant_2` (L2) |
| Kenney Furniture Kit 2.0 | `bookcaseOpenLow` | same kit, same download | CC0 | ticket 44, `lr_bookcase_low` (L2) |
| Kenney Furniture Kit 2.0 | `cardboardBoxOpen` | same kit, same download | CC0 | ticket 44, `lr_box_open` (L2) |

Original shapes (no source, made in `tools/blender/living_room.py`): book, game controller, photo frames, curtains. Original shapes made in `tools/blender/living_room_decor.py` (ticket 44): stacks of books (`lr_books_*`), magazines (`lr_magazines_*`), storage boxes (`lr_box_1`, `lr_box_2`), cups (`lr_cup_*`), shoes (`lr_shoes_*`), a round rug (`lr_rug_round`), and the placeholder boxes `lr_todo_<n>`.
