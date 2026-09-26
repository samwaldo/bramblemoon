# Painted Nintendo-style faces: the eyes (with lashes and brows) are a texture drawn here with numpy and put on a
# thin decal cut from the face mesh, never sculpted eyeballs. Used by the character build scripts.
import math
import numpy as np
from common import *

def eye_texture(name, st):
    """st: dict with ext=(half-width, below, above) in metres, rx/ry (eye opening), iris=(rx, ry), iris colours
    (hi, mid, lo), lash colour, brow colour, brow_y, lash_weight, wing (eyeliner flick length), almond (0 round .. 1 almond)."""
    EW, EB, ET = st['ext']; TW = 256; TH = int(TW * (EB + ET) / (2 * EW)); k = 3; W, H = TW * k, TH * k
    X = ((np.arange(W) + 0.5) / W * 2 * EW - EW)[None, :].repeat(H, 0)          # +X is the outer corner
    Y = ((np.arange(H) + 0.5) / H * (EB + ET) - EB)[:, None].repeat(W, 1)
    img = np.zeros((H, W, 4))
    def put(mask, rgb, a=1.0):
        m = np.clip(mask, 0, 1)[..., None] * a
        img[..., :3] = img[..., :3] * (1 - m) + np.array(rgb) * m; img[..., 3:] = np.maximum(img[..., 3:], m)
    def ell(cx, cy, rx, ry, soft=0.0012):
        d = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2); return np.clip((1 - d) * min(rx, ry) / soft, 0, 1)
    RX, RY, al = st['rx'], st['ry'], st.get('almond', 0.0)
    # almond: the top lid arcs higher toward the outer corner and the opening narrows at both corners
    Yl = Y - al * 0.25 * RY * np.clip(X / RX, -1, 1)
    white = np.clip((1 - np.sqrt((X / RX) ** 2 + (Yl / RY) ** 2) ** (2 + al * 1.5)) * RY / 0.0012, 0, 1)
    put(white, hexc('fffdf8'))
    put(white * np.clip((Yl - RY * 0.35) / (RY * 0.6), 0, 1), hexc('e2dcea'), 0.8)
    irx, iry = st['iris']; hi, mid, lo = st['iris_cols']
    iris = ell(0.001, -0.003, irx, iry) * white
    t = np.clip((Y + iry) / (2 * iry), 0, 1)
    col = np.stack([np.interp(t, [0, 0.5, 1], [a, b, c]) for a, b, c in zip(hexc(hi), hexc(mid), hexc(lo))], -1)
    img[..., :3] = img[..., :3] * (1 - iris[..., None]) + col * iris[..., None]
    put(iris - ell(0.001, -0.003, irx * 0.88, iry * 0.9), hexc(lo), 0.8)
    put(ell(0.001, -0.002, irx * 0.46, iry * 0.46) * white, hexc('140904'))
    put(ell(-irx * 0.35, iry * 0.38, irx * 0.3, iry * 0.28) * white, (1, 1, 1))
    put(ell(irx * 0.35, -iry * 0.45, irx * 0.15, irx * 0.15) * white, (1, 1, 1), 0.9)
    # upper lash line, heavier toward the outer corner, ending in a winged flick
    ang = np.arctan2(Yl / RY, X / RX); rr = np.sqrt((X / RX) ** 2 + (Yl / RY) ** 2)
    thick = st.get('lash_weight', 0.1) + 0.16 * np.clip(np.cos(ang) + 0.2, 0, 1)
    lash = np.clip((rr - 0.97) / 0.03, 0, 1) * np.clip((1.0 + thick - rr) / 0.03, 0, 1) * np.clip((np.sin(ang) + 0.05) / 0.12, 0, 1)
    put(lash, hexc(st['lash']))
    wing = st.get('wing', 0.02)
    for a0, L, tilt, w0 in ((0.12, wing, 0.35, 0.005), (0.45, wing * 0.8, 0.8, 0.004), (0.8, wing * 0.6, 1.2, 0.0035)):
        bx, by = RX * math.cos(a0) * 1.03, RY * math.sin(a0) * 1.03 + al * 0.25 * RY * math.cos(a0); dx, dy = math.cos(tilt), math.sin(tilt)
        s_ = np.clip(((X - bx) * dx + (Y - by) * dy) / L, 0, 1); px, py = bx + dx * L * s_, by + dy * L * s_ + 0.004 * s_ * s_
        w = w0 * (1 - s_) + 0.0006
        put(np.clip((w - np.sqrt((X - px) ** 2 + (Y - py) ** 2)) / 0.0012, 0, 1) * (((X - bx) * dx + (Y - by) * dy) > -0.002), hexc(st['lash']))
    # brow
    bt = np.clip((X + RX * 0.8) / (RX * 1.75), 0, 1); by = st['brow_y'] + 0.012 * np.sin(bt * math.pi) * (1 + al * 0.4) - 0.004 * bt
    bw = st.get('brow_w', 0.0045) * np.sin(np.clip(bt, 0.05, 0.95) * math.pi) + 0.001
    put(np.clip((bw - np.abs(Y - by)) / 0.0012, 0, 1) * (X > -RX * 0.8) * (X < RX * 0.95), hexc(st['brow']))
    img = img.reshape(TH, k, TW, k, 4).mean((1, 3)); img[[0, -1], :, 3] = 0; img[:, [0, -1], 3] = 0   # a clear border
    im = bpy.data.images.new(name, TW, TH, alpha=True); im.pixels = img.astype(np.float32).ravel(); im.pack()
    return im

def decal_material(name, image):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = image; tex.extension = 'EXTEND'   # never wrap round the decal's edge
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color']); nt.links.new(tex.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = 0.35; m.blend_method = 'CLIP'
    return m

def face_decal(name, src, center, normal, sx, mat, ext):
    """Cut the patch of src around `center`, lift it off the skin a hair, and UV it into the eye texture."""
    EW, EB, ET = ext
    r_, u_, n_ = frame_from_normal(normal.lerp(Vector((0, 0, 1)), 0.5))
    bm = bmesh.new(); bm.from_mesh(src.data); uv = bm.loops.layers.uv.verify()
    def loc(co):
        p = Vector((co.x, co.z, -co.y)) - center; return p.dot(r_) * sx, p.dot(u_)
    keep = [fc for fc in bm.faces if fc.normal.dot(g2b(n_)) > 0.2 and all(-EW - 0.01 < loc(v.co)[0] < EW + 0.01 and -EB - 0.01 < loc(v.co)[1] < ET + 0.01 for v in fc.verts)]
    ks = set(keep); bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if fc not in ks], context='FACES')
    for v in bm.verts: v.co += v.normal * 0.0012
    for fc in bm.faces:
        for l in fc.loops:
            x, y = loc(l.vert.co); l[uv].uv = ((x + EW) / (2 * EW), (y + EB) / (EB + ET))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    ob = link(bpy.data.objects.new(name, me)); ob.data.materials.append(mat); smooth(ob); return ob
