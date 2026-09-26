# The courtyard fountain: a stepped octagonal basin with recessed panels and a rounded rim, a ringed
# pedestal, a scalloped upper bowl and a spout. UVs are box-projected at the game's world scale so the
# game can dress it in its own painted stone texture (material "stone"); the basin floor is "pool".
# The water surfaces, spray and gold star stay in the game code. Output: assets/models/fountain.glb
# Run: python tools/models/build_fountain.py [--preview out.png]
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
stone, pool = material('stone', (0.78, 0.74, 0.7)), material('pool', (0.42, 0.66, 0.78))
SEG8 = 8
parts = []

def prism(name, r_out, y0, y1, segs=SEG8, r_in=None, r_top=None, rot=math.pi / 8):
    """A (hollow) prism or cylinder between heights y0..y1 in game units; r_top tapers it."""
    bm = bmesh.new()
    def ring(r, y):
        return [bm.verts.new(g2b((math.cos(rot + i / segs * math.tau) * r, y, math.sin(rot + i / segs * math.tau) * r))) for i in range(segs)]
    rt = r_top if r_top is not None else r_out
    bo, to = ring(r_out, y0), ring(rt, y1)
    for i in range(segs): j = (i + 1) % segs; bm.faces.new((bo[i], bo[j], to[j], to[i]))
    if r_in is None:
        bm.faces.new(list(reversed(bo))); bm.faces.new(to)
    else:
        bi, ti = ring(r_in, y0), ring(r_in, y1)
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((ti[i], ti[j], bi[j], bi[i])); bm.faces.new((to[i], to[j], ti[j], ti[i])); bm.faces.new((bi[i], bi[j], bo[j], bo[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob.data.materials.append(stone)
    return ob

def bevel(ob, width, segs=2):
    m = ob.modifiers.new('bevel', 'BEVEL'); m.width = width; m.segments = segs; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(30)
    apply_modifiers(ob); return ob

def panels(ob, min_r, thickness=0.07, depth=0.035):
    """Recess the outward-facing side faces into carved panels."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    faces = [f for f in bm.faces if abs(f.normal.z) < 0.1 and Vector((f.calc_center_median().x, f.calc_center_median().y)).length > min_r
             and Vector((f.normal.x, f.normal.y)).dot(Vector((f.calc_center_median().x, f.calc_center_median().y))) > 0]
    bmesh.ops.inset_individual(bm, faces=faces, thickness=thickness, depth=-depth)
    bm.to_mesh(ob.data); bm.free()

def torus(name, r, minor, y, segs=32):
    bm = bmesh.new(); vs = []
    for i in range(segs):
        a = i / segs * math.tau
        row = []
        for k in range(10):
            b = k / 10 * math.tau; rr = r + math.cos(b) * minor
            row.append(bm.verts.new(g2b((math.cos(a) * rr, y + math.sin(b) * minor, math.sin(a) * rr))))
        vs.append(row)
    for i in range(segs):
        for k in range(10):
            bm.faces.new((vs[i][k], vs[(i + 1) % segs][k], vs[(i + 1) % segs][(k + 1) % 10], vs[i][(k + 1) % 10]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob.data.materials.append(stone); smooth(ob)
    return ob

def lathe(name, profile, segs=40, lobes=0, lobe_amt=0.0, lobe_from=0.0):
    """Spin a closed (r, y) profile around the Y axis; lobes scallop everything wider than lobe_from."""
    bm = bmesh.new(); rings = []
    for i in range(segs):
        a = i / segs * math.tau; row = []
        for r, y in profile:
            k = 1 + (lobe_amt * math.cos(a * lobes) if lobes and r >= lobe_from else 0)
            row.append(bm.verts.new(g2b((math.cos(a) * r * k, y, math.sin(a) * r * k))))
        rings.append(row)
    n = len(profile)
    for i in range(segs):
        for k in range(n - 1):
            bm.faces.new((rings[i][k], rings[i][k + 1], rings[(i + 1) % segs][k + 1], rings[(i + 1) % segs][k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob.data.materials.append(stone)
    return ob

# stepped base, basin wall with carved panels, rounded rim
parts.append(bevel(prism('step', 2.04, 0.0, 0.08), 0.02))
wall = prism('wall', 1.9, 0.06, 0.5, r_in=1.52); panels(wall, 1.7); parts.append(bevel(wall, 0.015))
parts.append(bevel(prism('rim', 1.99, 0.49, 0.62, r_in=1.45), 0.045, 3))
floor = prism('floor', 1.53, 0.02, 0.05); floor.data.materials[0] = pool
# pedestal: base, ringed shaft, collar
parts.append(bevel(prism('ped_base', 0.5, 0.05, 0.22, segs=SEG8), 0.03, 2))
parts.append(bevel(prism('shaft', 0.29, 0.2, 1.02, segs=16, r_top=0.23), 0.01))
for y, r, m in ((0.24, 0.31, 0.045), (0.58, 0.27, 0.035), (0.98, 0.26, 0.045)): parts.append(torus(f'ring_{y}', r, m, y))
# scalloped upper bowl (closed profile: outside up to the lip, then back down the inside)
bowl = lathe('bowl', [(0.0, 1.0), (0.2, 1.01), (0.42, 1.06), (0.64, 1.17), (0.82, 1.31), (0.9, 1.4), (0.88, 1.45), (0.8, 1.44),
                      (0.66, 1.33), (0.5, 1.25), (0.28, 1.2), (0.0, 1.2)], segs=48, lobes=8, lobe_amt=0.055, lobe_from=0.6)
parts.append(bowl)
# spout column with a little cup on top
parts.append(bevel(prism('spout', 0.11, 1.18, 1.6, segs=12, r_top=0.085), 0.01))
parts.append(lathe('cup', [(0.0, 1.58), (0.08, 1.59), (0.16, 1.66), (0.17, 1.7), (0.13, 1.7), (0.0, 1.66)], segs=24))

# one stone mesh plus the pool floor
for ob in parts: smooth(ob, 40)
bpy.ops.object.select_all(action='DESELECT')
for ob in parts: ob.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active; body.name = 'fountain_stone'
box_uv(body); box_uv(floor)
smooth(body, 40)

os.makedirs(OUT, exist_ok=True)
export(os.path.join(OUT, 'fountain.glb'), [body, floor])
print('exported fountain.glb, stone tris:', len(body.data.polygons))
if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    preview(out, target=(0, 0.7, 0), dist=5.5, yaw=35, pitch=30)
