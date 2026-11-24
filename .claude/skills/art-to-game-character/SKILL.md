---
name: art-to-game-character
description: Turn a 2D character drawing into a rigged, animated, game-ready 3D character (.glb) with Meshy - paint a clean reference picture, build the model, thin it to a phone budget, fix its colours, rig it and join the walk and run clips. Use this whenever someone wants a character "made in 3D", "built with Meshy", "recreated like Moth", rebuilt from storybook or concept art, or asks why a Meshy character looks wrong (dull eyes, pink skin, streaky texture, hat hiding the face), even if they never say "pipeline".
---

# From a drawing to a game character

This is the route that produced Moth for Bramblemoon Castle (November 2026), after five Meshy builds compared side by
side, and then eleven more characters in one round (nine people rigged). It gives one skinned mesh of about 18,500 triangles with one 1024 pixel texture, a 24-bone humanoid skeleton and
`Walking` and `Running` clips, in a file of about 1.3 MB.

The scripts are in `scripts/` beside this file. Inside the Bramblemoon repository use the originals instead
(`tools/char_sheet.py`, `tools/shoot_glb.mjs` and `tools/models/*`), which may be newer. The `.mjs` scripts need
`@gltf-transform/core`, `@gltf-transform/functions`, `@gltf-transform/extensions` and `meshoptimizer` from npm; the
Python ones need Pillow and numpy, and `rebake_glb.py` also scipy and xatlas.

## Two rules before anything else

- **Credits are the owner's money.** Nothing is generated in Meshy until the person has said yes to that spend, each
  time. Checking the balance, `--help` and `--dry-run` are free. Prices seen: a textured model from a picture 30
  credits, the low-poly "smart topology" model 15, rigging 5.
- **The person judges likeness, not you.** Show every result beside the original art. A face "fixed" by hand in Blender
  was rejected for losing the character's charm; a better reference picture is the fix that works.

## The steps

1. **Paint the reference picture** (no Meshy credits). `python3 scripts/char_sheet.py <character> front.png` repaints
   the character from the owner's art with OpenAI's image model: whole body, straight from the front, A-pose with empty
   open hands, flat colour, plain cream background. Add the character to `CAST` in that script first: which pictures
   are the references and a description of who they are. Look at the picture, and show it to the person, before paying
   for a model. This step decides the result more than any Meshy setting. What to ask for:
   - Young proportions in numbers ("about four heads tall, large head, small body"). The style ages children.
   - Colours that must survive, stated as unmistakable ("bright amber irises that fill most of each eye").
   - Clean flat colour, no hatching or dry-brush marks: Meshy turns them into scratches on the model.
   - Hats and hoods pushed well back, so nothing covers the face.
   - Nothing held. Props, wings and pets are separate models.
   - Four-legged characters: three-quarter view, standing square, all four legs visible (`'pose': 'quad'`).
2. **Build the model.**
   `meshy image-to-3d create --image-url front.png --model-type standard --should-texture true --enable-pbr false --texture-resolution 4k --pose-mode a-pose`
   and leave Meshy's other settings at their defaults. It comes back at around 700,000 triangles. Download the `.glb`.
3. **Shrink and thin.** `python3 scripts/shrink_glb.py raw.glb small.glb` cuts the texture to 1024 pixels. Then
   `node scripts/slim_glb.mjs small.glb thin.glb --ratio <18500 / its triangle count> --error 0.03 --min 0 --uv 0`
   thins it for shape alone. Thinned evenly, a smooth face gets few triangles (hair, lace and skirt creases take them)
   and goes angular. For a main character, give the head and face more and the skirt less:
   `--ratio <21500 / its triangle count> --error 1 --focus 0.66:2.5 --lens 0.78:0.08:5,0.03:0.07:2.5` (the head from
   66% of the height up, a lens on the face at 78%, a weaker one on the shoes so they stay round; `--error 1` lets it
   reach the count). That gave Clementine's face about five times the triangles and fixed her angular cheeks.
4. **Repaint a clean texture.** Meshy's texture is a patchwork of thousands of tiny pieces, and a mesh thinned from
   a million triangles to 18,000 stretches triangles across several of them: dark streaks on plain cloth.
   `python3 scripts/rebake_glb.py thin.glb raw.glb clean.glb --head-from 0.66` gives the thin mesh a fresh layout and
   paints it from the original, with the head drawn larger so the face gets about three times the pixels.
   `--head-from` is where the head starts as a fraction of the height: about 0.66 for a child, 0.8 for an adult,
   0 for an animal. (Needs `pip install scipy xatlas`.)
5. **Look at it.** `node scripts/shoot_glb.mjs clean.glb sheet.png` pictures the model from the front, three-quarter
   and back with a head close-up, unlit (the true texture) and lit (the shape). It needs three.js served locally; see
   the top of the script.
6. **Retouch the colours if they drifted.** Meshy can warm cool skin to pink and dull bright eyes.
   `python3 scripts/retouch_glb.py clean.glb fixed.glb <preset> --sheet check.jpg` moves chosen colour ranges of the
   texture toward a target. Add a preset for the character and check the sheet: keep the skin rule's saturation range
   narrow or the cheek blush changes colour too. Most characters need nothing here.
7. **Rig the clean file.** `meshy rigging create --model-url clean.glb --height-meters <height>` (5 credits). Meshy
   refuses models over 300,000 triangles. It returns the rigged character and separate walking and running files
   that each repeat the whole character. Rigging is for humanoids only; a four-legged character needs its own
   skeleton (in Bramblemoon, `tools/models/quad.py` in Blender). Then
   `node scripts/meshy_join.mjs rigged.glb out.glb Walking=walking.glb Running=running.glb` moves the clips onto the
   rigged file's bones by name and drops the duplicates.
8. **Free the clothes from the arms.** Meshy lets the bodice, the top of the skirt and the hair down the back lean
   partly on the arm bones, so a raised arm drags them up. `node scripts/arm_weights.mjs in.glb out.glb` keeps arm
   weight only within the arm's thickness (`--upper` for a puffed sleeve) and gives the rest back to the body.
   Check a raised-arm pose before and after.
9. **Check the walk.** `node scripts/shoot_glb.mjs out.glb walk.png --clip Walking --at 0.3` poses the model
   mid-stride. If Meshy handed the model back changed (dull colours, a faceted surface, a different triangle count),
   `node scripts/reskin_glb.mjs out.glb clean.glb final.glb` keeps the bones and clips and puts the clean model back
   on them.
10. **Record it.** Keep the originals apart from the game copy (in Bramblemoon: originals in `assets/incoming/<name>/`,
   never merged into `main`; the game copy in `assets/models/`). Write the Meshy task ids and what was changed into the
   credits file.

## What the comparison showed

| Build | Result |
|---|---|
| Standard, Meshy's defaults, a good front picture | The best face. Use this for main characters. |
| `--image-enhancement false --remove-lighting false` | Brighter eyes but a lumpy, older face. Leave both on. |
| `--model-type smart-topology --target-polycount 15000` | Half the price, arrives thin, face a little rougher. Good for supporting characters. It refuses the two settings above. |
| `multi-image-to-3d` from front and back pictures | Harsh hair colour, no better face. One good front picture wins. |

## Another outfit for a character who already has a model

One whole model per outfit, on the same kind of skeleton, swapped whole (Clementine's four gowns were made this way).

- **Repaint the reference from the approved one**, not from the original art: give the approved reference picture
  first and tell the image model to keep the face, hair, proportions, pose and style and change only the clothes
  (in Bramblemoon `char_sheet.py` has `GOWN` and `JGOWN` for this). The faces then match at the first try.
- **Aim the face lens** at the new model's own nose height: a crown or horns make the figure taller, so the face
  sits lower in it.
- **Match colours across outfits.** Meshy's hair colour drifts from build to build; `retouch_glb.py` with a preset
  and a `soft` edge pulls it back to the approved model's.
- **Paint out what Meshy put on the skin**: a dab of the outfit's colour on the nose tip, or a hem painted onto the
  shins. `python3 scripts/clean_skin_glb.py in.glb out.glb [--part shins]`.
- **Hair colour for dress-up**: `python3 scripts/hair_mask.py model.glb mask.webp --sheet check.jpg` paints a mask of
  where the texture is hair (by colour, and kept off the eyes, brows and bodice), for the game to dye (see Bramblemoon's
  `hairDye`). Look at the sheet: black lace and brown eyes are the usual leaks. Black hair has no hue and matches the
  texture's ink lines: `--dark 0.16` takes dark, mostly-dark triangles instead, keeps the eyes out by their whites,
  and has `--dsat` (a navy gown is dark too) and `--arms`/`--armx` (black sleeves). For brown hair, `--eyewhite` finds brown
  eyes by their whites when the face finder misses, and `--top` keeps horns or a tall crown out. Check by dyeing a copy pink and
  photographing it (`shoot_glb.mjs`); a texture-space sheet is hard to judge.
- **One outfit on another character** (a child's gown on a grown-up, or the other way round): give the image model
  the character's approved picture first and the other's design picture second, ask for a child-sized or grown-up
  version, and insist on the proportions. Bramblemoon's `CWEAR`/`JWEAR` in `char_sheet.py`.
- **Rig at the matching size.** Meshy builds every model to the same total height, so horns or a crown shrink the
  body. `node scripts/rig_height.mjs approved-rigged.glb clean.glb` gives the `--height-meters` that keeps the feet
  to the nose the same.

## Things that go wrong

- **Hair or clothes over the arms defeat the rigging.** A cloud of hair covering the shoulders and upper arms made
  Meshy fit the skeleton sideways, the same way on every try. Repainting the reference with the hair behind the
  shoulders fixed it. Do not pay for a second try of the same file.
- **Long gowns:** knee-length skirts walk well, ankle-length ones stretch a little, a tight mermaid gown stretches
  between the feet, and the running clip pulls any long skirt apart. Give gowned characters the walk only.
- **A repeated `--operation-id` submits nothing** and returns the earlier answer. That prevents paying twice, and it
  also means a retry needs a new id.
- **Originals are big** (36 to 89 MB each). Record the Meshy task ids so they can be fetched again; do not put them in
  the game's published folders.
- **A hat brim hides the face** from a camera that looks down from above. Tip the head up about 25 degrees when
  the character stands still.
- **Eyes are about a dozen pixels wide** in a 1024 texture. For close-ups give the face its own small texture.
- **Posing bones by hand:** turn them in their own space (`bone.rotateX`). three.js's `rotateOnWorldAxis` assumes an
  unrotated parent and once bent an arm into the body, which looked like a missing arm.
- **Bone names differ between Meshy versions:** `Hips, Spine02, Spine01, Spine, neck, Head ...` now, `mixamorig:` names
  on older models. Code that drives the skeleton should accept both.

Running Meshy from a cloud sandbox (sign-in, proxy settings, where files download from) is in
`references/meshy-cli.md`.
