# Mochi the capybara: one smooth, seamless body built from blended shapes, painted with vertex colours,
# skinned to a small skeleton whose bones match the game's rig (body, head, four legs), with the eyes,
# mouth, nose and clementine hat attached to the head bone. Output: assets/models/mochi.glb
# Run: python tools/models/build_mochi.py [--preview out.png]   (needs `pip install bpy scikit-image`)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
LEGS = [(0.2, 0.27), (-0.2, 0.27), (0.2, -0.27), (-0.2, -0.27)]   # (x, z) in the game rig's leg order
HIP_Y = 0.3

def body_sdf(P):
    d = sd_ellipsoid(P, (0, 0.44, -0.04), (0.36, 0.31, 0.5))                      # barrel torso
    d = smin(d, sd_ellipsoid(P, (0, 0.47, -0.3), (0.34, 0.3, 0.28)), 0.12)        # round rump
    d = smin(d, sd_ellipsoid(P, (0, 0.43, 0.22), (0.3, 0.27, 0.28)), 0.12)        # chest
    head = sd_ellipsoid(P, (0, 0.6, 0.46), (0.21, 0.2, 0.25))                      # big blocky head
    head = smin(head, sd_ellipsoid(P, (0, 0.54, 0.68), (0.17, 0.15, 0.17)), 0.08)  # blunt muzzle
    head = smin(head, sd_ellipsoid(P, (0, 0.5, 0.6), (0.16, 0.1, 0.16)), 0.06)     # jowls
    d = smin(d, head, 0.1)
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.14, 0.79, 0.38), (0.065, 0.06, 0.045)), 0.035)   # little ears
    for x, z in LEGS:
        leg = sd_capsule(P, (x, 0.36, z), (x, 0.08, z + 0.02), 0.085)
        leg = smin(leg, sd_ellipsoid(P, (x, 0.045, z + 0.04), (0.09, 0.05, 0.115)), 0.04)   # paws
        d = smin(d, leg, 0.07)
    return d

verts, faces = sdf_mesh(body_sdf, (-0.5, -0.05, -0.75), (0.5, 0.95, 0.95), 0.011)
fur = material('fur', (0.66, 0.46, 0.3), vcol=True)
body = mesh_from('mochi_body', verts, faces, fur)
relax(body, 6, 0.5)
decimate(body, 0.28)
relax(body, 3, 0.4)
smooth(body)

# ---------- hand-painted vertex colours ----------
FUR, BELLY, DARK, MUZZLE = Vector((0.7, 0.47, 0.3)), Vector((0.83, 0.62, 0.43)), Vector((0.5, 0.33, 0.22)), Vector((0.4, 0.26, 0.18))
def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def paint(p, n):
    c = FUR.copy()
    c = c.lerp(BELLY, smoothstep(0.1, -0.7, n.y) * 0.85)                       # pale underside
    c = c.lerp(BELLY, smoothstep(0.1, 0.45, p.z) * smoothstep(0.55, 0.3, p.y) * 0.5)   # pale chest
    c = c.lerp(DARK, smoothstep(0.62, 0.8, p.y) * smoothstep(0.2, -0.2, p.z) * 0.45)    # darker back
    c = c.lerp(DARK, smoothstep(0.3, 0.1, p.y) * 0.6)                           # darker legs and paws
    c = c.lerp(MUZZLE, smoothstep(0.7, 0.82, p.z) * 0.8)                         # dark muzzle tip
    c = c.lerp(DARK, smoothstep(0.76, 0.84, p.y) * 0.5)                          # ear tips
    top = smoothstep(-0.1, 0.9, n.y); c = c * (0.9 + 0.18 * top)                 # painted top light
    wob = 1 + 0.05 * math.sin(p.x * 23 + p.z * 17) * math.sin(p.y * 29 - p.z * 11)   # soft brushy mottling
    return tuple(max(0.0, min(1.0, v * wob)) for v in c)
vertex_colors(body, paint)

# ---------- skeleton: every bone points straight up so its rest rotation is identity in the game ----------
arm_data = bpy.data.armatures.new('mochi_rig'); arm = bpy.data.objects.new('mochi_rig', arm_data)
bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
def bone(name, head, parent=None, length=0.15):
    b = arm_data.edit_bones.new(name); b.head = g2b(head); b.tail = g2b((head[0], head[1] + length, head[2])); b.roll = 0
    if parent: b.parent = arm_data.edit_bones[parent]
    return b
bone('body', (0, 0, 0), length=0.3)
bone('head', (0, 0.54, 0.3), 'body')
for i, (x, z) in enumerate(LEGS): bone(f'leg_{i}', (x, HIP_Y, z), 'body')
bpy.ops.object.mode_set(mode='OBJECT')

# skin weights by region, blended smoothly across the neck and hips
groups = {n: body.vertex_groups.new(name=n) for n in ['body', 'head'] + [f'leg_{i}' for i in range(4)]}
for v in body.data.vertices:
    p = Vector((v.co.x, v.co.z, -v.co.y))
    w = {'head': smoothstep(0.2, 0.36, p.z) * smoothstep(0.28, 0.42, p.y)}
    for i, (x, z) in enumerate(LEGS):
        near = smoothstep(0.2, 0.12, math.hypot(p.x - x, p.z - z - 0.02))
        w[f'leg_{i}'] = near * smoothstep(HIP_Y + 0.02, HIP_Y - 0.12, p.y)
    rest = max(0.0, 1.0 - sum(w.values())); w['body'] = rest
    tot = sum(w.values())
    for k, val in w.items():
        if val > 0.001: groups[k].add([v.index], val / tot, 'REPLACE')
mod = body.modifiers.new('rig', 'ARMATURE'); mod.object = arm
body.parent = arm

# ---------- parts riding on the head bone (the game squashes eyes to blink and the mouth to talk) ----------
def keep_parent(child, parent, bone_name=None):
    # Blender only knows world positions after an update, so refresh before and after re-parenting
    bpy.context.view_layer.update(); mw = child.matrix_world.copy()
    child.parent = parent
    if bone_name: child.parent_type = 'BONE'; child.parent_bone = bone_name
    bpy.context.view_layer.update(); child.matrix_world = mw
def attach(ob, bone_name): keep_parent(ob, arm, bone_name)
def ellipsoid(name, center, radii, mat, segs=20):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2 + 2, radius=1.0)
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat); ob.scale = (radii[0], radii[2], radii[1]); ob.location = g2b(center); smooth(ob)
    return ob
def pivot(name, center):   # an empty-like node (tiny mesh) so the game has a transform to animate
    ob = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(ob); ob.location = g2b(center); return ob

eye_black, eye_white, nose_m = material('eye', (0.06, 0.04, 0.035)), material('eye_shine', (1, 1, 1)), material('nose', (0.2, 0.12, 0.09))
for side, sx in (('l', 1), ('r', -1)):
    e = pivot(f'eye_{side}', (sx * 0.17, 0.675, 0.585)); e.rotation_euler = (0, 0, 0)
    ball = ellipsoid(f'eyeball_{side}', (sx * 0.17, 0.675, 0.585), (0.034, 0.04, 0.026), eye_black)
    shine = ellipsoid(f'eyeshine_{side}', (sx * 0.172 - sx * 0.008, 0.69, 0.607), (0.011, 0.011, 0.006), eye_white, 10)
    lid = ellipsoid(f'eyelid_{side}', (sx * 0.17, 0.698, 0.583), (0.04, 0.022, 0.03), fur)
    lid.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for a in lid.data.color_attributes[0].data: a.color_srgb = (0.62, 0.42, 0.27, 1)
    for part in (ball, shine, lid): keep_parent(part, e)
    attach(e, 'head')
for sx in (-1, 1): attach(ellipsoid(f'nostril_{sx}', (sx * 0.055, 0.575, 0.835), (0.02, 0.028, 0.012), nose_m, 10), 'head')
mouth = pivot('mouth', (0, 0.465, 0.79))
smile = ellipsoid('mouth_smile', (0, 0.465, 0.79), (0.04, 0.012, 0.012), nose_m, 12); keep_parent(smile, mouth)
attach(mouth, 'head')

# ---------- the clementine hat ----------
orange, leaf_m, stem_m = material('hat_orange', (1.0, 0.5, 0.08)), material('leaf', (0.28, 0.65, 0.28)), material('stem', (0.33, 0.45, 0.16))
hat = pivot('hat', (0, 0.86, 0.43))
peel = ellipsoid('hat_peel', (0, 0.86, 0.43), (0.11, 0.092, 0.11), orange, 24)
bm = bmesh.new(); bm.from_mesh(peel.data)
for v in bm.verts:   # gentle segment ridges and a dimpled peel
    a = math.atan2(v.co.x, v.co.y); v.co *= 1 + 0.025 * math.cos(a * 10) + 0.012 * math.sin(v.co.x * 40) * math.sin(v.co.y * 40)
bm.to_mesh(peel.data); bm.free()
stem = ellipsoid('hat_stem', (0, 0.955, 0.43), (0.014, 0.03, 0.014), stem_m, 8)
leaf = ellipsoid('hat_leaf', (0.05, 0.955, 0.43), (0.065, 0.012, 0.032), leaf_m, 12); leaf.rotation_euler = (0, 0, math.radians(20))
for part in (peel, stem, leaf): keep_parent(part, hat)
attach(hat, 'head')

os.makedirs(OUT, exist_ok=True)
export(os.path.join(OUT, 'mochi.glb'))
print('exported', os.path.join(OUT, 'mochi.glb'), 'body tris:', len(body.data.polygons))
if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    preview(out, target=(0, 0.45, 0.1), dist=2.6, yaw=40, pitch=22)
    preview(out.replace('.png', '-front.png'), target=(0, 0.5, 0.2), dist=2.2, yaw=-10, pitch=12)
