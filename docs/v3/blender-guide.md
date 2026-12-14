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
| `hs_<name>` | Empty that marks a hotspot position and its label |
| `cam_path` | Curve for the camera route |
| `cam_stop_<chapter>_<name>` | Empty for a camera stop (its direction is where the camera looks) |

Collections: [[TODO: collection names and structure are not defined in the docs yet]]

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
| `room_bedroom` (bedroom) | (-7.75, 1.75, 0.5, 7) | 9.5 x 6.5 | 9 x 6 | 9 x 6 |
| `room_bedroom` (corridor) | (-10, 3, 7, 10) | 13 x 3 | 12.5 x 2.5 | 2.5 wide |
| Stairs (in `room_living`) | (-9.75, -8.25, 2.5, 7) | 1.5 x 4.5 | | 1.5 wide |
| Stairwell hole (no slab, no wall) | (-10, -7.75, 2.5, 7) | 2.25 x 4.5 | | |
| `room_study` | (3, 10, 2.5, 10) | 7 x 7.5 | 6.5 x 7 | 6.5 x 7 |
| `room_garden` | (-14, 14, 10, 24) | 28 x 14 | 28 x 14 | 24 x 14 |
| Front yard and fence line | (-14, 14, -12, -4) | 28 x 8 | 27.5 x 7.5 | wide enough for the house |

Other numbers: wall height 3.0 m per floor, floor slab 0.2 m, first floor top at z = 3.2 m, door and opening width 1.1 m (height 2.1 m), low walls 0.6 m. Stairs: 18 steps, rise 0.178 m, run 0.25 m, 1.5 m wide. A clear 1.5 m landing sits at the bottom (y 1.0 to 2.5) and at the top (y 7.0 to 8.5, in the corridor). The foyer opens into the living room through a 2.0 m wide opening (x -6 to -4), in line with the front door at x -5. The foyer holds four unnamed plain boxes (small sofa, shoe rack, coat and hat hooks, display shelf), merged into `room_foyer`. The first floor stays inside the house footprint. The bathroom opens only to the back hall.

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

## 7. Assets and licences

- CC0 only unless the Owner approves another licence. Planned sources: Kenney and Quaternius (TECH-PLAN §2.3). Check the licence of each pack and record it for `/credits`.
- No real brand, logo or game name on any model or texture.
- Keep one low-poly style across all assets.
- Asset log: [[TODO: list each pack used, its source URL, licence and date, as it is added]]
