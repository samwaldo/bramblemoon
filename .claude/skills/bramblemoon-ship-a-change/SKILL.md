---
name: bramblemoon-ship-a-change
description: The routine for finishing any change to Bramblemoon Castle and putting it on the live site - test in headless Chromium, compare pictures, update the change log and version, commit and push the session branch, and (only when Sam says yes) squash-merge into main without the original art files so Netlify deploys it. Also covers how to work with Sam - plain language, git handled for them, what needs their yes. Use this at the end of every piece of Bramblemoon work, whenever Sam says "ship it", "put it live", "merge" or "yes" to going live, and whenever unsure what needs asking first.
---

# Shipping a change to Bramblemoon Castle

Sam directs and Claude executes. Sam is new to git: do the version-control steps yourself and say what happened in
plain words ("saved on the session branch", "now on the live site").

The game is `index.html`, `css/style.css`, `src/` and `vendor/three/`, with no build step. `main` is the good copy and
Netlify publishes it to https://starbramble.netlify.app/ the moment it changes.

## Going live: Sam's standing authority

Since 25 November 2026 Sam does not need to approve each release: every change that passes its tests (the smoke
test in both looks, and pictures checked for anything visual) is put live on `main` straight away, and Sam is told
afterwards what went live. Sam can take this back at any time.

## What still needs Sam's yes, every time

- Spending Meshy credits beyond the standing budget, or buying anything.
- Deleting files (move them to a `to-delete` folder instead).
- Making a new character playable, or redesigning the cast. Sam judges how characters look.

Recording missing voice lines and painting pictures with the environment's OpenAI and ElevenLabs credentials is
routine, but say what was used. Never ask Sam for a key or write one into a file; the environment adds them.

## For each change

1. **Edit** in `src/` (markup in `index.html`, styles in `css/style.css`).
2. **Test.** Once per session: `cd tools && npm install`, and serve the repository with
   `python3 -m http.server 8768` from its root (models and voices do not load from a file path).
   - `node tools/smoke.mjs http://localhost:8768/index.html`: every friend walks between every pair of rooms; fails
     on any error, missing model or dropped order. Run it for every change.
   - `node tools/shoot.mjs http://localhost:8768/index.html <prefix>`: all four times of day and a close-up, with
     console errors. Compare before and after for anything visual.
   - `node tools/shoot_friends.mjs ...` for model or material changes; `node tools/shoot_places.mjs ...` for places.
   - Check `?look=classic` too when the look changed.
3. **Log.** Add a line to the change log in `docs/design-notes.md`, bump the version there, and keep the notes, the
   style guide and `CLAUDE.md` true to the code.
4. **Dialogue changed?** Run `python3 tools/voice_lines.py` so new lines get recordings and removed lines lose theirs.
5. **Commit** only the files of this change, with a short message saying what changed for the player, and push the
   session branch. One version, one commit.
6. **Put it live** (below) and **tell Sam**: pictures first, then a few plain sentences, then any decision needed.

## Going live (Sam's standing authority since 25 November 2026)

`assets/incoming/` holds the big originals (Meshy files, model packs) and must never reach `main`. So `main` is set
to the session branch's files, less that folder, as one commit. (A plain `git merge --squash` works the first time,
but squashes leave no history in common, so a second release from the same branch conflicts with the first; making
`main`'s files match the branch's always works, and it brings deletions across too.)

**First, always:** `git fetch origin main && git log --oneline HEAD..origin/main`. If that lists anything, another
session has put work live that this branch lacks: merge `origin/main` into the session branch (and retest) before going
on, or the step below silently undoes that work on the live site (it happened on 29 November 2026: versions 100 and
101 vanished for a few minutes).

```bash
git fetch origin main
git checkout -B main origin/main
git read-tree --reset -u <session branch>          # main's files become the branch's
git rm -r -q --cached assets/incoming
mv assets/incoming <scratchpad>/to-delete/incoming-main   # moved aside, not deleted: see below
```
Check `git diff --cached --stat origin/main` shows only this release's changes (if `main` has commits the branch
lacks, merge `main` into the session branch first).

Sam asked (17 and 18 November 2026) that nothing be deleted or trashed as you go: each deletion stops for Sam's
permission. Move files into a `to-delete` folder instead (in the scratchpad, or in Drive; switching back to the session
branch brings `assets/incoming` back) and clear them out in one big batch now and again, when Sam is around. Not every
run needs a clean-up. `.claude/settings.json` pre-approves the Google Drive actions for the skill copies (search, read,
upload, move into another folder); trashing still asks. When replacing a skill copy in Drive, upload the new one and move
the old one into `Bramblemoon/Skills/to delete`.

Then run the smoke test on this merged copy, commit with a message naming the versions, `git push -u origin main`,
and switch back to the session branch. Tell Sam it is live and ask them to look: the live address may not be
reachable from the sandbox to check.

A new top-level folder the game needs must be in the copy command in `netlify.toml` first, or the live site breaks.

## Reporting to Sam

- Lead with what changed for the player and what it looks like.
- Say plainly what is not done and what was spent.
- End with the one or two decisions that are Sam's, and a recommendation.
- If a test picture looks wrong, find out whether the fault is in the game or in the test before reporting it.
