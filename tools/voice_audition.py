# Generates the clips for audition/ with ElevenLabs (model eleven_v3, premade voices).
# The API key is not in this file: the cloud environment's "ElevenLabs" API credential adds the
# xi-api-key header to requests for api.elevenlabs.io. Existing clips are skipped, so re-running only
# records what's missing. Each clip costs its text length in credits (free plan: 10,000 a month).
import json, os, sys, time, urllib.request, urllib.error
import pathlib
OUT = str(pathlib.Path(__file__).resolve().parent.parent / 'audition' / 'voices')
API = 'https://api.elevenlabs.io'
V = {'Jessica': 'cgSgspJ2msm6clMCkdW9', 'Sarah': 'EXAVITQu4vr4xnSDxMaL', 'Laura': 'FGY2WhTYpPnrIDTdsKH5', 'Alice': 'Xb7hH8MSUJpSbSDYk0k2',
     'Lily': 'pFZP5JQG7iQjIQuC4Bku', 'Bella': 'hpp4J3VqNfWAUOO0d1Us', 'Matilda': 'XrExE9yKIg1WjnnlVkGX', 'Bill': 'pqHfZKP75CvOlQylNhV4',
     'Will': 'bIHbv24MWmeRgasZH58o', 'River': 'SAz9YHcvj6GT2YYXdXww', 'George': 'JBFqnCBsd6RMkjVDRZzb', 'Daniel': 'onwK4e9ZLuTAKqWW03F9',
     # community library voices, used by id without adding them to the account (works on the Starter plan)
     'Bex': 'Ky9j3wxFbp3dSAdrkOEv', 'Evelyn': 'XEoBW4iDmiawQP72xnAF', 'Maria': 'RU8huomG1ebFQW6nNko3',
     'Emmaline': 'nDJIICjR9zfJExIFeSCN', 'Fena': 'BlgEcC0TfWpBak7FmvHW', 'Lulu': 'ocZQ262SsZb9RIxcQBOj',
     'Teddy': 'XjGYkUkzth8BPs29fmcV', 'Johnny Kid': '8JVbfL6oEdmuxKn5DK2C', 'Cooper': 'GsfuR3Wo2BACoxELWyEF',
     'Vivien': 'sssn4wp3AspuK2kvy3Ym', 'Emily': 'HBDoL4wkcalemIO0nUAu', 'Tonia': 'ui11Rd52NKH2DbWlcbvw', 'Mini': 'nUX4UWK0Tf1qh5zvFZWR',
     # second round (17 November 2026, Sam did not like Mum's voice): more characterful grown-ups and voices that sound like
     # real children, from the community library
     'Natasha': 'JoGkHoQuVwKNbkebpYvB', 'Sheena': 'PhnmFMcb2ADtpau0iYi6', 'Jenny': 'VGEVi3E0hARQ99wIXvJG', 'Charmion': 'lUCNYQh2kqW2wiie85Qk',
     'Vanessa': 'XjJZDs8qBsxY4vx0TGuV', 'Dusty': 'EMYWJ6jws25NB7xJgDxG', 'Beth': '8N2ng9i2uiUWqstgmWlH',
     'Milly': 'BB9S0ZoOunfdUYSciL2X', 'Veda': 'IR4Yywb88oVWHqzWLjAs', 'Bright Emily': 'd8WcCpplp8meHt10UhL8', 'Blondie': 'XXphLKNRxvJ1Qa95KBhX',
     'Kavya': 'bA58y3FqVI6b6gTNh0oT', 'Austin': 'Xb3zeLrTi6F4ziIcXdwk', 'Ryan': 'tJHJUEHzOkMoPmJJ5jo2', 'Omar': 'S7IsvAvEoDfui6GSZK3A',
     'Valf': 'loY1uopAz31XyhAEhNSa', 'Quang Anh': 'atemG3csutMIyK7AbS5c', 'Daria': 'DUhzmIGFwXJ752SvgcCj', 'Tilly': 'MkTSSXNgnBULS6ek4pon',
     'Sally': 'jkUnCsbErmJrcbWk1Hmh', 'Juno': '3T3dPoABJjGZZAI1eif7', 'Talia': 'ZLR2VL7jAuie9sowsXqg'}
LIBRARY = {'Bex', 'Evelyn', 'Maria', 'Emmaline', 'Fena', 'Lulu', 'Teddy', 'Johnny Kid', 'Cooper', 'Vivien', 'Emily', 'Tonia', 'Mini'} | {'Natasha', 'Sheena', 'Jenny', 'Charmion', 'Vanessa', 'Dusty', 'Beth', 'Milly', 'Veda', 'Bright Emily', 'Blondie',
           'Kavya', 'Austin', 'Ryan', 'Omar', 'Valf', 'Quang Anh', 'Daria', 'Tilly', 'Sally', 'Juno', 'Talia'}
ROLES = {
  'isla': ("[cheerfully] Hello! I'm Princess Isla! [giggles] Would you like to see some magic?", ['Jessica', 'Sarah', 'Laura', 'Alice']),
  'nocturna': ("[dramatically] I am Nocturna, the Night Witch! [evil laugh] Mwa-ha-ha! [softly] Oh... hello, dear.", ['Lily', 'Alice', 'Bella', 'Laura']),
  'mochi': ("[sleepily] Hello. I am Mochi. [yawns] Mmm... do you have a snack?", ['Bill', 'Will', 'River', 'George']),
  'stardust': ("[excited] Neigh! I'm Stardust! [laughs] Let's go galloping!", ['Laura', 'Jessica', 'Matilda', 'Sarah']),
  'iris': ("[excitedly] Hi hi hi! I'm Iris! [giggles] I make rainbows! Sparkle, sparkle!", ['Jessica', 'Laura', 'Sarah', 'Matilda']),
  'narrator': ("[warmly] The sun is up. Good morning, castle!", ['George', 'Daniel', 'Alice', 'Lily']),
  # the village's residents (version 32)
  'mum': ("[warmly] Welcome to the inn, love! [laughs] Wipe your feet, those cobbles are muddy. Have you seen my girl? She's never where I left her.", ['Bex', 'Evelyn', 'Maria', 'Natasha', 'Sheena', 'Jenny', 'Charmion', 'Vanessa', 'Dusty', 'Beth']),
  'girl': ("[curious] Hi! Did you come from the castle? [giggles] Mum says I ask too many questions. Is that a question?", ['Emmaline', 'Fena', 'Lulu', 'Milly', 'Veda', 'Bright Emily', 'Blondie', 'Kavya']),
  'stableboy': ("[shyly] Oh! Hello. Sorry, I was talking to the horses. [whispers] Shh... the foal is sleeping.", ['Teddy', 'Johnny Kid', 'Cooper', 'Austin', 'Ryan', 'Omar', 'Valf', 'Quang Anh']),
  # Moth, the young witch (version 38): aloof, guarded, secretly interested
  'moth': ("[coolly] I'm Moth. Well. Tansy, really. Nobody calls me that. [sighs] I wasn't watching you. I was watching the moon.", ['Vivien', 'Emily', 'Tonia', 'Fena', 'Lulu', 'Mini', 'Daria', 'Tilly', 'Sally', 'Juno', 'Talia']),
}
def tts(text, vid, path):
    body = json.dumps({'text': text, 'model_id': 'eleven_v3', 'voice_settings': {'stability': 0.5}}).encode()
    req = urllib.request.Request(f'{API}/v1/text-to-speech/{vid}?output_format=mp3_44100_96', data=body, headers={'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: open(path, 'wb').write(r.read()); return True
        except urllib.error.HTTPError as e:
            msg = e.read()[:300]; print('  HTTP', e.code, msg, flush=True)
            if e.code in (429, 500, 502, 503): time.sleep(3 * (attempt + 1)); continue
            return False
    return False
# the page's list is kept: roles added to it by hand (Julia's and Clementine's library samples) stay, and only the roles
# named on the command line (default: all of ROLES) are written again
only = [a for a in sys.argv[1:] if not a.startswith('--')]
mpath = f'{OUT}/../manifest.json'
manifest = json.load(open(mpath)) if os.path.exists(mpath) else {}
for role, (text, voices) in ROLES.items():
    if only and role not in only: continue
    manifest[role] = {'text': text, 'voices': []}
    for name in voices:
        path = f'{OUT}/{role}-{name.lower().replace(" ", "-")}.mp3'
        if not os.path.exists(path):
            ok = tts(text, V[name], path); print(role, name, 'ok' if ok else 'FAILED', flush=True)
        if os.path.exists(path):
            v = {'name': name, 'file': f'voices/{os.path.basename(path)}'}
            if name in LIBRARY: v.update(library=True, voice_id=V[name])
            manifest[role]['voices'].append(v)
json.dump(manifest, open(mpath, 'w'), indent=1)
