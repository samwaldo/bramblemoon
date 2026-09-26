# Records the game's spoken lines with ElevenLabs into assets/voices/ and keeps assets/voices/index.json
# ({ role: { line text: file } }) in sync. The game plays a recording when one exists for a line, and
# falls back to the browser's speech otherwise.
# The API key is not in this file: the cloud environment's "ElevenLabs" API credential adds the xi-api-key
# header for api.elevenlabs.io. Existing recordings are skipped, so re-running only records what's new.
# Usage: python3 tools/voice_lines.py [role ...]   (default: every role that has a voice below)
import hashlib, json, os, subprocess, sys, time, urllib.error, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'voices')
# voice picked in the audition, plus a delivery cue for Eleven v3
CAST = {
    'isla': ('Xb7hH8MSUJpSbSDYk0k2', 'Alice', '[cheerfully]'),
    'nocturna': ('pFZP5JQG7iQjIQuC4Bku', 'Lily', '[dramatically]'),
    'mochi': ('pqHfZKP75CvOlQylNhV4', 'Bill', '[sleepily]'),
    'stardust': ('FGY2WhTYpPnrIDTdsKH5', 'Laura', '[excited]'),
    'iris': ('cgSgspJ2msm6clMCkdW9', 'Jessica', '[excitedly]'),
    'narrator': ('JBFqnCBsd6RMkjVDRZzb', 'George', '[warmly]'),
}
def speakable(t):   # lines that are only snoring are left to the sound effects
    return any(c.isalpha() for c in t.replace('Zzz', '').replace('zzz', ''))
def record(text, voice_id, path):
    body = json.dumps({'text': text, 'model_id': 'eleven_v3', 'voice_settings': {'stability': 0.5}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_64', data=body, headers={'Content-Type': 'application/json'})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: data = r.read()
            open(path, 'wb').write(data); return True
        except urllib.error.HTTPError as e:
            msg = e.read()[:200]; print('  HTTP', e.code, msg, flush=True)
            if e.code in (429, 500, 502, 503): time.sleep(4 * (attempt + 1)); continue
            if e.code in (401, 402): sys.exit('stopping: ' + msg.decode(errors='ignore'))
            return False
        except Exception as e:
            print('  error', e, flush=True); time.sleep(4 * (attempt + 1))
    return False
lines = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools', 'export_lines.cjs')]))
idx_path = os.path.join(OUT, 'index.json')
index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
roles = sys.argv[1:] or [r for r in CAST if r in lines]
spent = 0
for role in roles:
    vid, vname, cue = CAST[role]
    os.makedirs(os.path.join(OUT, role), exist_ok=True)
    index.setdefault(role, {})
    todo = [t for t in lines[role]['fixed'] if speakable(t)]
    for t in todo:
        fn = f"{role}/{hashlib.sha1(t.encode()).hexdigest()[:12]}.mp3"
        if index[role].get(t) == fn and os.path.exists(os.path.join(OUT, fn)): continue
        if record(f'{cue} {t}', vid, os.path.join(OUT, fn)):
            index[role][t] = fn; spent += len(t)
            json.dump(index, open(idx_path, 'w'), indent=1, ensure_ascii=False)
            print(f'{role:9} {t}', flush=True)
    print(f'-- {role}: {len(index[role])} lines recorded ({vname})', flush=True)
print('characters of text recorded this run:', spent)
