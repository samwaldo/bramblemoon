# Mochi's dragon form: the capybara grown big and scaly-orange, still wearing his clementine hat, with a cream
# belly, little curved horns, a row of golden back spikes, bat wings (nodes 'wing_l'/'wing_r' for the game to
# flap), a spade-tipped tail (node 'tail') and painted amber eyes. Skinned to the shared four-legged skeleton with
# the same bone names as Mochi, so the same animation code drives it. Output: assets/models/mochi_dragon.glb
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from quad import rig_quad, on_bone, painted_eyes, ss, mix

reset()
PAINT = material('paint', (0.8, 0.8, 0.8), vcol=True); PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45
S = 1.45
LEGS = [(0.2 * S, 0.27 * S), (-0.2 * S, 0.27 * S), (0.2 * S, -0.27 * S), (-0.2 * S, -0.27 * S)]
def mochi_sdf(P):
    d = sd_ellipsoid(P, (0, 0.44, -0.04), (0.36, 0.31, 0.5))
    d = smin(d, sd_ellipsoid(P, (0, 0.47, -0.3), (0.34, 0.3, 0.28)), 0.12)
    d = smin(d, sd_ellipsoid(P, (0, 0.46, 0.22), (0.3, 0.29, 0.28)), 0.12)
    head = sd_ellipsoid(P, (0, 0.62, 0.46), (0.22, 0.21, 0.25))
    head = smin(head, sd_ellipsoid(P, (0, 0.56, 0.68), (0.17, 0.15, 0.17)), 0.08)
    d = smin(d, head, 0.1)
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.14, 0.81, 0.38), (0.065, 0.06, 0.045)), 0.035)
    for x, z in [(l[0] / S, l[1] / S) for l in LEGS]:
        d = smin(d, sd_capsule(P, (x, 0.36, z), (x, 0.08, z + 0.02), 0.095), 0.07)
        d = smin(d, sd_ellipsoid(P, (x, 0.05, z + 0.05), (0.1, 0.055, 0.13)), 0.04)          # clawed feet
    return d
HEAD_C = (0, 0.62 * S, 0.46 * S)
def head_sdf(P): return smin(sd_ellipsoid(P / S, (0, 0.62, 0.46), (0.22, 0.21, 0.25)), sd_ellipsoid(P / S, (0, 0.56, 0.68), (0.17, 0.15, 0.17)), 0.08) * S
def body_sdf(P): return mochi_sdf(P / S) * S
v, f = sdf_mesh(body_sdf, (-0.72, -0.05, -1.05), (0.72, 1.35, 1.35), 0.013)
body = mesh_from('dragon_body', v, f, PAINT); relax(body, 5, 0.5); decimate(body, 0.3); relax(body, 2, 0.4); smooth(body)
SC, SC_DK, BELLY = hexc('e8561c'), hexc('a8300e'), hexc('ffd27a')
def paint(p, n):
    c = mix(SC, SC_DK, ss(0.2, 0.9, n.y) * 0.45)
    c = mix(c, BELLY, ss(0.0, -0.7, n.y) * 0.9)                                                  # cream belly
    c = mix(c, BELLY, ss(0.3, 0.6, p.z / S) * ss(0.55, 0.35, p.y / S) * 0.7)                      # cream chest
    c = mix(c, hexc('8a3a1c'), ss(0.76, 0.84, p.z / S) * 0.7)                                     # dark muzzle tip
    k = 1 + 0.025 * math.sin(p.x * 60) * math.sin(p.z * 60 + p.y * 30)                             # scaly shimmer
    return tuple(min(1, ch * k) for ch in c)
vertex_colors(body, paint)
arm = rig_quad('dragon', body, (0, 0.54 * S, 0.3 * S), LEGS, 0.3 * S, lambda p: ss(0.2 * S, 0.36 * S, p.z) * ss(0.28 * S, 0.42 * S, p.y), 0.1 * S)
painted_eyes('dragon', body, head_sdf, HEAD_C, arm,
             dict(ext=(0.11, 0.09, 0.16), rx=0.062, ry=0.066, iris=(0.047, 0.055), iris_cols=('ffe08a', 'e09a2a', '6a3a0a'), lash='2a140a', brow='6a2a10', brow_y=0.075, brow_w=0.007, wing=0.012, lash_weight=0.12),
             [(1, (0.75, 0.25, 0.62)), (-1, (-0.75, 0.25, 0.62))])
mp, mn = sdf_surface(head_sdf, HEAD_C, (0, -0.35, 1), 0.8)
mouth = link(bpy.data.objects.new('mouth', None)); mouth.location = g2b(mp); on_bone(mouth, arm, 'head')
r_, u_, n_ = frame_from_normal(mn)
smile = tube('smile', [mp + r_ * (x * 0.07) + u_ * (0.02 * x * x) + n_ * 0.003 for x in np.linspace(-1, 1, 13)], 0.006, PAINT, 6); flat_color(smile, hexc('5a1a0a'))
fangs = [tube(f'fang{sx}', [mp + r_ * (sx * 0.035) + u_ * 0.002 + n_ * 0.006, mp + r_ * (sx * 0.033) - u_ * 0.028 + n_ * 0.008], [0.009, 0.001], PAINT, 6) for sx in (-1, 1)]
for fg in fangs: flat_color(fg, (1, 1, 1))
keep_parent(join([smile] + fangs, 'mouth_mesh'), mouth)
# horns and the clementine hat
horns = []
for sx in (-1, 1):
    pts = [Vector((sx * (0.2 + 0.14 * t), 1.12 + 0.3 * t, 0.46 - 0.26 * t * t)) for t in np.linspace(0, 1, 12)]
    h = tube(f'horn{sx}', pts, [0.06 * (1 - t) + 0.004 for t in np.linspace(0, 1, 12)], PAINT, 10); flat_color(h, hexc('ffe6b0')); horns.append(h)
on_bone(join(horns, 'horns'), arm, 'head')
hat = link(bpy.data.objects.new('hat', None)); hat.location = g2b((0, 1.26, 0.62)); on_bone(hat, arm, 'head')
peel = ellipsoid('hat_peel', (0, 1.26, 0.62), (0.15, 0.13, 0.15), PAINT, 24); flat_color(peel, hexc('ff8a1f'))
leaf = ellipsoid('hat_leaf', (0.07, 1.39, 0.62), (0.09, 0.016, 0.045), PAINT, 12); flat_color(leaf, hexc('4fae4a'))
stem = ellipsoid('hat_stem', (0, 1.39, 0.62), (0.018, 0.04, 0.018), PAINT, 8); flat_color(stem, hexc('5a7a2a'))
keep_parent(join([peel, leaf, stem], 'hat_mesh'), hat)
# golden spikes down the back
spikes = []
for i, t in enumerate(np.linspace(0.05, 0.95, 8)):
    z = 0.3 - 1.05 * t
    p, n = sdf_surface(body_sdf, (0, 0.3, z), (0, 1, 0), 1.2)
    h = 0.13 * (1 - abs(t - 0.4) * 0.9)
    sp = tube(f'spike{i}', [p - n * 0.02, p + n * h * 0.55 + Vector((0, 0, -0.03)), p + n * h + Vector((0, 0, -0.06))], [0.055, 0.03, 0.002], PAINT, 8)
    flat_color(sp, hexc('ffb030')); spikes.append(sp)
on_bone(join(spikes, 'spikes'), arm, 'body')
# bat wings on pivots the game flaps
for side, sx in (('l', 1), ('r', -1)):
    root = Vector((sx * 0.3, 0.95, 0.05))
    wp = link(bpy.data.objects.new(f'wing_{side}', None)); wp.location = g2b(root); on_bone(wp, arm, 'body')
    def edge(u): return root + Vector((sx * 0.85 * u, 0.55 * math.sin(u * math.pi * 0.8) + 0.1 * u, -0.25 * u))
    def mem(u, v):
        top = edge(u); low = root + Vector((sx * 0.75 * u, -0.12 - 0.08 * math.sin(u * 7) * u, -0.35 * u - 0.1))
        return top.lerp(low, v)
    bm = bmesh.new(); NU, NV = 18, 8
    rows = [[bm.verts.new(g2b(mem(i / NU, j / NV))) for i in range(NU + 1)] for j in range(NV + 1)]
    for j in range(NV):
        for i in range(NU): bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    memb = obj_from_bm(f'membrane_{side}', bm, PAINT); solidify(memb, 0.012); smooth(memb)
    vertex_colors(memb, lambda p, n: mix(hexc('ff9a5a'), hexc('d8502a'), ss(0.8, 1.4, p.y)))
    bones = [tube(f'wingbone_{side}', [edge(u) for u in np.linspace(0, 1, 14)], [0.035 - 0.025 * u for u in np.linspace(0, 1, 14)], PAINT, 8)]
    for k, u in enumerate((0.35, 0.65, 0.95)):
        bones.append(tube(f'strut_{side}{k}', [edge(u), mem(u, 1.0)], [0.015, 0.006], PAINT, 6))
    for b_ in bones: flat_color(b_, SC_DK)
    keep_parent(join([memb] + bones, f'wing_mesh_{side}'), wp)
# spade-tipped tail
tail = link(bpy.data.objects.new('tail', None)); tail.location = g2b((0, 0.62, -0.72)); on_bone(tail, arm, 'body')
tp = [Vector((0.08 * math.sin(t * 3), 0.62 - 0.35 * t + 0.25 * t * t, -0.72 - 0.75 * t)) for t in np.linspace(0, 1, 16)]
tl = tube('tail_mesh', tp, [0.13 * (1 - t) + 0.02 for t in np.linspace(0, 1, 16)], PAINT, 12); vertex_colors(tl, lambda p, n: mix(SC, SC_DK, ss(0.2, 0.9, n.y) * 0.5))
spade = ellipsoid('spade', tuple(tp[-1] + Vector((0, 0.02, -0.08))), (0.1, 0.03, 0.12), PAINT, 16); flat_color(spade, hexc('ffb030'))
keep_parent(join([tl, spade], 'tail_all'), tail)
for ob in bpy.context.scene.objects:
    if ob.type == 'MESH': ob.data.validate(clean_customdata=False)
os.makedirs(OUT, exist_ok=True); bpy.context.view_layer.update()
export(os.path.join(OUT, 'mochi_dragon.glb'))
print('exported mochi_dragon.glb, triangles:', sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))
if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    preview(out.replace('.png', '-full.png'), target=(0, 0.75, 0), dist=4.2, yaw=40, pitch=14, size=520)
    preview(out.replace('.png', '-face.png'), target=(0, 0.95, 0.7), dist=1.6, yaw=20, pitch=6, size=520)
