# Paints the storybook portraits shown on the portrait card (assets/portraits/) with an image model, and keeps
# assets/portraits/index.json ({ key: file }) in sync. Keys are friend ids, plus clementine-0..3 for her four gowns and
# julia-0..3 for Queen Julia in each of them (repainted from her own portrait, see EDITS; OpenAI only).
# Needs an API credential in the cloud environment settings (the key is never written in this repo):
#   --provider openai  (default) api.openai.com, header "Authorization: Bearer ...", model gpt-image-2 (--model to change)
#   --provider gemini  generativelanguage.googleapis.com, header "x-goog-api-key", model gemini-2.5-flash-image
# Usage: python3 tools/portraits.py [key ...] [--provider gemini] [--redo]
#   Existing portraits are skipped unless --redo. Look at every result before shipping it.
import base64, json, os, sys, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'portraits')

STYLE = ("A hand-painted storybook character portrait in the style of a 1950s animated fairy-tale film crossed with soft, "
         "painterly Japanese watercolour animation: rich gouache and watercolour texture, gentle ink linework, warm golden "
         "rim light, expressive large eyes with bright catchlights, lush painted hair, soft painted fantasy-castle background "
         "with a gentle bokeh glow. Head-and-shoulders bust, three-quarter view, looking at the viewer with a warm expression. "
         "Vertical 4:5 composition, the face in the upper third. Wholesome and charming, for a young child's game. "
         "No text, no border, no signature.")

CAST = {
    'isla': "Princess Tindra, a kind ice princess of about eight, pale lavender-white fluffy bob hair, rosy cheeks, big blue eyes, "
            "a delicate ice-crystal tiara, a periwinkle gown with white fur trim and little snowflake patterns, holding a snowflake wand; "
            "snowflakes drifting in cool blue light.",
    'nocturna': "Nocturna, a dramatic but warm-hearted night witch, pale lilac skin, violet eyeshadow and a sly smile, a dark wrapped "
                "headdress with two long curling black horns tipped with glowing violet stars, a spiky high collar and a starry purple "
                "robe, a crescent-moon staff with a glowing orb; moonlit tower with stars.",
    'mochi': "Mochi, a round, sleepy, very gentle capybara with warm brown fur, a blunt dark muzzle, little ears and half-closed contented "
             "eyes, wearing a small clementine orange with a green leaf balanced on his head like a hat; cosy stable with golden hay.",
    'stardust': "Stardust, a bouncy young white unicorn with a sparkling golden spiral horn, a flowing rainbow mane, big violet eyes with "
                "long lashes and pink cheeks, gold hooves, tiny gold stars on her flank; a flowery meadow with a rainbow.",
    'iris': "Iris, a tiny rainbow fairy of about six, pink hair in two round buns, big green eyes, a crown of rainbow beads, a striped "
            "rainbow dress, shimmering iridescent butterfly wings, holding a glowing wand; sparkles and flowers.",
    'julia': "Queen Julia, a glamorous, confident, beautiful East Asian woman with long straight glossy black hair and a side-swept fringe, "
             "red lipstick and a playful knowing smile, gold hoop earrings, a fitted rainbow sequined gown with long sleeves, a gold "
             "neckline and a small gold queen-bee brooch, a deep red cape, poised like a queen bee who runs the castle; red velvet and gold throne room glow.",
}
CLEM = ("Princess Clementine, a spirited little girl of about four with long curly brown ringlets, big warm brown eyes, rosy cheeks and a "
        "mischievous grin, a little princess with a spooky side, wearing ")
OUTFITS = [
    "a huge golden ball gown with black lace trim, puff sleeves and a pink-jewelled gold tiara; soft sunrise light.",
    "a crimson ball gown wound with black thorny vines and a single red rose at the waist, puff sleeves, a gold tiara; bright midday light.",
    "a violet twilight ball gown scattered with gold star sequins, a gold tiara with a small crescent moon; dusky evening light.",
    "a black dark-fairy gown with a high spiky collar, glowing green trim and two small curling dark horns; moonlit midnight with green sparkles.",
]
for k, o in enumerate(OUTFITS): CAST[f'clementine-{k}'] = CLEM + o
CAST['clementine'] = CAST['clementine-0']
# Julia borrowing Clementine's gowns: her own portrait (Sam's painting) with only the gown repainted
JULIA_GOWNS = [
    "a golden sequined gown with long sleeves, trimmed with black lace at the neckline, cuffs and hem",
    "a crimson sequined gown with long sleeves, wound with black thorny vines, with a single red rose at the waist",
    "a deep violet sequined gown with long sleeves, scattered with gold star sequins",
    "a black sequined dark-fairy gown with long sleeves, glowing green trim and swirls of glowing green and violet",
]
EDITS = {f'julia-{k}': ('julia.webp', "Repaint this exact painting, changing only her gown: she now wears " + g + ". Keep everything else "
                        "identical: her face, expression, hair, gold crown, hoop earrings, queen-bee brooch, pose, hands, deep red cape, "
                        "the throne and background, the composition and the watercolour painting style.") for k, g in enumerate(JULIA_GOWNS)}
# Julia's own second gown (version 33), the sea-queen mermaid gown of her storybook model (julia-5; julia-4 is the rainbow one)
EDITS['julia-5'] = ('julia.webp', "Repaint this exact painting, changing only her gown and crown: she now wears a sea-queen mermaid gown, "
                    "fitted to the knee and flaring into layered sea-foam ruffles, shading from bright aqua-teal at the top to deep ocean blue "
                    "at the hem with a pattern of overlapping scales, a neckline of two pale pink scallop shells, a string of pearls at her neck "
                    "and long sea-teal sleeves, and a small gold crown set with pearls and one coral-pink gem. Keep everything else identical: "
                    "her face, expression, hair, hoop earrings, pose, hands, deep red cape, the throne and background, the composition and the "
                    "watercolour painting style.")

def openai(prompt):
    # streamed, so the connection stays busy while a high-quality image paints (the sandbox proxy drops idle
    # requests after about 30 seconds); the final event carries the finished image
    body = json.dumps({'model': MODEL, 'prompt': prompt, 'size': '1024x1536', 'quality': QUALITY, 'n': 1, 'stream': True, 'partial_images': 2}).encode()
    req = urllib.request.Request('https://api.openai.com/v1/images/generations', data=body, headers={'Content-Type': 'application/json', 'Accept': 'text/event-stream'})
    final = None
    with urllib.request.urlopen(req, timeout=600) as r:
        for raw in r:
            line = raw.decode('utf-8', 'ignore').strip()
            if not line.startswith('data:'): continue
            data = line[5:].strip()
            if not data or data == '[DONE]': continue
            ev = json.loads(data)
            if ev.get('type', '').endswith('completed') and ev.get('b64_json'): final = ev['b64_json']
            elif ev.get('type', '').endswith('partial_image') and ev.get('b64_json'): final = final or None
            if ev.get('error'): raise RuntimeError(ev['error'])
    if not final: raise RuntimeError('no finished image in the stream')
    return base64.b64decode(final), 'png'

def openai_edit(prompt, ref):
    # the same streamed request, sent to the edits endpoint with the reference portrait as the image to repaint
    import io, uuid
    from PIL import Image
    buf = io.BytesIO(); Image.open(os.path.join(OUT, ref)).convert('RGB').save(buf, 'PNG')
    b = uuid.uuid4().hex; parts = []
    for k, v in (('model', MODEL), ('prompt', prompt), ('size', '1024x1536'), ('quality', QUALITY), ('n', '1'), ('stream', 'true'), ('partial_images', '2')):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="image[]"; filename="ref.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + buf.getvalue() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    req = urllib.request.Request('https://api.openai.com/v1/images/edits', data=b''.join(parts), headers={'Content-Type': f'multipart/form-data; boundary={b}', 'Accept': 'text/event-stream'})
    final = None
    with urllib.request.urlopen(req, timeout=600) as r:
        for raw in r:
            line = raw.decode('utf-8', 'ignore').strip()
            if not line.startswith('data:'): continue
            data = line[5:].strip()
            if not data or data == '[DONE]': continue
            ev = json.loads(data)
            if ev.get('type', '').endswith('completed') and ev.get('b64_json'): final = ev['b64_json']
            if ev.get('error'): raise RuntimeError(ev['error'])
    if not final: raise RuntimeError('no finished image in the stream')
    return base64.b64decode(final), 'png'

def gemini(prompt):
    body = json.dumps({'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '4:5'}}}).encode()
    req = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent', data=body, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=300) as r: d = json.load(r)
    for part in d['candidates'][0]['content']['parts']:
        if 'inlineData' in part: return base64.b64decode(part['inlineData']['data']), part['inlineData'].get('mimeType', 'image/png').split('/')[-1]
    raise RuntimeError('no image in response')

def to_webp(data):
    try:
        from PIL import Image
        import io
        im = Image.open(io.BytesIO(data)).convert('RGB'); im.thumbnail((800, 1000))
        buf = io.BytesIO(); im.save(buf, 'WEBP', quality=86); return buf.getvalue(), 'webp'
    except ImportError:
        return None

args = [a for a in sys.argv[1:] if not a.startswith('--')]
provider = sys.argv[sys.argv.index('--provider') + 1] if '--provider' in sys.argv else 'openai'
MODEL = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'gpt-image-2'
QUALITY = sys.argv[sys.argv.index('--quality') + 1] if '--quality' in sys.argv else 'high'
if QUALITY in args: args.remove(QUALITY)
if MODEL in args: args.remove(MODEL)
if provider in args: args.remove(provider)
paint = {'openai': openai, 'gemini': gemini}[provider]
os.makedirs(OUT, exist_ok=True)
idx_path = os.path.join(OUT, 'index.json')
index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
for key in args or [k for k in [*CAST, *EDITS] if k != 'clementine']:
    if key in index and '--redo' not in sys.argv: continue
    try:
        data, ext = openai_edit(EDITS[key][1], EDITS[key][0]) if key in EDITS else paint(f'{STYLE}\n\nCharacter: {CAST[key]}')
    except urllib.error.HTTPError as e:
        print(key, 'HTTP', e.code, e.read()[:300]); continue
    small = to_webp(data)
    if small: data, ext = small
    fn = f'{key}.{ext}'; open(os.path.join(OUT, fn), 'wb').write(data)
    index[key] = fn
    if key == 'clementine-0': index['clementine'] = fn
    json.dump(index, open(idx_path, 'w'), indent=1)
    print('painted', key, '->', fn, len(data) // 1024, 'KB', flush=True)
