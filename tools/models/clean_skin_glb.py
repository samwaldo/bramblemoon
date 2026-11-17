# Paints out off-colour marks on a character's skin. Why: Meshy sometimes paints a bit of the outfit onto the skin
# (Clementine's gowns, November 2026: a dab of the gown's colour on the tip of each nose, dark red, grey-violet or
# green-grey, and the dark-fairy gown's petal hem painted onto her shins as well as the skirt). This finds the part
# on the model, takes the patch of texture painted onto it, and repaints every pixel there that is far from the skin
# colour with the skin colour around it, feathered so no edge shows. The mesh, rig and animations are untouched.
# Works on a model with one mesh and one texture (as rebake_glb.py writes, or after reskin_glb.mjs).
# Usage: python3 tools/models/clean_skin_glb.py in.glb out.glb [--part nose|shins] [--radius 0.02] [--sheet check.jpg]
#   --part    nose (default): the upper half of the nose tip and the bridge above it; the nostril lines below the tip
#             are left alone. shins: the legs between the ankles and the hem of a skirt that ends above them.
#   --radius  for the nose, how much round the tip to clean, as a fraction of the figure's height
#   Look at the sheet (a patch before and after, and the pixels changed) before using the result.
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
RADIUS, sheet, PART = opt('--radius', 0.02), opt('--sheet', ''), opt('--part', 'nose')
src, dst = [a for a in args if a not in (sheet, PART)][:2]
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

data = open(src, 'rb').read()
jlen = struct.unpack('<I', data[12:16])[0]
g = json.loads(data[20:20 + jlen])
binary = data[20 + jlen + 8:20 + jlen + 8 + struct.unpack('<I', data[20 + jlen:24 + jlen])[0]]
views = g['bufferViews']
chunks = [binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]


def acc(i):
    a = g['accessors'][i]; v = views[a['bufferView']]; dt = np.dtype(CT[a['componentType']]); nc = NC[a['type']]
    stride = v.get('byteStride') or dt.itemsize * nc
    raw = np.frombuffer(chunks[a['bufferView']], np.uint8, stride * (a['count'] - 1) + dt.itemsize * nc, a.get('byteOffset', 0))
    if stride == dt.itemsize * nc: return raw.view(dt).reshape(a['count'], nc)
    return np.lib.stride_tricks.as_strided(raw, (a['count'], dt.itemsize * nc), (stride, 1)).copy().view(dt).reshape(a['count'], nc)


prim = g['meshes'][0]['primitives'][0]
P = acc(prim['attributes']['POSITION']).astype(np.float64)
UV = acc(prim['attributes']['TEXCOORD_0']).astype(np.float64)
I = acc(prim['indices']).astype(np.int64).reshape(-1, 3)
mat = g['materials'][prim['material']]
tex = g['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]
img_i = tex['source']; bv = g['images'][img_i]['bufferView']
im = Image.open(io.BytesIO(chunks[bv])).convert('RGB'); W, H = im.size

lo, h = P[:, 1].min(), np.ptp(P[:, 1]); cx = P[:, 0].mean(); y = (P[:, 1] - lo) / h
if PART == 'nose':
    # the nose tip: the front-most point of the head near the middle, below any crown or tiara
    near = (y > 0.62) & (y < 0.84) & (np.abs(P[:, 0] - cx) < 0.012 * h)
    tip = P[np.where(near)[0][np.argmax(P[near, 2])]]
    print(f'nose tip at {((tip[1] - lo) / h):.3f} of the height')
    close = np.linalg.norm(P - tip, axis=1) < RADIUS * h
else:
    # the legs: everything below the hem within a narrow column round the middle between the ankles. The skirt flares
    # far wider than that at the height of the hem, so only the legs fall inside it.
    ank = (y > 0.06) & (y < 0.11); mx, mz = np.median(P[ank][:, 0]), np.median(P[ank][:, 2])
    close = (y > 0.05) & (y < 0.4) & (np.hypot(P[:, 0] - mx, P[:, 2] - mz) < 0.1 * h)
    print(f'{int(close.sum())} vertices on the legs')

# the texture under those triangles, with the point on the model that each pixel shows
tris = I[close[I].all(1)] if PART == 'shins' else I[close[I].any(1)]
ids = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(ids)
for k, t in enumerate(tris): dr.polygon([(UV[j, 0] * W, UV[j, 1] * H) for j in t], fill=k + 1)
ids = np.asarray(ids); ys, xs = np.nonzero(ids); f = tris[ids[ys, xs] - 1]
a, b_, c_ = UV[f[:, 0]] * [W, H], UV[f[:, 1]] * [W, H], UV[f[:, 2]] * [W, H]; q = np.stack([xs + 0.5, ys + 0.5], 1)
v0, v1, v2 = b_ - a, c_ - a, q - a
den = v0[:, 0] * v1[:, 1] - v1[:, 0] * v0[:, 1]; den[np.abs(den) < 1e-12] = 1e-12
w1 = (v2[:, 0] * v1[:, 1] - v1[:, 0] * v2[:, 1]) / den; w2 = (v0[:, 0] * v2[:, 1] - v2[:, 0] * v0[:, 1]) / den
w = np.clip(np.stack([1 - w1 - w2, w1, w2], 1), 0, 1); w /= w.sum(1, keepdims=True)
pos = (P[f] * w[:, :, None]).sum(1)
area = np.zeros((H, W), bool); area[ys, xs] = True

rgb = np.asarray(im).astype(np.float32); val = rgb.max(2) / 255
skin = np.median(rgb[ys, xs][val[ys, xs] > 0.6], 0)
# a mark is anything clearly darker or duller than the skin. On the nose only the upper half of the tip and the bridge
# above it count, so the nostril lines below the tip are left alone.
where = (np.linalg.norm(pos - tip, axis=1) < RADIUS * h * 0.8) & (pos[:, 1] > tip[1] - 0.002 * h) if PART == 'nose' else np.ones(len(ys), bool)
off = np.linalg.norm(rgb[ys, xs] - skin, axis=1) > 45
bad = np.zeros((H, W), bool); bad[ys[where & off], xs[where & off]] = True
print(f'{int(bad.sum())} of {len(ys)} pixels on the {PART} repainted with skin {skin.astype(int).tolist()}')
soft = np.asarray(Image.fromarray((bad * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
# the gaps between the texture's pieces are repainted too where they touch a mark: the picture is sampled a little
# across a piece's edge, so a dark gap shows as a hairline round the cleaned patch. Pixels of any other part of the
# model are left alone.
cover = Image.new('L', (W, H), 0); dc = ImageDraw.Draw(cover)
for t in I: dc.polygon([(UV[j, 0] * W, UV[j, 1] * H) for j in t], fill=255)
soft = (soft * (area | (np.asarray(cover) == 0)))[..., None]
out = Image.fromarray(np.clip(rgb * (1 - soft) + skin * soft, 0, 255).astype(np.uint8))

buf = io.BytesIO(); out.save(buf, 'JPEG', quality=93); chunks[bv] = buf.getvalue(); g['images'][img_i]['mimeType'] = 'image/jpeg'
blob = b''
for v, c in zip(views, chunks):
    blob += b'\0' * ((4 - len(blob) % 4) % 4); v['byteOffset'] = len(blob); v['byteLength'] = len(c); blob += c
blob += b'\0' * ((4 - len(blob) % 4) % 4)
g['buffers'][0]['byteLength'] = len(blob)
js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
if sheet:
    by, bx = np.nonzero(bad) if bad.any() else (ys, xs); cy, cx_ = int(np.median(by)), int(np.median(bx)); box = (max(cx_ - 40, 0), max(cy - 40, 0), min(cx_ + 40, W), min(cy + 40, H))
    tiles = [im.crop(box), out.crop(box), Image.fromarray((bad * 255).astype(np.uint8)).crop(box).convert('RGB')]
    s = 300 / max(tiles[0].size); tiles = [t.resize((int(t.width * s), int(t.height * s)), Image.NEAREST) for t in tiles]
    sh = Image.new('RGB', (tiles[0].width * 3, tiles[0].height)); [sh.paste(t, (k * t.width, 0)) for k, t in enumerate(tiles)]; sh.save(sheet, quality=90)
print('wrote', dst)
