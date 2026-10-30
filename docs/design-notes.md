# Bramblemoon Castle: design notes

The game is a single self-contained HTML file, `index.html` at the root of this repository, and the repository is the source of truth. It is currently version 16 ("Secret Tower and kindness"). The playable copy is https://starbramble.netlify.app/, which Netlify deploys automatically from the `main` branch. It started as a claude.ai artifact, which is now retired.

## What it is
An isometric 3D dollhouse castle for Sam to drive while Clementine directs. Seven friends follow a four-part daily schedule. You can pick any friend and send them to any room, and the day runs on its own or can be scrubbed along the sky ribbon. There is no score, no fail state and no inventory.

## Cast and schedule
| Friend | Morning | Midday | Evening | Midnight |
|---|---|---|---|---|
| Princess Tindra (ice; renamed from Isla in version 6, her code id is still `isla`) | Kitchen, breakfast | Throne Room, on the throne | Courtyard, snow magic | Her bedroom, asleep |
| Nocturna (night witch) | Witch's Tower, napping in her armchair | Kitchen, baking moon cookies | Courtyard, star magic | Witch's Tower, brewing |
| Mochi (capybara, wears a clementine; Sam's stand-in) | Stable, munching hay | Courtyard fountain, warm bath | Throne Room, keeping the queen company (becomes a dragon) | Tindra's rug, asleep |
| Stardust (unicorn) | Stable, eating | Meadow over the drawbridge, prancing | Kitchen, carrots | Stable, asleep |
| Iris (rainbow fairy) | Courtyard, watering flowers | Throne Room, making rainbows | Courtyard, sparkles | Witch's Tower, stargazing |
| Queen Julia (queen bee, stand-in for Sam's wife) | Kitchen, coffee and a croissant | Long Gallery, admiring portraits | Throne Room, on the throne holding court | Courtyard, singing to the moon with a golden microphone |
| Princess Clementine (little princess with a spooky side, stand-in for Sam's daughter) | Kitchen, pancakes | Meadow, dancing | Throne Room, twirling at the ball | Witch's Tower, spells with Nocturna |

Julia wears a red sequined mermaid gown with a gold queen-bee brooch, hoop earrings and long straight black hair (inspired by Pauline from Mario). Clementine has long curly brown hair and changes gown with the time of day, with a sparkle when she does: a gold sunrise ball gown with black lace (morning), crimson with black thorn vines and a rose (midday), violet with gold stars (evening), and a black dark-fairy gown with a spiky collar, glowing green trim and little horns (midnight). Clementine calls Julia "Mommy".

Friends greet each other when they arrive in an occupied room. They also chat every 20 to 40 seconds, using pair-specific lines such as Nocturna asking Mochi about his hat ("A clementine. It is my hat."). A manual order holds until the next time-of-day change, or the one after if fewer than 20 seconds remain.

## Castle
- Tea party: a garden table in the Meadow (west of the path) with a tuffet for each friend in their colour and floor cushions for Mochi and Stardust. The Tea party button (or T) lays it for tea and calls everyone over; see below.
- Rooms: Throne Room, Kitchen, Witch's Tower (spiral stair up to the top room), Tindra's Bedroom, Courtyard with fountain and cloisters, Unicorn Stable, Long Gallery (portraits on easels, suits of armour), the Meadow outside the drawbridge, the Dungeon (down a stairwell in the Throne Room floor; see below), and the Secret Tower (Clementine's playroom at the top of the north-east tower, up through a little purple door in the kitchen corner; see below).
- The drawbridge lowers in the morning, rises at midnight, and lowers on demand when someone needs to cross.
- Clickable details: drawbridge, fountain, torches, oven (cookies), treasure chest, cauldron, crystal ball, telescope (shooting star), music box (lullaby), suits of armour (wave), gallery portraits, hay pile, signpost, ducks in the moat, and the tower roof (bats).
- Dungeon clickables: Boo the ghost, Mr. Bones, his cell door, the glowing mushrooms (they change colour), the spider on its thread, the mouse in its hole, the torches, and the stairs (back up).
- Camera: isometric with 90-degree rotation. Front walls, the gatehouse and the nearest corner tower lower out of the way. The witch's tower turns see-through when someone is inside or the pointer is over it.

## Controls
Picking a friend shows their portrait card. To send several at once, Shift-click (or Cmd/Ctrl-click) more friends in the castle or the tray, or click Everyone at the end of the tray (key 0); the next room order goes to all of them and only the first one answers. Click a friend, then click a room or its label, or drag a friend onto a room. Double-click a friend to follow them. Drag or two-finger scroll to pan, and pinch to zoom. The "Time moves / Time stays" button next to the sky bar stops or restarts the clock; friends keep playing while it is stopped, and manual orders hold until the clock moves on. Q and E rotate, Space toggles the clock, keys 1 to 7 pick a friend, G goes down to the dungeon or back up, T starts or finishes a tea party, and M mutes. The Dungeon button under the camera controls (or the stairwell in the Throne Room floor) takes the camera down; it reads Castle down there, and the castle button also goes back up.

## Tech
Three.js r169, loaded from jsdelivr through an import map (the post-processing passes come from Three's own addons). All models and textures are procedural (primitives with toon shading, and canvas textures). The main surfaces (wall stone, flagstones, cobbles, planks, kitchen tiles, brick, roof shingles, grass, the island's earth cliff and wood) are painted at load by a small hand-painted texture kit (`paintBlock`, `paintCourses`, tileable `fbm` noise and `mottle`): chunky shapes with light baked onto their top edges, dark gaps, brush strokes, chips, a little moss and soft colour mottling. Grass uses a 1024px texture spread over 8 world units so its pattern doesn't visibly repeat. Music and sound effects are synthesized with Web Audio. Spoken lines play recorded ElevenLabs clips from `assets/voices/` (`index.json` maps each line's text to its clip) through the Web Audio voice bus; any line without a recording falls back to the Mac's built-in speech voices. When a friend has recordings, line choices prefer recorded lines so they don't switch voices mid-scene. Static geometry is merged to keep draw calls near 400.

Rendering goes through a post-processing chain: ambient occlusion (GTAO, half resolution on Retina screens) for contact shadows, bloom so flames, windows and magic glow, then tone mapping and a colour grade with a vignette. The sky is drawn inside WebGL so the effects cover the whole picture. The `SKY` table sets lighting, bloom and grade per time of day. If frames slow, the game first lowers the render resolution, then turns off ambient occlusion, then bloom.

## Change log
- Version 1: first playable.
- Version 2: the clock toggle became a labelled "Time moves / Time stays" button.
- Version 3: lighting pass. Contact shadows, glow on flames and windows, a colour grade for each time of day, light haze, sharper sun shadows and soft reflections on metal. First step of the graphics roadmap below.
- Version 4: Julia and Clementine join the cast, with their own schedules, lines and pair chats; Clementine changes gown with the time of day. Recorded voices for Isla (Alice), Nocturna (Lily), Mochi (Bill), Stardust (Laura), Iris (Jessica) and the storyteller (George) for every line that doesn't drop in a name, room or time of day.
- Version 5: hand-painted textures for walls, floors, cobbles, wood, tiles, brick, roofs, grass and the island cliff. Julia and Clementine are now Queen Julia and Princess Clementine.
- Version 6: Princess Isla is renamed Princess Tindra (Swedish for "to twinkle"). Every line is recorded, including each filled-in variant of the lines that name a friend, room or time of day: Queen Julia (Charlotte) and Princess Clementine (Candy, softened) join the voiced cast. Voices are levelled to the same loudness as they play.
- Version 7: Blender pilot. Mochi is rebuilt in Blender as one smooth, seamless skinned body (blunt muzzle, little ears, sleepy eyelids, painted pale belly and dark muzzle, a dimpled clementine) driven by the existing animation code, and the courtyard fountain is a carved octagonal basin with panels, a rounded rim, a ringed pedestal and a scalloped bowl in the painted stone.
- Version 8: Princess Clementine is rebuilt in Blender: a sculpted head with big painted brown eyes (catchlights, lashes, brows), blush, a button nose and smile; long spiral curls and a curly fringe; puff sleeves, a bodice with a sash and bow, and a tiered ball gown with folds, shaped overskirt and trim. Her four gowns are now sculpted too (gold sunrise with black lace, crimson with black thorn vines and a rose, violet twilight with gold star sequins and a crescent moon, and the dark-fairy gown with a spiky collar, glowing green trim and curling horns).
- Version 8 then rebases Clementine to the Nintendo style (see Art direction) after Sam found the sculpted-eye face nightmarish. Earlier in version 8 she had a Disney-style head after Sam found the first face too blocky: a large rounded skull tapering through soft cheeks to a small chin, eyeballs set in sockets with painted irises, skin eyelids and winged lashes, arched brows, a button nose and a curved smile, and smooth hair that hugs the head with soft bangs and extra ringlets.
- Version 10: the whole cast now matches the Nintendo style: Princess Tindra (lavender bob, ice-crystal tiara, periwinkle gown with fur trim, snowflake wand), Nocturna (horned headdress with star tips, smoky violet eyes, spiky collar, starry robe, two-tone cape, moon staff), Iris (pink buns, rainbow bead crown, rainbow-striped dress with petal hem, shimmering wings, star wand) and Stardust (chubby white toy unicorn with a spiral horn, rainbow mane and tail, gold hooves and flank stars), all built in Blender; Mochi is glossy too. Mochi's dragon form arrives: in the evening he keeps Queen Julia company in the Throne Room, and when they are both there he transforms (burst of stars, roar) into a big orange dragon with his clementine hat, horns, back spikes, flapping bat wings and a spade tail, with new recorded lines for both. He turns back when either leaves or the evening ends.
- Version 9: Queen Julia is rebuilt in Blender in the Nintendo style, inspired by Pauline: tall and slim, a slightly larger head, long glossy black hair with a side-swept fringe and a shine band, painted almond eyes with winged liner, a red smile, gold hoops, a gold crown with red gems, a deep red sequinned mermaid gown with the gold queen-bee brooch, gold bangles, and a golden microphone that appears only while she sings. She sinks into the throne when she sits.
- Version 11: the front walls and towers that sink out of the way no longer shimmer. Sinking used to squash their stone texture into thin stripes that flickered as the camera moved (worst on a phone); now the stone keeps its size and the wall just gets shorter. The round tops of towers and other cylinders show square stone blocks instead of stretched stripes.
- Version 12: the game is renamed from Starbramble Castle to Bramblemoon Castle. Bramblemoon is the whole kingdom, so later games or places can be Bramblemoon Forest and so on. The title card (with a new subtitle: "A castle full of royals, magic and one very sleepy capybara, in the kingdom of Bramblemoon."), page title, crest, the sign by the moat, Queen Julia's title (Queen of Bramblemoon) and the storyteller's good-morning line are updated; the web address, repo name and saved voice picks keep the old name for now.
- Version 13: the friends tray at the bottom shows round crops of the painted portraits instead of the 3D renders (cut by `tools/avatars.py` into `assets/portraits/faces/`); Clementine's follows her gown.
- Version 14: the dungeon, Clementine's idea. A stairwell in the Throne Room floor leads down to it; the Dungeon button (or G, or clicking the stairwell) takes the camera down there and back. It has two jail cells (Mr. Bones the skeleton sits in one with a purple bow tie; the other has a straw bed), Boo the friendly ghost floating about, glowing mushrooms, chains, cobwebs, a spider, a mouse, a table with a grinning pumpkin and a spell book, barrels and a dripping puddle. Friends can be sent there like any room, walk down the stairs, and say a dungeon line when they arrive; Boo often says hello back. Sending a friend down takes the camera with them. Boo (Bella) and Mr. Bones (Callum) have recorded voices.
- Version 15: the tea party. A Tea party button (or T) lays the table in the meadow with a sparkle (teapot, cake stand, saucers, fairy lights) and calls everyone over. Each friend sits at their own tuffet or cushion and sips from a teacup; once everyone is seated Clementine welcomes them and pours, a guest says something, and she raises a toast and the cups clink. The party lasts until the next change of time, or press the button (now "Tea is over") to send everyone back. All new lines are recorded. Also new: picking a group of friends (Shift-click, or the Everyone button) and sending them anywhere together.
- Version 16: the Secret Tower and kindness. The north-east tower (purple flag) opens: a little purple door with a heart in the kitchen's north-east corner (the oven moved over to make room) leads up to Clementine's spooky-cute playroom, shown on its own floor like the dungeon. It has a bed with a black-and-pink canopy, a wardrobe, a Magic Mirror that talks (Ingrid's voice), a toy chest that pops open, a rocking horse friends can ride, a tiny castle dollhouse, a reading nook with a pumpkin lantern, Mochi's basket, fairy lights and a bat mobile. The camera code now handles any number of extra floors (`View.place`), ready for a ballroom upstairs. Kindness: the Kindness Jar (top left) and the first two Moments, where picture cards ask Clementine what the friends should do: sharing the last cupcake at the tea party, and taking turns on the throne. See "Kindness" below. All new lines are recorded.
- Version 8 also adds portrait mode: picking a friend slides in a framed storybook card with a large portrait, their name and title. Painted portraits (listed in `assets/portraits/index.json`, made by `tools/portraits.py` with OpenAI's gpt-image-2 in a 1950s fairy-tale film meets watercolour animation style) replace the 3D renders; all seven friends have one, and Clementine has one per gown that follows what she's wearing.

## Ideas for the next pass
- Clementine's feedback first: favourite friend, favourite room, any confusion.
- Arrange mode: drag furniture onto snap points.
- More of the cast (the original plan had about 20), plus renaming friends.
- A wardrobe for Clementine: pick her dress instead of it changing with the time of day. Other friends may get outfits later.
- A Talk button for Claude-written lines between two friends, with canned fallbacks.
- Replacing procedural models with sculpted ones if these start to feel thin.

## Art direction (chosen in version 8)
Mario Kart / Princess Peach: characters look like glossy toy figurines.
- Faces are smooth and round (Baby Peach proportions for the children), with the eyes, brows and lashes PAINTED on as a texture decal, never sculpted eyeballs or lids.
- Tiny button nose, simple painted-looking smile, rosy round cheeks.
- Glossy, softly lit materials with a warm rim light (`glossMat` in the game, roughness about 0.45 in Blender); no black ink outlines on these models.
- Hair is one smooth glossy volume with a lighter shine band and a few big simple shapes (for Clementine: soft waves ending in a row of big bouncy curls). Avoid separate spring-like strands or tubes; they read as geometric.
- Bodies are made of soft blended forms (tapered arms with an elbow and mitten hands), not primitives stacked on each other.
- Bright, saturated colours.
Every friend is in this style since version 10. The older code-built shapes remain only as fallbacks.

## Graphics roadmap
The goal is a stylized, hand-painted look in the spirit of World of Warcraft: cartoonish but not babyish. Sam wants free tools only, is happy to use AI-generated assets, and the target is a Mac browser.
1. Lighting and post-processing (done in version 3).
2. Hand-painted texture set for stone, wood, roof tiles, grass and cobbles (first pass done in version 5, painted in code), plus a softer custom shading model. An AI image generator could later replace the hero textures with true hand-painted art.
3. Real 3D models (glTF) for props and scenery. Blender runs in the cloud sandbox and is driven by Python scripts (`tools/models/`); the fountain was the first (version 7).
4. New rigged, animated characters, built the same way (Mochi was the pilot in version 7). The humans (dresses, hair, faces) should gain the most. An AI 3D generator (Meshy, Tripo) could supply more detailed base meshes to clean up and rig in Blender if scripted models hit their limit.
5. Polish: magic effects, wind on grass and flags, a better water shader.

## Audio roadmap
Clementine can't read yet, so the spoken lines carry the story. Speech bubbles stay, and every line should be heard.
1. Voices (done in version 6): Tindra (Alice), Nocturna (Lily), Mochi (Bill), Stardust (Laura), Iris (Jessica), Queen Julia (Charlotte), Princess Clementine (Candy, with a softer delivery, a gentle low-pass and a little less gain) and the storyteller (George). Every line is recorded, including all filled-in variants. New or changed lines need `tools/voice_lines.py` run again. Sam is on the ElevenLabs Starter plan (about 30,000 characters a month). Still to do: a signature sound for each friend. Originally planned as: record every line once with ElevenLabs (free plan: about 10,000 characters a month, non-commercial, credit ElevenLabs in the help panel), plus a signature sound for each friend. An audition page at `/audition` lets Clementine pick each friend's voice. Browser speech stays as the fallback for any line without a recording. The API key lives in the cloud environment's credentials, never in the repo.
2. Ambience that follows the camera (birds, fountain, oven, crickets, owl) and recorded sound effects in place of the synthesized ones.
3. Music on real sampled instruments, with a composed castle theme per time of day and a short motif for each friend.
4. Polish: stereo panning by screen position, warmer indoor reverb.

## Mochi's dragon form (version 10)
Mochi is Sam's stand-in. When Mochi and Queen Julia are both settled in the Throne Room in the evening (his schedule takes him there), he transforms into a dragon (`dragonCheck`, `Agent.setDragon`, model `mochi_dragon.glb` from `tools/models/build_dragon.py`), roars, and they trade lines (`LINES.mochi.dragon`, `LINES.julia.dragon`). He turns back (`LINES.mochi.undragon`) when either leaves or the evening ends. Sending Mochi to the Throne Room while Julia is on her throne in the evening triggers it too.

## The dungeon (version 14)
Clementine asked for a dungeon. It is spooky-cute rather than scary: no prisoners, just residents who like it there.
- How it's shown: the dungeon is its own little world, built far off to the side of the castle (`DG.x`), and the camera switches between the two the way The Sims goes down a floor (`View.go`): a dark curtain, then the camera glides down into the dungeon (or up into the castle). Only one of the two is drawn at a time, so it costs nothing while you're in the castle. The dungeon looks the same at any time of day (`dungeonLighting`).
- Getting there: a six-step stairwell in the Throne Room floor (west side, by the pillars), with a green lantern and a ghost sign. Friends walk down it, through the dark doorway at the bottom, and appear at the dungeon's door at the top of its own stair (`planRoute`, `warp` waypoints). Sending a friend there takes the camera down when they reach the bottom; following a friend (double-click) or clicking them in the tray goes wherever they are.
- In it: two cells along the left wall (Mr. Bones on his bench in one, whose door can be opened; a straw bed in the other, which friends can nap on), mushrooms that glow and change colour, chains, cobwebs with a spider that drops when clicked, a mouse that peeks out of its hole and runs a loop when clicked, a table with a candle, a spell book and a jack-o'-lantern, barrels and crates, and a puddle that drips. The walls nearest the camera sink like the castle's.
- Residents: Boo, a friendly little ghost who floats a figure of eight, stops to face you when talking, now and then turns see-through, and spins and says "Boo!" when clicked. Mr. Bones, a skeleton in a bow tie who taps his foot, chatters his jaw when he talks and waves when clicked. Their lines are in `DUNGEON_LINES`.
- Nobody's schedule goes to the dungeon yet; it's a place Clementine sends friends. An easy next step would be a midnight visit (Clementine and Nocturna telling ghost stories with Boo), or Mr. Bones joining the ball.

## The tea party (version 15)
- Table at `TEA.c` in the Meadow, seats in `TEA_SEATS` (each friend has their own; tea spots are skipped by `chooseSpot`, so friends only sit there for a party). The tea set is its own little batch (`TEA.set`) that scales in and out.
- `Tea.start` sends everyone with verb `tea` and a manual hold like an order (two time changes if fewer than 40 seconds are left). `Tea.update` opens the party once everyone who's coming is seated (or after 40 seconds with two or more): the host (Clementine, else Julia, Tindra or Nocturna) says a `TEA_LINES.welcome` line, a guest says a tea line, then the host says a `TEA_LINES.cheers` line while everyone raises their cup. The party ends when nobody is at the table any more.
- Friends with hands get a teacup on their right arm (`addTeacup`, placed at the bottom of the arm's bounding box), shown only while having tea. Mochi and Stardust have cups on the grass and dip their heads to them.
- Ideas: tea at midnight with Boo, Clementine choosing who sits next to whom, passing the cake as a sharing moment.

## The Secret Tower (version 16)
- Clementine asked to open the north-east tower (Sam's "north" is up and to the right of the Throne Room on screen). It's a separate little world at `NT.x` like the dungeon; `placeOf(x)` says which floor a point is on, and `View.go('castle' | 'dungeon' | 'nest')` switches floors behind the curtain. The internal room id is `nest`; friends call it "the secret tower".
- Getting there: friends walk to `KDOOR.out` in the kitchen corner, step through the door (a `warp`) and climb a stair up through a hatch in the tower floor (`planRoute`'s nest branch). Clicking the door, the tower or the hatch moves the camera.
- The walls nearest the camera sink like the dungeon's (they share `DUNGEON.walls`). Lighting is `nestLighting` (warm pink, the same at any time of day).
- Nobody's schedule goes there yet. Ideas: Clementine's bedtime, a sleepover, dressing up at the wardrobe, the mirror giving kindness quests.

## Kindness (version 16)
Sam wants the game to help Clementine practise playing nice, sharing and treating people well. Agreed approach (see `docs/next-pass-proposal.md`):
- A Moment happens on its own now and then (`Moments.update`, at most one every two to four minutes). The day pauses, the storyteller sets the scene, and picture cards (`#moment`) appear and are read aloud; hovering reads one again, tapping chooses.
- Kind choices send a heart flying into the Kindness Jar (`Kind`, five hearts per jar, kept in this browser). A full jar sets off fireworks and adds a gold star under the jar.
- Unkind choices are allowed. The friend droops and shows little tears (`sadT`) and says how they feel; then a second card offers "Say sorry" (which earns the heart back) or "Do nothing", where the friend walks off and the other friend says the lesson themselves ("Cake is not so nice when your friend is sad").
- The lesson is said by the friends inside the story, not by the storyteller.
- Moments so far (`MOMENT_LINES`): `cupcake` (sharing; during a tea party once Mochi and Stardust are seated) and `throne` (taking turns; when Clementine is in the Throne Room while Tindra is on the throne). Next: Boo is lonely (including others), Stardust squashes Iris's flowers (saying sorry), Nocturna's spell goes wrong (kind words).

## Future direction: letter learning
Once the game grows past "send a friend to a room", turn it toward learning letters. Clementine can't read yet but follows the speech, so letters should always be spoken as well as shown. To design later.
