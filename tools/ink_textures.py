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
    # Version 30 brightened these: paler mortar so the brickwork stops shouting, fresher greens, and candy colours back
    # on the two special towers. The darkest stop of each ramp is what the lines between bricks or cobbles become.
    'stone':         (['#a3b1a2', '#d6ccae', '#efe2c4', '#f8eed6'], 0.08),   # castle walls: pale cream stone, soft sage in the mortar
    'flag':          (['#aeb7a6', '#dcd2b6', '#f5ead2'], 0.08),              # room floors: warm pale flagstones
    'tiles':         (['#9a5234', '#e09a68', '#fbdcb0'], 0.35),              # kitchen floor: terracotta
    'cobble':        (['#b7b59c', '#dfcfa6', '#f7e9c6'], 0.10),              # courtyard: sandy cobbles
    'grass':         (['#49a878', '#7ecb85', '#b9e69a'], 0.10),              # meadow: fresh spring green
    'earth':         (['#4d5a44', '#9a8358', '#d9be8e'], 0.20),
    'shingleBlue':   (['#1b6475', '#3aa3b4', '#95dbe0'], 0.10),              # bright teal slate
    'shingleRed':    (['#93311d', '#e0623a', '#f9a878'], 0.25),              # terracotta
    'shingleViolet': (['#3b2a78', '#6f55c0', '#b09bea'], 0.15),              # the witch's tower: violet, Nocturna's colour
    'shinglePink':   (['#b3447f', '#f07fb2', '#ffc8de'], 0.20),              # the Secret Tower: pink
    'road':          (['#8a795c', '#d6c198', '#f5e7c6'], 0.20),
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
