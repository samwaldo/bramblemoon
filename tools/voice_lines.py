# Records the game's spoken lines with ElevenLabs into assets/voices/ and keeps assets/voices/index.json
# ({ role: { line text: file } }) in sync. The game plays a recording when one exists for a line, and
# falls back to the browser's speech otherwise.
# Lines come from tools/export_lines.mjs: fixed lines first, then every filled-in variant of the lines
# that drop in a name, room or time of day. Recordings of lines that no longer exist are deleted.
# The API key is not in this file: the cloud environment's "ElevenLabs" API credential adds the xi-api-key
# header for api.elevenlabs.io. Existing recordings are skipped, so re-running only records what's new.
# Usage: python3 tools/voice_lines.py [role ...]   (default: every role that has a voice below)
#        add --fixed-only to skip the filled-in variants
import hashlib, json, os, subprocess, sys, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'voices')
API = 'https://api.elevenlabs.io'
# role: voice id, voice name, delivery cue for Eleven v3, stability (0 creative, 0.5 natural, 1 steady),
# and whether the cue is also used on filled-in variants (cues are billed, so only where it shapes the character)
CAST = {
    'isla': ('Xb7hH8MSUJpSbSDYk0k2', 'Alice', '[cheerfully]', 0.5, False),
    'nocturna': ('pFZP5JQG7iQjIQuC4Bku', 'Lily', '[dramatically]', 0.5, True),
    'mochi': ('pqHfZKP75CvOlQylNhV4', 'Bill', '[sleepily]', 0.5, True),
    'stardust': ('FGY2WhTYpPnrIDTdsKH5', 'Laura', '[excited]', 0.5, False),
    'iris': ('cgSgspJ2msm6clMCkdW9', 'Jessica', '[excitedly]', 0.5, False),
    'julia': ('rhS7yjXTU4uIlRxXhNW7', 'Charlotte', '[confidently]', 0.5, False),
    # Candy is bright and loud, so she gets a softer cue and the steadiest delivery
    'clementine': ('Nggzl2QAXh3OijoXD116', 'Candy', '[softly]', 1.0, True),
    'narrator': ('JBFqnCBsd6RMkjVDRZzb', 'George', '[warmly]', 0.5, False),
    # the dungeon's residents: Boo the friendly ghost and Mr. Bones the skeleton
    'ghost': ('hpp4J3VqNfWAUOO0d1Us', 'Bella', '[playfully]', 0.5, True),
    'bones': ('N2lVS1w4EtoT3dr4eOWO', 'Callum', '[cheerfully]', 0.5, True),
    # the Secret Tower's Magic Mirror
    'mirror': ('SS2U4vq6kgD4fTNVtd4k', 'Ingrid', '[mysteriously]', 0.5, True),
    # the village's people (version 32), community library voices Sam chose from the second round on audition/ (18 November 2026):
    # Mum the innkeeper, her daughter the village girl, and the stable boy
    'mum': ('8N2ng9i2uiUWqstgmWlH', 'Beth', '[warmly]', 0.5, False),
    'girl': ('d8WcCpplp8meHt10UhL8', 'Bright Emily', '[curious]', 0.5, False),
    'stableboy': ('S7IsvAvEoDfui6GSZK3A', 'Omar', '[shyly]', 0.5, True),
    # Moth, the young witch (version 38); Sam chose Mini in the second round (18 November 2026)
    'moth': ('nUX4UWK0Tf1qh5zvFZWR', 'Mini', '[coolly]', 0.5, False),
}
MIN_CREDITS = 800   # stop before the monthly allowance runs out

def speakable(t):   # lines that are only snoring are left to the sound effects
    return any(c.isalpha() for c in t.replace('Zzz', '').replace('zzz', ''))

def credits_left():
    with urllib.request.urlopen(f'{API}/v1/user/subscription', timeout=30) as r: d = json.load(r)
    return d['character_limit'] - d['character_count']

def record(text, voice_id, stability, path):
    body = json.dumps({'text': text, 'model_id': 'eleven_v3', 'voice_settings': {'stability': stability}}).encode()
    req = urllib.request.Request(f'{API}/v1/text-to-speech/{voice_id}?output_format=mp3_44100_64', data=body, headers={'Content-Type': 'application/json'})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: data = r.read()
            open(path, 'wb').write(data); return True
        except urllib.error.HTTPError as e:
            msg = e.read()[:200]; print('  HTTP', e.code, msg, flush=True)
            if e.code in (429, 500, 502, 503): time.sleep(4 * (attempt + 1)); continue
            if e.code in (401, 402): raise SystemExit('stopping: ' + msg.decode(errors='ignore'))
            return False
        except Exception as e:
            print('  error', e, flush=True); time.sleep(4 * (attempt + 1))
    return False

args = [a for a in sys.argv[1:] if not a.startswith('--')]
fixed_only = '--fixed-only' in sys.argv
lines = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools', 'export_lines.mjs')]))
idx_path = os.path.join(OUT, 'index.json')
index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
roles = args or [r for r in CAST if r in lines]
lock = threading.Lock()

# drop recordings of lines the game no longer says
for role in roles:
    wanted = set(lines[role]['fixed']) | set(lines[role]['expanded'])
    for t in [t for t in index.get(role, {}) if t not in wanted]:
        f = os.path.join(OUT, index[role].pop(t))
        if os.path.exists(f): os.remove(f)
        print(f'removed {role}: {t}')
json.dump(index, open(idx_path, 'w'), indent=1, ensure_ascii=False)

jobs = []   # fixed lines for everyone first, then the filled-in variants
for kind in (['fixed'] if fixed_only else ['fixed', 'expanded']):
    for role in roles:
        vid, vname, cue, stab, cue_all = CAST[role]
        os.makedirs(os.path.join(OUT, role), exist_ok=True)
        index.setdefault(role, {})
        for t in lines[role][kind]:
            if not speakable(t): continue
            fn = f"{role}/{hashlib.sha1(t.encode()).hexdigest()[:12]}.mp3"
            if index[role].get(t) == fn and os.path.exists(os.path.join(OUT, fn)): continue
            jobs.append((role, t, fn, (f'{cue} {t}' if kind == 'fixed' or cue_all else t), vid, stab))
print(f'{len(jobs)} lines to record, about {sum(len(j[3]) for j in jobs)} characters; {credits_left()} credits left', flush=True)

stop = threading.Event()
done = [0]
def work(job):
    role, t, fn, text, vid, stab = job
    if stop.is_set(): return
    if record(text, vid, stab, os.path.join(OUT, fn)):
        with lock:
            index[role][t] = fn; done[0] += 1
            json.dump(index, open(idx_path, 'w'), indent=1, ensure_ascii=False)
            if done[0] % 40 == 0:
                left = credits_left(); print(f'-- {done[0]} recorded, {left} credits left', flush=True)
                if left < MIN_CREDITS: stop.set(); print('-- stopping: credits low', flush=True)
        print(f'{role:10} {t}', flush=True)

with ThreadPoolExecutor(max_workers=3) as ex: list(ex.map(work, jobs))
print({r: len(index.get(r, {})) for r in roles}, 'credits left:', credits_left())
