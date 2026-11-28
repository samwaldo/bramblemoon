# Paints the portraits shown on the portrait card (assets/portraits/) with an image model, and keeps
# assets/portraits/index.json ({ key: file }) in sync. Keys are friend ids, plus clementine-0..3 for her four gowns,
# julia-5 to julia-11 for Queen Julia's own gowns and looks and julia-0..3 for Julia in Clementine's gowns (the classic look).
# Since version 39 every portrait is in Sam's storybook style (docs/style-guide.md): each is painted from Sam's own art
# (docs/style/) as the style to copy and, for the castle friends, the character's design picture (the Meshy reference
# picture, so the card matches the model in the game). A second gown is a repaint
# of the first portrait with only the gown and the background changed (REPAINTS), so the face stays the same; paint
# the first one before its repaints.
# Needs an API credential in the cloud environment settings (the key is never written in this repo):
#   OpenAI: api.openai.com, header "Authorization: Bearer ...", model gpt-image-2 (--model to change), --quality high
# Usage: python3 tools/portraits.py [key ...] [--redo] [--refs <folder>] [--out <folder>]
#   --refs  where the design pictures are: <folder>/<name>/reference-front.png (default assets/incoming; the ones not on
#           this branch are on claude/sweet-shannon-atoknn: git show <branch>:assets/incoming/<name>/reference-front.png)
#   --out   paint into another folder to look at first (index.json is then not touched)
#   Existing portraits are skipped unless --redo. Look at every result before shipping it.
import base64, json, os, sys, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'portraits')

STYLE_REFS = ['docs/style/moth-portrait.jpg', 'docs/style/mum-innkeeper.jpg']
STYLE = ("Paint a new character portrait in exactly the art style of the style pictures: Sam's storybook style, a teal graphic novel "
         "softened with late-1980s Disney cel animation. A dark ink line, a little loose and of uneven weight, with dry-brush texture; "
         "flat colour fills with one or two simple shadow shapes, never smooth airbrushed shading, never watercolour or glossy 3D; "
         "a muted palette led by teals and creams with warm accents. Faces are round with soft cheeks, a small button nose, big dark "
         "eyes with lashes and a single highlight, pink cheeks, and a small closed-mouth smile. Children have young proportions. "
         "Composition: a head-and-shoulders bust, three-quarter view, looking toward the viewer, vertical, the face in the upper half, "
         "with room above for any hat, crown or horns, and a simple painted background of their place, softer and less detailed than "
         "the figure. Wholesome and charming, for a young child's game. No text, no border, no signature, no frame.")
# key: (design picture name or None, Sam's own picture of them or None, description). The villagers and Moth are painted
# from Sam's art alone; the castle friends from their design picture, which the style pictures restyle.
STORY = {
    'isla': ('tindra', None,
             "Princess Tindra, a kind ice princess of about eight: fluffy pale lavender-white bob, big blue eyes, rosy cheeks, a delicate "
             "ice-crystal tiara, a periwinkle-blue cape and gown with white fur trim and snowflakes. Background: a frosty castle balcony "
             "under a pale teal winter sky with drifting snow."),
    'nocturna': ('nocturna', None,
                 "Nocturna, the castle's grown-up night witch, dramatic but warm-hearted: pale lilac skin, violet eyeshadow, a sly smile, a "
                 "dark headdress with two tall curling black horns, a high spiky collar, a deep purple robe with little crescent moons, "
                 "holding a crescent-moon staff with a glowing violet orb. Background: her moonlit tower room with a big moon and stars."),
    'mochi': ('mochi', None,
              "Mochi, a chubby, soft brown capybara, heavy-lidded, sleepy and a little smug, a blunt dark muzzle and small round ears, "
              "with a whole clementine orange with a green leaf balanced on his head like a hat; shoulders and head only, in a cosy "
              "stable with golden hay and a warm lantern."),
    'stardust': ('stardust', None,
                 "Stardust, a bouncy young white unicorn with a golden spiral horn, a flowing pastel rainbow mane, big violet eyes with "
                 "lashes and pink cheeks, tiny gold stars on her coat; head, neck and shoulders, in a flowery meadow at golden hour with "
                 "the castle far behind."),
    'iris': ('iris', None,
             "Iris, a tiny rainbow fairy of about six: pink hair in two round buns ringed with rainbow beads, big green eyes, freckles, "
             "a striped rainbow dress with puff sleeves, shimmering see-through butterfly wings behind her shoulders, holding a little "
             "glowing wand. Background: the castle courtyard garden with flowers and a few sparkles."),
    'julia': ('julia', None,
              "Queen Julia, a glamorous, confident, beautiful East Asian woman in her thirties: long straight glossy black hair, red "
              "lipstick and a playful knowing smile, gold hoop earrings, a small gold crown, a fitted gown of rainbow stripes with long "
              "rainbow sleeves and a gold neckline, a small gold queen-bee brooch. Poised like a queen who runs the castle. Background: "
              "the throne room, red velvet and gold, softly lit."),
    'clementine-0': ('clementine', None,
                     "Princess Clementine, a spirited little girl of about four (a young child's proportions: a big round head, chubby "
                     "cheeks): long curly brown ringlets, big warm eyes, rosy cheeks, a mischievous little smile; a little princess with a "
                     "spooky side, wearing her golden ball gown with black lace trim, puff sleeves and a black bow, and a small gold tiara "
                     "with a pink jewel. Background: the castle at sunrise, soft warm light."),
    'mum': (None, 'docs/style/mum-innkeeper.jpg',
            "Mum, the village innkeeper, in her early forties: strong dark brows, black hair pinned up loosely with one silver streak, "
            "a deep red dress with rolled sleeves and a cream apron. Warm, amused, in command. She is the woman in the third style "
            "picture: keep her face and look. Background: her inn, a warm fire, shelves of jars and a lantern."),
    'girl': (None, 'docs/style/village-girl-walking.jpg',
             "The village girl, Mum's daughter, about seven: auburn hair in a messy bun tied with a red ribbon, freckles, a round face, "
             "a wry closed-mouth half-smile, a yellow scarf, a teal-blue dress over a cream blouse. She is the girl in the third style "
             "picture: keep her face and look. Background: the village square, timber houses and a pale teal sky."),
    'stableboy': (None, 'docs/style/stable-boy.jpg',
                  "The stable boy, about eight, timid and gentle with animals: curly dark brown hair, big brown eyes, warm brown skin, "
                  "castle livery in pale blue with gold frogging, a little robin perched on his finger. He is the boy in the third style "
                  "picture: keep his face and look. Background: the village stable, wooden beams and hay, a pale sky."),
    'moth': (None, 'docs/style/moth-rooftop.jpg',
             "Moth (Tansy Morrow), a young witch of about ten: pale blue-white hair, very large amber eyes, round cheeks, a tiny nose, a "
             "small closed mouth; aloof and guarded but secretly interested. A tall pointed midnight-blue witch's hat with a silver "
             "crescent moon, a midnight-blue cloak. She is the girl in the first style picture: keep her face exactly. Background: a "
             "rooftop at night under a big moon, mid teal, never black, with warm orange windows below."),
}
# repaints of a first portrait: key: (from, design picture name or None, what changes)
KEEP = ("Keep everything else identical: her face, expression, hair, pose, hands, the composition and the ink-and-flat-colour "
        "painting style.")
REPAINTS = {
    'clementine-1': ('clementine-0', None, "Repaint this exact portrait, changing only her gown, tiara and background: "
                     "a crimson ball gown wound with black thorny vines and a single red rose, puff sleeves, a small gold tiara with a red "
                     "jewel; the castle garden in bright midday light. " + KEEP),
    'clementine-2': ('clementine-0', None, "Repaint this exact portrait, changing only her gown, tiara and background: "
                     "a violet ball gown scattered with little gold stars, puff sleeves, a gold tiara with a small crescent moon; the castle "
                     "at dusk, an evening teal-violet sky. " + KEEP),
    'clementine-3': ('clementine-0', None, "Repaint this exact portrait, changing only her gown, tiara and background: a "
                     "black dark-fairy gown with a high spiky collar and glowing green trim, and two small curling dark horns in place of "
                     "the tiara; the castle at midnight under a big moon, mid teal, with a few green sparkles. " + KEEP),
    'julia-5': ('julia', None, "Repaint this exact portrait, changing only her gown and crown: a sea-queen mermaid gown in aqua-teal "
                "scales, a high rounded neckline edged with tiny pale pink seashells, a string of pearls, long sea-teal sleeves, and a small "
                "gold crown set with pearls. " + KEEP),
}
# Queen Julia's further looks (version 41), each with its design picture for the clothes. The last three change her
# hairstyle too, so they keep her face rather than everything.
KEEP_FACE = ("Keep everything else identical: her face, expression, skin, the colour of her hair, her pose, hands, the composition "
             "and the ink-and-flat-colour painting style.")
REPAINTS.update({
    'julia-6': ('julia', 'julia-bee', "Repaint this exact portrait, changing only her gown and crown: a queen-bee mermaid gown in "
                "honey-amber and gold with a small honeycomb pattern, black velvet bands, a gold bee brooch at the neckline, long black "
                "sleeves with gold cuffs, and her small gold crown with an amber gem. " + KEEP),
    'julia-7': ('julia', 'julia-rose', "Repaint this exact portrait, changing only her gown and crown: a sunset-rose mermaid gown, "
                "off the shoulder with a gold edge, soft peach shading to coral-pink, with ruffled petal tiers at the hem, long peach "
                "sleeves, a pearl necklace, and her small gold crown with a pink gem. " + KEEP),
    'julia-8': ('julia', 'julia-star', "Repaint this exact portrait, changing only her gown, crown and background: a starlight ball "
                "gown in deep midnight blue with little silver stars and gold crescent moons, a sweetheart neckline edged in silver, "
                "long midnight-blue sleeves, a silver star necklace and a small silver tiara with a star; the background a night "
                "sky, mid teal-blue, never black, with a few stars. " + KEEP),
    'julia-9': ('julia', 'julia-pop', "Repaint this exact portrait, changing only her clothes, hairstyle and background: her "
                "pop-star look, a bright magenta-pink party dress with puffed cap sleeves, little gold stars and a wide gold belt, "
                "a small gold tiara with a pink star, and her long black hair pulled up into a high sleek ponytail tied with a pink "
                "ribbon; the background a stage with warm spotlights and a teal curtain. " + KEEP_FACE),
    'julia-10': ('julia', 'julia-ride', "Repaint this exact portrait, changing only her clothes, hairstyle and background: her "
                 "riding look, a fitted teal riding jacket with gold buttons and a gold-trimmed collar over a cream blouse, a brown "
                 "belt, a slim gold circlet with a red gem instead of a crown, and her black hair in one thick plait over her "
                 "shoulder; the background green hills and a path under a bright teal sky. " + KEEP_FACE),
    'julia-11': ('julia', 'julia-night', "Repaint this exact portrait, changing only her clothes, hair accessory and background: her "
                 "storytime look, a long-sleeved, high-necked lavender robe-gown with little white crescent moons, a small white frill "
                 "and a pink satin bow, a lavender headband instead of a crown and no earrings, her long black hair loose; the "
                 "background a castle window at night with a big friendly moon and stars, mid teal, never black. " + KEEP_FACE),
})
# Clementine in Julia's eight looks (version 43: everyone can wear every dress), with the design picture for the clothes
for k, (look, what, keep) in enumerate([
        ('rainbow', "a rainbow gown in bold flat bands of red, orange, yellow, green, blue and violet with a gold neckline and a little gold bee brooch", 'KEEP'),
        ('sea', "a sea-queen gown in aqua-teal scales with sea-foam ruffles, a neckline like two pale pink seashells and a string of pearls, and a small gold tiara with pearls", 'KEEP'),
        ('bee', "a queen-bee gown in honey-amber and gold with a small honeycomb pattern, black velvet bands, long black sleeves and a gold bee brooch", 'KEEP'),
        ('rose', "a sunset-rose gown, soft peach shading to coral-pink, with ruffled petal tiers and a pearl necklace", 'KEEP'),
        ('star', "a starlight ball gown in midnight blue with little silver stars and gold crescent moons, and a small silver tiara with a star", 'KEEP'),
        ('pop', "her pop-star look: a bright magenta-pink party dress with puffed cap sleeves, little gold stars and a gold belt, a small gold tiara with a pink star, and her hair up in a high ponytail with a pink ribbon", 'KEEP_FACE'),
        ('ride', "her riding look: a teal riding jacket with gold buttons over a cream blouse, a brown belt, a slim gold circlet instead of a tiara, and her hair in one thick plait over her shoulder", 'KEEP_FACE'),
        ('night', "her bedtime look: a lavender nightgown with little white crescent moons, a white frill and a small pink bow, and a lavender headband instead of a tiara", 'KEEP_FACE')], 4):
    REPAINTS[f'clementine-{k}'] = ('clementine-0', f'clementine-{look}', f"Repaint this exact portrait, changing only her clothes{', hairstyle' if keep == 'KEEP_FACE' else ''} and tiara: she now wears {what}. " + (KEEP_FACE if keep == 'KEEP_FACE' else KEEP))
# Julia in Clementine's gowns (the classic look only)
for k, g in enumerate([
        "a golden gown with long sleeves, trimmed with black lace at the neckline and cuffs",
        "a crimson gown with long sleeves, wound with black thorny vines, with a single red rose",
        "a deep violet gown with long sleeves, scattered with little gold stars",
        "a black dark-fairy gown with long sleeves, a high spiky collar and glowing green trim"]):
    REPAINTS[f'julia-{k}'] = ('julia', None, f"Repaint this exact portrait, changing only her gown: she now wears {g}. " + KEEP)

# the Snow-queen gown (version 73), for both, with its design picture for the clothes
REPAINTS['clementine-12'] = ('clementine-0', 'clementine-snow', "Repaint this exact portrait, changing only her clothes and tiara: she now wears a snow-queen gown, ice blue shading to snow white with little silver snowflakes, a silver snowflake brooch, long frost-white sleeves with soft white fur cuffs, a short white fur capelet round her shoulders, and a small silver tiara of icicles with a pale blue gem. " + KEEP)
REPAINTS['julia-12'] = ('julia', 'julia-snow', "Repaint this exact portrait, changing only her gown and crown: she now wears an ice-blue snow-queen ball gown with little silver snowflakes and soft white fur trim, and a small silver tiara of icicles. " + KEEP)

# the Unicorn gown (version 74)
REPAINTS['clementine-13'] = ('clementine-0', 'clementine-unicorn', "Repaint this exact portrait, changing only her clothes and tiara: she now wears a unicorn ball gown, a soft lilac top with little pink puffed sleeves and a gold star brooch, a skirt of pastel tulle ruffles shading from lilac through pink and peach to mint with little gold stars, and instead of a tiara a white headband with a small golden unicorn horn and two little white ears. " + KEEP)
REPAINTS['julia-13'] = ('julia', 'julia-unicorn', "Repaint this exact portrait, changing only her gown and crown: she now wears a pastel unicorn ball gown in lilac, pink and mint tulle with little gold stars, and a white headband with a small golden unicorn horn instead of a crown. " + KEEP)

def openai_edit(prompt, refs):
    # the same streamed request, sent to the edits endpoint with the reference pictures (in order) as the images
    import io, uuid
    from PIL import Image
    b = uuid.uuid4().hex; parts = []
    for k, v in (('model', MODEL), ('prompt', prompt), ('size', '1024x1536'), ('quality', QUALITY), ('n', '1'), ('stream', 'true'), ('partial_images', '2')):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for n, ref in enumerate(refs):
        buf = io.BytesIO(); im = Image.open(ref).convert('RGB'); im.thumbnail((1536, 1536)); im.save(buf, 'PNG')
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="image[]"; filename="ref{n}.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + buf.getvalue() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())   # the closing marker: without it the last picture is lost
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

def to_webp(data):
    try:
        from PIL import Image
        import io
        im = Image.open(io.BytesIO(data)).convert('RGB'); im.thumbnail((800, 1000))
        buf = io.BytesIO(); im.save(buf, 'WEBP', quality=86); return buf.getvalue(), 'webp'
    except ImportError:
        return None

opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
MODEL, QUALITY = opt('--model', 'gpt-image-2'), opt('--quality', 'high')
REFS, DEST = opt('--refs', os.path.join(ROOT, 'assets', 'incoming')), opt('--out', OUT)
args = [a for a in sys.argv[1:] if not a.startswith('--') and a not in (MODEL, QUALITY, REFS, DEST)]

def design(name):
    for f in (os.path.join(REFS, name, 'reference-front.png'), os.path.join(REFS, name + '.png')):
        if os.path.exists(f): return f
    print('  (no design picture for', name, 'in', REFS + ')'); return None

def job(key):
    """the prompt and the pictures, in the order the prompt names them"""
    if key in REPAINTS:
        src, look, text = REPAINTS[key]
        refs = [os.path.join(DEST, src + '.webp')]
        if look and design(look):
            refs.append(design(look)); text += " The second picture shows the new gown, crown and colours to paint (take only the clothes from it)."
        return text, refs
    look, extra, text = STORY[key]
    refs = [os.path.join(ROOT, f) for f in STYLE_REFS] + ([os.path.join(ROOT, extra)] if extra else [])
    note = f"The first {len(refs)} pictures are the style to copy exactly."
    if look and design(look):
        refs.append(design(look)); note += f" Picture {len(refs)} is this character's design: copy their colours, hair and clothes from it, not its flat, plain drawing style."
    return f"{STYLE}\n\n{note}\n\nCharacter: {text}", refs

os.makedirs(DEST, exist_ok=True)
idx_path = os.path.join(DEST, 'index.json')
index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
for key in args or [*STORY, *REPAINTS]:
    if key in index and '--redo' not in sys.argv: continue
    prompt, refs = job(key)
    try:
        data, ext = openai_edit(prompt, refs)
    except urllib.error.HTTPError as e:
        print(key, 'HTTP', e.code, e.read()[:300]); continue
    small = to_webp(data)
    if small: data, ext = small
    fn = f'{key}.{ext}'; open(os.path.join(DEST, fn), 'wb').write(data)
    index[key] = fn
    if key == 'clementine-0': index['clementine'] = fn
    json.dump(index, open(idx_path, 'w'), indent=1)
    print('painted', key, '->', fn, len(data) // 1024, 'KB', flush=True)
