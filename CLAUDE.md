# Working on Starbramble Castle

Sam directs and Claude executes. Sam is new to git, so explain version-control steps in plain language and handle them for Sam.

## Source of truth
- `index.html` in this repo is the game. Edit it here, not in the artifact.
- `docs/design-notes.md` holds the cast, schedule, rooms, controls, change log and ideas list. Read it before making design changes, and keep it in sync with the code.
- `main` is the good copy. Netlify deploys `main` automatically to https://starbramble.netlify.app/, so anything merged there goes live. `netlify.toml` copies only `index.html` into `dist/` for publishing, which keeps the notes off the public site. Work on a session branch, and ask Sam before merging into `main`.
- There is also a private artifact copy at https://claude.ai/artifact/X6ZfeJECj5qifAM4rCsNGi. After committing a change, republish `index.html` to that URL, since the artifact is not updated automatically. Read the artifact first; if it has changed since the last publish, compare it with `index.html` and ask Sam before overwriting it.

## Each change
1. Make the edit in `index.html`.
2. Test it in headless Chromium (Playwright, with `executablePath: '/opt/pw-browsers/chromium'` and `--use-gl=swiftshader --enable-unsafe-swiftshader`). Load the page, click "Open the gates", check the console for errors and take a screenshot. In the cloud sandbox the browser can't reach the CDN, so `npm i three@0.169.0` in the scratchpad and use `page.route('**/three@0.169.0/**', ...)` to serve `three.module.min.js` locally. Stub the Google Fonts requests the same way.
3. Add a line to the change log in `docs/design-notes.md` and bump the version number there.
4. Commit with a short message saying what changed for the player, then push the session branch.
5. When Sam approves, merge into `main` (which deploys to Netlify) and republish the artifact.

## Code notes
- A single file with no build step. Three.js r169 is imported as an ES module from jsdelivr.
- All models and textures are procedural. Static geometry is merged into batches (see `Batch`) to keep draw calls near 400; keep new static scenery in batches.
- Voices use the browser's speech synthesis, and audio is Web Audio.
