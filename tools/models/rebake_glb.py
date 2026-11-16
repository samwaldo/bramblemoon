# Gives a thinned model a fresh, clean painted texture, taken from the full-detail original.
# Why: a Meshy model's texture is a patchwork of thousands of tiny pieces. Thinning a million triangles down to
# 18,000 leaves triangles that stretch across several pieces, which shows as dark streaks and smears. This lays the
# thinned mesh out afresh in a few large pieces (xatlas), then paints every pixel of the new texture with the colour of
# the nearest point on the original model. The head can be given a bigger share of the texture, so the face keeps
# more detail than its size would earn it.
# Setup: pip install numpy pillow scipy xatlas. Usage:
#   python3 tools/models/rebake_glb.py thin.glb original.glb out.glb [--size 1024] [--head-from 0.7] [--boost 1.7]
#     thin.glb       the thinned model (from slim_glb.mjs); one mesh, not yet rigged
#     original.glb   the model as Meshy made it, with its full-size texture
#     --head-from    how far up the figure the head starts, as a fraction of its height (0 = no extra share)
#     --boost        how much larger the head is drawn in the texture (1.7 is about three times the pixels)
# Rig the result afterwards: this writes a plain mesh with no bones.
import io, json, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import xatlas

Image.MAX_IMAGE_PIXELS = None
args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
thin_path, src_path, out_path = args[:3]
SIZE, HEAD_FROM, BOOST, SS = opt('--size', 1024), opt('--head-from', 0.7), opt('--boost', 1.7), 2

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def load(path):
    d = open(path, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    g = json.loads(d[20:20 + n]); b = d[20 + n + 8:]

    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); nc = NC[a['type']]; dt = np.dtype(CT[a['componentType']])
        stride = v.get('byteStride') or dt.itemsize * nc
        raw = np.frombuffer(b, np.uint8, stride * (a['count'] - 1) + dt.itemsize * nc, off)
        if stride == dt.itemsize * nc: arr = raw.view(dt).reshape(a['count'], nc)
        else: arr = np.lib.stride_tricks.as_strided(raw, (a['count'], dt.itemsize * nc), (stride, 1)).copy().view(dt).reshape(a['count'], nc)
        return arr
    P, N, U, I = [], [], [], []; base = 0
    for m in g['meshes']:
        for p in m['primitives']:
            pos = acc(p['attributes']['POSITION']).astype(np.float32)
            P.append(pos); N.append(acc(p['attributes']['NORMAL']).astype(np.float32)); U.append(acc(p['attributes']['TEXCOORD_0']).astype(np.float32))
            I.append(acc(p['indices']).astype(np.int64).reshape(-1, 3) + base); base += len(pos)
    v = g['bufferViews'][g['images'][0]['bufferView']]
    img = Image.open(io.BytesIO(b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')
    return g, np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(I), img


g, tp, tn, _, ti, _ = load(thin_path)
_, sp, sn, su, si, simg = load(src_path)
print(f'thin: {len(ti)} triangles; original: {len(si)} triangles, texture {simg.size[0]}')

# ---- weld the thinned mesh (it is split along the old texture's seams) ----
key = np.round(tp / (np.ptp(tp, 0).max() * 1e-5)).astype(np.int64)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
wp = tp[first]; wn = np.zeros_like(wp); np.add.at(wn, inv, tn); wn /= np.linalg.norm(wn, axis=1, keepdims=True) + 1e-9
wi = inv[ti]; wi = wi[(wi[:, 0] != wi[:, 1]) & (wi[:, 1] != wi[:, 2]) & (wi[:, 0] != wi[:, 2])]

# ---- a new layout; the head is unwrapped larger than life so it gets more pixels ----
lay = wp.copy()
if HEAD_FROM > 0 and BOOST != 1:
    y0, h = wp[:, 1].min(), np.ptp(wp[:, 1])
    t = np.clip((wp[:, 1] - (y0 + (HEAD_FROM - 0.04) * h)) / (0.08 * h), 0, 1); t = t * t * (3 - 2 * t)
    c = wp[t > 0.5].mean(0) if (t > 0.5).any() else wp.mean(0)
    lay = c + (wp - c) * (1 + (BOOST - 1) * t)[:, None]
atlas = xatlas.Atlas(); atlas.add_mesh(lay, wi.astype(np.uint32))
po = xatlas.PackOptions(); po.resolution = SIZE; po.padding = 3; po.bilinear = True; po.create_image = False
atlas.generate(pack_options=po)
vmap, fi, uv = atlas[0]
fi = fi.astype(np.int64).reshape(-1, 3); P, Nn = wp[vmap], wn[vmap]
print(f'new layout: {atlas.chart_count} pieces, {len(P)} vertices')

# ---- which triangle owns each pixel of the new texture ----
R = SIZE * SS
ids = Image.new('I', (R, R), 0)
from PIL import ImageDraw
dr = ImageDraw.Draw(ids); px = uv * R
for k, f in enumerate(fi): dr.polygon([tuple(px[f[0]]), tuple(px[f[1]]), tuple(px[f[2]])], fill=k + 1, outline=k + 1)
ids = np.asarray(ids); ys, xs = np.nonzero(ids); f = fi[ids[ys, xs] - 1]
a, b_, c_ = px[f[:, 0]], px[f[:, 1]], px[f[:, 2]]; q = np.stack([xs + 0.5, ys + 0.5], 1)
v0, v1, v2 = b_ - a, c_ - a, q - a
den = v0[:, 0] * v1[:, 1] - v1[:, 0] * v0[:, 1]; den[np.abs(den) < 1e-12] = 1e-12
w1 = (v2[:, 0] * v1[:, 1] - v1[:, 0] * v2[:, 1]) / den; w2 = (v0[:, 0] * v2[:, 1] - v2[:, 0] * v0[:, 1]) / den
w = np.clip(np.stack([1 - w1 - w2, w1, w2], 1), 0, 1); w /= w.sum(1, keepdims=True)
pos = (P[f] * w[:, :, None]).sum(1).astype(np.float32); nor = (Nn[f] * w[:, :, None]).sum(1)

# ---- the nearest point on the original for every pixel ----
K = 10                                                    # triangles round each original vertex (padded)
order = np.argsort(si.ravel(), kind='stable'); vert = si.ravel()[order]; tri = order // 3
start = np.searchsorted(vert, np.arange(len(sp))); cnt = np.diff(np.append(start, len(vert)))
inc = np.full((len(sp), K), -1, np.int64)
for j in range(K):
    ok = cnt > j; inc[ok, j] = tri[start[ok] + j]
tree = cKDTree(sp)
src = np.asarray(simg, np.float32); SH, SW = src.shape[:2]
out = np.zeros((len(pos), 3), np.float32)
for s in range(0, len(pos), 250000):
    e = min(len(pos), s + 250000); p = pos[s:e]
    _, nb = tree.query(p, k=4, workers=-1)
    agree = (sn[nb] * nor[s:e, None, :]).sum(2) > 0.2          # skip a nearby surface that faces the other way
    pick = nb[np.arange(len(p)), np.where(agree.any(1), agree.argmax(1), 0)]
    cand = inc[pick]; has = cand >= 0; T = si[np.where(has, cand, 0)]           # (n, K, 3)
    A, B, C = sp[T[..., 0]], sp[T[..., 1]], sp[T[..., 2]]
    e0, e1, d = B - A, C - A, p[:, None, :] - A
    d00, d01, d11 = (e0 * e0).sum(2), (e0 * e1).sum(2), (e1 * e1).sum(2); d20, d21 = (d * e0).sum(2), (d * e1).sum(2)
    dn = d00 * d11 - d01 * d01; dn[np.abs(dn) < 1e-20] = 1e-20
    b1 = (d11 * d20 - d01 * d21) / dn; b2 = (d00 * d21 - d01 * d20) / dn
    bw = np.clip(np.stack([1 - b1 - b2, b1, b2], 2), 0, 1); bw /= bw.sum(2, keepdims=True)
    cp = A * bw[..., :1] + B * bw[..., 1:2] + C * bw[..., 2:]
    dist = ((cp - p[:, None, :]) ** 2).sum(2); dist[~has] = 1e9
    best = dist.argmin(1); r = np.arange(len(p))
    tuv = (su[T[r, best]] * bw[r, best][:, :, None]).sum(1)
    x = np.clip(tuv[:, 0] * SW - 0.5, 0, SW - 1.001); y = np.clip(tuv[:, 1] * SH - 0.5, 0, SH - 1.001)
    x0, y0_ = x.astype(np.int64), y.astype(np.int64); fx, fy = (x - x0)[:, None], (y - y0_)[:, None]
    out[s:e] = (src[y0_, x0] * (1 - fx) + src[y0_, x0 + 1] * fx) * (1 - fy) + (src[y0_ + 1, x0] * (1 - fx) + src[y0_ + 1, x0 + 1] * fx) * fy

# ---- spread colour into the gaps between pieces, then bring the picture down to size ----
tex = np.zeros((R, R, 3), np.float32); tex[ys, xs] = out
gy, gx = np.nonzero(ids == 0)
_, near = cKDTree(np.stack([ys, xs], 1)).query(np.stack([gy, gx], 1), workers=-1)
tex[gy, gx] = out[near]
img = Image.fromarray(np.clip(tex, 0, 255).astype(np.uint8)).resize((SIZE, SIZE), Image.LANCZOS)
buf = io.BytesIO(); img.save(buf, 'JPEG', quality=93); jpg = buf.getvalue()

# ---- write the model ----
idx = fi.astype(np.uint32 if len(P) > 65535 else np.uint16).ravel()
chunks = [P.astype(np.float32).tobytes(), Nn.astype(np.float32).tobytes(), uv.astype(np.float32).tobytes(), idx.tobytes(), jpg]
views, blob = [], b''
for ch in chunks:
    blob += b'\0' * ((4 - len(blob) % 4) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(ch)}); blob += ch
blob += b'\0' * ((4 - len(blob) % 4) % 4)
mat = dict(g['materials'][0]); pbr = dict(mat.get('pbrMetallicRoughness', {})); pbr['baseColorTexture'] = {'index': 0}; mat['pbrMetallicRoughness'] = pbr
doc = {
    'asset': {'version': '2.0', 'generator': 'rebake_glb.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
    'nodes': [{'mesh': 0, 'name': g['nodes'][0].get('name', 'body')}],
    'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
    'materials': [mat], 'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
    'images': [{'bufferView': 4, 'mimeType': 'image/jpeg'}],
    'accessors': [
        {'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': P.min(0).tolist(), 'max': P.max(0).tolist()},
        {'bufferView': 1, 'componentType': 5126, 'count': len(P), 'type': 'VEC3'},
        {'bufferView': 2, 'componentType': 5126, 'count': len(P), 'type': 'VEC2'},
        {'bufferView': 3, 'componentType': 5125 if len(P) > 65535 else 5123, 'count': len(idx), 'type': 'SCALAR'}],
    'bufferViews': views, 'buffers': [{'byteLength': len(blob)}],
}
js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
open(out_path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
print(f'wrote {out_path}: {len(fi)} triangles, {len(P)} vertices, {SIZE} pixel texture, {len(open(out_path, "rb").read()) / 1e6:.2f} MB')
