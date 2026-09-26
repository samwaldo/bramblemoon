# A Nintendo-style human body shared by the character scripts: round head with painted eyes, soft shoulders,
# tapered arms with mitten hands, little shoes, and the node pivots the game's human rig animates
# (body > head (eye_l, eye_r, mouth), arm_l, arm_r, foot_l, foot_r). Two sizes:
#   'child' - Clementine's proportions (big head, total height about 1.55)
#   'adult' - Julia's proportions (slim, total height about 1.95; set head.scale to about 1.1 before export)
# Characters add their own hair, clothes and props on top.
import math, os, sys
from common import *
from face import eye_texture, decal_material, face_decal

def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

LAYOUT = {
    'child': dict(head=0.92, shoulder=(0.15, 0.82), eye=(0.088, 1.118), nose=1.075, mouth=1.03, feet=(0.075, 0.12),
                  ext=(0.082, 0.075, 0.13), rx=0.045, ry=0.061, iris=(0.035, 0.048), brow_y=0.092, wing=0.02, lash_weight=0.1),
    'adult': dict(head=1.42, shoulder=(0.155, 1.3), eye=(0.056, 1.574), nose=1.525, mouth=1.483, feet=(0.07, 0.14),
                  ext=(0.064, 0.045, 0.09), rx=0.031, ry=0.029, iris=(0.02, 0.025), brow_y=0.05, wing=0.026, lash_weight=0.16),
}

def head_sdf_for(kind):
    if kind == 'child':
        def f(P):
            d = sd_ellipsoid(P, (0, 1.2, -0.02), (0.25, 0.245, 0.24))
            for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.085, 1.075, 0.07), (0.125, 0.105, 0.125)), 0.09)
            d = smin(d, sd_ellipsoid(P, (0, 1.035, 0.06), (0.1, 0.075, 0.11)), 0.08)
            d = smin(d, sd_capsule(P, (0, 0.84, -0.02), (0, 1.0, -0.03), 0.045), 0.05)
            for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.24, 1.12, -0.03), (0.026, 0.045, 0.03)), 0.025)
            return d
        return f, ((-0.3, 0.8, -0.3), (0.3, 1.47, 0.3)), 0.005
    def f(P):
        d = sd_ellipsoid(P, (0, 1.6, -0.01), (0.15, 0.165, 0.152))
        for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.055, 1.53, 0.058), (0.075, 0.066, 0.078)), 0.06)
        d = smin(d, sd_ellipsoid(P, (0, 1.49, 0.05), (0.062, 0.058, 0.075)), 0.05)
        d = smin(d, sd_ellipsoid(P, (0, 1.458, 0.082), (0.028, 0.026, 0.028)), 0.03)
        for sx in (-1, 1): d = smin(d, sd_ellipsoid(P, (sx * 0.148, 1.565, -0.01), (0.018, 0.03, 0.02)), 0.015)
        return d
    return f, ((-0.2, 1.4, -0.2), (0.2, 1.8, 0.2)), 0.0035

def build_human(name, kind, PAINT, skin, skin_sh, blush, eye, mouth_col='c0485a', lips=False, shoes='241624', arms=True):
    """eye: dict with iris_cols=(hi, mid, lo), lash, brow, and optional almond, wing, brow_w, lash_weight."""
    L = LAYOUT[kind]
    body = pivot('body', (0, 0, 0))
    head = pivot('head', (0, L['head'], 0), body)
    sx0, sy0 = L['shoulder']
    arm_l, arm_r = pivot('arm_l', (sx0, sy0, 0.0), body), pivot('arm_r', (-sx0, sy0, 0.0), body)
    hsdf, (lo, hi), step = head_sdf_for(kind)
    def surf(x, y):
        p, n = sdf_surface(hsdf, (x * 0.5, y, 0.0), (x, 0.0, 0.3), 0.6); return Vector(p), Vector(n)
    NOSE_P, NOSE_N = surf(0, L['nose'])
    nr = (0.017, 0.013, 0.014) if kind == 'child' else (0.011, 0.012, 0.011)
    def head_sdf2(P): return smin(hsdf(P), sd_ellipsoid(P, tuple(NOSE_P - NOSE_N * 0.004), nr), nr[0] * 1.05)
    v, f = sdf_mesh(head_sdf2, lo, hi, step)
    face = mesh_from('head_skin', v, f, PAINT); relax(face, 4, 0.5); decimate(face, 0.32); relax(face, 2, 0.35); smooth(face)
    EYES = [(sx, *surf(sx * L['eye'][0], L['eye'][1])) for sx in (-1, 1)]
    bl_r = 0.065 if kind == 'child' else 0.04
    def skin_paint(p, n):
        c = mix(skin, skin_sh, ss(0.3, -0.7, n.y) * 0.4)
        for sx, e, en in EYES:
            d = math.dist((p.x, p.y, p.z), (e.x * 1.22, e.y - bl_r * 1.1, e.z + 0.01)); c = mix(c, blush, ss(bl_r, bl_r * 0.15, d) * 0.5)
        return c
    vertex_colors(face, skin_paint)
    st = dict(ext=L['ext'], rx=L['rx'], ry=L['ry'], iris=L['iris'], brow_y=L['brow_y'], wing=L['wing'], lash_weight=L['lash_weight'])
    st.update(eye)
    mat = decal_material('eye_decal', eye_texture(f'{name}_eye', st))
    for sx, c, n in EYES:
        side = 'l' if sx > 0 else 'r'
        ep = pivot(f'eye_{side}', tuple(c), head)
        keep_parent(face_decal(f'eyedecal_{side}', face, c, n, sx, mat, L['ext']), ep)
    mp, mn = surf(0, L['mouth'])
    mouth = pivot('mouth', tuple(mp), head)
    r_, u_, n_ = frame_from_normal(mn)
    w = 0.026 if kind == 'child' else 0.021
    if lips:
        top = tube('lip_top', [mp + r_ * (x * w) + u_ * (0.006 * x * x + 0.0012 * math.cos(x * 3.14)) + n_ * 0.003 for x in np.linspace(-1, 1, 15)],
                   [0.0012, 0.0018, 0.0024, 0.003, 0.0034, 0.0032, 0.0028, 0.0026, 0.0028, 0.0032, 0.0034, 0.003, 0.0024, 0.0018, 0.0012], PAINT, 6)
        low = tube('lip_low', [mp + r_ * (x * w * 0.72) + u_ * (0.004 * x * x - 0.0048) + n_ * 0.0025 for x in np.linspace(-1, 1, 11)],
                   [0.0012, 0.002, 0.0028, 0.0034, 0.0037, 0.0038, 0.0037, 0.0034, 0.0028, 0.002, 0.0012], PAINT, 6)
        m = join([top, low], 'lips')
    else:
        m = tube('smile', [mp + r_ * (x * w) + u_ * (0.009 * x * x - 0.003) * (w / 0.026) + n_ * 0.0015 for x in np.linspace(-1, 1, 13)],
                 [0.0022, 0.003, 0.0038, 0.0044, 0.0048, 0.005, 0.005, 0.005, 0.0048, 0.0044, 0.0038, 0.003, 0.0022], PAINT, 6)
    flat_color(m, hexc(mouth_col)); keep_parent(m, mouth)
    keep_parent(face, head)
    # shoulders and neck
    if kind == 'child':
        torso = ellipsoid('shoulders', (0, 0.835, -0.005), (0.15, 0.06, 0.1), PAINT, 24)
    else:
        def tsdf(P):
            d = sd_capsule(P, (-0.13, 1.285, -0.01), (0.13, 1.285, -0.01), 0.048)
            d = smin(d, sd_ellipsoid(P, (0, 1.2, 0.0), (0.135, 0.1, 0.085)), 0.05)
            return smin(d, sd_capsule(P, (0, 1.28, -0.01), (0, 1.47, -0.015), 0.038), 0.04)
        v, f = sdf_mesh(tsdf, (-0.22, 1.08, -0.12), (0.22, 1.5, 0.12), 0.005)
        torso = mesh_from('torso', v, f, PAINT); relax(torso, 3, 0.5); decimate(torso, 0.35); smooth(torso)
    vertex_colors(torso, lambda p, n: mix(skin, skin_sh, ss(0.3, -0.6, n.y) * 0.4)); keep_parent(torso, body)
    # arms with mitten hands
    hands = {}
    for side, sx, arm in (('l', 1, arm_l), ('r', -1, arm_r)):
        sh = np.array([sx * sx0, sy0, 0.0])
        if kind == 'child': el, wr, r1, r2, hr = sh + [sx * 0.012, -0.13, 0.006], sh + [sx * 0.008, -0.235, 0.014], 0.031, 0.024, (0.029, 0.038, 0.02)
        else: el, wr, r1, r2, hr = sh + [sx * 0.02, -0.2, 0.01], sh + [sx * 0.024, -0.37, 0.024], 0.029, 0.022, (0.022, 0.036, 0.013)
        hands[side] = Vector(wr) + Vector((0, -hr[1], 0.006))
        if not arms: continue
        def arm_sdf(P, sh=sh, el=el, wr=wr, sx=sx, r1=r1, r2=r2, hr=hr):
            d = smin(sd_capsule(P, sh, el, r1), sd_capsule(P, el, wr, r2), 0.02)
            d = smin(d, sd_ellipsoid(P, tuple(wr + np.array([0, -hr[1], 0.006])), hr), 0.014)
            return smin(d, sd_ellipsoid(P, tuple(wr + np.array([-sx * hr[0] * 0.72, -hr[1] * 0.6, hr[2] * 0.8])), (hr[0] * 0.38, hr[1] * 0.46, hr[0] * 0.38)), 0.007)
        v, f = sdf_mesh(arm_sdf, sh + np.array([-0.07, -0.47, -0.06]), sh + np.array([0.07, 0.05, 0.08]), 0.004)
        a = mesh_from(f'armskin_{side}', v, f, PAINT); relax(a, 3, 0.5); decimate(a, 0.3); smooth(a); flat_color(a, skin)
        keep_parent(a, arm)
    fx, fz = L['feet']
    for side, sx in (('l', 1), ('r', -1)):
        ft = pivot(f'foot_{side}', (sx * fx, 0.03, fz), body)
        shoe = ellipsoid(f'shoe_{side}', (sx * fx, 0.03, fz), (0.05, 0.035, 0.08), PAINT, 14); flat_color(shoe, hexc(shoes)); keep_parent(shoe, ft)
    return dict(body=body, head=head, arm_l=arm_l, arm_r=arm_r, face=face, head_sdf=hsdf, surf=surf, hands=hands, eyes=EYES)

def gown(name, profile, PAINT, paint_fn, folds=12, fold_amt=0.04, segs=112, rows=40, top_dip=0.02):
    """A lathed skirt/gown from a (y, radius) profile listed top to bottom, with gentle folds toward the hem."""
    ys = [y for y, r in profile]; y0, y1 = ys[0], ys[-1]
    def rad(y):
        for (ya, ra), (yb, rb) in zip(profile, profile[1:]):
            if y >= yb: t = (ya - y) / (ya - yb); t = t * t * (3 - 2 * t); return ra + (rb - ra) * t
        return profile[-1][1]
    def pt(u, v):
        th = u * math.tau; top = y0 - top_dip * max(0.0, math.cos(th)) ** 8
        y = top - (top - y1) * v; k = (y0 - y) / (y0 - y1)
        r = rad(y) * (1 + fold_amt * k ** 1.4 * math.sin(folds * th))
        return Vector((math.sin(th) * r, y + 0.01 * k * math.sin(folds * th), math.cos(th) * r))
    g = grid(name, segs, rows, pt, PAINT, cap_end=True); solidify(g, 0.008); vertex_colors(g, paint_fn)
    return g, pt

def finish(path_name, preview_targets):
    for ob in bpy.context.scene.objects:
        if ob.type == 'MESH': ob.data.validate(clean_customdata=False)
    os.makedirs(OUT, exist_ok=True); bpy.context.view_layer.update()
    export(os.path.join(OUT, f'{path_name}.glb'))
    print(f'exported {path_name}.glb, triangles:', sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))
    if '--preview' in sys.argv:
        out = sys.argv[sys.argv.index('--preview') + 1]
        for suffix, target, dist, yaw, pitch in preview_targets:
            preview(out.replace('.png', f'-{suffix}.png'), target=target, dist=dist, yaw=yaw, pitch=pitch, size=520)
