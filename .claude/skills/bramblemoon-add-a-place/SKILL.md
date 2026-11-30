---
name: bramblemoon-add-a-place
description: Add a new place to Bramblemoon Castle that friends can walk to and the camera can visit - a village, forest, inn interior, beach or any new area, indoors or outdoors. Covers the place record, the way in from the castle, building scenery in batches or from a model kit, spots for friends, spoken lines and recordings, and the tests. Use this whenever a new area, room outside the castle, "somewhere new to go" or a change to how an existing place is reached or laid out is asked for.
---

# Adding a place to Bramblemoon Castle

The castle is the hub. Every other place is a `definePlace({...})` record plus a build function in its own file under
`src/places/`. Places sit on their own plots 100 units apart along x, and only the place the camera is in is drawn.

Copy from the place most like the new one:

- `src/places/dungeon.js` or `src/places/lagoon.js`: indoors, built from shapes in code, fixed lighting. (The ballroom was
  the old example; since version 95 it is a room of the castle's Royal Wing, `src/places/wing.js`, not a place. A new room
  inside the castle itself goes in `WING`: a region rectangle, a door and a `regionRoom` entry.)
- `src/places/village.js`: outdoors, lit by the castle's time of day, built from a sourced model kit.
- `src/places/caves.js`: indoors on its own plot with its own `light`, whose way in starts in a joined place (`parent:
  'lake'`): it adds its entrance model to the lake's group (`userData.keep`, as the lake is flattened). `island.js` is the
  same pattern outdoors (a rainbow on the lake's shore).
- `src/places/forest.js`: outdoors on its own plot (no `light`, so the castle's sky and time of day), built from shapes, the
  nature kit and Meshy props; its way in is a gateway it builds on the castle's ground (two giant trees at the edge of
  the deep wood, `src/places/wilds.js`). Night effects read `Day.night`.
- Entrances (Sam, version 100: "the entrances are underwhelming, they're just stuck there; the map looks much better"):
  put a place where the world map has it, and make the land round its door already look like the place (the forest's
  edge, the snow line and mountains for the Ice Kingdom), not a lone arch in a meadow. Shared land and the ways to
  it belong in `src/places/wilds.js` or `grounds.js`; the gate itself in the place's own file.
- `src/places/inn.js` and `src/places/hideout.js`: inside the village (`parent`). The hideout's door is a building from
  the village's kit: the village publishes that building's frame (`VILLAGE.sawmill.at` and `.local`), and the hideout
  dresses its outside from its own file, in a group inside the building's group so it sinks with it.

Read "Architecture roadmap" and the place sections in `docs/design-notes.md` before starting.

## Checklist

1. **The file.** `src/places/<name>.js` with the record and the build code. It may import modules from `src/engine/`
   and `src/content/` but never `main.js`. What it still needs from `main.js` arrives through a kit: module-level
   variables filled by `useKit()`, usable only inside functions. Import the file in `main.js` and add its `useKit`
   call to `installKits()`.
2. **The record.** `id`, `name`, `floor`, `key` (keyboard shortcut: pick a free letter; `main.js`'s keydown already uses
   e, h, m (mute), o, q, t and w/a/s/d (pan), the map uses k, and every place has its own: grep `key: '` in `src/places/`), `models` (files to load at start), `button`
   (its card in the Places sheet since version 93: icon, label, the two tooltips and an optional `group: 'castle'`; without a
   group its spot on the world map decides whether it shows at the castle, in the village or further away), `narration` for the first visit, `entrance` (the patch of
   castle ground that counts as its doorway), `overlay` (the highlight drawn on both sides), `onArrive` (what a friend
   says on arriving) and `build`. Leave `x` out to get the next free plot (a new place imported before others moves them along, so give it an `x` past the last plot, as the Sea Cliffs' 1500, version 127); `camera` (home, zoom, bounds), `labelAt`
   and `portal` are set just after the record because they use that `x`. Give `light` and `music` for an indoor
   place; leave `light` out and the place has the castle's sky, sun and time of day. A place can name its own curtain for the way in and out with `veil` (a CSS class on `#veil`; `magic` is the Dream Room's swirl). Coordinates in a place on its own plot are easiest written in its own x and offset once (see `sp` in `dream.js`): remember the approach points of spots too.
3. **The way in.** A place can sit inside another (`parent`, version 37: the inn's is the village); its `entrance`, `overlay` door patch and `doorLabel` are then in the parent, and the route planner walks through each door in turn. `portal` holds the walk on the castle side (`outside`, `castleSide` waypoints), where a friend
   appears (`arrive`), the walk on the place's side (`placeSide`) and `foot`. The route planner adds these and one
   warp. Make `foot` the last point of `placeSide` too: a route walks on from the last step in without visiting the
   foot, and leaves by walking to it. Friends outside the castle walls wait for the drawbridge on the way back.
   **A place out in the open on the castle's own ground** (the village, the kitchen garden, the pony paddock) is
   `joined: true` with an `area(x, z)`: no plot, no warp, no curtain; it is drawn with the castle and the camera glides
   there. Copy `src/places/garden.js`. Set its `portal` when the file loads, not in `build()`: the castle's trees keep
   clear of every joined place's way in (`nearWay` in `main.js`) and out of its area.
4. **The floor plan.** A place is an open floor with round obstacles (`posts`) and open points (`hub`, `wander`).
   Anything tall between the camera and the action goes in `walls`, each with the direction it faces, so it sinks out
   of the way like the castle's near walls (give a wall `near(goal, view)` to sink it only when the camera is close,
   as the outer wall does). A walk on the floor is a straight line, or two with one stop at the hub or a wander
   point, so a fence (a ring of posts) needs a wide gate and every spot in sight of it or of a wander point. Check
   with a test that records friends' tracks and measures them against `posts` (see "Testing").
   **Height** (version 122): a stair, ramp or path up to a raised top (a lookout, a terrace, a lighthouse balcony) is a
   `climbs` entry given to `climbing(place, [...])` from `src/engine/climb.js` just after the record: it gives the place a
   `ground(x, z)` and a `walk(a, b)`; spots on the top are made at their x and z as usual. A spiral must not overlap itself
   in plan (keep it under one turn), and a top's circle must not cover the stair's foot. A whole hill with a winding path
   is `src/places/crag.js`'s own `ground` and `walk`.
5. **Scenery.** Merge static scenery into batches (`Batch`) to keep draw calls down. A place made of many small
   plain-coloured pieces sets `flatten: true` to have them merged into a few meshes after it is built; anything that
   moves then goes in a group marked `userData.keep`. Colours come from the style
   guide's palette. Sourced buildings come through a kit file (see the `free-model-kit` skill). Window materials go
   in `WINDOW_MATS` so they glow at night. Always include a plain fallback if a model fails to load.
6. **Spots.** Add spots in the place's room so friends have somewhere to sit, play, eat or sleep, including one a
   four-legged friend can use.
7. **The room and its words.** Add the room to `src/content/rooms.js` (name, icon, label position), the narrator and
   arrival lines to `src/content/lines.js` (an object with `narrator` and `arrive`, listed in `PLACE_LINES` there,
   which the voice tools read: since version 48 `tools/export_lines.mjs` needs no change), and an icon to
   `src/ui/icons.js` if it needs one. Give every friend at least two arrival lines. A new room adds a recording of every
   line that names a room ("Off to the {room}!"), about 40 clips.
8. **On the map.** Give the place's spot in `src/content/worldmap.js` a `place` (and `holds`), or add a spot if the
   picture shows somewhere new. A new place counts towards the explorer's stamps by itself.
9. **Things to do.** A place needs something to click: the village has a well that sparkles and a bell that rings.
   Add an entry or two to the to-do scroll.
   **People who live there.** A ghost or a talking mirror that stays put is a resident: an entry in `RESIDENTS`
   (name and colours for the bubble, an anchor that follows them), `residentSay`, a voice role in
   `tools/voice_lines.py` and their lines in the place's lines object, named in its `speakers` (as the dungeon's ghost). Someone who walks
   about and has a day (the village's Mum, girl and stable boy since version 38) is a second-tier friend instead: a
   `DEFS` entry in `src/content/cast.js` with `tier: 2`, a `home` and a schedule that uses the new place's spots, a
   model in `FOLK_MODELS` in `main.js` (a Meshy character on `meshyOutfits`, loaded in the background so it never holds
   up the castle gates), lines, pairs and a voice. They appear in the More panel, grouped by `home`.
   A one-outfit character on `meshyOutfits` needs `homeOutfit = 0`, or the time-of-day gown change dresses it in
   outfits it lacks and it vanishes. Never put `{name}` twice in one line: only the first is filled in.
10. **Voices.** `python3 tools/voice_lines.py` records every missing line with ElevenLabs, including each line that
   names the new room. Check the allowance first (`GET /v1/user/subscription`). The credential is added by the
   environment: never ask for a key.
11. **Nothing outside the place's own file should name it,** apart from the import and kit call in `main.js`.

## Testing

- `node tools/smoke.mjs http://localhost:8768/index.html` walks every friend between every pair of rooms, including
  the new one, and prints the frame's triangle count. Keep a frame well under a million triangles.
- `node tools/zfight.mjs http://localhost:8768/index.html` lists surfaces lying on top of each other (they flicker as
  the view moves), with the line of code that made each: nudge one a hair apart.
- `node tools/shoot_places.mjs http://localhost:8768/index.html <prefix>` pictures every place. For one place by
  hand: `__castle.View.set('<id>')` then `__castle.sim()`. Take day and night pictures of an outdoor place.
- Send all seven friends there and look at where they stand. Record their tracks once a second while they walk there
  and check no step passes through a post (the version 48 garden and paddock test did this and found two problems).

## What tends to go wrong

- A place with no `light` has no shadows unless the sun follows the camera's plot (`applyLighting` does this now).
- A new top-level folder the game needs must be added to the copy command in `netlify.toml`, or the live site breaks.
- Model packs face one way (Quaternius's village faces +z): turn each building toward the square.
- Buildings nearest the camera sink flat by the wall rule and can look like coloured slabs; place low things on the
  camera side.
- Screenshots time out in software rendering above about 1200 by 800.
- Something hung on a wall (`deco`) may be given a copy of its material so it can fade as the wall sinks: change such
  a thing through `mesh.material`, never through the material you made it with.
- Characters loaded in the background arrive in real time, not game time: a test that only runs `sim()` can picture
  them before they are drawn. Wait in real time first (`tools/shoot_folk.mjs` does).

Then log and ship it with the `bramblemoon-ship-a-change` skill, and write a section for the place in
`docs/design-notes.md`.
