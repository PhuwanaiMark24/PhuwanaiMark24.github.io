"""Ticket 14, part 2: the camera path (cam_path) and the camera stops (cam_stop_* empties).

Run headless, from the repo root:
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\camera_path.py

What it does:
  1. Opens the newest house_NNN.blend (the blockout from part 1).
  2. Builds the stops (one per place the story stops, from STORY-TIMELINE.md section 3) and
     the waypoints between them, in story order, in real metres (Blender, Z up).
  3. Gives every stop a progress between 0 and 1 from the percentage table (chapter ranges below).
  4. Turns the points into one smooth Bezier curve that passes through every point (cam_path).
  5. Checks everything IN MEMORY. Any failure prints the reason and exits with code 1, before a file is written.
  6. Saves the next numbered house_NNN.blend (never overwrites) and writes house-path.json for the web.

The positions of the stops are PLACEHOLDERS: the objects (fridge, laptop, ...) are not modelled yet,
so each stop stands in the right room, near the right wall. The Owner can move any empty in Blender.
blockout.py is only imported for its numbers (PLAN, STAIRS). It is not changed and not run.
Only Blender's built-in Python is used.
"""

import bisect
import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True  # do not leave a __pycache__ folder in the repo
sys.path.insert(0, str(Path(__file__).resolve().parent))
import blockout  # only for PLAN, STAIRS, FLOOR2_TOP. Importing it does not build anything.

ASSETS_ROOT = Path(r"D:\Projects\portfolio-assets\v3")
BLEND_DIR = ASSETS_ROOT / "blend"
EXPORT_DIR = ASSETS_ROOT / "exports" / "path"
JSON_PATH = EXPORT_DIR / "house-path.json"

PLAN = blockout.PLAN
STAIRS = blockout.STAIRS
FLOOR2_TOP = blockout.FLOOR2_TOP  # 3.2

# ---- heights (metres) ----
EYE = 1.6  # eye height on foot
EYE_TAXI = 1.2  # on the back seat of the taxi
EYE_SOFA = 1.2  # sitting on the sofa
STREET_TOP = -0.05  # top of the asphalt (room_city)
SIDEWALK_TOP = 0.10
Z_G = EYE  # eye z on the ground floor
Z_U = FLOOR2_TOP + EYE  # eye z on the first floor (4.8)
Z_TAXI = STREET_TOP + EYE_TAXI
Z_SOFA = EYE_SOFA

# ---- limits used by the checks ----
EYE_MIN, EYE_MAX = 0.9, 2.2  # eye height above the local floor, except on the stairs
SAMPLE_CHECK = 0.1  # wall test spacing (m)
SAMPLE_EXPORT = 0.25  # JSON spacing (m)
CLEARANCE_WARN = 0.25  # only a warning: the camera is this close to a wall
STOP_WALL_MIN = 0.5  # no stop of chapters 1 to 7 is closer than this to a wall (m)
STOP_WALL_MIN_UPSTAIRS = 0.6  # no stop of chapters 8 to 10 is closer than this to a wall (m) (Owner decision, Dec 15)
UPSTAIRS_FIRST_CHAPTER = 8  # the first chapter that uses STOP_WALL_MIN_UPSTAIRS
STOP_WALL_MEASURE = 1.0  # the wall distance is measured up to here (m)
STOP_WALL_RAYS = 64  # horizontal rays for the wall distance (one every 5.6 degrees)
FOYER_MIN_DISTANCE = 0.5  # the foyer stops keep this far from the shoe rack and the display shelf
FLOOR_NORMAL_Z = 0.7  # a face with |normal.z| above this is a floor or a ceiling, not a wall
STOP_PATTERN = re.compile(r"^cam_stop_(\d\d)_([a-z]+)$")

# Percentage table of STORY-TIMELINE.md section 3 (chapter 0 is the black loading screen, no camera).
CHAPTER_RANGE = {
    1: (0, 8), 2: (8, 12), 3: (12, 22), 4: (22, 34), 5: (34, 42),
    6: (42, 54), 7: (54, 60), 8: (60, 70), 9: (70, 95), 10: (95, 100),
}

# Regions where the camera may be (plan view x0, x1, y0, y1). "Not outside the world."
REGIONS = {
    "house": PLAN["house"],
    "yard": PLAN["yard"],
    "garden": PLAN["garden"],
    "street": (-40, 40, -24, -12),  # asphalt and both sidewalks of room_city
}
# Meshes the camera must not go through. No taxi (we ride inside it) and no door_* placeholders.
WALL_OBJECTS = [
    "room_city", "room_front", "mailbox", "room_foyer", "room_living", "room_kitchen",
    "room_bath", "room_bedroom", "room_study", "room_garden",
]


def log(message):
    print(f"[camera_path] {message}", flush=True)


def fail(message):
    log(f"FAIL: {message}")
    sys.exit(1)


# ---------------------------------------------------------------- the story points
# Two kinds of point, in story order:
#   via(x, y, z)                         a waypoint that only shapes the curve (door, corner, ...)
#   stop(chapter, name, pos, room, ...)  a place where the story stops. look_at is a point to look at.


def via(x, y, z=Z_G):
    return {"kind": "via", "pos": Vector((x, y, z))}


def stop(chapter, name, pos, room, look_at=None, direction=None):
    pos = Vector(pos)
    if look_at is not None:
        direction = Vector(look_at) - pos
    direction = Vector(direction).normalized()
    return {"kind": "stop", "chapter": chapter, "name": name, "pos": pos, "dir": direction, "room": room}


# Stair ramp: the eye follows the nose line of the steps, 1.6 m above it. y 2.5 is the first step, y 6.75 the last.
def stair_z(y):
    rise = FLOOR2_TOP / blockout.STAIR_STEPS
    return EYE + rise + (y - STAIRS[2]) * (FLOOR2_TOP / (STAIRS[3] - STAIRS[2]))


SX = (STAIRS[0] + STAIRS[1]) / 2  # the stairs centre line, x = -9.0

PATH = [
    # ---- chapter 1: taxi in the city, then the sidewalk in front of the house
    stop(1, "taxi", (-26, -15.3, Z_TAXI), "street", direction=(1, 0.35, 0)),
    via(-16, -15.3, Z_TAXI),
    via(-6.4, -15.3, Z_TAXI),  # the taxi has parked
    via(-6.2, -14.1, 1.5),  # steps out onto the sidewalk
    stop(1, "mailbox", (-6.2, -13.4, SIDEWALK_TOP + EYE), "front", look_at=(-7.0, -12.2, 1.1)),
    via(-5.4, -12.8, SIDEWALK_TOP + EYE),
    via(-5.0, -11.6, Z_G),  # the gate (x -6 to -4)
    via(-5.0, -9.5),
    # ---- chapter 2: the front door
    stop(2, "door", (-5.0, -6.2, Z_G), "front", look_at=(-5.0, -3.9, 1.1)),
    via(-5.0, -3.9),  # through the front door
    via(-4.7, -3.0),
    # Foyer: shoe rack on the south wall (x -3.0 to -1.8), display shelf on the north wall (x -3.2 to -1.4).
    stop(2, "shoes", (-3.8, -2.6, Z_G), "foyer", look_at=(-2.4, -3.55, 0.3)),
    stop(2, "collection", (-3.0, -1.8, Z_G), "foyer", look_at=(-2.3, -0.45, 1.2)),
    via(-4.0, -1.0),
    via(-4.6, 0.1),  # the wide opening into the living room (x -6 to -4, 2.0 m)
    # ---- chapter 3: living room (shelf on the east wall, coffee table, TV on the north wall)
    via(-4.4, 1.7),
    stop(3, "frames", (-2.1, 3.9, Z_G), "living", look_at=(-0.4, 3.9, 1.4)),
    stop(3, "cedt", (-2.1, 5.3, Z_G), "living", look_at=(-0.4, 5.3, 1.6)),
    via(-2.3, 6.4),
    stop(3, "book", (-2.4, 7.4, Z_G), "living", look_at=(-4.25, 7.2, 0.5)),
    stop(3, "controller", (-2.7, 8.5, Z_G), "living", look_at=(-4.25, 9.1, 0.5)),
    stop(3, "tv", (-4.25, 7.8, Z_G), "living", look_at=(-4.25, 9.54, 1.1)),
    via(-3.0, 7.0),
    via(-2.2, 5.9),
    via(-1.8, 4.7),
    via(-1.3, 3.0),
    via(-0.7, 1.9),
    via(0.0, 1.8),  # the kitchen door
    # ---- chapter 4: kitchen (fridge on the north wall, counter along the south wall, table in the east)
    via(0.9, 1.7),
    stop(4, "fridge", (1.9, 1.1, Z_G), "kitchen", look_at=(1.6, 3.0, 1.4)),
    stop(4, "pizza", (2.7, -1.5, Z_G), "kitchen", look_at=(2.2, -3.3, 0.95)),
    stop(4, "steak", (4.1, -1.5, Z_G), "kitchen", look_at=(3.6, -3.3, 0.95)),
    stop(4, "tea", (5.5, -1.5, Z_G), "kitchen", look_at=(5.0, -3.3, 0.95)),
    stop(4, "radio", (6.9, -1.5, Z_G), "kitchen", look_at=(6.4, -3.3, 1.0)),
    stop(4, "recipe", (8.3, -1.5, Z_G), "kitchen", look_at=(7.8, -3.3, 0.95)),
    stop(4, "coffee", (7.2, 1.1, Z_G), "kitchen", look_at=(8.5, 0.0, 0.8)),
    # ---- back hall, then the bathroom door
    via(7.4, 2.9),
    via(7.3, 4.4),
    via(6.4, 5.6),
    via(5.6, 6.4),
    via(5.0, 6.5),  # bathroom door (y 5.95 to 7.05)
    via(4.2, 6.5),
    # ---- chapter 5: bathroom (mirror on the west wall, shelf on the south wall)
    stop(5, "mirror", (1.9, 6.5, Z_G), "bath", look_at=(0.3, 6.5, 1.5)),
    stop(5, "soap", (3.3, 5.2, Z_G), "bath", look_at=(3.3, 3.9, 1.2)),
    via(4.3, 6.2),
    via(5.0, 6.5),
    via(6.2, 6.6),
    # ---- back hall, garden door (x 8)
    via(7.2, 7.8),
    via(8.0, 9.0),
    via(8.0, 10.0),
    via(7.9, 11.3),
    via(7.6, 12.6),
    # ---- chapter 6: garden, six planting spots in a row at y 17, walking east to west
    stop(6, "cedt", (6.5, 14.2, Z_G), "garden", look_at=(6.5, 17.0, 1.2)),
    stop(6, "hackathon", (3.9, 14.2, Z_G), "garden", look_at=(3.9, 17.0, 1.2)),
    stop(6, "capstone", (1.3, 14.2, Z_G), "garden", look_at=(1.3, 17.0, 1.2)),
    stop(6, "website", (-1.3, 14.2, Z_G), "garden", look_at=(-1.3, 17.0, 1.2)),
    stop(6, "kithub", (-3.9, 14.2, Z_G), "garden", look_at=(-3.9, 17.0, 1.2)),
    stop(6, "next", (-6.5, 14.2, Z_G), "garden", look_at=(-6.5, 17.0, 0.4)),
    # ---- back to the house along a lane nearer the house
    via(-7.9, 13.6),
    via(-8.1, 12.2),
    via(-5.5, 11.4),
    via(-1.0, 11.2),
    via(4.5, 11.4),
    via(7.4, 11.2),
    via(8.0, 10.5),
    via(8.0, 9.9),  # garden door again
    via(8.0, 8.7),
    via(7.6, 6.4),
    via(7.4, 4.4),
    via(7.3, 3.4),
    via(6.2, 2.6),
    via(4.0, 2.1),
    via(2.2, 1.9),
    via(0.0, 1.8),  # kitchen door again
    via(-1.4, 2.4),
    via(-2.6, 3.9),
    # ---- chapter 7: back on the sofa, then closer to the TV
    stop(7, "sofa", (-4.25, 5.65, Z_SOFA), "living", look_at=(-4.25, 9.54, 1.1)),
    stop(7, "tv", (-4.25, 8.3, Z_SOFA), "living", look_at=(-4.25, 9.54, 1.1)),
    # ---- chapter 8: to the stairs (bottom landing y 1.0 to 2.5), up, the corridor, the bedroom
    via(-5.6, 7.7, 1.5),
    via(-6.5, 6.5),
    via(-6.9, 4.4),
    via(-6.8, 2.6),
    via(-7.4, 1.7),
    via(-8.3, 1.5),
    via(-8.9, 1.9),
    via(SX, 2.5, stair_z(2.5)),
    via(SX, 4.0, stair_z(4.0)),
    via(SX, 5.5, stair_z(5.5)),
    via(SX, 6.75, Z_U),  # the top step meets the corridor floor
    via(SX, 7.6, Z_U),
    via(-8.2, 8.3, Z_U),
    via(-6.5, 8.55, Z_U),
    via(-4.6, 8.55, Z_U),
    via(-3.5, 8.3, Z_U),
    via(-3.5, 7.0, Z_U),  # bedroom door (x -4.05 to -2.95)
    via(-3.4, 6.0, Z_U),
    stop(8, "alarm", (-0.6, 3.5, Z_U), "bedroom", look_at=(1.1, 3.6, FLOOR2_TOP + 0.62)),
    # The certificate is the one in the study (Owner decision, Dec 15), so chapter 8 has only the alarm stop.
    # Out of the bedroom door (x -4.05 to -2.95), then east along the corridor (y 7.25 to 9.75, the window at the
    # far end is straight ahead), then a right turn (south) through door_study (x 5.45 to 6.55, in the wall y 6.75 to 7.25).
    via(-1.8, 4.7, Z_U),
    via(-3.0, 5.9, Z_U),
    via(-3.5, 7.0, Z_U),
    via(-3.5, 8.0, Z_U),
    via(-2.0, 8.6, Z_U),
    via(0.0, 8.55, Z_U),
    via(2.0, 8.5, Z_U),
    via(3.8, 8.55, Z_U),
    via(5.0, 8.4, Z_U),
    via(5.7, 7.9, Z_U),  # the right turn starts
    via(6.0, 7.4, Z_U),
    via(6.0, 6.9, Z_U),  # through the study door, straight south
    via(5.9, 5.8, Z_U),
    via(5.3, 4.5, Z_U),
    # ---- chapter 9: study. Facing south from the door: the desk with the laptop straight ahead (south wall),
    # the bookshelf zone on the left (east wall), the kanban board and the certificates on the right (west wall).
    # Order by place (Owner decision, Dec 15), so the camera does not zig-zag: the west wall walking south
    # (frame, certificate, kanban board), then the desk group walking east (laptop, notebook, lamp), then the
    # bookshelf on the east wall, then the push into the laptop screen.
    stop(9, "frame", (4.6, 3.2, Z_U), "study", look_at=(2.35, 3.2, FLOOR2_TOP + 1.8)),  # west wall, free space after the certificates
    stop(9, "certificate", (4.6, 1.6, Z_U), "study", look_at=(2.35, 1.6, FLOOR2_TOP + 1.7)),  # zone_study_certificates, west wall
    stop(9, "cork", (4.6, -1.0, Z_U), "study", look_at=(2.35, -1.0, FLOOR2_TOP + 1.65)),  # the kanban board, west wall
    stop(9, "laptop", (5.8, -0.9, Z_U), "study", look_at=(6.0, -3.4, FLOOR2_TOP + 0.95)),
    stop(9, "notebook", (6.5, -1.0, Z_U), "study", look_at=(7.0, -3.2, FLOOR2_TOP + 0.77)),
    stop(9, "lamp", (7.2, -1.1, Z_U), "study", look_at=(7.3, -3.3, FLOOR2_TOP + 1.2)),  # inside the desk zone (x 4.5 to 7.5)
    stop(9, "bookshelf", (7.8, -0.75, Z_U), "study", look_at=(9.35, -0.75, FLOOR2_TOP + 1.3)),  # east wall
    # ---- chapter 10: the push into the laptop screen (the camera hovers 0.6 m above the desk)
    stop(10, "screen", (6.0, -2.85, 4.55), "study", look_at=(6.0, -3.4, 4.3)),
]


# ---------------------------------------------------------------- small maths


def smoothstep(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3.0 - 2.0 * u)


def floor_level(x, y, z):
    """The z of the floor under the camera (not a ray: a rule from the plan)."""
    hx0, hx1, hy0, hy1 = PLAN["house"]
    if hx0 <= x <= hx1 and hy0 <= y <= hy1:
        return FLOOR2_TOP if z > FLOOR2_TOP - 0.1 else 0.0
    if y < -14:
        return STREET_TOP
    if y < -12:
        return SIDEWALK_TOP
    return 0.0


def on_stairs(x, y):
    return STAIRS[0] <= x <= STAIRS[1] and STAIRS[2] <= y <= STAIRS[3]


def region_of(x, y):
    for name, (x0, x1, y0, y1) in REGIONS.items():
        if x0 <= x <= x1 and y0 <= y <= y1:
            return name
    return None


def to_gltf(v):
    """Blender (Z up) to glTF (Y up): (x, y, z) becomes (x, z, -y). The same as the glTF exporter."""
    return [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]


# ---------------------------------------------------------------- the curve


def bezier_handles(points):
    """Centripetal Catmull-Rom turned into Bezier handles (no overshoot at sharp turns)."""
    n = len(points)
    t = [0.0]
    for i in range(1, n):
        t.append(t[-1] + max((points[i] - points[i - 1]).length, 1e-3) ** 0.5)
    der = []
    for i in range(n):
        if i == 0:
            der.append((points[1] - points[0]) / (t[1] - t[0]))
        elif i == n - 1:
            der.append((points[i] - points[i - 1]) / (t[i] - t[i - 1]))
        else:
            a = (points[i] - points[i - 1]) / (t[i] - t[i - 1])
            b = (points[i + 1] - points[i - 1]) / (t[i + 1] - t[i - 1])
            c = (points[i + 1] - points[i]) / (t[i + 1] - t[i])
            der.append(a - b + c)
    right, left = [None] * n, [None] * n
    for i in range(n - 1):
        dt = t[i + 1] - t[i]
        right[i] = points[i] + der[i] * dt / 3.0
        left[i + 1] = points[i + 1] - der[i + 1] * dt / 3.0
    right[n - 1] = points[n - 1] * 2.0 - left[n - 1]
    left[0] = points[0] * 2.0 - right[0]
    return left, right


class CurvePath:
    """The same cubic Bezier segments Blender draws, sampled finely so we can measure arc length."""

    def __init__(self, points):
        self.points = points
        self.left, self.right = bezier_handles(points)
        self.dense = []  # points, every ~2.5 cm
        self.cum = []  # arc length at each dense point
        self.control_s = []  # arc length at each control point
        total = 0.0
        for i in range(len(points) - 1):
            p0, h1, h2, p1 = points[i], self.right[i], self.left[i + 1], points[i + 1]
            steps = max(8, int((p1 - p0).length * 40))
            self.control_s.append(total)
            for k in range(steps):
                u = k / steps
                v = (1 - u) ** 3 * p0 + 3 * (1 - u) ** 2 * u * h1 + 3 * (1 - u) * u * u * h2 + u ** 3 * p1
                if self.dense:
                    total += (v - self.dense[-1]).length
                self.dense.append(v)
                self.cum.append(total)
        total += (points[-1] - self.dense[-1]).length
        self.dense.append(points[-1].copy())
        self.cum.append(total)
        self.control_s.append(total)
        self.length = total

    def at(self, s):
        s = max(0.0, min(self.length, s))
        i = bisect.bisect_right(self.cum, s) - 1
        i = min(i, len(self.dense) - 2)
        span = self.cum[i + 1] - self.cum[i]
        u = 0.0 if span < 1e-12 else (s - self.cum[i]) / span
        return self.dense[i].lerp(self.dense[i + 1], u)

    def tangent(self, s):
        a, b = max(0.0, s - 0.1), min(self.length, s + 0.1)
        d = self.at(b) - self.at(a)
        return d.normalized() if d.length > 1e-9 else Vector((0, 1, 0))

    def samples(self, spacing):
        """(s, point) every `spacing` metres, always including the very end."""
        out, s = [], 0.0
        while s < self.length:
            out.append((s, self.at(s)))
            s += spacing
        out.append((self.length, self.at(self.length)))
        return out


# ---------------------------------------------------------------- stops and progress


def stop_name(e):
    """The Blender name of a stop: cam_stop_<chapter>_<name>."""
    return f"cam_stop_{e['chapter']:02d}_{e['name']}"


def stop_list():
    """The stops in path order with their index in PATH."""
    return [(i, e) for i, e in enumerate(PATH) if e["kind"] == "stop"]


def assign_progress(stops):
    """Progress 0..1 for each stop: spread evenly inside the chapter range (cell centres).

    Stop k of n in a range lo..hi gets lo + (k + 0.5) / n * (hi - lo). The very first stop of the path is 0
    and the very last is 1, so the whole scroll is covered.
    """
    by_chapter = {}
    for _, e in stops:
        by_chapter.setdefault(e["chapter"], []).append(e)
    for chapter, items in by_chapter.items():
        lo, hi = CHAPTER_RANGE[chapter]
        for k, e in enumerate(items):
            e["progress"] = (lo + (k + 0.5) / len(items) * (hi - lo)) / 100.0
    stops[0][1]["progress"] = 0.0
    stops[-1][1]["progress"] = 1.0


def look_direction(path, stop_s, stops, s):
    """Where the camera looks at distance s: the walking direction, blended to the stop direction near a stop."""
    tangent = path.tangent(s)
    best_w, best_dir = 0.0, None
    for j, (_, e) in enumerate(stops):
        gaps = []
        if j > 0:
            gaps.append(stop_s[j] - stop_s[j - 1])
        if j < len(stops) - 1:
            gaps.append(stop_s[j + 1] - stop_s[j])
        radius = min(1.5, 0.5 * min(gaps))
        w = smoothstep(1.0 - abs(s - stop_s[j]) / radius) if radius > 1e-9 else 0.0
        if w > best_w:
            best_w, best_dir = w, e["dir"]
    if best_dir is None:
        return tangent
    mixed = tangent.lerp(best_dir, best_w)
    return mixed.normalized() if mixed.length > 1e-3 else best_dir.copy()


# ---------------------------------------------------------------- checks


def build_trees():
    """One BVH tree per wall object, in world space."""
    trees = []
    for name in WALL_OBJECTS:
        obj = bpy.data.objects.get(name)
        if obj is None:
            fail(f"object {name} is missing from the blend. Run blockout.py first")
        mesh = obj.data
        mesh.calc_loop_triangles()
        verts = [obj.matrix_world @ v.co for v in mesh.vertices]
        tris = [tuple(t.vertices) for t in mesh.loop_triangles]
        trees.append((name, BVHTree.FromPolygons(verts, tris, all_triangles=True)))
    return trees


def wall_hits(trees, a, b):
    """Walls (not floors) between a and b."""
    d = b - a
    length = d.length
    if length < 1e-9:
        return []
    d = d / length
    hits = []
    for name, tree in trees:
        origin, remaining = a.copy(), length
        for _ in range(12):  # skip floors and ceilings, stop at the first wall
            loc, normal, _index, dist = tree.ray_cast(origin, d, remaining)
            if loc is None:
                break
            if abs(normal.z) < FLOOR_NORMAL_Z:
                hits.append((name, loc))
                break
            origin = loc + d * 1e-4
            remaining -= dist + 1e-4
            if remaining <= 0:
                break
    return hits


def clearance(trees, p):
    """The shortest horizontal distance from p to a wall, looking in 8 directions up to 0.6 m."""
    best = 0.6
    for k in range(8):
        a = math.radians(45 * k)
        d = Vector((math.cos(a), math.sin(a), 0.0))
        for _name, tree in trees:
            loc, normal, _index, dist = tree.ray_cast(p, d, best)
            if loc is not None and abs(normal.z) < FLOOR_NORMAL_Z:
                best = min(best, dist)
    return best


def wall_distance(trees, p, limit, rays=STOP_WALL_RAYS):
    """The shortest horizontal distance from p to a wall, looking in `rays` directions, never more than `limit`."""
    best = limit
    for k in range(rays):
        a = 2 * math.pi * k / rays
        d = Vector((math.cos(a), math.sin(a), 0.0))
        for _name, tree in trees:
            loc, normal, _index, dist = tree.ray_cast(p, d, best)
            if loc is not None and abs(normal.z) < FLOOR_NORMAL_Z:
                best = min(best, dist)
    return best


def check_stop_walls(trees, stops):
    """No stop is closer than its minimum to a wall: STOP_WALL_MIN (0.5 m), and STOP_WALL_MIN_UPSTAIRS (0.6 m) from
    chapter UPSTAIRS_FIRST_CHAPTER (8) on.

    Distances are measured up to STOP_WALL_MEASURE metres, so a result equal to it means "at least that".
    Returns (problems, the smallest distance seen)."""
    problems, lowest = [], 99.0
    for _, e in stops:
        minimum = STOP_WALL_MIN_UPSTAIRS if e["chapter"] >= UPSTAIRS_FIRST_CHAPTER else STOP_WALL_MIN
        d = wall_distance(trees, e["pos"], STOP_WALL_MEASURE)
        lowest = min(lowest, d)
        if d < minimum - 1e-9:
            problems.append(f"{stop_name(e)} is {d:.2f} m from a wall, below {minimum} m")
    return problems, lowest


def segment_index(path, s):
    """Index of the control point where the segment holding distance s starts (for a readable error)."""
    i = max(0, bisect.bisect_right(path.control_s, s) - 1)
    i = min(i, len(path.points) - 2)
    return i


def check_foyer(path, stops, stop_s, problems):
    """The two foyer stops keep 0.5 m from the real boxes, and the walk from the door never turns back."""
    by_name = {stop_name(e): (e, s) for (_, e), s in zip(stops, stop_s)}
    # Real bounds from the blockout (plan rectangles of the boxes in room_foyer).
    objects = {label: blockout.FOYER_ITEMS[label][0] for label in ("shoe rack", "display shelf")}
    lowest = 99.0
    for name in ("cam_stop_02_shoes", "cam_stop_02_collection"):
        if name not in by_name:
            problems.append(f"{name} is missing")
            continue
        pos = by_name[name][0]["pos"]
        for label, (x0, x1, y0, y1) in objects.items():
            gap = math.hypot(max(x0 - pos.x, 0.0, pos.x - x1), max(y0 - pos.y, 0.0, pos.y - y1))
            lowest = min(lowest, gap)
            if gap < FOYER_MIN_DISTANCE - 1e-9:
                problems.append(f"{name} is {gap:.2f} m from the {label}, below {FOYER_MIN_DISTANCE} m")
    log(f"foyer: the stops are at least {lowest:.2f} m (plan distance) from the shoe rack and the display shelf (minimum {FOYER_MIN_DISTANCE})")

    # No backtracking: from the door stop to the first chapter 3 stop, y must never go down (towards the door wall).
    door = by_name.get("cam_stop_02_door")
    first_living = next((e for _, e in stops if e["chapter"] == 3), None)
    if door is None or first_living is None:
        problems.append("foyer walk: the door stop or the first chapter 3 stop is missing")
        return
    start, end = door[1], by_name[stop_name(first_living)][1]
    previous_y, worst = None, 0.0
    for k in range(int((end - start) / 0.05) + 1):
        s = start + k * 0.05
        y = path.at(s).y
        if previous_y is not None and previous_y - y > worst:
            worst = previous_y - y
            at = (s, path.at(s))
        previous_y = y
    log(f"foyer walk: largest step back towards the front door wall between the door stop and {stop_name(first_living)}: {worst:.3f} m")
    if worst > 0.01:
        s, p = at
        problems.append(
            f"foyer walk: the path moves back towards the front door wall by {worst:.2f} m at ({p.x:.2f}, {p.y:.2f}), "
            f"near path point {segment_index(path, s)}"
        )


def run_checks(path, stops, stop_s, labels):
    problems = []

    # 1. names and chapters
    names = [stop_name(e) for _, e in stops]
    for n in names:
        if not STOP_PATTERN.match(n):
            problems.append(f"stop name {n} does not match cam_stop_<NN>_<lowercase word>")
    if len(set(names)) != len(names):
        problems.append("two stops have the same name")
    chapters = {e["chapter"] for _, e in stops}
    for c in range(1, 11):
        if c not in chapters:
            problems.append(f"chapter {c:02d} has no stop")
    if any(c < 1 or c > 10 for c in chapters):
        problems.append("a stop uses a chapter outside 01 to 10")

    # 2. progress: inside the chapter range, and strictly increasing along the path
    previous = -1.0
    for (_, e), n in zip(stops, names):
        lo, hi = CHAPTER_RANGE[e["chapter"]]
        if not 0.0 <= e["progress"] <= 1.0:
            problems.append(f"{n}: progress {e['progress']} is outside 0..1")
        if not lo / 100.0 - 1e-9 <= e["progress"] <= hi / 100.0 + 1e-9:
            problems.append(f"{n}: progress {e['progress']:.4f} is outside its chapter range {lo} to {hi} percent")
        if e["progress"] <= previous:
            problems.append(f"{n}: progress {e['progress']:.4f} does not increase along the path")
        previous = e["progress"]
    if any(b <= a for a, b in zip(stop_s, stop_s[1:])):
        problems.append("the stops are not in increasing order along the curve")
    for i in range(len(PATH) - 1):
        if (PATH[i]["pos"] - PATH[i + 1]["pos"]).length < 0.05:
            problems.append(f"path points {i} and {i + 1} are closer than 5 cm")

    # 2b. the foyer stops and the walk through the foyer
    check_foyer(path, stops, stop_s, problems)

    # 3. the curve passes through every stop
    worst = max(min((e["pos"] - p).length for p in path.dense) for _, e in stops)
    log(f"largest distance from a stop to the curve: {worst:.3f} m (the curve is sampled every ~2.5 cm)")
    if worst > 0.03:
        problems.append(f"a stop is {worst:.3f} m away from the curve")

    # 4. walls, height and region, every 0.1 m
    trees = build_trees()
    # Self test: the wall test must really see a wall. A line through the kitchen south wall (y -4 to -3.75).
    if not wall_hits(trees, Vector((3, -6, 1.6)), Vector((3, -2, 1.6))):
        fail("self test: the wall test did not see the kitchen south wall. The checks cannot be trusted")
    if wall_hits(trees, Vector((-5, -6, 1.6)), Vector((-5, -2, 1.6))):
        fail("self test: the wall test sees a wall inside the front door opening")
    log("self test: a line through a wall is hit, a line through the front door is not")
    # Part 3 self tests: the study wall beside the door is a wall, the study door opening is not, and the
    # stop distance check complains about a stop 0.35 m from a wall (ground and first floor) and not about one 1.2 m away.
    if not wall_hits(trees, Vector((3.0, 8.5, Z_U)), Vector((3.0, 5.5, Z_U))):
        fail("self test: the wall test did not see the study wall beside door_study")
    if wall_hits(trees, Vector((6.0, 8.5, Z_U)), Vector((6.0, 5.5, Z_U))):
        fail("self test: the wall test sees a wall inside the door_study opening")
    fake = lambda pos, chapter=1: [(0, {"kind": "stop", "chapter": chapter, "name": "test", "pos": pos})]
    for label, pos, chapter, should_fail in [
        ("0.35 m from the kitchen south wall", Vector((3.0, -3.4, Z_G)), 1, True),
        ("0.35 m from the study north wall", Vector((3.0, 6.4, Z_U)), 9, True),
        ("0.55 m from the study north wall, chapter 9 (needs 0.6)", Vector((3.0, 6.2, Z_U)), 9, True),
        ("0.55 m from the kitchen south wall, chapter 4 (needs 0.5)", Vector((3.0, -3.2, Z_G)), 4, False),
        ("1.2 m from a wall", Vector((3.0, -2.55, Z_G)), 1, False),
    ]:
        if bool(check_stop_walls(trees, fake(pos, chapter))[0]) != should_fail:
            fail(
                f"self test: the stop wall distance check gave the wrong answer for a stop {label}. "
                "The self test positions depend on the layout (the kitchen south wall and the study walls): "
                "if the layout changed, check the positions first, the check itself may be fine"
            )
    log("self test: the stop wall distance check complains about a stop 0.35 m from a wall and not about one 1.2 m away")
    samples = path.samples(SAMPLE_CHECK)
    hit_count = 0
    height_bad, region_bad = [], []
    min_h, max_h = 99.0, -99.0
    counts = {}
    for k, (s, p) in enumerate(samples):
        if k:
            for name, loc in wall_hits(trees, samples[k - 1][1], p):
                hit_count += 1
                if hit_count <= 8:
                    i = segment_index(path, s)
                    problems.append(
                        f"wall hit in {name} at ({loc.x:.2f}, {loc.y:.2f}, {loc.z:.2f}), "
                        f"between path points {i} ({labels[i]}) and {i + 1} ({labels[i + 1]})"
                    )
        region = region_of(p.x, p.y)
        counts[region] = counts.get(region, 0) + 1
        if region is None:
            region_bad.append((s, p))
        elif p.z > FLOOR2_TOP - 0.1 and region != "house":
            region_bad.append((s, p))
        if not on_stairs(p.x, p.y):
            h = p.z - floor_level(p.x, p.y, p.z)
            min_h, max_h = min(min_h, h), max(max_h, h)
            if h < EYE_MIN - 1e-6 or h > EYE_MAX + 1e-6:
                height_bad.append((s, p, h))
    log(f"wall test: {len(samples)} samples every {SAMPLE_CHECK} m over {path.length:.1f} m, {hit_count} hit a wall")
    log(f"eye height above the floor, outside the stairs: {min_h:.2f} to {max_h:.2f} m (allowed {EYE_MIN} to {EYE_MAX})")
    log("samples per region: " + ", ".join(f"{k} {v}" for k, v in counts.items()))
    for s, p, h in height_bad[:5]:
        i = segment_index(path, s)
        problems.append(f"eye height {h:.2f} m at ({p.x:.2f}, {p.y:.2f}, {p.z:.2f}) near path point {i} ({labels[i]})")
    for s, p in region_bad[:5]:
        i = segment_index(path, s)
        problems.append(f"outside the house and yard at ({p.x:.2f}, {p.y:.2f}, {p.z:.2f}) near path point {i} ({labels[i]})")

    # 4b. no stop is closer to a wall than STOP_WALL_MIN (0.5 m), or STOP_WALL_MIN_UPSTAIRS (0.6 m) for chapters 8 to 10
    stop_problems, lowest_stop = check_stop_walls(trees, stops)
    problems += stop_problems
    if lowest_stop >= STOP_WALL_MEASURE - 1e-9:
        log(f"stops: every stop is at least {STOP_WALL_MEASURE:.1f} m from a wall (measured up to {STOP_WALL_MEASURE:.1f} m; minimum {STOP_WALL_MIN}, {STOP_WALL_MIN_UPSTAIRS} for chapters 8 to 10)")
    else:
        log(f"stops: the closest stop is {lowest_stop:.2f} m from a wall (minimum {STOP_WALL_MIN}, {STOP_WALL_MIN_UPSTAIRS} for chapters 8 to 10)")

    # 5. clearance, only a warning (the camera near plane is 0.05 to 0.1 m)
    close = []
    lowest = 0.6
    for s, p in path.samples(SAMPLE_EXPORT):
        c = clearance(trees, p)
        lowest = min(lowest, c)
        if c < CLEARANCE_WARN:
            close.append((s, p, c))
    log(f"closest the camera gets to a wall: {lowest:.2f} m. {len(close)} samples (every {SAMPLE_EXPORT} m) are closer than {CLEARANCE_WARN} m")
    for s, p, c in close[:5]:
        i = segment_index(path, s)
        log(f"  warning: {c:.2f} m from a wall at ({p.x:.2f}, {p.y:.2f}, {p.z:.2f}) near path point {i} ({labels[i]})")

    for problem in problems:
        log(f"problem: {problem}")
    if problems:
        fail(f"{len(problems)} check(s) failed")
    log("OK: names, chapters, progress, walls, eye heights and regions all pass")


# ---------------------------------------------------------------- files


def newest_blend():
    numbers = {}
    for path in BLEND_DIR.glob("house_[0-9][0-9][0-9].blend"):
        numbers[int(path.name[6:9])] = path
    if not numbers:
        fail(f"no house_NNN.blend in {BLEND_DIR}. Run blockout.py first")
    highest = max(numbers)
    return highest, numbers[highest]


# ---------------------------------------------------------------- build in Blender


def remove_old():
    """A rerun starts from a file that may already hold a path: take the old one out first."""
    for obj in list(bpy.data.objects):
        if obj.name == "cam_path" or obj.name.startswith("cam_stop_"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for curve in list(bpy.data.curves):
        if curve.name.startswith("cam_path") and curve.users == 0:
            bpy.data.curves.remove(curve)


def build_objects(path, stops):
    scene = bpy.context.scene
    collection = bpy.data.collections.get("camera_path")
    if collection is None:
        collection = bpy.data.collections.new("camera_path")
        scene.collection.children.link(collection)

    curve = bpy.data.curves.new("cam_path", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 24
    curve.path_duration = 1000  # frames of the timeline when the path is animated
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(path.points) - 1)
    for point, p, left, right in zip(spline.bezier_points, path.points, path.left, path.right):
        point.handle_left_type = point.handle_right_type = "FREE"
        point.co = p
        point.handle_left = left
        point.handle_right = right
    curve_obj = bpy.data.objects.new("cam_path", curve)
    collection.objects.link(curve_obj)

    empties = []
    for _, e in stops:
        name = stop_name(e)
        empty =bpy.data.objects.new(name, None)
        empty.empty_display_type = "ARROWS"
        empty.empty_display_size = 0.5
        empty.location = e["pos"]
        # The camera looks along local -Z with local +Y up: the same rule as a Blender camera.
        empty.rotation_euler = e["dir"].to_track_quat("-Z", "Y").to_euler()
        empty["progress"] = float(e["progress"])
        empty["chapter"] = int(e["chapter"])
        try:
            empty.id_properties_ui("progress").update(min=0.0, max=1.0)
        except Exception as error:  # the UI helper may differ between versions
            log(f"note: could not set the range of progress: {error!r}")
        collection.objects.link(empty)
        empties.append(empty)
    bpy.context.view_layer.update()
    return curve_obj, empties


def check_empties(empties, stops):
    """The -Z axis of every empty must be the look direction we meant."""
    for empty, (_, e) in zip(empties, stops):
        axis = empty.matrix_world.to_quaternion() @ Vector((0, 0, -1))
        if axis.angle(e["dir"]) > 0.001:
            fail(f"{empty.name}: its -Z axis does not point along the look direction")


def export_json(path, stops, stop_s, names, blend_name):
    stops_out = []
    for (_, e), n in zip(stops, names):
        stops_out.append({
            "name": n,
            "chapter": e["chapter"],
            "progress": round(e["progress"], 5),
            "position": to_gltf(e["pos"]),
            "look": to_gltf(e["dir"]),
            "eye_height": round(e["pos"].z - floor_level(e["pos"].x, e["pos"].y, e["pos"].z), 3),
        })
    # progress at any distance s: straight line between the neighbouring stops
    progress_points = [e["progress"] for _, e in stops]
    points = []
    for s, p in path.samples(SAMPLE_EXPORT):
        j = min(max(bisect.bisect_right(stop_s, s) - 1, 0), len(stops) - 2)
        span = stop_s[j + 1] - stop_s[j]
        u = 0.0 if span < 1e-9 else (s - stop_s[j]) / span
        progress = progress_points[j] + max(0.0, min(1.0, u)) * (progress_points[j + 1] - progress_points[j])
        look = look_direction(path, stop_s, stops, s)
        points.append({"position": to_gltf(p), "look": to_gltf(look), "progress": round(progress, 5)})
    data = {
        "format_version": 1,
        "unit": "metres",
        "coordinate_system": (
            "glTF, Y up. Converted from Blender (Z up): x stays x, y becomes z, z becomes minus y. "
            "The same conversion the glTF exporter makes with export_yup = True."
        ),
        "look_note": "look is a unit vector, the direction the camera faces. Directions use the same conversion.",
        "progress_note": (
            "progress is 0 to 1 along the scroll. Each stop is spread evenly inside its chapter range from "
            "STORY-TIMELINE.md section 3, except the first stop (progress 0) and the last stop (progress 1), "
            "which are forced, so they are not evenly spaced like the others. "
            "Points between stops are a straight line in distance between the two stops."
        ),
        "source_blend": blend_name,
        "path_length": round(path.length, 3),
        "sample_spacing": SAMPLE_EXPORT,
        "stops": stops_out,
        "path": points,
    }
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    JSON_PATH.write_text(json.dumps(data, indent=1), encoding="utf-8")
    log(f"wrote {JSON_PATH} ({len(stops_out)} stops, {len(points)} path points)")
    return data


def print_table(stops, stop_s, names):
    log("stops in path order")
    log("  #  chapter name                  room      progress  x (m)    y (m)    z (m)   eye   at (m)")
    for k, ((_, e), n, s) in enumerate(zip(stops, names, stop_s), start=1):
        eye = e["pos"].z - floor_level(e["pos"].x, e["pos"].y, e["pos"].z)
        log(
            f"  {k:>2} {e['chapter']:>5}   {n:<26} {e['room']:<8} {e['progress'] * 100:>7.2f}%  "
            f"{e['pos'].x:>6.2f}  {e['pos'].y:>6.2f}  {e['pos'].z:>6.2f}  {eye:>4.2f}  {s:>6.1f}"
        )


def main():
    log(f"Blender {bpy.app.version_string}")
    number, source = newest_blend()
    log(f"opening {source}")
    bpy.ops.wm.open_mainfile(filepath=str(source))

    stops = stop_list()
    assign_progress(stops)
    names = [stop_name(e) for _, e in stops]
    path = CurvePath([e["pos"] for e in PATH])
    stop_s = [path.control_s[i] for i, _ in stops]
    # A readable name for every control point, used in error messages.
    labels = [
        f"stop {e['chapter']:02d}_{e['name']}" if e["kind"] == "stop" else f"via {e['pos'].x:.1f}, {e['pos'].y:.1f}"
        for e in PATH
    ]

    print_table(stops, stop_s, names)
    log(f"path: {len(PATH)} points ({len(stops)} stops), {path.length:.1f} m long")

    # Everything is checked in memory first. A failure here leaves no file behind.
    run_checks(path, stops, stop_s, labels)
    remove_old()
    _curve, empties = build_objects(path, stops)
    check_empties(empties, stops)

    new_number = number + 1
    blend_path = BLEND_DIR / f"house_{new_number:03d}.blend"
    while blend_path.exists():  # never overwrite
        new_number += 1
        blend_path = BLEND_DIR / f"house_{new_number:03d}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    log(f"saved {blend_path}")
    export_json(path, stops, stop_s, names, blend_path.name)
    log("OK: all checks passed")


if __name__ == "__main__":
    # Blender exits 0 after an uncaught Python error, so turn any error into exit code 1.
    try:
        main()
    except Exception as error:
        fail(f"unexpected error: {error!r}")
