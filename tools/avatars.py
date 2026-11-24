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
    'clementine-0': (385, 365, 480),
    'clementine-4': (385, 365, 480),
    'clementine-5': (385, 365, 480),
    'clementine-6': (385, 365, 480),
    'clementine-7': (385, 365, 480),
    'clementine-8': (385, 365, 480),
    'clementine-9': (385, 365, 480),
    'clementine-10': (385, 365, 480),
    'clementine-11': (385, 365, 480),
    'clementine-1': (385, 365, 480),
    'clementine-2': (385, 365, 480),
    'clementine-3': (385, 365, 480),
    'iris': (330, 390, 500),
    'isla': (300, 395, 480),
    'julia': (335, 262, 400),
    'julia-0': (335, 262, 400),
    'julia-1': (335, 262, 400),
    'julia-2': (335, 262, 400),
    'julia-3': (335, 262, 400),
    'julia-5': (335, 262, 400),
    'julia-6': (335, 232, 290),
    'julia-7': (335, 170, 210),
    'julia-8': (335, 232, 275),
    'julia-9': (335, 285, 320),
    'julia-10': (335, 262, 315),
    'julia-11': (335, 245, 290),
    'mochi': (375, 450, 520),
    'nocturna': (350, 330, 400),
    'stardust': (345, 400, 500),
    'mum': (330, 245, 380),
    'girl': (350, 400, 440),
    'stableboy': (350, 440, 440),
    'moth': (330, 470, 460),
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
