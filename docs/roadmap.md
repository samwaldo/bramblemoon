# Bramblemoon: the road to a game (29 November 2026)

Sam, after version 101: "Spread things out, make everything feel more epic. Identify your own view of things that still
look first gen or weak and add polish. The water and rivers don't look great. All the places like the dream room and
unicorn island are just circles with some stuff dotted round - cute but let's make them feel less like circles and
more like actual places. Find ways to give everything more texture. Develop a more ambitious roadmap to get this game a
bit more like a game. Have fun, try to build out more of the soul of the world."

This file is the working list. The two-hourly check-ins take the next unticked item from "Now", one version each, tested
and put live. `docs/handover.md` keeps the history and the older roadmap; `docs/design-notes.md` the change log.

## What Bramblemoon is for

A storybook kingdom a small child plays in with a grown-up: friends with days of their own, places to send them, little
things to find and tap. It is not a game of winning and losing, and it never should be. "More like a game" here means
**reasons to go somewhere, things that change because you did something, and things that remember you**: a world
that feels alive between visits, small goals that pull you across the map, and a sense that the kingdom is big and
has corners still unexplored.

## An honest look (29 November, from pictures of every place)

Strong: the castle and its grounds, the village, the forest glade, the new north (forest edge, mountains), the
Witch's Tower room, the characters and their voices, the stories.

First-generation, in order of how much it shows:

1. **Water.** Flat single-colour shapes: the lake, the stream, the island's sea, the forest brook, the lagoon's pool.
   No shore, no movement you can read, no depth. Water is everywhere on the map, so this lifts the whole game.
2. **Places that are discs.** Unicorn Island is a round island in a round sea; the Dream Room a round floor on round
   clouds; the Caves, the Lagoon and the Ice Palace's hall a round floor ringed by walls; the Ice Kingdom a round
   courtyard. Real places have an edge you want to look past: coves, cliffs, terraces, paths leading off, things
   half-hidden, distant scenery, height.
3. **Flat ground.** Every floor is one flat colour or texture. Paths, worn patches, puddles, roots, scattered
   pebbles, moss, snow drifts, rugs of flowers would give texture and a sense of being lived in.
4. **[Done, versions 123 and 135: the inn's lawn; the Witch's Tower on the crag's top, Moth's hideout above the village, the Secret Tower over the castle's roofs] Sky and distance inside places.** Indoor places sit in a black or flat void. A painted backdrop beyond the
   windows and edges (the castle far off, mountains, the sea, the stars) makes each feel part of one world.
5. **The old meadow** south-west of the castle, empty since the arches moved north.

## Now (the polish run, one version each)

- [x] **Storybook water** (version 102) everywhere outdoors: a shared shader with a shallow edge, a deeper middle, drifting
  ripple lines like ink strokes, foam along the shore, glints that sparkle, and night colours; banks with stones and
  reeds. Lake, stream, island sea, forest brook, moat, lagoon pool.
- [x] **Unicorn Island as a real island** (version 103): a wobbly coastline with coves and a sandbar, rocky headlands, a little
  jetty, tide pools, the waterfall cliff rising higher, palms and blossom groves; far islands and a lighthouse on the
  horizon.
- [x] **The Dream Room as a dreamscape** (version 104): terraces of cloud at different heights joined by little bridges and steps,
  floating islands drifting past, a moon you could almost touch, a rainbow road off into the sky.
- [x] **The Ice Kingdom with relief** (version 105): snow banks and ice cliffs round the courtyard, a frozen waterfall, the palace
  on a rise with steps, icicle arches, the mountains closer.
- [x] **The Caves as caverns** (version 106): an irregular cave with side chambers, stalactites, an underground river under a
  little bridge, glow-worm ceilings, the rail running off into a tunnel.
- [x] **The Lagoon and the Ice Palace hall** (versions 107 and 108): break the ring: reef walls with openings to the open sea, kelp
  forests, a sunken arch; the hall as a long throne room with pillars and side galleries.
- [x] **Texture on the ground** (version 110: flower drifts and fallen leaves; more to do inside places): worn paths, stepping stones, flower drifts, pebbles, puddles after rain, leaves in
  autumn colours under the forest's edge, footprints in the snow.
- [x] **The old meadow** (version 110: the picnic hill): a picnic hill with a kite, or the start of the **Bramble Road** (see below).

## Sam's list of 30 November (versions 116 to 119)

- [x] Legs vanishing under the castle gate; stories hush the music; far-off chatter not heard (116)
- [x] Errands asked of you: a friend calls you over, you find it, you give it back (116; Mochi's duck works)
- [x] Saving: the time and looks too, a "Saved" tick, and a Your save panel to download, load or start again (116)
- [x] The witch's crag as a big hill you climb, with the castle's old round tower on top; the corner of the castle a square Library (117)
- [x] The caves walled with real scanned rock, the floor rising to a terrace (118)
- [x] More height: the crag, the cave terrace, the Ice Palace on its rise; places can have `ground` now (117 to 119)
- [x] More of it: the island's waterfall cliff to climb, the Dream Room's cloud terraces walked on rather than hopped to, the village on a slope (122: the island's lookout, the Dream Room's stair, the bell tower hill; `src/engine/climb.js`)

## Next: the soul of the world (game systems, each small and self-contained)

1. **[Done, versions 109 and 111] Moth's potions (the loop that ties the map together).** Ingredients grow or hide in each place: glowing
   mushrooms (forest, at night), frost crystals (Ice Kingdom), pearls (lagoon), rainbow drops (island waterfall),
   star dust (the Library telescope), honey (kitchen garden). Friends gather them (tap a sparkle, or send a friend
   on an errand). In the Witch's Tower the cauldron takes three, and the potion does something to the world: make it
   snow anywhere, a rainbow over the castle, flowers bloom, everyone tiny for a minute, a friend glows, Mochi turns
   into a dragon by day. A recipe book fills in as you discover them. No failure: a wrong mix makes a funny puff of
   coloured smoke and a giggle.
2. **[Done, version 125: the 📔 Kingdom Journal, with outings and favourite things learned by watching] The Kingdom Journal.** One book that remembers: places explored, friends' favourite things learned by
   watching them, potions made, gems and stickers found, photos. It replaces the scattered progress pieces with a
   single, beautiful record a child can leaf through.
3. **[Done, version 124: outings, as well as the wishes of version 112] Friends who want things.** Grow the errands into little wishes that need a trip: Tindra wants frost flowers for
   her hair (Ice Kingdom), Mochi wants the biggest apple (orchard), Iris wants to see the northern lights
   (midnight, Ice Kingdom), Julia wants pearls for a song (lagoon). A wish, a journey, a small celebration.
4. **[Done, version 126: birthdays, market day, ball night, full moon and rainy days, shown on the world map] Days that are different.** A festival calendar: market day in the village, a ball night, a full moon when the
   Witch's Tower glows and bats fly, rainy days with puddles and frogs, a birthday (any friend's). The world map
   shows what is on today.
5. **[Done, version 128: the balloon, the carriage to the village, the rowing boat, the swan boat and the mine cart carry a friend] Getting about.** Ride a unicorn or the mine cart with a friend aboard, a boat across the lake, the hot-air
   balloon over the kingdom (a gentle aerial view of the whole map), a carriage on the Bramble Road to the village.
6. **[Done, version 129: memory shelves at home fill with keepsakes from outings and wishes] Homes that grow.** Each friend's bedroom gains things from their wishes and finds (a crystal for Tindra, a
   pearl for Julia), so the castle fills up with memories of play.
7. **[Done, versions 127 and 133: the Sea Cliffs with the lighthouse and the windmill hill; the beanstalk in the forest up to the Cloud Kingdom] New corners of the map.** The Bramble Road south through the old meadow to a windmill hill and the sea cliffs;
   a lighthouse; the giant's beanstalk in the forest; a cloud kingdom above the Dream Room.

## Rules of thumb (so the soul stays the same)

- Nothing scary, nothing lost for good, no timers that punish. Gentle surprises and things to tap.
- Every new thing has voices: friends say something when they arrive, find or make it.
- Budget: a frame under a million triangles (about 870,000 at the castle's usual zoom since version 136), textures at most 1024 pixels, phones first.
- The storybook ink palette (teal, cream, amber) and Sam's style guide decide colours.
- Sam decides what characters look like, anything bought, and Meshy beyond the standing budget.

## Clementine's adventures (version 140, Sam, 1 December 2026)

Sam: "can we make opening quests that draw Clementine in by offering things to her and about her character? Like an
adventure to get a new dress." A letter offers her something made just for her; a few steps across the map earn it.

- [x] The first three: Moth's Moonlight Cape, her mother's Rainbow Ribbon Train, Mochi's Clementine Blossom Crown (140)
- [ ] More letters from the rest of Sam's cast: Mum (a lace apron and a baking day at the inn), the village girl (matching
  friendship bracelets), the stable boy (riding boots and a pony ride to the sea cliffs)
- [ ] A real new gown as a prize (a Meshy model, about 35 credits each for Clementine): needs Sam's yes, since the balance
  (174) is under the 200 kept in hand
- [ ] The letters come by a bat or a bird that flies to her tower, so the castle itself tells her
- [ ] Longer adventures in chapters, later, for the mischief-maker story (Sam to choose the character)

