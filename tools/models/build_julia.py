# Queen Julia, in the Mario Kart / Princess Peach style (think Pauline): tall and slim, long glossy black hair with
# a side-swept fringe, painted almond eyes with a winged liner, red lips, a rainbow sequined mermaid gown with long
# rainbow sleeves, a gold neckline and a gold queen-bee brooch, gold hoops, a gold crown, and a golden microphone for singing (hidden until she sings).
# Node pivots match the game's human rig: body > head (eye_l, eye_r, mouth), arm_l, arm_r (mic), foot_l, foot_r.
# Materials: "paint" (vertex colours), "gold", "eye_decal". Output: assets/models/julia.glb
# Run: python tools/models/build_julia.py [--preview out.png]
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from face import eye_texture, decal_material, face_decal

reset()
PAINT = material('paint', (0.8, 0.8, 0.8), vcol=True); PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45
GOLD = material('gold', hexc('f2c14e')); GOLD.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0.7; GOLD.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.3
SKIN, SKIN_SH, BLUSH = hexc('f7d6bd'), hexc('e6b69c'), hexc('f2a3a0')
HAIR, HAIR_HI = hexc('17121a'), hexc('4a4460')
RED, RED_DK, RED_HI = hexc('b80a20'), hexc('6a0414'), hexc('e02a3c')
def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

body = pivot('body', (0, 0, 0))
head = pivot('head', (0, 1.42, 0), body)
arm_l, arm_r = pivot('arm_l', (0.155, 1.3, 0.0), body), pivot('arm_r', (-0.155, 1.3, 0.0), body)

# ================= the mermaid gown =================
PROFILE = [(0.0, 0.47), (0.08, 0.4), (0.2, 0.28), (0.34, 0.19), (0.5, 0.165), (0.72, 0.19), (0.9, 0.195), (1.03, 0.14), (1.12, 0.14), (1.2, 0.15)]
def gown_r(y):
    for (y0, r0), (y1, r1) in zip(PROFILE, PROFILE[1:]):
        if y <= y1: t = (y - y0) / (y1 - y0); t = t * t * (3 - 2 * t); return r0 + (r1 - r0) * t
    return PROFILE[-1][1]
def gown_pt(u, v):
    th = u * math.tau; y_top = 1.275 - 0.03 * max(0.0, math.cos(th)) ** 8 + 0.012 * math.cos(2 * th) * max(0.0, math.cos(th))
    y = y_top - (y_top - 0.0) * v
    flare = ss(0.42, 0.05, y); r = gown_r(y) * (1 + 0.08 * flare * math.sin(10 * th))
    kz = 0.8 + 0.2 * flare
    return Vector((math.sin(th) * r, y, math.cos(th) * r * kz))
gown = grid('gown', 120, 60, gown_pt, PAINT, cap_start=False, cap_end=True); solidify(gown, 0.008)
# rainbow sequins (Sam's painting): broad bands of red, orange, gold, green, blue, violet and pink that spiral down
# the skirt, with every sequin a little lighter or darker and a scattering of bright glints
RAINBOW = [hexc(h) for h in ('e0182c', 'ff6a14', 'ffbe1a', '2fae4a', '1e6fdc', '6a34d0', 'e0359a')]
def rainbow(s):
    s = (s % 1.0) * len(RAINBOW); i = int(s); t = ss(0.25, 0.75, s - i)
    return mix(RAINBOW[i], RAINBOW[(i + 1) % len(RAINBOW)], t)
def sequins(c, p):   # a random-looking but fixed value per point, so shared vertices stay shared (smaller file)
    h = math.sin(p.x * 12.9898 + p.y * 78.233 + p.z * 37.719) * 43758.5453; h -= math.floor(h)
    c = tuple(ch * (0.82 + 0.3 * h) for ch in c)
    if h > 0.95: c = mix(c, hexc('fff2c0'), 0.55)         # glints
    return c
def gown_paint(p, n):
    th = math.atan2(p.x, p.z)
    c = rainbow(th / math.tau * 1.4 + p.y * 0.9)
    c = mix(c, tuple(ch * 0.55 for ch in c), ss(0.4, 0.0, p.y) * 0.4)   # a little deeper towards the hem
    return sequins(c, p)
vertex_colors(gown, gown_paint)
hem = tube('hem', [gown_pt(i / 140, 1.0) + Vector((0, 0.012, 0)) for i in range(140)], 0.012, PAINT, 6, closed=True); flat_color(hem, hexc('a8761a'))
top_edge = tube('topedge', [gown_pt(i / 90, 0.0) for i in range(90)], 0.007, PAINT, 6, closed=True); flat_color(top_edge, hexc('e8b23c'))   # gold neckline
# the queen-bee brooch at her waist
bee = [ellipsoid('bee_body', (0, 1.06, 0.118), (0.02, 0.026, 0.013), GOLD, 16)]
for i, y in enumerate((1.052, 1.068)):
    s = tube(f'bee_stripe{i}', [Vector((math.sin(a) * 0.021, y, 0.118 + math.cos(a) * 0.014)) for a in np.linspace(-1.4, 1.4, 9)], 0.0035, PAINT, 5); flat_color(s, hexc('1a1418')); bee.append(s)
for sx in (-1, 1):
    w = ellipsoid(f'bee_wing{sx}', (sx * 0.022, 1.078, 0.122), (0.017, 0.011, 0.004), PAINT, 12); flat_color(w, hexc('fff4e0')); bee.append(w)
# the gown itself is its own mesh ("gown_dress", with the sleeves "armskin_l"/"armskin_r"), so the game can repaint it
# for the dresses Julia borrows from Clementine's wardrobe; the gold trims and the brooch stay as they are
gown.name = 'gown_dress'; keep_parent(gown, body)
keep_parent(join([hem, top_edge] + bee[1:], 'gown_trim'), body); keep_parent(bee[0], body)

# ================= shoulders and neck =================
def torso_sdf(P):
    d = sd_capsule(P, (-0.13, 1.285, -0.01), (0.13, 1.285, -0.01), 0.048)
    d = smin(d, sd_ellipsoid(P, (0, 1.2, 0.0), (0.135, 0.1, 0.085)), 0.05)
    return smin(d, sd_capsule(P, (0, 1.28, -0.01), (0, 1.47, -0.015), 0.038), 0.04)
v, f = sdf_mesh(torso_sdf, (-0.22, 1.08, -0.12), (0.22, 1.5, 0.12), 0.005)
torso = mesh_from('torso', v, f, PAINT); relax(torso, 3, 0.5); decimate(torso, 0.35); smooth(torso)
vertex_colors(torso, lambda p, n: mix(SKIN, SKIN_SH, ss(0.3, -0.6, n.y) * 0.4)); keep_parent(torso, body)

# ================= head and face =================
def head_sdf(P):
    d = sd_ellipsoid(P, (0, 1.6, -0.01), (0.15, 0.165, 0.152))
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.055, 1.53, 0.058), (0.075, 0.066, 0.078)), 0.06)
    d = smin(d, sd_ellipsoid(P, (0, 1.49, 0.05), (0.062, 0.058, 0.075)), 0.05)
    d = smin(d, sd_ellipsoid(P, (0, 1.458, 0.082), (0.028, 0.026, 0.028)), 0.03)
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.148, 1.565, -0.01), (0.018, 0.03, 0.02)), 0.015)
    return d
def surf(x, y):
    p, n = sdf_surface(head_sdf, (x * 0.5, y, 0.0), (x, 0.0, 0.3), 0.4); return Vector(p), Vector(n)
NOSE_P, NOSE_N = surf(0, 1.525)
def head_sdf2(P): return smin(head_sdf(P), sd_ellipsoid(P, tuple(NOSE_P - NOSE_N * 0.003), (0.011, 0.012, 0.011)), 0.012)
v, f = sdf_mesh(head_sdf2, (-0.2, 1.4, -0.2), (0.2, 1.8, 0.2), 0.0035)
face = mesh_from('head_skin', v, f, PAINT); relax(face, 4, 0.5); decimate(face, 0.3); relax(face, 2, 0.35); smooth(face)
EYES = [(sx, *surf(sx * 0.056, 1.574)) for sx in (-1, 1)]
def skin_paint(p, n):
    c = mix(SKIN, SKIN_SH, ss(0.3, -0.7, n.y) * 0.4)
    for sx, e, en in EYES:
        d = math.dist((p.x, p.y, p.z), (e.x * 1.25, e.y - 0.05, e.z)); c = mix(c, BLUSH, ss(0.04, 0.005, d) * 0.45)
    return c
vertex_colors(face, skin_paint)
EXT = (0.064, 0.045, 0.09)
EYE_MAT = decal_material('eye_decal', eye_texture('julia_eye', dict(ext=EXT, rx=0.031, ry=0.029, almond=0.7, iris=(0.02, 0.025),
    iris_cols=('8a5a34', '4a2a14', '1e0e06'), lash='140a08', brow='1c1418', brow_y=0.05, brow_w=0.004, wing=0.026, lash_weight=0.16)))
for sx, c, n in EYES:
    side = 'l' if sx > 0 else 'r'
    eye = pivot(f'eye_{side}', tuple(c), head)
    keep_parent(face_decal(f'eyedecal_{side}', face, c, n, sx, EYE_MAT, EXT), eye)
mouth_p, mouth_n = surf(0, 1.483)
mouth = pivot('mouth', tuple(mouth_p), head)
r_, u_, n_ = frame_from_normal(mouth_n)
upper = tube('lip_top', [mouth_p + r_ * (x * 0.022) + u_ * (0.006 * x * x + 0.0012 * math.cos(x * 3.14) ) + n_ * 0.003 for x in np.linspace(-1, 1, 15)],
             [0.0012, 0.0018, 0.0024, 0.003, 0.0034, 0.0032, 0.0028, 0.0026, 0.0028, 0.0032, 0.0034, 0.003, 0.0024, 0.0018, 0.0012], PAINT, 6)   # a knowing smile
lower = tube('lip_low', [mouth_p + r_ * (x * 0.016) + u_ * (0.004 * x * x - 0.0048) + n_ * 0.0025 for x in np.linspace(-1, 1, 11)],
             [0.0012, 0.002, 0.0028, 0.0034, 0.0037, 0.0038, 0.0037, 0.0034, 0.0028, 0.002, 0.0012], PAINT, 6)
for o in (upper, lower): flat_color(o, hexc('c8102e'))
keep_parent(join([upper, lower], 'lips'), mouth)
keep_parent(face, head)

# ================= hair: long, straight and glossy, with a side-swept fringe =================
def hair_sdf(P):
    y, z = P[..., 1], P[..., 2]
    thick = 0.012 + 0.022 * np.clip((0.08 - z) / 0.22, 0, 1) + 0.012 * np.clip((y - 1.66) / 0.1, 0, 1)
    d = sd_ellipsoid(P, (0, 1.6, -0.01), (0.15, 0.165, 0.152)) - thick
    d = np.maximum(d, -sd_ellipsoid(P, (0, 1.535, 0.135), (0.118, 0.14, 0.12)))                     # face opening
    d = smin(d, sd_capsule(P, (0.03, 1.745, 0.1), (-0.08, 1.69, 0.145), 0.03), 0.03)                  # side-swept fringe
    d = smin(d, sd_capsule(P, (-0.08, 1.69, 0.145), (-0.135, 1.6, 0.11), 0.026), 0.03)
    for x in np.linspace(-0.12, 0.12, 6):                                                              # the long sheet down her back
        d = smin(d, sd_capsule(P, (x * 1.1, 1.6, -0.1), (x * 1.25, 0.98 + 0.03 * math.cos(x * 30), -0.13), 0.045), 0.04)
    for sx in (-1, 1):                                                                                  # locks over her shoulders
        d = smin(d, sd_capsule(P, (sx * 0.14, 1.6, 0.01), (sx * 0.17, 1.12, 0.05), 0.036), 0.04)
    return d
v, f = sdf_mesh(hair_sdf, (-0.26, 0.9, -0.24), (0.26, 1.82, 0.22), 0.0045)
hair = mesh_from('hair', v, f, PAINT); relax(hair, 5, 0.5); decimate(hair, 0.3); relax(hair, 2, 0.4); smooth(hair)
def hair_paint(p, n):
    th = math.atan2(p.x, p.z)
    band = ss(0.035, 0.0, abs(p.y - (1.715 + 0.02 * math.cos(th * 2)))) * ss(0.2, 0.6, n.y + 0.3)
    streak = 0.06 * (0.5 + 0.5 * math.sin(th * 26 + p.y * 8))
    return mix(mix(HAIR, HAIR_HI, band * 0.8 + streak), (0.05, 0.04, 0.06), ss(0.0, -0.8, n.y) * 0.5)
vertex_colors(hair, hair_paint); keep_parent(hair, head)

# ================= crown and hoops =================
crown_parts = [tube('crown_band', [Vector((math.sin(a) * 0.095, 1.765 + 0.006 * math.cos(a), math.cos(a) * 0.085 - 0.01)) for a in np.linspace(0, math.tau, 40, endpoint=False)], 0.009, GOLD, 8, closed=True)]
for i in range(7):
    a = i / 7 * math.tau; base = Vector((math.sin(a) * 0.095, 1.77, math.cos(a) * 0.085 - 0.01)); h = 0.06 if i == 0 else 0.045
    crown_parts.append(tube(f'crown_pt{i}', [base, base + Vector((math.sin(a) * 0.01, h, math.cos(a) * 0.008))], [0.016, 0.002], GOLD, 6))
crown = join(crown_parts, 'crown'); keep_parent(crown, head)
gems = [ellipsoid('crown_gem', (0, 1.785, 0.078), (0.013, 0.016, 0.007), PAINT, 12)]
for sx in (-1, 1): gems.append(ellipsoid(f'crown_gem{sx}', (sx * 0.068, 1.78, 0.052), (0.008, 0.01, 0.005), PAINT, 10))
for gm in gems: flat_color(gm, hexc('e0183a'))
keep_parent(join(gems, 'gems'), head)
hoops = [tube(f'hoop{sx}', [Vector((sx * 0.152, 1.525 + math.cos(a) * 0.026, 0.0 + math.sin(a) * 0.026)) for a in np.linspace(0, math.tau, 24, endpoint=False)], 0.0035, GOLD, 6, closed=True) for sx in (-1, 1)]
keep_parent(join(hoops, 'hoops'), head)

# ================= arms, hands and the microphone =================
for side, sx, arm in (('l', 1, arm_l), ('r', -1, arm_r)):
    sh = np.array([sx * 0.155, 1.3, 0.0])
    def arm_sdf(P, sh=sh, sx=sx):
        el = sh + np.array([sx * 0.02, -0.2, 0.01]); wr = sh + np.array([sx * 0.024, -0.37, 0.024])
        d = smin(sd_capsule(P, sh, el, 0.029), sd_capsule(P, el, wr, 0.022), 0.02)
        d = smin(d, sd_ellipsoid(P, tuple(wr + np.array([0, -0.035, 0.005])), (0.022, 0.036, 0.013)), 0.012)
        return smin(d, sd_ellipsoid(P, tuple(wr + np.array([-sx * 0.017, -0.022, 0.012])), (0.008, 0.016, 0.008)), 0.006)
    v, f = sdf_mesh(arm_sdf, sh + np.array([-0.06, -0.46, -0.05]), sh + np.array([0.06, 0.05, 0.08]), 0.004)
    a = mesh_from(f'armskin_{side}', v, f, PAINT); relax(a, 3, 0.5); decimate(a, 0.3); smooth(a)
    wr = Vector(sh) + Vector((sx * 0.024, -0.35, 0.024))
    def sleeve_paint(p, n, wy=wr.y, sx=sx):   # long rainbow sleeves down to the gold bangle, then her hand
        if p.y < wy - 0.004: return SKIN
        return sequins(rainbow((1.3 - p.y) * 2.2 + (0.3 if sx > 0 else 0.75) + math.atan2(p.x - sh[0], p.z) * 0.05), p)
    vertex_colors(a, sleeve_paint)
    bangle = tube(f'bangle_{side}', [wr + Vector((math.cos(t) * 0.026, 0, math.sin(t) * 0.026)) for t in np.linspace(0, math.tau, 20, endpoint=False)], 0.005, GOLD, 6, closed=True)
    keep_parent(a, arm); keep_parent(bangle, arm)
hand = Vector((-0.179, 0.895, 0.03))
mic = pivot('mic', tuple(hand), arm_r)
handle = tube('mic_handle', [hand + Vector((0, -0.04, -0.01)), hand + Vector((0, 0.07, 0.03))], [0.011, 0.014], PAINT, 10); flat_color(handle, hexc('2a2230'))
mhead = ellipsoid('mic_head', tuple(hand + Vector((0, 0.1, 0.04))), (0.026, 0.028, 0.026), GOLD, 16)
keep_parent(handle, mic); keep_parent(mhead, mic)
for side, sx in (('l', 1), ('r', -1)):
    ft = pivot(f'foot_{side}', (sx * 0.07, 0.03, 0.14), body)
    shoe = ellipsoid(f'shoe_{side}', (sx * 0.07, 0.03, 0.14), (0.045, 0.03, 0.08), PAINT, 14); flat_color(shoe, RED_DK); keep_parent(shoe, ft)

for ob in bpy.context.scene.objects:
    if ob.type == 'MESH': ob.data.validate(clean_customdata=False)
os.makedirs(OUT, exist_ok=True)
bpy.context.view_layer.update()
head.scale = (1.1, 1.1, 1.1)   # a slightly bigger head, Nintendo proportions (everything on the head scales with it)
bpy.context.view_layer.update()
export(os.path.join(OUT, 'julia.glb'))
print('exported julia.glb, triangles:', sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))
if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    preview(out.replace('.png', '-full.png'), target=(0, 0.95, 0), dist=4.2, yaw=25, pitch=6, size=560)
    preview(out.replace('.png', '-face.png'), target=(0, 1.6, 0.03), dist=0.75, yaw=18, pitch=3, size=480)
    preview(out.replace('.png', '-front.png'), target=(0, 1.6, 0.03), dist=0.75, yaw=0, pitch=2, size=480)
