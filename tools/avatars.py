# Cuts the round friend-tray avatars (assets/portraits/faces/<key>.webp) out of the painted portraits.
# Each crop is a square (centre x, centre y, side) in the 667x1000 portrait, framed on the face.
# Usage: python3 tools/avatars.py [--sheet out.jpg]   (the sheet shows every avatar as a circle, for checking)
import json, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'portraits')
OUT = os.path.join(SRC, 'faces')
SIZE = 256
CROPS = {   # the storybook portraits of version 39
    'alexander': (339, 307, 460),
    'iris': (330, 390, 500),
    'isla': (300, 395, 480),
    'mochi': (375, 450, 520),
    'nocturna': (350, 330, 400),
    'stardust': (345, 400, 500),
    'mum': (330, 245, 380),
    'girl': (350, 400, 440),
    'stableboy': (350, 440, 440),
    'moth': (330, 470, 460),
}

# Use the very same window onto each pair's scene, including Julia's unnumbered rainbow original.
for k in range(14):
    crop = (350, 300, 520) if k < 6 else (340, 266, 480)
    CROPS['clementine-' + str(k)] = CROPS['julia' if k == 4 else 'julia-' + str(k)] = crop

os.makedirs(OUT, exist_ok=True)
index = json.load(open(os.path.join(SRC, 'index.json')))
faces = {}
for key, (cx, cy, side) in CROPS.items():
    im = Image.open(os.path.join(SRC, index[key])).convert('RGB')
    h = side / 2
    box = tuple(round(v * im.width / 667) for v in (cx - h, cy - h, cx + h, cy + h))
    opts = {'lossless': True} if key.startswith(('julia', 'clementine')) else {'quality': 88}
    im.crop(box).resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, key + '.webp'), 'WEBP', **opts)
    faces[key] = 'faces/' + key + '.webp'
faces['clementine'] = faces['clementine-0']
faces['julia-4'] = faces['julia']
json.dump(faces, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
print('wrote', len(CROPS), 'avatars')

if '--sheet' in sys.argv:
    keys = list(CROPS); sheet = Image.new('RGB', (SIZE * 5, SIZE * ((len(keys) + 4) // 5)), (23, 19, 47))
    mask = Image.new('L', (SIZE, SIZE), 0); ImageDraw.Draw(mask).ellipse((0, 0, SIZE - 1, SIZE - 1), fill=255)
    for i, k in enumerate(keys):
        sheet.paste(Image.open(os.path.join(OUT, k + '.webp')), ((i % 5) * SIZE, (i // 5) * SIZE), mask)
    sheet.save(sys.argv[sys.argv.index('--sheet') + 1], quality=85)
