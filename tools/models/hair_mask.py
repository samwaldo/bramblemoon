# Paints a hair mask for a Meshy character: a grey picture the size of the model's texture, white where the texture
# is hair, for the game to recolour her hair at the wardrobe (dress-up, version 34). A pixel is hair when its colour
# is the hair's (by hue, saturation and brightness, like retouch_glb.py's hair rules; black lace is darker than hair)
# and the point of the model it is painted on is in the upper body (so a brown shoe or a dark seam at the hem never
# counts), and not on the eyes and brows or the middle of the bodice. The edge is softened by a
# pixel, and the mask spreads into the gaps between the texture's pieces so no dark line shows at a seam.
# Works on a model with one mesh and one texture (rigged or not). Usage:
#   python3 tools/models/hair_mask.py model.glb mask.webp [--from 0.3] [--size 512] [--sheet check.jpg]
#     --from   the lowest point that can be hair, as a fraction of the figure's height (hair down to the waist: 0.3)
#     --size   the mask's size in pixels (a mask is soft, so half the texture's size is plenty)
#   Look at the sheet (texture, mask, and the texture with the mask in red) before using it.
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
FROM, SIZE, sheet = opt('--from', 0.3), opt('--size', 512), opt('--sheet', '')
src, dst = [a for a in args if a not in (sheet, str(SIZE))][:2]
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

data = open(src, 'rb').read()
jlen = struct.unpack('<I', data[12:16])[0]
g = json.loads(data[20:20 + jlen]); b = data[20 + jlen + 8:]


def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); nc = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); stride = v.get('byteStride') or dt.itemsize * nc
    raw = np.frombuffer(b, np.uint8, stride * (a['count'] - 1) + dt.itemsize * nc, off)
    if stride == dt.itemsize * nc: return raw.view(dt).reshape(a['count'], nc)
    return np.lib.stride_tricks.as_strided(raw, (a['count'], dt.itemsize * nc), (stride, 1)).copy().view(dt).reshape(a['count'], nc)


prim = g['meshes'][0]['primitives'][0]
P = acc(prim['attributes']['POSITION']).astype(np.float64)
UV = acc(prim['attributes']['TEXCOORD_0']).astype(np.float64)
I = acc(prim['indices']).astype(np.int64).reshape(-1, 3)
img = g['images'][g['textures'][g['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
v = g['bufferViews'][img['bufferView']]
im = Image.open(io.BytesIO(b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'); W, H = im.size

# which triangle each pixel belongs to, and so where on the figure it is
lo, h = P[:, 1].min(), np.ptp(P[:, 1]); cx = P[:, 0].mean()
ids = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(ids)
for k, t in enumerate(I): dr.polygon([(UV[j, 0] * W, UV[j, 1] * H) for j in t], fill=k + 1)
ids = np.asarray(ids); ys, xs = np.nonzero(ids); at = np.zeros((H, W, 3)); at[ys, xs] = P[I[ids[ys, xs] - 1]].mean(1)
height = np.where(ids > 0, (at[..., 1] - lo) / h, -1.0)
# places that are never hair, however brown: the eyes and brows (round the front of the face, just above the nose
# tip) and the middle of the bodice below the chin (dark lace and bows)
near = ((P[:, 1] - lo) / h > 0.62) & ((P[:, 1] - lo) / h < 0.84) & (np.abs(P[:, 0] - cx) < 0.012 * h)
nose = P[np.where(near)[0][np.argmax(P[near, 2])]]
eyes = ((at[..., 0] - cx) / 0.075) ** 2 + ((at[..., 1] - nose[1] - 0.03 * h) / 0.045) ** 2 + ((at[..., 2] - nose[2] + 0.02 * h) / 0.05) ** 2 < h * h
chest = (at[..., 1] < nose[1] - 0.06 * h) & (np.abs(at[..., 0] - cx) < 0.1 * h) & (at[..., 2] > np.percentile(P[:, 2], 60))

hsv = np.asarray(im.convert('HSV')).astype(np.float32)
hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
hair = (hue >= 8) & (hue <= 42) & (sat >= 0.15) & (sat <= 0.8) & (val >= 0.17) & (val <= 0.52) & (height >= FROM) & ~eyes & ~chest
print(f'hair: {hair.mean() * 100:.1f}% of the texture')
m = Image.fromarray((hair * 255).astype(np.uint8))
m = m.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(0.8))   # no specks, a soft edge
# into the gaps between pieces (never onto another piece of the model)
grown = np.asarray(m.filter(ImageFilter.MaxFilter(5)))
mask = np.where(ids == 0, grown, np.asarray(m)).astype(np.uint8)
Image.fromarray(mask).resize((SIZE, SIZE), Image.LANCZOS).save(dst, quality=85)
print('wrote', dst)
if sheet:
    t = np.asarray(im).astype(np.float32); red = t.copy(); red[..., 0] = np.maximum(red[..., 0], mask); red[..., 1:] *= 1 - mask[..., None] / 400
    tiles = [im, Image.fromarray(mask).convert('RGB'), Image.fromarray(red.astype(np.uint8))]
    sh = Image.new('RGB', (1536, 512)); [sh.paste(x.resize((512, 512)), (k * 512, 0)) for k, x in enumerate(tiles)]; sh.save(sheet, quality=88)
