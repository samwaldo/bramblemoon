# Next pass: proposal for Sam (draft, not built yet)

Written after version 15 (tea party, group picking). Nothing here is decided. Mark it up and we'll turn the agreed parts into the design notes.

**Sam's answers so far:** the tower is the north-east one (to the right, near the kitchen; "north" means up and to the right of the Throne Room on screen). Start the lessons with sharing. Offer unkind choices, with a gentle nudge or consequence. The lesson can be said out loud, but it's better if it comes from inside the story (a friend says it, or something happens) than from the storyteller.

## 1. Kindness: how the lessons get in

The goal is for Clementine to practise playing nice, sharing, taking turns, including people and saying sorry, without the game nagging her. She can't read, so everything is spoken and shown in pictures.

### Moments
The main tool is a **Moment**: a small situation that comes up on its own among the friends, where the storyteller asks Clementine what should happen and she picks one of two or three big picture cards.

- Every card is read aloud when it appears and again when she touches it, and it shows a picture (painted like the portraits).
- The kind choice gets a warm result: the friend smiles, hearts, a little thank-you line, and a heart goes in the Kindness Jar (below).
- An unkind choice is allowed and is never punished with a "wrong!" sound. The friend looks sad and says how they feel ("That made me feel left out."). Then the storyteller asks, "What could we do to make it better?" and she gets a repair choice (say sorry, share, invite them). Learning to fix things is a lesson too.
- At most one Moment every few minutes, so it stays a dollhouse first.

### First Moments (each uses something already in the game)
| Lesson | Moment | Choices |
|---|---|---|
| Sharing | Tea party: one cupcake left, and Mochi and Stardust both want it | Cut it in half / give it to a friend / keep it |
| Taking turns | Tindra and Clementine both want the throne | Take turns / sit together / "It's mine!" |
| Including | Boo is alone in the dungeon and sad that nobody visits | Invite Boo to the tea party / go and play with him / not now |
| Saying sorry | Stardust prances through Iris's flower bed and squashes it | Stardust says sorry and helps replant / pretend it didn't happen |
| Kind words | Nocturna's spell goes wrong and turns the fountain purple | "That's OK, try again!" / laugh at her |
| Helping | Mochi has lost his clementine hat | Help him look (a little hunt through the rooms) / keep playing |
| Manners | At tea, someone forgets please and thank you | Clementine reminds them nicely, or shows how |
| Being gentle with fears | Stardust is scared of the dark dungeon | Hold her hoof and go together / Iris makes a rainbow night light |

### Kindness Jar
A glass jar in the corner of the screen. Kind choices add a glowing heart. When it fills, there's a celebration (fireworks over the castle, or the ball opens). It never empties as a punishment.

### Moods
Each friend gets a simple visible mood (happy, lonely, sad, excited) on their portrait and tray face. A friend left out of everything slowly turns lonely, and inviting them along cheers them up. This lets her see how other people feel without a lecture.

### Questions for you
1. Which lessons matter most to you right now? I'd start with sharing, including and taking turns.
2. Should unkind choices be there at all, or should the cards all be different kind options? (I lean towards keeping them, with the repair step.)
3. Is it OK for the storyteller to say the lesson out loud at the end ("Sharing makes everyone happy!"), or should it be left unsaid?

## 2. Boo as a real friend
- Boo becomes an eighth friend you can pick and send places, unlocked by the "Boo is lonely" Moment (inviting him to tea). Before that he stays in the dungeon as now.
- Hide and seek: Boo turns invisible somewhere in the castle and giggles; Clementine taps rooms to find him, and he gets warmer or colder ("Ooh, you're close!").
- He joins the tea party (a floating cup) and the ball.
- Needs: his model is code-built and simple, so this is mostly behaviour and new recorded lines.

## 3. Dress-up
- A wardrobe (in Clementine's room or Tindra's bedroom) where she picks what each friend wears.
- Step 1, cheap: Clementine's four gowns and crowns become pickable, instead of only following the time of day. This is already in the design notes ideas list.
- Step 2: a ball outfit for every friend (this goes with the ballroom), then mix-and-match pieces (crowns, wings, capes, hats for Mochi).
- Each new outfit for the Blender characters is a modelling job, so outfits are the slowest part of any of this.

## 4. Your queued requests
### The north-west tower
On screen, the closed tower is probably the left-hand one behind Tindra's bedroom (the witch's tower at the top is already open). Can you check which one she means? Ideas for what goes inside, opened up like the witch's tower:
- Clementine's own secret spooky tower: a bat roost, a dress-up wardrobe and a magic mirror that talks.
- A toy room / playroom with a rocking horse and a puppet theatre.
- A music tower where Julia practises, with a piano.
- Boo's new attic room, once he moves upstairs.

### The grand staircase and ballroom
- Make the castle bigger to the north: a new grand hall behind the Throne Room with a sweeping double staircase.
- Going up switches floors the same way the dungeon does (a curtain, then the upstairs view).
- Upstairs: a ballroom with a dance floor, chandeliers, a balcony and a band (Mr. Bones on the piano?).
- Going into the ballroom puts everyone in their ball outfit, with a sparkle.
- Dancing: pick a friend, then tap another friend, and the two waltz together. This joins up with the kindness ideas: someone without a partner is a "would you like to dance?" Moment.
- Rough size: the hall, stairs and ballroom are one or two sessions; ball outfits for seven friends are another one or two.

## 5. Better art with Meshy
### Where it helps most
- Props and scenery first: furniture, the tea set, chandeliers, a grand staircase, the throne, statues, trees, a piano. There's little risk and a big gain, and they drop straight into the game.
- Retexturing: I can export the castle pieces or a character as a GLB for you to retexture in Meshy, then bring them back.
- Characters later, with one pilot (Boo is the easy one). Meshy faces can look uncanny, which is what went wrong with the sculpted-eye Clementine; our painted-eye style is what fixed it.

### What I need for each asset
- File: `.glb` (the textures packed inside), and a screenshot of how it looked in Meshy.
- Size: props under about 10,000 triangles and characters under about 30,000 (the game runs in a browser and needs to work on an iPad). Textures at 1024 or 2048 pixels.
- Style: the same style prompt every time, so things match (for example "glossy toy figurine, Mario Kart / Princess Peach, bright saturated colours, soft, no outlines").
- Props: one object per file, on the ground, real-world proportions. Tell me roughly how big it should be compared with a friend.
- Characters: standing in an A-pose or T-pose, facing forward, arms away from the body. If Meshy rigs it, keep the rig; otherwise I'll rig it in Blender to the bone names the game drives (`body`, `head`, `arm_l`, `arm_r`, and so on).
- Where to put them: commit them to `assets/incoming/` (I can walk you through it), or attach them in chat.
- Licence: as far as I know, Meshy's free plan puts what you make under CC BY (credit needed) and paid plans let you own it. Check your plan, and I'll add a credit line to the help panel if needed.
- Faster option: if you add a Meshy API key to this cloud environment the way ElevenLabs is set up, I can generate, check and iterate on assets myself.

### Shopping list to start with
1. Grand staircase (double, curving, marble with a red carpet)
2. Chandelier
3. Ballroom piano
4. A nicer tea set and cake stand
5. Wardrobe and a mirror
6. Two or three tree types and a flower bush for the island
7. Boo (as the character pilot)

## Suggested order
1. Group picking (done in version 15).
2. Kindness Jar plus the first two Moments (cupcake sharing at tea, Boo is lonely), with Boo unlocking as a friend. That's small, and it shows whether the idea works with Clementine.
3. The north-west tower, once you've told me which one and what goes in it.
4. Grand hall, staircase and ballroom, with dancing partners.
5. Ball outfits, then the wardrobe.
6. Meshy assets dropped in as they arrive.
