"""FALCON Brandcraft: build, animate and export the 3D peregrine falcon.

Everything is generated from code so the model is reproducible and easy to tweak.

Run from the repo root (Blender 3.6+; written against 4.0):

    blender -b --python scripts/blender/build_placeholder_falcon.py -- \
        --out scripts/blender/placeholder/falcon-placeholder.glb \
        --meta src/falcon/clips.json \
        --blend scripts/blender/placeholder/falcon-placeholder.blend

Conventions
- Blender: Z up, the falcon faces -Y (Blender's own "front"). Wings run along +/-X.
- glTF export maps that to Y up, falcon facing +Z, wings along +/-X.
- ONE baked timeline holds every clip back to back. Three.js slices it with
  AnimationUtils.subclip (see src/falcon/clips.json). Each clip is keyed on every
  frame and its last frame equals its first, so it loops seamlessly.
- Node names are plain ASCII with underscores (Three.js sanitises other characters).
"""

import argparse
import json
import math
import sys

import bmesh
import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--out", default="scripts/blender/placeholder/falcon-placeholder.glb")
parser.add_argument("--meta", default="src/falcon/clips.json")
parser.add_argument("--blend", default="")
args = parser.parse_args(argv)

FPS = 24

# name -> (first frame, number of frames in one loop). Sampled frames are
# first .. first + frames (inclusive) and the closing frame equals the first.
CLIPS = {
    "Flap": (1, 24),  # 1.0 s, full-power wing beat (dive, travel)
    "Hover": (31, 42),  # 1.75 s, slower and shallower (kiting on the spot)
    "Glide": (81, 72),  # 3.0 s, wings held wide with a gentle ripple
}

# --------------------------------------------------------------------------
# Palette: natural peregrine colours, matched to the brand photo.
# --------------------------------------------------------------------------
COLORS = {
    "falcon_slate": "#2c3844",  # back, wing and tail tops
    "falcon_hood": "#14171a",  # hood and cheek stripe
    "falcon_cream": "#d9bd9f",  # chest, belly, throat
    "falcon_under": "#a99d92",  # underside of wings and tail
    "falcon_yellow": "#efb82a",  # cere, eye ring, feet
    "falcon_beak": "#6f777d",  # beak
    "falcon_black": "#0b0c0d",  # eyes, talons
}


def hex_to_linear(value):
    value = value.lstrip("#")
    rgb = [int(value[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (*lin, 1.0)


def make_material(name, hex_value, roughness=0.78):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_to_linear(hex_value)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    mat.diffuse_color = hex_to_linear(hex_value)
    return mat


# --------------------------------------------------------------------------
# Scene setup
# --------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
MATS = {name: make_material(name, hex_value) for name, hex_value in COLORS.items()}


def link(obj, parent=None, loc=(0, 0, 0)):
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent is not None:
        obj.parent = parent
    return obj


def empty(name, parent=None, loc=(0, 0, 0)):
    return link(bpy.data.objects.new(name, None), parent, loc)


def mesh_object(name, bm, material_names, parent=None, loc=(0, 0, 0), smooth=False):
    """Turn a bmesh into an object. Faces use material_index into material_names."""
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for mat_name in material_names:
        mesh.materials.append(MATS[mat_name])
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    mesh.update()
    return link(bpy.data.objects.new(name, mesh), parent, loc)


# --------------------------------------------------------------------------
# Body (lofted ellipses), head, beak, eyes, feet
# --------------------------------------------------------------------------
def build_body():
    # (y, half-width, half-height, centre z); head end is -Y.
    rings = [
        (-0.40, 0.09, 0.09, 0.05),
        (-0.30, 0.15, 0.15, 0.04),
        (-0.14, 0.20, 0.19, 0.00),
        (0.06, 0.19, 0.17, -0.01),
        (0.26, 0.14, 0.12, -0.01),
        (0.44, 0.09, 0.075, 0.00),
        (0.60, 0.05, 0.04, 0.00),
    ]
    segments = 12
    bm = bmesh.new()
    grid = []
    for y, rx, rz, zc in rings:
        ring = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ring.append(bm.verts.new((rx * math.cos(a), y, zc + rz * math.sin(a))))
        grid.append(ring)
    for r in range(len(grid) - 1):
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((grid[r][i], grid[r][j], grid[r + 1][j], grid[r + 1][i]))
    bm.faces.new(grid[0][::-1])
    bm.faces.new(grid[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    for face in bm.faces:
        # Dark slate on top, buff chest and belly below.
        face.material_index = 0 if face.calc_center_median().z > 0.02 else 1
    return mesh_object("Body", bm, ["falcon_slate", "falcon_cream"], smooth=True)


def build_head(parent):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=1.0)
    for v in bm.verts:
        v.co.x *= 0.098
        v.co.y *= 0.13
        v.co.z *= 0.108
        v.co.y += -0.51
        v.co.z += 0.085
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for face in bm.faces:
        n = face.normal
        # Cream throat and cheek below a dark hood, with black side stripes.
        cream = n.z < -0.25 and abs(n.x) < 0.55
        face.material_index = 1 if cream else 0
    return mesh_object("Head", bm, ["falcon_hood", "falcon_cream"], parent, smooth=True)


def build_beak(parent):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=8, radius1=0.036, radius2=0.011, depth=0.105
    )
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, "X"))
    ymin = min(v.co.y for v in bm.verts)
    for v in bm.verts:
        v.co.y += -0.615
        v.co.z += 0.068
        if v.co.y < ymin - 0.615 + 0.012:  # tip: hook it downward
            v.co.z -= 0.032
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return mesh_object("Beak", bm, ["falcon_beak"], parent, smooth=True)


def build_cere(parent):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=8, radius1=0.043, radius2=0.038, depth=0.036
    )
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, "X"))
    for v in bm.verts:
        v.co.y += -0.585
        v.co.z += 0.074
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return mesh_object("Cere", bm, ["falcon_yellow"], parent, smooth=True)


def build_eyes(parent):
    for side, sign in (("L", -1), ("R", 1)):
        for part, radius, x, mat in (
            ("Ring", 0.03, 0.074, "falcon_yellow"),
            ("Eye", 0.022, 0.083, "falcon_black"),
        ):
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=radius)
            for v in bm.verts:
                v.co.x += sign * x
                v.co.y += -0.565
                v.co.z += 0.112
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            mesh_object(f"{part}_{side}", bm, [mat], parent, smooth=True)


def build_feet(parent):
    for side, sign in (("L", -1), ("R", 1)):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=1.0)
        for v in bm.verts:
            v.co.x = v.co.x * 0.032 + sign * 0.075
            v.co.y = v.co.y * 0.10 + 0.17
            v.co.z = v.co.z * 0.03 - 0.19
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        mesh_object(f"Foot_{side}", bm, ["falcon_yellow"], parent, smooth=True)

        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.016, radius2=0.002, depth=0.06)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, "X"))
        for v in bm.verts:
            v.co.x += sign * 0.075
            v.co.y += 0.085
            v.co.z += -0.2
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        mesh_object(f"Talon_{side}", bm, ["falcon_black"], parent, smooth=True)


# --------------------------------------------------------------------------
# Flat feathered plates (wings, tail): polygon -> triangulate -> subdivide ->
# bend -> solidify. Top faces slate, bottom faces pale.
# --------------------------------------------------------------------------
def thicken(bm, thickness):
    """Close an open, nearly flat sheet into a thin solid (constant offset, robust on concave shapes)."""
    top_verts = list(bm.verts)
    top_faces = list(bm.faces)
    boundary = [e for e in bm.edges if e.is_boundary]
    # Remember each boundary edge's direction from its top face before adding anything.
    walls = []
    for e in boundary:
        loop = e.link_loops[0]
        walls.append((loop.vert, loop.link_loop_next.vert))
    bottom = {v: bm.verts.new((v.co.x, v.co.y, v.co.z - thickness)) for v in top_verts}
    for f in top_faces:
        bm.faces.new([bottom[v] for v in reversed(f.verts)])
    for v1, v2 in walls:
        bm.faces.new((v2, v1, bottom[v1], bottom[v2]))


def plate(name, outline, parent, loc, mirror, camber, droop, droop_len, edge_y, thickness=0.02):
    """outline: [(x, y)] in segment space, x outward for mirror=+1. edge_y(x) -> (leading, trailing)."""
    bm = bmesh.new()
    verts = [bm.verts.new((mirror * x, y, 0.0)) for x, y in outline]
    face = bm.faces.new(verts)
    if face.normal.z < 0:
        face.normal_flip()
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="EAR_CLIP")
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        x = abs(v.co.x)
        le, te = edge_y(x)
        t = 0.0 if te - le < 1e-4 else min(max((v.co.y - le) / (te - le), 0.0), 1.0)
        v.co.z = camber * math.sin(math.pi * t) - droop * (x / droop_len) ** 2
    thicken(bm, thickness)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.material_index = 0 if f.normal.z >= 0 else 1
    return mesh_object(name, bm, ["falcon_slate", "falcon_under"], parent, loc, smooth=False)


def scalloped(points, depth=0.04, width=0.05):
    """points: [(x, y)] feather tips from the tip end inward. Adds a notch behind each tip."""
    out = []
    for x, y in points:
        out.append((x + width * 0.5, y - depth))
        out.append((x, y))
    return out


# Segment geometry (x outward from the joint, y toward the tail)
ARM_LEN = 0.62
HAND_LEN = 0.95
HAND_SX = HAND_LEN / 0.80  # stretch factor for the hand outline
HAND_SY = 0.92


def arm_edges(x):
    return 0.14 * x / ARM_LEN, 0.50 - 0.06 * x / ARM_LEN


def hand_edges(x):
    return HAND_SY * 0.30 * (x / HAND_LEN) ** 1.6, HAND_SY * (0.44 - 0.10 * x / HAND_LEN)


def build_wing(side, sign, parent):
    shoulder = empty(f"Shoulder_{side}", parent, (sign * 0.15, -0.2, 0.10))

    # Arm: leading edge out to the wrist, scalloped trailing edge (secondaries).
    tips = [(0.54, 0.46), (0.43, 0.49), (0.32, 0.52), (0.21, 0.54), (0.10, 0.54)]
    arm_outline = [(0.0, 0.0), (0.30, 0.07), (ARM_LEN, 0.14), (ARM_LEN, 0.44)]
    arm_outline += scalloped(tips) + [(0.0, 0.50)]
    plate(f"Arm_{side}", arm_outline, shoulder, (0, 0, 0), sign, camber=0.035, droop=0.0, droop_len=1.0, edge_y=arm_edges)

    wrist = empty(f"Wrist_{side}", shoulder, (sign * ARM_LEN, 0.14, 0.0))

    # Hand: long, pointed, swept back, with seven primaries on the trailing edge.
    hand_tips = [
        (0.74, 0.34),
        (0.64, 0.37),
        (0.54, 0.40),
        (0.45, 0.43),
        (0.36, 0.45),
        (0.27, 0.46),
        (0.18, 0.46),
    ]
    hand_outline = [(0.0, 0.0), (0.35, 0.06), (0.62, 0.16), (HAND_LEN, 0.30)]
    hand_outline += scalloped(hand_tips, depth=0.04, width=0.045) + [(0.0, 0.44)]
    hand_outline = [(x * HAND_SX, y * HAND_SY) for x, y in hand_outline]
    plate(f"Hand_{side}", hand_outline, wrist, (0, 0, 0), sign, camber=0.03, droop=0.06, droop_len=HAND_LEN, edge_y=hand_edges)
    return shoulder, wrist


def build_tail(parent):
    pivot = empty("Tail_Pivot", parent, (0.0, 0.58, 0.0))
    tips = [(0.14, 0.42), (0.07, 0.45), (0.0, 0.47), (-0.07, 0.45), (-0.14, 0.42)]
    outline = [(-0.07, 0.0), (-0.17, 0.36)]
    outline += scalloped(tips[::-1], depth=0.035, width=0.04)
    outline += [(0.17, 0.36), (0.07, 0.0)]
    outline = [(x * 1.25, y * 1.3) for x, y in outline]

    def tail_edges(_x):
        return 0.0, 0.46 * 1.3

    plate("Tail", outline, pivot, (0, 0, 0), 1, camber=0.012, droop=0.0, droop_len=1.0, edge_y=tail_edges, thickness=0.016)
    return pivot


# --------------------------------------------------------------------------
# Assemble
# --------------------------------------------------------------------------
root = empty("Falcon")
body = build_body()
body.parent = root
build_head(body)
build_beak(body)
build_cere(body)
build_eyes(body)
build_feet(body)
shoulders, wrists = {}, {}
for side, sign in (("L", -1), ("R", 1)):
    shoulders[side], wrists[side] = build_wing(side, sign, body)
tail = build_tail(body)


# --------------------------------------------------------------------------
# Animation: one baked timeline, every frame keyed, loops close exactly.
# --------------------------------------------------------------------------
def key(obj, prop, frame):
    obj.keyframe_insert(prop, frame=frame)


def bake_clip(start, frames, *, lift, beat, wrist_beat, wrist_lag, wrist_lift, sweep, bob, tail_beat):
    """Angles in degrees. 'lift' is the mean wing elevation, 'beat' the wing-beat amplitude."""
    for k in range(frames + 1):
        frame = start + k
        phase = 2 * math.pi * k / frames
        up = lift + beat * math.cos(phase)
        wrist_up = wrist_lift + wrist_beat * math.cos(phase - wrist_lag)
        for side, sign in (("L", -1), ("R", 1)):
            sh = shoulders[side]
            sh.rotation_euler = (0.0, -sign * math.radians(up), sign * math.radians(sweep * math.sin(phase)))
            key(sh, "rotation_euler", frame)
            wr = wrists[side]
            wr.rotation_euler = (0.0, -sign * math.radians(wrist_up), sign * math.radians(sweep * 1.6 * math.sin(phase - wrist_lag)))
            key(wr, "rotation_euler", frame)
        body.location.z = -bob * math.cos(phase)
        key(body, "location", frame)
        body.rotation_euler = (math.radians(2.5 * bob / 0.04) * math.cos(phase - 0.5) * 0.4, 0.0, 0.0)
        key(body, "rotation_euler", frame)
        tail.rotation_euler = (math.radians(tail_beat) * math.cos(phase - 0.9), 0.0, 0.0)
        key(tail, "rotation_euler", frame)


start, frames = CLIPS["Flap"]
bake_clip(start, frames, lift=10, beat=44, wrist_beat=26, wrist_lag=0.95, wrist_lift=-4, sweep=5, bob=0.045, tail_beat=7)
start, frames = CLIPS["Hover"]
bake_clip(start, frames, lift=16, beat=30, wrist_beat=18, wrist_lag=0.9, wrist_lift=-2, sweep=4, bob=0.03, tail_beat=9)
start, frames = CLIPS["Glide"]
bake_clip(start, frames, lift=14, beat=3.5, wrist_beat=3, wrist_lag=1.1, wrist_lift=-1, sweep=1, bob=0.008, tail_beat=3)

scene.frame_start = 1
last = max(s + n for s, n in CLIPS.values())
scene.frame_end = last
scene.frame_set(1)

# Rest pose for the exported node transforms is the first frame of the timeline.
for obj in bpy.data.objects:
    if obj.animation_data and obj.animation_data.action:
        for fc in obj.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"

# --------------------------------------------------------------------------
# Export
# --------------------------------------------------------------------------
import os  # noqa: E402

for path in (args.out, args.meta, args.blend):
    if path:
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)

# Guard against numerical blow-ups: every mesh must stay within a sane box.
for obj in bpy.data.objects:
    if obj.type == "MESH":
        for v in obj.data.vertices:
            if max(abs(c) for c in v.co) > 2.0:
                raise RuntimeError(f"{obj.name}: vertex out of range {tuple(v.co)}")

bpy.ops.export_scene.gltf(
    filepath=args.out,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_cameras=False,
    export_lights=False,
    export_animations=True,
    export_nla_strips=False,
    export_extras=False,
)

with open(args.meta, "w", encoding="utf-8") as fh:
    json.dump(
        {
            "fps": FPS,
            "clips": {name: {"start": s, "frames": n} for name, (s, n) in CLIPS.items()},
        },
        fh,
        indent=2,
    )
    fh.write("\n")

if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.blend))

print("FALCON_EXPORT_OK", args.out)
