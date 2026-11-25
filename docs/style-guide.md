# Bramblemoon style guide

The look Bramblemoon is heading toward, for the game, the storybooks and anything else set in the world. Sam chose it in September 2026 while exploring art for the storybooks (the working notes are in Sam's Google Drive: `Bramblemoon/Aesthetics Concepts.md` and `Bramblemoon/Images/`). In November 2026 Sam asked for the game to be built in this direction too: characters made in 3D with Meshy from this art, and the world built around them to fit. The game does not have to jump all the way at once, and what exists is not thrown away.

Reference art is in `docs/style/`.

| | | |
|---|---|---|
| ![](style/village-girl-walking.jpg) | ![](style/girl-meets-moth.jpg) | ![](style/moth-rooftop.jpg) |
| ![](style/village-girl-outfits.jpg) | ![](style/moth-outfits.jpg) | ![](style/moth-portrait.jpg) |
| ![](style/mum-innkeeper.jpg) | ![](style/princess.jpg) | ![](style/stable-boy.jpg) |

## The look in words

A teal graphic novel softened with late-1980s Disney cel animation. (In Midjourney: `--sref 2547332894 3568686123` at equal weight.)

- **Ink.** Everything is drawn with a dark ink line, a little loose and of uneven weight, with dry-brush texture. Shapes are filled flat, with one or two shadow shapes, not smoothly shaded.
- **Faces.** Round, with soft cheeks, a button nose, big dark eyes with lashes and a highlight, pink cheeks, freckles where they suit. Pretty and cute without being goofy, babyish or grown-up. Mouths are small and usually closed (the style draws open grins badly). Children must read as children: ask for young proportions, because the style ages them.
- **Hair and clothes.** Messy, with loose strands. Clothes are layered and lived-in: scarves, capes, hoods, patches, rolled sleeves, boots. Each character has several outfits on a sheet, which is the plan for dress-up.
- **Small figures in big spaces.** Wide scenes with timber houses, rooftops, lanterns and a big moon. Wistful more than busy.
- **Light.** Moonlit nights are mid teal, never black, with warm orange windows. Days are pale teal skies over cream.

## Palette

Taken from the reference art.

| Role | Colours |
|---|---|
| Ink and deepest shadow | `#042020` `#0b221c` `#033139` |
| Teal, the home key | `#0b3842` `#25545f` `#396860` `#507376` `#4ea1b3` `#5eacb8` |
| Paper and cream | `#f9edc3` `#f4e2cc` `#ebddbf` `#eed8a4` |
| Peach and skin | `#f1c5ac` `#e5c6bb` |
| Warm accents | amber scarf `#e9a53a`, auburn `#bd7a51`, Mum's red `#b53221` |

Principles, from Sam's notes:

- **Home base should sing.** The village and the inn get the brightest, most primary-leaning colours. The style pulls everything toward teal, so this takes effort.
- **Each quest region can have its own hue,** the way Mario worlds or Zelda regions do. In the game the dungeon is violet, the Secret Tower pink and the ballroom rose and gold; that fits.
- **Put colour on objects, not on the whole picture.** "A yellow scarf" works where "a primary palette" does not.
- **Warm against cool reads at once.** The village girl is warm (auburn, yellow, teal-blue); Moth is cool (blue-white, midnight, amber eyes).
- **Oxblood red is being kept for the Bramble** and its watching eyes, so that red means danger or deep magic (an idea, not yet tested).

## The storybook cast

| Character | Look |
|---|---|
| The village girl (the point of view) | Auburn hair in a messy bun tied with a red ribbon, yellow scarf, teal-blue dress, freckles, round face, wry closed-mouth half-smile. About seven. |
| Mum, the innkeeper | Early forties, strong dark brows, black hair pinned up loosely with one silver streak, deep red dress with rolled sleeves. Warm, amused, in command. |
| The princess | About eight, bookish. Long dark hair half out of a formal updo, a gold tiara slipping sideways, round gold glasses, pale gown. |
| The stable boy | About eight, timid and gentle with animals. Curly brown hair, castle livery in blue with gold frogging, a bird on his finger. |
| The capybara | Chubby, soft brown, heavy-lidded and smug, a whole clementine with a green leaf on his head. |
| Tansy Morrow, called Moth | A young witch. Pale blue-white hair, amber eyes, a tall pointed hat with a silver crescent moon, midnight-blue cloak. Aloof, guarded, secretly interested. Has a black cat. The portrait `style/moth-portrait.jpg` is the authority for her face: round cheeks, a compact chin and short lower face, very large amber eyes, a tiny nose, a small closed mouth. |
| Nocturna | The castle's night witch, as she already is in the game: grown-up, dramatic, a Maleficent type. Probably a relative of Moth's. Not the young witch in the pictures above (the notes confused the two until 16 November 2026). |

Portraits (version 39, 17 November 2026): every portrait card and tray face in the game is painted in this style, so the castle cast and the storybook cast read as one world. `tools/portraits.py` gives the image model two of Sam's busts (`style/moth-portrait.jpg`, `style/mum-innkeeper.jpg`) as the style to copy, plus Sam's own picture for the villagers and Moth or the Meshy design picture for the castle friends. What worked: naming the style plainly (a loose dark ink line with dry-brush texture, flat fills with one or two shadow shapes, never watercolour or glossy 3D), a bust with room above for hats and horns, and a background of the character's own place in muted teal. Each extra gown is a repaint of the first portrait, sent alone with the gown in words: a full-length design picture sent with it pulls the picture out to a full figure.

Decided (16 November 2026): **everyone stays.** The storybook cast joins the game, and every friend the game already has stays in one form or another. The capybara carries straight over. Moth is a new friend; Nocturna stays as she is. Sam put a lot of thought into the storybook characters and regards the castle's cast as first-thought; Sam wants to develop the castle cast (Tindra, Iris, Stardust and the rest) into something less generic and more engaging. That is Sam's creative work to lead; do not redesign them unasked.

### Moth's earlier 3D work

Before she came to the game, another of Sam's assistants (Hermes) made three head-and-shoulders models of Moth in Meshy for close-up stills: a gentle neutral, a quietly pleased and a worried one. They are in Sam's Google Drive in the folder `Moth` (the `README.md` there lists every file), with the reports. What they taught:

- They are busts of three to four and a half million triangles with no body, so the game cannot use them. The game's Moth is a separate full-body model.
- Meshy made her face longer, narrower and more doll-like than the portrait. Sam judges likeness, and rejected a face that was rebuilt by hand in Blender as losing her charm. Always show Sam the result beside the portrait.
- Look at the reference picture before paying for the 3D model from it.

### Moth's game model (16 November 2026)

`assets/models/moth.glb`: her whole body in outfit 2 (capelet, pinafore, striped stockings, boots), 18,464 triangles, one 1024 pixel texture, a 24-bone skeleton and Walking and Running clips. It is not in the game yet (Sam's decision: she is not a playable friend yet). It is the second build; Sam asked for a rebuild and for credits to be spent on finding out how good it could get. How it was made, so the next character can be made the same way:

1. `python3 tools/char_sheet.py moth front.png` paints the reference: front view, arms out, flat colours, from the portrait and the outfit sheet. Look at it. (`--view side` and `--view back` with `--also front.png` paint matching views.)
2. Meshy `image-to-3d create --image-url front.png --model-type standard --should-texture true --enable-pbr false --texture-resolution 4k --pose-mode a-pose`, with Meshy's other settings left alone (30 credits). The model comes back at about 720,000 triangles.
3. `python3 tools/models/shrink_glb.py` (texture to 1024), then `node tools/models/slim_glb.mjs in.glb out.glb --ratio <18500 / its triangles> --error 0.03 --min 0` (since the rest of the cast: add `--uv 0` and then repaint with `rebake_glb.py`, see below). `node tools/shoot_glb.mjs model.glb sheet.png` pictures any model on its own.
4. `python3 tools/models/retouch_glb.py in.glb out.glb moth --sheet check.jpg` repaints her skin cooler and her eyes a brighter amber (Meshy turns cool skin pink).
5. Meshy `rigging create --model-url <the thinned file> --height-meters 1.25` (5 credits). Meshy refuses models over 300,000 triangles, and rigging the thinned file means the game gets exactly what was rigged.
6. `node tools/models/meshy_join.mjs rigged.glb moth.glb Walking=walking.glb Running=running.glb` joins the clips into one file.

What the two rounds showed (145 credits in all: 35 on the first build, 110 on the second round):

| Build | Meshy settings | Credits | Result |
|---|---|---|---|
| First | one picture, standard | 30 | Good shape. Eyes dark grey, skin pink, taller and older-looking, scratchy marks from the reference's hatching. |
| B2 (kept) | improved picture, standard, Meshy's defaults | 30 | The cleanest and most charming face, smooth shape, amber eyes. |
| B1 | the same with `--image-enhancement false --remove-lighting false` | 30 | Brighter amber eyes, but a lumpy, older-looking lower face. Leave those two settings on. |
| C | `--model-type smart-topology --target-polycount 15000` | 15 | Arrives at 14,000 triangles with no thinning needed, and half the price. Face a little rougher than B2. Worth using for supporting characters. It refuses the image-enhancement and remove-lighting settings. |
| A | `multi-image-to-3d` from the front and back pictures | 30 | Hair turned a harsh cyan and the face was no better. One good front picture beats two views. |

- **The reference picture matters most.** The second picture asked for a child about four heads tall, unmistakable amber irises, cool lilac skin, clean flat colour with no hatching, and the hat set far back. Each of those came through.
- **Her hat hides her face from the game's camera,** which looks down from above, when her head is level. With her head tipped up about 25 degrees she looks out from under the brim and reads well. She should stand that way in the game and look ahead only while walking.
- **Her eyes are tiny in a 1024 pixel texture** (about a dozen pixels each), so they cannot carry much detail. If she is ever shown close up, give her face its own small texture.
- Her bones are named `Hips`, `Spine02`, `Spine01`, `Spine`, `neck`, `Head`, then the arms and legs as in Mixamo. Nocturna's older Meshy model uses `mixamorig:` names with `Spine`, `Spine1`, `Spine2`, `Neck`, so the game code that drives a Meshy character needs both sets of names.
- When posing her bones by hand, turn them in their own space (`bone.rotateX`) or work out the turn through the parent's rotation. three.js's `rotateOnWorldAxis` assumes an unrotated parent and bent one of her arms into her body in the first test picture.

### The rest of the cast (16 November 2026)

Sam asked for every character to be made the way Moth was, and set the budget: spend what is needed but keep 200 credits. Eleven were built in one round (415 credits, 40 of them on a first Clementine that could not be rigged; 520 left). Nine are rigged, in `assets/models/storybook/<name>.glb`, each about 18,500 triangles with one 1024 pixel texture, 24 bones and `Walking` and `Running` clips. None is in the game yet.

| Character | From | Rigged | Notes |
|---|---|---|---|
| `girl` (the village girl), `mum`, `princess`, `stableboy` | Sam's storybook pictures | yes | The princess was repainted once with a slightly smaller face and glasses. |
| `tindra`, `iris`, `nocturna` | their painted portraits, redrawn in the storybook style | yes | Iris has no wings: the game adds those. |
| `julia` | her rainbow-gown portrait | yes | Her mermaid gown stretches between her feet as she walks; a shorter stride would suit her. |
| `clementine` (gold gown) | her portrait | yes | Third reference: Sam asked for less curly hair, and the hair had to move behind her shoulders before Meshy could rig her (below). |
| `mochi`, `stardust` | their portraits, three-quarter view | no | Meshy rigs only people. Their clean models are in `assets/incoming/<name>/clean-unrigged.glb`, waiting for the game's four-legged skeleton (`tools/models/quad.py`) to be fitted in Blender. |

Each reference picture is `assets/incoming/<name>/reference-front.png`, painted by `python3 tools/char_sheet.py <name> out.png`; the castle friends are first drafts whose design is Sam's to lead. The clean model before rigging is `clean-unrigged.glb` beside it. The full-detail originals (36 to 89 MB each) are not in the repository or in Drive (the Drive connector takes about 3 MB a call); they can be fetched again from Meshy by the task ids in `assets/CREDITS.md` for as long as Meshy keeps them.

What this round added to the method (the steps above, with two new tools):

- **Repaint after thinning** (`tools/models/rebake_glb.py`). These builds arrived at one to three million triangles, and thinning that far left dark streaks: Meshy's texture is a patchwork of thousands of tiny pieces and thinned triangles stretch across several. The tool gives the thinned mesh a fresh layout and paints it from the original, with the head drawn larger so the face gets about three times the pixels. Thin with `--uv 0` first (shape only), then `python3 tools/models/rebake_glb.py thin.glb original.glb clean.glb --head-from 0.66` (where the head starts, as a fraction of the height: about 0.66 for a child, 0.8 for an adult, 0 for an animal). Rig the result.
- **Hair over the arms defeats the rigging.** Clementine's cloud of hair covered her shoulders and upper arms and Meshy fitted her skeleton sideways, twice. With the hair behind her shoulders it fitted first time. Keep shoulders and arms clear in the reference picture.
- **Meshy sometimes changes the model it rigs** (Clementine: colours dulled, surface faceted, a few triangles dropped). `node tools/models/reskin_glb.mjs rigged.glb clean.glb out.glb` keeps the bones and clips and puts the clean model back on them.
- **Check the walk, not just the stand.** `node tools/shoot_glb.mjs model.glb out.png --clip Walking --at 0.3` poses a model mid-stride. Knee-length skirts walk well; ankle-length gowns stretch a little; nobody in a long gown should use the running clip, which pulls the skirt apart.
- **A repeated `--operation-id` submits nothing** and returns the earlier answer, which protects against paying twice but hides a retry. Use a new id for a real retry.

### Clementine's face, thinned again (17 November 2026)

Sam found her cheeks angular. The cause was the even thinning: of 18,400 triangles only about 260 were on her face, so its outline went into straight cuts, the jaw came to a point and the nose became one flat plane. Thinning spends triangles where the surface bends sharply (hair, lace, skirt creases), and a child's face is smooth.

- `tools/models/slim_glb.mjs` now has `--focus` (enlarge the top of the figure in the simplifier's eyes) and `--lens` (a magnifying ball on the face, or on the shoes). Only the simplifier sees the enlargement; every kept point stays where it was. Clementine's settings: `--ratio <21500 / triangles> --error 1 --min 0 --uv 0 --focus 0.66:2.5 --lens 0.78:0.08:5,0.03:0.07:2.5`. Her face went from about 260 triangles to about 1,250, the skirt from 13,000 to 9,500, and the total from 18,400 to 21,500.
- Without the shoe lens her slippers went blocky and pointed; check the feet with `node tools/shoot_glb.mjs model.glb out.png --head 0.05` (the close-up then frames the feet).
- No credits: the original was fetched again with `meshy download --task-id <id> --resource image-to-3d --asset model.glb` (free once signed in), repainted with `rebake_glb.py` and put back on her existing skeleton with `reskin_glb.mjs rigged.glb clean.glb out.glb --frame clean-unrigged.glb`. `--frame` lines the new mesh up by the file that was actually rigged: the old thinning had lost the tip of her tiara, so the two differ in height.
- Sam is happy with the face (17 November 2026) and does not want softer curls round it for now; the hair beside her face falls straight because the third reference picture pulled it back, and only a repainted reference and a new build would change that.

### Clementine's other gowns (17 November 2026)

`assets/models/storybook/clementine-crimson.glb`, `clementine-violet.glb` and `clementine-fairy.glb` beside the gold `clementine.glb`: one whole model per gown, each about 21,500 triangles with one 1024 pixel texture, the same 24-bone skeleton names, and `Walking` and `Running` clips. Not in the game yet. 105 credits (three models at 30, three rigs at 5).

How to make another outfit of a character who already has an approved model, so the face and body stay the same:

1. **Paint the reference from the approved one.** `python3 tools/char_sheet.py clementine-crimson out.png`: the first picture given is her approved gold-gown reference (`assets/incoming/clementine/reference-front.png`), the second her portrait in the new gown, and the prompt (`GOWN` in the script) keeps everything in the first picture and changes only the clothes, slippers and crown. The three came out with the same face, hair, pose and size at the first try. Queen Julia has the same kind of template (`JGOWN`).
2. **Build and thin as for the gold gown**, aiming the face lens at each model's own nose height (crimson 0.78, violet 0.79, dark fairy 0.74 of the height: the horns make the figure taller, so the face sits lower), with `--focus` starting about 0.1 below that.
3. **Match the hair.** Meshy made the crimson and dark-fairy hair a lighter, greyer brown than the gold and violet. `retouch_glb.py <in> <out> clementine-crimson` (and `clementine-fairy`) darkens and warms it, fading in at the edges of the range (`soft`) so no line shows.
4. **Paint out marks Meshy put on the skin.** Each gown left a dab of its colour on the tip of the nose, and the dark-fairy gown's petal hem was also painted onto her shins. `python3 tools/models/clean_skin_glb.py in.glb out.glb` (the nose) and `--part shins` find the part on the model and repaint off-colour pixels there with the skin around them. Look at a close-up afterwards (`shoot_glb.mjs --head 0.2` frames the legs).
5. **Rig at the matching size.** Meshy scales every model to the same total height, so horns or a tall crown shrink the body. `node tools/models/rig_height.mjs assets/models/storybook/clementine.glb clean.glb` measures feet to nose tip and gives the `--height-meters` that makes the new model the same size as the approved one (crimson 1.028, violet 1.020, dark fairy 1.083, against 1.05 for the gold). All four then have the nose at 0.803 m.
   For a grown-up, look for the nose higher up: `--band 0.8:0.95` (Julia's sea-queen gown, `julia-sea.glb`, was rigged at 1.683 m against 1.70 for the rainbow one; her face lens was `--lens 0.92:0.055:5`, `--focus 0.82:2.5`, and the repaint `--head-from 0.8`).
6. Join the clips and put the clean model back on the skeleton as usual (`meshy_join.mjs`, `reskin_glb.mjs`), then `node tools/models/arm_weights.mjs in.glb out.glb`: Meshy lets the bodice, the top of the skirt and the hair lean on the arm bones, so a raised arm drags them up (version 36). The rest of this step:
    (`meshy_join.mjs`, `reskin_glb.mjs`), and check the walk. The knee-length dark-fairy skirt walks best; the long ones stretch a little between the feet, like the gold.

### Queen Julia's further looks (19 November 2026)

Six more whole-model outfits for Julia, made exactly as above from her approved rainbow-gown reference: `julia-bee`, `julia-rose`, `julia-star` (a full ball gown), `julia-pop`, `julia-ride` and `julia-night` in `assets/models/storybook/`. 210 credits. What was new:

- **A look can change the hairstyle.** `char_sheet.py` has a second template, `JLOOK`, that keeps her face, skin and hair colour but lets the clothes, shoes, hairstyle and crown change (a high ponytail, a plait, a headband). Keep long hair off the arms as always, and keep it from showing between the legs: the first riding picture's plait hung to her knees between them, which Meshy would have joined to her thighs; the repaint ends it at her waist, behind her.
- Settings that worked for all six: thin with `--focus <face-0.1>:2.5 --lens <face>:0.055:5,0.03:0.07:2.5` (face at 0.92 with a crown, 0.935 to 0.94 with a circlet or headband), repaint with `--head-from 0.8`, `clean_skin_glb.py`, then `rig_height.mjs ... --band 0.8:0.95` (1.655 to 1.720 m: the ponytail makes the pop-star look the tallest file).
- Short skirts and trousers walk cleanly; the ball gown and the mermaid gowns stretch at Meshy's full stride but look right at Julia's shorter stride in the game.
- The portraits (`tools/portraits.py julia-6` to `julia-11`) are repaints of her rainbow portrait with the design picture for the clothes. The image service refused a nightgown "in her bedroom"; a robe-gown by a castle window at night was fine.
- Black hair needs `hair_mask.py`'s dark mode (see "Hair colours" in the design notes).

### Everyone can wear every dress (24 November 2026)

Clementine in Julia's eight looks and Julia in Clementine's four: twelve whole models, 420 credits. The route is "Clementine's other gowns" above, with these changes:

- **Two new templates** in `char_sheet.py`: `CWEAR` (Clementine's approved picture first, then Julia's design picture of the outfit, "a child-sized version") and `JWEAR` (the other way round, "a grown-up version"). The first Clementine round came out taller and slimmer, like an older girl; saying "above all keep her proportions exactly: a small, chubby little girl about three and a half heads tall ... the same height and width on the page" fixed it. Always compare a new picture beside the approved one.
- **Measure the size with a face-height band** for Clementine too: `rig_height.mjs ... --band 0.7:0.86`. With the default band a seashell neckline or a brooch was found instead of her nose and the sizes came out 20% too big.
- **Hair masks:** brown hair `--nose 0.7:0.86` (plus `--from 0.56` to 0.63 where a brown belt or marks sit at the waist, and `--eyewhite` where the face finder misses her brown eyes, as with the ponytail); black hair as in "Hair colours" in the design notes, plus `--top 0.915` for the dark-fairy horns. Check every mask by dyeing a copy pink and photographing it (`shoot_glb.mjs`).
- Portraits: `tools/portraits.py clementine-4` to `clementine-11` (repaints of her gold portrait with the design picture); Julia's in Clementine's gowns already existed (`julia-0` to `julia-3`).

## How the game draws it (versions 28 and 29)

The look is a switch, `LOOK` in `src/engine/look.js`. The ink look is the default; `?look=classic` in the address shows the candy-coloured look the game had before.

- **Ink lines** (`InkPass` in `src/main.js`, settings in `LOOK.line`): a pass over the finished picture that inks a pixel wherever its neighbours are at a different depth (the outline of a shape) or face a different way (a crease or corner). It works on anything solid, so a new model or a new place gets lines without any work. Lines fade out in the far haze and go lighter when the camera is far away. Since version 30 the line is thin, soft and coloured: it takes a deeper shade of whatever it is drawn on instead of being black, and creases get about a third of what outlines get. Sam's direction (16 November 2026): the game is for a small child who loves rainbows, so it should be as bright and cheerful as it can be while keeping some of the storybook's grown-up appeal; lines and stonework must never crowd out the friends.
- **Palette** (`SKY_INK` in `src/main.js`): skies from bright blue-teal to cream or amber, teal moonlit nights with warm windows, warm light with a little teal in the shadows. Colour is as strong as in the classic look since version 30.
- **Textures** (`tools/ink_textures.py`, `assets/textures/ink/`): each texture in Sam's pack keeps its pattern and takes its colours from a short ramp: pale cream stone with soft sage mortar, sandy cobbles, spring-green grass, bright teal slate and terracotta roofs, violet for the witch's tower and pink for the Secret Tower.
- **Interface** (`html.ink` in `css/style.css`): panels in deep teal ink instead of plum, with the same gold.
- **Cel-shaded characters** (`celMat` in `src/engine/materials.js`, version 29): the friends are lit in two flat tones, lit and shadow, instead of shaded smoothly, with the ink line round them. The world stays painted. This is how cel animation works: flat characters over painted backgrounds. Any character material made through `glossMat` gets it, including Meshy models.

Not in the style yet:

- **The friends.** They are cel-shaded and outlined, but they are still the old figurine models. They need rebuilding from the storybook art (below).
- **Line quality.** The line is even. The art's line is looser and varies in weight.
- **Code-coloured scenery.** The fairytale castle top, props and furniture keep their old colours wherever those are set in code rather than by a texture.
- **Villagers and the inn's inside.** The village exists since version 31 (rainbow roofs, the inn, a market), built from Quaternius's Medieval Village pack recoloured from the palette, but nobody lives there yet and the inn cannot be entered.

## Making characters with Meshy in this style

1. **Start from a character sheet** like the outfit sheets above: the whole figure, standing, arms a little away from the body, plain background. One sheet per outfit works better than one picture with four figures. A front view and a side or back view of the same outfit help Meshy a great deal.
2. **Image to 3D in Meshy,** then Meshy's rigging, so every character has the same skeleton (the game already drives it; see `meshyPose`). Keep the rig.
3. **Budget:** 15,000 to 20,000 triangles and one 1024 pixel texture per character. Export `.glb`.
4. **Put the files in `assets/incoming/`** on a session branch. `tools/models/shrink_glb.py` shrinks the textures.
5. **In the game** the model's own painted texture gives the flat colours, the cel material gives it one clean shadow shape, and the ink pass draws the lines. Textures with soft painted shading baked in fight the flat look, so ask Meshy for flat colour where there is a choice.

For dress-up, the simplest route with Meshy is one model per outfit on the same skeleton, swapped whole. Mix-and-match pieces (scarf, cape, hat, boots as separate parts) need the pieces separated in Blender, which is slower; start with whole outfits.

## Sourcing assets

From Sam's research debrief of November 2026 ("Asset Libraries, Visual Fidelity, and Expressive Character Production"), adapted to this style. Source good existing assets first and art-direct them; keep bespoke effort for the main cast.

- **Scenery, vegetation, generic props:** source freely. Prefer one coordinated family over unrelated attractive models.
- **Supporting characters:** prefer assets that already come rigged.
- **Main characters:** keep the approved look; custom work goes here.
- **Style fit matters more than detail.** This is an inked, flat-colour style, so silhouette and palette count and fine surface detail mostly does not. Stylised low or mid-poly families suit it; photoreal scanned materials and 4K textures do not. Everything sourced gets recoloured to the palette above, and the ink pass draws its lines.
- **Licences:** the game's files are served publicly, so anyone can download them. Use CC0, or CC-BY with the credit recorded. Avoid non-commercial and no-derivatives licences, and marketplace licences that forbid easily extracted game files.
- **Record every asset** in `assets/CREDITS.md` when the first one comes in: title, creator, source address, licence, date, what was changed.
- **Keep originals and game copies apart:** originals in `assets/incoming/` (never merged into `main`), optimised copies in `assets/`.
- **Budgets:** as in `CLAUDE.md` (about 15,000 to 20,000 triangles per character, 1024 pixel textures, a frame well under a million triangles).
- **Faces:** the game's camera is far from the friends, so a full facial rig is not worth buying for the game. Blinks and a few expressions as swapped face textures suit both the distance and the drawn style. Facial rigs matter for Blender stills and video, and can wait until a character's neutral look is approved.
- **Spending:** nothing is bought and no generation credits are spent without Sam saying so each time.

