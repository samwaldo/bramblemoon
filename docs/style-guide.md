# Bramblemoon style guide

The look Bramblemoon is heading toward, for the game, the storybooks and anything else set in the world. Sam chose it in September 2026 while exploring art for the storybooks (the working notes are in Sam's Google Drive: `Bramblemoon/Aesthetics Concepts.md` and `Bramblemoon/Images/`). In November 2026 Sam asked for the game to be built in this direction too: characters made in 3D with Meshy from this art, and the world built around them to fit. The game does not have to jump all the way at once, and what exists is not thrown away.

Reference art is in `docs/style/`.

| | | |
|---|---|---|
| ![](style/village-girl-walking.jpg) | ![](style/girl-meets-nocturna.jpg) | ![](style/nocturna-rooftop.jpg) |
| ![](style/village-girl-outfits.jpg) | ![](style/nocturna-outfits.jpg) | ![](style/nocturna-portrait.jpg) |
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
- **Warm against cool reads at once.** The village girl is warm (auburn, yellow, teal-blue); Nocturna is cool (blue-white, midnight, amber eyes).
- **Oxblood red is being kept for the Bramble** and its watching eyes, so that red means danger or deep magic (an idea, not yet tested).

## The storybook cast

| Character | Look |
|---|---|
| The village girl (the point of view) | Auburn hair in a messy bun tied with a red ribbon, yellow scarf, teal-blue dress, freckles, round face, wry closed-mouth half-smile. About seven. |
| Mum, the innkeeper | Early forties, strong dark brows, black hair pinned up loosely with one silver streak, deep red dress with rolled sleeves. Warm, amused, in command. |
| The princess | About eight, bookish. Long dark hair half out of a formal updo, a gold tiara slipping sideways, round gold glasses, pale gown. |
| The stable boy | About eight, timid and gentle with animals. Curly brown hair, castle livery in blue with gold frogging, a bird on his finger. |
| The capybara | Chubby, soft brown, heavy-lidded and smug, a whole clementine with a green leaf on his head. |
| Nocturna | Young. Pale blue-white hair, amber eyes, a tall pointed hat with a silver crescent moon, midnight-blue cloak. Aloof, guarded, secretly interested. Has a black cat. |

Open, for Sam: how the game's cast and the storybook cast become one. The capybara and Nocturna carry straight over. The storybook has a village girl, Mum, a princess and a stable boy; the game has Queen Julia, Princess Clementine, Princess Tindra, Iris and Stardust (the last three are "parked" in Sam's notes).

## How the game draws it (version 28)

The look is a switch, `LOOK` in `src/engine/look.js`. The ink look is the default; `?look=classic` in the address shows the candy-coloured look the game had before.

- **Ink lines** (`InkPass` in `src/main.js`): a pass over the finished picture that inks a pixel wherever its neighbours are at a different depth (the outline of a shape) or face a different way (a crease or corner). It works on anything solid, so a new model or a new place gets lines without any work. Lines fade out in the far haze and go lighter when the camera is far away.
- **Palette** (`SKY_INK` in `src/main.js`): skies from teal to cream or amber, teal moonlit nights with warm windows, warm light with teal shadows, less saturation.
- **Textures** (`tools/ink_textures.py`, `assets/textures/ink/`): each texture in Sam's pack keeps its pattern and takes its colours from a short ramp in the palette: cream stone with teal mortar, sandy cobbles, sage grass, teal slate and terracotta roofs, midnight teal for the witch's tower, amber for the Secret Tower.
- **Interface** (`html.ink` in `css/style.css`): panels in deep teal ink instead of plum, with the same gold.

Not in the style yet:

- **The friends.** They are still glossy toy figurines; the ink pass outlines them, which helps, but they need rebuilding from the storybook art (below).
- **Flat fills.** Surfaces are still smoothly lit. A cel shader with two or three bands of light would bring walls, props and the new characters closer to the art.
- **Line quality.** The line is even and a little stepped up close. The art's line is looser and varies in weight.
- **Code-coloured scenery.** The fairytale castle top, props and furniture keep their old colours wherever those are set in code rather than by a texture.
- **Home base.** There is no village or inn yet, and the palette principle says that is where colour should sing.

## Making characters with Meshy in this style

1. **Start from a character sheet** like the outfit sheets above: the whole figure, standing, arms a little away from the body, plain background. One sheet per outfit works better than one picture with four figures. A front view and a side or back view of the same outfit help Meshy a great deal.
2. **Image to 3D in Meshy,** then Meshy's rigging, so every character has the same skeleton (the game already drives it; see `meshyPose`). Keep the rig.
3. **Budget:** 15,000 to 20,000 triangles and one 1024 pixel texture per character. Export `.glb`.
4. **Put the files in `assets/incoming/`** on a session branch. `tools/models/shrink_glb.py` shrinks the textures.
5. **In the game** the model's own painted texture gives the flat colours, and the ink pass draws the lines. A cel shader for these models is the next piece to build.

For dress-up, the simplest route with Meshy is one model per outfit on the same skeleton, swapped whole. Mix-and-match pieces (scarf, cape, hat, boots as separate parts) need the pieces separated in Blender, which is slower; start with whole outfits.
