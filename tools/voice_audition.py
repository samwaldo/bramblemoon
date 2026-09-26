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
     'Will': 'bIHbv24MWmeRgasZH58o', 'River': 'SAz9YHcvj6GT2YYXdXww', 'George': 'JBFqnCBsd6RMkjVDRZzb', 'Daniel': 'onwK4e9ZLuTAKqWW03F9'}
ROLES = {
  'isla': ("[cheerfully] Hello! I'm Princess Isla! [giggles] Would you like to see some magic?", ['Jessica', 'Sarah', 'Laura', 'Alice']),
  'nocturna': ("[dramatically] I am Nocturna, the Night Witch! [evil laugh] Mwa-ha-ha! [softly] Oh... hello, dear.", ['Lily', 'Alice', 'Bella', 'Laura']),
  'mochi': ("[sleepily] Hello. I am Mochi. [yawns] Mmm... do you have a snack?", ['Bill', 'Will', 'River', 'George']),
  'stardust': ("[excited] Neigh! I'm Stardust! [laughs] Let's go galloping!", ['Laura', 'Jessica', 'Matilda', 'Sarah']),
  'iris': ("[excitedly] Hi hi hi! I'm Iris! [giggles] I make rainbows! Sparkle, sparkle!", ['Jessica', 'Laura', 'Sarah', 'Matilda']),
  'narrator': ("[warmly] The sun is up. Good morning, castle!", ['George', 'Daniel', 'Alice', 'Lily']),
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
manifest = {}
for role, (text, voices) in ROLES.items():
    manifest[role] = {'text': text, 'voices': []}
    for name in voices:
        path = f'{OUT}/{role}-{name.lower()}.mp3'
        if not os.path.exists(path):
            ok = tts(text, V[name], path); print(role, name, 'ok' if ok else 'FAILED', flush=True)
        if os.path.exists(path): manifest[role]['voices'].append({'name': name, 'file': f'voices/{role}-{name.lower()}.mp3'})
json.dump(manifest, open(f'{OUT}/../manifest.json', 'w'), indent=1)
