# Princess Clementine: a little princess with a spooky side. A sculpted head with big painted eyes, long
# spiral curls, and four ball gowns (one per time of day) that the game swaps: sunrise gold with black
# lace, crimson with thorn vines and a rose, violet twilight with gold stars, and a black dark-fairy gown
# with a spiky collar, glowing green trim and horns.
# The model is a node hierarchy matching the game's human rig: body > head, arm_l, arm_r, foot_l, foot_r;
# outfits are outfit_0..3 (on body), sleeve_l_0.. / sleeve_r_0.. (on the arms) and crown_0..3 (on the head).
# Every mesh carries painted vertex colours; materials are "paint" (plain), "glow" (emissive) and "shine".
# Output: assets/models/clementine.glb.  Run: python tools/models/build_clementine.py [--preview out.png]
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
PAINT, GLOW, SHINE = material('paint', (0.8, 0.8, 0.8), vcol=True), material('glow', (0.4, 1, 0.6), vcol=True), material('shine', (1, 1, 1))
SKIN, SKIN_SH, BLUSH = hexc('ffe3d2'), hexc('f2c3ae'), hexc('ff9aa8')
HAIR, HAIR_HI, HAIR_LO = hexc('5b3219'), hexc('93603a'), hexc('3a1e0f')
def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def ol(ob, th): ob['ol'] = th; return ob   # outline thickness, read by the game from glTF extras

body = pivot('body', (0, 0, 0))
HEAD_Y = 0.92
head = pivot('head', (0, HEAD_Y, 0), body)
arm_l, arm_r = pivot('arm_l', (0.15, 0.82, 0.0), body), pivot('arm_r', (-0.15, 0.82, 0.0), body)
HC = np.array([0, 1.18, -0.01])   # head centre

# ================= head and face =================
def head_sdf(P):
    d = sd_ellipsoid(P, HC, (0.25, 0.245, 0.24))
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.1, 1.085, 0.115), (0.12, 0.1, 0.11)), 0.06)   # round cheeks
    d = smin(d, sd_ellipsoid(P, (0, 1.02, 0.075), (0.1, 0.075, 0.1)), 0.07)                              # little chin
    d = smin(d, sd_capsule(P, (0, 0.84, -0.01), (0, 1.0, -0.02), 0.045), 0.04)                            # neck
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.245, 1.14, -0.015), (0.03, 0.05, 0.03)), 0.02)   # ears
    return d
v, f = sdf_mesh(head_sdf, (-0.32, 0.8, -0.3), (0.32, 1.46, 0.32), 0.006)
face = mesh_from('head_skin', v, f, PAINT); relax(face, 4, 0.5); decimate(face, 0.3); relax(face, 2, 0.4); smooth(face)
def skin_paint(p, n):
    c = mix(SKIN, SKIN_SH, ss(0.2, -0.6, n.y) * 0.6 + ss(1.0, 0.86, p.y) * 0.3)
    for sx in (-1, 1):   # blush
        d = math.dist((p.x, p.y, p.z), (sx * 0.125, 1.075, 0.19)); c = mix(c, BLUSH, ss(0.075, 0.0, d) * 0.55)
    return c
vertex_colors(face, skin_paint); ol(face, 0.012)

def on_face(x, y, lift=0.0):
    """A point on the face surface in front of (x, y), with its outward normal."""
    p, n = sdf_surface(head_sdf, (x * 0.6, y, 0.0), (x, 0.0, 0.5), 0.6)
    return p + n * lift, n

EYE_Y, EYE_X = 1.15, 0.094
for side, sx in (('l', 1), ('r', -1)):
    c, n = on_face(sx * EYE_X, EYE_Y)
    axes = frame_from_normal(n.lerp(Vector((0, 0, 1)), 0.45))
    r_, u_, n_ = axes
    eye = pivot(f'eye_{side}', tuple(c), head)
    at = lambda dx, dy, dz: c + r_ * dx + u_ * dy + n_ * dz
    parts = [ellipsoid(f'eyewhite_{side}', at(0, 0, 0.003), (0.05, 0.064, 0.016), PAINT, 24, axes)]
    flat_color(parts[0], hexc('fdf9f3'))
    iris = ellipsoid(f'iris_{side}', at(0, -0.004, 0.009), (0.039, 0.049, 0.014), PAINT, 24, axes)
    vertex_colors(iris, lambda p, nn, cy=at(0, -0.004, 0).y: mix(hexc('4a2410'), hexc('b0703a'), ss(cy + 0.03, cy - 0.04, p.y)))
    pupil = ellipsoid(f'pupil_{side}', at(0, -0.006, 0.015), (0.02, 0.026, 0.01), PAINT, 16, axes); flat_color(pupil, hexc('1a0d08'))
    parts += [iris, pupil]
    shines = [ellipsoid(f'shine_{side}', at(-sx * 0.013, 0.02, 0.022), (0.013, 0.015, 0.005), SHINE, 12, axes),
              ellipsoid(f'shine2_{side}', at(sx * 0.014, -0.02, 0.021), (0.006, 0.006, 0.004), SHINE, 10, axes)]
    # thick upper lash line and three flicks at the outer corner
    lash = [at(math.cos(t) * 0.054, math.sin(t) * 0.066 + 0.002, 0.012) for t in np.linspace(math.pi * 0.98, math.pi * 0.02, 14)]
    lash_ob = tube(f'lash_{side}', lash, [0.004 + 0.005 * math.sin(i / 13 * math.pi) for i in range(14)], PAINT, 6)
    flicks = []
    for k in range(3):
        base = lash[1 + k] if sx < 0 else lash[-2 - k]
        tip = base + (r_ * sx * 0.018 + u_ * 0.012 * (1 + k * 0.3)) * (1 + 0.2 * k)   # out and up from the outer corner
        flicks.append(tube(f'flick_{side}{k}', [base, tip], [0.004, 0.0008], PAINT, 5))
    brow_c = c + u_ * 0.1 + n_ * 0.01
    brow = tube(f'brow_{side}', [brow_c + r_ * (dx * 0.05) + u_ * (0.012 * (1 - dx * dx)) for dx in np.linspace(-1, 1, 8)], [0.004, 0.006, 0.007, 0.007, 0.007, 0.006, 0.005, 0.003], PAINT, 5)
    for o in [lash_ob, brow] + flicks: flat_color(o, hexc('2e170c') if o is not brow else hexc('5b3219'))
    eye_mesh = join(parts + [lash_ob] + flicks, f'eyeparts_{side}')
    keep_parent(brow, head)   # brows stay put when the eye squashes to blink
    shine_mesh = join(shines, f'eyeshine_{side}')
    keep_parent(eye_mesh, eye); keep_parent(shine_mesh, eye)

nose_p, nose_n = on_face(0, 1.1)
nose = ellipsoid('nose', tuple(nose_p + nose_n * 0.004), (0.02, 0.015, 0.014), PAINT, 14, frame_from_normal(nose_n)); flat_color(nose, hexc('f4bca6'))
keep_parent(nose, head)
mouth_p, mouth_n = on_face(0, 1.045)
mouth = pivot('mouth', tuple(mouth_p), head)
r_, u_, n_ = frame_from_normal(mouth_n)
smile = tube('smile', [mouth_p + r_ * (x * 0.036) + u_ * (0.011 * x * x - 0.006) + n_ * 0.004 for x in np.linspace(-1, 1, 11)], [0.004, 0.006, 0.007, 0.008, 0.008, 0.008, 0.008, 0.008, 0.007, 0.006, 0.004], PAINT, 6)
flat_color(smile, hexc('a3324a')); keep_parent(smile, mouth)
keep_parent(face, head)

# ================= hair: a curly cap, spiral curls down her back, and a fringe =================
def hair_sdf(P):
    d = sd_ellipsoid(P, (0, 1.215, -0.035), (0.285, 0.28, 0.285))
    d = smin(d, sd_ellipsoid(P, (0, 1.1, -0.1), (0.29, 0.24, 0.25)), 0.08)            # fuller at the back
    cut = sd_ellipsoid(P, (0, 1.06, 0.24), (0.215, 0.24, 0.23))                       # the face opening
    d = np.maximum(d, -cut)
    d = np.maximum(d, -(P[..., 1] - 0.98))                                            # nothing below the ears
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    return d + 0.008 * np.sin(x * 55) * np.sin(y * 50) * np.sin(z * 55)              # curly texture
v, f = sdf_mesh(hair_sdf, (-0.36, 0.9, -0.38), (0.36, 1.54, 0.32), 0.007)
cap = mesh_from('hair_cap', v, f, PAINT); relax(cap, 3, 0.5); decimate(cap, 0.35); smooth(cap)
def hair_paint(p, n):
    c = mix(HAIR, HAIR_HI, ss(0.3, 0.95, n.y) * 0.7 + 0.15 * (0.5 + 0.5 * math.sin(p.x * 60 + p.y * 40)))
    return mix(c, HAIR_LO, ss(-0.1, -0.8, n.y) * 0.6)
vertex_colors(cap, hair_paint)

def curl(name, top, length, turn_r=0.034, tube_r=0.03, turns=None, drift=(0, 0, 0), phase=0.0):
    """A spiral ringlet hanging from `top`."""
    turns = turns or length / 0.075; n = int(turns * 14) + 2; pts, rad = [], []
    for i in range(n):
        t = i / (n - 1); a = phase + t * turns * math.tau
        axis = Vector(top) + Vector(drift) * t + Vector((0, -length * t, 0))
        pts.append(axis + Vector((math.cos(a), 0, math.sin(a))) * turn_r * (0.5 + 0.5 * t))
        rad.append(tube_r * (1 - 0.55 * t) + 0.004)
    ob = tube(name, pts, rad, PAINT, 8)
    tint = 0.9 + 0.2 * ((sum(map(ord, name)) * 37 % 100) / 100)
    vertex_colors(ob, lambda p, nn: tuple(min(1, ch * tint) for ch in hair_paint(p, nn)))
    return ob

curls = []
for i, deg in enumerate(np.linspace(62, 298, 17)):        # 0 deg = straight ahead; these go round the sides and back
    a = math.radians(deg); back = abs(math.cos(a / 1)) if abs(deg - 180) < 80 else 0
    rr = 0.25 + 0.03 * math.sin(i * 1.7)
    top = (math.sin(a) * rr, 1.08 - 0.03 * (i % 2), math.cos(a) * rr - 0.03)
    side = abs(math.sin(a)) > 0.8 and math.cos(a) > -0.2
    length = 0.36 if side else 0.5 + 0.08 * math.sin(i * 2.3)
    drift = (math.sin(a) * 0.1, 0, math.cos(a) * 0.08 - (0.05 if not side else 0))
    curls.append(curl(f'curl_{i}', top, length, 0.034 + 0.006 * (i % 3), 0.033, drift=drift, phase=i * 0.9))
for i, (x, y, z, dx) in enumerate([(-0.15, 1.34, 0.17, -0.05), (-0.07, 1.37, 0.2, -0.03), (0.02, 1.38, 0.21, 0.02), (0.1, 1.36, 0.19, 0.04), (0.17, 1.32, 0.15, 0.05)]):
    curls.append(curl(f'fringe_{i}', (x, y, z), 0.1, 0.02, 0.026, turns=1.1, drift=(dx, 0, 0.02), phase=i * 1.3))
hair = ol(join([cap] + curls, 'hair'), 0.008)
keep_parent(hair, head)

# ================= shoulders, arms and hands =================
torso = ellipsoid('shoulders', (0, 0.835, -0.005), (0.15, 0.06, 0.1), PAINT, 24); flat_color(torso, SKIN); keep_parent(torso, body)   # no outline: it would draw a ring round her neck
for side, sx, arm in (('l', 1, arm_l), ('r', -1, arm_r)):
    sh = Vector((sx * 0.15, 0.82, 0.0))
    a = tube(f'arm_{side}', [sh + Vector((sx * 0.005 * t, -0.24 * t, 0)) for t in np.linspace(0, 1, 6)], [0.032, 0.031, 0.029, 0.027, 0.026, 0.025], PAINT, 10)
    hand = ellipsoid(f'hand_{side}', tuple(sh + Vector((sx * 0.006, -0.265, 0.004))), (0.03, 0.036, 0.022), PAINT, 14)
    for o in (a, hand): flat_color(o, SKIN)
    keep_parent(ol(join([a, hand], f'armskin_{side}'), 0.009), arm)
for side, sx in (('l', 1), ('r', -1)):
    ft = pivot(f'foot_{side}', (sx * 0.075, 0.03, 0.12), body)
    shoe = ellipsoid(f'shoe_{side}', (sx * 0.075, 0.03, 0.12), (0.05, 0.035, 0.08), PAINT, 14); flat_color(shoe, hexc('241624')); keep_parent(shoe, ft)

# ================= the gowns =================
WAIST_Y, HEM_Y, WAIST_R, HEM_R = 0.62, 0.02, 0.125, 0.6
def under_r(v): return WAIST_R + (HEM_R - WAIST_R) * (1 - (1 - v) ** 2.1)
def under_pt(u, v, folds=14, fold_amt=0.035, out=0.0):
    th = u * math.tau; r = under_r(v) * (1 + fold_amt * v ** 1.4 * math.sin(folds * th)) + out
    y = WAIST_Y - (WAIST_Y - HEM_Y) * v + 0.012 * v * math.sin(folds * th)
    return Vector((math.sin(th) * r, y, math.cos(th) * r))
def under_normal(u, v):
    e = 1e-3; p = under_pt(u, v); du = under_pt(u + e, v) - p; dv = under_pt(u, min(1, v + e)) - p
    return dv.cross(du).normalized() if dv.cross(du).dot(Vector((p.x, 0, p.z))) > 0 else du.cross(dv).normalized()
def fold_shade(p, strength=0.1):
    th = math.atan2(p.x, p.z); return 1 + strength * math.sin(14 * th + 0.6)   # painted light and shade on the folds
def gown_paint(top, bottom, dark_hem=0.25):
    def f(p, n):
        v = (WAIST_Y - p.y) / (WAIST_Y - HEM_Y); c = mix(top, bottom, ss(0, 1, v)); k = fold_shade(p) * (1 - dark_hem * ss(0.75, 1, v)) * (0.92 + 0.12 * ss(-0.3, 0.8, n.y))
        return tuple(min(1, ch * k) for ch in c)
    return f

OUTFITS = [
    dict(name='sunrise', under=('ffe28a', 'e9a42c'), over=('fff0b0', 'f2bd4e'), top=hexc('f0b43a'), trim=hexc('241624'), lace=True, gem=hexc('ff5a8a'),
         hem=lambda th: 0.23 + 0.11 * (0.5 + 0.5 * math.cos(8 * th)) ** 3),
    dict(name='rose', under=('d8264a', '7a0c26'), over=('f05a78', 'c21848'), top=hexc('b0183a'), trim=hexc('1c0f16'), gem=hexc('e8385a'),
         hem=lambda th: 0.26 + 0.07 * abs(math.cos(5 * th))),
    dict(name='twilight', under=('6a4ac8', '22145a'), over=('8a64e0', '4a2a9a'), top=hexc('5a36a8'), trim=hexc('ffd96a'), gem=hexc('9a6aff'),
         hem=lambda th: 0.25 + 0.05 * math.cos(6 * th)),
    dict(name='darkfairy', under=('3a1a4e', '0c0814'), over=('4a1a6a', '1c0e28'), top=hexc('241432'), trim=hexc('5aff9a'), glowtrim=True, gem=hexc('5aff9a'),
         hem=lambda th: 0.2 + 0.09 * abs(((6 * th / math.pi) % 2) - 1)),   # jagged, tattered points
]

def outfit(k, o):
    grp = pivot(f'outfit_{k}', (0, 0, 0), body); paint_parts, glow_parts = [], []
    under = grid(f'under_{k}', 112, 26, under_pt, PAINT, cap_start=True, cap_end=True)
    vertex_colors(under, gown_paint(hexc(o['under'][0]), hexc(o['under'][1]))); paint_parts.append(ol(under, 0.016))
    # the overskirt: draped from the waist down to a shaped hem
    def over_pt(u, v):
        th = u * math.tau; y_hem = o['hem'](th); y = WAIST_Y - (WAIST_Y - y_hem) * v
        vu = (WAIST_Y - y) / (WAIST_Y - HEM_Y)
        r = under_r(vu) * (1 + 0.035 * vu ** 1.4 * math.sin(14 * th)) + 0.022 + 0.02 * math.sin(v * math.pi) * (0.5 + 0.5 * math.cos(8 * th))
        return Vector((math.sin(th) * r, y, math.cos(th) * r))
    over = grid(f'over_{k}', 112, 16, over_pt, PAINT); solidify(over, 0.01)
    vertex_colors(over, gown_paint(hexc(o['over'][0]), hexc(o['over'][1]), 0.1)); paint_parts.append(ol(over, 0.012))
    # hem trim: scalloped lace, dark thorns, gold piping or glowing green
    hem_pts = [under_pt(i / 160, 1.0, out=0.006) + Vector((0, 0.012, 0)) for i in range(160)]
    hem_r = [0.012 + (0.012 * abs(math.sin(i / 160 * math.tau * 40)) if o.get('lace') else 0.006) for i in range(160)]
    trim = tube(f'trim_{k}', hem_pts, hem_r, GLOW if o.get('glowtrim') else PAINT, 8, closed=True); flat_color(trim, o['trim'])
    (glow_parts if o.get('glowtrim') else paint_parts).append(trim)
    over_edge = tube(f'overedge_{k}', [over_pt(i / 160, 1.0) + Vector((0, 0.004, 0)) for i in range(160)], 0.007, GLOW if o.get('glowtrim') else PAINT, 6, closed=True)
    flat_color(over_edge, o['trim'] if k in (2, 3) else tuple(ch * 0.8 for ch in o['top'])); (glow_parts if k == 3 else paint_parts).append(over_edge)
    # bodice with a little sweetheart dip, a sash and a bow at the back
    def bodice_pt(u, v):
        th = u * math.tau; y_top = 0.845 - 0.022 * max(0.0, math.cos(th)) ** 10
        y = WAIST_Y - 0.01 + (y_top - WAIST_Y + 0.01) * v; r = 0.122 + 0.03 * math.sin(v * math.pi * 0.8) * (0.8 + 0.2 * math.cos(th)) + 0.012 * v
        return Vector((math.sin(th) * r * 1.05, y, math.cos(th) * r * 0.92))
    bod = grid(f'bodice_{k}', 48, 10, bodice_pt, PAINT); solidify(bod, 0.008)
    vertex_colors(bod, lambda p, n, top=o['top']: tuple(min(1, ch * (0.9 + 0.15 * ss(-0.2, 0.9, n.y))) for ch in top)); paint_parts.append(ol(bod, 0.01))
    sash = tube(f'sash_{k}', [Vector((math.sin(a) * 0.135, WAIST_Y + 0.005, math.cos(a) * 0.125)) for a in np.linspace(0, math.tau, 40, endpoint=False)], 0.017, PAINT, 8, closed=True)
    bow = [tube(f'bowloop_{k}{s}', [Vector((s * (0.02 + 0.07 * math.sin(t)), WAIST_Y + 0.02 + 0.045 * math.sin(2 * t) * 0.5, -0.14 - 0.02 * math.sin(t))) for t in np.linspace(0, math.pi, 12)], 0.018, PAINT, 8) for s in (-1, 1)]
    tails = [tube(f'bowtail_{k}{s}', [Vector((s * (0.015 + 0.05 * t), WAIST_Y - 0.2 * t, -0.15 - 0.05 * t)) for t in np.linspace(0, 1, 6)], [0.016, 0.015, 0.014, 0.013, 0.012, 0.01], PAINT, 6) for s in (-1, 1)]
    accent = o['trim'] if k in (0, 1) else tuple(ch * 0.75 for ch in o['top'])
    for part in [sash] + bow + tails: flat_color(part, accent if k != 3 else hexc('4a1a6a'))
    paint_parts += [sash] + bow + tails
    # outfit details
    if o['name'] == 'rose':
        rc = Vector((0.1, WAIST_Y - 0.01, 0.13)); petals = []
        for i in range(14):
            a = i * 2.4; r = 0.012 + 0.0035 * i; tilt = 0.4 + i * 0.05
            n = Vector((math.sin(a) * tilt, 1, math.cos(a) * tilt)).normalized()
            petals.append(ellipsoid(f'petal_{i}', tuple(rc + Vector((math.sin(a), 0, math.cos(a))) * r + Vector((0, 0.012 - i * 0.0012, 0))), (0.022 + i * 0.0014, 0.018 + i * 0.001, 0.006), PAINT, 12, frame_from_normal(Vector((math.sin(a), 0.2, math.cos(a))))))
            flat_color(petals[-1], mix(hexc('7a0c26'), hexc('ff5a78'), i / 14))
        leaves = [ellipsoid(f'leaf_{s}', tuple(rc + Vector((s * 0.05, -0.012, -0.01))), (0.035, 0.012, 0.018), PAINT, 12) for s in (-1, 1)]
        for lf in leaves: flat_color(lf, hexc('2e6a2e'))
        paint_parts += petals + leaves
        for vi in range(4):   # black thorn vines winding down the skirt
            th0 = vi / 4 * math.tau + 0.3; pts, thorns = [], []
            for t in np.linspace(0.08, 0.98, 36):
                u = (th0 + 2.3 * t) / math.tau; pts.append(under_pt(u % 1, t, out=0.028))
            vine = tube(f'vine_{vi}', pts, 0.008, PAINT, 6); flat_color(vine, hexc('1c0f16')); paint_parts.append(vine)
            for j in range(3, 36, 4):
                u = ((th0 + 2.3 * np.linspace(0.08, 0.98, 36)[j]) / math.tau) % 1; nrm = under_normal(u, np.linspace(0.08, 0.98, 36)[j])
                th = tube(f'thorn_{vi}_{j}', [pts[j], pts[j] + nrm * 0.03 + Vector((0, 0.012, 0))], [0.007, 0.0008], PAINT, 5); flat_color(th, hexc('1c0f16')); paint_parts.append(th)
    if o['name'] == 'twilight':   # gold star sequins scattered over the skirt
        rng = np.random.default_rng(7)
        for i in range(70):
            u, v = rng.random(), 0.12 + 0.85 * rng.random(); p = under_pt(u, v, out=0.004); n = under_normal(u, v)
            r_, u_, n_ = frame_from_normal(n); s = 0.012 + 0.008 * rng.random(); bm = bmesh.new(); top, bot = [], []
            for kk in range(10):
                a = kk / 10 * math.tau + math.pi / 2; rr = s if kk % 2 == 0 else s * 0.45
                q = p + (r_ * math.cos(a) + u_ * math.sin(a)) * rr; top.append(bm.verts.new(g2b(q + n_ * 0.004))); bot.append(bm.verts.new(g2b(q)))
            bm.faces.new(top); bm.faces.new(list(reversed(bot)))
            for kk in range(10): bm.faces.new((bot[kk], bot[(kk + 1) % 10], top[(kk + 1) % 10], top[kk]))
            st = obj_from_bm(f'star_{i}', bm, PAINT); flat_color(st, hexc('ffd96a')); paint_parts.append(st)
    if o['name'] == 'darkfairy':   # a high spiky collar fanning out behind her neck
        for i in range(7):
            a = math.radians(-70 + i * 23.3); base = Vector((math.sin(a) * 0.12, 0.83, -0.05 + math.cos(a) * 0.02 - 0.04))
            tip = base + Vector((math.sin(a) * 0.12, 0.2 - abs(i - 3) * 0.03, -0.1))
            sp = tube(f'spike_{i}', [base, base.lerp(tip, 0.5) + Vector((0, 0, -0.02)), tip], [0.035, 0.02, 0.002], PAINT, 6)
            flat_color(sp, hexc('1c0e28') if i % 2 else hexc('4a1a6a')); paint_parts.append(sp)
    body_mesh = join(paint_parts, f'gown_{k}'); ol(body_mesh, 0.012)
    keep_parent(body_mesh, grp)
    if glow_parts: keep_parent(join(glow_parts, f'gownglow_{k}'), grp)
    # puff sleeves
    for side, sx, arm in (('l', 1, arm_l), ('r', -1, arm_r)):
        sg = pivot(f'sleeve_{side}_{k}', (sx * 0.15, 0.82, 0), arm)
        puff = ellipsoid(f'puff_{side}{k}', (sx * 0.155, 0.805, 0), (0.07, 0.058, 0.066), PAINT, 18)
        band = tube(f'band_{side}{k}', [Vector((sx * 0.155 + math.sin(a) * 0.045, 0.755, math.cos(a) * 0.045)) for a in np.linspace(0, math.tau, 16, endpoint=False)], 0.01, PAINT, 6, closed=True)
        vertex_colors(puff, lambda p, n, top=o['top']: tuple(min(1, ch * (0.88 + 0.2 * ss(-0.2, 0.9, n.y) + 0.06 * math.sin(p.x * 120))) for ch in top))
        flat_color(band, o['trim'] if k != 3 else hexc('5aff9a'))
        keep_parent(ol(join([puff, band], f'sleeve_mesh_{side}{k}'), 0.009), sg)
    # headpiece
    crown = pivot(f'crown_{k}', (0, 1.44, 0.02), head); cparts, gparts = [], []
    if k < 3:
        band_pts = [Vector((math.sin(a) * 0.2, 1.41 + 0.02 * math.cos(a), math.cos(a) * 0.12 + 0.03)) for a in np.linspace(-1.2, 1.2, 16)]
        cparts.append(tube(f'tiara_{k}', band_pts, 0.012, PAINT, 6))
        for j, a in enumerate((-0.6, 0, 0.6)):
            base = Vector((math.sin(a) * 0.2, 1.43, math.cos(a) * 0.12 + 0.03)); h = 0.1 if j == 1 else 0.065
            cparts.append(tube(f'tpoint_{k}{j}', [base, base + Vector((0, h, 0.005))], [0.018, 0.002], PAINT, 6))
        for part in cparts: flat_color(part, hexc('f2c14e'))
        gem = ellipsoid(f'gem_{k}', (0, 1.455, 0.16), (0.022, 0.026, 0.012), GLOW, 12); flat_color(gem, o['gem']); gparts.append(gem)
        if o['name'] == 'twilight':
            moon = tube('moon', [Vector((math.cos(a) * 0.03, 1.56 + math.sin(a) * 0.03, 0.15)) for a in np.linspace(-1.2, 2.6, 12)], [0.004, 0.008, 0.01, 0.011, 0.011, 0.011, 0.011, 0.011, 0.01, 0.008, 0.005, 0.002], PAINT, 6)
            flat_color(moon, hexc('ffe9a0')); cparts.append(moon)
    else:
        for sx in (-1, 1):   # curling dark-fairy horns
            pts = [Vector((sx * (0.13 + 0.08 * t + 0.03 * math.sin(t * 3)), 1.38 + 0.22 * math.sin(t * 1.4), 0.02 - 0.14 * t * t)) for t in np.linspace(0, 1, 14)]
            hn = tube(f'horn_{sx}', pts, [0.04 * (1 - t) + 0.004 for t in np.linspace(0, 1, 14)], PAINT, 10)
            vertex_colors(hn, lambda p, n: mix(hexc('2a1438'), hexc('6a3a8a'), ss(1.4, 1.6, p.y))); cparts.append(hn)
        gem = ellipsoid('gem_3', (0, 1.4, 0.2), (0.022, 0.022, 0.012), GLOW, 12); flat_color(gem, hexc('5aff9a')); gparts.append(gem)
    keep_parent(ol(join(cparts, f'crown_mesh_{k}'), 0.008), crown)
    keep_parent(join(gparts, f'crown_glow_{k}'), crown)

for k, o in enumerate(OUTFITS): outfit(k, o)

for ob in bpy.context.scene.objects:   # tidy degenerate faces left by joins and tube caps
    if ob.type == 'MESH': ob.data.validate(clean_customdata=False)
os.makedirs(OUT, exist_ok=True)
bpy.context.view_layer.update()
export(os.path.join(OUT, 'clementine.glb'))
tris = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH')
print('exported clementine.glb, triangles (all four outfits):', tris)

if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    import re
    GROUP = re.compile(r'^(outfit|crown|sleeve_[lr])_(\d)$')
    for k in range(4):
        for ob in bpy.context.scene.objects:
            if ob.type != 'MESH': continue
            chain, a = [], ob
            while a: chain.append(a); a = a.parent
            groups = [GROUP.match(x.name) for x in chain]
            ob.hide_render = any(m and int(m.group(2)) != k for m in groups)
        preview(out.replace('.png', f'-{k}.png'), target=(0, 0.72, 0), dist=3.0, yaw=28, pitch=8, size=560)
    preview(out.replace('.png', '-face.png'), target=(0, 1.18, 0.05), dist=0.95, yaw=12, pitch=4, size=560)
