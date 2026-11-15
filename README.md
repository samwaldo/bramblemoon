# Bramblemoon Castle

An isometric 3D dollhouse castle in the kingdom of Bramblemoon (the game was first called Starbramble Castle). Seven friends (Princess Tindra, Nocturna, Mochi, Stardust, Iris, Queen Julia and Princess Clementine) follow a daily routine, and you can send any of them to any room. There is no score and no way to lose.

## Play it

- **Online:** https://starbramble.netlify.app/ updates automatically whenever `main` changes.
- **On your computer:** the models and voices only load from a web address, so double-clicking `index.html` shows the older built-in shapes. To see the real thing, run `python3 -m http.server 8768` in this folder and open http://localhost:8768/. It needs an internet connection, because it loads Three.js and the fonts from the web.

## What's in here

| File | What it is |
|---|---|
| `index.html` | The whole game: HTML, CSS and JavaScript in one file |
| `docs/design-notes.md` | Cast, schedule, rooms, controls, change log and ideas for next time |
| `CLAUDE.md` | Working notes that Claude reads at the start of each session |
| `audition/` | Voice audition page (https://starbramble.netlify.app/audition/) for picking each friend's voice |
| `tools/` | Helper scripts: screenshots, the smoke test, voice generation, portraits, textures and models (run `npm install` in `tools/` once for the ones ending in `.mjs`) |
| `netlify.toml` | Netlify settings: publish only the game and the audition page, not the notes |

## How changes happen

1. Describe the change you want to Claude.
2. Claude edits `index.html`, tests it in a browser, adds a line to the change log in `docs/design-notes.md`, and commits.
3. Claude pushes the commit to a work branch on GitHub.
4. When you're happy with it, Claude copies it into `main`. Netlify sees the change and puts it online within a minute or two.

Every commit is a saved checkpoint. If a change goes wrong, ask Claude to go back to an earlier version.
