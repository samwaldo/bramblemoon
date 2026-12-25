# Bramblemoon Castle

An isometric 3D dollhouse castle in the kingdom of Bramblemoon (the game was first called Starbramble Castle). Eleven friends live there: seven in the castle (Princess Clementine, Queen Julia, Mochi, Princess Tindra, Nocturna, Stardust and Iris) and four in the village and beyond (Moth, Mum, the village girl and the stable boy). Prince Alexander, Clementine’s friend from the neighbouring kingdom, visits and stays at the inn. All twelve follow a daily routine, and you can send any of them anywhere in the kingdom: the village, the forest, the Ice Kingdom, the caves, Unicorn Island and more. There are bedtime stories, a wardrobe, potions, errands and a journal that remembers what you found. There is no score and no way to lose.

## Play it

- **Online:** https://starbramble.netlify.app/ updates automatically whenever `main` changes.
- **On your computer:** the models and voices only load from a web address, so double-clicking `index.html` shows the older built-in shapes. To see the real thing, run `python3 -m http.server 8768` in this folder and open http://localhost:8768/. Only the fonts come from the web, so it also works offline with plainer lettering.

## What's in here

| File | What it is |
|---|---|
| `index.html` | The page the game runs in |
| `css/style.css` | How the buttons, cards and bubbles around the 3D view look |
| `src/` | The game's code: `main.js`, engine pieces in `src/engine/`, the cast, rooms and spoken lines in `src/content/` |
| `vendor/three/` | A copy of three.js, the 3D library the game is built on |
| `assets/` | Models, textures, portraits and recorded voices |
| `docs/design-notes.md` | Cast, schedule, rooms, controls, change log and ideas for next time |
| `CLAUDE.md` | Working notes that Claude reads at the start of each session |
| `audition/` | Voice audition page (https://starbramble.netlify.app/audition/) for picking each friend's voice |
| `tools/` | Helper scripts: screenshots, the smoke test, voice generation, portraits, textures and models (run `npm install` in `tools/` once for the ones ending in `.mjs`) |
| `netlify.toml` | Netlify settings: publish only the game and the audition page, not the notes |

## How changes happen

1. Describe the change you want to Claude.
2. Claude edits the game's files, tests them in a browser, adds a line to the change log in `docs/design-notes.md`, and commits.
3. Claude pushes the commit to a work branch on GitHub.
4. When you're happy with it, Claude copies it into `main`. Netlify sees the change and puts it online within a minute or two.

Every commit is a saved checkpoint. If a change goes wrong, ask Claude to go back to an earlier version.
