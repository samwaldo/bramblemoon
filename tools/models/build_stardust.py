# Stardust the unicorn in the Nintendo style: a chubby white pony with a big head, painted violet eyes with lashes,
# pink cheeks, a golden spiral horn (material 'horn', node 'horn_tip' for the game's glow), a flowing rainbow mane,
# a rainbow tail (node 'tail', wagged by the game), gold hooves and gold stars on her flanks. Skinned to the shared
# four-legged skeleton. Output: assets/models/stardust.glb
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from quad import rig_quad, on_bone, painted_eyes, star_mesh, ss, mix

reset()
PAINT = material('paint', (0.8, 0.8, 0.8), vcol=True); PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45
HORN = material('horn', hexc('ffe9a8'), vcol=True)
LEGS = [(0.15, 0.24), (-0.15, 0.24), (0.15, -0.26), (-0.15, -0.26)]; HIP = 0.68
HEAD_C = (0, 1.33, 0.47)
def head_sdf(P):
    d = sd_ellipsoid(P, HEAD_C, (0.21, 0.2, 0.22))
    d = smin(d, sd_ellipsoid(P, (0, 1.23, 0.64), (0.14, 0.11, 0.13)), 0.07)                 # muzzle
    for sx in (-1, 1): d = smin(d, sd_capsule(P, (sx * 0.09, 1.48, 0.4), (sx * 0.12, 1.58, 0.37), 0.035), 0.03)   # ears
    return d
def body_sdf(P):
    d = sd_capsule(P, (0, 0.84, -0.26), (0, 0.84, 0.2), 0.26)                               # round barrel
    d = smin(d, sd_capsule(P, (0, 0.95, 0.24), (0, 1.2, 0.42), 0.12), 0.08)                  # neck
    d = smin(d, head_sdf(P), 0.07)
    for x, z in LEGS:
        d = smin(d, sd_capsule(P, (x, 0.74, z), (x, 0.1, z + 0.01), 0.068), 0.06)
        d = smin(d, sd_ellipsoid(P, (x, 0.055, z + 0.02), (0.078, 0.055, 0.085)), 0.03)       # hooves
    return d
v, f = sdf_mesh(body_sdf, (-0.4, -0.02, -0.6), (0.4, 1.66, 0.82), 0.0085)
body = mesh_from('stardust_body', v, f, PAINT); relax(body, 5, 0.5); decimate(body, 0.3); relax(body, 2, 0.4); smooth(body)
def paint(p, n):
    c = mix(hexc('fffaff'), hexc('e8def4'), ss(0.2, -0.8, n.y) * 0.6)
    c = mix(c, hexc('ffe0ea'), ss(0.68, 0.76, p.z) * 0.8)                                        # pink muzzle
    for sx in (-1, 1): c = mix(c, hexc('ffb0c8'), ss(0.06, 0.0, math.dist((p.x, p.y, p.z), (sx * 0.15, 1.25, 0.56))) * 0.6)
    c = mix(c, hexc('f2c14e'), ss(0.13, 0.1, p.y))                                               # gold hooves
    return c
vertex_colors(body, paint)
arm = rig_quad('stardust', body, (0, 1.0, 0.25), LEGS, HIP, lambda p: ss(0.16, 0.32, p.z) * ss(0.9, 1.06, p.y), 0.07)
painted_eyes('stardust', body, head_sdf, HEAD_C, arm,
             dict(ext=(0.09, 0.08, 0.14), rx=0.05, ry=0.06, iris=(0.039, 0.049), iris_cols=('e0c0ff', '8a5ad0', '3a1f5c'), lash='241634', brow='e8def4', brow_y=0.2, wing=0.03, lash_weight=0.18),
             [(1, (0.85, 0.05, 0.55)), (-1, (-0.85, 0.05, 0.55))])
# the horn: a golden spiral cone
hb = Vector((0, 1.5, 0.56)); ax = Vector((0, 1, 0.45)).normalized(); pts, rad = [], []
for t in np.linspace(0, 1, 24):
    pts.append(hb + ax * 0.3 * t); rad.append(0.05 * (1 - t) * (1 + 0.14 * math.sin(t * 40)) + 0.002)
horn = tube('horn', pts, rad, HORN, 12); flat_color(horn, hexc('ffe28a')); on_bone(horn, arm, 'head')
tip = link(bpy.data.objects.new('horn_tip', None)); tip.location = g2b(hb + ax * 0.3); on_bone(tip, arm, 'head')
# rainbow mane down the neck and a forelock
RAIN = [hexc(h) for h in ('ff7a9a', 'ffa86b', 'ffe070', '8fe39a', '7ec8ff', 'b59bff')]
mane = []
for i in range(8):
    t = i / 7; c = (0, 1.52 - 0.5 * t, 0.36 - 0.3 * t)
    m = ellipsoid(f'mane{i}', (c[0], c[1], c[2] - 0.04), (0.08, 0.1, 0.09), PAINT, 16); flat_color(m, RAIN[i % 6]); mane.append(m)
for k, x in enumerate((-0.07, 0.0, 0.07)):
    fl = ellipsoid(f'forelock{k}', (x, 1.52, 0.6), (0.05, 0.06, 0.05), PAINT, 12); flat_color(fl, RAIN[k + 1]); mane.append(fl)
on_bone(join(mane, 'mane'), arm, 'head')
# rainbow tail on its own node so the game can swish it
tail = link(bpy.data.objects.new('tail', None)); tail.location = g2b((0, 0.92, -0.48)); on_bone(tail, arm, 'body')
tparts = []
for i in range(6):
    t = i / 5; c = Vector((0, 0.92 - math.sin(t * 1.4) * 0.38, -0.5 - math.sin(t * 1.2) * 0.22))
    tp = ellipsoid(f'tail{i}', tuple(c), (0.09 - t * 0.02, 0.11, 0.09 - t * 0.02), PAINT, 14); flat_color(tp, RAIN[i]); tparts.append(tp)
keep_parent(join(tparts, 'tail_mesh'), tail)
stars = []
for sx in (-1, 1):
    for k, (y, z, s) in enumerate(((0.9, -0.2, 0.05), (0.78, -0.12, 0.035), (0.95, -0.06, 0.03))):
        p, n = sdf_surface(body_sdf, (0, y, z), (sx, 0, 0), 0.6)
        stars.append(star_mesh(f'star{sx}{k}', p + n * 0.002, n, s, PAINT, hexc('ffd35c')))
on_bone(join(stars, 'stars'), arm, 'body')
for ob in bpy.context.scene.objects:
    if ob.type == 'MESH': ob.data.validate(clean_customdata=False)
os.makedirs(OUT, exist_ok=True); bpy.context.view_layer.update()
export(os.path.join(OUT, 'stardust.glb'))
print('exported stardust.glb, triangles:', sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))
if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    preview(out.replace('.png', '-full.png'), target=(0, 0.85, 0.1), dist=3.4, yaw=50, pitch=10, size=520)
    preview(out.replace('.png', '-face.png'), target=(0, 1.35, 0.5), dist=1.3, yaw=25, pitch=5, size=520)
