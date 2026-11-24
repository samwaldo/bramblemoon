# Puts the game's four-legged skeleton on a Meshy model of an animal (version 44: Stardust; Meshy only rigs people).
# The game's animation code for four-legged friends (animQuad in src/main.js) turns bones named body, head, leg_0 to
# leg_3 (front right, front left, back right, back left) and tail, each pointing straight up so its resting turn is
# nothing: this builds exactly those bones at the right places on the model and weights the mesh to them.
# How the weights are chosen, since a Meshy animal is one mesh with its mane hanging over its legs:
#   - the mane and tail are told apart from the coat by their colour in the texture (saturated: --hair-sat);
#   - legs are the coat below the belly, by quarter (left or right, front or back), blending into the body at the top;
#   - the head is everything in front of and above the neck, the mane included, blending into the body down the neck;
#   - the tail is the hair behind the rump; everything else is the body.
# Also adds empty nodes the game looks for: horn_tip (the highest point), eye_l, eye_r and mane (on the head).
# Run with Blender's Python (see CLAUDE.md, "To rebuild models"):
#   <venv>/bin/python tools/models/rig_quad_meshy.py in.glb out.glb [--height 1.75] [--hair-sat 0.28] [--sheet check.png]
# Check the result with tools/shoot_glb.mjs (and in the game, tools/shoot_friends.mjs ONLY=stardust).
import sys
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
opt = lambda k, d: type(d)(argv[argv.index(k) + 1]) if k in argv else d
src, dst = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or not argv[i - 1].startswith('--'))][:2]
HEIGHT, HAIR_SAT = opt('--height', 1.75), opt('--hair-sat', 0.28)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh_obj = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
# bake every transform into the mesh, so its vertices are in world space (Blender: z up, the front is -y)
for o in bpy.context.scene.objects: o.select_set(o == mesh_obj)
bpy.context.view_layer.objects.active = mesh_obj
mesh_obj.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = mesh_obj.data
P = np.array([v.co[:] for v in me.vertices])
# stand it on the ground, centred, at the wanted height
lo, hi = P.min(0), P.max(0)
s = HEIGHT / (hi[2] - lo[2])
P = (P - np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]])) * s
for v, p in zip(me.vertices, P): v.co = Vector(p)
x, fwd, z = P[:, 0], -P[:, 1], P[:, 2]   # fwd: towards the front (glTF +z)

# the texture colour under each vertex (the first UV layer, the first image the material uses)
img = next(n.image for m in me.materials for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
W, H = img.size; px = np.array(img.pixels[:]).reshape(H, W, 4)[:, :, :3]
uv = np.zeros((len(P), 2)); n = np.zeros(len(P))
for loop in me.loops: uv[loop.vertex_index] += me.uv_layers[0].data[loop.index].uv; n[loop.vertex_index] += 1
uv /= np.maximum(n, 1)[:, None]
col = px[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)]
mx, mn = col.max(1), col.min(1); sat = (mx - mn) / np.maximum(mx, 1e-4)
hair = (sat > HAIR_SAT) & (P[:, 2] > 0.22 * HEIGHT)   # (gold hooves are colourful too: hair never reaches the ground)

# landmarks
coat = ~hair
mid = coat & (np.abs(x) < 0.06 * HEIGHT) & (np.abs(fwd - np.median(fwd[coat])) < 0.12 * HEIGHT)
belly = np.percentile(z[mid], 3)                    # the underside of the body
legs = coat & (z < belly)
front_z = np.median(fwd[legs & (fwd > np.median(fwd[legs]))]); back_z = np.median(fwd[legs & (fwd < np.median(fwd[legs]))])
side_x = np.median(np.abs(x[legs]))
top_body = np.percentile(z[coat & (z > belly) & (fwd < front_z)], 95)
neck_z = front_z + 0.02 * HEIGHT; neck_y = top_body - 0.02 * HEIGHT
rump = back_z - 0.08 * HEIGHT
joint = belly + 0.05 * HEIGHT
print(f'belly {belly:.3f}  legs front {front_z:.3f} back {back_z:.3f} side {side_x:.3f}  neck at {neck_z:.3f},{neck_y:.3f}')

# weights
names = ['body', 'head', 'leg_0', 'leg_1', 'leg_2', 'leg_3', 'tail']
Wt = np.zeros((len(P), len(names)))
smooth = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1)
k_head = smooth(neck_z - 0.04 * HEIGHT, neck_z + 0.1 * HEIGHT, fwd) * smooth(neck_y - 0.12 * HEIGHT, neck_y + 0.05 * HEIGHT, z)
k_leg = (1 - smooth(joint - 0.06 * HEIGHT, joint + 0.06 * HEIGHT, z)) * coat
k_tail = hair * smooth(rump, rump - 0.12 * HEIGHT, fwd) * (1 - k_head)
leg_i = np.where(fwd > (front_z + back_z) / 2, np.where(x > 0, 2, 3), np.where(x > 0, 4, 5))   # (+x is the pony's left in glTF: leg_0 is +x front, as the figurine)
for i in range(len(P)):
    w_leg = k_leg[i] * (1 - k_head[i]); w_head = k_head[i] * (1 - w_leg); w_tail = k_tail[i]
    Wt[i, leg_i[i]] += w_leg; Wt[i, 1] += w_head; Wt[i, 6] += w_tail
    Wt[i, 0] += max(0.0, 1 - w_leg - w_head - w_tail)

# the armature: every bone points straight up (+z here, +y in the game) so its resting turn is nothing
arm = bpy.data.armatures.new('stardust_rig'); rig = bpy.data.objects.new('stardust_rig', arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
heads = {'body': (0, -(front_z + back_z) / 2, belly + 0.15 * HEIGHT), 'head': (0, -neck_z, neck_y),
         'leg_0': (side_x, -front_z, joint), 'leg_1': (-side_x, -front_z, joint), 'leg_2': (side_x, -back_z, joint), 'leg_3': (-side_x, -back_z, joint),
         'tail': (0, -rump, top_body - 0.05 * HEIGHT)}
eb = {}
for nm in names:
    b = arm.edit_bones.new(nm); h = Vector(heads[nm]); b.head = h; b.tail = h + Vector((0, 0, 0.1)); eb[nm] = b
for nm in names[1:]: eb[nm].parent = eb['body']
bpy.ops.object.mode_set(mode='OBJECT')
for nm in names:
    vg = mesh_obj.vertex_groups.new(name=nm)
    for i in np.nonzero(Wt[:, names.index(nm)] > 1e-3)[0]: vg.add([int(i)], float(Wt[i, names.index(nm)]), 'REPLACE')
mesh_obj.parent = rig
mod = mesh_obj.modifiers.new('rig', 'ARMATURE'); mod.object = rig

# empties the game looks for, hung on the head bone
tip = P[np.argmax(z)]
eyes_z = neck_y + 0.6 * (tip[2] - neck_y)
def empty(name, at, bone):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    e.parent = rig; e.parent_type = 'BONE'; e.parent_bone = bone
    e.matrix_world = __import__('mathutils').Matrix.Translation(Vector(at))
empty('horn_tip', tip, 'head'); empty('mane', (0, -neck_z, neck_y), 'head')
for nm, sx in (('eye_l', 1), ('eye_r', -1)): empty(nm, (sx * 0.08 * HEIGHT, -(fwd.max() - 0.08 * HEIGHT), eyes_z), 'head')

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_yup=True, export_skins=True, export_animations=False, export_apply=False)
print('wrote', dst)
