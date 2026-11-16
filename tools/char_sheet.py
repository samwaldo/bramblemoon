# Paints a full-body reference picture of a character for Meshy to build a 3D model from: front view, standing with
# the arms a little away from the body, flat colours, plain background (see "Making characters with Meshy" in
# docs/style-guide.md). It repaints from Sam's own art, given as reference pictures, so the character stays the same.
# Uses OpenAI's image model through the environment's credential, streamed like tools/portraits.py.
# Usage: python3 tools/char_sheet.py <character> <out.png> [--quality high] [--view front|side|back] [--also front.png]
#   Paint the front first, look at it, then paint the side and back with --also <front picture> so they match it.
#   Look at the result before spending Meshy credits on it.
import base64, io, json, os, sys, urllib.error, urllib.request, uuid
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLE_DIR = os.path.join(ROOT, 'docs', 'style')

POSE = {
    'front': "Draw her whole body from head to boots, seen straight from the front, facing the viewer squarely, standing upright and "
             "symmetrical in a relaxed A-pose: both arms held straight and away from her sides at about 40 degrees with open hands, "
             "legs a little apart, both feet flat and fully visible.",
    'side': "The last picture is the approved front view of this character: draw exactly the same character, outfit, colours and "
            "proportions, now seen exactly from her left side in profile, facing left, standing upright with the near arm "
            "hanging straight down a little away from her body and legs together, both feet flat and fully visible.",
    'back': "The last picture is the approved front view of this character: draw exactly the same character, outfit, colours and "
            "proportions. Draw her whole body from head to boots, seen straight from behind, standing upright and symmetrical in a relaxed "
            "A-pose: both arms held straight and away from her sides at about 40 degrees with open hands, legs a little apart, "
            "both feet flat and fully visible.",
}
COMMON = ("Keep the art style of the reference pictures exactly: a hand-inked storybook illustration with a dark, slightly loose ink "
          "outline and flat colour fills with only one simple shadow tone, no soft airbrushed shading, no gradients on the figure. "
          "Plain, flat, pale cream background, evenly lit, no ground, no cast shadow, no text, no numbers, no border, no other "
          "figures. The whole figure, including the very tip of her hat and the soles of her boots, fits inside the picture with a "
          "margin all round.")

# Each character: the reference pictures (file in docs/style, optional crop box) and who she is.
CAST = {
    'moth': {
        'refs': [('moth-portrait.jpg', None), ('moth-outfits.jpg', (205, 25, 445, 850))],
        'who': "This is Tansy Morrow, called Moth, a young witch of about seven. The first picture is the approved portrait and is the "
               "authority for her face and hat: keep her face exactly as charming as it is there, with a round head, full rounded "
               "cheeks, a compact chin and short lower face, thick dark brows and lashes, a tiny softly drawn nose, a small closed "
               "gentle smile and a blush on her cheeks. Her eyes are very large and round, and the irises are a bright, glowing warm "
               "amber-orange that fills most of each eye, with a dark pupil in the middle and a small white highlight; the amber "
               "must be unmistakable. Her skin is pale and cool, a soft lilac-tinted porcelain, not pink or tan. Pale blue-white "
               "wavy bobbed hair with loose strands. She is a small child: draw her about four heads tall, with a large head, a "
               "small body and short arms and legs. The second picture shows the outfit to draw: a tall, pointed, dark teal "
               "witch's hat with a wide brim and a silver crescent-moon pin on the band, worn far back on the back of her head, "
               "with the front of the brim swept well up and back so that her whole face, fringe and forehead are completely "
               "uncovered and nothing of the brim comes forward over her face; a short dark midnight-blue capelet tied with a bow "
               "at the neck; a pale blue blouse with the sleeves pushed up to the elbows; a teal-blue pinafore dress to the knee; "
               "pale blue striped stockings; dark ankle boots. Fill every part with clean flat colour: no scratchy hatching, "
               "no dry-brush streaks and no texture marks on the clothes or hat.",
    },
}


def paint(prompt, images, quality):
    b = uuid.uuid4().hex; parts = []
    for k, v in (('model', 'gpt-image-2'), ('prompt', prompt), ('size', '1024x1536'), ('quality', quality), ('n', '1'), ('stream', 'true'), ('partial_images', '2')):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for i, im in enumerate(images):
        buf = io.BytesIO(); im.convert('RGB').save(buf, 'PNG')
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="image[]"; filename="ref{i}.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + buf.getvalue() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    req = urllib.request.Request('https://api.openai.com/v1/images/edits', data=b''.join(parts), headers={'Content-Type': f'multipart/form-data; boundary={b}', 'Accept': 'text/event-stream'})
    final = None
    with urllib.request.urlopen(req, timeout=600) as r:   # streamed: the sandbox proxy drops idle requests
        for raw in r:
            line = raw.decode('utf-8', 'ignore').strip()
            if not line.startswith('data:'): continue
            data = line[5:].strip()
            if not data or data == '[DONE]': continue
            ev = json.loads(data)
            if ev.get('type', '').endswith('completed') and ev.get('b64_json'): final = ev['b64_json']
            if ev.get('error'): raise RuntimeError(ev['error'])
    if not final: raise RuntimeError('no finished image in the stream')
    return base64.b64decode(final)


args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = lambda name, default: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
quality, view = opt('--quality', 'high'), opt('--view', 'front')
args = [a for a in args if a not in (quality, view, opt('--also', ''))]
who, out = args[0], args[1]
c = CAST[who]
images = []
for fn, box in c['refs']:
    im = Image.open(os.path.join(STYLE_DIR, fn))
    if box:
        im = im.crop(box); im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    images.append(im)
extra = [Image.open(p) for p in opt('--also', '').split(',') if p]
try:
    data = paint(f"{c['who']}\n\n{POSE[view]}\n\n{COMMON}", images + extra, quality)
except urllib.error.HTTPError as e:
    sys.exit(f'HTTP {e.code} {e.read()[:400]}')
open(out, 'wb').write(data)
print('wrote', out, len(data), 'bytes')
