# Bramblemoon: handover and roadmap

Written 17 November 2026 for whoever picks this up next (another agent, or a later session). Read this first, then `CLAUDE.md` (how to work here), `docs/style-guide.md` (the look, the cast, how characters are made) and `docs/design-notes.md` (the game as built, the change log, the architecture roadmap).

## How to work with Sam

- Sam directs, the agent executes. Sam is new to git: do the version-control steps and describe them in plain words.
- Don't delete or trash files as you go: every deletion asks Sam's permission and stalls the work. Move them to a `to-delete` folder (in the scratchpad, or in Drive) and clear them out in one big batch now and again, when Sam is around; not every run needs a clean-up (Sam, 17 and 18 November). Drive's `Bramblemoon/Skills/to delete` holds the outdated skill copies.
- Sam judges how characters look. Show pictures first, then a few plain sentences, then the one or two decisions that are Sam's.
- **Going live needs no asking (Sam, 25 November 2026):** every change that passes its tests is put live on `main` straight away, and Sam is told what went live.
- **Needs Sam's yes every time:** buying anything, spending Meshy credits beyond the standing budget, deleting files, making a new character playable, redesigning a character.
- **Meshy credits:** Sam's standing word (16 November) is that credits may be spent on the characters as needed, as long as 200 stay in hand. 520 were left on 17 November by the handover's count; Meshy showed 1,885 later that day, and 1,780 after the three gowns; 1,535 on 19 November after Julia's six looks. Do not waste them: look at the reference picture before building, and never pay for a second try of the same file.
- **Sam's own cast (29 November 2026):** Clementine, Julia, Mochi, Moth, Mum, the village girl, the stable boy (and Biscuit) are the characters Sam cares about and wants developed; Tindra, Nocturna, Stardust and Iris came from the first AI brainstorm and may be worked out of the game in time. Write new things for Sam's cast, in their own voices, and give the other four no new starring roles; remove nothing without Sam's yes. See "Sam's own cast, and the first brainstorm" in `docs/design-notes.md`.
- The skills in `.claude/skills/` (copies in Drive, `Bramblemoon/Skills`) hold the step-by-step routines. Use them and keep them true.

## Where things stand

| Thing | State |
|---|---|
| Live site (`main`, https://starbramble.netlify.app/) | **Version 40**: up to Moth's hideout and the newcomers' new voices (merged 18 November). |
| The inn | Since version 37: inside Mum's inn, through its door on the village square; the first place inside another place. |
| Moth's hideout | Since version 40: Moth lives in the loft of the old sawmill on the west side of the village square, a cosy patched-up den (Sam: "like Aladdin's little hideout, not scary"). |
| The village | In the game and live: a square, an inn, houses, a mill, a bell tower, stalls. All seven friends walk there and have recorded arrival lines. Mum, the village girl and the stable boy live there (since version 38 they are friends you can pick from the More panel, with days of their own; see below). The inn can be entered since version 37. The sails do not turn, and the buildings nearest the camera drop to flat coloured slabs. |
| Repository | Everything described here is on `main` since 17 November 2026: this file, the five skills, the character tools and the nine rigged models. The big originals and reference pictures (`assets/incoming/`) are only on the branch `claude/sweet-shannon-atoknn`, which must never be merged whole: squash-merge without that folder. |
| New 3D characters | **Version 38: Mum, the village girl, the stable boy and Moth are friends in the game**, picked from the More panel at the end of the tray (the second tier, `tier: 2` in `src/content/cast.js`); Clementine and Julia are their storybook models since version 33; the princess, Tindra, Iris and the storybook Nocturna are models only. Nine rigged people in `assets/models/storybook/` (girl, mum, princess, stableboy, clementine, julia, tindra, iris, nocturna) plus Moth in `assets/models/moth.glb`, each about 18,500 triangles, one 1024 pixel texture, 24 bones, `Walking` and `Running` clips. Mochi and Stardust are built but have no skeleton (`assets/incoming/<name>/clean-unrigged.glb`). |
| What the game still shows | Since version 33, in the ink look, Clementine (four gowns) and Julia (rainbow and sea-queen gowns) are their storybook models; Tindra, Iris, Mochi and Stardust are still figurines and Nocturna her older Meshy model, all cel-shaded and outlined. The classic look keeps every figurine. |
| Voices | The seven friends have recorded voices for every line, including the village lines. Mum (Beth), the village girl (Bright Emily), the stable boy (Omar) and Moth (Mini) have lines and recorded voices, Sam's picks from a second round of candidates on the audition page (18 November; the first round's Evelyn, Emmaline, Cooper and Fena were replaced). Their filled-in variants were recorded in version 42 (24 November), with every other missing variant; the girl and stable boy still have no names, and lines naming them use "little one" and the like, which will need recording again when they are named. The princess has no lines or voice yet. |
| Clementine's gowns in Meshy | **All four built** (17 November): gold, crimson, violet and dark fairy, in `assets/models/storybook/clementine*.glb`, the same size and face, rigged, with walk and run clips. In the game since version 33. |
| Dress-up | **The wardrobe screen since version 43** (24 November, on the session branch until Sam says it can go live): a live 3D preview and cards for gowns, hair and sparkly things, from the top bar or the Secret Tower; Clementine and Julia can each wear all twelve gowns (420 credits for the twelve cross-wear models; about 1,115 left). Sam's direction: keep levelling up dress-up rather than only adding dresses. |
| Julia's gowns | **Eight looks since version 41** (19 November, on the session branch `claude/sleepy-wright-rxw5cp` until Sam says it can go live): rainbow, sea queen, queen bee, sunset rose, starlight ball gown, pop-star dress (ponytail), riding clothes (plait) and a nightgown she wears at midnight, all her own, the same size and face, with portraits and tray faces. Her hair can be dyed at the wardrobe like Clementine's. Sam asked for "more dresses and looks" and set a few hundred credits: 210 were spent (six models at 30, six rigs at 5). |
| Full-detail Meshy originals | Not in the repository or Drive (36 to 89 MB each; the Drive connector takes about 3 MB). The task ids are in `assets/CREDITS.md`; fetch again with `meshy download --task-id <id> --resource image-to-3d --asset model.glb` (free once signed in; Clementine's still downloaded on 17 November). Moth's is in `assets/incoming/moth/`. |

## Since the 27th: the long run (27 and 28 November 2026, versions 62 to 75)

Sam asked for as much as could be done in a day ("make things better, make features deeper, add more content, use more Meshy tokens ... put in delightful surprises"), with standing authority to put every tested change live. What went in, in order (details in the change log in `docs/design-notes.md`):

- **The world grew to every place on the map.** The world map (v64, `src/ui/worldmap.js`, the K key) and then all four of its "coming soon" places: Bramblemoon Forest (v65), Unicorn Island (v66, up a rainbow at the lake), the Ice Kingdom (v67) and the Caves and Mines (v68, by the boathouse). Each is its own plot and file under `src/places/`; the forest is the one to copy for an outdoor place far away, the caves for an indoor one. Explorer's stamps on the map and a golden compass for visiting everywhere (v69).
- **Things to do and find.** Little errands: friends lose things, a "!" shows who, you find the thing and it flies home (v63, `src/features/quests.js`), a second round for the village folk (v75). The Dream Room's photo wall shows saved looks (v62). Village hens and a cat (v62); a fawn, squirrel, unicorns, penguins, an arctic fox and a mole as critters in the new places.
- **Bedtime stories** (v71): five painted picture books read aloud, `src/content/stories.js` and `src/ui/storybook.js`; `tools/paint_story.py` paints a new one's picture.
- **The wardrobe.** A glowing lantern, a snowflake wand and a cuddly unicorn to hold (v70), new Magic Mirror wishes, and two new gowns for both Clementine and Julia: the Snow-queen gown (v73) and the Unicorn gown (v74), keys 12 and 13.
- **The friends' days** (v72) now take them to the new places, and Mochi is back in the Throne Room of an evening to turn into a dragon.
- **Phones**: the place buttons go icon-only three to a row on short screens and the tray moves left (v68).
- Meshy: about 360 credits left at the end of the 28th (200 is the floor Sam set). ElevenLabs: about 45,000 characters left this month.

Later the same day (versions 76 to 90): five more stories (ten in all), the sticker book, Tindra's throne room inside the ice palace, the snapshot camera with a "say cheese" countdown and a photo album, six more gems and a crystal crown, pets (Biscuit the puppy for Clementine, with hats; Pip the penguin for Tindra; Sprinkle the foal for Stardust), a present somewhere every day, Mermaid Lagoon under the sea by Unicorn Island, and a winter festival tree in the courtyard from 1 December to 6 January. Meshy: about 240 credits left (Sam's floor is 200), so the next thing that needs Meshy needs Sam's yes. **The castle's frame is near its budget** (about 950,000 triangles with every pass, the friends about 20,000 each): keep new things off the castle's home view or take something away.

Ideas not done yet: riding a unicorn or the mine cart with a friend in it; real gliding for skating; a third gown pair; more stories; a sticker book of everything found.

## What Sam wants next (17 November 2026), in Sam's order of weight

1. **Clementine's face is wrong.** Sam: "her cheek proportions and angles seem incorrect". She is the one model Sam did not like. See "Fixes" below. The free fix was done on 17 November (rounder cheeks and chin); waiting for Sam's verdict.
2. **All of Clementine's dresses in Meshy.** A priority. One model per gown on the same skeleton (see "For dress-up" in the style guide). **Done 17 November** (see the style guide, "Clementine's other gowns").
3. **Dress-up, made far more elaborate:** clothes, hair colour and jewellery, in stages. Today it is one wardrobe in the Secret Tower that swaps four whole gowns for Clementine or Julia (versions 18 and 21).
4. **Clementine's tower reworked.** Sam does not like that everything else blacks out and it feels like stepping through a portal. Sam's idea: make it honestly a portal, bigger on the inside than the tower looks, to a much bigger room that is all Clementine's, with a wardrobe, a vanity, a jewellery station and more, "all very elaborate and wildly fanciful".
5. **A bigger castle.** The few rooms feel limiting. Expand the grounds and make everything bigger, even before the new space has things to do in it.
6. **The gameplay upgraded with the new characters.** They must get from model files into the game.
7. **A world map of Bramblemoon,** in the spirit of a picture-book kingdom map: a bright illustrated map with named places (castle, village, woods, lake, mountains, an ice kingdom, mines). The castle and village are "our Hogwarts and Hogsmeade"; much more is to come.
8. **Dress-up meets missions:** some missions can only be done in a special outfit.

Settled: long-gowned characters walk only and take short strides; no need to fix the running clip for them.

## Roadmap

### A. Fixes to the models (small, do first)

- **Clementine's face (Sam's complaint).** What is wrong in the model: the hair around her face is cut into hard straight edges where it meets her cheeks and jaw, which makes the cheeks look angular; the cheeks are narrower and the jaw more pointed than her portrait (`assets/portraits/clementine-0.webp`); the blush sits low. Two causes. One is thinning: at 18,500 triangles the hair that frames the face goes faceted. The other is the third reference picture, which pulled the hair back behind the shoulders so Meshy could rig her and lost the soft curls round the face. To fix, in order of cost:
  1. Free: thin less round the head. **Done 17 November 2026** (on the session branch `claude/inspiring-sagan-rjtxxp` until Sam says it can go to `main`): re-thinned to 21,500 triangles with the face getting about five times its share, repainted and put back on the same skeleton. The cheeks and chin are round now and the nose is no longer one flat plane. How it was done is in the style guide, "Clementine's face, thinned again".
  2. 35 credits, if Sam still wants softer hair round the face: repaint the reference (`tools/char_sheet.py clementine`) asking for full round cheeks, a short round chin, soft wavy locks framing the face in front of the ears, hair behind the shoulders and arms clear, then build and rig again. Show Sam the picture beside the portrait before building.
- **Mochi and Stardust need skeletons.** Meshy rigs only people. Fit the game's four-legged skeleton (`tools/models/quad.py`, bones `body`, `head`, `leg_0` to `leg_3`) to their clean models in Blender (`bpy`, see `CLAUDE.md` "To rebuild models"), so the game's existing `animQuad` code drives them. No credits.
- **Julia's stride.** Her mermaid gown stretches between her feet. Play her walk at a shorter stride (scale the leg bones' swing) or blend toward the rest pose.
- **Hats and faces from above.** Moth must stand with her head tipped up about 25 degrees so the brim does not hide her face from the game's camera.
- **Stardust's reference** came out cuter and more sparkly than the storybook style. Sam accepted it; repaint only if Sam asks.
- **The castle friends' new looks are first drafts.** Sam wants to develop Tindra, Iris, Stardust and the rest into something less generic. That is Sam's to lead.

### B. Getting the new characters into the game

Nothing here needs credits. Do it in this order, one version each, testing with `tools/smoke.mjs` and `tools/shoot_friends.mjs`.

1. **Done in version 32:** `src/engine/meshy.js` (`meshyRig`). **One shared driver for Meshy characters.** `buildNocturnaMeshy` and `meshyPose` in `src/main.js` drive the old Nocturna. Generalise them into `buildMeshyFriend(name, height, options)`: load the model, swap in `celMat` with the model's texture, play `Walking` while moving, and pose the bones for standing, sitting, sleeping, eating, dancing and magic. Accept both bone namings (`Hips, Spine02, Spine01, Spine, neck, Head ...` on the new models, `mixamorig:` on the old one). Turn bones in their own space (`bone.rotateX`), never `rotateOnWorldAxis`.
2. **Done in version 32 (see "The villagers" in the design notes).** **Villagers first** (lowest risk, nothing replaced): Mum at the inn, the village girl and the stable boy in the village, as non-playable characters who stand, stroll and say a line when tapped. This fills the village and proves the driver. They need lines (`src/content/lines.js`, `tools/export_lines.mjs`) and voices (`tools/voice_lines.py`; choose voices with `tools/voice_audition.py` and let Sam pick).
3. **Clementine and Julia done in version 33** (see "The storybook cast in the game" in the design notes). **Swap the castle friends** one at a time behind the look switch (the ink look shows the new model, `?look=classic` keeps the old), starting with the ones Sam is happiest with. Each needs its special poses checked (Julia on the throne and singing, Iris's wings and hovering, Nocturna's staff and orb, Tindra's snow magic) and a new painted portrait and tray face in the storybook style (`tools/portraits.py`, `tools/avatars.py`).
4. **Moth done in version 38** (Sam asked "Where's Moth?" after the play session of 17 November), with the villagers, as the second tier. **The princess** when Sam says so (schedule, lines, voice, portrait). Sam is thinking of cycling out Tindra and Iris later for more proper castle characters; not a priority, so leave them as they are.
5. Retire the old figurine models and their build scripts once every friend is swapped.

### C. Clementine's gowns and dress-up (staged)

1. **Stage 1, gowns as whole models.** Clementine's four are built (17 November); what remains is swapping whole models in `setOutfit` once the new characters are in the game (B). Julia: Sam chose her rainbow gown plus one distinctive mermaid gown of her own instead of copies of Clementine's, so in the new-model world Julia no longer borrows from Clementine's wardrobe; her second gown, the sea-queen gown, is built (`julia-sea.glb`).
2. **Done in version 34** (see "Hair colours" in the design notes). **Stage 2, hair colour.** Cheap and free: recolour the hair in the texture. `tools/models/retouch_glb.py` already moves a colour range toward a target; make the hair pixels a mask once per model and tint them in the game with a small shader change or pre-made texture variants.
3. **Done in version 35** (see "Accessories" in the design notes: wand, wings, pearls, bow, purse). **Stage 3, jewellery and accessories.** Small separate models (tiara, necklace, earrings, wand, wings, bag) hung on the head, neck and hand bones, shown and hidden like the current `crown_k` nodes. Source or build them small; they do not need Meshy.
4. **Stage 4, mix-and-match clothes.** Separate tops, skirts, capes and shoes need the pieces cut apart in Blender on one shared body, which is the slow route (see "Architecture roadmap", step 4: friends as data with outfit slots). Do it after stages 1 to 3 have shown what Clementine actually plays with.
5. **Outfits that unlock missions.** Once missions exist: an outfit carries tags (`warm`, `fancy`, `spooky`, `disguise`) and a mission step can require one ("you need something warm for the Ice Kingdom"). Design note only for now.

### D. Clementine's room (the Secret Tower, `src/places/nest.js`)

- **Done in version 52: the Dream Room** (`src/places/dream.js`, through the Secret Tower's wardrobe, with the magic veil and the four stations). Still open: building the Secret Tower itself bigger, and more stations.

- Today: a small playroom reached by a purple door in the kitchen, drawn as its own place, with the wardrobe in it.
- Sam's direction: a real magic portal into a room far bigger than the tower, all hers: a wardrobe, a vanity, a jewellery station, each an elaborate station that opens its own picker.
- On "everything blacks out": every place except the castle is drawn alone on its own plot and `View.go` swaps behind a dark curtain. Two ways to soften it, both worth doing: (1) replace the dark curtain with a themed transition for this portal (sparkles, a swirl of her colours); (2) build the room as an outdoor-lit dream space with its own sky and far scenery, so it feels like a world and not a box in the dark. Look at how the village goes without a `light` record.
- Build it with the `bramblemoon-add-a-place` skill. Keep the old door as the way in.

### E. A bigger castle and grounds

- The castle's rooms and walls are laid out in `src/main.js` and `src/places/castle.js` against a grid (`GZ0`, `GH` and friends), with the rooms in `src/content/rooms.js`. Read "Architecture roadmap" in the design notes before touching the layout.
- Cheapest first: widen the grounds outside the walls (gardens, an orchard, a lake shore, a longer road) as open land the friends can walk on, with scenery in batches and a few spots. Then add rooms as new places off existing doors (a library, a greenhouse, more bedrooms), which costs nothing in the main layout. Only then consider scaling the whole castle footprint, which touches every room's coordinates, spots and waypoints.
- Keep a frame under a million triangles (the smoke test prints it; about 770,000 now).

### E2. The castle redesign (proposed 24 November 2026, waiting for Sam's yes)

Sam: "much bigger and more interesting, more like a real castle, not just a big rectangle; the village is more organic." Concept picture: `docs/concepts/castle-concept.jpg` (painted from Sam's style pictures; `scratchpad` script, prompt in the commit). A hilltop castle whose curtain wall follows the hill, towers of different shapes and heights, a gatehouse and drawbridge over a winding stream, a lower courtyard (stables and paddock, kitchen garden, fountain, the tea lawn), a ramp up to an upper courtyard (great hall, ballroom with a glass dome, the keep with the tallest spire), the witch's tower on a crag joined by a little bridge, Clementine's pink tower, and outside an orchard, a greenhouse, a lake with a boathouse, and the road down to the village.

Proposed in stages, one version each, so the game keeps working throughout:
1. **The hill and the wall:** the castle stands on a hill; the rectangle of walls becomes a curving curtain wall with mixed towers, the gatehouse and the stream. Today's rooms stay where they are as the upper ward, so every friend's day, spot and route keeps working. **Done in version 46** (the wall, the outer gatehouse, the stream and bridge, hills far off); the ground itself is still flat: a real hill needs friends' walking to follow the ground's height, so it is left for later. **Version 45 joined the village to the castle's ground** (Sam: one world, no curtain).
2. **The lower courtyard:** a new walkable open area inside the outer wall (stables and paddock move there, a kitchen garden, the fountain, the tea lawn), with a ramp up to today's courtyard. **Done in version 48 as two joined places on the lawns inside the outer wall** (no ramp needed while the ground is flat): the kitchen garden with a greenhouse, beehives and apple trees (west), the pony paddock with jumps and a field shelter (east), and an orchard on the north lawn. The stables and the tea lawn stay where they are.
3. **The corners:** the witch's tower on its crag with a bridge (**done in version 58** as a Meshy landmark outside the north-west corner; it is scenery, not a room), Clementine's tower as her big room (roadmap D) (the greenhouse and the orchard came in version 48, the lake and boathouse in version 50).
4. **Interiors as places:** a great hall, a library and more rooms off existing doors.
Stages 1 and 2 touch the castle's floor grid (`GW`, `GH`, `fillRect` in main.js) and the places system; read "Architecture roadmap" in the design notes first.

### F. The world of Bramblemoon

- Sam's picture: an illustrated map of the whole world with named places, and the game growing into it place by place. So far: the castle and the village. Signposted already: Bramblemoon Forest. Ideas in the notes: caves and mountains, Unicorn Island, visiting kingdoms, an ice kingdom for Tindra.
- First step: paint the map (OpenAI image model, storybook style, Sam's palette) as a picture Sam approves, with the two real places and the planned ones. Then make it a screen in the game: tap a place to send the camera there, with unbuilt places shown as "coming soon". **Done in version 64** (`src/ui/worldmap.js`); Sam may want the picture repainted (`tools/paint_map.py`). Bramblemoon Forest, the first new place on it, came in version 65.
- Each new place is one file under `src/places/` (skill `bramblemoon-add-a-place`); free model packs build them fast (skill `free-model-kit`; Quaternius has nature, farm and town packs).

### G. Small fixes to the game, left over

- Village: the buildings nearest the camera sink to flat coloured slabs (the wall rule); turn the windmill's sails; a few things to do (the stalls). The inn's inside is done (version 37); it could use things to do.
- Castle: Sam found walls and pillars blocked the view; lines were thinned and pillars slimmed in version 30, walls were not lowered. Ask how it feels now.
- Line quality: the ink line is even; the art's line is looser.
- Code-coloured scenery (the fairytale castle top, props, furniture) keeps its old colours.

## What was learned, and where it is written

| Subject | Where |
|---|---|
| Drawing to rigged character: reference picture, Meshy build, thinning, clean repaint, rigging, joining clips, checking the walk; costs; what goes wrong | skill `art-to-game-character`; `docs/style-guide.md` ("Moth's game model", "The rest of the cast") |
| Running Meshy from a cloud session (sign-in, proxy settings, hosts, prices) | `.claude/skills/art-to-game-character/references/meshy-cli.md`; `CLAUDE.md` |
| Free model packs to a recolourable kit; Drive download limits | skill `free-model-kit`; `CLAUDE.md` |
| The look: lines, sky, textures, what "brighter" meant | skill `storybook-ink-look`; `docs/style-guide.md` ("How the game draws it") |
| Adding a place | skill `bramblemoon-add-a-place`; `docs/design-notes.md` ("The village") |
| Testing, logging, going live, what needs Sam's yes | skill `bramblemoon-ship-a-change`; `CLAUDE.md` |
| Every sourced or generated asset, with Meshy task ids | `assets/CREDITS.md` |

The short list of lessons that cost the most to learn:

1. The reference picture decides the model. State proportions in heads, name the colours that must survive, ask for flat colour, keep hats back and hands empty.
2. Keep shoulders and arms clear of hair and cloth, or Meshy fits the skeleton sideways, every time.
3. Thin for shape (`--uv 0`), then repaint the texture from the original (`rebake_glb.py`); never trust Meshy's patchwork texture on a thinned mesh.
4. Check the walk, not the stand (`shoot_glb.mjs --clip Walking`). If Meshy hands the model back changed, `reskin_glb.mjs` puts the clean one on its skeleton.
5. A repeated Meshy `--operation-id` submits nothing; a retry needs a new id.
6. When a test picture looks wrong, find out whether the model or the test is at fault before reporting it (Moth's "missing arm" was the test pose).
7. Screenshots in the sandbox: 1200 by 800, one pixel per pixel, long timeouts; keep the local server running (`python3 -m http.server 8768`), it stops between turns.
8. The Drive connector carries about 3 MB a call and returns small files into the conversation: use it for skills and notes, not for models.

## Each new session

1. `cd tools && npm install`; `pip install scipy xatlas` if models will be processed; serve the repository on port 8768.
2. Meshy starts signed out: `meshy auth login --device` and ask Sam to approve the code (it lasts about ten minutes). Start it only when Sam says they are there, run it as a background command that writes straight to a file (a pipe through `grep` holds the code back), give Sam the code and end the turn: on 18 and 19 November three codes ran out while Sam was away.
3. `git fetch` and work on the session branch named in the session's instructions; `main` only with Sam's yes.
