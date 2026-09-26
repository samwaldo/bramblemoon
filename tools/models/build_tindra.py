# Princess Tindra, the ice princess (code id 'isla'), in the Nintendo style: a fluffy lavender-white bob, painted
# blue eyes, an ice-crystal tiara, a periwinkle gown with white fur trim and snowflake sparkles, and a snowflake wand.
# Materials: paint, ice (glowing pale blue), eye_decal. Output: assets/models/isla.glb
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from human import build_human, gown, finish, ss, mix

reset()
PAINT = material('paint', (0.8, 0.8, 0.8), vcol=True); PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45
ICE = material('ice', hexc('cff0ff'))
H = build_human('tindra', 'child', PAINT, hexc('ffe6d8'), hexc('f2c6b4'), hexc('ffa8b8'),
                dict(iris_cols=('b8e4ff', '4a8ae0', '1a2a6a'), lash='1e1a3a', brow='9a8ac8'), mouth_col='d0506a', shoes='7f9cff')
body, head, arm_r = H['body'], H['head'], H['arm_r']

# the bob: soft and round, down to the jaw, with a swoop of fringe
def hair_sdf(P):
    y, z = P[..., 1], P[..., 2]
    thick = 0.03 + 0.03 * np.clip((0.1 - z) / 0.35, 0, 1) + 0.02 * np.clip((y - 1.3) / 0.15, 0, 1)
    d = sd_ellipsoid(P, (0, 1.2, -0.02), (0.25, 0.245, 0.24)) - thick
    d = smin(d, sd_ellipsoid(P, (0, 1.1, -0.06), (0.3, 0.2, 0.27)), 0.08)                  # the bob's round volume
    d = np.maximum(d, -sd_ellipsoid(P, (0, 1.085, 0.23), (0.2, 0.215, 0.2)))                 # face opening
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.25, 1.04, 0.03), (0.07, 0.1, 0.09)), 0.05)   # flicks out at the jaw
    d = smin(d, sd_capsule(P, (-0.05, 1.42, 0.17), (0.17, 1.32, 0.2), 0.035), 0.04)          # side-swept fringe
    return np.maximum(d, -(y - 0.96))
v, f = sdf_mesh(hair_sdf, (-0.4, 0.9, -0.4), (0.4, 1.52, 0.36), 0.0055)
hair = mesh_from('hair', v, f, PAINT); relax(hair, 9, 0.5); decimate(hair, 0.3); relax(hair, 2, 0.4); smooth(hair)
def hair_paint(p, n):
    band = ss(0.05, 0.0, abs(p.y - (1.38 + 0.03 * math.cos(math.atan2(p.x, p.z) * 2)))) * ss(1.28, 1.34, p.y)
    c = mix(hexc('a898e8'), hexc('d4ccff'), ss(0.1, 0.9, n.y) * 0.6); c = mix(c, hexc('f4f0ff'), band * 0.85)
    return mix(c, hexc('6a5ab0'), ss(0.0, -0.8, n.y) * 0.5)
vertex_colors(hair, hair_paint); keep_parent(hair, head)

# ice-crystal tiara
crys = [tube('tiara_band', [Vector((math.sin(a) * 0.2, 1.43 + 0.02 * math.cos(a), math.cos(a) * 0.13 + 0.02)) for a in np.linspace(-1.1, 1.1, 14)], 0.01, ICE, 6)]
for i, a in enumerate(np.linspace(-0.8, 0.8, 5)):
    base = Vector((math.sin(a) * 0.2, 1.44, math.cos(a) * 0.13 + 0.02)); h = 0.13 if i == 2 else 0.07
    crys.append(tube(f'crystal{i}', [base, base + Vector((0, h * 0.5, 0.005)), base + Vector((0, h, 0))], [0.012, 0.018, 0.001], ICE, 6))
keep_parent(join(crys, 'tiara'), head)

# the gown: periwinkle, deepening toward the hem, scattered with snowflake glints, with white fur trim
import random; rng = random.Random(3)
def gown_paint(p, n):
    c = mix(hexc('c8c0ff'), hexc('6a88f0'), ss(0.62, 0.05, p.y))
    if rng.random() < 0.035: c = mix(c, (1, 1, 1), 0.7)
    th = math.atan2(p.x, p.z); return tuple(ch * (1 + 0.07 * math.sin(12 * th)) for ch in c)
g, gpt = gown('gown', [(0.64, 0.12), (0.5, 0.2), (0.3, 0.36), (0.12, 0.47), (0.03, 0.5)], PAINT, gown_paint)
fur = tube('hem_fur', [gpt(i / 120, 1.0) + Vector((0, 0.02, 0)) for i in range(120)], 0.035, PAINT, 10, closed=True)
bod = grid('bodice', 48, 10, lambda u, v: Vector((math.sin(u * math.tau) * (0.125 + 0.02 * math.sin(v * 2.5)) * 1.05, 0.63 + 0.2 * v, math.cos(u * math.tau) * (0.125 + 0.02 * math.sin(v * 2.5)) * 0.92)), PAINT)
solidify(bod, 0.008); flat_color(bod, hexc('7f9cff'))
collar = tube('collar_fur', [Vector((math.sin(a) * 0.14, 0.845, math.cos(a) * 0.1)) for a in np.linspace(0, math.tau, 30, endpoint=False)], 0.028, PAINT, 10, closed=True)
for o in (fur, collar): vertex_colors(o, lambda p, n: mix((1, 1, 1), hexc('dfe6ff'), ss(0.3, -0.6, n.y)))
keep_parent(join([g, fur, bod, collar], 'gown_mesh'), body)
# puffy sleeves
for side, sx, arm in (('l', 1, H['arm_l']), ('r', -1, arm_r)):
    puff = ellipsoid(f'puff_{side}', (sx * 0.155, 0.805, 0), (0.07, 0.058, 0.066), PAINT, 18); flat_color(puff, hexc('9ab0ff')); keep_parent(puff, arm)
# snowflake wand in the right hand
hand = H['hands']['r']
wand = pivot('wand', tuple(hand), arm_r)
stick = tube('wand_stick', [hand + Vector((0, 0.03, -0.02)), hand + Vector((0, 0.03, 0.26))], 0.01, PAINT, 8); flat_color(stick, hexc('e8f4ff'))
tip = hand + Vector((0, 0.05, 0.3)); flake = []
for k in range(3):
    a = k * math.pi / 3; d = Vector((math.cos(a), math.sin(a), 0)) * 0.06
    flake.append(tube(f'flake{k}', [tip - d, tip + d], 0.009, ICE, 6))
keep_parent(stick, wand); keep_parent(join(flake, 'snowflake'), wand)

finish('isla', [('full', (0, 0.75, 0), 3.0, 25, 8), ('face', (0, 1.2, 0.03), 1.05, 18, 4)])
