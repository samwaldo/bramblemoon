# Paints the pictures for the bedtime stories (src/content/stories.js) in Sam's storybook ink style: one picture for
# every page (version 99; one per story before that), with the painted portraits of the friends in it as references so
# they look like themselves. Page 1 is painted first; every later page gets page 1 as a reference too, so the pages of
# one book match. Uses OpenAI's image model through the environment's credential, streamed (tools/char_sheet.py's
# paint()). Look at every picture before shipping.
# Usage: python3 tools/paint_story.py <story id|all|index> [--pages 2,5] [--force] [--quality high] [--jobs 6]
#   (`index` only rewrites assets/stories/index.json, the list of pages painted, which every run also does)
#   writes assets/stories/<id>-<page>.webp, and the small cover assets/stories/<id>.webp from page 1.
#   Pages already painted are skipped unless --force (or named in --pages).
import io, json, os, subprocess, sys, threading
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from char_sheet import paint, STYLE_DIR

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'stories')
PORTRAIT = {'clementine': 'clementine-0.webp'}   # (the rest are assets/portraits/<id>.webp; 'julia' is her rainbow gown)
# who is who, said to the painter with the reference pictures (by the cast id or picture file a story names)
WHO = {
    'clementine': 'Princess Clementine, a little girl with long curly brown hair, warm brown skin and a small gold tiara',
    'julia': 'Queen Julia, a tall queen with very long straight black hair, a gold crown, gold hoop earrings and a rainbow gown',
    'julia-5': 'Queen Julia, a tall queen with very long straight black hair, a little pearl tiara and a teal scaled sea-queen gown',
    'julia-11': 'Queen Julia, a tall queen with very long straight black hair and a long lilac nightgown with little moons',
    'mochi': 'Mochi, a round, sleepy brown capybara with a little orange clementine (with a green leaf) on his head',
    'moth': 'Moth, a small young witch girl with pale silvery-blue hair, a huge floppy dark blue pointed hat with a crescent moon, and a dark blue cloak',
    'mum': 'Mum the innkeeper, a woman with messy black hair with a white streak, a red shirt with rolled sleeves and a cream apron',
    'girl': 'the village girl, a little girl with ginger hair tied up with a red ribbon, freckles, a yellow neckerchief and a teal pinafore dress',
    'stableboy': 'the stable boy, a gentle boy with curly black hair and a light blue tunic',
    'docs/style/refs/biscuit.jpg': 'Biscuit, a fluffy golden puppy with floppy caramel ears and a pink collar',
}
STYLE = ("hand-inked storybook illustration with a dark, slightly loose ink outline, clean flat colour fills with one simple "
         "shadow tone, a warm palette of teal, cream, amber and soft rose, gentle, funny and cosy, for a bedtime story for a "
         "small child")

def stories():
    js = "import('./src/content/stories.js').then((m) => process.stdout.write(JSON.stringify(m.STORIES)))"
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT))

def ref_path(who):
    if '/' in who: return os.path.join(ROOT, who)   # a picture file (Biscuit has no portrait)
    return os.path.join(ROOT, 'assets', 'portraits', PORTRAIT.get(who, who + '.webp'))

# Meshy (version 99): `--engine meshy [--model nano-banana-2]` paints through Meshy's image-to-image instead, paid in Meshy
# credits. The environment's saved Meshy key is added by the proxy; the command-line tool only needs a stand-in key
# (`meshy auth login --with-key msy_proxy_injected_placeholder_0000000000`, see CLAUDE.md).
ENGINE, MODEL = 'openai', 'nano-banana-2'
MESHY = ['npm', 'exec', '--yes', '--package=meshy-cli@0.4.0', '--', 'meshy']
def meshy(*args):
    env = dict(os.environ, NODE_USE_ENV_PROXY='1', NODE_EXTRA_CA_CERTS='/root/.ccr/ca-bundle.crt', NODE_NO_WARNINGS='1')
    out = subprocess.run(MESHY + list(args) + ['--format', 'json', '--no-update-check'], capture_output=True, text=True, env=env, cwd='/tmp')
    if out.returncode: raise RuntimeError(out.stderr[-600:] or out.stdout[-600:])
    return json.loads(out.stdout[out.stdout.index('{'):])

def meshy_paint(prompt, refs, tag):
    import tempfile, urllib.request, re
    d = tempfile.mkdtemp(prefix='meshy_')
    paths = []
    for i, im in enumerate(refs):
        q = os.path.join(d, f'ref{i}.png'); im.convert('RGB').save(q); paths.append(q)
    task = meshy('image-to-image', 'create', '--ai-model', MODEL, '--prompt', prompt, '--reference-image-urls', ','.join(paths), '--aspect-ratio', '4:3', '--async')
    tid = re.search(r'"(?:id|task_id|result)"\s*:\s*"([0-9a-f-]{20,})"', json.dumps(task)).group(1)
    print('meshy task', tag, tid, flush=True)
    done = meshy('image-to-image', 'wait', tid)
    url = re.search(r'https://[^"\s]+?\.(?:png|jpe?g|webp)[^"\s]*', json.dumps(done)).group(0)
    with urllib.request.urlopen(url, timeout=120) as r: return Image.open(io.BytesIO(r.read())).convert('RGB')

def trim_border(im):   # Nano Banana sometimes paints a plain paper margin round the picture: cut it off
    from PIL import ImageChops
    g = im.convert('L'); w, h = g.size
    def plain(box): px = g.crop(box); lo, hi = px.getextrema(); return hi - lo < 40 and lo > 200
    l, t, r, b = 0, 0, w, h
    while l < w // 8 and plain((l, h // 4, l + 1, 3 * h // 4)): l += 1
    while r > 7 * w // 8 and plain((r - 1, h // 4, r, 3 * h // 4)): r -= 1
    while t < h // 8 and plain((w // 4, t, 3 * w // 4, t + 1)): t += 1
    while b > 7 * h // 8 and plain((w // 4, b - 1, 3 * w // 4, b)): b -= 1
    m = 4 if (l, t, r, b) != (0, 0, w, h) else 0   # (and the pencil edge just inside it)
    return im.crop((l + m, t + m, r - m, b - m))

def write_index(all_stories):   # assets/stories/index.json: { story id: [pages painted] }, read by the book (a page without its own painting shows the nearest one)
    idx = {st['id']: [n for n in range(1, len(st['pages']) + 1) if os.path.exists(out_path(st, n))] for st in all_stories}
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), indent=0)

def out_path(st, n): return os.path.join(OUT, f"{st['id']}-{n}.webp")

def paint_page(st, n, quality):
    page = st['pages'][n - 1]
    who = page.get('who', st['cast'])
    refs, names = [], []
    for w in who:
        p = ref_path(w)
        if os.path.exists(p): refs.append(Image.open(p).convert('RGB')); names.append(WHO.get(w, w))
    first = out_path(st, 1)
    cont = n > 1 and os.path.exists(first)
    if cont: refs.append(Image.open(first).convert('RGB'))
    refs += [Image.open(os.path.join(STYLE_DIR, f)).convert('RGB') for f in ('moth-rooftop.jpg', 'village-girl-walking.jpg')]
    parts = []
    if names:
        parts.append(f"The first {len(names)} picture{'s show' if len(names) > 1 else ' shows'} the characters, in order: " + '; '.join(names) +
                     ". Keep each one exactly as in their picture (face, hair, colours), in the clothes their picture shows unless the scene below says otherwise. "
                     "Only these characters appear, and only where the scene puts them.")
    else:
        parts.append('No people or named characters appear in this picture.')
    if cont: parts.append('The next picture is the first page of the same book: keep its setting, colours and look, so the pages belong together.')
    parts.append('The last two pictures are only a guide to the drawing style: nobody and nothing in them belongs in this picture.')
    parts.append(f"Paint one picture-book illustration, page {n} of the bedtime story \"{st['title']}\", in that style: {STYLE}. "
                 f"The place: {st['setting']}. This page shows: {page['pic']}. Wide landscape composition with the characters "
                 "clearly visible and full of expression. Absolutely no writing: no words, no letters, no title, no speech bubbles.")
    if ENGINE == 'meshy':
        while len(refs) > 5: refs.pop()   # (Meshy takes at most five pictures: drop style guides from the end)
        im = meshy_paint(' '.join(parts).replace('The last two pictures', 'The last pictures'), refs, f"{st['id']}-{n}")
        im = trim_border(im)
        w, h = im.size; ch = round(w * 2 / 3); im = im.crop((0, (h - ch) // 2, w, (h - ch) // 2 + ch))   # (4:3 to the book's 3:2)
    else:
        data = paint(' '.join(parts), refs, quality, size='1536x1024')
        im = Image.open(io.BytesIO(data)).convert('RGB')
    im.resize((1024, 683), Image.LANCZOS).save(out_path(st, n), quality=80)
    if n == 1: im.resize((480, 320), Image.LANCZOS).save(os.path.join(OUT, st['id'] + '.webp'), quality=80)
    print('wrote', st['id'], n, flush=True)

if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if not a.startswith('--')][0]
    opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    quality, jobs, force = opt('--quality', 'high'), int(opt('--jobs', '6')), '--force' in sys.argv
    ENGINE, MODEL = opt('--engine', ENGINE), opt('--model', MODEL)
    only = [int(x) for x in opt('--pages', '').split(',') if x]
    os.makedirs(OUT, exist_ok=True)
    every = stories()
    if want == 'index': write_index(every); sys.exit(0)
    todo = [st for st in every if want in ('all', st['id'])]
    pool, lock, failed = ThreadPoolExecutor(jobs), threading.Lock(), []
    def run(st, n):
        try: paint_page(st, n, quality)
        except Exception as e:
            with lock: failed.append((st['id'], n)); print('FAILED', st['id'], n, e, flush=True)
    def book(st):   # page 1 first (the later pages are painted to match it), then the rest side by side
        pages = [n for n in range(1, len(st['pages']) + 1) if (n in only if only else (force or not os.path.exists(out_path(st, n))))]
        if 1 in pages: run(st, 1); pages.remove(1)
        return [pool.submit(run, st, n) for n in pages]
    with ThreadPoolExecutor(len(todo) or 1) as books:
        futs = [f for fs in books.map(book, todo) for f in fs]
    for f in futs: f.result()
    pool.shutdown()
    write_index(every)
    if failed: print('failed:', ' '.join(f'{i}-{n}' for i, n in failed)); sys.exit(1)
