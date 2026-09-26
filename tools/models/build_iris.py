# Iris, the tiny rainbow fairy, in the Nintendo style (built child-size; the game shrinks her to half): pink hair in
# two round buns, painted green eyes, a rainbow bead crown, a rainbow-striped dress with a petal hem, puff sleeves,
# a star wand (node 'wand_tip' for the game's glow) and wing pivots 'wing_l'/'wing_r' where the game hangs her
# shimmering wings. Output: assets/models/iris.glb
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from human import build_human, gown, finish, ss, mix

reset()
PAINT = material('paint', (0.8, 0.8, 0.8), vcol=True); PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45
GLOW = material('glow', (1, 0.95, 0.6), vcol=True)
H = build_human('iris', 'child', PAINT, hexc('ffdcc8'), hexc('f2bfa6'), hexc('ff8fb0'),
                dict(iris_cols=('b8f0a0', '3aa05a', '14502a'), lash='2a1418', brow='d0607a'), mouth_col='d04068', shoes='ff7ac8')
body, head, arm_r = H['body'], H['head'], H['arm_r']
RAIN = [hexc(h) for h in ('ff5a6e', 'ff9b4a', 'ffe15a', '6ee07a', '5ab8ff', '9b7bff')]

def hair_sdf(P):
    y, z = P[..., 1], P[..., 2]
    d = sd_ellipsoid(P, (0, 1.215, -0.03), (0.25, 0.25, 0.245)) - (0.018 + 0.03 * np.clip((0.1 - z) / 0.35, 0, 1))
    d = np.maximum(d, -sd_ellipsoid(P, (0, 1.095, 0.22), (0.2, 0.21, 0.2)))
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.2, 1.43, -0.05), (0.11, 0.11, 0.11)), 0.05)      # the two buns
    for i, x in enumerate((-0.12, -0.04, 0.05, 0.13)): d = smin(d, sd_ellipsoid(P, (x, 1.36 - 0.02 * (i % 2), 0.19), (0.06, 0.05, 0.05)), 0.035)   # fringe
    return np.maximum(d, -(y - 1.02))
v, f = sdf_mesh(hair_sdf, (-0.36, 0.96, -0.34), (0.36, 1.6, 0.32), 0.005)
hair = mesh_from('hair', v, f, PAINT); relax(hair, 7, 0.5); decimate(hair, 0.3); relax(hair, 2, 0.4); smooth(hair)
def hair_paint(p, n):
    c = mix(hexc('ff6f9e'), hexc('ffb0cc'), ss(0.1, 0.9, n.y) * 0.6)
    band = ss(0.045, 0.0, abs(p.y - 1.4)) * ss(0.0, 0.5, n.y + 0.2)
    return mix(mix(c, hexc('ffe0ea'), band * 0.7), hexc('c0406a'), ss(0.0, -0.8, n.y) * 0.5)
vertex_colors(hair, hair_paint); keep_parent(hair, head)
beads = []
for i, a in enumerate(np.linspace(-0.95, 0.95, 6)):
    b = ellipsoid(f'bead{i}', (math.sin(a) * 0.23, 1.44 + 0.02 * math.cos(a), math.cos(a) * 0.1 + 0.04), (0.03, 0.03, 0.03), PAINT, 14); flat_color(b, RAIN[i]); beads.append(b)
keep_parent(join(beads, 'bead_crown'), head)

def dress_paint(p, n):
    k = min(5, max(0, int((0.64 - p.y) / 0.1))); c = RAIN[k]
    th = math.atan2(p.x, p.z); return tuple(ch * (1 + 0.06 * math.sin(12 * th)) for ch in c)
dress, dpt = gown('dress', [(0.64, 0.12), (0.5, 0.2), (0.3, 0.33), (0.12, 0.4), (0.06, 0.42)], PAINT, dress_paint, folds=12)
petals = []
for i in range(12):
    th = i / 12 * math.tau; c = dpt(i / 12, 1.0) + Vector((0, 0.01, 0)); out = Vector((math.sin(th), 0, math.cos(th)))
    pe = ellipsoid(f'petal{i}', tuple(c + out * 0.03), (0.07, 0.035, 0.05), PAINT, 14, (Vector((math.cos(th), 0, -math.sin(th))), Vector((0, 1, 0)), out)); flat_color(pe, RAIN[i % 6]); petals.append(pe)
bod = grid('bodice', 48, 10, lambda u, v: Vector((math.sin(u * math.tau) * (0.125 + 0.02 * math.sin(v * 2.5)) * 1.05, 0.63 + 0.2 * v, math.cos(u * math.tau) * (0.125 + 0.02 * math.sin(v * 2.5)) * 0.92)), PAINT)
solidify(bod, 0.008); flat_color(bod, hexc('ffe15a'))
keep_parent(join([dress, bod] + petals, 'dress_mesh'), body)
for side, sx, arm in (('l', 1, H['arm_l']), ('r', -1, arm_r)):
    puff = ellipsoid(f'puff_{side}', (sx * 0.155, 0.805, 0), (0.07, 0.058, 0.066), PAINT, 18); flat_color(puff, hexc('ffe15a')); keep_parent(puff, arm)
for side, sx in (('l', 1), ('r', -1)): pivot(f'wing_{side}', (sx * 0.06, 0.8, -0.12), body)
hand = H['hands']['r']
wand = pivot('wand', tuple(hand), arm_r)
stick = tube('wand_stick', [hand + Vector((0, 0.02, -0.02)), hand + Vector((0, 0.02, 0.24))], 0.011, PAINT, 8); flat_color(stick, (1, 1, 1))
tip_p = hand + Vector((0, 0.02, 0.28)); pivot('wand_tip', tuple(tip_p), wand)
bm = bmesh.new(); top, bot = [], []
for k in range(10):
    a = k / 10 * math.tau + math.pi / 2; rr = 0.05 if k % 2 == 0 else 0.022
    q = tip_p + Vector((math.cos(a) * rr, math.sin(a) * rr, 0)); top.append(bm.verts.new(g2b(q + Vector((0, 0, 0.012))))); bot.append(bm.verts.new(g2b(q - Vector((0, 0, 0.012)))))
bm.faces.new(top); bm.faces.new(list(reversed(bot)))
for k in range(10): bm.faces.new((bot[k], bot[(k + 1) % 10], top[(k + 1) % 10], top[k]))
star = obj_from_bm('wand_star', bm, GLOW); flat_color(star, hexc('fff2a0'))
keep_parent(stick, wand); keep_parent(star, wand)
finish('iris', [('full', (0, 0.75, 0), 3.0, 25, 8), ('face', (0, 1.22, 0.03), 1.1, 18, 4)])
