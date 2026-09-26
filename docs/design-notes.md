# Starbramble Castle: design notes

The game is a single self-contained HTML file, `index.html` at the root of this repository, and the repository is the source of truth. It is also published as a private artifact for playing: https://claude.ai/artifact/X6ZfeJECj5qifAM4rCsNGi (version 2, "Time stays toggle"). After a change is committed, republish `index.html` to that same URL so the playable copy matches the repo.

## What it is
An isometric 3D dollhouse castle for Sam to drive while Clementine directs. Five friends follow a four-part daily schedule. You can pick any friend and send them to any room, and the day runs on its own or can be scrubbed along the sky ribbon. There is no score, no fail state and no inventory.

## Cast and schedule
| Friend | Morning | Midday | Evening | Midnight |
|---|---|---|---|---|
| Princess Isla (ice) | Kitchen, breakfast | Throne Room, on the throne | Courtyard, snow magic | Her bedroom, asleep |
| Nocturna (night witch) | Witch's Tower, napping in her armchair | Kitchen, baking moon cookies | Courtyard, star magic | Witch's Tower, brewing |
| Mochi (capybara, wears a clementine) | Stable, munching hay | Courtyard fountain, warm bath | Kitchen, supper | Isla's rug, asleep |
| Stardust (unicorn) | Stable, eating | Meadow over the drawbridge, prancing | Kitchen, carrots | Stable, asleep |
| Iris (rainbow fairy) | Courtyard, watering flowers | Throne Room, making rainbows | Courtyard, sparkles | Witch's Tower, stargazing |

Friends greet each other when they arrive in an occupied room. They also chat every 20 to 40 seconds, using pair-specific lines such as Nocturna asking Mochi about his hat ("A clementine. It is my hat."). A manual order holds until the next time-of-day change, or the one after if fewer than 20 seconds remain.

## Castle
- Rooms: Throne Room, Kitchen, Witch's Tower (spiral stair up to the top room), Isla's Bedroom, Courtyard with fountain and cloisters, Unicorn Stable, Long Gallery (portraits on easels, suits of armour), and the Meadow outside the drawbridge.
- The drawbridge lowers in the morning, rises at midnight, and lowers on demand when someone needs to cross.
- Clickable details: drawbridge, fountain, torches, oven (cookies), treasure chest, cauldron, crystal ball, telescope (shooting star), music box (lullaby), suits of armour (wave), gallery portraits, hay pile, signpost, ducks in the moat, and the tower roof (bats).
- Camera: isometric with 90-degree rotation. Front walls, the gatehouse and the nearest corner tower lower out of the way. The witch's tower turns see-through when someone is inside or the pointer is over it.

## Controls
Click a friend, then click a room or its label, or drag a friend onto a room. Double-click a friend to follow them. Drag or two-finger scroll to pan, and pinch to zoom. The "Time moves / Time stays" button next to the sky bar stops or restarts the clock; friends keep playing while it is stopped, and manual orders hold until the clock moves on. Q and E rotate, Space toggles the clock, keys 1 to 5 pick a friend, and M mutes.

## Tech
Three.js r169, loaded from jsdelivr. All models and textures are procedural (canvas textures and primitives with toon shading). Music and sound effects are synthesized with Web Audio, and voices use the Mac's built-in speech voices, one per character. Static geometry is merged to keep draw calls near 400, and the render resolution steps down automatically if frames slow.

## Change log
- Version 1: first playable.
- Version 2: the clock toggle became a labelled "Time moves / Time stays" button.

## Ideas for the next pass
- Clementine's feedback first: favourite friend, favourite room, any confusion.
- Arrange mode: drag furniture onto snap points.
- More of the cast (the original plan had about 20), plus renaming friends.
- A Talk button for Claude-written lines between two friends, with canned fallbacks.
- Replacing procedural models with sculpted ones if these start to feel thin.
