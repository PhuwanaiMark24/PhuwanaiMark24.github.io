"""Ticket 44: living room decor sample (two levels, L1 and L2).

Run headless, from the repo root:
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\living_room_decor.py
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\living_room_decor.py -- --dry-run     (checks only, saves nothing)
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\living_room_decor.py -- --only-l2     (checks both, saves and renders only L2)

What it does:
  1. Finds the newest house_NNN.blend made by living_room.py (it has the living room furniture and no decor yet).
     This is L0. L1 and L2 are both built from this same file, so L2 is never built on top of L1.
  2. Adds props to a new collection decor_living. Kit pieces: Kenney Furniture Kit pieces that ticket 16 did not use
     (CC0, kept outside the repo, nothing is downloaded). Original low-poly props made here: books, magazines,
     a box, cups, shoes, a round rug and plain placeholder boxes lr_todo_<n> for the father's personal things.
     L1 holds the pieces of level 1. L2 holds level 1 and level 2, in the same places.
  3. Checks everything IN MEMORY for both levels before a file is written (ticket 16 checks plus the new ones),
     including a self test that feeds every new check bad data. A failure prints the reason and exits with code 1.
  4. Saves each level as its own next numbered house_NNN.blend (never overwrites), renders the same Workbench
     previews as ticket 16 (living_room.render_previews) and writes clearance.txt and triangles.txt next to them.

Blender is Z up. Coordinates are the blockout coordinates (metres). Only Blender's built-in Python is used.
living_room.py, blockout.py and camera_path.py are imported but not changed. Story text: none.
"""

import math
import re
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True  # do not leave a __pycache__ folder in the repo
sys.path.insert(0, str(Path(__file__).resolve().parent))
import blockout  # numbers only
import living_room as lr  # the ticket 16 helpers, checks and previews. Importing it builds nothing.

DRY_RUN = "--dry-run" in sys.argv
ONLY_L2 = "--only-l2" in sys.argv  # check both levels, but save and render only L2 (L1 code stays, L1 can still be made)
GUIDE = Path(__file__).resolve().parents[2] / "docs" / "v3" / "blender-guide.md"
DECOR_ROOT = lr.ASSETS_ROOT / "exports" / "living" / "decor"
COLLECTION = "decor_living"

LIVING_TRIANGLES_MAX = 5000  # approved working ceiling: living room props (lr_* and tv_screen)
HOUSE_TRIANGLES_MAX = 25000  # approved working ceiling: the whole house
HOTSPOT_FREE = 0.3  # nothing else within this distance of a hs_* point (m)
LANE_HALF_WIDTH = 0.6  # walking lane (Owner decision, Dec 15): 1.2 m wide along the camera path, plan view
LANE_MAX_HEIGHT = 0.4  # inside the lane only pieces up to this height (rugs, cushions on the floor) may stand
SIGHT_SPREAD = 0.1  # the view ray of a stop is also cast this far to each side of the hotspot (m)
# Keep-out areas on top of the ticket 16 ones: the opening in the east wall to the kitchen (y 1.25 to 2.35) plus 0.3 m around it
# and a clear walking strip in front of it. (x0, x1, y0, y1)
EXTRA_KEEP_OUT = {"kitchen opening": (-2.5, -0.25, 0.95, 2.65)}
BRAND_WORDS = ("logo", "brand", "nintendo", "sony", "playstation", "xbox", "sega", "lego", "ikea", "apple", "samsung",
               "nike", "adidas", "coca", "pepsi", "disney", "marvel", "pokemon")
TODO_NOTE = "[[TODO: Owner names it]]"
DECOR_NAME = re.compile(r"^lr_[a-z0-9]+(_[a-z0-9]+)*$")
TODO_NAME = re.compile(r"^lr_todo_[0-9]+$")

DECOR_COLORS = {  # base colours of the original props (kit pieces keep their own materials)
    "dc_book_a": (0.55, 0.20, 0.18),
    "dc_book_b": (0.20, 0.35, 0.50),
    "dc_book_c": (0.78, 0.65, 0.30),
    "dc_book_d": (0.30, 0.45, 0.30),
    "dc_mag_a": (0.80, 0.80, 0.78),
    "dc_mag_b": (0.62, 0.72, 0.80),
    "dc_mag_c": (0.85, 0.70, 0.62),
    "dc_box": (0.62, 0.48, 0.32),
    "dc_box_lid": (0.52, 0.40, 0.26),
    "dc_cup": (0.88, 0.88, 0.85),
    "dc_shoe_sole": (0.20, 0.20, 0.20),
    "dc_shoe_upper": (0.35, 0.28, 0.22),
    "dc_rug": (0.55, 0.40, 0.40),
    "dc_rug_edge": (0.80, 0.72, 0.60),
    "dc_todo": (0.90, 0.72, 0.25),  # placeholder yellow, so the Owner sees where a personal item goes
}


def log(message):
    print(f"[living_room_decor] {message}", flush=True)


def fail(message):
    log(f"FAIL: {message}")
    sys.exit(1)


# ---------------------------------------------------------------- original props (low poly, no brands, no text)
# Every builder makes the mesh around its own origin: bottom centre at (0, 0, 0). The object is placed afterwards.


def mats(*keys):
    return [lr.make_material(k) for k in keys]


def prop_books(name, count=3):
    """A stack of hardbacks, each a little smaller and turned. Plain covers, no titles."""
    bm = bmesh.new()
    z = 0.0
    for i in range(count):
        w, d, t = 0.24 - 0.02 * i, 0.17 - 0.01 * i, 0.035 - 0.003 * (i % 2)
        sign = 1 if i % 2 == 0 else -1
        lr.box(bm, (0.01 * sign, 0.005 * i, z + t / 2), (w, d, t), rot_z=math.radians(9 * i * sign), material=i % 4)
        z += t
    return lr.new_object(name, bm, (0, 0, 0), mats("dc_book_a", "dc_book_b", "dc_book_c", "dc_book_d"))


def prop_magazines(name, count=3):
    """A loose pile of thin magazines, fanned out. Blank covers."""
    bm = bmesh.new()
    for i in range(count):
        lr.box(bm, (0.012 * i, 0.004 * i, 0.003 + 0.0065 * i), (0.30, 0.21, 0.006), rot_z=math.radians(8 * i), material=i % 3)
    return lr.new_object(name, bm, (0, 0, 0), mats("dc_mag_a", "dc_mag_b", "dc_mag_c"))


def prop_box(name, size=(0.5, 0.4, 0.35)):
    """A storage box with a lid."""
    bm = bmesh.new()
    w, d, h = size
    lr.box(bm, (0, 0, (h - 0.04) / 2), (w, d, h - 0.04), material=0)
    lr.box(bm, (0, 0, h - 0.02), (w + 0.02, d + 0.02, 0.04), material=1)
    return lr.new_object(name, bm, (0, 0, 0), mats("dc_box", "dc_box_lid"))


def prop_cup(name):
    """A plain cup with a handle."""
    bm = bmesh.new()
    lr.cylinder(bm, (0, 0, 0.045), 0.04, 0.09, material=0, segments=8)
    lr.box(bm, (0.052, 0, 0.05), (0.025, 0.012, 0.05), material=0)
    return lr.new_object(name, bm, (0, 0, 0), mats("dc_cup"))


def prop_shoes(name):
    """One pair of plain shoes: sole, upper and toe cap for each."""
    bm = bmesh.new()
    for x in (-0.07, 0.07):
        lr.box(bm, (x, 0, 0.0125), (0.10, 0.27, 0.025), material=0)  # sole
        lr.box(bm, (x, -0.04, 0.055), (0.09, 0.16, 0.06), material=1)  # upper
        lr.box(bm, (x, 0.07, 0.045), (0.085, 0.09, 0.04), material=1)  # toe cap
    return lr.new_object(name, bm, (0, 0, 0), mats("dc_shoe_sole", "dc_shoe_upper"))


def prop_rug_round(name, radius=0.8):
    """A round rug: a flat disc with a lighter edge ring (two stacked discs)."""
    bm = bmesh.new()
    lr.cylinder(bm, (0, 0, 0.005), radius, 0.01, material=1, segments=12)
    lr.cylinder(bm, (0, 0, 0.007), radius * 0.72, 0.014, material=0, segments=12)
    return lr.new_object(name, bm, (0, 0, 0), mats("dc_rug", "dc_rug_edge"))


def prop_todo(name, size=(0.3, 0.22, 0.2)):
    """A plain box that stands for something personal. The Owner names it later."""
    bm = bmesh.new()
    lr.box(bm, (0, 0, size[2] / 2), size, material=0)
    obj = lr.new_object(name, bm, (0, 0, 0), mats("dc_todo"))
    obj["todo"] = TODO_NOTE
    return obj


# ---------------------------------------------------------------- the plan of the decor (metres)
# kit(...): a Kenney piece. orig(...): a prop made above. z is the bottom of the piece. on=(host,) puts it on the highest
# surface of an object under (x, y); on=(host, k) puts it on the k-th board counting from the bottom (the shelves).
# The kit front faces -Y. A turn of r degrees about Z makes it face (sin r, -cos r): 180 faces +Y, 90 faces +X.


def kit(name, level, file, scale, rot, x, y, z=0.0, on=None):
    return {"name": name, "level": level, "kind": "kit", "file": file, "scale": scale, "rot": rot, "x": x, "y": y, "z": z, "on": on}


def orig(name, level, builder, x, y, z=0.0, rot=0.0, on=None, **kwargs):
    return {"name": name, "level": level, "kind": "orig", "builder": builder, "rot": rot, "x": x, "y": y, "z": z, "on": on, "kwargs": kwargs}


SIDE_X = -5.6  # side table at the west end of the sofa, with what stands on it
ARM_X, ARM_Y, ARM_ROT = -5.2, 3.9, 140  # armchair and its round rug on the island south-west of the sofa, turned to face north-east

PIECES = [
    # ---- level 1: someone lives here
    kit("lr_rug_main", 1, "rugRectangle", 1.8, 0, -4.25, 6.85, 0.004),
    kit("lr_cushion_1", 1, "pillow", 1.8, 180, -5.0, 5.5, on=("lr_sofa",)),
    kit("lr_cushion_2", 1, "pillowBlue", 1.8, 180, -3.55, 5.5, on=("lr_sofa",)),
    kit("lr_lamp_floor", 1, "lampRoundFloor", 1.75, 0, -5.75, 2.9),  # moved out of the walking lane (was -5.85, 5.45)
    kit("lr_plant_1", 1, "pottedPlant", 2.0, 0, -0.85, 9.3),
    kit("lr_side_table", 1, "sideTable", 1.4, 90, SIDE_X, 5.6),  # moved to the west end of the sofa (was x -2.95, next to the east lane)
    kit("lr_armchair", 1, "loungeChair", 1.7, ARM_ROT, ARM_X, ARM_Y),  # moved out of the walking lane (was -6.6, 6.6 turned 110)
    orig("lr_magazines_1", 1, prop_magazines, -4.75, 6.95, rot=12, on=("lr_coffee_table",)),
    orig("lr_books_1", 1, prop_books, SIDE_X, 5.65, rot=80, on=("lr_side_table",), count=3),
    orig("lr_box_1", 1, prop_box, -0.7, 7.2, rot=0, size=(0.5, 0.4, 0.35)),
    orig("lr_shoes_1", 1, prop_shoes, -7.0, 0.55, rot=-15),
    orig("lr_todo_1", 1, prop_todo, SIDE_X, 5.35, on=("lr_side_table",), size=(0.22, 0.16, 0.14)),
    # ---- level 2: crowded and personal (everything above stays where it is)
    kit("lr_lamp_table", 2, "lampSquareTable", 1.5, 0, SIDE_X, 5.88, on=("lr_side_table",)),
    orig("lr_rug_round", 2, prop_rug_round, ARM_X, ARM_Y, z=0.004),
    kit("lr_ottoman", 2, "loungeSofaOttoman", 1.4, 0, -5.7, 7.4),
    # on the seat of the chair (z 0.39), 0.1 m behind its centre: the chair back starts 0.2 m behind the centre
    kit("lr_cushion_3", 2, "pillowLong", 1.6, ARM_ROT, ARM_X - 0.1 * math.sin(math.radians(ARM_ROT)), ARM_Y + 0.1 * math.cos(math.radians(ARM_ROT)), on=("lr_armchair",)),
    orig("lr_cup_1", 2, prop_cup, -3.85, 6.95, on=("lr_coffee_table",)),
    orig("lr_cup_2", 2, prop_cup, -3.75, 7.45, on=("lr_coffee_table",)),
    orig("lr_books_2", 2, prop_books, -0.5, 3.6, rot=90, on=("lr_shelf_1", 0), count=4),
    orig("lr_books_3", 2, prop_books, -0.5, 4.5, rot=90, on=("lr_shelf_2", 1), count=3),
    kit("lr_plant_2", 2, "plantSmall2", 2.0, 0, -0.5, 4.7, on=("lr_shelf_2", 2)),
    kit("lr_plant_3", 2, "pottedPlant", 1.8, 0, -9.2, 9.2),
    kit("lr_bookcase_low", 2, "bookcaseOpenLow", 1.6, 0, -3.0, 9.54),
    orig("lr_box_2", 2, prop_box, -0.7, 7.2, on=("lr_box_1",), size=(0.4, 0.3, 0.25)),
    kit("lr_box_open", 2, "cardboardBoxOpen", 1.3, 20, -0.75, 8.3),
    orig("lr_shoes_2", 2, prop_shoes, -7.5, 0.5, rot=10),
    orig("lr_todo_2", 2, prop_todo, -0.5, 5.35, on=("lr_shelf_3", 1), size=(0.25, 0.2, 0.18)),
    orig("lr_todo_3", 2, prop_todo, -8.3, 9.35, size=(0.5, 0.4, 0.45)),
    orig("lr_magazines_2", 2, prop_magazines, -7.3, 7.7, rot=-25),
]


# ---------------------------------------------------------------- build
# (checks are further down: every check takes plain data and returns a list of problems)


def import_kit_joined(kit_name):
    """Import one kit .glb as ONE mesh object (a piece with two meshes, like the potted plant, is joined), detached from any parent."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(lr.KIT_DIR / f"{kit_name}.glb"))
    new_names = [o.name for o in bpy.data.objects if o not in before]
    meshes = [bpy.data.objects[n] for n in new_names if bpy.data.objects[n].type == "MESH"]
    if not meshes:
        fail(f"kit piece {kit_name}: no mesh found")
    obj = meshes[0]
    if len(meshes) > 1:  # join() deletes the other mesh objects, so only names are kept from here on
        bpy.ops.object.select_all(action="DESELECT")
        for o in meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()
    world = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = world
    for n in new_names:  # the empties of the import
        other = bpy.data.objects.get(n)
        if other is not None and other is not obj:
            bpy.data.objects.remove(other, do_unlink=True)
    return obj


def surface_levels(host, x, y):
    """The heights (ascending) of every upward facing surface of an object under (x, y): the boards of a shelf, a seat."""
    tree = lr.build_bvh(host)
    z0, found = 3.0, []
    while True:
        hit = tree.ray_cast(Vector((x, y, z0)), Vector((0, 0, -1)))
        if hit[0] is None:
            break
        if hit[1].z > 0.5:
            found.append(hit[0].z)
        z0 = hit[0].z - 0.001
    return sorted(found)


def triangles(obj):
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


def open_base(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    lr._MATERIALS.clear()  # the cache points at materials of the file that was open before
    lr.COLORS.update(DECOR_COLORS)


def find_base():
    """The newest house_NNN.blend that living_room.py made: it has lr_sofa and hs_tv and no decor (no lr_ name from PIECES)."""
    decor_names = {p["name"] for p in PIECES}
    numbers = sorted((int(p.name[6:9]) for p in lr.BLEND_DIR.glob("house_[0-9][0-9][0-9].blend")), reverse=True)
    for number in numbers:
        path = lr.BLEND_DIR / f"house_{number:03d}.blend"
        with bpy.data.libraries.load(str(path)) as (src, _dst):
            names = set(src.objects)
        if "lr_sofa" in names and "hs_tv" in names and not (names & decor_names):
            return path
    fail(f"no house_NNN.blend in {lr.BLEND_DIR} was made by living_room.py (a file with lr_sofa and hs_tv and no decor)")


def next_number():
    highest = 0
    for path in lr.BLEND_DIR.glob("house_[0-9][0-9][0-9]*"):
        highest = max(highest, int(path.name[6:9]))
    return highest + 1


def build_level(level, base_path, path_data):
    """Open the base, add the pieces up to `level`, run every check. Returns a dict with the numbers and the problems."""
    open_base(base_path)
    scene = bpy.context.scene
    path_points, path_stops = path_data
    for stop_name, (position, _look, _progress) in path_stops.items():  # the JSON must describe this blend
        empty = bpy.data.objects.get(stop_name)
        if empty is None or (empty.location - position).length > 0.01:
            fail(f"{lr.PATH_JSON.name} does not match {base_path.name} at {stop_name}. Run camera_path.py again")
    for name in ("room_living", "tv_screen", "door_front", *lr.HOTSPOTS, "lr_sofa", "lr_coffee_table"):
        if name not in bpy.data.objects:
            fail(f"{name} is missing from {base_path.name}")
    if COLLECTION in bpy.data.collections:
        fail(f"{base_path.name} already has a collection {COLLECTION}: it is not an L0 file")

    before = {o.name: lr.fingerprint(o) for o in bpy.data.objects}
    old_names = set(before)
    old_living_tris = sum(triangles(o) for o in bpy.data.objects if o.type == "MESH" and (o.name.startswith("lr_") or o.name == "tv_screen"))
    old_house_tris = sum(triangles(o) for o in bpy.data.objects if o.type == "MESH")
    door = bpy.data.objects["door_front"]
    door_bounds_before = lr.rounded(tuple(lr.world_bbox(door)[0]) + tuple(lr.world_bbox(door)[1]))

    collection = bpy.data.collections.new(COLLECTION)
    scene.collection.children.link(collection)
    pieces, meta = {}, {}
    for spec in PIECES:
        if spec["level"] > level:
            continue
        z = spec["z"]
        if spec["on"] is not None:
            host = bpy.data.objects[spec["on"][0]]
            surfaces = surface_levels(host, spec["x"], spec["y"])
            if not surfaces:
                fail(f"{spec['name']}: nothing to stand on under ({spec['x']}, {spec['y']}) in {host.name}")
            z = surfaces[-1] if len(spec["on"]) == 1 else surfaces[spec["on"][1]]
        if spec["kind"] == "kit":
            obj = import_kit_joined(spec["file"])
            lr.unify_kit_materials(obj)
            lr.place(obj, spec["name"], spec["scale"], spec["rot"], spec["x"], spec["y"], z)
            source = f"kit:{spec['file']}"
        else:
            obj = spec["builder"](spec["name"], **spec["kwargs"])
            obj.location = (spec["x"], spec["y"], z)
            obj.rotation_euler.z = math.radians(spec["rot"])
            source = "original"
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        collection.objects.link(obj)
        obj["decor_level"] = spec["level"]
        obj["decor_source"] = source
        bpy.context.view_layer.update()  # matrix_world is stale until now, and the next piece may stand on this one
        pieces[spec["name"]] = obj
        meta[spec["name"]] = {"source": source, "level": spec["level"], "kit_file": spec.get("file")}

    problems = []
    names = [o.name for o in bpy.data.objects]
    old_lr = [n for n in old_names if n.startswith("lr_")]
    required = ["tv_screen", "door_front", *lr.HOTSPOTS, *old_lr, *pieces]
    problems += lr.check_names(names, required)
    problems += check_decor_names(list(pieces))
    problems += check_brand_words(names + [m.name for o in pieces.values() for m in o.data.materials if m])
    rows = {n: {"level": o.get("decor_level"), "collection": o.users_collection[0].name if o.users_collection else None} for n, o in pieces.items()}
    problems += check_decor_props(rows, level)

    boxes = {n: lr.world_bbox(o) for n, o in pieces.items()}
    problems += lr.check_bounds(boxes)
    problems += check_extra_keep_out(boxes, EXTRA_KEEP_OUT)

    wall_tree = lr.build_bvh(bpy.data.objects["room_living"], walls_only=True)
    trees = {n: lr.build_bvh(o) for n, o in pieces.items()}
    problems += lr.check_walls(trees, wall_tree)

    samples, window = lr.path_samples(path_points, path_stops)
    clearance_problems, clearance_rows = lr.check_clearance(samples, trees)
    problems += clearance_problems
    if not any(s[1] for s in samples):
        problems.append("no path sample lies inside the seated window (the exemption would be empty)")

    flat = {n: lr.flat_bvh(o) for n, o in pieces.items()}
    lane = lane_points(samples)
    lane_rows = lane_distances({n: flat[n] for n in pieces}, lane)
    heights = {n: boxes[n][1].z - boxes[n][0].z for n in pieces}
    problems += check_lane(lane_rows, heights)

    hotspots ={n: bpy.data.objects[n].location.copy() for n in lr.HOTSPOTS}
    stop_positions = {n: path_stops[n][0] for n in lr.STOP_TO_HOTSPOT if n in path_stops}
    problems += check_sightlines(lr.STOP_TO_HOTSPOT, stop_positions, hotspots, trees)
    problems += check_hotspot_free(hotspots, trees)

    # old objects: the ticket 16 checks again, on the old objects
    frames = [bpy.data.objects[n] for n in ("lr_frame_1", "lr_frame_2", "lr_frame_3", "lr_frame_cedt")]
    planes = {}
    for f in frames:
        has_image = any(n.type == "TEX_IMAGE" for m in f.data.materials if m and m.node_tree for n in m.node_tree.nodes)
        planes[f.name] = (len(f.data.vertices), len(f.data.polygons), f.data.polygons[0].normal.x, has_image)
    problems += lr.check_planes(planes)
    controller = bpy.data.objects["lr_controller"]
    has_text = any(o.type == "FONT" for o in bpy.data.objects)
    problems += lr.check_controller(tuple(controller.data.materials[0].diffuse_color)[:3], has_text, len(controller.data.vertices))
    problems += check_no_text(has_text)
    closed_angle, open_angle = lr.door_angles(door)
    door_bounds_after = lr.rounded(tuple(lr.world_bbox(door)[0]) + tuple(lr.world_bbox(door)[1]))
    hinge_min_x = min(v.co.x for v in door.data.vertices)
    problems += lr.check_door(closed_angle, open_angle, hinge_min_x, door_bounds_after, door_bounds_before)
    sweep_frames = list(range(1, 25))
    sweep = lr.door_sweep_points(door, sweep_frames)
    sweep_problems, _door_clearance = lr.check_door_sweep(sweep, lr.door_obstacles())
    problems += sweep_problems
    all_points = [p for pts in sweep.values() for p in pts]
    swing_zone = (min(p[0] for p in all_points), max(p[0] for p in all_points), min(p[1] for p in all_points), max(p[1] for p in all_points))
    problems += check_door_swing(boxes, swing_zone)

    after = {n: lr.fingerprint(bpy.data.objects[n]) for n in before if n in bpy.data.objects}
    problems += check_old_unchanged(before, after)

    # triangles and licences
    tri = {n: triangles(o) for n, o in pieces.items()}
    living_tris = old_living_tris + sum(tri.values())
    house_tris = old_house_tris + sum(tri.values())
    problems += check_triangles(living_tris, house_tris)
    licence = (lr.KIT_ROOT / "License.txt").read_text(encoding="utf-8", errors="replace")
    problems += check_licence(licence)
    kit_files = sorted({m["kit_file"] for m in meta.values() if m["kit_file"]})
    problems += check_licence_table(kit_files, GUIDE.read_text(encoding="utf-8"))

    plan_rows = {}
    for n, tree in flat.items():
        best = 99.0
        for point, _seated in samples:
            if point.z > blockout.WALL_H:
                continue
            hit = tree.find_nearest(Vector((point.x, point.y, 0.0)))
            if hit[0] is not None:
                best = min(best, hit[3])
        plan_rows[n] = best

    return {
        "level": level, "problems": problems, "pieces": pieces, "meta": meta, "tri": tri,
        "fingerprints": {n: lr.fingerprint(o) for n, o in pieces.items()},
        "old_living_tris": old_living_tris, "old_house_tris": old_house_tris, "living_tris": living_tris, "house_tris": house_tris,
        "clearance_rows": clearance_rows, "plan_rows": plan_rows, "lane_rows": lane_rows, "heights": heights, "samples": samples, "window": window,
        "hotspots": hotspots, "stop_positions": stop_positions, "trees": trees, "path_stops": path_stops,
        "licence_files": kit_files,
    }


# ---------------------------------------------------------------- checks (plain data in, list of problems out)


def check_decor_names(names):
    """New rule for decor: lr_<words> in lower case, a personal placeholder is exactly lr_todo_<number>."""
    problems = []
    for n in names:
        if not DECOR_NAME.match(n):
            problems.append(f"decor name {n!r} is not lr_<words> in lower case")
        elif "todo" in n.split("_")[1:] and not TODO_NAME.match(n):
            problems.append(f"placeholder {n!r} must be named lr_todo_<number>")
    return problems


def check_brand_words(names):
    """No real brand or logo in any object or material name. A word list, so it can only catch the known ones."""
    problems = []
    for n in names:
        low = n.lower()
        for word in BRAND_WORDS:
            if word in re.split(r"[^a-z0-9]+", low):
                problems.append(f"the name {n!r} contains the brand or logo word {word!r}")
    return problems


def check_decor_props(rows, file_level):
    """rows: name -> {level, collection}. Every new prop has decor_level 1 or 2 (not above the level of this file) and sits in decor_living."""
    problems = []
    for name, row in rows.items():
        level = row["level"]
        if level not in (1, 2):
            problems.append(f"{name} has no decor_level 1 or 2 (it is {level!r})")
        elif level > file_level:
            problems.append(f"{name} has decor_level {level}, but this file is level {file_level}")
        if row["collection"] != COLLECTION:
            problems.append(f"{name} is not in the collection {COLLECTION}")
    return problems


def check_extra_keep_out(boxes, rects):
    problems = []
    for name, (lo, hi) in boxes.items():
        for label, (x0, x1, y0, y1) in rects.items():
            if min(hi.x, x1) - max(lo.x, x0) > 1e-6 and min(hi.y, y1) - max(lo.y, y0) > 1e-6:
                problems.append(f"{name} stands in the keep-out area '{label}'")
    return problems


def check_door_swing(boxes, zone):
    """No prop in the plan rectangle the front door sweeps (x0, x1, y0, y1)."""
    x0, x1, y0, y1 = zone
    return [
        f"{name} is inside the swing area of door_front"
        for name, (lo, hi) in boxes.items()
        if min(hi.x, x1) - max(lo.x, x0) > 1e-6 and min(hi.y, y1) - max(lo.y, y0) > 1e-6
    ]


def check_old_unchanged(before, after):
    """Every object that was in the base must still be there and look exactly the same (no exemption, not even lr_*)."""
    problems = []
    for name, fp in before.items():
        if name not in after:
            problems.append(f"old object {name} is gone")
        elif after[name] != fp:
            problems.append(f"old object {name} changed")
    return problems


def check_sightlines(stop_to_hotspot, stop_positions, hotspots, trees, spread=SIGHT_SPREAD):
    """Nothing between a stop camera and the hotspot it looks at. Five rays: at the hotspot and `spread` m beside it."""
    problems = []
    for stop_name, hs_name in stop_to_hotspot.items():
        if stop_name not in stop_positions or hs_name not in hotspots:
            continue
        origin, target = stop_positions[stop_name], hotspots[hs_name]
        direction = (target - origin).normalized()
        side = direction.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
        up = direction.cross(side).normalized()
        for offset in (Vector((0, 0, 0)), side * spread, -side * spread, up * spread, -up * spread):
            point = target + offset
            distance = (point - origin).length - 0.01
            ray = (point - origin).normalized()
            for name, tree in trees.items():
                if tree.ray_cast(origin, ray, distance)[0] is not None:
                    problems.append(f"{name} is between {stop_name} and {hs_name}")
                    break
            else:
                continue
            break
    return problems


def check_hotspot_free(hotspots, trees, limit=HOTSPOT_FREE):
    problems = []
    for hs_name, point in hotspots.items():
        for name, tree in trees.items():
            hit = tree.find_nearest(point)
            if hit[0] is not None and hit[3] < limit - 1e-9:
                problems.append(f"{name} is only {hit[3]:.2f} m from {hs_name} (minimum {limit} m)")
    return problems


def lane_points(samples):
    """The path samples that make the walking lane: first floor samples (not over the stairs above the wall height),
    without the seated window (the camera sits on the sofa there, the sofa exemption stays)."""
    return [p for p, seated in samples if not seated and p.z <= blockout.WALL_H]


def lane_distances(flat_trees, points):
    """name -> the smallest plan distance (m) from the footprint of the piece to the lane line."""
    rows = {}
    for name, tree in flat_trees.items():
        best = 99.0
        for p in points:
            hit = tree.find_nearest(Vector((p.x, p.y, 0.0)))
            if hit[0] is not None and hit[3] < best:
                best = hit[3]
        rows[name] = best
    return rows


def check_lane(lane_rows, heights, half_width=LANE_HALF_WIDTH, max_height=LANE_MAX_HEIGHT):
    """Walking lane: along the camera path (plan view) a strip 2 x half_width wide where no piece taller than max_height stands.
    Low pieces (rugs, floor cushions) may lie in it. lane_rows: name -> plan distance to the path. heights: name -> height."""
    problems = []
    for name, distance in lane_rows.items():
        if heights[name] > max_height + 1e-6 and distance < half_width - 1e-9:
            problems.append(f"{name} ({heights[name]:.2f} m tall) stands in the walking lane: {distance:.2f} m from the path, "
                            f"the lane is {half_width} m each side and holds only pieces up to {max_height} m")
    return problems


def check_l2_has_l1(l1, l2):
    """l1, l2: name -> fingerprint. L2 contains every L1 piece at the same place, with the same shape."""
    problems = []
    for name, fp in l1.items():
        if name not in l2:
            problems.append(f"L2 does not contain the L1 piece {name}")
        elif l2[name] != fp:
            problems.append(f"the L1 piece {name} is not in the same place or shape in L2")
    return problems


def check_triangles(living, house, living_max=LIVING_TRIANGLES_MAX, house_max=HOUSE_TRIANGLES_MAX):
    problems = []
    if living > living_max:
        problems.append(f"the living room props have {living} triangles (ceiling {living_max})")
    if house > house_max:
        problems.append(f"the house has {house} triangles (ceiling {house_max})")
    return problems


def check_no_text(has_text):
    return ["the scene has a text object (no logo or text allowed)"] if has_text else []


def check_licence(text):
    if "Creative Commons Zero, CC0" not in text:
        return ["License.txt of the kit does not say 'Creative Commons Zero, CC0'. Only CC0 pieces are allowed"]
    return []


def check_licence_table(kit_files, guide_text):
    """Every kit piece used has a row in the asset table of section 7 of the guide (the file name in backticks)."""
    marker = "## 7. Assets and licences"
    section = guide_text.split(marker, 1)[1] if marker in guide_text else ""
    return [f"kit piece {f} has no row in the asset table (section 7 of blender-guide.md)" for f in kit_files if f"`{f}`" not in section]


# ---------------------------------------------------------------- self test


def self_test(wall_tree):
    """Each NEW check must complain about bad data and accept good data. The ticket 16 checks run their own self test."""
    log("self test: ticket 16 checks")
    lr.self_test(wall_tree)
    log("self test: the new checks must complain about deliberately bad data")
    bad = []

    def expect_problem(label, problems):
        if not problems:
            bad.append(label)

    def expect_ok(label, problems):
        if problems:
            bad.append(f"{label} (it complained about good data: {problems})")

    expect_problem("check_decor_names (Cube.001)", check_decor_names(["Cube.001"]))
    expect_problem("check_decor_names (upper case)", check_decor_names(["lr_Rug"]))
    expect_problem("check_decor_names (other prefix)", check_decor_names(["fy_rug"]))
    expect_problem("check_decor_names (todo without a number)", check_decor_names(["lr_todo_box"]))
    expect_ok("check_decor_names (good)", check_decor_names(["lr_rug_main", "lr_todo_2"]))
    expect_problem("check_brand_words (a brand)", check_brand_words(["lr_ikea_shelf"]))
    expect_ok("check_brand_words (good)", check_brand_words(["lr_cup_1", "wood"]))
    expect_problem("check_decor_props (no level)", check_decor_props({"lr_a": {"level": None, "collection": COLLECTION}}, 2))
    expect_problem("check_decor_props (level 3)", check_decor_props({"lr_a": {"level": 3, "collection": COLLECTION}}, 2))
    expect_problem("check_decor_props (level 2 in an L1 file)", check_decor_props({"lr_a": {"level": 2, "collection": COLLECTION}}, 1))
    expect_problem("check_decor_props (wrong collection)", check_decor_props({"lr_a": {"level": 1, "collection": "living_room"}}, 1))
    expect_ok("check_decor_props (good)", check_decor_props({"lr_a": {"level": 2, "collection": COLLECTION}}, 2))
    in_kitchen = {"x": (Vector((-1.5, 1.4, 0)), Vector((-1.0, 1.9, 1)))}
    expect_problem("check_extra_keep_out (kitchen opening)", check_extra_keep_out(in_kitchen, EXTRA_KEEP_OUT))
    expect_ok("check_extra_keep_out (good)", check_extra_keep_out({"x": (Vector((-3, 4, 0)), Vector((-2, 5, 1)))}, EXTRA_KEEP_OUT))
    zone = (-6.0, -4.0, -4.0, -2.0)
    expect_problem("check_door_swing (inside)", check_door_swing({"x": (Vector((-5, -3, 0)), Vector((-4.5, -2.5, 1)))}, zone))
    expect_ok("check_door_swing (good)", check_door_swing({"x": (Vector((-3, 4, 0)), Vector((-2, 5, 1)))}, zone))
    expect_problem("check_old_unchanged (changed, even an lr_ object)", check_old_unchanged({"lr_sofa": "a"}, {"lr_sofa": "b"}))
    expect_problem("check_old_unchanged (gone)", check_old_unchanged({"room_living": "a"}, {}))
    expect_ok("check_old_unchanged (good)", check_old_unchanged({"lr_sofa": "a"}, {"lr_sofa": "a"}))

    # a box between the stop and the hotspot, and a box beside the view line
    def box_tree(centre, size):
        mesh = bpy.data.meshes.new("selftest_sight")
        bm = bmesh.new()
        lr.box(bm, centre, size)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new("selftest_sight", mesh)
        tree = lr.build_bvh(obj)
        bpy.data.objects.remove(obj)
        bpy.data.meshes.remove(mesh)
        return tree

    stop, hs = {"s": Vector((0, 0, 1.6))}, {"h": Vector((0, 4, 0.5))}
    between = {"lr_x": box_tree((0, 2, 1.0), (0.3, 0.3, 0.3))}
    beside = {"lr_x": box_tree((1.5, 2, 1.0), (0.3, 0.3, 0.3))}
    expect_problem("check_sightlines (a box between)", check_sightlines({"s": "h"}, stop, hs, between))
    expect_ok("check_sightlines (a box beside)", check_sightlines({"s": "h"}, stop, hs, beside))
    near = {"lr_x": box_tree((0.2, 4, 0.5), (0.1, 0.1, 0.1))}  # 0.15 m from the hotspot
    far = {"lr_x": box_tree((1.0, 4, 0.5), (0.1, 0.1, 0.1))}
    expect_problem("check_hotspot_free (0.15 m)", check_hotspot_free(hs, near))
    expect_ok("check_hotspot_free (0.95 m)", check_hotspot_free(hs, far))
    # the walking lane rule: a tall box beside the path fails, the same box low or far away passes
    def flat_box(centre, size):
        mesh = bpy.data.meshes.new("selftest_lane")
        bm = bmesh.new()
        lr.box(bm, centre, size)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new("selftest_lane", mesh)
        tree = lr.flat_bvh(obj)
        bpy.data.objects.remove(obj)
        bpy.data.meshes.remove(mesh)
        return tree

    path_point = [Vector((0, 0, 1.6))]
    on_lane = lane_distances({"lr_x": flat_box((0.3, 0, 0.5), (0.4, 0.4, 1.0))}, path_point)  # edge 0.1 m from the path
    edge_in = lane_distances({"lr_x": flat_box((0.75, 0, 0.5), (0.4, 0.4, 1.0))}, path_point)  # edge 0.55 m
    edge_out = lane_distances({"lr_x": flat_box((0.85, 0, 0.5), (0.4, 0.4, 1.0))}, path_point)  # edge 0.65 m
    expect_problem("check_lane (a tall piece 0.1 m from the path)", check_lane(on_lane, {"lr_x": 1.0}))
    expect_problem("check_lane (a tall piece 0.55 m from the path)", check_lane(edge_in, {"lr_x": 1.0}))
    expect_ok("check_lane (a tall piece 0.65 m from the path)", check_lane(edge_out, {"lr_x": 1.0}))
    expect_ok("check_lane (a low rug lies on the path)", check_lane(on_lane, {"lr_x": 0.02}))
    expect_ok("check_lane (a 0.4 m piece is allowed)", check_lane(on_lane, {"lr_x": 0.4}))
    expect_problem("check_lane (a 0.45 m piece is not)", check_lane(on_lane, {"lr_x": 0.45}))
    samples = [(Vector((1, 1, 1.6)), False), (Vector((2, 2, 1.2)), True), (Vector((3, 3, 4.8)), False)]
    if lane_points(samples) != [samples[0][0]]:
        bad.append("lane_points (it must drop the seated window and the upstairs samples)")
    expect_problem("check_l2_has_l1 (missing)", check_l2_has_l1({"lr_a": "x"}, {}))
    expect_problem("check_l2_has_l1 (moved)", check_l2_has_l1({"lr_a": "x"}, {"lr_a": "y"}))
    expect_ok("check_l2_has_l1 (good)", check_l2_has_l1({"lr_a": "x"}, {"lr_a": "x", "lr_b": "z"}))
    expect_problem("check_triangles (living room over 5,000)", check_triangles(5001, 10000))
    expect_problem("check_triangles (house over 25,000)", check_triangles(4000, 25001))
    expect_ok("check_triangles (good)", check_triangles(5000, 25000))
    expect_problem("check_no_text (a text object)", check_no_text(True))
    expect_ok("check_no_text (good)", check_no_text(False))
    expect_problem("check_licence (not CC0)", check_licence("License: (Creative Commons Attribution, CC-BY)"))
    expect_ok("check_licence (good)", check_licence("License: (Creative Commons Zero, CC0)"))
    table = "## 7. Assets and licences\n| Kenney | `pillow` |"
    expect_problem("check_licence_table (a piece without a row)", check_licence_table(["pillow", "rugRound"], table))
    expect_ok("check_licence_table (good)", check_licence_table(["pillow"], table))
    if bad:
        fail("self test: these checks did not behave: " + "; ".join(bad))
    log("self test: OK, every new check fails on bad data and passes on good data")


# ---------------------------------------------------------------- reports


def report_lines(result):
    """The object table and the clearance and hotspot lines, as text."""
    lines = ["name                 source                     lvl    x (m)   y (m)   z (m)   size x y z (m)       tris"]
    for name, obj in sorted(result["pieces"].items()):
        lo, hi = lr.world_bbox(obj)
        m = result["meta"][name]
        lines.append(
            f"{name:<20} {m['source']:<26} {m['level']:>3} {(lo.x + hi.x) / 2:>8.2f} {(lo.y + hi.y) / 2:>7.2f} {(lo.z + hi.z) / 2:>7.2f}   "
            f"{hi.x - lo.x:.2f} {hi.y - lo.y:.2f} {hi.z - lo.z:.2f}    {result['tri'][name]:>6}"
        )
    return lines


def triangle_summary(result):
    tri, meta = result["tri"], result["meta"]
    kit_names = [n for n in tri if meta[n]["source"].startswith("kit:")]
    orig_names = [n for n in tri if n not in kit_names]
    kit_t, orig_t = sum(tri[n] for n in kit_names), sum(tri[n] for n in orig_names)
    new_t = kit_t + orig_t
    left_living = LIVING_TRIANGLES_MAX - result["living_tris"]
    left_house = HOUSE_TRIANGLES_MAX - result["house_tris"]
    avg = new_t / len(tri) if tri else 0
    avg_kit = kit_t / len(kit_names) if kit_names else 0
    avg_orig = orig_t / len(orig_names) if orig_names else 0
    lines = [
        f"level L{result['level']}: {len(tri)} new decor pieces ({len(kit_names)} kit pieces, {len(orig_names)} original props)",
        f"new decor triangles: {new_t} (kit {kit_t}, original {orig_t}). Average per piece {avg:.0f} (kit {avg_kit:.0f}, original {avg_orig:.0f})",
        f"living room props in total (lr_* and tv_screen): {result['living_tris']} of {LIVING_TRIANGLES_MAX}. Left under the ceiling: {left_living}",
        f"whole house: {result['house_tris']} of {HOUSE_TRIANGLES_MAX}. Left under the ceiling: {left_house}",
        f"L0 (the base file): living room props {result['old_living_tris']}, whole house {result['old_house_tris']}",
        f"room for more under the living room ceiling at the same averages: about {int(left_living / avg_kit) if avg_kit else 0} more kit pieces, "
        f"or about {int(left_living / avg_orig) if avg_orig else 0} more original props",
    ]
    return lines


def clearance_text(result):
    lines = ["min over the whole path | min without the seated window | min in plan view (metres)"]
    for n in sorted(result["clearance_rows"]):
        a, b = result["clearance_rows"][n]
        flag = "  <-- under 0.5 m" if a < lr.CLEARANCE_MIN else ""
        lines.append(f"  {n:<19} {a:>6.2f} {b:>6.2f} {result['plan_rows'][n]:>6.2f}{flag}")
    lines.append("")
    lines.append(f"walking lane: plan distance to the camera path (the lane is {LANE_HALF_WIDTH} m each side, only pieces up to {LANE_MAX_HEIGHT} m may stand in it)")
    for n in sorted(result["lane_rows"]):
        distance, height = result["lane_rows"][n], result["heights"][n]
        state = "in the lane (low, allowed)" if distance < LANE_HALF_WIDTH else "outside the lane"
        lines.append(f"  {n:<19} height {height:>5.2f} m   {distance:>6.2f} m   {state if height <= LANE_MAX_HEIGHT + 1e-6 or distance >= LANE_HALF_WIDTH else 'FAIL'}")
    lines.append("")
    lines.append("hotspots: nearest new prop to each hs_* (minimum 0.3 m)")
    for hs_name, point in result["hotspots"].items():
        nearest, best = "nothing", 99.0
        for n, tree in result["trees"].items():
            hit = tree.find_nearest(point)
            if hit[0] is not None and hit[3] < best:
                nearest, best = n, hit[3]
        lines.append(f"  {hs_name:<14} {nearest:<18} {best:.2f} m")
    lines.append("")
    lines.append("hotspots: how far the view ray of each stop passes from its hotspot, and what the ray hits first (new props only)")
    for stop_name, hs_name, miss, along, note in lr.hotspot_report(result["path_stops"], result["hotspots"], result["trees"]):
        lines.append(f"  {stop_name:<24} -> {hs_name:<14} " + (f"misses by {miss:.2f} m, hotspot {along:.2f} m ahead, {note}" if miss is not None else note))
    return lines


def render_top_with_path(out_dir, path_points):
    """01_top_path.png: the same top view as 01_top.png, with the camera path as a red line, so the walking lane can be
    checked by eye. The line is a bevelled curve at z 3.1 (over the walls) made after the file was saved, so it is not in the blend."""
    scene = bpy.context.scene
    runs, run = [], []
    for point, _progress in path_points:  # first floor part of the path, near the living room
        inside = point.z <= blockout.WALL_H and lr.LIVING[0] - 1.5 <= point.x <= lr.LIVING[1] + 1.5 and lr.LIVING[2] - 1.5 <= point.y <= lr.LIVING[3] + 1.5
        if inside:
            run.append(point)
        elif run:
            runs.append(run)
            run = []
    if run:
        runs.append(run)
    curve = bpy.data.curves.new("preview_path", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = 0.05
    for points in runs:
        spline = curve.splines.new("POLY")
        spline.points.add(len(points) - 1)
        for i, p in enumerate(points):
            spline.points[i].co = (p.x, p.y, 3.1, 1.0)
    red = bpy.data.materials.new("preview_red")
    red.diffuse_color = (1.0, 0.0, 0.0, 1.0)
    curve.materials.append(red)
    line = bpy.data.objects.new("preview_path", curve)
    scene.collection.objects.link(line)
    upstairs = bpy.data.collections.get("blockout_upstairs")
    if upstairs:
        upstairs.hide_render = True
    cam = blockout.make_camera(scene, "view_top_path", (-5, 5, 30), rotation=(0, 0, 0), ortho_scale=13, clip=(1, 100))
    blockout.render_view(scene, cam, (1200, 1200), out_dir / "01_top_path.png")
    if upstairs:
        upstairs.hide_render = False
    bpy.data.objects.remove(line)


# ---------------------------------------------------------------- main


def main():
    log(f"Blender {bpy.app.version_string}" + ("   (dry run: nothing will be saved)" if DRY_RUN else ""))
    licence = (lr.KIT_ROOT / "License.txt").read_text(encoding="utf-8", errors="replace")
    if check_licence(licence):
        fail(check_licence(licence)[0])
    log("licence: Kenney Furniture Kit, License.txt says 'Creative Commons Zero, CC0'")
    missing = [p["file"] for p in PIECES if p["kind"] == "kit" and not (lr.KIT_DIR / f"{p['file']}.glb").exists()]
    if missing:
        fail(f"kit pieces not found in {lr.KIT_DIR}: {missing}")
    used_by_ticket_16 = {k for _n, k, *_ in lr.KIT_PIECES}
    again = sorted({p["file"] for p in PIECES if p["kind"] == "kit"} & used_by_ticket_16)
    if again:
        fail(f"kit pieces that ticket 16 already used: {again}")

    base_path = find_base()
    log(f"L0 (the base, made by living_room.py): {base_path.name}")
    data, path_points, path_stops = lr.load_path()
    log(f"path: {lr.PATH_JSON.name}, {len(path_points)} points, {len(path_stops)} stops, made from {data.get('source_blend')}")

    # ---- pass 1: build and check both levels in memory. Nothing is written yet.
    results = {}
    first = True
    for level in (1, 2):
        result = build_level(level, base_path, (path_points, path_stops))
        if first:
            self_test(lr.build_bvh(bpy.data.objects["room_living"], walls_only=True))
            first = False
        results[level] = result
        log(f"---- L{level} ----")
        for line in report_lines(result):
            log("  " + line)
        for line in triangle_summary(result):
            log("  " + line)
        for line in clearance_text(result):
            log("  " + line)
        for problem in result["problems"]:
            log(f"problem (L{level}): {problem}")
    cross = check_l2_has_l1(results[1]["fingerprints"], results[2]["fingerprints"])
    for problem in cross:
        log(f"problem: {problem}")
    total = sum(len(r["problems"]) for r in results.values()) + len(cross)
    if total:
        fail(f"{total} check(s) failed. Nothing was saved")
    log("OK: names, decor_level, bounds, keep-out, walls, path clearance, ray test, free space round hs_*, old objects, door, triangles, licences")
    if DRY_RUN:
        log("dry run: stop here, nothing saved")
        return

    # ---- pass 2: build again (same result, checked by fingerprint), save, render
    for level in ((2,) if ONLY_L2 else (1, 2)):
        result = build_level(level, base_path, (path_points, path_stops))
        if result["problems"] or result["fingerprints"] != results[level]["fingerprints"]:
            fail(f"L{level} came out different the second time. Nothing more was saved")
        number = next_number()
        blend_path = lr.BLEND_DIR / f"house_{number:03d}.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), copy=True)
        log(f"saved {blend_path} (L{level})")
        out_dir = DECOR_ROOT / f"house_{number:03d}_L{level}"
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "clearance.txt").write_text("\n".join(clearance_text(result)) + "\n", encoding="utf-8")
        header = [f"house_{number:03d}.blend = L{level}, built from {base_path.name}", ""]
        (out_dir / "triangles.txt").write_text("\n".join(header + triangle_summary(result) + [""] + report_lines(result)) + "\n", encoding="utf-8")
        lr.render_previews(out_dir, path_stops)
        render_top_with_path(out_dir, path_points)
    log("OK: " + ("L2 saved and rendered (--only-l2)" if ONLY_L2 else "both levels saved and rendered"))


if __name__ == "__main__":
    # Blender exits 0 after an uncaught Python error, so turn any error into exit code 1.
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:
        import traceback

        traceback.print_exc()
        fail(f"unexpected error: {error!r}")
