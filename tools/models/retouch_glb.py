# Repaints areas of a model's painted texture by colour, for the small fixes a Meshy model needs after it is made
# (Meshy tends to turn cool skin pink and to dull bright eyes). Each rule picks pixels by hue, saturation and
# brightness and moves them towards a target colour; the mesh, rig and animations are untouched.
# Usage: python3 tools/models/retouch_glb.py in.glb out.glb <preset> [--sheet before-after.jpg]
#   Look at the sheet (texture before, texture after, the areas each rule touched) before using the result.
import colorsys, io, json, struct, sys
import numpy as np
from PIL import Image

# preset: list of (name, hue range in degrees (may wrap past 360), saturation range, brightness range, what to do)
#   'to': target hue; 'pull': how far the hue moves towards it (0..1); 'sat': saturation multiplier; 'val': brightness multiplier
#   'soft': fade the change in over this much saturation and brightness at the edges of the ranges, so no line shows
#   where a highlight in the hair just misses the range
PRESETS = {
    'moth': [
        # her skin: Meshy made it warm pink; the portrait's is a cool porcelain with a lilac tint. The blush on her
        # cheeks is more saturated than the range below, so it stays pink.
        ('skin', (335, 28), (0.03, 0.19), (0.62, 1.0), {'to': 275, 'pull': 0.8, 'sat': 0.95, 'val': 0.97}),
        # her irises: brighter, cleaner amber
        ('eyes', (14, 52), (0.42, 1.0), (0.28, 1.0), {'to': 36, 'pull': 0.7, 'sat': 1.25, 'val': 1.22}),
    ],
    # Clementine's gowns (17 November 2026): Meshy gave the crimson and dark-fairy builds a lighter, greyer brown hair
    # than the gold and violet ones (median brightness 0.30 and 0.33 against 0.24). Darken and warm it to match, so
    # her hair does not change colour when she changes gown.
    'clementine-crimson': [
        ('hair', (10, 50), (0.15, 0.75), (0.12, 0.5), {'to': 28, 'pull': 0.7, 'sat': 1.25, 'val': 0.8, 'soft': 0.08}),
    ],
    'clementine-fairy': [
        ('hair', (10, 50), (0.15, 0.75), (0.12, 0.5), {'to': 28, 'pull': 0.5, 'sat': 1.15, 'val': 0.73, 'soft': 0.08}),
    ],
}

args = [a for a in sys.argv[1:] if not a.startswith('--')]
src, dst, preset = args[0], args[1], args[2]
sheet = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None
if sheet in args: args.remove(sheet)

data = open(src, 'rb').read()
jlen = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20 + jlen])
bin_start = 20 + jlen + 8
binary = data[bin_start:bin_start + struct.unpack('<I', data[20 + jlen:24 + jlen])[0]]
views = gltf['bufferViews']
chunks = [binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]

def in_hue(h, lo, hi): return (h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)

tiles = []
for img in gltf.get('images', []):
    im = Image.open(io.BytesIO(chunks[img['bufferView']])).convert('RGB')
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    marks = np.zeros((*h.shape, 3), dtype=np.float32)
    for k, (name, (h0, h1), (s0, s1), (v0, v1), act) in enumerate(PRESETS[preset]):
        w = act.get('soft', 0)
        if w:   # how far inside the ranges each pixel is, fading from 0 to 1 across the soft edge
            edge = lambda x, lo, hi: np.clip(np.minimum(x - lo, hi - x) / w + 0.5, 0, 1)
            wt = np.where(in_hue(h, h0, h1), edge(s, s0, s1) * edge(v, v0, v1), 0)
        else:
            wt = (in_hue(h, h0, h1) & (s >= s0) & (s <= s1) & (v >= v0) & (v <= v1)).astype(np.float32)
        m = wt > 0
        d = ((act['to'] - h + 180) % 360) - 180                       # shortest way round the colour wheel
        h = (h + d * act['pull'] * wt) % 360
        s = np.clip(s * (1 + (act['sat'] - 1) * wt), 0, 1)
        v = np.clip(v * (1 + (act['val'] - 1) * wt), 0, 1)
        marks[m] = [(1, 0.2, 0.8), (1, 0.6, 0), (0.2, 0.8, 1)][k % 3]
        print(f'{name}: {int(m.sum())} pixels ({m.mean() * 100:.1f}% of the texture)')
    out = Image.fromarray(np.stack([h * 255 / 360, s * 255, v * 255], -1).astype(np.uint8), 'HSV').convert('RGB')
    buf = io.BytesIO(); out.save(buf, 'JPEG', quality=92); chunks[img['bufferView']] = buf.getvalue(); img['mimeType'] = 'image/jpeg'
    tiles.append((im, out, Image.fromarray((marks * 255).astype(np.uint8))))

blob = b''
for v, c in zip(views, chunks):
    blob += b'\0' * ((4 - len(blob) % 4) % 4)
    v['byteOffset'] = len(blob); v['byteLength'] = len(c); blob += c
blob += b'\0' * ((4 - len(blob) % 4) % 4)
gltf['buffers'][0]['byteLength'] = len(blob)
js = json.dumps(gltf, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
if sheet and tiles:
    a, b, m = [t.resize((640, 640)) for t in tiles[0]]
    sh = Image.new('RGB', (1920, 640)); sh.paste(a, (0, 0)); sh.paste(b, (640, 0)); sh.paste(m, (1280, 0)); sh.save(sheet, quality=88)
print('wrote', dst)
