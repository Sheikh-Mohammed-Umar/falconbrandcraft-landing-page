"""FALCON Brandcraft: prepare YOUR falcon model for the website.

Input : scripts/blender/source/peregrine_falcon.blend  (one textured mesh, static pose,
        wings raised, nose tilted up, no rig)
Output: public/models/falcon.glb + src/falcon/clips.json

What it does (all automatic, nothing in the source file is modified):
  1. Bakes the object transforms into the mesh, removes the dangling Armature modifier,
     the camera, lights and turntable Empty.
  2. Levels the body (the source is pitched ~20 degrees nose-up), centres it and scales it
     so the body is 1.25 units long. The falcon faces -Y (glTF: +Z), wings along X.
  3. Converts the material to Principled BSDF (the glTF exporter needs it).
  4. Builds a skeleton (Body, Shoulder_L/R, Wrist_L/R, Tail) and skins the mesh with
     distance-based weights. The source pose (wings raised) is the bind pose.
  5. Bakes ONE timeline with three loops (Flap, Hover, Glide), every frame keyed, last
     frame == first frame, and exports a single GLB (texture as JPEG).

Run from the repo root (Blender 3.6+; written against 4.0):

    blender -b scripts/blender/source/peregrine_falcon.blend \
        --python scripts/blender/prepare_user_falcon.py -- \
        --out public/models/falcon.glb --meta src/falcon/clips.json \
        [--blend scripts/blender/falcon_rigged.blend] [--tex-size 2048] [--jpeg-quality 85]

Tuning lives in the CONSTANTS block: joint positions, skin-weight ranges and the wing
beat of each clip.
"""

import argparse
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--out", default="public/models/falcon.glb")
parser.add_argument("--meta", default="src/falcon/clips.json")
parser.add_argument("--blend", default="")
parser.add_argument("--tex-size", type=int, default=2048)
parser.add_argument("--jpeg-quality", type=int, default=85)
args = parser.parse_args(argv)

# --------------------------------------------------------------------------
# CONSTANTS
# --------------------------------------------------------------------------
FPS = 24
SOURCE_OBJECT = "falcon"
BODY_LENGTH = 1.25  # head tip to tail tip, in output units

# name -> (first frame, frames per loop). Sampled frames are first..first+frames
# inclusive; the closing frame equals the first so each clip loops seamlessly.
CLIPS = {"Flap": (1, 24), "Hover": (31, 42), "Glide": (81, 72)}

# Joint positions for the RIGHT wing (+X) in output units (mirrored for the left wing).
SHOULDER = Vector((0.13, -0.10, 0.12))
WRIST = Vector((0.40, -0.05, 0.65))
TAIL_BASE = Vector((0.0, 0.30, 0.0))

# Skin weights, measured along the shoulder->tip direction (0 = shoulder, 1 = wingtip).
WING_START = (0.03, 0.20)  # body -> wing blend
HAND_START = (0.34, 0.58)  # arm -> hand blend around the wrist
TAIL_START = (0.28, 0.42)  # body -> tail blend along y

# Elevation of the wing in the source pose, degrees above horizontal.
BIND_ELEVATION = 60.0


def smoothstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# --------------------------------------------------------------------------
# 1. Clean the scene and bake transforms
# --------------------------------------------------------------------------
scene = bpy.context.scene
scene.frame_set(1)
scene.render.fps = FPS
src = bpy.data.objects[SOURCE_OBJECT]
mesh = src.data
mesh.transform(src.matrix_world.copy())  # bake parent (turntable Empty at frame 1) + own transform
src.parent = None
src.location = (0, 0, 0)
src.rotation_euler = (0, 0, 0)
src.scale = (1, 1, 1)
for mod in list(src.modifiers):
    src.modifiers.remove(mod)
for obj in list(bpy.data.objects):
    if obj is not src:
        bpy.data.objects.remove(obj)
for action in list(bpy.data.actions):
    bpy.data.actions.remove(action)
src.name = "Falcon_Mesh"
mesh.name = "Falcon_Mesh"

# --------------------------------------------------------------------------
# 2. Level, centre, scale
# --------------------------------------------------------------------------
verts = mesh.vertices


def core_points():
    return [v.co for v in verts if abs(v.co.x) < 0.35]


core = core_points()
head = min(core, key=lambda c: c.y).copy()
tail = max(core, key=lambda c: c.y).copy()
pitch = math.atan2(head.z - tail.z, tail.y - head.y)  # nose-up tilt to remove
mesh.transform(Matrix.Rotation(pitch, 4, "X"))

core = core_points()
head = min(core, key=lambda c: c.y).copy()
tail = max(core, key=lambda c: c.y).copy()
centre = Vector((0.0, (head.y + tail.y) / 2, (head.z + tail.z) / 2))
mesh.transform(Matrix.Translation(-centre))
scale = BODY_LENGTH / (tail.y - head.y)
mesh.transform(Matrix.Scale(scale, 4))
print(f"levelled by {math.degrees(pitch):.1f} deg, scaled x{scale:.4f}")

tip = max((v.co for v in verts if v.co.x > 0.05), key=lambda c: c.x).copy()
SPAN_DIR = (tip - SHOULDER).normalized()
SPAN_LEN = (tip - SHOULDER).length
print("wing tip", tuple(round(c, 3) for c in tip), "span length", round(SPAN_LEN, 3))

# --------------------------------------------------------------------------
# 3. Material: Principled BSDF + texture (JPEG on export)
# --------------------------------------------------------------------------
mat = mesh.materials[0]
mat.name = "falcon_feathers"
nt = mat.node_tree
tex_node = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
out_node = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
for n in [n for n in nt.nodes if n.type == "BSDF_DIFFUSE"]:
    nt.nodes.remove(n)
bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
nt.links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])
bsdf.inputs["Roughness"].default_value = 0.9
bsdf.inputs["Metallic"].default_value = 0.0
for name in ("Specular IOR Level", "Specular"):
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = 0.15
mat.use_backface_culling = False
img = tex_node.image
if img.size[0] > args.tex_size:
    img.scale(args.tex_size, args.tex_size)
img.name = "falcon_texture"

# --------------------------------------------------------------------------
# 4. Skeleton + skin weights
# --------------------------------------------------------------------------
arm_data = bpy.data.armatures.new("FalconRig")
rig = bpy.data.objects.new("FalconRig", arm_data)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones


def mirror(v, sign):
    return Vector((v.x * sign, v.y, v.z))


body = eb.new("Body")
body.head, body.tail = Vector((0, -0.45, 0)), Vector((0, 0.15, 0))
tail_bone = eb.new("Tail")
tail_bone.head, tail_bone.tail = TAIL_BASE, Vector((0, 0.62, 0))
tail_bone.parent = body
for side, sign in (("R", 1), ("L", -1)):
    sh = eb.new(f"Shoulder_{side}")
    sh.head, sh.tail = mirror(SHOULDER, sign), mirror(WRIST, sign)
    sh.parent = body
    wr = eb.new(f"Wrist_{side}")
    wr.head, wr.tail = mirror(WRIST, sign), mirror(tip, sign)
    wr.parent = sh
bpy.ops.object.mode_set(mode="OBJECT")

for name in ["Body", "Tail", "Shoulder_R", "Wrist_R", "Shoulder_L", "Wrist_L"]:
    src.vertex_groups.new(name=name)
groups = src.vertex_groups

for v in verts:
    sign = 1 if v.co.x >= 0 else -1
    local = mirror(v.co, sign)  # work on the right-wing side
    p = (local - SHOULDER).dot(SPAN_DIR) / SPAN_LEN
    wing = smoothstep(WING_START[0], WING_START[1], p)
    hand = wing * smoothstep(HAND_START[0], HAND_START[1], p)
    arm = wing - hand
    tail_w = smoothstep(TAIL_START[0], TAIL_START[1], local.y) * (1.0 - wing)
    body_w = max(0.0, 1.0 - wing - tail_w)
    side = "R" if sign > 0 else "L"
    for name, w in (
        ("Body", body_w),
        ("Tail", tail_w),
        (f"Shoulder_{side}", arm),
        (f"Wrist_{side}", hand),
    ):
        if w > 1e-4:
            groups[name].add([v.index], w, "REPLACE")

src.parent = rig
mod = src.modifiers.new("Armature", "ARMATURE")
mod.object = rig

# --------------------------------------------------------------------------
# 5. Bake the clips
# --------------------------------------------------------------------------
pose = rig.pose
for pb in pose.bones:
    pb.rotation_mode = "QUATERNION"

rest = {b.name: b.matrix_local.copy() for b in arm_data.bones}


def rot_about(pivot, axis, angle):
    return Matrix.Translation(pivot) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(-pivot)


def set_pose(frame, shoulder_down, wrist_down, bob, body_pitch, tail_flex):
    """Angles in radians. shoulder_down/wrist_down: positive lowers the right wing."""
    body_t = Matrix.Translation((0, 0, bob)) @ rot_about(Vector((0, 0, 0)), "X", body_pitch)
    desired = {"Body": body_t @ rest["Body"]}
    desired["Tail"] = body_t @ rot_about(TAIL_BASE, "X", tail_flex) @ rest["Tail"]
    for side, sign in (("R", 1), ("L", -1)):
        s_rot = rot_about(mirror(SHOULDER, sign), "Y", sign * shoulder_down)
        w_rot = rot_about(mirror(WRIST, sign), "Y", sign * wrist_down)
        desired[f"Shoulder_{side}"] = body_t @ s_rot @ rest[f"Shoulder_{side}"]
        desired[f"Wrist_{side}"] = body_t @ s_rot @ w_rot @ rest[f"Wrist_{side}"]

    for name, bone in arm_data.bones.items():
        pb = pose.bones[name]
        if bone.parent is None:
            basis = rest[name].inverted() @ desired[name]
        else:
            pn = bone.parent.name
            basis = (rest[pn].inverted() @ rest[name]).inverted() @ desired[pn].inverted() @ desired[name]
        pb.rotation_quaternion = basis.to_quaternion()
        pb.location = basis.to_translation()
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        pb.keyframe_insert("location", frame=frame)


def bake_clip(start, frames, *, lift, beat, wrist_beat, wrist_lag, wrist_lift, bob, tail_beat):
    """lift/beat: wing elevation (degrees above horizontal) mean and amplitude."""
    for k in range(frames + 1):
        phase = 2 * math.pi * k / frames
        elevation = lift + beat * math.cos(phase)
        wrist_up = wrist_lift + wrist_beat * math.cos(phase - wrist_lag)
        set_pose(
            start + k,
            shoulder_down=math.radians(BIND_ELEVATION - elevation),
            wrist_down=-math.radians(wrist_up),
            bob=-bob * math.cos(phase),
            body_pitch=math.radians(2.0) * math.cos(phase - 0.5) * (bob / 0.04),
            tail_flex=math.radians(tail_beat) * math.cos(phase - 0.9),
        )


s, n = CLIPS["Flap"]
bake_clip(s, n, lift=10, beat=44, wrist_beat=26, wrist_lag=0.95, wrist_lift=-4, bob=0.045, tail_beat=7)
s, n = CLIPS["Hover"]
bake_clip(s, n, lift=16, beat=30, wrist_beat=18, wrist_lag=0.9, wrist_lift=-2, bob=0.03, tail_beat=9)
s, n = CLIPS["Glide"]
bake_clip(s, n, lift=14, beat=3.5, wrist_beat=3, wrist_lag=1.1, wrist_lift=-1, bob=0.008, tail_beat=3)

scene.frame_start = 1
scene.frame_end = max(a + b for a, b in CLIPS.values())
action = rig.animation_data.action
action.name = "FalconTimeline"
for fc in action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"
scene.frame_set(1)

# --------------------------------------------------------------------------
# 6. Export
# --------------------------------------------------------------------------
for obj in bpy.data.objects:
    if obj.type == "MESH":
        for v in obj.data.vertices:
            if max(abs(c) for c in v.co) > 5.0:
                raise RuntimeError(f"vertex out of range: {tuple(v.co)}")

for path in (args.out, args.meta, args.blend):
    if path:
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)

bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
src.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(
    filepath=args.out,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=False,
    export_image_format="JPEG",
    export_jpeg_quality=args.jpeg_quality,
    export_cameras=False,
    export_lights=False,
    export_animations=True,
    export_nla_strips=False,
    export_skins=True,
    export_extras=False,
)

with open(args.meta, "w", encoding="utf-8") as fh:
    json.dump(
        {"fps": FPS, "clips": {k: {"start": a, "frames": b} for k, (a, b) in CLIPS.items()}},
        fh,
        indent=2,
    )
    fh.write("\n")

if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.blend))

print("FALCON_EXPORT_OK", args.out)
