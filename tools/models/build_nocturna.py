# Nocturna, the night witch, in the Nintendo style: lilac skin, painted violet almond eyes with a smoky lid, a dark
# wrapped headdress with two long curling horns tipped with glowing stars, a spiky high collar, a starry violet
# robe, a two-tone cape (node 'cape', which the game puffs out) and a crescent-moon staff with a glowing orb
# (node 'orb', where the game adds its glow). Output: assets/models/nocturna.glb
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from human import build_human, gown, finish, ss, mix

reset()
PAINT = material('paint', (0.8, 0.8, 0.8), vcol=True); PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45
GLOW = material('glow', (0.9, 0.6, 1.0), vcol=True)
H = build_human('nocturna', 'adult', PAINT, hexc('ece0f6'), hexc('d4c0e8'), hexc('e0a8e8'),
                dict(iris_cols=('e0b8ff', '9a4ae0', '3a1a6a'), lash='1a0e24', brow='2a1a3a', almond=0.85, wing=0.032, lash_weight=0.2),
                mouth_col='8a2a6a', lips=True, shoes='1d1428')
body, head, arm_r = H['body'], H['head'], H['arm_r']
DARK, PLUM, MAG = hexc('2a1a40'), hexc('5b2c8a'), hexc('b04ad8')

# wrapped headdress with a little peak at the front
def hood_sdf(P):
    y, z = P[..., 1], P[..., 2]
    d = sd_ellipsoid(P, (0, 1.6, -0.02), (0.15, 0.165, 0.152)) - (0.016 + 0.018 * np.clip((0.05 - z) / 0.2, 0, 1))
    d = np.maximum(d, -sd_ellipsoid(P, (0, 1.525, 0.13), (0.118, 0.145, 0.12)))
    d = smin(d, sd_ellipsoid(P, (0, 1.755, 0.1), (0.03, 0.03, 0.03)), 0.03)
    d = smin(d, sd_capsule(P, (0, 1.6, -0.12), (0, 1.25, -0.16), 0.05), 0.05)     # drape down the back of the neck
    return np.maximum(d, -(y - 1.2))
v, f = sdf_mesh(hood_sdf, (-0.22, 1.15, -0.26), (0.22, 1.82, 0.22), 0.0045)
hood = mesh_from('hood', v, f, PAINT); relax(hood, 6, 0.5); decimate(hood, 0.3); smooth(hood)
vertex_colors(hood, lambda p, n: mix(mix(DARK, PLUM, ss(0.2, 0.9, n.y) * 0.5), hexc('7a4aa8'), ss(0.03, 0.0, abs(p.y - 1.72)) * 0.7))
keep_parent(hood, head)
horns, tips = [], []
for sx in (-1, 1):
    pts = [Vector((sx * (0.09 + 0.1 * t + 0.03 * math.sin(t * 3)), 1.68 + 0.28 * math.sin(t * 1.45), -0.02 - 0.2 * t * t)) for t in np.linspace(0, 1, 18)]
    hn = tube(f'horn{sx}', pts, [0.034 * (1 - t) + 0.003 for t in np.linspace(0, 1, 18)], PAINT, 10)
    vertex_colors(hn, lambda p, n: mix(hexc('1d1428'), hexc('6a3a9a'), ss(1.78, 1.95, p.y) * 0.8)); horns.append(hn)
    tp = pts[-1]; star = []
    for k in range(3):
        a = k * math.pi / 3; d = Vector((math.cos(a), math.sin(a), 0)) * 0.026
        star.append(tube(f'tipstar{sx}{k}', [tp - d, tp + d], [0.004, 0.009, 0.004] if False else 0.006, GLOW, 5))
    tips.append(join(star, f'tip{sx}'))
for t in tips: flat_color(t, hexc('e8b0ff'))
keep_parent(join(horns, 'horns'), head); keep_parent(join(tips, 'horn_tips'), head)

# the robe: fitted, falling to a wide starry hem
rng = random.Random(5)
def robe_paint(p, n):
    c = mix(hexc('5a2e8a'), hexc('1c0e2e'), ss(1.1, 0.1, p.y))
    if p.y < 0.6 and rng.random() < 0.007: c = mix(c, hexc('e0c0ff'), 0.6)
    th = math.atan2(p.x, p.z); return tuple(ch * (1 + 0.08 * math.sin(10 * th)) for ch in c)
robe, rpt = gown('robe', [(1.28, 0.15), (1.1, 0.16), (0.9, 0.2), (0.5, 0.3), (0.15, 0.44), (0.03, 0.47)], PAINT, robe_paint, folds=10)
hem = tube('robe_hem', [rpt(i / 120, 1.0) + Vector((0, 0.012, 0)) for i in range(120)], 0.012, PAINT, 6, closed=True); flat_color(hem, MAG)
belt = tube('belt', [Vector((math.sin(a) * 0.17, 1.0, math.cos(a) * 0.15)) for a in np.linspace(0, math.tau, 30, endpoint=False)], 0.014, PAINT, 6, closed=True); flat_color(belt, MAG)
# spiky collar fanning up behind her head
spikes = []
for i in range(7):
    a = math.radians(-78 + i * 26); base = Vector((math.sin(a) * 0.14, 1.3, math.cos(a) * 0.06 - 0.05))
    tip = base + Vector((math.sin(a) * 0.1, 0.24 - abs(i - 3) * 0.035, -0.08))
    sp = tube(f'spike{i}', [base, base.lerp(tip, 0.5) + Vector((0, 0, -0.02)), tip], [0.04, 0.022, 0.002], PAINT, 6)
    flat_color(sp, DARK if i % 2 else PLUM); spikes.append(sp)
keep_parent(join([robe, hem, belt] + spikes, 'robe_mesh'), body)
# wide flared sleeves
for side, sx, arm in (('l', 1, H['arm_l']), ('r', -1, arm_r)):
    def sl(u, v, sx=sx):
        th = u * math.tau; r = 0.04 + 0.07 * v * v
        return Vector((sx * (0.16 + 0.02 * v) + math.sin(th) * r, 1.31 - 0.3 * v, 0.01 + math.cos(th) * r))
    s_ = grid(f'sleeve_{side}', 24, 8, sl, PAINT); solidify(s_, 0.006)
    vertex_colors(s_, lambda p, n: mix(DARK, PLUM, ss(1.2, 1.02, p.y) * 0.6)); keep_parent(s_, arm)
# the cape: dark outside, magenta inside
cape = pivot('cape', (0, 1.3, -0.08), body)
def cape_pt(r0, r1):
    def f(u, v):
        th = math.radians(115 + 130 * u); y = 1.3 - 1.25 * v; r = r0 + (r1 - r0) * v
        return Vector((math.sin(th) * r, y, math.cos(th) * r - 0.04))
    return f
outer = grid('cape_out', 40, 16, cape_pt(0.19, 0.58), PAINT); flat_color(outer, hexc('241438'))
inner = grid('cape_in', 40, 16, cape_pt(0.18, 0.565), PAINT); flat_color(inner, hexc('9b3fc4'))
keep_parent(join([outer, inner], 'cape_mesh'), cape)
# crescent-moon staff with a glowing orb
hand = H['hands']['r']
staff = pivot('staff', tuple(hand), arm_r)
pole = tube('staff_pole', [hand + Vector((0, -0.55, 0.02)), hand + Vector((0, 0.72, 0.02))], 0.013, PAINT, 8); flat_color(pole, hexc('3a2230'))
moon = tube('staff_moon', [hand + Vector((math.cos(a) * 0.1, 0.84 + math.sin(a) * 0.1, 0.02)) for a in np.linspace(-0.6, 3.6, 20)],
            [0.006 + 0.02 * math.sin(t * math.pi) for t in np.linspace(0, 1, 20)], PAINT, 8); flat_color(moon, hexc('d8c2ff'))
orb_p = hand + Vector((0, 0.82, 0.02))
orb = pivot('orb', tuple(orb_p), staff)
ob_ = ellipsoid('orb_ball', tuple(orb_p), (0.045, 0.045, 0.045), GLOW, 18); flat_color(ob_, hexc('f2a8ff'))
keep_parent(join([pole, moon], 'staff_mesh'), staff); keep_parent(ob_, orb)
head.scale = (1.1, 1.1, 1.1)
finish('nocturna', [('full', (0, 1.05, 0), 4.2, 25, 6), ('face', (0, 1.62, 0.03), 0.8, 18, 3)])
