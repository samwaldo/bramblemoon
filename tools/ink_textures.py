# Recolours the texture pack for the storybook ink look (src/engine/look.js, docs/style-guide.md): each texture keeps
# its pattern (bricks, cobbles, shingles) but takes its colours from a short ramp, dark to light, in the style's
# palette of teal, cream and amber. Reads assets/textures/<key>.webp, writes assets/textures/ink/<key>.webp and
# assets/textures/ink/index.json. The game loads these when the ink look is on (TexPack in src/engine/assets.js);
# normal maps are shared with the original pack.
# Usage: python3 tools/ink_textures.py [--sheet out.jpg]     (the sheet shows each texture before and after)
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'textures')
OUT = os.path.join(SRC, 'ink')

# key: (colour stops from the darkest part of the texture to the lightest, how much of the original colour to keep)
RAMPS = {
    'stone':         (['#27474f', '#8fa59f', '#e9dcc2', '#f6ecd6'], 0.10),   # castle walls: pale cream stone, teal in the mortar
    'flag':          (['#3a575b', '#b9b39c', '#f1e4ca'], 0.10),              # room floors: warm pale flagstones
    'tiles':         (['#5e3324', '#c98a5c', '#f2cfa2'], 0.35),              # kitchen floor: terracotta, a little quieter
    'cobble':        (['#6a7b74', '#cbb992', '#f1e0ba'], 0.12),              # courtyard: sandy cobbles
    'grass':         (['#4f8c79', '#79ab8a', '#a2c497'], 0.12),              # meadow: sage green with teal shadows
    'earth':         (['#26352f', '#7d6a4c', '#c7ab7e'], 0.20),
    'shingleBlue':   (['#103741', '#2f7480', '#79b6bc'], 0.10),              # teal slate
    'shingleRed':    (['#632416', '#b9552f', '#ea955e'], 0.25),              # terracotta
    'shingleViolet': (['#08242f', '#1b5263', '#4a8c9b'], 0.10),              # the witch's tower: midnight teal, like Nocturna's hat
    'shinglePink':   (['#8a561a', '#d99a35', '#f8d57e'], 0.15),              # the Secret Tower: amber, like the village girl's scarf
    'road':          (['#5e5140', '#c2ad86', '#eedfbd'], 0.20),
}
# the road texture has grass along both edges, which must match the meadow: its green pixels take the grass ramp
GREEN = {'road': 'grass'}

def hex3(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)

def ramp_of(a, stops):
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    lo, hi = np.percentile(lum, 2), np.percentile(lum, 98)          # use the whole ramp whatever the texture's contrast
    t = np.clip((lum - lo) / max(1.0, hi - lo), 0, 1) * (len(stops) - 1)
    cols = np.stack([hex3(s) for s in stops])
    i = np.clip(t.astype(int), 0, len(stops) - 2); f = (t - i)[..., None]
    return cols[i] * (1 - f) + cols[i + 1] * f

def recolour(im, stops, keep, green=None):
    a = np.asarray(im.convert('RGB'), dtype=np.float32)
    ramp = ramp_of(a, stops)
    if green:   # how green a pixel is (green well above red) decides how much of the other ramp it takes
        g = np.clip((a[..., 1] - a[..., 0]) / 45.0, 0, 1)[..., None]
        ramp = ramp * (1 - g) + ramp_of(a, RAMPS[green][0]) * g
    return Image.fromarray(np.clip(ramp * (1 - keep) + a * keep, 0, 255).astype(np.uint8))

os.makedirs(OUT, exist_ok=True)
index = json.load(open(os.path.join(SRC, 'index.json')))
pairs = []
for key, entry in index.items():
    src = Image.open(os.path.join(SRC, key + '.webp'))
    if key not in RAMPS: print('no ramp for', key, '(the game will use the original)'); continue
    out = recolour(src, *RAMPS[key], green=GREEN.get(key))
    out.save(os.path.join(OUT, key + '.webp'), quality=88, method=6)
    pairs.append((key, src.convert('RGB'), out))
    print(f'{key:14} {os.path.getsize(os.path.join(OUT, key + ".webp")) // 1024} KB')
json.dump({k: index[k] for k in index if k in RAMPS}, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
if '--sheet' in sys.argv:
    s = 200; sheet = Image.new('RGB', (s * len(pairs), s * 2), 'white')
    for n, (key, a, b) in enumerate(pairs): sheet.paste(a.resize((s, s)), (n * s, 0)); sheet.paste(b.resize((s, s)), (n * s, s))
    sheet.save(sys.argv[sys.argv.index('--sheet') + 1], quality=88)
