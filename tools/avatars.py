# Cuts the round friend-tray avatars (assets/portraits/faces/<key>.webp) out of the painted portraits.
# Each crop is a square (centre x, centre y, side) in the 667x1000 portrait, framed on the face.
# Usage: python3 tools/avatars.py [--sheet out.jpg]   (the sheet shows every avatar as a circle, for checking)
import json, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'portraits')
OUT = os.path.join(SRC, 'faces')
SIZE = 256
CROPS = {
    'clementine-0': (375, 350, 540),
    'clementine-1': (345, 340, 540),
    'clementine-2': (345, 360, 540),
    'clementine-3': (395, 380, 560),
    'iris': (315, 320, 540),
    'isla': (285, 370, 540),
    'julia': (330, 192, 375),
    'julia-0': (330, 192, 375),
    'julia-1': (330, 192, 375),
    'julia-2': (330, 192, 375),
    'julia-3': (330, 192, 375),
    'julia-5': (330, 192, 375),
    'mochi': (355, 420, 600),
    'nocturna': (335, 340, 560),
    'stardust': (320, 380, 600),
}

os.makedirs(OUT, exist_ok=True)
index = json.load(open(os.path.join(SRC, 'index.json')))
faces = {}
for key, (cx, cy, side) in CROPS.items():
    im = Image.open(os.path.join(SRC, index[key])).convert('RGB')
    h = side / 2
    box = tuple(int(round(v)) for v in (cx - h, cy - h, cx + h, cy + h))
    im.crop(box).resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, key + '.webp'), 'WEBP', quality=88)
    faces[key] = 'faces/' + key + '.webp'
faces['clementine'] = faces['clementine-0']
json.dump(faces, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
print('wrote', len(CROPS), 'avatars')

if '--sheet' in sys.argv:
    keys = list(CROPS); sheet = Image.new('RGB', (SIZE * 5, SIZE * ((len(keys) + 4) // 5)), (23, 19, 47))
    mask = Image.new('L', (SIZE, SIZE), 0); ImageDraw.Draw(mask).ellipse((0, 0, SIZE - 1, SIZE - 1), fill=255)
    for i, k in enumerate(keys):
        sheet.paste(Image.open(os.path.join(OUT, k + '.webp')), ((i % 5) * SIZE, (i // 5) * SIZE), mask)
    sheet.save(sys.argv[sys.argv.index('--sheet') + 1], quality=85)
