# Working on Starbramble Castle

Sam directs and Claude executes. Sam is new to git, so explain version-control steps in plain language and handle them for Sam.

## Source of truth
- `index.html` in this repo is the game.
- `docs/design-notes.md` holds the cast, schedule, rooms, controls, change log and ideas list. Read it before making design changes, and keep it in sync with the code.
- `main` is the good copy. Netlify deploys `main` automatically to https://starbramble.netlify.app/, so anything merged there goes live. `netlify.toml` copies `index.html`, `assets/` and `audition/` into `dist/` for publishing, which keeps the notes off the public site. Work on a session branch, and ask Sam before merging into `main`.
- The old claude.ai artifact (https://claude.ai/artifact/X6ZfeJECj5qifAM4rCsNGi) is retired. Don't republish it; Netlify is the only playable copy.

## Each change
1. Make the edit in `index.html`.
2. Test it in headless Chromium with `tools/shoot.mjs`, which captures all four times of day plus a close-up and reports console errors (setup notes are at the top of the file). The cloud sandbox can't reach the CDN, so the script serves three and its addons from a local `npm i three@0.169.0`. Rendering is in software there and runs well under 1 fps with post effects, so start the game with `gateBtn.click()` inside `page.evaluate` rather than `page.click`, and drive time with `__castle.sim()`. Compare before and after screenshots for any visual change.
3. Add a line to the change log in `docs/design-notes.md` and bump the version number there.
4. Commit with a short message saying what changed for the player, then push the session branch.
5. When Sam approves, merge into `main`, which deploys to Netlify.

## Code notes
- A single file with no build step. Three.js r169 and its addons are loaded from jsdelivr through an import map.
- Rendering goes through `Post` (EffectComposer: RenderPass, a GTAO ambient-occlusion pass, UnrealBloom, OutputPass, and a colour grade). Per-time-of-day lighting, bloom and grade values live in the `SKY` table. Things that shouldn't cast contact shadows (transparent, backside or shader materials, or `userData.noAO`) are hidden from the AO pass. `watchPerf` lowers resolution first, then calls `Post.shed()` to drop AO and then bloom.
- All models and textures are procedural. Static geometry is merged into batches (see `Batch`) to keep draw calls near 400; keep new static scenery in batches.
- Audio is Web Audio. Spoken lines play recorded clips from `assets/voices/` (see `Voices` and `Speech.next`) and fall back to the browser's speech synthesis.

## ElevenLabs
- The environment has an "ElevenLabs" API credential that adds the `xi-api-key` header to requests for api.elevenlabs.io. Call the API without a key; never ask Sam to paste one or write one into a file.
- Check the allowance with `GET /v1/user/subscription`. Voices Sam designs on the ElevenLabs website can be used by ID.
- `tools/voice_audition.py` records the audition clips with model `eleven_v3`, which understands cues like [giggles] and [yawns]. Cues are billed as characters too.
- `tools/voice_lines.py` records every line for the roles in its `CAST` table into `assets/voices/`: fixed lines, then every filled-in variant of lines with {name}, {room} or {tod} (`tools/export_lines.cjs` expands them exactly as `fillLine`/`roomWord` do). It skips lines already recorded, deletes recordings of lines that no longer exist, and stops when credits run low. Run it after any dialogue change. The game's `pickLine` prefers lines that have a recording.
- Sam is on the Starter plan (about 30,000 characters a month), so community library voices work (Julia is Charlotte, Clementine is Candy). Voice design through the API may also work now; not yet tried.
- In the game, `AudioSys.clipGain` levels every clip to the same loudness and `VOICE_TONE` adds per-voice touch-ups (Clementine is softened).
- Princess Tindra's code id is still `isla` (voices, spots and files use it); only her displayed name and lines changed.
