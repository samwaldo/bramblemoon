# Paints the picture for each bedtime story (version 71, src/content/stories.js) in Sam's storybook ink style, with the
# painted portraits of the friends in it as references so they look like themselves. Uses OpenAI's image model through
# the environment's credential, streamed (tools/char_sheet.py's paint()). Look at each before shipping.
# Usage: python3 tools/paint_story.py <story id|all> [--quality high]   (writes assets/stories/<id>.webp)
import io, json, os, subprocess, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from char_sheet import paint, STYLE_DIR

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORTRAIT = {'clementine': 'clementine-0.webp', 'julia': 'julia-0.webp'}   # (the rest are <id>.webp)

def stories():
    js = "import('./src/content/stories.js').then((m) => process.stdout.write(JSON.stringify(m.STORIES)))"
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT))

def paint_one(st, quality):
    refs = []
    for who in st['cast']:
        p = os.path.join(ROOT, who) if '/' in who else os.path.join(ROOT, 'assets', 'portraits', PORTRAIT.get(who, who + '.webp'))   # (or a picture file: Biscuit has no portrait)
        if os.path.exists(p): refs.append(Image.open(p).convert('RGB'))
    refs += [Image.open(os.path.join(STYLE_DIR, f)).convert('RGB') for f in ('moth-rooftop.jpg', 'village-girl-walking.jpg')]
    prompt = ("The first pictures show the characters in this story (keep each of them exactly: face, hair, colours, outfit); "
              "the last two pictures are only a guide to the drawing style. Paint one picture-book illustration in that style: "
              "hand-inked storybook illustration with a dark, slightly loose ink outline, clean flat colour fills with one simple "
              "shadow tone, a warm palette of teal, cream, amber and soft rose, gentle and cosy, for a bedtime story for a small "
              f"child. The picture: {st['scene']}. Wide landscape composition, the characters clearly visible and happy. "
              "Absolutely no writing: no words, no letters, no title.")
    data = paint(prompt, refs, quality, size='1536x1024')
    out = os.path.join(ROOT, 'assets', 'stories', st['id'] + '.webp'); os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.open(io.BytesIO(data)).convert('RGB').resize((1152, 768), Image.LANCZOS).save(out, quality=82)
    print('wrote', out)

if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if not a.startswith('--')][0]
    quality = sys.argv[sys.argv.index('--quality') + 1] if '--quality' in sys.argv else 'high'
    for st in stories():
        if want in ('all', st['id']): paint_one(st, quality)
