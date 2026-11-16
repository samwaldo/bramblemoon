---
name: storybook-ink-look
description: Tune the storybook ink look of Bramblemoon Castle (a three.js game drawn with ink outlines, cel-shaded characters and painted textures in teal, cream and amber) - make it brighter or calmer, thin or soften the lines, recolour stone, grass and roofs, change the sky and light for a time of day, and check the result with before-and-after pictures. Use this for any request about how the game looks - "too dark", "too many black lines", "walls grab the attention", "more colourful", "more rainbow", "more like the storybook" - and before adding scenery whose colours need to fit.
---

# The storybook ink look

Bramblemoon's look is Sam's storybook art: a teal graphic novel softened with late-1980s cel animation. The palette,
the cast and the reference pictures are in `docs/style-guide.md`; read it first.

Sam's standing direction (16 November 2026): the game is for a small child who loves rainbows. Make it as bright and
cheerful as it can be while keeping some of the storybook's grown-up appeal. Lines, walls, bricks and pillars must
never draw the eye away from the friends.

## Where each part of the look lives

| What you see | Where to change it |
|---|---|
| Ink lines: colour, thickness, how much creases get, where they fade | `LOOK.line` in `src/engine/look.js` (drawn by `InkPass` / `InkShader` in `src/main.js`) |
| Sky, sun, shadows, saturation and exposure for each time of day | `SKY_INK` in `src/main.js` (`SKY` is the classic look's table) |
| Colours of stone, cobbles, grass, roofs, roads | `RAMPS` in `tools/ink_textures.py`, then regenerate `assets/textures/ink/` |
| Two-tone shading on characters | `celMat` in `src/engine/materials.js` (anything made through `glossMat`) |
| Panels and buttons | `html.ink` rules in `css/style.css` |
| Colours set in code (props, furniture, new places) | the place's own build code; take them from the style guide's palette |

`?look=classic` in the address shows the older candy-coloured look. Both must keep working.

## What each line setting does

`line: { color, tint, strength, crease, width, fadeNear, fadeFar }`

- `tint` (0 to 1): how much the line takes a deeper shade of the surface it is on instead of the ink colour. At 0.6
  lines read as drawn but not black. This did the most to stop walls looking caged.
- `crease`: how strongly corners and brick edges inside a shape are inked, compared with outlines. About a third
  keeps silhouettes crisp and stonework quiet.
- `width` and `strength`: thickness in pixels and overall darkness.
- `fadeNear`, `fadeFar`: lines thin out with distance so far scenery stays soft.

Anything see-through or marked `userData.noAO` gets no lines.

## Changing texture colours

Each texture keeps its painted pattern and takes its colours from a short ramp, dark to light. Edit the ramp, then:

```bash
python3 tools/ink_textures.py --sheet out.jpg
```

Look at the sheet before anything else. Pale cream stone with soft sage mortar reads as cheerful; grey-green stone with
dark mortar reads as heavy. Rerun it after changing a ramp or the original texture pack.

## How to work

1. Take "before" pictures: `node tools/shoot.mjs http://localhost:8768/index.html before` (all four times of day and a
   close-up) and `node tools/shoot_places.mjs ... before` for the other places.
2. Change one kind of thing at a time (lines, then textures, then sky), and take "after" pictures each time.
3. Put before and after side by side and show Sam. Midday and midnight are the two that matter most: midnight must
   stay a mid teal, never black, with warm windows.
4. Check `?look=classic`, run the smoke test, then log the change (see the `bramblemoon-ship-a-change` skill).

Rendering in the sandbox is in software and very slow. Take pictures at 1200 by 800 with a long timeout, start the
game with `gateBtn.click()` inside `page.evaluate`, and move time with `__castle.sim()`.

## Judging the result

- The friends should be the brightest, clearest things in the frame.
- Put colour on objects (a violet roof, rainbow bunting), not on the whole picture.
- Home places get the brightest colours; each other place can have its own hue (dungeon violet, Secret Tower pink).
- Warm against cool reads at once: warm windows and lamps in teal nights.
- If something structural blocks the view (pillars, walls), slim or lower it; that is not the lines' fault.
