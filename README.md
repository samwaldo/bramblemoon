# Starbramble Castle

An isometric 3D dollhouse castle. Five friends (Princess Isla, Nocturna, Mochi, Stardust and Iris) follow a daily routine, and you can send any of them to any room. There is no score and no way to lose.

## Play it

- **Online:** the private artifact at https://claude.ai/artifact/X6ZfeJECj5qifAM4rCsNGi
- **On your computer:** download `index.html` and double-click it. It needs an internet connection, because it loads Three.js and the fonts from the web.

## What's in here

| File | What it is |
|---|---|
| `index.html` | The whole game: HTML, CSS and JavaScript in one file |
| `docs/design-notes.md` | Cast, schedule, rooms, controls, change log and ideas for next time |
| `CLAUDE.md` | Working notes that Claude reads at the start of each session |

## How changes happen

1. Describe the change you want to Claude.
2. Claude edits `index.html`, tests it in a browser, adds a line to the change log in `docs/design-notes.md`, and commits.
3. Claude pushes the commit to GitHub and republishes the artifact so the online copy matches.

Every commit is a saved checkpoint. If a change goes wrong, ask Claude to go back to an earlier version.
