"""Ticket 14, part 2: preview images of the camera path, so the order can be approved without opening Blender.

Run headless, from the repo root (after camera_path.py):
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\preview_path.py

It opens the newest house_NNN.blend (it must hold the cam_stop_* empties) and house-path.json, then writes to
D:\\Projects\\portfolio-assets\\v3\\exports\\path\\previews\\house_NNN\\ (one folder per blend, nothing is deleted):
  NN_cam_stop_CC_name.png   one Workbench image per stop, seen from the camera (960 x 540). NN is the order on the path.
  path_top_all.png          the whole path from above, drawn as a red line, stops as blue dots with their number
  path_top_ground.png       the same, first floor hidden, ground floor part of the path only
  path_top_upstairs.png     the same, upstairs part of the path only
  index.txt                 the numbers on the top views: which number is which stop
The .blend file is NOT saved. Nothing in the repo changes. Only Blender's built-in Python is used.
"""

import json
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ASSETS_ROOT = Path(r"D:\Projects\portfolio-assets\v3")
BLEND_DIR = ASSETS_ROOT / "blend"
EXPORT_DIR = ASSETS_ROOT / "exports" / "path"
JSON_PATH = EXPORT_DIR / "house-path.json"
PREVIEW_ROOT = EXPORT_DIR / "previews"
UP_FLOOR = 3.2  # first floor top: points above it belong to the "upstairs" part


def log(message):
    print(f"[preview_path] {message}", flush=True)


def fail(message):
    log(f"FAIL: {message}")
    sys.exit(1)


def newest_blend():
    numbers = {int(p.name[6:9]): p for p in BLEND_DIR.glob("house_[0-9][0-9][0-9].blend")}
    if not numbers:
        fail(f"no house_NNN.blend in {BLEND_DIR}")
    return numbers[max(numbers)]


def from_gltf(v):
    """glTF (x, y up, z) back to Blender (x, -z, y up)."""
    return Vector((v[0], -v[2], v[1]))


def setup_workbench(scene):
    """Same plain look as the blockout previews (copied on purpose: the two scripts stay independent)."""
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.image_settings.file_format = "PNG"
    shading = scene.display.shading
    for key, value in {"light": "STUDIO", "color_type": "MATERIAL", "show_object_outline": True, "show_cavity": True}.items():
        try:
            setattr(shading, key, value)
        except Exception as error:
            log(f"note: could not set shading.{key}: {error!r}")
    for target, key, value in [
        (shading, "show_shadows", True),
        (shading, "shadow_intensity", 0.6),
        (scene.display, "light_direction", (0.6, -0.5, -0.45)),
    ]:
        try:
            setattr(target, key, value)
        except Exception as error:
            log(f"note: could not set {key}: {error!r}")


def render(scene, cam, size, path):
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(path)
    path.unlink(missing_ok=True)
    bpy.ops.render.render(write_still=True)
    if not path.exists() or path.stat().st_size == 0:
        fail(f"{path} was not created")


def new_camera(scene, name, lens=28, clip=(0.05, 300.0)):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    data.clip_start, data.clip_end = clip
    cam = bpy.data.objects.new(name, data)
    scene.collection.objects.link(cam)
    return cam


def colour_material(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1.0)
    return mat


def make_line(scene, name, points, material):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = 0.12
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for sp, p in zip(spline.points, points):
        sp.co = (p.x, p.y, p.z, 1.0)
    obj = bpy.data.objects.new(name, curve)
    obj.data.materials.append(material)
    obj.show_in_front = True
    scene.collection.objects.link(obj)
    return obj


def make_dot(scene, name, location, material, radius=0.35):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=radius)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(material)
    obj.location = location
    obj.show_in_front = True
    scene.collection.objects.link(obj)
    return obj


def make_label(scene, name, text, location, material, size=1.1):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = text
    curve.size = size
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    obj = bpy.data.objects.new(name, curve)
    obj.data.materials.append(material)
    obj.location = location  # a text lies flat in XY and faces +Z, so the top camera reads it
    obj.show_in_front = True
    scene.collection.objects.link(obj)
    return obj


def main():
    log(f"Blender {bpy.app.version_string}")
    source = newest_blend()
    log(f"opening {source}")
    bpy.ops.wm.open_mainfile(filepath=str(source))
    if not JSON_PATH.exists():
        fail(f"{JSON_PATH} is missing. Run camera_path.py first")
    data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    scene = bpy.context.scene

    empties = {o.name: o for o in bpy.data.objects if o.name.startswith("cam_stop_")}
    stops = data["stops"]
    for s in stops:
        if s["name"] not in empties:
            fail(f"{s['name']} is in the JSON but not in {source.name}")
    log(f"{len(stops)} stops, {len(data['path'])} path points")

    # One folder per blend (previews\house_013\...), so earlier previews are never deleted.
    preview_dir = PREVIEW_ROOT / source.stem
    preview_dir.mkdir(parents=True, exist_ok=True)
    setup_workbench(scene)
    taxi = bpy.data.objects.get("taxi")

    # ---- one image per stop, from the empty's own position and direction
    cam = new_camera(scene, "preview_cam")
    for number, s in enumerate(stops, start=1):
        empty = empties[s["name"]]
        cam.matrix_world = Matrix.LocRotScale(empty.matrix_world.translation, empty.matrix_world.to_quaternion(), None)
        if taxi is not None:
            taxi.hide_render = s["name"].endswith("_taxi")  # we sit inside the box at the first stop
        render(scene, cam, (960, 540), preview_dir / f"{number:02d}_{s['name']}.png")
    if taxi is not None:
        taxi.hide_render = False
    log(f"rendered {len(stops)} stop views")

    # ---- top views: the path as a line, stops as dots with numbers
    points = [from_gltf(p["position"]) for p in data["path"]]
    lift = Vector((0, 0, 0.3))
    ground = [p + lift for p in points if p.z < UP_FLOOR + 0.05]
    upper = [p + lift for p in points if p.z >= UP_FLOOR + 0.05]
    red = colour_material("line_red", (0.85, 0.08, 0.08))
    blue = colour_material("dot_blue", (0.1, 0.25, 0.9))
    black = colour_material("label_black", (0.0, 0.0, 0.0))
    line_ground = make_line(scene, "line_ground", ground, red)
    line_upper = make_line(scene, "line_upper", upper, red) if len(upper) > 1 else None

    dots, labels, lines = [], [], []
    for number, s in enumerate(stops, start=1):
        p = from_gltf(s["position"])
        is_upper = p.z >= UP_FLOOR
        dot = make_dot(scene, f"dot_{number}", (p.x, p.y, p.z + 0.3), blue)
        label = make_label(scene, f"label_{number}", str(number), (p.x, p.y + 0.9, p.z + 0.6), black)
        dots.append((dot, is_upper))
        labels.append((label, is_upper))
        lines.append(f"{number:>2}  {s['name']:<26} {s['progress'] * 100:>6.2f}%  {'upstairs' if is_upper else 'ground'}")
    (preview_dir / "index.txt").write_text(
        "Numbers on the top views (path order). Progress is the scroll position.\n" + "\n".join(lines) + "\n",
        encoding="utf-8",
    )

    top = new_camera(scene, "preview_top", lens=40, clip=(1.0, 300.0))
    top.location = (-8, 4, 72)  # straight down. About 64 x 48 m visible, the path spans about 40 x 40 m
    top.rotation_euler = (0, 0, 0)
    upstairs = bpy.data.collections.get("blockout_upstairs")

    def show(upper_part, ground_part):
        line_ground.hide_render = not ground_part
        if line_upper:
            line_upper.hide_render = not upper_part
        for obj, is_upper in dots + labels:
            obj.hide_render = not (upper_part if is_upper else ground_part)

    show(True, True)
    render(scene, top, (1600, 1400), preview_dir / "path_top_all.png")
    if upstairs is not None:
        upstairs.hide_render = True
    show(False, True)
    render(scene, top, (1600, 1400), preview_dir / "path_top_ground.png")
    if upstairs is not None:
        upstairs.hide_render = False
    show(True, False)
    render(scene, top, (1600, 1400), preview_dir / "path_top_upstairs.png")
    log(f"wrote 3 top views and index.txt in {preview_dir}")
    log("OK: previews done (the .blend was not saved)")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        fail(f"unexpected error: {error!r}")
