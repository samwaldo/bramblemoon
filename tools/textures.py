# Turns Sam's texture packs (dropped in assets/incoming/) into the small set the game uses: assets/textures/<key>.webp
# for the colour and <key>_n.webp for the normal map where the pack has one, plus index.json listing them.
# Each key replaces the game's painted texture of the same name (TEX.<key>), so swapping a pick is one line below.
# Usage: python3 tools/textures.py            (run again after changing PICKS; it rebuilds everything)
import json, os
from PIL import Image, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'incoming')
OUT = os.path.join(ROOT, 'assets', 'textures')
# key: (colour file, normal file or None, repeat (how many texture tiles per painted tile), brightness to pull towards (0-255))
PICKS = {
    'stone': ('Free BrickTextures/BrickWall (17)/BrickWall (17)_BaseColor.png', 'Free BrickTextures/BrickWall (17)/BrickWall (17)_Normal.png', 0.6, 190),
    'flag': ('Free Tiled Surface Textures/TiledSurfaces (22)/TiledSurfaces (22)_BaseColor.png', 'Free Tiled Surface Textures/TiledSurfaces (22)/TiledSurfaces (22)_Normal.png', 0.5, 200),
    'tiles': ('50 Free Stylized Wall Textures/33-50/Asset 18.png', None, 0.5, 160),
    'cobble': ('Free/Irregular cobblestone.png', None, 0.8, 190),
    'grass': ('Freebies/Grass.png', None, 0.3, None),
    'earth': ('Free/Earthy stones with grass.png', None, 1.0, None),
    'shingleBlue': ('Roof Textures/8.png', None, 1.0, None),
    'shingleRed': ('Free RoofTextures/RoofTexture (98)/RoofTexture (98)_BaseColor.png', 'Free RoofTextures/RoofTexture (98)/RoofTexture (98)_Normal.png', 1.0, None),
    'shingleViolet': ('Roof Textures/11.png', None, 1.0, None),
    'shinglePink': ('Roof Textures/24.png', None, 1.0, None),
    'road': ('Freebies/Sand-Dust Worn Step.png', None, 1.0, None),
}
SIZE = 1024

def lum(im):
    r, g, b = ImageStat.Stat(im).mean[:3]
    return 0.299 * r + 0.587 * g + 0.114 * b

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    os.remove(os.path.join(OUT, f))
index = {}
for key, (col, nrm, rep, target) in PICKS.items():
    im = Image.open(os.path.join(SRC, col)).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)
    if target:   # pull the average brightness part of the way towards the old painted texture's, so rooms keep their mood
        k = max(0.6, min(1.6, (target / max(1, lum(im))) ** 0.7))
        im = im.point(lambda v: min(255, int(v * k)))
    im.save(os.path.join(OUT, key + '.webp'), quality=82, method=6)
    entry = {'repeat': rep}
    if nrm:
        Image.open(os.path.join(SRC, nrm)).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, key + '_n.webp'), quality=90, method=6)
        entry['normal'] = True
    index[key] = entry
    print(key, os.path.getsize(os.path.join(OUT, key + '.webp')) // 1024, 'KB', '+ normal' if nrm else '')
json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f'{len(index)} textures, {total / 1e6:.1f} MB')
