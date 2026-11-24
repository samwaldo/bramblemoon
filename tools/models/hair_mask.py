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
#     --nose   where to look for the nose tip, as fractions of the height (a child 0.62:0.84, a grown-up 0.8:0.95)
#     --eyes   the size of the eyes-and-brows area kept out, times the height (a grown-up's head is smaller: 0.55),
#              or size:height to make it shorter than it is wide (so a black hairline above the brows is still hair)
#     --eyewhite  (brown hair) leave out small patches touching the white of an eye: brown eyes the face finder misses
#     --top    the highest point that can be hair, as a fraction of the height (Julia's dark-fairy horns: 0.925)
#     --chest  half the width of the bodice's middle kept out, as a fraction of the height (default 0.1)
#   Black hair (Queen Julia, version 41): brown is found by hue, but black hair has none and is the same colour as
#   the ink lines and the gaps between the texture's pieces. --dark 0.2 takes every pixel darker than that instead,
#   (--dsat 0.45: and greyer than that, so a navy gown is not hair), then drops what is not hair: with --arms 0.6,
#   anything leaning more than that on the arm bones (for black sleeves; front hair leans on them too, so --armx 0.1
#   counts only what is further than that from the middle, as a fraction of the height: hair hangs, arms angle out),
#   triangles less than --frac dark (an ink line crosses a coloured triangle; hair fills its own), the middle of the
#   bodice as above, and on the head every dark spot of under --spot pixels ringed by skin (eyes, brows, lashes: the
#   eyes area above is not used, as a grown-up's face is too unlike a child's for it).
#   Look at the sheet (texture, mask, and the texture with the mask in red) before using it.
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
FROM, SIZE, sheet = opt('--from', 0.3), opt('--size', 512), opt('--sheet', '')
DARK, FRAC, EYES, CHEST = opt('--dark', 0.0), opt('--frac', 0.6), opt('--eyes', '1'), opt('--chest', 0.1)
EYES, EYEV = (float(x) for x in (EYES + ':' + EYES).split(':')[:2])
SPOT, DSAT, ARMS, ARMX = opt('--spot', 4000), opt('--dsat', 1.0), opt('--arms', 1.0), opt('--armx', 0.0)
TOP = opt('--top', 2.0)   # nothing above this fraction of the height is hair (horns on a dark-fairy crown)
NOSE = [float(x) for x in opt('--nose', '0.62:0.84').split(':')]
src, dst = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and not sys.argv[i - 1].startswith('--')][:2]   # (an option's value is not a file)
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
near = ((P[:, 1] - lo) / h > NOSE[0]) & ((P[:, 1] - lo) / h < NOSE[1]) & (np.abs(P[:, 0] - cx) < 0.012 * h)
nose = P[np.where(near)[0][np.argmax(P[near, 2])]]
ex = nose[0] if DARK else cx   # centred on the nose: long hair pulls the figure's middle aside
eyes = ((at[..., 0] - ex) / 0.075) ** 2 + ((at[..., 1] - nose[1] - 0.03 * h * EYEV) / 0.045 * EYES / EYEV) ** 2 + ((at[..., 2] - nose[2] + 0.02 * h * EYES) / 0.05) ** 2 < (h * EYES) ** 2
chest = (at[..., 1] < nose[1] - 0.06 * h) & (np.abs(at[..., 0] - cx) < CHEST * h) & (at[..., 2] > np.percentile(P[:, 2], 60))

hsv = np.asarray(im.convert('HSV')).astype(np.float32)
hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
if DARK:
    # the arms, by the skeleton: a triangle whose corners lean mostly on arm and hand bones
    arm = np.zeros(len(P))
    if ARMS < 1 and 'JOINTS_0' in prim['attributes'] and g.get('skins'):
        names = [g['nodes'][j].get('name', '') for j in g['skins'][0]['joints']]
        isarm = np.array([any(k in n for k in ('Arm', 'Hand')) for n in names])
        J, Wt = acc(prim['attributes']['JOINTS_0']).astype(np.int64), acc(prim['attributes']['WEIGHTS_0']).astype(np.float64)
        wt = g['accessors'][prim['attributes']['WEIGHTS_0']]['componentType']
        if wt != 5126: Wt = Wt / (255.0 if wt == 5121 else 65535.0)   # normalized integers
        arm = (Wt * isarm[J]).sum(1)
    tarm = np.zeros(len(I) + 1); tarm[1:] = arm[I].mean(1)
    # hair hangs straight down beside the shoulders while the arms angle out: only an arm part further out than --armx
    tarm[1:] *= np.abs(P[I].mean(1)[:, 0] - cx) > ARMX * h
    dark = (val <= DARK) & (sat <= DSAT) & (ids > 0)   # black is grey: a navy gown is dark but strongly blue
    # only triangles that are mostly dark: an ink line crosses a coloured triangle, hair fills its triangle
    frac = np.bincount(ids.ravel(), dark.ravel().astype(np.float64), len(I) + 1) / np.maximum(np.bincount(ids.ravel(), None, len(I) + 1), 1)
    # on the head, the eyes, brows and lashes are small dark spots ringed by skin, while hair runs to the edge of its
    # piece of the texture: drop dark spots under --spot pixels that never touch the gaps between pieces
    from scipy import ndimage
    lab, n = ndimage.label(dark, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), None, n + 1)
    edge = np.zeros(n + 1, bool); edge[np.unique(lab[ndimage.binary_dilation(ids == 0, np.ones((3, 3))) & (lab > 0)])] = True
    spot = (lab > 0) & (size[lab] < SPOT) & ~edge[lab]
    # and the eyes: a dark patch (iris and lashes) that touches the white of an eye, even where it runs to an edge
    # (an eye white sits beside skin, unlike a silver tiara or a pale headband on the hair)
    skin = (hue >= 8) & (hue <= 45) & (sat >= 0.2) & (val >= 0.45)
    white = ndimage.binary_dilation((val > 0.85) & (sat < 0.12) & (ids > 0) & ndimage.binary_dilation(skin, np.ones((7, 7))), np.ones((5, 5)))
    eyed = np.zeros(n + 1, bool); eyed[np.unique(lab[white & (lab > 0)])] = True
    spot |= (lab > 0) & eyed[lab] & (size[lab] < SPOT * 2)
    # (the mostly-dark test only below the chin: on the head, big face triangles share skin and hairline)
    head = at[..., 1] > nose[1] - 0.05 * h
    hair = dark & ((frac[ids] >= FRAC) | head) & ~(spot & head) & (tarm[ids] < ARMS) & (height >= FROM) & (height <= TOP) & ~chest
else:
    hair = (hue >= 8) & (hue <= 42) & (sat >= 0.15) & (sat <= 0.8) & (val >= 0.17) & (val <= 0.52) & (height >= FROM) & (height <= TOP) & ~chest
    if '--eyewhite' not in sys.argv: hair &= ~eyes   # (with --eyewhite the eyes are found by their whites instead)
    if '--eyewhite' in sys.argv:   # brown eyes are hair-coloured: drop small patches that touch the white of an eye (version 43)
        from scipy import ndimage
        lab, n = ndimage.label(hair, np.ones((3, 3))); size = np.bincount(lab.ravel(), None, n + 1)
        skin = (hue >= 8) & (hue <= 45) & (sat >= 0.2) & (val >= 0.55)
        white = ndimage.binary_dilation((val > 0.85) & (sat < 0.12) & (ids > 0) & ndimage.binary_dilation(skin, np.ones((7, 7))), np.ones((5, 5)))
        eyed = np.zeros(n + 1, bool); eyed[np.unique(lab[white & (lab > 0)])] = True; eyed[0] = False
        hair &= ~(eyed[lab] & (size[lab] < SPOT))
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
