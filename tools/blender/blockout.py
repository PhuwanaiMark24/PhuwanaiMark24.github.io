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
Part 3 (Owner request, Dec 15): a new first floor. The corridor runs to the east end of the house and ends in a window,
the study (x 2..10, y -4..7) is entered from the corridor through door_study in the middle of its north wall, the bedroom
is bigger and has a balcony (door_balcony, parapet 1.0 m) over the foyer, and the study has four reserved wall zones
(zone_study_*). The checks for these parts have a self test that can fail on purpose.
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
    "bedroom": (-7.75, 1.75, -2.0, 7.0),  # first floor, part of room_bedroom (part 3: 9.5 x 9 m)
    "corridor": (-10, 10, 7.0, 10),  # first floor, part of room_bedroom. Part 3: runs to the east end of the house
    "balcony": (-7.75, 0, -4, -2),  # first floor, part of room_bedroom: a slab over the foyer, south of the bedroom
    "study": (2, 10, -4, 7.0),  # part 3: 8 x 11 m, its south wall is the front facade, the door is on the north wall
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
NO_WALL_CHECK = ("house", "garden", "stairwell", "balcony")

# Door centres (a coordinate along the wall that holds the door).
FRONT_DOOR_X = -5.0  # also the centre of the path, the gate and the foyer opening
FOYER_LIVING_X = -5.0
LIVING_KITCHEN_Y = 1.8
BATH_HALL_Y = 6.5
GARDEN_DOOR_X = 8.0
BEDROOM_DOOR_X = -3.5
STUDY_DOOR_X = (PLAN["study"][0] + PLAN["study"][1]) / 2  # the middle of the study wall that faces the corridor: 6.0
BALCONY_DOOR_X = (PLAN["balcony"][0] + PLAN["balcony"][1]) / 2  # the middle of the balcony: -3.875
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

# ---- first floor, part 3 (Owner request, Dec 15) ----
WINDOW_W = 1.2  # corridor end window: a plain opening in the east wall, no frame model yet
WINDOW_SILL = 0.9  # from the floor to the bottom of the opening
WINDOW_H = 1.2  # opening height (the top is 2.1 m above the floor, the same as a door)
WINDOW_CENTER_Y = (PLAN["corridor"][2] + WALL_T + PLAN["corridor"][3] - WALL_T) / 2  # the middle of the corridor: 8.5
PARAPET_H = 1.0  # balcony parapet height above the balcony floor
# The big bedroom window for large curtains (Owner decision, Dec 15): in the bedroom south wall, east of door_balcony,
# on the balcony side, from the floor up to 2.4 m. Curtains are modelled later (ticket 20).
WINDOW_BEDROOM_W = 2.5
WINDOW_BEDROOM_H = 2.4
WINDOW_BEDROOM_X = -1.65  # centre. The opening is x -2.9 to -0.4: 0.425 m from the door opening, 1.9 m from the east wall
WINDOW_BEDROOM_GAP_MIN = 0.3  # to door_balcony and to the side walls
DOOR_CENTER_TOL = 0.05  # a door must be this close to the middle of its wall (m)
FREE_WALL_MIN = 3.0  # each side wall of the study keeps this much free wall next to the door wall (m)
GAP_MIN = WALL_T  # bedroom and study keep at least one wall thickness between them

# Wall zones of the study, reserved for later modelling: name -> (x0, x1, y0, y1, z0, z1) with z above the floor.
# You come in through the door on the north wall and look south (-Y): ahead is the desk with the laptop,
# on the LEFT (east) wall the bookshelf, on the RIGHT (west) wall the kanban board and the certificates
# (the same things as the v2 room: dark bookshelf on the left, cork board on the right).
# The north wall (the door wall) has no zone, and each side wall stays free from its last zone to the door wall.
STUDY_ZONES = {
    "zone_study_desk": (STUDY_DOOR_X - 1.5, STUDY_DOOR_X + 1.5, -3.75, -2.75, 0.0, 0.75),  # against the south wall, in line with the door
    "zone_study_bookshelf": (9.35, 9.75, -2.5, 1.0, 0.0, 2.2),  # east wall, 3.5 m long, 0.4 m deep
    "zone_study_kanban": (2.25, 2.35, -2.5, 0.5, 0.9, 2.4),  # west wall, 3.0 m wide
    "zone_study_certificates": (2.25, 2.35, 0.9, 2.3, 1.2, 2.2),  # west wall, 1.4 m wide, next to the kanban board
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
    "door_balcony": ("MESH", "blockout_upstairs"),
    "window_bedroom": ("MESH", "blockout_upstairs"),
    "zone_study_desk": ("MESH", "blockout_upstairs"),
    "zone_study_bookshelf": ("MESH", "blockout_upstairs"),
    "zone_study_kanban": ("MESH", "blockout_upstairs"),
    "zone_study_certificates": ("MESH", "blockout_upstairs"),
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

    openings: list of (start, end) or (start, end, opening_height) along the length axis, in world metres.
    Each opening is DOOR_H high unless it gives its own height, with a lintel box above it.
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
    for a, b, *own_height in sorted(openings):
        if a > cursor:
            piece(cursor, a, z0, z0 + height)
        piece(a, b, z0 + (own_height[0] if own_height else DOOR_H), z0 + height)  # lintel above the opening
        cursor = b
    if hi > cursor:
        piece(cursor, hi, z0, z0 + height)


def add_window_wall(bm, x0, x1, y0, y1, z0, height, center, width, sill, window_h):
    """A wall along Y with one plain window opening (no frame): boxes left and right, under the sill, over the top.

    center and width are along Y, in world metres. sill is the height of the bottom of the opening above z0.
    """
    a, b = center - width / 2, center + width / 2
    add_box(bm, x0, x1, y0, a, z0, z0 + height)
    add_box(bm, x0, x1, b, y1, z0, z0 + height)
    add_box(bm, x0, x1, a, b, z0, z0 + sill)
    add_box(bm, x0, x1, a, b, z0 + sill + window_h, z0 + height)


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
    add_balcony(bm)  # slab over the foyer, with its parapet
    window_a, window_b = opening(WINDOW_BEDROOM_X, WINDOW_BEDROOM_W)
    add_wall(  # bedroom south: the door to the balcony and the big window
        bm, bx0, bx1, by0, by0 + t, z0, WALL_H,
        openings=[opening(BALCONY_DOOR_X), (window_a, window_b, WINDOW_BEDROOM_H)],
    )
    add_wall(bm, bx0, bx0 + t, by0 + t, by1 - t, z0, WALL_H)  # bedroom west (beside the stairwell)
    add_wall(bm, bx1 - t, bx1, by0 + t, by1 - t, z0, WALL_H)  # bedroom east
    add_wall(bm, bx0, bx1, by1 - t, by1, z0, WALL_H, openings=[opening(BEDROOM_DOOR_X)])  # bedroom north, door to the corridor
    # Corridor south wall starts at the bedroom west edge, so the corridor is open over the stairs top.
    # It runs to the east end of the house and has the two doors (bedroom, study).
    add_wall(bm, bx0, cx1, cy0, cy0 + t, z0, WALL_H, openings=[opening(BEDROOM_DOOR_X), opening(STUDY_DOOR_X)])
    add_wall(bm, cx0, cx0 + t, cy0, cy1 - t, z0, WALL_H)  # corridor west
    add_wall(bm, cx0, cx1, cy1 - t, cy1, z0, WALL_H)  # corridor north
    add_window_wall(bm, cx1 - t, cx1, cy0 + t, cy1 - t, z0, WALL_H, WINDOW_CENTER_Y, WINDOW_W, WINDOW_SILL, WINDOW_H)  # corridor east end, the window
    return make_object("room_bedroom", bm)


def add_balcony(bm, parapet_h=PARAPET_H):
    """The balcony slab and a parapet on its south, west and east edges. The north side is the bedroom wall."""
    kx0, kx1, ky0, ky1 = PLAN["balcony"]
    t = WALL_T
    add_floor(bm, kx0, kx1, ky0, ky1, z_top=FLOOR2_TOP)
    add_wall(bm, kx0, kx1, ky0, ky0 + t, FLOOR2_TOP, parapet_h)
    add_wall(bm, kx0, kx0 + t, ky0 + t, ky1, FLOOR2_TOP, parapet_h)
    add_wall(bm, kx1 - t, kx1, ky0 + t, ky1, FLOOR2_TOP, parapet_h)


def build_study():
    z0, t = FLOOR2_TOP, WALL_T
    x0, x1, y0, y1 = PLAN["study"]
    bm = bmesh.new()
    add_floor(bm, x0, x1, y0, y1, z_top=FLOOR2_TOP)
    add_wall(bm, x0, x1, y1 - t, y1, z0, WALL_H, openings=[opening(STUDY_DOOR_X)])  # north, the door from the corridor, in the middle
    add_wall(bm, x0, x0 + t, y0 + t, y1 - t, z0, WALL_H)  # west
    add_wall(bm, x0, x1, y0, y0 + t, z0, WALL_H)  # south, the front facade of the house
    add_wall(bm, x1 - t, x1, y0 + t, y1 - t, z0, WALL_H)  # east (full height now: the bookshelf zone stands on it)
    return make_object("room_study", bm)


def build_window_bedroom():
    """A wire box that fills the big bedroom window opening (it marks the place for the curtains, no frame model)."""
    a, b = opening(WINDOW_BEDROOM_X, WINDOW_BEDROOM_W)
    y0 = PLAN["bedroom"][2]
    bm = bmesh.new()
    add_box(bm, a, b, y0, y0 + WALL_T, FLOOR2_TOP, FLOOR2_TOP + WINDOW_BEDROOM_H)
    obj = make_object("window_bedroom", bm)
    BOXES.pop("window_bedroom", None)  # the area checks only look at rooms
    obj.display_type = "WIRE"
    return obj


def build_zone(name):
    """A plain box that only reserves a place in the study (no modelling). Shown as a wire frame."""
    x0, x1, y0, y1, z0, z1 = STUDY_ZONES[name]
    bm = bmesh.new()
    add_box(bm, x0, x1, y0, y1, FLOOR2_TOP + z0, FLOOR2_TOP + z1)
    obj = make_object(name, bm)
    BOXES.pop(name, None)  # the area checks only look at rooms
    obj.display_type = "WIRE"
    return obj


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
        # The study wall that faces the corridor is the study north wall (y 6.75 to 7.0) plus the corridor south wall
        # (y 7.0 to 7.25), so the door sits in the middle of both, at y 7.0.
        build_door(
            "door_study",
            (DOOR_W, 0.08, DOOR_H),
            (STUDY_DOOR_X, PLAN["study"][3], FLOOR2_TOP + DOOR_H / 2),
        ),
        build_door(
            "door_balcony",
            (DOOR_W, 0.08, DOOR_H),
            (BALCONY_DOOR_X, PLAN["bedroom"][2] + WALL_T / 2, FLOOR2_TOP + DOOR_H / 2),
        ),
        build_window_bedroom(),
        *[build_zone(name) for name in STUDY_ZONES],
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
    for key in ("stairwell", "bedroom", "corridor", "balcony", "study"):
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

    log("first floor, part 3 (study door, corridor window, balcony parapet, study zones)")
    check_upstairs(problems)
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


# ---------------------------------------------------------------- first floor checks (part 3)
# Each check takes plain data and returns (problems, text). self_test_upstairs() feeds each one bad data
# and requires a problem, so a check that can never fail is caught.


def covered(boxes, x, y, z):
    """True if a box (x0, x1, y0, y1, z0, z1) contains the point."""
    return any(b[0] < x < b[1] and b[2] < y < b[3] and b[4] < z < b[5] for b in boxes)


def open_runs(boxes, axis, lo, hi, fixed, step=0.01):
    """The open stretches (start, end) along an axis ("x", "y" or "z") where no box stands.

    fixed: the other two coordinates, for example {"y": 6.875, "z": 4.2}. The scan samples every `step` metres.
    """
    runs, start, value = [], None, lo + step / 2
    while value < hi:
        point = dict(fixed)
        point[axis] = value
        free = not covered(boxes, point["x"], point["y"], point["z"])
        if free and start is None:
            start = value
        if not free and start is not None:
            runs.append((start, value))
            start = None
        value += step
    if start is not None:
        runs.append((start, value))
    return runs


def check_door_centered(label, boxes, door_x, line_y, wall_x0, wall_x1, z, tol=DOOR_CENTER_TOL):
    """The door object and the opening in the wall are both in the middle of the wall (within tol)."""
    problems = []
    middle = (wall_x0 + wall_x1) / 2
    if abs(door_x - middle) > tol:
        problems.append(f"{label}: the door object is at x {door_x:.3f}, the wall middle is {middle:.3f} (more than {tol} m off)")
    # The opening that holds the door (a wall may have other openings, for example the big bedroom window).
    runs = [r for r in open_runs(boxes, "x", wall_x0, wall_x1, {"y": line_y, "z": z}) if r[0] <= door_x <= r[1]]
    if len(runs) != 1:
        problems.append(f"{label}: no opening in the wall where the door object stands (x {door_x:.3f})")
        return problems, f"{label}: no opening at the door"
    a, b = runs[0]
    centre = (a + b) / 2
    if abs(centre - middle) > tol:
        problems.append(f"{label}: the opening {a:.2f}..{b:.2f} is centred at {centre:.3f}, the wall middle is {middle:.3f} (more than {tol} m off)")
    if abs((b - a) - DOOR_W) > 0.03:
        problems.append(f"{label}: the opening is {b - a:.2f} m wide, expected {DOOR_W} m")
    return problems, f"{label}: wall {wall_x0}..{wall_x1} middle {middle:.3f}, opening {a:.2f}..{b:.2f} centre {centre:.3f}, door object {door_x:.3f}"


def check_window(boxes, wall_x, base_z):
    """The corridor end window: one opening of WINDOW_W wide, WINDOW_H high, with the sill WINDOW_SILL above the floor,
    in the middle of the corridor. Measured by sampling the real boxes through the wall (wall_x is the wall middle)."""
    problems = []
    inner_y0, inner_y1 = PLAN["corridor"][2] + WALL_T, PLAN["corridor"][3] - WALL_T
    z_mid = base_z + WINDOW_SILL + WINDOW_H / 2
    runs = open_runs(boxes, "y", inner_y0, inner_y1, {"x": wall_x, "z": z_mid})
    if len(runs) != 1:
        problems.append(f"corridor window: expected one opening at eye level, found {len(runs)}")
        return problems, f"corridor window: {len(runs)} openings"
    a, b = runs[0]
    if abs((b - a) - WINDOW_W) > 0.03:
        problems.append(f"corridor window: {b - a:.2f} m wide, expected {WINDOW_W} m")
    if abs((a + b) / 2 - WINDOW_CENTER_Y) > DOOR_CENTER_TOL:
        problems.append(f"corridor window: centred at y {(a + b) / 2:.2f}, the corridor middle is {WINDOW_CENTER_Y:.2f}")
    up = open_runs(boxes, "z", base_z, base_z + WALL_H, {"x": wall_x, "y": WINDOW_CENTER_Y})
    if len(up) != 1:
        problems.append(f"corridor window: expected one opening going up, found {len(up)}")
        return problems, "corridor window: bad height"
    z0, z1 = up[0]
    if abs((z0 - base_z) - WINDOW_SILL) > 0.03:
        problems.append(f"corridor window: sill is {z0 - base_z:.2f} m above the floor, expected {WINDOW_SILL} m")
    if abs((z1 - z0) - WINDOW_H) > 0.03:
        problems.append(f"corridor window: {z1 - z0:.2f} m high, expected {WINDOW_H} m")
    return problems, f"corridor window: {b - a:.2f} m wide, sill {z0 - base_z:.2f} m, {z1 - z0:.2f} m high, centre y {(a + b) / 2:.2f}"


def check_window_bedroom(boxes, marker, door_x, line_y, wall_x0, wall_x1, base_z, gap_min=WINDOW_BEDROOM_GAP_MIN):
    """The big bedroom window: an opening WINDOW_BEDROOM_W wide, from the floor up to WINDOW_BEDROOM_H, in the bedroom
    south wall, at least gap_min from the door opening and from the side walls. marker is the wire box
    (x0, x1, z0, z1, z measured from the floor) and must fill the opening. Measured in the real boxes."""
    problems = []
    z_mid = base_z + 1.0
    runs = open_runs(boxes, "x", wall_x0, wall_x1, {"y": line_y, "z": z_mid})
    windows = [r for r in runs if r[1] - r[0] > DOOR_W + 0.1]  # the door run is DOOR_W wide, the window is wider
    doors = [r for r in runs if r[0] <= door_x <= r[1]]
    if len(windows) != 1 or len(doors) != 1:
        problems.append(f"bedroom window: expected one window opening and one door opening, found {len(windows)} and {len(doors)}")
        return problems, "bedroom window: not found"
    a, b = windows[0]
    d0, d1 = doors[0]
    inner0, inner1 = wall_x0 + WALL_T, wall_x1 - WALL_T
    if abs((b - a) - WINDOW_BEDROOM_W) > 0.03:
        problems.append(f"bedroom window: {b - a:.2f} m wide, expected {WINDOW_BEDROOM_W} m")
    door_gap = a - d1 if a >= d1 else d0 - b
    if door_gap < gap_min - 0.02:
        problems.append(f"bedroom window: only {door_gap:.2f} m from the door opening, minimum {gap_min} m")
    wall_gap = min(a - inner0, inner1 - b)
    if wall_gap < gap_min - 0.02:
        problems.append(f"bedroom window: only {wall_gap:.2f} m from a side wall, minimum {gap_min} m")
    up = open_runs(boxes, "z", base_z, base_z + WALL_H, {"x": (a + b) / 2, "y": line_y})
    if len(up) != 1:
        problems.append(f"bedroom window: expected one opening going up, found {len(up)}")
        return problems, "bedroom window: bad height"
    z0, z1 = up[0][0] - base_z, up[0][1] - base_z
    if z0 > 0.03:
        problems.append(f"bedroom window: starts {z0:.2f} m above the floor, expected the floor")
    if abs(z1 - WINDOW_BEDROOM_H) > 0.03:
        problems.append(f"bedroom window: {z1:.2f} m high, expected {WINDOW_BEDROOM_H} m")
    if marker is None or abs(marker[0] - a) > 0.03 or abs(marker[1] - b) > 0.03 or abs(marker[3] - z1) > 0.03:
        problems.append(f"window_bedroom marker {marker} does not fill the opening x {a:.2f}..{b:.2f}, height {z1:.2f}")
    return problems, f"bedroom window: x {a:.2f}..{b:.2f} ({b - a:.2f} m wide), floor to {z1:.2f} m, {door_gap:.2f} m from the door opening, {wall_gap:.2f} m from a side wall"


def check_parapet(boxes, rect, floor_z, height):
    """The balcony parapet is `height` above the balcony floor along its south, west and east edges (not the north side)."""
    problems = []
    x0, x1, y0, y1 = rect
    mid = WALL_T / 2
    end = 0.005  # the last sample stays this far inside the end, because a box edge itself does not count as inside
    points = (
        [(x, y0 + mid) for x in frange(x0 + mid, x1 - mid)] + [(x0 + end, y0 + mid), (x1 - end, y0 + mid)]  # south, with both corners
        + [(x0 + mid, y) for y in frange(y0 + mid, y1 - 0.1)] + [(x0 + mid, y1 - end)]  # west, up to the bedroom wall
        + [(x1 - mid, y) for y in frange(y0 + mid, y1 - 0.1)] + [(x1 - mid, y1 - end)]  # east, up to the bedroom wall
    )
    tops = set()
    for x, y in points:
        stacks = [b for b in boxes if b[0] < x < b[1] and b[2] < y < b[3] and b[4] <= floor_z + 1e-6 and b[5] > floor_z + 0.05]
        if not stacks:
            problems.append(f"balcony parapet is missing at x {x:.2f}, y {y:.2f}")
            continue
        top = max(b[5] for b in stacks) - floor_z
        tops.add(round(top, 4))
        if abs(top - height) > 0.001:
            problems.append(f"balcony parapet is {top:.3f} m high at x {x:.2f}, y {y:.2f}, expected {height} m")
    return problems, f"balcony parapet: {len(points)} points along 3 sides, heights {sorted(tops)} m (expected {height})"


def check_gap(a, b, minimum, label):
    gap = rect_gap(a, b)
    problems = [f"{label}: only {gap:.2f} m apart, minimum {minimum} m"] if gap < minimum - 1e-9 else []
    return problems, f"{label}: {gap:.2f} m apart (minimum {minimum})"


def check_zones(zones, study, door_x, free_min=FREE_WALL_MIN):
    """The study wall zones: all four exist, inside the walls, no overlap, desk straight ahead of the door, bookshelf on the
    left (east) wall, kanban board and certificates on the right (west) wall, free wall next to the door wall."""
    problems = []
    t = WALL_T
    ix0, ix1, iy0, iy1 = study[0] + t, study[1] - t, study[2] + t, study[3] - t
    names = ["zone_study_desk", "zone_study_bookshelf", "zone_study_kanban", "zone_study_certificates"]
    for n in names:
        if n not in zones:
            problems.append(f"{n} is missing")
    if problems:
        return problems, "study zones: missing"
    for n, (x0, x1, y0, y1, z0, z1) in zones.items():
        if x0 < ix0 - 1e-9 or x1 > ix1 + 1e-9 or y0 < iy0 - 1e-9 or y1 > iy1 + 1e-9 or z0 < 0 or z1 > WALL_H or z1 <= z0:
            problems.append(f"{n}: not inside the study walls (x {ix0}..{ix1}, y {iy0}..{iy1}, height 0..{WALL_H})")
        if y1 > iy1 - free_min + 1e-9:
            problems.append(f"{n}: reaches y {y1}, closer than {free_min} m to the door wall (that wall must stay free)")
    d, shelf, board, cert = (zones[n] for n in names)
    if abs((d[0] + d[1]) / 2 - door_x) > DOOR_CENTER_TOL:
        problems.append(f"desk is centred at x {(d[0] + d[1]) / 2:.2f}, not straight ahead of the door (x {door_x:.2f})")
    if abs(d[2] - iy0) > 0.01:
        problems.append("desk does not stand against the far (south) wall")
    if not (shelf[0] + shelf[1]) / 2 > door_x or abs(shelf[1] - ix1) > 0.01:
        problems.append("bookshelf is not on the left (east) wall")
    for n, z in (("kanban board", board), ("certificates", cert)):
        if not (z[0] + z[1]) / 2 < door_x or abs(z[0] - ix0) > 0.01:
            problems.append(f"{n} is not on the right (west) wall")
    lane = (door_x - DOOR_W / 2, door_x + DOOR_W / 2)
    for n in names[1:]:
        if zones[n][0] < lane[1] and zones[n][1] > lane[0]:
            problems.append(f"{n} stands in the walking lane from the door to the desk")
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            za, zb = zones[a], zones[b]
            if all(min(za[2 * k + 1], zb[2 * k + 1]) - max(za[2 * k], zb[2 * k]) > 1e-9 for k in range(3)):
                problems.append(f"{a} and {b} overlap")
    free_east = iy1 - shelf[3]
    free_west = iy1 - max(board[3], cert[3])
    return problems, f"study zones: free wall next to the door wall: east {free_east:.2f} m, west {free_west:.2f} m (minimum {free_min}); north wall has none"


def fake_boxes(build):
    """Run a builder on a scratch bmesh and return the boxes it made (for the self test)."""
    bm = bmesh.new()
    build(bm)
    boxes = _BOXES_BY_BMESH.pop(id(bm), [])
    bm.free()
    return boxes


def self_test_upstairs():
    """Prove that each first floor check can fail. A check that stays silent on bad data stops the run."""
    bad = []

    def must_fail(label, result):
        if not result[0]:
            bad.append(f"{label} (did not complain about bad data)")

    def must_pass(label, result):
        if result[0]:
            bad.append(f"{label} (complained about good data: {result[0][:2]})")

    z = FLOOR2_TOP + 1.0
    wall = lambda opening_x: fake_boxes(lambda bm: add_wall(bm, 2, 10, 6.75, 7.0, FLOOR2_TOP, WALL_H, openings=[opening(opening_x)]))
    must_pass("door centred (good)", check_door_centered("t", wall(6.0), 6.0, 6.875, 2, 10, z))
    must_fail("door object 0.3 m off", check_door_centered("t", wall(6.0), 6.3, 6.875, 2, 10, z))
    must_fail("opening 0.4 m off", check_door_centered("t", wall(6.4), 6.0, 6.875, 2, 10, z))
    must_fail("no opening", check_door_centered("t", fake_boxes(lambda bm: add_wall(bm, 2, 10, 6.75, 7.0, FLOOR2_TOP, WALL_H)), 6.0, 6.875, 2, 10, z))

    cx1 = PLAN["corridor"][1]
    wx = cx1 - WALL_T / 2

    def window(center=WINDOW_CENTER_Y, width=WINDOW_W, sill=WINDOW_SILL, height=WINDOW_H):
        return fake_boxes(lambda bm: add_window_wall(bm, cx1 - WALL_T, cx1, PLAN["corridor"][2], PLAN["corridor"][3] - WALL_T, FLOOR2_TOP, WALL_H, center, width, sill, height))

    must_pass("window (good)", check_window(window(), wx, FLOOR2_TOP))
    must_fail("window missing", check_window(fake_boxes(lambda bm: add_wall(bm, cx1 - WALL_T, cx1, 7.0, 9.75, FLOOR2_TOP, WALL_H)), wx, FLOOR2_TOP))
    must_fail("window too narrow", check_window(window(width=0.8), wx, FLOOR2_TOP))
    must_fail("window sill too high", check_window(window(sill=1.2), wx, FLOOR2_TOP))
    must_fail("window off centre", check_window(window(center=8.0), wx, FLOOR2_TOP))

    bx0, bx1 = PLAN["bedroom"][0], PLAN["bedroom"][1]

    def bedroom_wall(window_x=WINDOW_BEDROOM_X, width=WINDOW_BEDROOM_W, height=WINDOW_BEDROOM_H, with_window=True):
        openings = [opening(BALCONY_DOOR_X)]
        if with_window:
            openings.append((window_x - width / 2, window_x + width / 2, height))
        return fake_boxes(lambda bm: add_wall(bm, bx0, bx1, -2.0, -1.75, FLOOR2_TOP, WALL_H, openings=openings))

    def window_check(boxes, marker=(WINDOW_BEDROOM_X - WINDOW_BEDROOM_W / 2, WINDOW_BEDROOM_X + WINDOW_BEDROOM_W / 2, 0.0, WINDOW_BEDROOM_H)):
        return check_window_bedroom(boxes, marker, BALCONY_DOOR_X, -1.875, bx0, bx1, FLOOR2_TOP)

    must_pass("bedroom window (good)", window_check(bedroom_wall()))
    must_fail("bedroom window missing", window_check(bedroom_wall(with_window=False)))
    must_fail("bedroom window too narrow", window_check(bedroom_wall(width=2.0)))
    must_fail("bedroom window only 0.1 m from the door", window_check(bedroom_wall(window_x=-3.225 + 1.25)))
    must_fail("bedroom window only 0.1 m from the side wall", window_check(bedroom_wall(window_x=1.5 - 0.1 - 1.25)))
    must_fail("bedroom window too low (2.0 m)", window_check(bedroom_wall(height=2.0)))
    must_fail("bedroom window marker in the wrong place", window_check(bedroom_wall(), marker=(-6.0, -3.5, 0.0, WINDOW_BEDROOM_H)))

    rect = PLAN["balcony"]
    must_pass("parapet 1.0 m (good)", check_parapet(fake_boxes(add_balcony), rect, FLOOR2_TOP, PARAPET_H))
    must_fail("parapet 1.2 m", check_parapet(fake_boxes(lambda bm: add_balcony(bm, parapet_h=1.2)), rect, FLOOR2_TOP, PARAPET_H))
    must_fail("parapet 0.8 m", check_parapet(fake_boxes(lambda bm: add_balcony(bm, parapet_h=0.8)), rect, FLOOR2_TOP, PARAPET_H))
    def short_west_parapet(bm):  # the west parapet stops 0.15 m before the bedroom wall: a gap you could step through
        kx0, kx1, ky0, ky1 = rect
        add_floor(bm, *rect, z_top=FLOOR2_TOP)
        add_wall(bm, kx0, kx1, ky0, ky0 + WALL_T, FLOOR2_TOP, PARAPET_H)
        add_wall(bm, kx0, kx0 + WALL_T, ky0 + WALL_T, ky1 - 0.15, FLOOR2_TOP, PARAPET_H)
        add_wall(bm, kx1 - WALL_T, kx1, ky0 + WALL_T, ky1, FLOOR2_TOP, PARAPET_H)

    must_fail("parapet ends 0.15 m short of the bedroom wall", check_parapet(fake_boxes(short_west_parapet), rect, FLOOR2_TOP, PARAPET_H))
    must_fail("no parapet",check_parapet(fake_boxes(lambda bm: add_floor(bm, *rect, z_top=FLOOR2_TOP)), rect, FLOOR2_TOP, PARAPET_H))

    must_pass("gap one wall thickness (good)", check_gap((0, 1, 0, 1), (1.25, 2, 0, 1), WALL_T, "t"))
    must_fail("gap too small", check_gap((0, 1, 0, 1), (1.1, 2, 0, 1), WALL_T, "t"))

    study = PLAN["study"]
    must_pass("zones (good)", check_zones(STUDY_ZONES, study, STUDY_DOOR_X))
    swapped = dict(STUDY_ZONES, zone_study_bookshelf=(2.25, 2.65, -2.5, 1.0, 0.0, 2.2))
    must_fail("bookshelf on the wrong wall", check_zones(swapped, study, STUDY_DOOR_X))
    must_fail("desk off the door line", check_zones(dict(STUDY_ZONES, zone_study_desk=(2.5, 5.5, -3.75, -2.75, 0.0, 0.75)), study, STUDY_DOOR_X))
    must_fail("zone on the door wall", check_zones(dict(STUDY_ZONES, zone_study_certificates=(2.25, 2.35, 4.5, 6.5, 1.2, 2.2)), study, STUDY_DOOR_X))
    must_fail("zone in the door lane", check_zones(dict(STUDY_ZONES, zone_study_kanban=(5.0, 7.0, -1.0, 0.0, 0.9, 2.4)), study, STUDY_DOOR_X))
    must_fail("zone outside the walls", check_zones(dict(STUDY_ZONES, zone_study_kanban=(1.0, 1.1, -2.5, 0.5, 0.9, 2.4)), study, STUDY_DOOR_X))
    must_fail("zones overlap", check_zones(dict(STUDY_ZONES, zone_study_certificates=(2.25, 2.35, 0.0, 1.5, 1.2, 2.2)), study, STUDY_DOOR_X))
    must_fail("zone missing", check_zones({k: v for k, v in STUDY_ZONES.items() if k != "zone_study_desk"}, study, STUDY_DOOR_X))
    if bad:
        fail("self test of the first floor checks: " + "; ".join(bad))
    log("self test (first floor): every new check fails on bad data and passes on good data")


def window_marker_bounds():
    """(x0, x1, z0, z1) of the window_bedroom marker, z measured from the first floor top."""
    verts = bpy.data.objects["window_bedroom"].data.vertices
    xs, zs = [v.co.x for v in verts], [v.co.z - FLOOR2_TOP for v in verts]
    return min(xs), max(xs), min(zs), max(zs)


def check_upstairs(problems):
    """Part 3: the study door, the corridor window, the balcony parapet, the gap, the study zones."""
    self_test_upstairs()
    bedroom_boxes, study_boxes = BOXES["room_bedroom"], BOXES["room_study"]
    t = WALL_T
    sx0, sx1, sy0, sy1 = PLAN["study"]
    cx0, cx1, cy0, cy1 = PLAN["corridor"]
    kx0, kx1, ky0, ky1 = PLAN["balcony"]
    z = FLOOR2_TOP + 1.0
    results = [
        check_door_centered("door_study, study wall", study_boxes, bpy.data.objects["door_study"].location.x, sy1 - t / 2, sx0, sx1, z),
        check_door_centered("door_study, corridor wall", bedroom_boxes, bpy.data.objects["door_study"].location.x, cy0 + t / 2, sx0, sx1, z),
        check_door_centered("door_balcony", bedroom_boxes, bpy.data.objects["door_balcony"].location.x, PLAN["bedroom"][2] + t / 2, kx0, kx1, z),
        check_window(bedroom_boxes, cx1 - t / 2, FLOOR2_TOP),
        check_window_bedroom(
            bedroom_boxes, window_marker_bounds(), bpy.data.objects["door_balcony"].location.x,
            PLAN["bedroom"][2] + t / 2, PLAN["bedroom"][0], PLAN["bedroom"][1], FLOOR2_TOP,
        ),
        check_parapet(bedroom_boxes, PLAN["balcony"], FLOOR2_TOP, PARAPET_H),
        check_gap(PLAN["bedroom"], PLAN["study"], GAP_MIN, "bedroom to study"),
        check_zones(STUDY_ZONES, PLAN["study"], STUDY_DOOR_X),
    ]
    for found, text in results:
        log(f"  {text}")
        problems += found
    if abs(sy0 - PLAN["house"][2]) > 1e-9:
        problems.append("the study south wall is not the front facade of the house")
    if abs(cx1 - PLAN["house"][1]) > 1e-9 or abs(cx0 - PLAN["house"][0]) > 1e-9:
        problems.append("the corridor does not run from the west wall to the east end of the house")
    door_study = bpy.data.objects["door_study"]
    log(f"  door_study at ({door_study.location.x:.3f}, {door_study.location.y:.3f}), study wall x {sx0}..{sx1}, y {sy1 - t}..{sy1} + corridor wall {cy0}..{cy0 + t}")
    study = PLAN["study"]
    log(f"  study {study}: {study[1] - study[0]} x {study[3] - study[2]} m outer, inside {study[1] - study[0] - 2 * t} x {study[3] - study[2] - 2 * t} m")
    bedroom = PLAN["bedroom"]
    log(f"  bedroom {bedroom}: {bedroom[1] - bedroom[0]} x {bedroom[3] - bedroom[2]} m outer, balcony {PLAN['balcony']}: {kx1 - kx0} x {ky1 - ky0} m")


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
        ("corridor", "study", STUDY_DOOR_X, DOOR_W, "study door"),
        ("bedroom", "balcony", BALCONY_DOOR_X, DOOR_W, "balcony door"),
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
    for key in ("yard", "foyer", "living", "kitchen", "hall", "bath", "garden", "corridor", "bedroom", "balcony", "study"):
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

    # 1b. Top view of the first floor only (part 3): the city, the ground floor floor plan and the garden are hidden,
    # so the corridor, the bedroom, the balcony and the study with its wall zones can be read.
    hidden = [bpy.data.collections[n] for n in ("blockout_city", "blockout_ground", "blockout_garden")]
    for collection in hidden:
        collection.hide_render = True
    cam = make_camera(scene, "view_top_first_floor", (0, 3, 40), rotation=(0, 0, 0), lens=40, clip=(1, 200))
    render_view(scene, cam, (1600, 1100), Path(f"{prefix}_top_first_floor.png"))
    for collection in hidden:
        collection.hide_render = False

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
