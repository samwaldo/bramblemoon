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
PAINT.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45   # soft Nintendo-style sheen
SKIN, SKIN_SH, BLUSH = hexc('ffdcc8'), hexc('f3bfa6'), hexc('ff9aa6')
HAIR, HAIR_HI, HAIR_LO = hexc('6a3a1c'), hexc('a26a3e'), hexc('3f2010')
def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def ol(ob, th): ob['ol'] = th; return ob   # outline thickness, read by the game from glTF extras

body = pivot('body', (0, 0, 0))
HEAD_Y = 0.92
head = pivot('head', (0, HEAD_Y, 0), body)
arm_l, arm_r = pivot('arm_l', (0.15, 0.82, 0.0), body), pivot('arm_r', (-0.15, 0.82, 0.0), body)
HC = np.array([0, 1.18, -0.01])   # head centre

# ================= head and face, Nintendo style =================
# A smooth, round doll-like face (Baby Peach proportions) with the eyes PAINTED on as a texture decal,
# the way Nintendo faces work, rather than sculpted eyeballs and lids.
def head_sdf(P):
    d = sd_ellipsoid(P, (0, 1.2, -0.02), (0.25, 0.245, 0.24))                                   # big round cranium
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.085, 1.075, 0.07), (0.125, 0.105, 0.125)), 0.09)   # full baby cheeks
    d = smin(d, sd_ellipsoid(P, (0, 1.035, 0.06), (0.1, 0.075, 0.11)), 0.08)                     # soft jaw
    d = smin(d, sd_capsule(P, (0, 0.84, -0.02), (0, 1.0, -0.03), 0.045), 0.05)                   # neck
    for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.24, 1.12, -0.03), (0.026, 0.045, 0.03)), 0.025)   # ears
    return d
def surf(x, y):
    p, n = sdf_surface(head_sdf, (x * 0.5, y, 0.0), (x, 0.0, 0.35), 0.6); return Vector(p), Vector(n)
NOSE_P, NOSE_N = surf(0, 1.075)
def head_sdf2(P): return smin(head_sdf(P), sd_ellipsoid(P, tuple(NOSE_P - NOSE_N * 0.004), (0.017, 0.013, 0.014)), 0.018)   # tiny button nose
v, f = sdf_mesh(head_sdf2, (-0.3, 0.8, -0.3), (0.3, 1.47, 0.3), 0.005)
face = mesh_from('head_skin', v, f, PAINT); relax(face, 4, 0.5); decimate(face, 0.35); relax(face, 2, 0.35); smooth(face)
EYE_Y, EYE_X = 1.118, 0.088
EYES = [(sx, *surf(sx * EYE_X, EYE_Y)) for sx in (-1, 1)]
def skin_paint(p, n):
    c = mix(SKIN, SKIN_SH, ss(0.3, -0.7, n.y) * 0.4)
    for sx, e, en in EYES:   # rosy round cheeks
        d = math.dist((p.x, p.y, p.z), (e.x * 1.22, e.y - 0.07, e.z + 0.01)); c = mix(c, BLUSH, ss(0.065, 0.01, d) * 0.55)
    return c
vertex_colors(face, skin_paint)

# ---- the painted eyes: a texture drawn here, on a thin decal shell cut from the face around each eye ----
EW, EB, ET = 0.082, 0.075, 0.13          # decal half-width, extent below and above the eye centre
TW, TH = 256, int(256 * (EB + ET) / (2 * EW))
def eye_texture(name):
    ss_ = 3; W, H = TW * ss_, TH * ss_
    X = ((np.arange(W) + 0.5) / W * 2 * EW - EW)[None, :].repeat(H, 0)       # outer corner is +X
    Y = ((np.arange(H) + 0.5) / H * (EB + ET) - EB)[:, None].repeat(W, 1)     # row 0 is the bottom
    img = np.zeros((H, W, 4))
    def put(mask, rgb, a=1.0):
        m = np.clip(mask, 0, 1)[..., None] * a
        img[..., :3] = img[..., :3] * (1 - m) + np.array(rgb) * m; img[..., 3:] = np.maximum(img[..., 3:], m)
    def ell(cx, cy, rx, ry, soft=0.0015):
        d = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2); return np.clip((1 - d) * min(rx, ry) / soft, 0, 1)
    RX, RY, CY = 0.045, 0.061, 0.0
    white = ell(0, CY, RX, RY)
    put(white, hexc('fffdf8'))
    put(white * np.clip((Y - (CY + RY * 0.35)) / (RY * 0.6), 0, 1), hexc('e2dcea'), 0.8)          # soft shade under the lid
    iris = ell(0.002, CY - 0.005, 0.035, 0.048) * white
    t = np.clip((Y - (CY - 0.045)) / 0.09, 0, 1)                                                 # dark top, warm amber bottom
    col = np.stack([np.interp(t, [0, 0.5, 1], [c1, c2, c3]) for c1, c2, c3 in zip(hexc('d9974a'), hexc('8a4a1c'), hexc('3a1a0a'))], -1)
    img[..., :3] = img[..., :3] * (1 - iris[..., None]) + col * iris[..., None]
    put(iris - ell(0.002, CY - 0.005, 0.031, 0.044), hexc('2a1208'), 0.85)                      # iris rim
    put(ell(0.002, CY - 0.003, 0.016, 0.023) * white, hexc('140904'))                             # pupil
    put(ell(-0.012, CY + 0.019, 0.011, 0.014) * white, (1, 1, 1))                               # big catchlight
    put(ell(0.012, CY - 0.021, 0.0055, 0.0055) * white, (1, 1, 1), 0.9)                          # little catchlight
    # thick upper lash line hugging the top of the eye, heavier toward the outer corner, with two flicks
    ang = np.arctan2((Y - CY) / RY, X / RX); rr = np.sqrt((X / RX) ** 2 + ((Y - CY) / RY) ** 2)
    thick = 0.1 + 0.16 * np.clip((np.cos(ang) + 0.2), 0, 1)
    lash = np.clip((rr - 0.97) / 0.03, 0, 1) * np.clip((1.0 + thick - rr) / 0.03, 0, 1) * np.clip((np.sin(ang) + 0.05) / 0.12, 0, 1)
    put(lash, hexc('2a140a'))
    for k, (a0, L, tilt) in enumerate(((0.35, 0.028, 0.5), (0.72, 0.022, 0.95))):
        bx, by = RX * math.cos(a0) * 1.05, CY + RY * math.sin(a0) * 1.05; dx, dy = math.cos(tilt), math.sin(tilt)
        s_ = np.clip(((X - bx) * dx + (Y - by) * dy) / L, 0, 1); px, py = bx + dx * L * s_, by + dy * L * s_ + 0.004 * s_ * s_
        w = 0.0045 * (1 - s_) + 0.0006
        put(np.clip((w - np.sqrt((X - px) ** 2 + (Y - py) ** 2)) / 0.0012, 0, 1) * (((X - bx) * dx + (Y - by) * dy) > -0.002), hexc('2a140a'))
    put(np.clip((0.0022 - np.abs(np.sqrt((X / RX) ** 2 + ((Y - CY) / RY) ** 2) - 1.01) * RY) / 0.001, 0, 1) * (Y < CY - RY * 0.4), hexc('c89080'), 0.5)   # faint lower lid
    # a soft arched brow
    bt = np.clip((X + 0.035) / 0.075, 0, 1); by = CY + 0.092 + 0.011 * np.sin(bt * math.pi) - 0.006 * bt
    bw = 0.0048 * np.sin(np.clip(bt, 0.05, 0.95) * math.pi) + 0.001
    put(np.clip((bw - np.abs(Y - by)) / 0.0012, 0, 1) * (X > -0.036) * (X < 0.041), hexc('5a321a'))
    img = img.reshape(TH, ss_, TW, ss_, 4).mean((1, 3))
    im = bpy.data.images.new(name, TW, TH, alpha=True); im.pixels = img.astype(np.float32).ravel(); im.pack()
    return im

def decal_material(name, image):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = image; tex.interpolation = 'Linear'; tex.extension = 'EXTEND'
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color']); nt.links.new(tex.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = 0.35; m.blend_method = 'CLIP'
    return m

def decal(name, src, center, normal, sx, mat):
    """Cut the patch of src around `center`, lift it off the skin a hair, and UV it into the eye texture."""
    r_, u_, n_ = frame_from_normal(normal.lerp(Vector((0, 0, 1)), 0.5))
    bm = bmesh.new(); bm.from_mesh(src.data); uv = bm.loops.layers.uv.verify()
    def loc(co):
        p = Vector((co.x, co.z, -co.y)) - center; return p.dot(r_) * sx, p.dot(u_)
    keep = []
    for fc in bm.faces:
        ok = all(-EW - 0.01 < loc(v.co)[0] < EW + 0.01 and -EB - 0.01 < loc(v.co)[1] < ET + 0.01 for v in fc.verts) and fc.normal.dot(g2b(n_)) > 0.2
        if ok: keep.append(fc)
    bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if fc not in keep], context='FACES')
    for v in bm.verts: v.co += v.normal * 0.0012
    for fc in bm.faces:
        for l in fc.loops:
            x, y = loc(l.vert.co); l[uv].uv = ((x + EW) / (2 * EW), (y + EB) / (EB + ET))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    ob = link(bpy.data.objects.new(name, me)); ob.data.materials.append(mat); smooth(ob); return ob

EYE_IMG = eye_texture('clementine_eye')
EYE_MAT = decal_material('eye_decal', EYE_IMG)
for sx, c, n in EYES:
    side = 'l' if sx > 0 else 'r'
    eye = pivot(f'eye_{side}', tuple(c), head)
    keep_parent(decal(f'eyedecal_{side}', face, c, n, sx, EYE_MAT), eye)

# mouth: a small painted-looking smile with a hint of lower lip
mouth_p, mouth_n = surf(0, 1.03)
mouth = pivot('mouth', tuple(mouth_p), head)
r_, u_, n_ = frame_from_normal(mouth_n)
smile = tube('smile', [mouth_p + r_ * (x * 0.026) + u_ * (0.009 * x * x - 0.003) + n_ * 0.0015 for x in np.linspace(-1, 1, 13)],
             [0.0022, 0.003, 0.0038, 0.0044, 0.0048, 0.005, 0.005, 0.005, 0.0048, 0.0044, 0.0038, 0.003, 0.0022], PAINT, 6)
flat_color(smile, hexc('c0485a')); keep_parent(smile, mouth)
keep_parent(face, head)

# ================= hair: one soft blended mass of curls (no separate springs) =================
PART = Vector((0, 1.47, 0.02))
def lock_path(a, top_y, length, spread, back):
    """Points and radii for a lock of hair falling from the scalp at angle a (0 = forward), bulging into curls."""
    pts, rad = [], []
    for t in np.linspace(0, 1, 9):
        r = 0.25 + spread * t
        y = top_y - length * t
        wob = 0.025 * math.sin(t * 9 + a * 3) * t
        pts.append((math.sin(a) * r + math.cos(a) * wob, y, math.cos(a) * r - back * t))
        rad.append((0.058 - 0.016 * t) * (1 + 0.12 * math.sin(t * 9 + a * 5) ** 2))   # a soft wave down the lock
    return pts, rad
LOCKS = []
for i, deg in enumerate(np.linspace(62, 298, 17)):
    a = math.radians(deg); side = abs(deg - 180) > 85
    LOCKS.append(lock_path(a, 1.12 - 0.02 * (i % 2), 0.36 if side else 0.5 + 0.06 * math.sin(i * 2.1), 0.05 if side else 0.08, 0.0 if side else 0.05))
for i, deg in enumerate(np.linspace(115, 245, 7)):   # an inner layer so the back is full
    a = math.radians(deg); LOCKS.append(lock_path(a, 1.2, 0.42 + 0.05 * (i % 2), 0.04, 0.03))
for sx in (-1, 1):                                    # face-framing locks from the temples
    LOCKS.append(([(sx * 0.225, 1.22, 0.08), (sx * 0.25, 1.12, 0.08), (sx * 0.265, 1.02, 0.06), (sx * 0.27, 0.93, 0.05)], [0.042, 0.048, 0.044, 0.036]))

def hair_sdf(P):
    y, z = P[..., 1], P[..., 2]
    thick = 0.02 + 0.03 * np.clip((0.12 - z) / 0.35, 0, 1) + 0.02 * np.clip((y - 1.3) / 0.15, 0, 1)
    d = sd_ellipsoid(P, (0, 1.215, -0.03), (0.245, 0.25, 0.245)) - thick                         # soft cap hugging the head
    d = np.maximum(d, -sd_ellipsoid(P, (0, 1.095, 0.215), (0.198, 0.215, 0.2)))                   # face opening
    d = np.maximum(d, -(y - 1.02))
    for pts, rad in LOCKS:
        lock = None
        for i in range(len(pts) - 1):
            s = sd_capsule(P, pts[i], pts[i + 1], (rad[i] + rad[i + 1]) / 2)
            lock = s if lock is None else smin(lock, s, 0.03)
        d = smin(d, lock, 0.05)
    for pts, rad in LOCKS[:17]:   # a row of big, round, bouncy curls at the tips, like a Nintendo princess's hair
        tx, ty, tz = pts[-1]; out = np.array([tx, 0, tz]); out = out / (np.linalg.norm(out) + 1e-6)
        c = np.array([tx, ty - 0.005, tz]) + out * 0.02
        d = smin(d, sd_ellipsoid(P, tuple(c), (0.066, 0.058, 0.066)), 0.025)
        d = np.maximum(d, -sd_ellipsoid(P, tuple(c - out * 0.012 + np.array([0, -0.035, 0])), (0.03, 0.028, 0.03)))   # the hollow of the curl
    return d
v, f = sdf_mesh(hair_sdf, (-0.44, 0.45, -0.52), (0.44, 1.54, 0.38), 0.0065)
hair = mesh_from('hair', v, f, PAINT); relax(hair, 5, 0.5); decimate(hair, 0.3); relax(hair, 2, 0.4); smooth(hair)
def hair_paint(p, n):
    rel = Vector(p) - PART
    strand = math.atan2(rel.x, rel.z + 0.3) * 30 + rel.length * 22
    c = mix(HAIR, HAIR_HI, ss(0.2, 0.95, n.y) * 0.5 + 0.08 * (0.5 + 0.5 * math.sin(strand)))
    band = ss(0.05, 0.0, abs(p.y - (1.39 + 0.03 * math.cos(math.atan2(p.x, p.z) * 2)))) * ss(1.3, 1.36, p.y)   # glossy ring
    c = mix(c, hexc('c89366'), band * 0.7)
    return mix(c, HAIR_LO, ss(0.0, -0.8, n.y) * 0.55)
vertex_colors(hair, hair_paint)
keep_parent(hair, head)

# ================= shoulders, arms and hands: soft tapered arms with an elbow and mitten hands =================
torso = ellipsoid('shoulders', (0, 0.835, -0.005), (0.15, 0.06, 0.1), PAINT, 24); flat_color(torso, SKIN); keep_parent(torso, body)
for side, sx, arm in (('l', 1, arm_l), ('r', -1, arm_r)):
    sh = np.array([sx * 0.15, 0.82, 0.0])
    def arm_sdf(P, sh=sh, sx=sx):
        el = sh + np.array([sx * 0.012, -0.13, 0.006]); wr = sh + np.array([sx * 0.008, -0.235, 0.014])
        d = smin(sd_capsule(P, sh, el, 0.031), sd_capsule(P, el, wr, 0.024), 0.02)                       # upper arm, forearm
        d = smin(d, sd_ellipsoid(P, tuple(wr + np.array([0, -0.035, 0.006])), (0.029, 0.038, 0.02)), 0.015)   # mitten hand
        d = smin(d, sd_ellipsoid(P, tuple(wr + np.array([-sx * 0.02, -0.022, 0.016])), (0.011, 0.018, 0.011)), 0.008)   # thumb
        return d
    v, f = sdf_mesh(arm_sdf, sh + np.array([-0.07, -0.33, -0.06]), sh + np.array([0.07, 0.05, 0.07]), 0.004)
    a = mesh_from(f'armskin_{side}', v, f, PAINT); relax(a, 3, 0.5); decimate(a, 0.3); smooth(a); flat_color(a, SKIN)
    keep_parent(a, arm)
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
    crown = pivot(f'crown_{k}', (0, 1.5, 0.02), head); cparts, gparts = [], []
    CY = 0.03   # everything on her head sits this much higher than before, on top of her hair
    if k < 3:
        band_pts = [Vector((math.sin(a) * 0.2, 1.41 + CY + 0.02 * math.cos(a), math.cos(a) * 0.12 + 0.03)) for a in np.linspace(-1.2, 1.2, 16)]
        cparts.append(tube(f'tiara_{k}', band_pts, 0.012, PAINT, 6))
        for j, a in enumerate((-0.6, 0, 0.6)):
            base = Vector((math.sin(a) * 0.2, 1.43 + CY, math.cos(a) * 0.12 + 0.03)); h = 0.1 if j == 1 else 0.065
            cparts.append(tube(f'tpoint_{k}{j}', [base, base + Vector((0, h, 0.005))], [0.018, 0.002], PAINT, 6))
        for part in cparts: flat_color(part, hexc('f2c14e'))
        gem = ellipsoid(f'gem_{k}', (0, 1.455 + CY, 0.16), (0.022, 0.026, 0.012), GLOW, 12); flat_color(gem, o['gem']); gparts.append(gem)
        if o['name'] == 'twilight':
            moon = tube('moon', [Vector((math.cos(a) * 0.03, 1.56 + CY + math.sin(a) * 0.03, 0.15)) for a in np.linspace(-1.2, 2.6, 12)], [0.004, 0.008, 0.01, 0.011, 0.011, 0.011, 0.011, 0.011, 0.01, 0.008, 0.005, 0.002], PAINT, 6)
            flat_color(moon, hexc('ffe9a0')); cparts.append(moon)
    else:
        for sx in (-1, 1):   # curling dark-fairy horns
            pts = [Vector((sx * (0.13 + 0.08 * t + 0.03 * math.sin(t * 3)), 1.38 + CY + 0.22 * math.sin(t * 1.4), 0.02 - 0.14 * t * t)) for t in np.linspace(0, 1, 14)]
            hn = tube(f'horn_{sx}', pts, [0.04 * (1 - t) + 0.004 for t in np.linspace(0, 1, 14)], PAINT, 10)
            vertex_colors(hn, lambda p, n: mix(hexc('2a1438'), hexc('6a3a8a'), ss(1.4, 1.6, p.y))); cparts.append(hn)
        gem = ellipsoid('gem_3', (0, 1.4 + CY, 0.19), (0.022, 0.022, 0.012), GLOW, 12); flat_color(gem, hexc('5aff9a')); gparts.append(gem)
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

if '--face' in sys.argv:
    out = sys.argv[sys.argv.index('--face') + 1]
    for ob in bpy.context.scene.objects:
        if ob.type == 'MESH':
            chain, a = [], ob
            while a: chain.append(a.name); a = a.parent
            ob.hide_render = any(n.split('_')[0] in ('outfit', 'crown', 'sleeve') and n[-1].isdigit() and not n.endswith('_1') for n in chain)
    for name, yaw, pitch in (('front', 0, 3), ('three', 30, 6), ('side', 70, 4)):
        preview(out.replace('.png', f'-{name}.png'), target=(0, 1.2, 0.03), dist=1.05, yaw=yaw, pitch=pitch, size=480)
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
