"""Ticket 13: pipeline smoke test (Blender to glb in one go).

Run headless, from the repo root:
    D:\\Blender3D\\blender.exe -b -P tools\\blender\\smoke_test.py

What it does: builds a cube on a plane with one sun light and one material,
UV unwraps, bakes the light with Cycles into one 1024 px image, times the bake,
saves a numbered .blend copy, exports house-smoke.glb, and checks the result.
Everything is written outside the repo (ASSETS_ROOT). Exit code 1 if a check fails.
Only Blender's built-in Python is used.
"""

import json
import math
import struct
import sys
import time
from pathlib import Path

import bpy
import numpy  # ships inside Blender, no pip needed

ASSETS_ROOT = Path(r"D:\Projects\portfolio-assets\v3")
BLEND_DIR = ASSETS_ROOT / "blend"
SMOKE_DIR = ASSETS_ROOT / "exports" / "smoke"

IMAGE_SIZE = 1024
SAMPLES = 64
MIN_BRIGHTNESS = 0.02  # average of R, G, B in 0..1; below this the bake counts as black

# glTF export options we set on purpose. Everything else stays at Blender's default.
GLTF_OPTIONS = {
    "export_format": "GLB",
    "export_image_format": "AUTO",
    "export_yup": True,
}


def log(message):
    print(f"[smoke] {message}", flush=True)


def fail(message):
    log(f"FAIL: {message}")
    sys.exit(1)


# ---------------------------------------------------------------- scene


def build_scene():
    """Empty file, then one cube on one plane (joined), one sun, one material."""
    bpy.ops.wm.read_factory_settings(use_empty=True)

    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
    plane = bpy.context.active_object
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 1))
    cube = bpy.context.active_object

    # Join into one mesh, like "one merged mesh per room" in the plan (TECH-PLAN 2.4).
    bpy.ops.object.select_all(action="DESELECT")
    plane.select_set(True)
    cube.select_set(True)
    bpy.context.view_layer.objects.active = plane
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = "smoke_room"

    material = bpy.data.materials.new("smoke_mat")
    material.use_nodes = True
    principled = material.node_tree.nodes["Principled BSDF"]
    principled.inputs["Base Color"].default_value = (0.8, 0.45, 0.25, 1.0)
    obj.data.materials.append(material)

    bpy.ops.object.light_add(type="SUN", location=(4, -4, 8))
    sun = bpy.context.active_object
    sun.name = "smoke_sun"
    sun.rotation_euler = (math.radians(50), 0, math.radians(35))
    sun.data.energy = 4.0

    # A dim grey sky so the shadow side is not pure black.
    world = bpy.data.worlds.new("smoke_world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.5, 0.5, 0.5, 1.0)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.3
    bpy.context.scene.world = world

    return obj, material


def unwrap(obj):
    """Smart UV project packs all islands of both shapes into the 0..1 square."""
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")


# ---------------------------------------------------------------- bake


def pick_device(scene):
    """Use a GPU if Cycles finds one, otherwise CPU. Returns a short description."""
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for device_type in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            prefs.compute_device_type = device_type
            prefs.refresh_devices()
        except Exception:
            continue
        gpus = [d for d in prefs.devices if d.type == device_type]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == device_type
            scene.cycles.device = "GPU"
            return f"GPU {device_type}: " + ", ".join(d.name for d in gpus)
    prefs.compute_device_type = "NONE"
    scene.cycles.device = "CPU"
    return "CPU"


def bake_light(obj, material):
    """Bake into one image. Returns (image, seconds, device description)."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = SAMPLES
    device = pick_device(scene)
    log(f"bake device: {device}")

    image = bpy.data.images.new("smoke_bake", IMAGE_SIZE, IMAGE_SIZE, alpha=False)

    # The bake writes into the ACTIVE Image Texture node of the material.
    nodes = material.node_tree.nodes
    tex_node = nodes.new("ShaderNodeTexImage")
    tex_node.image = image
    for n in nodes:
        n.select = False
    tex_node.select = True
    nodes.active = tex_node
    log(f"active node: {nodes.active.name}, selected: {tex_node.select}")

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    start = time.perf_counter()
    bpy.ops.object.bake(type="COMBINED", margin=16)
    seconds = time.perf_counter() - start
    log(f"bake took {seconds:.2f} s ({SAMPLES} samples, {IMAGE_SIZE} px, {device})")

    # Use the baked image as the colour of the material, so the exporter picks it up.
    principled = nodes["Principled BSDF"]
    material.node_tree.links.new(tex_node.outputs["Color"], principled.inputs["Base Color"])
    return image, seconds, device


# ---------------------------------------------------------------- files


def next_blend_path():
    """smoke_001.blend, smoke_002.blend ... never overwrite an existing number."""
    n = 1
    while (BLEND_DIR / f"smoke_{n:03d}.blend").exists():
        n += 1
    return BLEND_DIR / f"smoke_{n:03d}.blend"


def image_brightness(image):
    pixels = numpy.empty(len(image.pixels), dtype=numpy.float32)
    image.pixels.foreach_get(pixels)
    rgba = pixels.reshape(-1, 4)
    return float(rgba[:, :3].mean())


def glb_uses_texture(glb_path):
    """Read the glb JSON chunk: true if a material has a baseColorTexture and an image."""
    with open(glb_path, "rb") as f:
        header = f.read(12)
        if header[:4] != b"glTF":
            return False
        chunk_length, chunk_type = struct.unpack("<II", f.read(8))
        document = json.loads(f.read(chunk_length))
    has_image = len(document.get("images", [])) > 0
    has_texture_on_material = any(
        "baseColorTexture" in m.get("pbrMetallicRoughness", {})
        for m in document.get("materials", [])
    )
    return has_image and has_texture_on_material


def main():
    log(f"Blender {bpy.app.version_string}")
    BLEND_DIR.mkdir(parents=True, exist_ok=True)
    SMOKE_DIR.mkdir(parents=True, exist_ok=True)

    obj, material = build_scene()
    unwrap(obj)
    image, seconds, device = bake_light(obj, material)

    # Check the image in memory BEFORE writing anything, so a failed run
    # never overwrites the files of the last good run.
    brightness = image_brightness(image)
    log(f"baked image average brightness: {brightness:.4f}")
    if brightness < MIN_BRIGHTNESS:
        fail(f"baked image looks black (average {brightness:.4f} < {MIN_BRIGHTNESS})")

    # Remove the old glb so a stale file can never pass the checks below.
    glb_path = SMOKE_DIR / "house-smoke.glb"
    glb_path.unlink(missing_ok=True)

    # Save the texture first so the .blend and the glb point at a real file.
    texture_path = SMOKE_DIR / "smoke_bake.png"
    image.filepath_raw = str(texture_path)
    image.file_format = "PNG"
    image.save()

    timing_path = SMOKE_DIR / "bake_time.json"
    timing_path.write_text(
        json.dumps(
            {
                "seconds": round(seconds, 2),
                "device": device,
                "samples": SAMPLES,
                "image_px": IMAGE_SIZE,
                "blender": bpy.app.version_string,
                "average_brightness": round(brightness, 4),
            },
            indent=2,
        )
    )

    blend_path = next_blend_path()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), copy=True)
    log(f"saved {blend_path}")

    options = dict(GLTF_OPTIONS, filepath=str(glb_path))
    log(f"glTF export options set by the script: {GLTF_OPTIONS} (all others are Blender defaults)")
    result = bpy.ops.export_scene.gltf(**options)
    if result != {"FINISHED"}:
        fail(f"glTF export returned {result}")

    # Checks
    if not glb_path.exists() or glb_path.stat().st_size == 0:
        fail(f"{glb_path} was not created")
    log(f"glb size: {glb_path.stat().st_size} bytes")
    if not glb_uses_texture(glb_path):
        fail("glb has no baseColorTexture on a material")
    log("OK: all checks passed")


if __name__ == "__main__":
    # Blender exits 0 after an uncaught Python error, so turn any error into exit code 1.
    try:
        main()
    except Exception as error:
        fail(f"unexpected error: {error!r}")
