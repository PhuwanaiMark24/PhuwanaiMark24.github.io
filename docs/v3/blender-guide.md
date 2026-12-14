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
| `room_city`, `room_front`, `room_living`, `room_kitchen`, `room_bath`, `room_garden`, `room_bedroom`, `room_study` | One merged mesh per area |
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

## 7. Assets and licences

- CC0 only unless the Owner approves another licence. Planned sources: Kenney and Quaternius (TECH-PLAN §2.3). Check the licence of each pack and record it for `/credits`.
- No real brand, logo or game name on any model or texture.
- Keep one low-poly style across all assets.
- Asset log: [[TODO: list each pack used, its source URL, licence and date, as it is added]]
