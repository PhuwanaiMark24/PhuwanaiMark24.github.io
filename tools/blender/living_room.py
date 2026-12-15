"""Ticket 16: the living room (furniture, hotspots, front door hook).

Run headless, from the repo root:
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\living_room.py

What it does:
  1. Opens the newest house_NNN.blend (the blockout plus the camera path).
  2. Takes the two placeholder boxes (sofa, TV) out of room_living and puts real pieces in their place:
     sofa, TV stand, TV, coffee table and a shelf from the Kenney Furniture Kit (CC0, kept outside the repo),
     and original low-poly shapes for what the kit does not have: book, white game controller,
     photo frames (empty planes), curtains.
  3. Makes tv_screen fit the new TV, adds the hotspot empties hs_*, and gives door_front a hinge and an
     open animation (the hook for the web).
  4. Checks everything IN MEMORY first (names, bounds, walls, stairs, path clearance, ...), including a self test
     that proves each check can fail. A failure prints the reason and exits with code 1 before a file is written.
  5. Saves the next numbered house_NNN.blend (never overwrites) and renders Workbench previews.

Blender is Z up. Coordinates are the blockout coordinates (metres). The living room is x -10..0, y 0..10.
Only Blender's built-in Python is used. blockout.py and camera_path.py are not changed and not run.
Story text: none. The hotspot empties only have a name.
"""

import collections
import hashlib
import json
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
import blockout  # only for numbers (PLAN, STAIRS, SOFA, TV) and the Workbench preview helpers

ASSETS_ROOT = Path(r"D:\Projects\portfolio-assets\v3")
BLEND_DIR = ASSETS_ROOT / "blend"
KIT_ROOT = ASSETS_ROOT / "sources" / "kenney_furniture-kit"
KIT_DIR = KIT_ROOT / "Models" / "GLTF format"
PATH_JSON = ASSETS_ROOT / "exports" / "path" / "house-path.json"
PREVIEW_ROOT = ASSETS_ROOT / "exports" / "living" / "previews"

WALL_T = blockout.WALL_T
LIVING = blockout.PLAN["living"]  # (-10, 0, 0, 10), outer edges
INNER = (LIVING[0] + WALL_T, LIVING[1] - WALL_T, LIVING[2] + WALL_T, LIVING[3] - WALL_T)  # inside the walls
WALL_GAP = 0.01  # furniture stands 1 cm away from a wall, so a wall test is never a coplanar tie

# Keep-out rectangles (x0, x1, y0, y1). Nothing new may stand here.
KEEP_OUT = {
    "stairs and landings": (blockout.STAIRS[0], blockout.STAIRS[1], 1.0, 8.5),
    "foyer opening": (-6.0, -4.0, 0.0, 1.0),  # the 2.0 m wide opening from the foyer, plus 0.75 m in front of it
}
CLEARANCE_MIN = 0.5  # metres from the camera path to every piece
SEATED_WINDOW_BEFORE = 1.5  # the sitting part of the path starts this far (along the path) before cam_stop_07_sofa
SEATED_EXEMPT = ("lr_sofa", "lr_coffee_table")  # the camera sits on the sofa and looks across the coffee table
HOTSPOT_MISS_WARN = 0.3  # report a stop whose view ray passes this far from its hotspot (m)

# What each camera stop looks at (a report, not a failing check).
STOP_TO_HOTSPOT = {
    "cam_stop_03_frames": "hs_frames",
    "cam_stop_03_cedt": "hs_cedt",
    "cam_stop_03_book": "hs_book",
    "cam_stop_03_controller": "hs_controller",
    "cam_stop_03_tv": "hs_tv",
    "cam_stop_07_sofa": "hs_tv",
    "cam_stop_07_tv": "hs_tv",
}

# Naming rule: TECH-PLAN 2.4 plus lr_<part> for the living room parts (the web does not look up lr_ names).
# Every name the blockout requires (rooms, doors, window, zones, taxi, ...) comes from blockout.REQUIRED, so a new
# required object needs no edit here. Importing blockout only defines things, it does not build or run anything.
NAME_RULE = re.compile(
    "^(" + "|".join(re.escape(n) for n in blockout.REQUIRED)
    + r"|cam_path|cam_stop_\d\d_[a-z]+"
    r"|key|alarm_clock|mirror_glass|laptop_screen|lamp_bulb"
    r"|hs_[a-z0-9]+(_[a-z0-9]+)*|lr_[a-z0-9]+(_[a-z0-9]+)*)$"
)
HOTSPOTS = ("hs_frames", "hs_cedt", "hs_book", "hs_controller", "hs_tv")
CHANGED_ON_PURPOSE = ("room_living", "tv_screen", "door_front")  # the only old objects this script may change

# ---- the plan of the room (metres) ----
SOFA_X, SOFA_Y = -4.25, 5.62  # centre of the sofa. The sofa stop of chapter 7 is at (-4.25, 5.65)
TABLE_X, TABLE_Y = -4.25, 7.2  # the book stop looks at (-4.25, 7.2, 0.5)
STAND_X = -4.25
SHELF_X = -0.25 - WALL_GAP - 0.256  # shelf centre: its back is 1 cm from the east wall (depth 0.512)
SHELF_Y = (3.71, 4.53, 5.35)  # three units side by side, y 3.30 to 5.76
SHELF_BOARD_TOP = 1.25  # top of the board the frames stand on (kit board 0.61 x 2.05)
CURTAINS = {"lr_curtain_left": (-7.2, -6.1), "lr_curtain_right": (-2.4, -1.3)}  # x ranges, on the north wall
CURTAIN_BOTTOM, CURTAIN_TOP = 0.2, 2.7

# One row per kit piece: object name, kit file, uniform scale, rotation about Z (degrees), centre x, centre y, z of the bottom.
# The kit pieces are small (about half of real size) and their front faces -Y, so every one is scaled up and turned.
KIT_PIECES = [
    ("lr_sofa", "loungeSofa", 2.05, 180, SOFA_X, SOFA_Y, 0.0),  # turned to face +Y (towards the TV)
    ("lr_coffee_table", "tableCoffee", 2.1, 0, TABLE_X, TABLE_Y, 0.0),
    ("lr_tv_stand", "cabinetTelevision", 1.65, 0, STAND_X, 9.75 - WALL_GAP - 0.2056, 0.0),  # back 1 cm from the north wall
    ("lr_tv", "televisionModern", 1.87, 0, STAND_X, None, None),  # y and z follow the stand
    ("lr_shelf_1", "bookcaseOpen", 2.05, -90, SHELF_X, SHELF_Y[0], 0.0),  # turned to face -X (into the room)
    ("lr_shelf_2", "bookcaseOpen", 2.05, -90, SHELF_X, SHELF_Y[1], 0.0),
    ("lr_shelf_3", "bookcaseOpen", 2.05, -90, SHELF_X, SHELF_Y[2], 0.0),
]
ORIGINAL_PARTS = ("lr_book", "lr_controller", "lr_frame_1", "lr_frame_2", "lr_frame_3", "lr_frame_cedt", "lr_curtain_left", "lr_curtain_right")

COLORS = {  # base colours of the original parts (the kit pieces keep their own materials)
    "lr_white": (0.93, 0.93, 0.93),
    "lr_dark": (0.12, 0.12, 0.14),
    "lr_book_cover": (0.45, 0.12, 0.12),
    "lr_book_pages": (0.92, 0.88, 0.76),
    "lr_frame_plane": (0.78, 0.74, 0.66),
    "lr_cloth": (0.55, 0.62, 0.72),
    "lr_rod": (0.35, 0.25, 0.18),
    "lr_screen": (0.05, 0.06, 0.07),
}


def log(message):
    print(f"[living_room] {message}", flush=True)


def fail(message):
    log(f"FAIL: {message}")
    sys.exit(1)


# ---------------------------------------------------------------- small helpers


def rounded(v, digits=4):
    return tuple(round(c, digits) for c in v)


def mesh_world_verts(obj):
    return [obj.matrix_world @ v.co for v in obj.data.vertices]


def world_bbox(obj):
    pts = mesh_world_verts(obj) if obj.type == "MESH" else [obj.matrix_world.translation]
    lo = Vector((min(p[i] for p in pts) for i in range(3)))
    hi = Vector((max(p[i] for p in pts) for i in range(3)))
    return lo, hi


def build_bvh(obj, walls_only=False):
    """BVH tree of an object in world space. walls_only drops faces that face up or down (floors, stair treads)."""
    me = obj.data
    me.calc_loop_triangles()
    verts = mesh_world_verts(obj)
    tris = []
    for t in me.loop_triangles:
        if walls_only and abs(t.normal.z) > 0.7:
            continue
        tris.append(tuple(t.vertices))
    return BVHTree.FromPolygons(verts, tris, all_triangles=True)


def flat_bvh(obj):
    """The footprint of an object on the floor (z flattened to 0). Used for the plan distance in the report."""
    me = obj.data
    me.calc_loop_triangles()
    verts = [Vector((p.x, p.y, 0.0)) for p in mesh_world_verts(obj)]
    return BVHTree.FromPolygons(verts, [tuple(t.vertices) for t in me.loop_triangles], all_triangles=True)


def fingerprint(obj):
    """A short hash of what an object looks like in the world, so we can prove an old object did not change."""
    h = hashlib.sha1()
    h.update(obj.type.encode())
    h.update(repr(rounded(obj.matrix_world.translation, 5)).encode())
    h.update(repr(rounded(obj.matrix_world.to_euler(), 5)).encode())
    if obj.type == "MESH":
        h.update(repr(sorted(rounded(p, 5) for p in mesh_world_verts(obj))).encode())
        h.update(repr(len(obj.data.polygons)).encode())
    elif obj.type == "CURVE":
        for spline in obj.data.splines:
            for point in spline.bezier_points:
                h.update(repr((rounded(point.co, 5), rounded(point.handle_left, 5), rounded(point.handle_right, 5))).encode())
    return h.hexdigest()[:12]


# ---------------------------------------------------------------- materials


_MATERIALS = {}


def make_material(key):
    """A plain material with one base colour. Workbench shows diffuse_color, glTF export reads the node."""
    if key in _MATERIALS:
        return _MATERIALS[key]
    color = COLORS[key]
    mat = bpy.data.materials.get(key) or bpy.data.materials.new(key)
    mat.diffuse_color = (*color, 1.0)
    try:
        mat.use_nodes = True  # deprecated in newer Blender (always on), harmless
    except Exception:
        pass
    node = mat.node_tree.nodes.get("Principled BSDF") if mat.node_tree else None
    if node is not None:
        node.inputs["Base Color"].default_value = (*color, 1.0)
    _MATERIALS[key] = mat
    return mat


def unify_kit_materials(obj):
    """An import brings its own copy of 'wood', 'carpet', ... (named wood.001 on the second import). Reuse the first copy."""
    for slot in obj.material_slots:
        mat = slot.material
        if mat is None:
            continue
        base = re.sub(r"\.\d{3}$", "", mat.name)
        first = bpy.data.materials.get(base)
        if first is not None and first is not mat:
            slot.material = first
            if mat.users == 0:
                bpy.data.materials.remove(mat)
        used = slot.material
        node = used.node_tree.nodes.get("Principled BSDF") if used.node_tree else None
        if node is not None:
            used.diffuse_color = tuple(node.inputs["Base Color"].default_value)  # so Workbench shows the kit colour


# ---------------------------------------------------------------- kit pieces


def import_kit(kit_name):
    """Import one kit .glb and return its single mesh object, detached from any parent."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(KIT_DIR / f"{kit_name}.glb"))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    if len(meshes) != 1:
        fail(f"kit piece {kit_name}: expected one mesh, found {len(meshes)}")
    obj = meshes[0]
    world = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = world
    for other in new:
        if other is not obj:
            bpy.data.objects.remove(other, do_unlink=True)
    return obj


def place(obj, name, scale, rot_deg, cx, cy, z_bottom):
    """Scale and turn the mesh, move its bounding box to (cx, cy, z_bottom), put the object origin at the bottom centre."""
    me = obj.data
    me.transform(Matrix.Rotation(math.radians(rot_deg), 4, "Z") @ Matrix.Scale(scale, 4) @ obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    lo = Vector((min(v.co[i] for v in me.vertices) for i in range(3)))
    hi = Vector((max(v.co[i] for v in me.vertices) for i in range(3)))
    base = Vector((cx, cy, z_bottom))
    local_offset = Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))  # bottom centre of the mesh to (0, 0, 0)
    me.transform(Matrix.Translation(local_offset))
    obj.location = base
    obj.name = name
    me.name = name
    me.update()
    return obj


# ---------------------------------------------------------------- original shapes (low poly, no brands, no text)


def box(bm, centre, size, rot_z=0.0, material=0):
    """A box in the bmesh. centre and size in metres, rotated about Z around its own centre."""
    m = Matrix.Translation(centre) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Diagonal((*size, 1.0))
    result = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    for face in {f for v in result["verts"] for f in v.link_faces}:
        face.material_index = material


def cylinder(bm, centre, radius, height, material=0, segments=8):
    m = Matrix.Translation(centre)
    result = bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=radius, depth=height, matrix=m)
    for face in {f for v in result["verts"] for f in v.link_faces}:
        face.material_index = material


def new_object(name, bm, location, materials):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.update()
    for mat in materials:
        me.materials.append(mat)
    obj = bpy.data.objects.new(name, me)
    obj.location = location
    return obj


def build_book(top_z):
    """A hardback lying on the coffee table: two cover boards, a spine and a block of pages. No title (no text)."""
    bm = bmesh.new()
    w, d, t = 0.24, 0.17, 0.036  # width (x), depth (y), thickness (z)
    box(bm, (0, 0, 0.0025), (w, d, 0.005), material=0)  # bottom board
    box(bm, (0, 0, t - 0.0025), (w, d, 0.005), material=0)  # top board
    box(bm, (-w / 2 + 0.004, 0, t / 2), (0.008, d, t), material=0)  # spine
    box(bm, (0.004, 0, t / 2), (w - 0.016, d - 0.008, t - 0.01), material=1)  # pages
    return new_object("lr_book", bm, (TABLE_X, TABLE_Y, top_z), [make_material("lr_book_cover"), make_material("lr_book_pages")])


def build_controller(x, y, z):
    """A generic white game controller: body, two grips, a cross, four round buttons, two sticks. No marks, no text."""
    bm = bmesh.new()
    box(bm, (0, 0, 0.011), (0.14, 0.075, 0.022))  # body
    for side in (-1, 1):
        box(bm, (side * 0.058, -0.03, 0.011), (0.038, 0.07, 0.022), rot_z=side * 0.2)  # grips
    box(bm, (-0.042, 0.006, 0.026), (0.024, 0.008, 0.008), material=1)  # cross, one bar
    box(bm, (-0.042, 0.006, 0.026), (0.008, 0.024, 0.008), material=1)  # cross, other bar
    for dx, dy in ((0, 0.014), (0, -0.002), (-0.008, 0.006), (0.008, 0.006)):
        cylinder(bm, (0.045 + dx, 0.006 + dy, 0.025), 0.005, 0.006, material=1)  # four buttons
    for sx in (-0.022, 0.022):
        cylinder(bm, (sx, -0.016, 0.027), 0.009, 0.010, material=1)  # two sticks
    return new_object("lr_controller", bm, (x, y, z), [make_material("lr_white"), make_material("lr_dark")])


def build_frame(name, y, z_centre, width, height):
    """An EMPTY plane standing in a shelf bay, facing -X (into the room). The web shows the real photo on it."""
    bm = bmesh.new()
    hw, hh = width / 2, height / 2
    verts = [bm.verts.new(p) for p in ((0, hw, -hh), (0, -hw, -hh), (0, -hw, hh), (0, hw, hh))]
    bm.faces.new(verts)
    bm.normal_update()
    return new_object(name, bm, (-0.60, y, z_centre), [make_material("lr_frame_plane")])


def build_curtain(name, x0, x1):
    """A curtain panel (zig-zag ribbon with a little thickness) and its rod, hung 6 to 15 cm from the north wall."""
    bm = bmesh.new()
    folds = 8
    y_back, y_front = 9.75 - 0.15, 9.75 - 0.08
    columns = []
    for i in range(folds + 1):
        x = x0 + (x1 - x0) * i / folds
        y = y_front if i % 2 else y_back
        columns.append((bm.verts.new((x, y, CURTAIN_BOTTOM)), bm.verts.new((x, y, CURTAIN_TOP - 0.05))))
    faces = []
    for (a0, a1), (b0, b1) in zip(columns, columns[1:]):
        faces.append(bm.faces.new((a0, b0, b1, a1)))
    bmesh.ops.solidify(bm, geom=faces, thickness=0.02)
    for face in bm.faces:
        face.material_index = 0
    box(bm, ((x0 + x1) / 2, (y_back + y_front) / 2, CURTAIN_TOP), (x1 - x0 + 0.16, 0.05, 0.04), material=1)  # rod
    return new_object(name, bm, (0, 0, 0), [make_material("lr_cloth"), make_material("lr_rod")])


# ---------------------------------------------------------------- changes to old objects


def remove_placeholders(living):
    """Delete the two blockout boxes (sofa, TV) from room_living. Returns the removed vertex positions."""
    bm = bmesh.new()
    bm.from_mesh(living.data)
    seen, islands = set(), []
    for start in bm.verts:
        if start.index in seen:
            continue
        stack, island = [start], []
        seen.add(start.index)
        while stack:
            v = stack.pop()
            island.append(v)
            for e in v.link_edges:
                o = e.other_vert(v)
                if o.index not in seen:
                    seen.add(o.index)
                    stack.append(o)
        islands.append(island)
    wanted = {
        "sofa box": (blockout.SOFA[0], blockout.SOFA[1], blockout.SOFA[2], blockout.SOFA[3], 0.0, 0.8),
        "TV box": (blockout.TV[0], blockout.TV[1], blockout.TV[2], blockout.TV[3], 0.7, 1.5),
    }
    removed_verts, found, to_delete = [], [], []
    for label, box_ in wanted.items():  # find both first, delete after (deleting invalidates the other islands)
        for island in islands:
            lo = [min(v.co[i] for v in island) for i in range(3)]
            hi = [max(v.co[i] for v in island) for i in range(3)]
            if len(island) == 8 and all(abs(a - b) < 1e-4 for a, b in zip((lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]), box_)):
                removed_verts.extend(rounded(v.co) for v in island)
                to_delete.extend(island)
                found.append(label)
                break
    if to_delete:
        bmesh.ops.delete(bm, geom=to_delete, context="VERTS")
    bm.to_mesh(living.data)
    bm.free()
    living.data.update()
    return found, removed_verts


def fit_tv_screen(screen, tv_obj):
    """Resize tv_screen to the glass of the kit TV (the 'metal' faces that look towards -Y) and put it 4 mm in front."""
    me = tv_obj.data
    glass_index = [i for i, m in enumerate(me.materials) if m.name.split(".")[0] == "metal"]
    faces = [p for p in me.polygons if p.material_index in glass_index and p.normal.y < -0.9]
    if not faces:
        fail("the kit TV has no glass face towards -Y (material 'metal')")
    pts = [tv_obj.matrix_world @ me.vertices[i].co for p in faces for i in p.vertices]
    lo = Vector((min(p[i] for p in pts) for i in range(3)))
    hi = Vector((max(p[i] for p in pts) for i in range(3)))
    width, height = hi.x - lo.x, hi.z - lo.z
    for v in screen.data.vertices:  # the old plane lies flat (x, y), the object is turned 90 degrees about X
        v.co.x = math.copysign(width / 2, v.co.x)
        v.co.y = math.copysign(height / 2, v.co.y)
    screen.data.update()
    screen.location = ((lo.x + hi.x) / 2, lo.y - 0.004, (lo.z + hi.z) / 2)
    screen.data.materials.clear()
    screen.data.materials.append(make_material("lr_screen"))


DOOR_MARGIN = 0.01  # the open door keeps this far (m) from the frame, the walls and the foyer items
DOOR_SLIDE = 0.012  # frame 2: the door has slid this far (m) along +X, away from the west jamb
DOOR_FIRST_TURN = 15  # frame 2: the door has already turned this many degrees, so its free edge is clear of the east jamb
DOOR_FRAMES = (1, 24)


def add_door_hook(door):
    """Hinge pivot on the west jamb, at the foyer side face, and an open animation into the foyer.

    The pivot is the corner (west jamb, north face) of the closed door, so the thickness of the door swings away
    from the wall and not into it. The closed door fills the opening exactly, so at frame 1 it touches both jambs
    (the blockout fit, the closed position is not moved). By frame 2 it has slid 1.2 cm away from the west jamb
    and turned 15 degrees, which frees both jambs by more than 1 cm. Frame 24: open 90 degrees.
    A rerun rebuilds the hinge from the closed bounds, so an older hinge (or an older animation) is replaced.
    """
    scene = bpy.context.scene
    old_action = door.animation_data.action if door.animation_data else None
    door.animation_data_clear()
    if old_action is not None and old_action.users == 0:
        bpy.data.actions.remove(old_action)  # so the new action can take the name door_front_open
    door.rotation_mode = "XYZ"
    door.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    lo, hi = world_bbox(door)  # the closed door
    pivot = Vector((lo.x, hi.y, door.location.z))  # west jamb, foyer side face, the same height as the old origin
    door.data.transform(Matrix.Translation(door.location - pivot))  # the world shape stays, the origin moves to the pivot
    door.location = pivot
    base_x = pivot.x
    door.keyframe_insert("location", index=0, frame=1)
    door.keyframe_insert("rotation_euler", index=2, frame=1)
    door.location.x = base_x + DOOR_SLIDE
    door.rotation_euler = (0, 0, math.radians(DOOR_FIRST_TURN))
    door.keyframe_insert("location", index=0, frame=2)
    door.keyframe_insert("rotation_euler", index=2, frame=2)
    door.rotation_euler = (0, 0, math.radians(90))
    door.keyframe_insert("location", index=0, frame=24)
    door.keyframe_insert("rotation_euler", index=2, frame=24)
    if door.animation_data and door.animation_data.action:
        door.animation_data.action.name = "door_front_open"
    scene.frame_set(1)  # the scene frame range is left alone (other animations will share the timeline)
    bpy.context.view_layer.update()


def door_obstacles():
    """Plan rectangles (x0, x1, y0, y1) the swinging door must stay out of: the wall on each side of the opening
    (the door frame), the other foyer walls and the foyer items. The lintel above the door is not here: the door is
    DOOR_H high and turns about Z, so it never moves up into it."""
    fx0, fx1, fy0, fy1 = blockout.PLAN["foyer"]
    a, b = blockout.opening(blockout.FRONT_DOOR_X)
    t = blockout.WALL_T
    rects = {
        "west jamb wall": (fx0, a, fy0, fy0 + t),
        "east jamb wall": (b, fx1, fy0, fy0 + t),
        "foyer west wall": (fx0, fx0 + t, fy0 + t, fy1 - t),
        "foyer east wall": (fx1 - t, fx1, fy0 + t, fy1 - t),
        "foyer north wall": (fx0, fx1, fy1 - t, fy1),
    }
    for label, (rect, _z) in blockout.FOYER_ITEMS.items():
        rects[f"foyer {label}"] = rect
    return rects


def door_sweep_points(door, frames):
    """Plan points (x, y) covering the whole door slab (every 1 cm, edges included), read from the real
    animation at each frame. frames: list of frame numbers (may be fractions). Frame 1 is restored."""
    scene = bpy.context.scene
    xs = [i * 0.01 for i in range(int(round(blockout.DOOR_W / 0.01)) + 1)]
    thickness = max(v.co.y for v in door.data.vertices) - min(v.co.y for v in door.data.vertices)
    y0 = min(v.co.y for v in door.data.vertices)
    ys = [y0 + i * 0.01 for i in range(int(thickness / 0.01) + 1)] + [y0 + thickness]
    x0 = min(v.co.x for v in door.data.vertices)
    result = {}
    for frame in frames:
        scene.frame_set(int(frame), subframe=frame - int(frame))
        bpy.context.view_layer.update()
        mw = door.matrix_world
        result[frame] = [(mw @ Vector((x0 + x, y, 0.0)))[:2] for x in xs for y in ys]
    scene.frame_set(1)
    bpy.context.view_layer.update()
    return result


def door_angles(door):
    """The Z rotation of door_front at frame 1 and at frame 24, read through the animation. Frame 1 is restored."""
    scene = bpy.context.scene
    angles = []
    for frame in (24, 1):
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        angles.append(door.rotation_euler.z)
    return angles[1], angles[0]  # (closed, open)


# ---------------------------------------------------------------- checks
# Every check takes plain data and returns a list of problems. self_test() feeds each one bad data and
# requires a problem, so a check that can never fail is caught.


def check_names(names, required):
    problems = []
    for n in names:
        if not NAME_RULE.match(n):
            problems.append(f"name {n!r} does not follow the naming rule")
    if len(set(names)) != len(names):
        problems.append("two objects have the same name")
    for n in required:
        if n not in names:
            problems.append(f"required object {n} is missing")
    return problems


def check_bounds(boxes):
    """boxes: name -> (lo, hi) world bounds. Inside the living room walls and outside the keep-out rectangles."""
    problems = []
    eps = 1e-6
    for name, (lo, hi) in boxes.items():
        if lo.x < INNER[0] - eps or hi.x > INNER[1] + eps or lo.y < INNER[2] - eps or hi.y > INNER[3] + eps:
            problems.append(f"{name} is outside the living room walls {INNER} (x {lo.x:.2f}..{hi.x:.2f}, y {lo.y:.2f}..{hi.y:.2f})")
        for label, (x0, x1, y0, y1) in KEEP_OUT.items():
            if min(hi.x, x1) - max(lo.x, x0) > eps and min(hi.y, y1) - max(lo.y, y0) > eps:
                problems.append(f"{name} stands in the keep-out area '{label}'")
    return problems


def check_walls(piece_trees, wall_tree):
    """No piece may cut through a wall (or a stair riser). piece_trees: name -> BVH. wall_tree: walls of room_living."""
    return [f"{name} intersects a wall of room_living" for name, tree in piece_trees.items() if tree.overlap(wall_tree)]


def check_clearance(samples, piece_trees, limit=CLEARANCE_MIN, exempt=SEATED_EXEMPT):
    """samples: list of (point, in_seated_window). Returns (problems, rows). rows: name -> (min_all, min_outside_window)."""
    rows, problems = {}, []
    for name, tree in piece_trees.items():
        best_all, best_out = 99.0, 99.0
        for point, seated in samples:
            hit = tree.find_nearest(point)
            if hit[0] is None:
                continue
            best_all = min(best_all, hit[3])
            if not (seated and name in exempt):
                best_out = min(best_out, hit[3])
        rows[name] = (best_all, best_out)
        if best_out < limit - 1e-9:
            problems.append(f"the camera path comes within {best_out:.2f} m of {name} (minimum {limit} m)")
    return problems, rows


def check_planes(planes):
    """planes: name -> (vertex count, face count, normal x, has an image texture). Frames: empty planes facing -X."""
    problems = []
    for name, (verts, faces, nx, has_image) in planes.items():
        if verts != 4 or faces != 1:
            problems.append(f"{name} is not a single plane ({verts} vertices, {faces} faces)")
        if nx > -0.9:
            problems.append(f"{name} does not face into the room (normal x {nx:.2f})")
        if has_image:
            problems.append(f"{name} has a picture on it (the web shows the real photo)")
    return problems


def check_controller(colour, has_text, vertex_count):
    problems = []
    if min(colour) < 0.85:
        problems.append(f"the controller is not white (base colour {tuple(round(c, 2) for c in colour)})")
    if has_text:
        problems.append("the scene has a text object (no logo or text allowed)")
    if vertex_count > 400:
        problems.append(f"the controller has {vertex_count} vertices, too many for a low-poly prop")
    return problems


def check_door(closed_angle, open_angle, hinge_local_min_x, closed_bounds, original_bounds):
    problems = []
    if abs(closed_angle) > 1e-3:
        problems.append("door_front is not closed at frame 1")
    if abs(open_angle - math.radians(90)) > 1e-2:
        problems.append(f"door_front is not open 90 degrees at frame 24 (it is {math.degrees(open_angle):.1f})")
    if abs(hinge_local_min_x) > 1e-4:
        problems.append("the origin of door_front is not on its hinge edge")
    if any(abs(a - b) > 1e-4 for a, b in zip(closed_bounds, original_bounds)):
        problems.append("the closed door moved")
    return problems


def rect_clearance(point, rect):
    """Distance from a plan point to a rectangle (x0, x1, y0, y1). Negative when the point is inside (how deep)."""
    x0, x1, y0, y1 = rect
    px, py = point
    dx, dy = max(x0 - px, px - x1), max(y0 - py, py - y1)
    if dx > 0 or dy > 0:
        return math.hypot(max(dx, 0.0), max(dy, 0.0))
    return max(dx, dy)  # inside: minus the distance to the nearest edge


def check_door_sweep(points_by_frame, obstacles, margin=DOOR_MARGIN, closed_frame=1):
    """The door slab must never go into an obstacle (any frame), and from frame 2 on it keeps `margin` metres away.
    Frame 1 is the closed door: it fits the opening exactly, so there it may touch but not go in.
    Returns (problems, smallest clearance seen after the closed frame)."""
    problems, smallest = [], 99.0
    for frame, points in sorted(points_by_frame.items()):
        worst, worst_name = 99.0, ""
        for name, rect in obstacles.items():
            for p in points:
                c = rect_clearance(p, rect)
                if c < worst:
                    worst, worst_name = c, name
        if frame != closed_frame:
            smallest = min(smallest, worst)
        limit = -1e-6 if frame == closed_frame else margin - 1e-6
        if worst < limit:
            what = "goes into" if worst < 0 else "is only %.1f cm from" % (worst * 100)
            problems.append(f"door_front at frame {frame:g} {what} the {worst_name}")
    return problems, smallest


def check_untouched(before, after):
    """before/after: name -> fingerprint. Old objects other than the allowed ones must be identical and still there."""
    problems = []
    for name, fp in before.items():
        if name in CHANGED_ON_PURPOSE or name.startswith("lr_") or name in HOTSPOTS:
            continue
        if name not in after:
            problems.append(f"old object {name} is gone")
        elif after[name] != fp:
            problems.append(f"old object {name} changed")
    return problems


def check_living_mesh(before_verts, removed_verts, after_verts):
    """room_living may only lose the two placeholder boxes: every other vertex must still be there."""
    expected = collections.Counter(before_verts)
    expected.subtract(collections.Counter(removed_verts))
    actual = collections.Counter(after_verts)
    problems = []
    if +expected != actual:
        problems.append("room_living changed in more than the removal of the two placeholder boxes (walls or stairs touched)")
    return problems


# ---------------------------------------------------------------- the path


def load_path():
    """The camera path from house-path.json, converted back to Blender axes (Z up). (x, y, z) in JSON is (x, -z, y)."""
    if not PATH_JSON.exists():
        fail(f"{PATH_JSON} does not exist. Run camera_path.py first")
    data = json.loads(PATH_JSON.read_text(encoding="utf-8"))

    def to_blender(p):
        return Vector((p[0], -p[2], p[1]))

    points = [(to_blender(p["position"]), p["progress"]) for p in data["path"]]
    stops = {s["name"]: (to_blender(s["position"]), to_blender(s["look"]), s["progress"]) for s in data["stops"]}
    return data, points, stops


def stop_arc_length(points, cumulative, stop_position, stop_progress):
    """Distance along the path where a stop is: the sample that is closest in space and in progress."""
    best = min(range(len(points)), key=lambda i: (points[i][0] - stop_position).length + 10.0 * abs(points[i][1] - stop_progress))
    return cumulative[best]


def path_samples(points, stops):
    """The path every 5 cm near the living room, each sample marked when it lies inside the seated window."""
    cumulative = [0.0]
    for a, b in zip(points, points[1:]):
        cumulative.append(cumulative[-1] + (b[0] - a[0]).length)
    sofa = stops.get("cam_stop_07_sofa")
    tv = stops.get("cam_stop_07_tv")
    if sofa is None or tv is None:
        fail("house-path.json has no cam_stop_07_sofa or cam_stop_07_tv")
    start = stop_arc_length(points, cumulative, sofa[0], sofa[2]) - SEATED_WINDOW_BEFORE
    end = stop_arc_length(points, cumulative, tv[0], tv[2])
    samples = []
    for i in range(len(points) - 1):
        a, b = points[i][0], points[i + 1][0]
        steps = max(1, int((b - a).length / 0.05))
        last = i == len(points) - 2  # the very last point of the path is a sample too
        for k in range(steps + 1 if last else steps):
            p = a.lerp(b, k / steps)
            if LIVING[0] - 1.5 <= p.x <= LIVING[1] + 1.5 and LIVING[2] - 1.5 <= p.y <= LIVING[3] + 1.5:
                s = cumulative[i] + (b - a).length * k / steps
                samples.append((p, start <= s <= end))
    return samples, (start, end)


# ---------------------------------------------------------------- build and verify


def remove_old_run():
    """A rerun starts from a file that may already hold our objects: take them out first."""
    removed = 0
    for obj in list(bpy.data.objects):
        if obj.name.startswith("lr_") or obj.name in HOTSPOTS:  # never other rooms' hs_* hotspots
            bpy.data.objects.remove(obj, do_unlink=True)
            removed += 1
    for me in list(bpy.data.meshes):
        if me.name.startswith("lr_") and me.users == 0:
            bpy.data.meshes.remove(me)
    return removed


def self_test(trees_living_walls):
    """Prove that each check can fail. Any check that stays silent on bad data stops the whole run."""
    log("self test: every check must complain about deliberately bad data")
    bad = []

    def expect_problem(label, problems):
        if not problems:
            bad.append(label)

    def expect_ok(label, problems):
        if problems:
            bad.append(f"{label} (it complained about good data: {problems})")

    expect_problem("check_names (Cube.001)", check_names(["lr_sofa", "Cube.001"], []))
    expect_problem("check_names (missing hotspot)", check_names(["lr_sofa"], ["hs_tv"]))
    expect_ok("check_names (good)", check_names(["lr_sofa", "hs_tv", "tv_screen"], ["hs_tv"]))
    expect_problem("check_bounds (outside)", check_bounds({"x": (Vector((1, 1, 0)), Vector((2, 2, 1)))}))
    expect_problem("check_bounds (stairs)", check_bounds({"x": (Vector((-9.5, 3, 0)), Vector((-9.0, 4, 1)))}))
    expect_problem("check_bounds (foyer opening)", check_bounds({"x": (Vector((-5.5, 0.3, 0)), Vector((-5.0, 0.6, 1)))}))
    expect_ok("check_bounds (good)", check_bounds({"x": (Vector((-3, 4, 0)), Vector((-2, 5, 1)))}))
    wall_box = bpy.data.meshes.new("selftest_box")
    bm = bmesh.new()
    box(bm, (-3.0, 9.7, 0.5), (0.5, 0.5, 1.0))  # sticks 0.2 m into the north wall (y 9.75 to 10)
    bm.to_mesh(wall_box)
    bm.free()
    wall_obj = bpy.data.objects.new("selftest_box", wall_box)
    expect_problem("check_walls (box in the north wall)", check_walls({"box": build_bvh(wall_obj)}, trees_living_walls))
    bpy.data.objects.remove(wall_obj)
    bpy.data.meshes.remove(wall_box)
    near = bpy.data.meshes.new("selftest_near")
    bm = bmesh.new()
    box(bm, (0.0, 0.0, 0.5), (1.0, 1.0, 1.0))
    bm.to_mesh(near)
    bm.free()
    near_obj = bpy.data.objects.new("selftest_near", near)
    near_tree = build_bvh(near_obj)
    expect_problem("check_clearance (0.3 m away)", check_clearance([(Vector((0.8, 0.0, 0.5)), False)], {"lr_x": near_tree})[0])
    expect_problem("check_clearance (seated exemption must only cover the sofa and the table)",
                   check_clearance([(Vector((0.8, 0.0, 0.5)), True)], {"lr_x": near_tree})[0])
    expect_ok("check_clearance (exempt in the seated window)", check_clearance([(Vector((0.8, 0.0, 0.5)), True)], {"lr_sofa": near_tree})[0])
    expect_ok("check_clearance (1 m away)", check_clearance([(Vector((1.5, 0.0, 0.5)), False)], {"lr_x": near_tree})[0])
    bpy.data.objects.remove(near_obj)
    bpy.data.meshes.remove(near)
    expect_problem("check_planes (cube)", check_planes({"f": (8, 6, -1.0, False)}))
    expect_problem("check_planes (faces the wrong way)", check_planes({"f": (4, 1, 1.0, False)}))
    expect_problem("check_planes (has a picture)", check_planes({"f": (4, 1, -1.0, True)}))
    expect_ok("check_planes (good)", check_planes({"f": (4, 1, -1.0, False)}))
    expect_problem("check_controller (black)", check_controller((0.1, 0.1, 0.1), False, 100))
    expect_problem("check_controller (text)", check_controller((0.93, 0.93, 0.93), True, 100))
    expect_ok("check_controller (good)", check_controller((0.93, 0.93, 0.93), False, 100))
    ok_bounds = (0.0, 1.0)
    expect_problem("check_door (not open)", check_door(0.0, 0.0, 0.0, ok_bounds, ok_bounds))
    expect_problem("check_door (hinge in the middle)", check_door(0.0, math.radians(90), 0.5, ok_bounds, ok_bounds))
    expect_problem("check_door (moved)", check_door(0.0, math.radians(90), 0.0, (0.0, 1.5), ok_bounds))
    expect_ok("check_door (good)", check_door(0.0, math.radians(90), 0.0, ok_bounds, ok_bounds))
    obstacles = door_obstacles()
    # The OLD hinge: pivot in the middle of the door thickness, turned 90 degrees. Its thickness cuts 4 cm into the west jamb.
    pivot_x, pivot_y = -5.55, -3.875
    old_hinge = [
        (pivot_x - y * 1.0, pivot_y + x)  # rotate (x, y) by 90 degrees about the pivot
        for x in (i * 0.01 for i in range(111)) for y in (-0.04, 0.0, 0.04)
    ]
    expect_problem("check_door_sweep (the old hinge goes into the west jamb)", check_door_sweep({24: old_hinge}, obstacles)[0])
    inside_wall = [(-6.0, -3.9)]  # inside the west jamb wall
    expect_problem("check_door_sweep (a point inside the wall)", check_door_sweep({5: inside_wall}, obstacles)[0])
    expect_problem("check_door_sweep (inside the wall at the closed frame)", check_door_sweep({1: inside_wall}, obstacles)[0])
    expect_problem("check_door_sweep (only 5 mm from the wall after frame 1)", check_door_sweep({5: [(-5.545, -3.9)]}, obstacles)[0])
    expect_ok("check_door_sweep (touching the wall at the closed frame)", check_door_sweep({1: [(-5.55, -3.9)]}, obstacles)[0])
    expect_ok("check_door_sweep (3 cm from the wall after frame 1)", check_door_sweep({5: [(-5.52, -3.9)]}, obstacles)[0])
    expect_problem("check_untouched (changed)", check_untouched({"room_foyer": "a"}, {"room_foyer": "b"}))
    expect_problem("check_untouched (gone)", check_untouched({"room_foyer": "a"}, {}))
    expect_ok("check_untouched (good)", check_untouched({"room_foyer": "a", "room_living": "x"}, {"room_foyer": "a", "room_living": "y"}))
    expect_problem("check_living_mesh (a wall vertex moved)", check_living_mesh([(0, 0, 0), (1, 1, 1)], [(1, 1, 1)], [(5, 5, 5)]))
    expect_ok("check_living_mesh (good)", check_living_mesh([(0, 0, 0), (1, 1, 1)], [(1, 1, 1)], [(0, 0, 0)]))
    if bad:
        fail("self test: these checks did not behave: " + "; ".join(bad))
    log("self test: OK, the checks all fail on bad data and pass on good data")


def hotspot_report(stops, hotspots, piece_trees):
    """For each stop: how far the view ray passes from its hotspot, and what the ray hits first. Report only."""
    rows = []
    for stop_name, hs_name in STOP_TO_HOTSPOT.items():
        if stop_name not in stops or hs_name not in hotspots:
            rows.append((stop_name, hs_name, None, None, "stop or hotspot missing"))
            continue
        position, look, _progress = stops[stop_name]
        target = hotspots[hs_name]
        to_target = target - position
        along = to_target.dot(look)
        miss = (to_target - look * along).length
        first, first_dist = "nothing", None
        for name, tree in piece_trees.items():
            hit = tree.ray_cast(position, look, 30.0)
            if hit[0] is not None and (first_dist is None or hit[3] < first_dist):
                first, first_dist = name, hit[3]
        note = f"ray hits {first}" + (f" at {first_dist:.2f} m" if first_dist is not None else "")
        rows.append((stop_name, hs_name, miss, along, note))
    return rows


def main():
    log(f"Blender {bpy.app.version_string}")
    licence = (KIT_ROOT / "License.txt").read_text(encoding="utf-8", errors="replace")
    if "Creative Commons Zero, CC0" not in licence:
        fail(f"{KIT_ROOT / 'License.txt'} does not say CC0. Stop: only CC0 pieces are allowed")
    log("licence: Kenney Furniture Kit, License.txt says 'Creative Commons Zero, CC0'")

    numbers = {int(p.name[6:9]): p for p in BLEND_DIR.glob("house_[0-9][0-9][0-9].blend")}
    if not numbers:
        fail(f"no house_NNN.blend in {BLEND_DIR}")
    number = max(numbers)
    log(f"opening {numbers[number]}")
    bpy.ops.wm.open_mainfile(filepath=str(numbers[number]))
    scene = bpy.context.scene

    data, path_points, path_stops = load_path()
    log(f"path: {PATH_JSON.name}, {len(path_points)} points, {len(path_stops)} stops, made from {data.get('source_blend')}")
    # The JSON must describe the stops that are really in this blend, or the clearance numbers mean nothing.
    for stop_name, (position, _look, _progress) in path_stops.items():
        empty = bpy.data.objects.get(stop_name)
        if empty is None or (empty.location - position).length > 0.01:
            fail(f"{PATH_JSON.name} does not match this blend at {stop_name}. Run camera_path.py again")

    for name in ("room_living", "tv_screen", "door_front"):
        if name not in bpy.data.objects:
            fail(f"{name} is missing from the blend. Run blockout.py and camera_path.py first")
    removed_old = remove_old_run()
    if removed_old:
        log(f"this file already had {removed_old} lr_/hs_ objects: removed them, building again")

    before = {o.name: fingerprint(o) for o in bpy.data.objects}
    living = bpy.data.objects["room_living"]
    living_verts_before = [rounded(p) for p in mesh_world_verts(living)]
    door = bpy.data.objects["door_front"]
    door_bounds_before = rounded(tuple(world_bbox(door)[0]) + tuple(world_bbox(door)[1]))

    # ---- the old placeholders
    found, removed_verts = remove_placeholders(living)
    if sorted(found) != ["TV box", "sofa box"]:
        if removed_old:
            log(f"placeholders not found again (expected on a rerun): {found}")
        else:
            fail(f"expected to find the sofa box and the TV box in room_living, found {found}")
    else:
        log(f"removed the placeholder boxes from room_living: {found}")

    # ---- collection
    collection = bpy.data.collections.get("living_room") or bpy.data.collections.new("living_room")
    if collection.name not in [c.name for c in scene.collection.children]:
        scene.collection.children.link(collection)

    def to_collection(obj):
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        collection.objects.link(obj)

    # ---- kit pieces
    pieces = {}
    kit_log = []
    for name, kit, scale, rot, cx, cy, zb in KIT_PIECES:
        obj = import_kit(kit)
        unify_kit_materials(obj)
        if name == "lr_tv":
            stand = pieces["lr_tv_stand"]
            cy = stand.location.y  # centred over the stand, which is centred on its own origin
            zb = world_bbox(stand)[1].z
        place(obj, name, scale, rot, cx, cy, zb)
        to_collection(obj)
        bpy.context.view_layer.update()  # matrix_world is stale until now, and the next piece reads this one
        pieces[name] = obj
        kit_log.append((name, kit, scale, rot))

    # ---- original parts
    table_top = world_bbox(pieces["lr_coffee_table"])[1].z
    stand_top = world_bbox(pieces["lr_tv_stand"])[1].z
    stand_front = world_bbox(pieces["lr_tv_stand"])[0].y
    book = build_book(table_top)
    book.rotation_euler.z = math.radians(18)
    # The controller (0.10 m deep) lies on the front strip of the stand top, between the stand edge and the TV foot.
    controller = build_controller(STAND_X, stand_front + 0.075, stand_top)
    frames = [
        build_frame("lr_frame_1", 3.54, SHELF_BOARD_TOP + 0.15, 0.16, 0.30),
        build_frame("lr_frame_2", 3.74, SHELF_BOARD_TOP + 0.15, 0.16, 0.30),
        build_frame("lr_frame_3", 3.94, SHELF_BOARD_TOP + 0.15, 0.16, 0.30),
        build_frame("lr_frame_cedt", 5.35, SHELF_BOARD_TOP + 0.19, 0.34, 0.38),
    ]
    curtains = [build_curtain(name, x0, x1) for name, (x0, x1) in CURTAINS.items()]
    for obj in [book, controller, *frames, *curtains]:
        to_collection(obj)
        pieces[obj.name] = obj
    bpy.context.view_layer.update()

    # ---- tv_screen, hotspots, door
    screen = bpy.data.objects["tv_screen"]
    fit_tv_screen(screen, pieces["lr_tv"])  # stays in its own collection (blockout_ground)
    bpy.context.view_layer.update()

    def centre(obj):
        lo, hi = world_bbox(obj)
        return (lo + hi) / 2

    hotspot_points = {
        "hs_frames": centre(pieces["lr_frame_2"]),
        "hs_cedt": centre(pieces["lr_frame_cedt"]),
        "hs_book": centre(pieces["lr_book"]),
        "hs_controller": centre(pieces["lr_controller"]),
        "hs_tv": centre(screen),
    }
    hotspots = {}
    for name, point in hotspot_points.items():
        empty = bpy.data.objects.new(name, None)
        empty.empty_display_type = "SPHERE"
        empty.empty_display_size = 0.1
        empty.location = point
        collection.objects.link(empty)
        hotspots[name] = empty
    add_door_hook(door)
    bpy.context.view_layer.update()

    # ---- gather the data for the checks
    new_meshes = {n: o for n, o in pieces.items()}
    new_meshes["tv_screen"] = screen
    problems = []
    names = [o.name for o in bpy.data.objects]
    required = ["tv_screen", "door_front", *HOTSPOTS, *(p[0] for p in KIT_PIECES), *ORIGINAL_PARTS]
    problems += check_names(names, required)
    bounds = {n: world_bbox(o) for n, o in new_meshes.items()}
    bounds.update({n: world_bbox(o) for n, o in hotspots.items()})
    problems += check_bounds(bounds)

    wall_tree = build_bvh(bpy.data.objects["room_living"], walls_only=True)
    piece_trees = {n: build_bvh(o) for n, o in new_meshes.items()}
    problems += check_walls(piece_trees, wall_tree)

    samples, window = path_samples(path_points, path_stops)
    log(f"path: {len(samples)} samples (5 cm) near the living room. Seated window: path distance {window[0]:.1f} to {window[1]:.1f} m")
    clearance_problems, clearance_rows = check_clearance(samples, piece_trees)
    problems += clearance_problems

    planes = {}
    for f in frames:
        has_image = any(
            n.type == "TEX_IMAGE" for m in f.data.materials if m.node_tree for n in m.node_tree.nodes
        )
        planes[f.name] = (len(f.data.vertices), len(f.data.polygons), f.data.polygons[0].normal.x, has_image)
    problems += check_planes(planes)

    colour = tuple(controller.data.materials[0].diffuse_color)[:3]
    has_text = any(o.type == "FONT" for o in bpy.data.objects)
    problems += check_controller(colour, has_text, len(controller.data.vertices))

    closed_angle, open_angle = door_angles(door)
    door_bounds_after = rounded(tuple(world_bbox(door)[0]) + tuple(world_bbox(door)[1]))
    hinge_min_x = min(v.co.x for v in door.data.vertices)
    problems += check_door(closed_angle, open_angle, hinge_min_x, door_bounds_after, door_bounds_before)
    sweep_frames = [1] + [2 + 0.5 * k for k in range(45)]  # frame 1, then 2.0, 2.5, ... 24.0
    sweep_problems, door_clearance = check_door_sweep(door_sweep_points(door, sweep_frames), door_obstacles())
    problems += sweep_problems
    log(f"door_front swing: {len(sweep_frames)} frames sampled (1, then 2 to 24 in half frames), "
        f"smallest clearance from frame 2 on {door_clearance * 100:.1f} cm (required {DOOR_MARGIN * 100:.0f} cm), closed frame must not go in")

    after = {o.name: fingerprint(o) for o in bpy.data.objects}
    problems += check_untouched(before, after)
    living_verts_after = [rounded(p) for p in mesh_world_verts(living)]
    problems += check_living_mesh(living_verts_before, removed_verts if found else [], living_verts_after)
    if not any(s[1] for s in samples):
        problems.append("no path sample lies inside the seated window (the exemption would be empty)")

    self_test(wall_tree)

    flat_trees = {n: flat_bvh(o) for n, o in new_meshes.items()}
    report = hotspot_report(path_stops, {n: o.location.copy() for n, o in hotspots.items()}, piece_trees)

    # ---- print the tables
    log("objects")
    log("  name                kit piece / original            x (m)   y (m)   z (m)   size x y z (m)")
    kit_by_name = {n: k for n, k, *_ in kit_log}
    for n, o in sorted(new_meshes.items()):
        lo, hi = world_bbox(o)
        origin = kit_by_name.get(n, "original")
        log(f"  {n:<19} {origin:<28} {(lo.x + hi.x) / 2:>7.2f} {(lo.y + hi.y) / 2:>7.2f} {(lo.z + hi.z) / 2:>7.2f}   {hi.x - lo.x:.2f} {hi.y - lo.y:.2f} {hi.z - lo.z:.2f}")
    for n, o in hotspots.items():
        log(f"  {n:<19} empty                          {o.location.x:>7.2f} {o.location.y:>7.2f} {o.location.z:>7.2f}")
    log("path clearance (3D distance, m): min over the whole path | min without the seated window | min in plan view")
    plan_rows = {}
    for n, tree in flat_trees.items():
        best = 99.0
        for point, _seated in samples:
            if point.z > blockout.WALL_H:
                continue  # first floor samples pass over the room, they do not count in plan view
            hit = tree.find_nearest(Vector((point.x, point.y, 0.0)))
            if hit[0] is not None:
                best = min(best, hit[3])
        plan_rows[n] = best
    clearance_lines = []
    for n in sorted(clearance_rows):
        a, b = clearance_rows[n]
        flag = "  <-- under 0.5 m" if a < CLEARANCE_MIN else ""
        line = f"  {n:<19} {a:>6.2f} {b:>6.2f} {plan_rows[n]:>6.2f}{flag}"
        clearance_lines.append(line)
        log(line)
    log("hotspots: how far the view ray of each stop passes from its hotspot")
    hotspot_lines = []
    for stop_name, hs_name, miss, along, note in report:
        line = (
            f"  {stop_name:<24} -> {hs_name:<14} " + (f"misses by {miss:.2f} m, hotspot {along:.2f} m ahead, {note}" if miss is not None else note)
            + ("   <-- looks beside it" if miss is not None and miss > HOTSPOT_MISS_WARN else "")
        )
        hotspot_lines.append(line)
        log(line)

    for problem in problems:
        log(f"problem: {problem}")
    if problems:
        fail(f"{len(problems)} check(s) failed. Nothing was saved")
    log("OK: names, bounds, walls, stairs, clearance, frames, controller, door hook and old objects all pass")

    # ---- save, then previews
    new_number = number + 1
    blend_path = BLEND_DIR / f"house_{new_number:03d}.blend"
    while blend_path.exists():  # never overwrite
        new_number += 1
        blend_path = BLEND_DIR / f"house_{new_number:03d}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), copy=True)
    log(f"saved {blend_path}")

    out_dir = PREVIEW_ROOT / f"house_{new_number:03d}"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "clearance.txt").write_text(
        "min over the whole path | min without the seated window | min in plan view (metres)\n"
        + "\n".join(clearance_lines) + "\n\nhotspots\n" + "\n".join(hotspot_lines) + "\n",
        encoding="utf-8",
    )
    render_previews(out_dir, path_stops)
    log("OK: all checks passed")


# ---------------------------------------------------------------- previews


def render_previews(out_dir, path_stops):
    """Workbench pictures: a plan view, two overviews and one view from each living room stop (cameras are not saved)."""
    scene = bpy.context.scene
    blockout.setup_workbench(scene)
    upstairs = bpy.data.collections.get("blockout_upstairs")
    d90 = math.radians(90)

    cam = blockout.make_camera(scene, "view_top", (-5, 5, 30), rotation=(0, 0, 0), ortho_scale=13, clip=(1, 100))
    if upstairs:
        upstairs.hide_render = True
    blockout.render_view(scene, cam, (1200, 1200), out_dir / "01_top.png")
    if upstairs:
        upstairs.hide_render = False

    cam = blockout.make_camera(scene, "view_from_foyer", (-5.0, 0.7, 1.6), target=(-3.5, 6.5, 0.9), lens=22)
    blockout.render_view(scene, cam, (1280, 720), out_dir / "02_from_foyer.png")
    cam = blockout.make_camera(scene, "view_from_corner", (-0.7, 0.7, 2.3), target=(-6.0, 6.5, 0.8), lens=20)
    blockout.render_view(scene, cam, (1280, 720), out_dir / "03_from_east_corner.png")
    cam = blockout.make_camera(scene, "view_door_open", (-8.0, -1.6, 1.8), target=(-5.5, -3.3, 1.0), lens=24)
    scene.frame_set(24)
    blockout.render_view(scene, cam, (1280, 720), out_dir / "04_front_door_open.png")
    scene.frame_set(1)

    order = 5
    for stop_name in path_stops:
        if not stop_name.startswith(("cam_stop_03_", "cam_stop_07_")):
            continue
        empty = bpy.data.objects.get(stop_name)
        if empty is None:
            log(f"note: {stop_name} is not in the blend, no preview")
            continue
        cam = blockout.make_camera(scene, f"view_{stop_name}", empty.location.copy(), rotation=empty.rotation_euler.copy(), lens=28)
        blockout.render_view(scene, cam, (960, 540), out_dir / f"{order:02d}_{stop_name}.png")
        order += 1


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
