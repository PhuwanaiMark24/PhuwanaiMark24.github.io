"""Ticket 14, part 1: blockout of the whole world (plain boxes and planes only).

Run headless, from the repo root:
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\blockout.py

What it does: builds the street, the front yard, a two floor house and the back
garden from boxes, in real metres, Z up. Each room is ONE merged mesh object.
It checks names, sizes, room plans, connections, stairs landings and walking space,
prints tables, saves a numbered house_NNN.blend, and renders 4 Workbench previews
(top, front, side cut, street corner).
Everything is written outside the repo (ASSETS_ROOT). Exit code 1 if a check fails.
Part 2 (cam_path, cam_stop_* empties, JSON export) is NOT in this file.
Only Blender's built-in Python is used.

World layout (metres). The house front faces -Y, towards the street.
Every room rectangle is in PLAN below: (x0, x1, y0, y1), outer edges including the walls.
    house footprint   x -10..10, y -4..10   ground floor top z = 0, first floor top z = 3.2
    street            y -22..-14 (asphalt), sidewalks y -24..-22 and y -14..-12
    front yard        y -12..-4, fence on the line y = -12
    back garden       y 10..24
Walk order: front door, foyer, living room, kitchen, back hall, (bathroom), garden door,
back to the living room sofa, stairs up, corridor, bedroom, corridor, study.
"""

import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ASSETS_ROOT = Path(r"D:\Projects\portfolio-assets\v3")
BLEND_DIR = ASSETS_ROOT / "blend"
PREVIEW_DIR = ASSETS_ROOT / "exports" / "blockout"

# ---- sizes we chose (Owner decisions, Dec 14). Printed at the start of the run. ----
WALL_T = 0.25  # wall thickness: thick enough to see in a render
FLOOR_T = 0.2  # floor slab thickness
WALL_H = 3.0  # wall height of one floor
FLOOR2_TOP = WALL_H + FLOOR_T  # 3.2: top of the first floor (floor to floor height)
LOW_H = 0.6  # height of the "low" wall that lets us see into a room
DOOR_W = 1.1  # door and opening width
DOOR_H = 2.1
FOYER_OPEN_W = 2.0  # the wide opening from the foyer into the living room
FOYER_OPEN_MIN = 1.4
STAIR_W = 1.5
STAIR_STEPS = 18
LANDING = 1.5  # clear landing at the bottom and at the top of the stairs, along the walking direction
RISE_RANGE = (0.16, 0.19)  # comfortable rise per step
CLEAR = 1.2  # clear walking space between walls and the modelled objects
SIZE_MIN = 0.1  # an object must be at least this long in its longest side
SIZE_MAX = 100.0  # and at most this long

# Room rectangles (x0, x1, y0, y1), outer edges. One place, used by the builders and the checks.
PLAN = {
    "house": (-10, 10, -4, 10),
    "foyer": (-10, 0, -4, 0),
    "living": (-10, 0, 0, 10),
    "kitchen": (0, 10, -4, 3.5),
    "hall": (5, 10, 3.5, 10),  # the L part of room_kitchen, holds the garden door
    "bath": (0, 5, 3.5, 10),
    "stairwell": (-10, -7.75, 2.5, 7.0),  # the hole in the first floor, over the stairs. No slab, no wall.
    "bedroom": (-7.75, 1.75, 0.5, 7.0),  # first floor, part of room_bedroom
    "corridor": (-10, 3.0, 7.0, 10),  # first floor, part of room_bedroom
    "study": (3, 10, 2.5, 10),
    "yard": (-14, 14, -12, -4),
    "garden": (-14, 14, 10, 24),
}
# Smallest allowed room, (width, depth) in metres. Checked on the INSIDE (outer size minus the walls),
# except the house and the garden, which have no inner walls to count.
MINIMUM = {
    "house": (18, 12),
    "foyer": (4.5, 3.5),
    "living": (9, 8),
    "kitchen": (9, 7),
    "hall": (4.5, 5),
    "bath": (4.5, 5),
    "bedroom": (9, 6),
    "study": (6.5, 7),
    "garden": (24, 14),
}
CORRIDOR_MIN_WIDTH = 2.5
NO_WALL_CHECK = ("house", "garden", "stairwell")

# Door centres (a coordinate along the wall that holds the door).
FRONT_DOOR_X = -5.0  # also the centre of the path, the gate and the foyer opening
FOYER_LIVING_X = -5.0
LIVING_KITCHEN_Y = 1.8
BATH_HALL_Y = 6.5
GARDEN_DOOR_X = 8.0
BEDROOM_DOOR_X = -3.5
STUDY_DOOR_Y = 8.5
MAILBOX_X = -7.0
MAILBOX_Y = -12.2  # just outside the fence line (y -12), on the sidewalk, so the post is not inside a rail
MAILBOX_Z = 0.10  # the sidewalk top

# Stairs (x0, x1, y0, y1): 1.5 wide, in the living room along the west wall, going north.
# They end exactly where the corridor slab starts (corridor y0), so the top step meets the corridor floor.
STAIRS = (-9.75, -9.75 + STAIR_W, 2.5, PLAN["corridor"][2])

# Things already modelled inside the living room (x0, x1, y0, y1).
SOFA = (-5.25, -3.25, 5.2, 6.1)
TV = (-4.95, -3.55, 9.55, 9.75)  # hangs flat on the north wall
# Things in the foyer, with their height (z0, z1). Plain boxes, no names.
FOYER_ITEMS = {
    "small sofa": ((-9.0, -7.4, -1.05, -0.25), (0, 0.8)),
    "shoe rack": ((-3.0, -1.8, -3.75, -3.35), (0, 0.5)),
    "coat and hat hooks": ((-0.35, -0.25, -3.0, -1.0), (1.5, 1.65)),  # a strip on the east wall
    "display shelf": ((-3.2, -1.4, -0.65, -0.25), (0, 1.7)),
}

# Walk order, used by the connection check.
WALK_ORDER = [
    "yard", "foyer", "living", "kitchen", "hall", "bath", "hall", "garden",
    "hall", "kitchen", "living", "corridor", "bedroom", "corridor", "study",
]

# One entry per required object: name -> (Blender type, collection).
REQUIRED = {
    "room_city": ("MESH", "blockout_city"),
    "taxi": ("MESH", "blockout_city"),
    "room_front": ("MESH", "blockout_ground"),
    "mailbox": ("MESH", "blockout_ground"),
    "room_foyer": ("MESH", "blockout_ground"),
    "room_living": ("MESH", "blockout_ground"),
    "room_kitchen": ("MESH", "blockout_ground"),
    "room_bath": ("MESH", "blockout_ground"),
    "door_front": ("MESH", "blockout_ground"),
    "tv_screen": ("MESH", "blockout_ground"),
    "room_bedroom": ("MESH", "blockout_upstairs"),
    "room_study": ("MESH", "blockout_upstairs"),
    "door_study": ("MESH", "blockout_upstairs"),
    "room_garden": ("MESH", "blockout_garden"),
}
ROOM_NAMES = [n for n in REQUIRED if n.startswith("room_")]
COLLECTIONS = ["blockout_city", "blockout_ground", "blockout_upstairs", "blockout_garden"]


def log(message):
    print(f"[blockout] {message}", flush=True)


def fail(message):
    log(f"FAIL: {message}")
    sys.exit(1)


def opening(center, width=DOOR_W):
    """A door opening around a centre coordinate."""
    return (center - width / 2, center + width / 2)


# ---------------------------------------------------------------- box helpers
# Every room is built into one bmesh. add_box() puts one box in it and remembers it,
# so the checks can ask "is anything standing in this area" without guessing.

_BOXES_BY_BMESH = {}
BOXES = {}  # object name -> list of (x0, x1, y0, y1, z0, z1) in world metres (rooms only)


def add_box(bm, x0, x1, y0, y1, z0, z1):
    """A box from two corners, in world metres."""
    center = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    scale = Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(center) @ scale)
    _BOXES_BY_BMESH.setdefault(id(bm), []).append((x0, x1, y0, y1, z0, z1))


def add_wall(bm, x0, x1, y0, y1, z0, height, openings=()):
    """A wall box given by its plan rectangle. The longer side is the wall length.

    openings: list of (start, end) along the length axis, in world metres.
    Each opening is DOOR_H high, with a lintel box above it.
    A low wall (height <= DOOR_H) ignores openings.
    """
    along_x = (x1 - x0) >= (y1 - y0)
    lo, hi = (x0, x1) if along_x else (y0, y1)

    def piece(a, b, za, zb):
        if along_x:
            add_box(bm, a, b, y0, y1, za, zb)
        else:
            add_box(bm, x0, x1, a, b, za, zb)

    if height <= DOOR_H:
        openings = ()
    cursor = lo
    for a, b in sorted(openings):
        if a > cursor:
            piece(cursor, a, z0, z0 + height)
        piece(a, b, z0 + DOOR_H, z0 + height)  # lintel above the opening
        cursor = b
    if hi > cursor:
        piece(cursor, hi, z0, z0 + height)


def add_floor(bm, x0, x1, y0, y1, z_top=0.0, thick=FLOOR_T):
    add_box(bm, x0, x1, y0, y1, z_top - thick, z_top)


def make_object(name, bm, location=(0, 0, 0), rotation=(0, 0, 0)):
    """Turn a bmesh into an object. Rooms keep their origin at (0,0,0)."""
    BOXES[name] = _BOXES_BY_BMESH.pop(id(bm), [])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    return obj


# ---------------------------------------------------------------- the rooms


def build_city():
    bm = bmesh.new()
    add_box(bm, -40, 40, -40, 30, -0.3, -0.1)  # base ground
    add_box(bm, -40, 40, -22, -14, -0.2, -0.05)  # street asphalt
    add_box(bm, -40, 40, -14, -12, -0.2, 0.10)  # sidewalk, house side
    add_box(bm, -40, 40, -24, -22, -0.2, 0.10)  # sidewalk, far side
    # Far side of the street: 4 blocks.
    for x0, x1, h in [(-38, -24, 14), (-22, -6, 9), (-4, 12, 22), (14, 30, 12)]:
        add_box(bm, x0, x1, -36, -26, -0.1, h)
    # House side of the street: 3 blocks, left and right of the (wider) lot.
    for x0, x1, h in [(-38, -29, 10), (-27, -18, 16), (18, 34, 8)]:
        add_box(bm, x0, x1, -12, 0, -0.1, h)
    return make_object("room_city", bm)


def build_front():
    yx0, yx1, yy0, yy1 = PLAN["yard"]
    hx0, hx1, hy0, hy1 = PLAN["house"]
    bm = bmesh.new()
    add_floor(bm, yx0, yx1, yy0, yy1)  # yard
    add_floor(bm, yx0, hx0, hy0, hy1)  # yard strip, left of the house
    add_floor(bm, hx1, yx1, hy0, hy1)  # yard strip, right of the house
    px0, px1 = opening(FRONT_DOOR_X)
    add_box(bm, px0, px1, yy0, yy1, 0, 0.03)  # path from the gate to the door
    # Fence: posts every 2 m and two rails. Front line has a 2 m gate gap in front of the path.
    post, rail = 0.1, 0.06
    gate_x = int(FRONT_DOOR_X) - 1  # the rail piece from gate_x to gate_x + 2 is left out
    for x in range(int(yx0), int(yx1) + 1, 2):
        add_box(bm, x - post / 2, x + post / 2, yy0 - post / 2, yy0 + post / 2, 0, 1.1)
    for x in range(int(yx0), int(yx1), 2):
        if x == gate_x:
            continue
        for z in (0.35, 0.8):
            add_box(bm, x, x + 2, yy0 - rail / 2, yy0 + rail / 2, z, z + 0.08)
    for side in (yx0, yx1):  # the two side lines, from the street edge to the house front
        for y in range(int(yy0) + 2, int(yy1) + 1, 2):
            add_box(bm, side - post / 2, side + post / 2, y - post / 2, y + post / 2, 0, 1.1)
        for y in range(int(yy0), int(yy1), 2):
            for z in (0.35, 0.8):
                add_box(bm, side - rail / 2, side + rail / 2, y, y + 2, z, z + 0.08)
    return make_object("room_front", bm)


def build_mailbox():
    """A small box on a post. Origin at the foot of the post, next to the fence line."""
    bm = bmesh.new()
    add_box(bm, -0.05, 0.05, -0.05, 0.05, 0, 1.0)  # post
    add_box(bm, -0.2, 0.2, -0.125, 0.125, 1.0, 1.25)  # box
    obj = make_object("mailbox", bm, location=(MAILBOX_X, MAILBOX_Y, MAILBOX_Z))
    BOXES.pop("mailbox", None)  # local coordinates, the area checks skip it
    return obj


def build_foyer():
    """The entrance room between the front door and the living room."""
    x0, x1, y0, y1 = PLAN["foyer"]
    t = WALL_T
    bm = bmesh.new()
    add_floor(bm, x0, x1, y0, y1)
    add_wall(bm, x0, x1, y0, y0 + t, 0, WALL_H, openings=[opening(FRONT_DOOR_X)])  # south, front door
    add_wall(bm, x0, x1, y1 - t, y1, 0, WALL_H, openings=[opening(FOYER_LIVING_X, FOYER_OPEN_W)])  # north, wide opening
    add_wall(bm, x0, x0 + t, y0 + t, y1 - t, 0, LOW_H)  # west, LOW so we can see in
    add_wall(bm, x1 - t, x1, y0 + t, y1 - t, 0, WALL_H)  # east
    for (bx0, bx1, by0, by1), (bz0, bz1) in FOYER_ITEMS.values():
        add_box(bm, bx0, bx1, by0, by1, bz0, bz1)
    return make_object("room_foyer", bm)


def build_living():
    x0, x1, y0, y1 = PLAN["living"]
    t = WALL_T
    bm = bmesh.new()
    add_floor(bm, x0, x1, y0, y1)
    add_wall(bm, x0, x1, y0, y0 + t, 0, WALL_H, openings=[opening(FOYER_LIVING_X, FOYER_OPEN_W)])  # south, from the foyer
    add_wall(bm, x0, x1, y1 - t, y1, 0, WALL_H)  # north, the TV wall
    add_wall(bm, x0, x0 + t, y0 + t, y1 - t, 0, LOW_H)  # west, LOW so we can see in
    add_wall(bm, x1 - t, x1, y0 + t, y1 - t, 0, WALL_H, openings=[opening(LIVING_KITCHEN_Y)])  # east, to the kitchen
    # Stairs along the west wall, going north. Solid blocks, ends exactly on the first floor.
    sx0, sx1, sy0, sy1 = STAIRS
    rise = FLOOR2_TOP / STAIR_STEPS
    run = (sy1 - sy0) / STAIR_STEPS
    for i in range(STAIR_STEPS):
        ys = sy0 + i * run
        add_box(bm, sx0, sx1, ys, ys + run, 0, (i + 1) * rise)
    add_box(bm, SOFA[0], SOFA[1], SOFA[2], SOFA[3], 0, 0.8)  # sofa, faces the TV (north)
    add_box(bm, TV[0], TV[1], TV[2], TV[3], 0.7, 1.5)  # TV body on the north wall
    return make_object("room_living", bm)


def build_tv_screen():
    """A flat plane in front of the TV body, facing south into the room."""
    bm = bmesh.new()
    w, h = 1.25, 0.7
    verts = [
        bm.verts.new((-w / 2, -h / 2, 0)),
        bm.verts.new((w / 2, -h / 2, 0)),
        bm.verts.new((w / 2, h / 2, 0)),
        bm.verts.new((-w / 2, h / 2, 0)),
    ]
    bm.faces.new(verts)
    # Rotating 90 degrees around X stands the plane up and turns its normal to -Y.
    center_x = (TV[0] + TV[1]) / 2
    return make_object("tv_screen", bm, location=(center_x, TV[2] - 0.01, 1.1), rotation=(math.radians(90), 0, 0))


def build_door(name, size, location):
    bm = bmesh.new()
    add_box(bm, -size[0] / 2, size[0] / 2, -size[1] / 2, size[1] / 2, -size[2] / 2, size[2] / 2)
    obj = make_object(name, bm, location=location)
    BOXES.pop(name, None)  # door boxes are local, not world, so the area checks skip them
    return obj


def build_kitchen():
    """Kitchen plus the back hall behind it (the L shape) that holds the garden door."""
    kx0, kx1, ky0, ky1 = PLAN["kitchen"]
    hx0, hx1, hy0, hy1 = PLAN["hall"]
    t = WALL_T
    bm = bmesh.new()
    add_floor(bm, kx0, kx1, ky0, ky1)  # kitchen
    add_floor(bm, hx0, hx1, hy0, hy1)  # back hall
    add_wall(bm, kx0, kx1, ky0, ky0 + t, 0, WALL_H)  # south
    add_wall(bm, kx0, kx0 + t, ky0 + t, ky1 - t, 0, WALL_H, openings=[opening(LIVING_KITCHEN_Y)])  # west, from the living room
    add_wall(bm, kx0, hx0, ky1 - t, ky1, 0, WALL_H)  # north of the kitchen part (the hall side is open)
    add_wall(bm, kx1 - t, kx1, ky0 + t, hy1 - t, 0, LOW_H)  # east, LOW, runs along kitchen and back hall
    add_wall(bm, hx0, hx0 + t, hy0, hy1 - t, 0, WALL_H, openings=[opening(BATH_HALL_Y)])  # west of the hall, to the bath
    # North, door to the garden. Runs the full width of the hall so both back corners are closed.
    add_wall(bm, hx0, hx1, hy1 - t, hy1, 0, WALL_H, openings=[opening(GARDEN_DOOR_X)])
    return make_object("room_kitchen", bm)


def build_bath():
    x0, x1, y0, y1 = PLAN["bath"]
    t = WALL_T
    bm = bmesh.new()
    add_floor(bm, x0, x1, y0, y1)
    add_wall(bm, x0, x1, y0, y0 + t, 0, WALL_H)  # south
    add_wall(bm, x0, x1, y1 - t, y1, 0, LOW_H)  # north, LOW. No door to the garden.
    add_wall(bm, x0, x0 + t, y0 + t, y1 - t, 0, WALL_H)  # west
    add_wall(bm, x1 - t, x1, y0 + t, y1 - t, 0, WALL_H, openings=[opening(BATH_HALL_Y)])  # east, to the back hall
    return make_object("room_bath", bm)


def build_bedroom():
    """First floor: the bedroom and the corridor. The stairwell hole has no slab and no wall."""
    z0, t = FLOOR2_TOP, WALL_T
    bx0, bx1, by0, by1 = PLAN["bedroom"]
    cx0, cx1, cy0, cy1 = PLAN["corridor"]
    bm = bmesh.new()
    add_floor(bm, bx0, bx1, by0, by1, z_top=FLOOR2_TOP)  # bedroom slab
    add_floor(bm, cx0, cx1, cy0, cy1, z_top=FLOOR2_TOP)  # corridor slab, the stairs arrive at its south edge
    door = [opening(BEDROOM_DOOR_X)]
    add_wall(bm, bx0, bx1, by0, by0 + t, z0, LOW_H)  # bedroom south, LOW
    add_wall(bm, bx0, bx0 + t, by0 + t, by1 - t, z0, WALL_H)  # bedroom west (beside the stairwell)
    add_wall(bm, bx1 - t, bx1, by0 + t, by1 - t, z0, WALL_H)  # bedroom east
    add_wall(bm, bx0, bx1, by1 - t, by1, z0, WALL_H, openings=door)  # bedroom north, door to the corridor
    # Corridor south wall starts at the bedroom west edge, so the corridor is open over the stairs top.
    add_wall(bm, bx0, cx1, cy0, cy0 + t, z0, WALL_H, openings=door)
    add_wall(bm, cx0, cx0 + t, cy0, cy1 - t, z0, WALL_H)  # corridor west
    add_wall(bm, cx0, cx1, cy1 - t, cy1, z0, WALL_H)  # corridor north
    return make_object("room_bedroom", bm)


def build_study():
    z0, t = FLOOR2_TOP, WALL_T
    x0, x1, y0, y1 = PLAN["study"]
    bm = bmesh.new()
    add_floor(bm, x0, x1, y0, y1, z_top=FLOOR2_TOP)
    add_wall(bm, x0, x0 + t, y0, y1, z0, WALL_H, openings=[opening(STUDY_DOOR_Y)])  # west, the locked door at the end of the corridor
    add_wall(bm, x0 + t, x1, y0, y0 + t, z0, WALL_H)  # south
    add_wall(bm, x0 + t, x1, y1 - t, y1, z0, WALL_H)  # north
    add_wall(bm, x1 - t, x1, y0 + t, y1 - t, z0, LOW_H)  # east, LOW
    return make_object("room_study", bm)


def build_garden():
    x0, x1, y0, y1 = PLAN["garden"]
    bm = bmesh.new()
    add_floor(bm, x0, x1, y0, y1)
    # A short row of 6 plain boxes as planting spots, 2.6 m apart, in the middle of the garden.
    row_y = (y0 + y1) / 2
    for i in range(6):
        x = (i - 2.5) * 2.6
        add_box(bm, x - 0.6, x + 0.6, row_y - 0.6, row_y + 0.6, 0, 0.3)
    return make_object("room_garden", bm)


def build_taxi():
    bm = bmesh.new()
    add_box(bm, -2.25, 2.25, -0.9, 0.9, -0.75, 0.75)  # a plain box, 4.5 x 1.8 x 1.5
    obj = make_object("taxi", bm, location=(FRONT_DOOR_X, -15.3, 0.7))
    BOXES.pop("taxi", None)
    return obj


# ---------------------------------------------------------------- the scene


def build_scene():
    """Empty file, then collections, one grey material and all objects."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    collections = {}
    for name in COLLECTIONS:
        collection = bpy.data.collections.new(name)
        scene.collection.children.link(collection)
        collections[name] = collection

    grey = bpy.data.materials.new("blockout_grey")
    grey.diffuse_color = (0.62, 0.62, 0.62, 1.0)  # the colour Workbench shows

    objects = [
        build_city(),
        build_taxi(),
        build_front(),
        build_mailbox(),
        build_foyer(),
        build_living(),
        build_kitchen(),
        build_bath(),
        build_door("door_front", (DOOR_W, 0.08, DOOR_H), (FRONT_DOOR_X, PLAN["foyer"][2] + WALL_T / 2, DOOR_H / 2)),
        build_tv_screen(),
        build_bedroom(),
        build_study(),
        build_door(
            "door_study",
            (0.08, DOOR_W, DOOR_H),
            (PLAN["study"][0] + WALL_T / 2, STUDY_DOOR_Y, FLOOR2_TOP + DOOR_H / 2),
        ),
        build_garden(),
    ]
    for obj in objects:
        obj.data.materials.append(grey)
        collections[REQUIRED[obj.name][1]].objects.link(obj)

    # Workbench draws the world colour behind everything.
    world = bpy.data.worlds.new("blockout_world")
    world.color = (0.78, 0.84, 0.9)
    scene.world = world
    return collections


# ---------------------------------------------------------------- checks


def rect_gap(a, b):
    """Shortest distance between two plan rectangles (x0, x1, y0, y1). 0 if they touch or overlap."""
    dx = max(a[0] - b[1], b[0] - a[1], 0)
    dy = max(a[2] - b[3], b[2] - a[3], 0)
    return math.hypot(dx, dy)


def inside(inner, outer, eps=1e-9):
    return (
        inner[0] >= outer[0] - eps and inner[1] <= outer[1] + eps
        and inner[2] >= outer[2] - eps and inner[3] <= outer[3] + eps
    )


def shared_edge(a, b, eps=1e-9):
    """The wall line two rectangles share: (axis_of_the_line, start, end) or None.

    axis "x" means the shared edge runs along X (the rooms are stacked in Y).
    """
    lo, hi = max(a[0], b[0]), min(a[1], b[1])
    if hi - lo > eps and (abs(a[3] - b[2]) < eps or abs(b[3] - a[2]) < eps):
        return ("x", lo, hi)
    lo, hi = max(a[2], b[2]), min(a[3], b[3])
    if hi - lo > eps and (abs(a[1] - b[0]) < eps or abs(b[1] - a[0]) < eps):
        return ("y", lo, hi)
    return None


def boxes_in_volume(volume, only=None, eps=1e-6):
    """Names of room objects that have a box overlapping the volume (x0, x1, y0, y1, z0, z1)."""
    hits = []
    for name, boxes in BOXES.items():
        if only is not None and name not in only:
            continue
        for box in boxes:
            if all(min(box[2 * i + 1], volume[2 * i + 1]) - max(box[2 * i], volume[2 * i]) > eps for i in range(3)):
                hits.append(name)
                break
    return hits


def check_plan(problems):
    """Room sizes, first floor inside the ground floor, connections, stairs and walking space."""
    log("room plan (x0, x1, y0, y1)   outer WxD     inside WxD    minimum")
    for key, rect in PLAN.items():
        w, d = rect[1] - rect[0], rect[3] - rect[2]
        iw, idp = (w, d) if key in NO_WALL_CHECK else (w - 2 * WALL_T, d - 2 * WALL_T)
        minimum = MINIMUM.get(key)
        note = f"{minimum[0]} x {minimum[1]}" if minimum else "-"
        log(f"  {key:<9} {rect!s:<28} {w:>5.2f}x{d:<6.2f} {iw:>5.2f}x{idp:<6.2f} {note}")
        if minimum and (iw < minimum[0] - 1e-9 or idp < minimum[1] - 1e-9):
            problems.append(f"{key}: inside {iw:.2f} x {idp:.2f} m is smaller than {minimum[0]} x {minimum[1]} m")
    cx0, cx1, cy0, cy1 = PLAN["corridor"]
    corridor_width = (cy1 - cy0) - 2 * WALL_T
    log(f"  corridor inside width {corridor_width:.2f} m (minimum {CORRIDOR_MIN_WIDTH})")
    if corridor_width < CORRIDOR_MIN_WIDTH - 1e-9:
        problems.append(f"corridor: inside width {corridor_width:.2f} m is below {CORRIDOR_MIN_WIDTH} m")
    if WALL_H < 3.0 - 1e-9:
        problems.append(f"wall height {WALL_H} m is below 3.0 m")
    if FOYER_OPEN_W < FOYER_OPEN_MIN - 1e-9:
        problems.append(f"foyer opening {FOYER_OPEN_W} m is below {FOYER_OPEN_MIN} m")

    # The first floor must stay inside the ground floor footprint.
    for key in ("stairwell", "bedroom", "corridor", "study"):
        if not inside(PLAN[key], PLAN["house"]):
            problems.append(f"{key}: first floor sticks out of the house footprint {PLAN['house']}")
    # The ground rooms must fill the footprint without a hole: the areas must add up.
    ground = ("foyer", "living", "kitchen", "hall", "bath")
    ground_area = sum((PLAN[k][1] - PLAN[k][0]) * (PLAN[k][3] - PLAN[k][2]) for k in ground)
    hx0, hx1, hy0, hy1 = PLAN["house"]
    for k in ground:
        if not inside(PLAN[k], PLAN["house"]):
            problems.append(f"{k}: sticks out of the house footprint")
    if abs(ground_area - (hx1 - hx0) * (hy1 - hy0)) > 1e-6:
        problems.append(f"ground rooms cover {ground_area} m2, the footprint is {(hx1 - hx0) * (hy1 - hy0)} m2 (a hole or an overlap)")

    # ---- stairs
    rise = FLOOR2_TOP / STAIR_STEPS
    run = (STAIRS[3] - STAIRS[2]) / STAIR_STEPS
    log(f"stairs {STAIRS}: {STAIR_STEPS} steps, rise {rise:.3f} m, run {run:.3f} m, width {STAIRS[1] - STAIRS[0]:.2f} m")
    if abs((STAIRS[1] - STAIRS[0]) - STAIR_W) > 1e-9 or STAIR_W < 1.5 - 1e-9:
        problems.append("stairs: width is not 1.5 m")
    if not RISE_RANGE[0] <= rise <= RISE_RANGE[1]:
        problems.append(f"stairs: rise {rise:.3f} m is outside {RISE_RANGE}")
    if not inside(STAIRS, PLAN["living"]):
        problems.append("stairs are not inside the living room")
    if not inside(STAIRS, PLAN["stairwell"]):
        problems.append("stairs are not inside the stairwell hole")
    if abs(STAIRS[3] - PLAN["corridor"][2]) > 1e-9:
        problems.append("stairs do not end where the corridor slab starts")
    if not (PLAN["corridor"][0] <= STAIRS[0] and STAIRS[1] <= PLAN["corridor"][1]):
        problems.append("the top of the stairs does not land inside the corridor")
    # The hole is open: no first floor box above the stairs. The corridor may only touch its north edge.
    column = (STAIRS[0], STAIRS[1], STAIRS[2], STAIRS[3], 2.3, FLOOR2_TOP + WALL_H)
    for name in boxes_in_volume(column, only=("room_bedroom", "room_study")):
        problems.append(f"{name}: has a slab or wall above the stairs (no headroom)")
    # Landings: 1.5 m, along the walking direction (Y), full stair width, from knee to head height.
    bottom = (STAIRS[0], STAIRS[1], STAIRS[2] - LANDING, STAIRS[2], 0.05, 2.1)
    top = (STAIRS[0], STAIRS[1], STAIRS[3], STAIRS[3] + LANDING, FLOOR2_TOP + 0.05, FLOOR2_TOP + 2.1)
    log(f"landings: bottom y {bottom[2]:.2f}..{bottom[3]:.2f}, top y {top[2]:.2f}..{top[3]:.2f} (x {STAIRS[0]}..{STAIRS[1]}, {LANDING} m long)")
    if not inside(bottom[:4], PLAN["living"]):
        problems.append("bottom landing is outside the living room")
    for name in boxes_in_volume(bottom):
        problems.append(f"bottom landing is blocked by something in {name}")
    cinner = (cx0 + WALL_T, cx1, cy0, cy1 - WALL_T)
    if not inside(top[:4], cinner):
        problems.append("top landing is outside the corridor")
    for name in boxes_in_volume(top):
        problems.append(f"top landing is blocked by something in {name}")
    # Space to turn at the top: the corridor must be wide enough for the 1.5 m landing, in both directions.
    if corridor_width < LANDING:
        problems.append("corridor is too narrow to turn at the top of the stairs")

    # ---- the foyer
    fx0, fx1, fy0, fy1 = PLAN["foyer"]
    finner = (fx0 + WALL_T, fx1 - WALL_T, fy0 + WALL_T, fy1 - WALL_T)
    log("foyer items (distance to the walking line from the front door to the opening, minimum %.1f)" % CLEAR)
    lane_x = FRONT_DOOR_X
    if abs(FRONT_DOOR_X - FOYER_LIVING_X) > 1e-9:
        problems.append("front door and the foyer opening are not in line")
    for label, (rect, _z) in FOYER_ITEMS.items():
        if not inside(rect, finner):
            problems.append(f"foyer {label}: is not inside the foyer walls {finner}")
        distance = min(abs(rect[0] - lane_x), abs(rect[1] - lane_x)) if not rect[0] <= lane_x <= rect[1] else 0.0
        log(f"  {label:<20} {distance:>6.2f}")
        if distance < CLEAR - 1e-9:
            problems.append(f"foyer {label}: {distance:.2f} m from the walking line, below {CLEAR} m")

    # ---- walking space in the living room: sofa and TV against the walls and each other.
    lx0, lx1, ly0, ly1 = PLAN["living"]
    inner = (lx0 + WALL_T, lx1 - WALL_T, ly0 + WALL_T, ly1 - WALL_T)
    log("walking space in the living room (m, minimum %.1f)" % CLEAR)
    gaps = {
        "sofa to west wall": SOFA[0] - inner[0],
        "sofa to east wall": inner[1] - SOFA[1],
        "sofa to south wall": SOFA[2] - inner[2],
        "sofa to north wall": inner[3] - SOFA[3],
        "sofa to stairs": rect_gap(SOFA, STAIRS),
        "sofa to TV": rect_gap(SOFA, TV),
        "TV to west wall": TV[0] - inner[0],
        "TV to east wall": inner[1] - TV[1],
        "TV to stairs": rect_gap(TV, STAIRS),
    }
    # The TV is wall mounted, so only its sides and its front count, not the wall behind it.
    for label, gap in gaps.items():
        log(f"  {label:<20} {gap:>6.2f}")
        if gap < CLEAR - 1e-9:
            problems.append(f"{label}: {gap:.2f} m is below {CLEAR} m")

    check_outer_wall_sealed(problems)
    check_mailbox(problems)
    check_connections(problems)


def check_outer_wall_sealed(problems):
    """The ground floor outer wall has no gaps, at knee height, except the two outside doors.

    Samples the middle line of the outer wall every 0.25 m. Low walls count (they are 0.6 m high).
    This catches a slit at a corner where two walls do not meet.
    """
    x0, x1, y0, y1 = PLAN["house"]
    mid = WALL_T / 2
    door_gaps = [
        ("south", opening(FRONT_DOOR_X)),
        ("north", opening(GARDEN_DOOR_X)),
    ]
    ground_rooms = ("room_foyer", "room_living", "room_kitchen", "room_bath")
    lines = {
        "south": [(x, y0 + mid) for x in frange(x0 + mid, x1 - mid)],
        "north": [(x, y1 - mid) for x in frange(x0 + mid, x1 - mid)],
        "west": [(x0 + mid, y) for y in frange(y0 + mid, y1 - mid)],
        "east": [(x1 - mid, y) for y in frange(y0 + mid, y1 - mid)],
    }
    gaps = []
    for side, points in lines.items():
        for x, y in points:
            along = x if side in ("south", "north") else y
            if any(s == side and lo <= along <= hi for s, (lo, hi) in door_gaps):
                continue
            volume = (x - 0.01, x + 0.01, y - 0.01, y + 0.01, 0.25, 0.35)
            if not boxes_in_volume(volume, only=ground_rooms):
                gaps.append((side, round(x, 2), round(y, 2)))
    log(f"outer wall sealed at knee height: {len(gaps)} gaps")
    for side, x, y in gaps[:6]:
        problems.append(f"outer wall gap on the {side} side at x {x}, y {y}")


def frange(start, stop, step=0.25):
    values, value = [], start
    while value <= stop + 1e-9:
        values.append(value)
        value += step
    return values


def check_mailbox(problems):
    """The mailbox must not stand inside the fence."""
    volume = (MAILBOX_X - 0.2, MAILBOX_X + 0.2, MAILBOX_Y - 0.125, MAILBOX_Y + 0.125, MAILBOX_Z, MAILBOX_Z + 1.25)
    for name in boxes_in_volume(volume, only=("room_front",)):
        problems.append("the mailbox is inside the fence or the yard geometry")


def check_connections(problems):
    """Every doorway sits on a wall the two rooms really share, and the walk order works."""
    # (room A, room B, door centre along the shared wall or None for an open join, opening width, label)
    connections = [
        ("yard", "foyer", FRONT_DOOR_X, DOOR_W, "front door"),
        ("foyer", "living", FOYER_LIVING_X, FOYER_OPEN_W, "wide opening"),
        ("living", "kitchen", LIVING_KITCHEN_Y, DOOR_W, "kitchen door"),
        ("kitchen", "hall", None, DOOR_W, "open join (the L)"),
        ("hall", "bath", BATH_HALL_Y, DOOR_W, "bathroom door"),
        ("hall", "garden", GARDEN_DOOR_X, DOOR_W, "garden door"),
        ("corridor", "bedroom", BEDROOM_DOOR_X, DOOR_W, "bedroom door"),
        ("corridor", "study", STUDY_DOOR_Y, DOOR_W, "study door"),
    ]
    graph = {key: set() for key in PLAN}
    log("connections")
    for a, b, center, width, label in connections:
        edge = shared_edge(PLAN[a], PLAN[b])
        if edge is None:
            problems.append(f"{label}: {a} and {b} do not share a wall")
            continue
        lo, hi = (center - width / 2, center + width / 2) if center is not None else (edge[1], edge[1] + width)
        if lo < edge[1] - 1e-9 or hi > edge[2] + 1e-9:
            problems.append(f"{label}: opening {lo:.2f}..{hi:.2f} is outside the shared wall {edge[1]}..{edge[2]}")
        log(f"  {a:<9} - {b:<9} {label:<18} opening {lo:.2f}..{hi:.2f} on wall {edge[1]:.2f}..{edge[2]:.2f}")
        graph[a].add(b)
        graph[b].add(a)
    # The stairs join the living room (bottom) and the corridor (top).
    graph["living"].add("corridor")
    graph["corridor"].add("living")
    log("  living    - corridor  stairs")
    if "garden" in graph["bath"] or "bath" in graph["garden"]:
        problems.append("the bathroom must have no door to the garden")
    seen, todo = set(), ["yard"]
    while todo:
        room = todo.pop()
        if room not in seen:
            seen.add(room)
            todo.extend(graph[room])
    for key in ("yard", "foyer", "living", "kitchen", "hall", "bath", "garden", "corridor", "bedroom", "study"):
        if key not in seen:
            problems.append(f"{key}: cannot be reached from the street")
    for a, b in zip(WALK_ORDER, WALK_ORDER[1:]):
        if b not in graph[a]:
            problems.append(f"walk order: {a} does not connect to {b}")
    log("  walk order: " + " > ".join(WALK_ORDER))


def run_checks(collections):
    """Check names, types, collections, sizes and the plan, and print the table. Calls fail() on any problem."""
    problems = []
    all_objects = list(bpy.data.objects)

    for name, (kind, collection_name) in REQUIRED.items():
        found = [o for o in all_objects if o.name == name]
        clones = [o.name for o in all_objects if o.name.startswith(name + ".")]
        if len(found) != 1 or clones:
            problems.append(f"{name}: expected exactly one object, found {len(found)} and copies {clones}")
            continue
        obj = found[0]
        if obj.type != kind:
            problems.append(f"{name}: type is {obj.type}, expected {kind}")
        if [c.name for c in obj.users_collection] != [collection_name]:
            problems.append(f"{name}: in {[c.name for c in obj.users_collection]}, expected {collection_name}")
        if kind == "MESH" and len(obj.data.polygons) == 0:
            problems.append(f"{name}: mesh has no faces")
        biggest = max(obj.dimensions)
        if biggest < SIZE_MIN or biggest > SIZE_MAX:
            problems.append(f"{name}: longest side {biggest:.2f} m is outside {SIZE_MIN}..{SIZE_MAX} m")

    # Nothing else is allowed in the scene: no invented names.
    for obj in all_objects:
        if obj.name not in REQUIRED:
            problems.append(f"{obj.name}: not in the list of required names")
    for name in COLLECTIONS:
        if name not in collections or name not in bpy.data.collections:
            problems.append(f"collection {name} is missing")
    # Each room is one mesh object: the room names must be MESH and not parents of anything.
    for name in ROOM_NAMES:
        obj = bpy.data.objects.get(name)
        if obj is not None and (obj.type != "MESH" or obj.children):
            problems.append(f"{name}: a room must be one mesh object with no children")

    log("name           type   collection          faces    x (m)    y (m)    z (m)")
    for name in REQUIRED:
        obj = bpy.data.objects.get(name)
        if obj is None:
            continue
        x, y, z = obj.dimensions
        log(
            f"{name:<14} {obj.type:<6} {obj.users_collection[0].name:<18} "
            f"{len(obj.data.polygons):>5}  {x:>7.2f}  {y:>7.2f}  {z:>7.2f}"
        )

    check_plan(problems)

    for problem in problems:
        log(f"problem: {problem}")
    if problems:
        fail(f"{len(problems)} check(s) failed")
    log("OK: names, room sizes, connections, stairs landings, walking space and object sizes all pass")


# ---------------------------------------------------------------- files


def next_blend_number():
    """One more than the highest house_NNN.blend (or its previews), so a new run is always the newest.

    Never overwrites, and never fills a gap left by files the Owner deleted.
    """
    highest = 0
    for folder in (BLEND_DIR, PREVIEW_DIR):
        for path in folder.glob("house_[0-9][0-9][0-9]*"):
            highest = max(highest, int(path.name[6:9]))
    return highest + 1


# ---------------------------------------------------------------- previews


def setup_workbench(scene):
    """Plain look: Workbench, grey material colour, outline and cavity so shapes read."""
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.image_settings.file_format = "PNG"
    shading = scene.display.shading
    settings = {
        "light": "STUDIO",
        "color_type": "MATERIAL",
        "show_object_outline": True,
        "show_cavity": True,
    }
    for key, value in settings.items():
        try:
            setattr(shading, key, value)
        except Exception as error:  # a name can differ between Blender versions
            log(f"note: could not set shading.{key}: {error!r}")
    # Shadows from a slanted light make the walls readable.
    for target, key, value in [
        (shading, "show_shadows", True),
        (shading, "shadow_intensity", 0.6),
        (scene.display, "light_direction", (0.6, -0.5, -0.45)),
    ]:
        try:
            setattr(target, key, value)
        except Exception as error:
            log(f"note: could not set {key}: {error!r}")


def make_camera(scene, name, location, target=None, rotation=None, ortho_scale=None, lens=28, clip=(0.1, 500.0)):
    data = bpy.data.cameras.new(name)
    data.clip_start, data.clip_end = clip
    if ortho_scale is None:
        data.lens = lens
    else:
        data.type = "ORTHO"
        data.ortho_scale = ortho_scale
    cam = bpy.data.objects.new(name, data)
    scene.collection.objects.link(cam)
    cam.location = location
    if target is not None:
        direction = Vector(target) - Vector(location)
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    else:
        cam.rotation_euler = rotation
    scene.camera = cam
    return cam


def render_view(scene, cam, size, path):
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(path)
    path.unlink(missing_ok=True)
    bpy.ops.render.render(write_still=True)
    if not path.exists() or path.stat().st_size == 0:
        fail(f"{path} was not created")
    log(f"rendered {path} ({size[0]}x{size[1]})")


def render_previews(number):
    scene = bpy.context.scene
    setup_workbench(scene)
    upstairs = bpy.data.collections["blockout_upstairs"]
    taxi = bpy.data.objects["taxi"]
    d90 = math.radians(90)
    prefix = PREVIEW_DIR / f"house_{number:03d}"

    # 1. Top view. First floor hidden so the ground floor plan is visible. Perspective (not ortho)
    # straight down: flat walls from exactly above are invisible in grey. Sees about 67 x 50 m.
    cam = make_camera(scene, "view_top", (0, 0, 75), rotation=(0, 0, 0), lens=40, clip=(1, 300))
    upstairs.hide_render = True
    render_view(scene, cam, (1600, 1200), Path(f"{prefix}_top.png"))
    upstairs.hide_render = False

    # 2. Front view from the street: flat elevation, camera on the street looking north (+Y).
    # The taxi is hidden for this one so it does not stand in front of the door.
    cam = make_camera(scene, "view_front", (0, -18, 6), rotation=(d90, 0, 0), ortho_scale=44, clip=(0.1, 200))
    taxi.hide_render = True
    render_view(scene, cam, (1600, 900), Path(f"{prefix}_front.png"))
    taxi.hide_render = False

    # 3. Side cut: camera east of the house looking west (-X). Near clipping removes everything
    # with x > cut_x, which cuts the house open along a plane through the foyer, living room,
    # stairs and bedroom. Stairs are at x -9.75..-8.25, so they show as a side profile.
    cut_x, cam_x = -4.25, 40.0
    cam = make_camera(
        scene, "view_side_cut", (cam_x, 6, 3.5), rotation=(d90, 0, d90), ortho_scale=38,
        clip=(cam_x - cut_x, cam_x + 15),
    )
    render_view(scene, cam, (1800, 1080), Path(f"{prefix}_side_cut.png"))

    # 4. Perspective from the street corner: on the street, just beyond the front left corner of the
    # lot (the lot corner is at x -14, y -12), looking at the house.
    cam = make_camera(scene, "view_corner", (-17, -16, 7), target=(0, 2, 2.5), lens=24)
    render_view(scene, cam, (1600, 1000), Path(f"{prefix}_corner.png"))


def main():
    log(f"Blender {bpy.app.version_string}")
    log(
        f"sizes chosen: wall {WALL_T} m, floor slab {FLOOR_T} m, wall height {WALL_H} m, "
        f"first floor top {FLOOR2_TOP:.1f} m, low wall {LOW_H} m, door {DOOR_W} x {DOOR_H} m, "
        f"foyer opening {FOYER_OPEN_W} m, stairs {STAIR_W} m wide, {STAIR_STEPS} steps, landings {LANDING} m"
    )
    BLEND_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    collections = build_scene()
    # Check in memory BEFORE writing anything, so a failed run leaves no files.
    run_checks(collections)

    number = next_blend_number()
    blend_path = BLEND_DIR / f"house_{number:03d}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), copy=True)
    log(f"saved {blend_path}")

    # Cameras are only for the previews, so they are made after the save.
    render_previews(number)
    log("OK: all checks passed")


if __name__ == "__main__":
    # Blender exits 0 after an uncaught Python error, so turn any error into exit code 1.
    try:
        main()
    except Exception as error:
        fail(f"unexpected error: {error!r}")
