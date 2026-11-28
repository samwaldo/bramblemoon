# Paints a full-body reference picture of a character for Meshy to build a 3D model from: front view, standing with
# the arms a little away from the body, flat colours, plain background (see "Making characters with Meshy" in
# docs/style-guide.md). It repaints from Sam's own art, given as reference pictures, so the character stays the same.
# Uses OpenAI's image model through the environment's credential, streamed like tools/portraits.py.
# Usage: python3 tools/char_sheet.py <character> <out.png> [--quality high] [--view front|side|back] [--also front.png]
#   Characters are the keys of CAST below (moth, girl, mum, princess, stableboy, mochi, stardust, tindra, iris, clementine,
#   clementine-crimson, clementine-violet, clementine-fairy, julia, julia-sea, julia-bee, julia-rose,
#   julia-star, julia-pop, julia-ride, julia-night, nocturna).
#   Paint the front first, look at it, then paint the side and back with --also <front picture> so they match it.
#   Look at the result before spending Meshy credits on it.
import base64, io, json, os, sys, urllib.error, urllib.request, uuid
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLE_DIR = os.path.join(ROOT, 'docs', 'style')

POSE = {
    'front': "Draw the whole figure from head to feet, seen straight from the front, facing the viewer squarely, standing upright and "
             "symmetrical in a relaxed A-pose: both arms held straight and away from the sides at about 40 degrees with open, empty "
             "hands, legs a little apart, both feet flat and fully visible. Nothing is held or carried.",
    'side': "The last picture is the approved front view of this character: draw exactly the same character, outfit, colours and "
            "proportions, now seen exactly from the left side in profile, facing left, standing upright with the near arm "
            "hanging straight down a little away from the body and legs together, both feet flat and fully visible.",
    'back': "The last picture is the approved front view of this character: draw exactly the same character, outfit, colours and "
            "proportions. Draw the whole figure from head to feet, seen straight from behind, standing upright and symmetrical in a "
            "relaxed A-pose: both arms held straight and away from the sides at about 40 degrees with open hands, legs a little "
            "apart, both feet flat and fully visible.",
    # props (version 54): one object, three-quarter view, so Meshy sees its front, a side and its top
    'prop': "Draw the whole object alone, standing on level ground, seen from the front left at a three-quarter angle and "
            "slightly above, so its front, its left side and a little of its top are all visible; every part of it inside the "
            "picture. Nothing else in the picture: no people, no animals, no scenery.",
    # four-legged friends: Meshy needs to see the face and all four legs, so a three-quarter view standing square
    'quad': "Draw the whole animal standing still and square on all four legs on level ground, seen from the front left at a "
            "three-quarter angle and slightly above, head level and turned a little towards the viewer, all four legs straight, "
            "apart and fully visible, none hidden behind another, tail visible.",
}
COMMON = ("Keep the art style of the storybook reference exactly: a hand-inked storybook illustration with a dark, slightly loose ink "
          "outline and clean flat colour fills with only one simple shadow tone, no soft airbrushed shading, no gradients, no "
          "scratchy hatching, no dry-brush streaks and no sparkles or glitter on the figure. Plain, flat, pale cream background, "
          "evenly lit, no ground, no cast shadow, no text, no numbers, no border, no other figures. The whole figure, from the very "
          "top of the head, hat or crown to the soles of the feet, fits inside the picture with a margin all round.")

PROP_COMMON = ("Keep the art style of the storybook reference exactly: a hand-inked storybook illustration with a dark, slightly loose "
               "ink outline and clean flat colour fills with only one simple shadow tone, no soft airbrushed shading, no gradients, "
               "no hatching and no sparkles. Plain, flat, pale cream background, evenly lit, no ground line, no cast shadow, no "
               "text, no border. The whole object fits inside the picture with a margin all round.")
# A storybook picture that shows the drawing style on a plain background. Characters whose only picture is in another
# style (the castle friends' painted portraits) are given this as well, so the new picture comes out in Sam's style.
STYLE_REF = ('village-girl-outfits.jpg', (190, 20, 445, 885))
RESTYLE = ("The first picture shows the character as she or he is now, painted in a soft, sparkly, painterly style that must NOT "
           "be copied: keep who the character is (face, hair, colours, costume) and redraw her or him in the drawing style of the "
           "last reference picture, which shows a different character and is only a guide to the style: ink line, flat colour, "
           "round face with soft cheeks, a button nose, big dark eyes with lashes and a highlight, and a small closed smile. ")

# Props (version 54) are painted the same way, with the storybook style picture as their only reference: `who`
# describes the object and 'pose' is 'prop'. They are game scenery, so keep them simple, chunky and readable.
PROPS = {
    'carriage': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a fairy-tale golden pumpkin carriage for a little "
               "princess: the body is a big round pumpkin, warm amber-gold with soft ribbed segments, a small arched door on the side "
               "with a round window hung with pink curtains, a gold crown on top, four large gold wheels with curly spokes, a little "
               "curled vine and leaf at the top, and a step under the door. Chunky, simple, toy-like shapes. ",
    },
    'balloon': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a hot-air balloon resting on the ground: a big round "
               "balloon with wide vertical stripes in rainbow colours (red, orange, yellow, green, blue, violet, pink), a small woven "
               "wicker basket hanging under it on four ropes, little pink bunting flags round the basket's rim, and a gold star at "
               "the very top of the balloon. Chunky, simple, toy-like shapes. ",
    },
    'carousel': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small, round, toy-like carousel for a little princess's "
               "bedroom: a round pale pink platform with a gold edge, a striped canopy roof in pink and cream with scalloped edges and "
               "a gold star on the very top, a gold pole in the middle, and four little white unicorns with pastel rainbow manes on "
               "gold poles round it, each with a tiny pink saddle. Chunky, simple, toy-like shapes. ",
    },
    'crag': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a fairy-tale landmark: a tall, steep crag of blue-grey "
               "rock, wider at the bottom, with tufts of grass, a few small round trees and little flowers on its ledges, and on its "
               "flat top a slender round stone witch's tower with a tall pointed purple roof, a crescent-moon weathervane, small "
               "arched windows glowing warm yellow and a tiny balcony. From the tower's door a narrow stone bridge with two round "
               "arches runs out level to the right, its far end cut off square as if it joins a castle wall. Chunky, simple, "
               "toy-like shapes, the whole crag about three times as tall as it is wide. ",
    },
    'fairyhouse': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a fairy's house made from a big toadstool: a wide, round, "
               "bright red mushroom cap with white spots for the roof, a fat cream stalk for the walls with a round green door, two "
               "little round windows glowing warm, a tiny chimney with a curl of smoke-free top, a rainbow-striped flag, and a ring of "
               "small flowers and pebbles round its foot. Chunky, simple, toy-like shapes. ",
    },
    'swanboat': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a little white swan boat for a lake: the boat is shaped "
               "like a big swan, its curved neck and head with an orange beak rising at the front, folded white wings as the sides, "
               "a pink cushioned seat for two inside, and a gold crown on the swan's head. Floating level, seen whole. Chunky, "
               "simple, toy-like shapes. ",
    },
    # little animals for the grounds (version 60, src/features/critters.js): storybook-cute, chunky, one clear pose
    'bunny': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a small, round, fluffy cream-white bunny with long upright "
               "ears with pink insides, big dark shiny eyes, a pink nose, a fluffy white tail and a tiny pink bow on one ear, sitting "
               "up on its hind legs. Cute, chunky, simple, toy-like shapes. ",
    },
    'hedgehog': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a small round hedgehog with soft brown spines in neat "
               "rows, a cream face and tummy, big dark shiny eyes, rosy cheeks, a little black nose and tiny pink feet, carrying a "
               "red apple on its back. Cute, chunky, simple, toy-like shapes. ",
    },
    'owl': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a round, fluffy little owl standing upright: soft grey "
               "and lilac feathers, a pale heart-shaped face, very big round golden eyes, a tiny orange beak, little ear tufts, wings "
               "folded at its sides and small orange feet, wearing a tiny purple witch's hat. Cute, chunky, simple, toy-like shapes. ",
    },
    'frog': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a small, round, cheerful bright green frog sitting, with a "
               "pale yellow tummy, big round eyes on top of its head, rosy cheeks, a wide smile and a tiny gold crown, its feet "
               "tucked under it. Cute, chunky, simple, toy-like shapes. ",
    },
    'fox': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a small, friendly orange fox standing on all four legs, "
               "with a white chest and tail tip, black socks, big pointed ears, big dark shiny eyes and a big fluffy tail, wearing a "
               "little green scarf. Cute, chunky, simple, toy-like shapes. ",
    },
    # things to hold in the wardrobe (version 61): one object, upright, its handle at the bottom
    'parasol': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a little princess's parasol, open, seen from the side and a "
               "little above: a round pastel pink canopy with a white lace ruffle round its edge and a tiny bow, on a slim gold "
               "handle with a curled hook at the bottom. Chunky, simple, toy-like shapes. ",
    },
    'teddy': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small, soft honey-coloured teddy bear sitting upright, "
               "with round ears, a cream muzzle and tummy, little dark eyes, a stitched smile and a big pink ribbon bow at its neck. "
               "Cute, chunky, simple, toy-like shapes. ",
    },
    'bouquet': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small round bouquet of flowers standing upright: pink "
               "roses, lilac and white daisies and a few green leaves, their stems wrapped in cream paper tied with a big pink ribbon "
               "bow. Chunky, simple, toy-like shapes. ",
    },
    'hen': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a plump, round little hen standing on two orange legs: soft "
               "cream and honey-brown feathers, a small red comb and wattle, a short orange beak, big dark shiny eyes and rosy cheeks, "
               "wearing a tiny blue-and-white checked kerchief. Cute, chunky, simple, toy-like shapes. ",
    },
    'cat': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a round, fluffy ginger-and-white cat curled up asleep in a "
               "cosy loaf shape, eyes closed in happy curves, its tail wrapped round its paws, a little pink nose and a blue collar "
               "with a gold bell. Cute, chunky, simple, toy-like shapes. ",
    },
    # Mermaid Lagoon (version 88)
    'coral': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a bright coral reef clump on a rock: branching coral "
               "in coral-pink and peach, round brain coral in lemon yellow, purple sea fans, little tube corals in mint, and a "
               "few pearly shells. Chunky, simple, toy-like shapes. ",
    },
    'shipwreck': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small friendly sunken pirate ship resting on the sea "
               "floor, tilted a little: a round wooden hull with a gap in its side showing a glowing open treasure chest, a broken "
               "mast with a torn teal sail, seaweed and starfish on the planks, sand drifted against it. Chunky, simple, toy-like "
               "shapes. ",
    },
    'clam': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a giant open clam shell on the sea floor: a wavy shell "
               "in soft pink and lilac with pale stripes, open wide, with one big shining pearl inside on a cushion of pale pink. "
               "Chunky, simple, toy-like shapes. ",
    },
    'turtle': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a friendly little sea turtle swimming: a round "
               "teal-green shell with honey-coloured plates, four soft flippers, a kind smiling face with big dark shiny eyes and "
               "rosy cheeks. Cute, chunky, simple, toy-like shapes. ",
    },
    'seahorse': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a sweet little seahorse standing upright, its tail "
               "curled into a spiral at the bottom: coral-pink with a pale yellow tummy, a little crown-like crest, big dark shiny "
               "eyes and a tiny fin. Cute, chunky, simple, toy-like shapes. ",
    },
    # Clementine's puppy, Biscuit (version 83)
    'puppy': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a fluffy little puppy, a golden-cream colour with "
               "floppy caramel ears, a round fluffy body, short legs, a waggy curled tail, big dark shiny eyes, a little black "
               "nose, a pink tongue just showing in a happy smile, and a pink collar with a small gold heart tag. Very cute, "
               "chunky, simple, toy-like shapes. ",
    },
    # the ice palace's throne room (version 78)
    'icethrone': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw an ice princess's throne: a tall throne carved from "
               "clear pale-blue ice, its high back shaped like a big six-pointed snowflake, curling icicle arms, a soft white fur "
               "cushion on the seat, standing on two round steps of ice dusted with snow. Chunky, simple, toy-like shapes. ",
    },
    'snowglobe': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a big magic snow globe on a little silver stand: a clear "
               "glass ball with a tiny ice palace and two tiny snowy pine trees inside, white snowflakes swirling round them, and a "
               "silver base decorated with snowflakes. Chunky, simple, toy-like shapes. ",
    },
    # things to hold (version 70)
    'lantern': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small storybook lantern to carry: a round brass "
               "frame with a ring handle on top, four little glass panes with a warm golden candle glow inside, a tiny pink "
               "ribbon bow tied to the handle. Chunky, simple, toy-like shapes. ",
    },
    'snowwand': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw an ice princess's magic wand standing upright: a "
               "slender pale silver-blue handle with a twist, topped by a big sparkling six-pointed snowflake of clear pale-blue "
               "ice, with a little white ribbon at the join. Chunky, simple, toy-like shapes. ",
    },
    'unicornplush': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a soft cuddly toy unicorn sitting down: plump white "
               "velvety body, stubby legs, a fluffy rainbow mane and tail, a little golden horn, stitched happy closed eyes and "
               "pink cheeks. Cute, chunky, simple, toy-like shapes. ",
    },
    # the Caves and Mines (version 68)
    'cavemouth': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a rocky hillock with a mine entrance in its front: "
               "rounded warm grey and lilac rocks with moss and a few flowers on top, an arched tunnel opening framed with "
               "chunky wooden beams, a little lantern hanging from the top beam, rails running out of the dark tunnel, and a few "
               "glittering coloured gems poking out of the rocks. Chunky, simple, toy-like shapes. ",
    },
    'minecart': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a little wooden mine cart on four iron wheels, "
               "with iron bands round it, heaped full of sparkling gems in pink, blue, green, gold and purple. Chunky, simple, "
               "toy-like shapes. ",
    },
    'mole': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a friendly little mole miner standing on its hind "
               "legs: soft dark grey velvet fur, a pink nose, tiny eyes behind round spectacles, big pink digging paws, a yellow "
               "miner's helmet with a little lamp, and a tiny blue neckerchief. Cute, chunky, simple, toy-like shapes. ",
    },
    # the Ice Kingdom (version 67)
    'icepalace': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small fairy-tale ice palace: walls and three slender "
               "towers of pale blue translucent ice with pointed icicle roofs, a tall arched doorway with a frosted door, round "
               "windows glowing softly, snow piled along the top of the walls and snowflake patterns carved in the ice, on a low "
               "snowy base. Chunky, simple, toy-like shapes. ",
    },
    'penguin': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a round little baby penguin standing upright on its "
               "orange feet: fluffy grey and white down, a black cap and back, a small orange beak, big dark shiny eyes, rosy "
               "cheeks and a tiny red-and-white knitted scarf. Cute, chunky, simple, toy-like shapes. ",
    },
    'iceswan': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw an ice sculpture of a graceful swan with its wings "
               "raised, carved from clear pale-blue ice, standing on a round block of ice with snow at its foot. Chunky, simple, "
               "toy-like shapes. ",
    },
    'arcticfox': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a fluffy white arctic fox standing on all fours: a "
               "round snowy-white coat, a huge bushy tail, small rounded ears, big dark shiny eyes, a little black nose and a "
               "pale blue ribbon round its neck. Cute, chunky, simple, toy-like shapes. ",
    },
    # Unicorn Island (version 66)
    'unicorn': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a gentle grown-up unicorn: a soft pearly white coat, a "
               "long flowing mane and tail in pastel lilac, mint and pale blue, a golden spiral horn, big kind dark eyes with "
               "lashes, pale pink hooves and a rosy blush on its cheeks. Graceful but chunky, simple, toy-like shapes. ",
    },
    'foal': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a tiny baby unicorn foal: round and wobbly with long "
               "legs, a pale peach-pink coat, a short fluffy mane and tail in pink and lemon yellow, a small stubby golden horn, huge "
               "dark shiny eyes and rosy cheeks. Very cute, chunky, simple, toy-like shapes. ",
    },
    'crystals': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a cluster of big magic crystals growing out of a mossy "
               "rock: six tall pointed crystals of different heights in rainbow pastel colours (pink, lilac, sky blue, mint, lemon, "
               "peach), smooth and clear with a soft inner glow. Chunky, simple, toy-like shapes. ",
    },
    'waterfall': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small rounded rocky cliff with a waterfall pouring "
               "down its front into a round pool: soft lilac-grey rocks with moss and little flowers on top, the falling water in "
               "rainbow-tinted stripes, foam at the bottom, a few round stones round the pool. Chunky, simple, toy-like shapes. ",
    },
    # Bramblemoon Forest (version 65)
    'hollowtree': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a big, friendly old oak tree for a storybook forest: a "
               "thick, gnarled trunk with a round hollow at its foot that has a tiny arched green door and a little round window "
               "in it, big roots spreading over the ground with moss on them, and a full round crown of soft green leaves. "
               "Chunky, simple, toy-like shapes. ",
    },
    'toadstool': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a fairy's toadstool cottage: a big round red mushroom "
               "cap with white spots for a roof, a fat cream stalk for the walls with a small arched wooden door, two round "
               "windows with warm yellow light, a little chimney poking out of the cap and a few small mushrooms at its foot. "
               "Chunky, simple, toy-like shapes. ",
    },
    'deer': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a gentle young deer, a fawn: soft warm brown with a "
               "cream chest and white spots on its back, big dark shiny eyes, large soft ears, a little black nose, slender legs "
               "and a small white tail. Cute, chunky, simple, toy-like shapes. ",
    },
    'squirrel': {
        'refs': [STYLE_REF], 'pose': 'quad',
        'who': "The last picture is only a guide to the drawing style. Draw a little red squirrel standing on all fours, with a "
               "huge fluffy curled tail, tufted ears, big dark shiny eyes, a cream tummy, and an acorn held in its mouth. Cute, "
               "chunky, simple, toy-like shapes. ",
    },
    # the lost things of the little errands (version 63)
    'spellbook': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a chunky little witch's spellbook lying closed and flat: "
               "a deep purple cover with a gold crescent moon and stars on the front, gold corner caps, a gold clasp, cream page edges "
               "and a lilac ribbon bookmark hanging out. Cute, chunky, simple, toy-like shapes. ",
    },
    'musicbox': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a small royal music box: a rose-red box with gold trim and "
               "little gold feet, its lid open, a tiny twirling ballerina in a pink tutu standing on top, and a gold wind-up key on the "
               "side. Cute, chunky, simple, toy-like shapes. ",
    },
    'duck': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a classic yellow rubber bath duck sitting upright, with a "
               "round orange beak, big shiny dark eyes, rosy cheeks and a tiny orange clementine-coloured hat on its head. Cute, "
               "chunky, simple, toy-like shapes. ",
    },
    'horseshoe': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a lucky golden horseshoe standing upright on its two ends, "
               "shiny warm gold with little nail holes, a pink ribbon bow tied at the top and three small rainbow-coloured gems set "
               "along it. Chunky, simple, toy-like shapes. ",
    },
    'paintpot': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a fairy's little paint pot: a round cream pot with rainbow "
               "drips of paint running down its sides, a paintbrush with a golden handle standing in it, and a small sparkle of "
               "rainbow paint on top. Cute, chunky, simple, toy-like shapes. ",
    },
    'iceskate': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a single ice princess's skating boot standing upright: a "
               "pale ice-blue boot with white fluffy trim round the top, silver laces, a little snowflake on the side and a shiny "
               "silver blade underneath. Cute, chunky, simple, toy-like shapes. ",
    },
    'treehouse': {
        'refs': [STYLE_REF], 'pose': 'prop',
        'who': "The last picture is only a guide to the drawing style. Draw a storybook treehouse: a big friendly oak tree with a "
               "thick curving trunk and a round, puffy green canopy, and in its branches a little wooden house with a red pointed "
               "roof, a round window with a flower box, a tiny balcony with a railing, a rope ladder hanging down to the ground and a "
               "small flag on the roof. Chunky, simple, toy-like shapes. ",
    },
}
# Each character: the reference pictures (a file in docs/style, or a path from the repo root, with an optional crop box),
# who it is, and optionally 'pose': 'quad' for a four-legged friend and 'restyle': True for a painted portrait.
CAST = {
    'moth': {
        'refs': [('moth-portrait.jpg', None), ('moth-outfits.jpg', (205, 25, 445, 850))],
        'who': "This is Tansy Morrow, called Moth, a young witch of about seven. The first picture is the approved portrait and is the "
               "authority for her face and hat: keep her face exactly as charming as it is there, with a round head, full rounded "
               "cheeks, a compact chin and short lower face, thick dark brows and lashes, a tiny softly drawn nose, a small closed "
               "gentle smile and a blush on her cheeks. Her eyes are very large and round, and the irises are a bright, glowing warm "
               "amber-orange that fills most of each eye, with a dark pupil in the middle and a small white highlight; the amber "
               "must be unmistakable. Her skin is pale and cool, a soft lilac-tinted porcelain, not pink or tan. Pale blue-white "
               "wavy bobbed hair with loose strands. She is a small child: draw her about four heads tall, with a large head, a "
               "small body and short arms and legs. The second picture shows the outfit to draw: a tall, pointed, dark teal "
               "witch's hat with a wide brim and a silver crescent-moon pin on the band, worn far back on the back of her head, "
               "with the front of the brim swept well up and back so that her whole face, fringe and forehead are completely "
               "uncovered and nothing of the brim comes forward over her face; a short dark midnight-blue capelet tied with a bow "
               "at the neck; a pale blue blouse with the sleeves pushed up to the elbows; a teal-blue pinafore dress to the knee; "
               "pale blue striped stockings; dark ankle boots. Fill every part with clean flat colour: no scratchy hatching, "
               "no dry-brush streaks and no texture marks on the clothes or hat.",
    },
    # ---- the storybook cast, from Sam's own pictures ----
    'girl': {
        'refs': [('village-girl-walking.jpg', None), ('village-girl-outfits.jpg', (190, 20, 445, 885))],
        'who': "This is the village girl, about seven, the heroine of the storybook. The first picture is the authority for her face "
               "and outfit: a round face with soft full cheeks, freckles across her nose and cheeks, big dark eyes with lashes, a "
               "button nose and a wry closed-mouth half-smile; auburn-orange hair in a big messy bun on top of her head tied with a "
               "red ribbon, with loose strands round her face. She is a small child: draw her about four heads tall, with a large "
               "head, a small body and short arms and legs. She wears a mustard-yellow scarf knotted at the neck with short ends, a "
               "cream blouse with the sleeves rolled to the elbow, a dark teal-green pinafore dress to the knee with a rope belt "
               "and one mustard patch pocket, bare knees and sturdy brown ankle boots. No satchel and no bag.",
    },
    'mum': {
        'refs': [('mum-innkeeper.jpg', None), STYLE_REF],
        'who': "This is Mum, the innkeeper, a woman in her early forties: warm, amused and in command. The first picture is the "
               "authority for her face and hair: strong dark brows, dark eyes, a knowing closed-mouth smile, small pearl drop "
               "earrings, and black hair pinned up loosely on top of her head with one silver-white streak at the front and loose "
               "strands. She is a grown woman but drawn in the same friendly storybook proportions: about five and a half heads "
               "tall. She wears a deep red dress with a small stand collar, buttons down the front and wide sleeves rolled to the "
               "elbow, the skirt falling to her ankles, a cream apron tied at the waist, and dark brown boots. The second picture "
               "shows a different character and is only a guide to how a whole standing figure is drawn in this style.",
    },
    'princess': {
        'refs': [('princess.jpg', None), STYLE_REF],
        'who': "This is the princess, about eight, bookish and serious. The first picture is the authority for her face: a round face "
               "with warm light-brown skin, a few freckles, very large dark eyes behind big round gold-rimmed glasses, thick brows, "
               "a button nose and a small closed, thoughtful mouth; long black hair half fallen out of a formal braided updo with "
               "loose strands, and a small gold tiara slipping sideways. She is a child of ordinary build: draw her about four and a half heads tall, with her "
               "head no larger for her body than the head of the girl in the second picture. She wears a pale lilac-white gown with short puffed sleeves and a ruffled collar, the "
               "full skirt ending at her ankles so that both feet in flat cream slippers show. No book. The second picture shows a "
               "different character and is only a guide to how a whole standing figure is drawn in this style.",
    },
    'stableboy': {
        'refs': [('stable-boy.jpg', None), STYLE_REF],
        'who': "This is the stable boy, about eight, timid and gentle with animals. The first picture is the authority for his face: "
               "a round face with warm brown skin, very large amber-brown eyes, thick brows, a button nose and a small closed, "
               "uncertain mouth, under a big mop of dark brown curls. He is a child: draw him about four heads tall, with a large "
               "head and a small body. He wears the castle's livery: a soft blue jacket to the hip with a stand collar and gold "
               "braid frogging down the front and gold stripes on the cuffs, cream breeches to below the knee, pale stockings and "
               "brown ankle boots. No bird. The second picture shows a different character and is only a guide to how a whole "
               "standing figure is drawn in this style.",
    },
    # ---- the castle's friends, redrawn from their painted portraits (first drafts: their design is Sam's to lead) ----
    'mochi': {
        'refs': [('assets/portraits/mochi.webp', None), STYLE_REF], 'pose': 'quad', 'restyle': True,
        'who': "This is Mochi, a capybara: chubby and barrel-shaped, soft warm brown, with a big blunt square muzzle, small round "
               "ears, heavy-lidded, smug, contented eyes and a small closed smile, short sturdy legs and no tail. A whole "
               "clementine with one green leaf sits on top of his head like a hat.",
    },
    'stardust': {
        'refs': [('assets/portraits/stardust.webp', None), STYLE_REF], 'pose': 'quad', 'restyle': True,
        'who': "This is Stardust, a young unicorn: a small, round, cream-white pony foal with a big head, big violet eyes with "
               "lashes, pink cheeks and a small closed smile, a spiralled gold horn, a long wavy mane and tail in soft rainbow "
               "stripes (pink, peach, yellow, mint, sky blue, lilac), a few small gold stars on the flank and gold hooves.",
    },
    'tindra': {
        'refs': [('assets/portraits/isla.webp', None), STYLE_REF], 'restyle': True,
        'who': "This is Princess Tindra, the ice princess, a girl of about eight: a round face with pale skin, pink cheeks and big "
               "blue eyes, a wavy chin-length bob of pale lavender-white hair, and a silver tiara of ice crystals with one tall "
               "crystal at the front. She is a child: about four heads tall. She wears a periwinkle-blue winter dress to the knee "
               "with long sleeves, white fur trim at the collar, cuffs and hem and a few white snowflakes on the skirt, a short "
               "matching cape, white stockings and pale blue ankle boots with fur tops. No wand.",
    },
    'iris': {
        'refs': [('assets/portraits/iris.webp', None), STYLE_REF], 'restyle': True,
        'who': "This is Iris, the rainbow fairy, a girl of about six: a round face with freckles, pink cheeks and big green eyes, "
               "bright pink hair in two round buns on top of her head with a band of rainbow beads across the front. She is a "
               "small child: about three and a half heads tall. She wears a short dress with puffed sleeves and a full petal skirt "
               "in rainbow bands (red, orange, yellow, green, blue, violet from top to bottom), bare legs and little gold slippers. "
               "No wings and no wand: those are added separately.",
    },
    'clementine': {
        'refs': [('assets/portraits/clementine-0.webp', None), STYLE_REF], 'restyle': True,
        'who': "This is Princess Clementine, a little princess of about five: a round face with warm light-tan skin, rosy cheeks, big "
               "brown eyes and a small closed, cheeky smile, and long dark brown hair in loose, soft waves (gently wavy, not curly: no ringlets and no tight curls), tucked behind her "
               "ears and falling straight down her back behind her shoulders to her waist, so that from the front only a little hair "
               "shows beside her neck and her shoulders and arms are completely clear of hair; the hair is no wider than her head, with a "
               "small gold tiara set with pink gems. She is a small child: about three and a half heads tall. She wears a golden "
               "yellow ball gown with big puffed sleeves, black lace trim at the neckline, cuffs and hem and a black bow at the "
               "waist, the full skirt ending just above her ankles so that both feet in gold slippers show.",
    },
    # ---- Clementine's other gowns (17 November 2026), repainted from her approved gold-gown reference so the face,
    # hair, body and pose stay the same and only the outfit changes; the second picture is that gown's portrait ----
    'clementine-crimson': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/portraits/clementine-1.webp', None)],
        'who': "GOWN" + "a deep crimson-red ball gown: big round puffed shoulders with long fitted sleeves to the wrists, a fitted bodice and a "
               "full skirt ending just above her ankles. Thin black thorny vines wind round both sleeves and curl down across the "
               "skirt, drawn as flat black shapes lying close on the cloth. One large red rose with two green leaves sits at her "
               "waist on one side. Dark red slippers. Her tiara is a small gold tiara with one red gem at the front.",
    },
    'clementine-violet': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/portraits/clementine-2.webp', None)],
        'who': "GOWN" + "a violet-purple ball gown: big round puffed shoulders with long sleeves gathered at the wrists, a small cream lace "
               "collar, a fitted bodice and a full skirt ending just above her ankles, scattered with small flat gold five-pointed "
               "stars on the skirt and sleeves. Violet slippers. Her tiara is a small gold tiara with a gold crescent moon at the "
               "front and two tiny gold stars.",
    },
    'clementine-fairy': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/portraits/clementine-3.webp', None)],
        'who': "GOWN" + "the dark-fairy gown: a black ball gown with every edge trimmed in bright glowing green, short round puffed black "
               "sleeves, a fitted bodice with a green jewel at the neckline, and a full skirt ending just above her ankles whose "
               "hem is cut into pointed petals edged in green. A stiff stand-up collar of pointed black petals edged in green rises "
               "close behind her neck, no wider than her head, so that her shoulders and arms stay completely clear. Two short "
               "black horns curl up from the top of her head through her hair, with a small dark crown set with green gems "
               "between them in place of the gold tiara. Black slippers. No wings.",
    },
    # ---- Queen Julia's second gown (17 November 2026): Sam asked for a distinctive mermaid gown of her own beside the
    # rainbow one. Three designs, repainted from her approved rainbow reference so only the gown, shoes and crown change ----
    # the Unicorn gown (version 74): Julia's first, then Clementine's from hers
    'julia-unicorn': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JGOWN" + 'a unicorn ball gown: a soft lilac top with a little gold star brooch at the neck and short puffed sleeves in pastel pink, a full skirt of layered tulle ruffles ending just above her ankles that shade in flat bands from lilac at the waist through pink and peach to pale mint at the hem, like a pastel rainbow, with a sprinkle of little gold stars. Pale gold slippers. Instead of a tiara, a white headband with a small golden spiral unicorn horn and two small white ears.',
    },
    'clementine-unicorn': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-unicorn/reference-front.png', None)],
        'who': "CWEAR" + 'a unicorn ball gown: a soft lilac top with a little gold star brooch at the neck and short puffed sleeves in pastel pink, a full skirt of layered tulle ruffles ending just above her ankles that shade in flat bands from lilac at the waist through pink and peach to pale mint at the hem, like a pastel rainbow, with a sprinkle of little gold stars. Pale gold slippers. Instead of a tiara, a white headband with a small golden spiral unicorn horn and two small white ears.',
    },
    # the Snow-queen gown (version 73), for the Ice Kingdom: Julia's first, then Clementine's from hers
    'julia-snow': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JGOWN" + 'a snow-queen gown: a fitted bodice of pale ice blue with a silver snowflake brooch at the neckline, long fitted sleeves of frost-white edged with soft white fur at the cuffs, and a full skirt ending just above her ankles that shades in flat bands from ice blue at the waist to snow white at the hem, with a flat pattern of small silver snowflakes; a short white fur capelet round her shoulders. Silver slippers. A small silver tiara of icicles with one pale blue gem.',
    },
    'clementine-snow': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-snow/reference-front.png', None)],
        'who': "CWEAR" + 'a snow-queen gown: a fitted bodice of pale ice blue with a silver snowflake brooch at the neckline, long fitted sleeves of frost-white edged with soft white fur at the cuffs, and a full skirt ending just above her ankles that shades in flat bands from ice blue at the waist to snow white at the hem, with a flat pattern of small silver snowflakes; a short white fur capelet round her shoulders. Silver slippers. A small silver tiara of icicles with one pale blue gem.',
    },
    'julia-sea': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JGOWN" + "a sea-queen mermaid gown: fitted from the bodice to the knees, then flaring at the hem into a wide fishtail of "
               "layered sea-foam ruffles. It shades in flat bands from bright aqua-teal at the top to deep ocean blue at the hem, "
               "with a flat pattern of overlapping scale shapes. The neckline is shaped like two pale pink scallop shells, with a "
               "string of pearls at her neck. Long fitted sea-teal sleeves. Pearl-white shoes. Her crown is a small gold crown set "
               "with pearls and one coral-pink gem.",
    },
    'julia-bee': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JGOWN" + "a queen-bee mermaid gown in honey-amber and gold: fitted from the bodice to the knees, then flaring at the hem, "
               "with a flat pattern of small gold hexagon honeycomb cells all over, a broad black velvet band under the bodice and "
               "another at the knee where it flares, and a large gold bee brooch at the centre of the neckline. Long fitted black "
               "sleeves with gold cuffs. Gold shoes. Her crown is her small gold crown with a honey-amber gem.",
    },
    'julia-rose': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JGOWN" + "a sunset-rose mermaid gown: an off-the-shoulder neckline edged in gold, fitted from the bodice to the knees, "
               "then flaring at the hem into three big tiers of ruffled petals like an opening rose, shading in flat bands from soft "
               "peach at the top to deep coral-pink at the hem. Long fitted peach sleeves. A single pearl necklace. Gold shoes. Her "
               "crown is her small gold crown with a pink gem.",
    },
    # ---- Queen Julia's further looks (18 November 2026): Sam asked for more dresses and looks for her. JLOOK keeps her
    # face and body like JGOWN but lets the hairstyle change too (a ponytail, a plait) ----
    'julia-star': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JGOWN" + "a starlight ball gown: a fitted bodice with a sweetheart neckline edged in silver, and a full, wide, "
               "bell-shaped ball-gown skirt (not a mermaid shape) in deep midnight blue with a flat pattern of small silver stars "
               "and pale-gold crescent moons, ending just above her ankles so that the toes of silver shoes show. Long fitted "
               "midnight-blue sleeves with silver cuffs. A silver necklace with one star. Her crown is a small silver tiara with a "
               "star at the front.",
    },
    'julia-pop': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JLOOK" + "her pop-star stage look: a bright magenta-pink party dress with a flared skirt that ends at the knee, a flat "
               "pattern of small gold stars on the skirt, short puffed cap sleeves, and a wide shiny gold belt. White knee-high "
               "boots. Her long black hair is pulled up into a high, sleek ponytail tied with a pink ribbon at the back of her head, "
               "and the ponytail falls straight down the middle of her back, behind her, with her shoulders and arms completely "
               "clear of hair. A small gold tiara with a pink star. Her gold hoop earrings.",
    },
    'julia-ride': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JLOOK" + "her adventure look for riding and exploring: a fitted teal riding jacket with gold buttons and a gold-trimmed "
               "collar, belted at the waist with a brown leather belt and ending at the hips, over a cream blouse; slim tan "
               "trousers tucked into knee-high brown leather boots. Her long black hair is in one thick plait that hangs down the "
               "middle of her back and ends at her waist, completely hidden behind her body (from the front no plait shows "
               "below her waist or between her legs), with her shoulders and arms completely clear of hair. A slim gold circlet "
               "with one small red gem instead of a crown. Her gold hoop earrings. No cape, no hat, no bag, nothing in her hands.",
    },
    'julia-night': {
        'refs': [('assets/incoming/julia/reference-front.png', None)],
        'who': "JLOOK" + "her bedtime look: a long, soft lavender nightgown that falls straight to her ankles, with a little white frill "
               "at the hem and at the cuffs of its long fitted sleeves, a round neckline with a small pink satin bow, and a pattern "
               "of tiny white crescent moons. Fluffy pink slippers. Her long black hair is loose and falls behind her shoulders, "
               "with her shoulders and arms clear of hair. No crown and no earrings: a lavender satin headband instead.",
    },
    # ---- Everyone can wear every dress (version 43): Clementine in Julia's looks and Julia in Clementine's gowns ----
    'clementine-rainbow': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia/reference-front.png', None)],
        'who': "CWEAR" + 'a rainbow gown in bold flat vertical bands of red, orange, yellow, green, blue and violet, with long fitted rainbow sleeves, a gold neckline and a small gold bee brooch at the shoulder; the full skirt ends just above her ankles. Gold slippers. Her small gold tiara with a red gem.',
    },
    'clementine-sea': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-sea/reference-front.png', None)],
        'who': "CWEAR" + 'a sea-queen gown: fitted at the bodice, then flaring into a full skirt of layered sea-foam ruffles that ends just above her ankles, shading in flat bands from aqua-teal at the top to deep ocean blue at the hem, with a flat pattern of overlapping scale shapes; a neckline shaped like two pale pink scallop shells and a string of pearls; long fitted sea-teal sleeves. Pearl-white slippers. A small gold tiara set with pearls and one coral-pink gem.',
    },
    'clementine-bee': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-bee/reference-front.png', None)],
        'who': "CWEAR" + 'a queen-bee gown in honey-amber and gold with a flat pattern of small gold honeycomb cells, a black velvet band under the bodice and another where the skirt flares at the knee, a gold bee brooch at the centre of the neckline, and long fitted black sleeves with gold cuffs; the skirt ends just above her ankles. Gold slippers. Her small gold tiara with an amber gem.',
    },
    'clementine-rose': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-rose/reference-front.png', None)],
        'who': "CWEAR" + 'a sunset-rose gown: a round neckline edged in gold, a fitted bodice, and a skirt that flares into three big tiers of ruffled petals like an opening rose, shading in flat bands from soft peach at the top to deep coral-pink at the hem and ending just above her ankles; long fitted peach sleeves; a single pearl necklace. Gold slippers. Her small gold tiara with a pink gem.',
    },
    'clementine-star': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-star/reference-front.png', None)],
        'who': "CWEAR" + 'a starlight ball gown: a fitted bodice with a round neckline edged in silver and a full, wide, bell-shaped skirt in deep midnight blue with a flat pattern of small silver stars and pale-gold crescent moons, ending just above her ankles; long fitted midnight-blue sleeves with silver cuffs; a silver necklace with one star. Silver slippers. A small silver tiara with a star at the front.',
    },
    'clementine-pop': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-pop/reference-front.png', None)],
        'who': "CWEAR" + 'her pop-star look: a bright magenta-pink party dress with a flared skirt that ends at the knee and a flat pattern of small gold stars, short puffed cap sleeves and a wide shiny gold belt. White boots to just below the knee. Her dark brown hair is pulled up into a high ponytail tied with a pink ribbon at the back of her head, falling down the middle of her back behind her, with her shoulders and arms completely clear of hair. A small gold tiara with a pink star.',
    },
    'clementine-ride': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-ride/reference-front.png', None)],
        'who': "CWEAR" + 'her riding look: a fitted teal riding jacket with gold buttons and a gold-trimmed collar, belted at the waist with a brown leather belt and ending at the hips, over a cream blouse; slim tan trousers tucked into knee-high brown boots. Her dark brown hair is in one thick plait that hangs down the middle of her back and ends at her waist, completely hidden behind her body (no plait shows below her waist or between her legs), with her shoulders and arms clear of hair. A slim gold circlet with one small red gem instead of a tiara. Nothing in her hands.',
    },
    'clementine-night': {
        'refs': [('assets/incoming/clementine/reference-front.png', None), ('assets/incoming/julia-night/reference-front.png', None)],
        'who': "CWEAR" + 'her bedtime look: a long, soft lavender nightgown that falls straight to her ankles, with a little white frill at the hem and at the cuffs of its long fitted sleeves, a round neckline with a small pink satin bow, and a pattern of tiny white crescent moons. Fluffy pink slippers. Her hair is loose and falls behind her shoulders, with her shoulders and arms clear of hair. No tiara: a lavender satin headband instead.',
    },
    'julia-gold': {
        'refs': [('assets/incoming/julia/reference-front.png', None), ('assets/incoming/clementine/reference-front.png', None)],
        'who': "JWEAR" + 'a golden ball gown with long fitted sleeves, trimmed with black lace at the neckline and cuffs, a fitted bodice and a full skirt ending just above her ankles so that the toes of gold shoes show. Her small gold crown with red gems.',
    },
    'julia-crimson': {
        'refs': [('assets/incoming/julia/reference-front.png', None), ('assets/incoming/clementine-crimson/reference-front.png', None)],
        'who': "JWEAR" + 'a deep crimson-red ball gown: big round puffed shoulders with long fitted sleeves to the wrists, a fitted bodice and a full skirt ending just above her ankles. Thin black thorny vines wind round both sleeves and curl down across the skirt, drawn as flat black shapes lying close on the cloth. One large red rose with two green leaves sits at her waist on one side. Dark red shoes. Her crown is a small gold tiara with one red gem at the front.',
    },
    'julia-violet': {
        'refs': [('assets/incoming/julia/reference-front.png', None), ('assets/incoming/clementine-violet/reference-front.png', None)],
        'who': "JWEAR" + 'a violet-purple ball gown: big round puffed shoulders with long sleeves gathered at the wrists, a small cream lace collar, a fitted bodice and a full skirt ending just above her ankles, scattered with small flat gold five-pointed stars on the skirt and sleeves. Violet shoes. Her crown is a small gold tiara with a gold crescent moon at the front and two tiny gold stars.',
    },
    'julia-fairy': {
        'refs': [('assets/incoming/julia/reference-front.png', None), ('assets/incoming/clementine-fairy/reference-front.png', None)],
        'who': "JWEAR" + 'the dark-fairy gown: a black ball gown with every edge trimmed in bright glowing green, short round puffed black sleeves, a fitted bodice with a green jewel at the neckline, and a full skirt ending just above her ankles whose hem is cut into pointed petals edged in green. A stiff stand-up collar of pointed black petals edged in green rises close behind her neck, no wider than her head, so that her shoulders and arms stay completely clear. Two short black horns curl up from the top of her head through her hair, with a small dark crown set with green gems between them in place of her crown. Black shoes. No wings.',
    },
    'julia': {
        'refs': [('assets/portraits/julia.webp', None), STYLE_REF], 'restyle': True,
        'who': "This is Queen Julia, a glamorous grown-up queen: warm tan skin, dark almond eyes with lashes, red lips in a confident "
               "closed smile, very long, straight, glossy black hair to her hips, gold hoop earrings and a small gold crown with "
               "red gems. She is an adult, drawn about six heads tall. She wears a fitted mermaid gown in bold flat rainbow bands "
               "(red, orange, yellow, green, blue, violet) with long fitted rainbow sleeves, a gold neckline and a gold bee "
               "brooch at the shoulder; the gown flares at the knee and ends at the ankles so that the toes of gold shoes show. "
               "No cape, no sceptre and no sequins or glitter: flat colour bands only.",
    },
    'nocturna': {
        'refs': [('assets/portraits/nocturna.webp', None), STYLE_REF], 'restyle': True,
        'who': "This is Nocturna, the castle's night witch: a tall, dramatic, grown-up enchantress with pale lilac-grey skin, arched "
               "dark brows, violet eyelids, dark plum lips in a sly closed smile and long black hair. She wears a black-violet "
               "two-horned headdress with a small gold moon jewel on the brow, a high pointed stand-up collar, and long deep "
               "purple robes with wide sleeves, a few small gold stars and moons on the cloth and a gold moon pendant; the robes "
               "end at the ankles so that the toes of pointed dark boots show. She is an adult, drawn about six heads tall. "
               "No staff.",
    },
}


GOWN = ("The first picture is the approved reference picture of Princess Clementine in her gold gown. Keep everything in it exactly "
        "the same: her face (round, full soft cheeks, a short round chin, big brown eyes, rosy cheeks, the small closed smile), "
        "her skin, her long wavy dark brown hair falling behind her shoulders with her shoulders and arms completely clear of hair, "
        "her proportions (a small child about three and a half heads tall), the pose, the drawing style and the plain background. "
        "Change only her clothes, slippers and tiara. The second picture is a painted portrait of her in the new outfit; it is a "
        "guide to the outfit's design and colours only, so do not copy its painterly style, its curly hair or its pose. Draw her "
        "now wearing ")

JGOWN = ("The first picture is the approved reference picture of Queen Julia in her rainbow gown. Keep everything in it exactly the "
         "same: her face, skin and make-up, her very long, straight, glossy black hair falling behind her shoulders with her "
         "shoulders and arms clear of hair, her gold hoop earrings, her proportions (a grown woman about six heads tall), the pose, "
         "the drawing style and the plain background. Change only her gown, shoes and crown. Draw her now wearing ")

JLOOK = ("The first picture is the approved reference picture of Queen Julia in her rainbow gown. Keep everything in it exactly the "
         "same: her face, skin and make-up, the colour and gloss of her black hair, her proportions (a grown woman about six heads "
         "tall), the pose, the drawing style and the plain background. Change only her clothes, shoes, hairstyle and crown as "
         "described. Draw her now in ")

CWEAR = ("The first picture is the approved reference picture of Princess Clementine in her gold gown. Keep everything in it exactly "
         "the same: her face (round, full soft cheeks, a short round chin, big brown eyes, rosy cheeks, the small closed smile), "
         "her skin, the colour of her dark brown hair (falling behind her shoulders with her shoulders and arms completely clear "
         "of hair, unless a new hairstyle is described), the pose, the drawing style and the plain background. Above all keep her "
         "proportions exactly as in the first picture: a small, chubby little girl about three and a half heads tall, with the "
         "same big head, the same short, round body, the same short arms and legs, and the same height and width on the page; "
         "do not make her taller, slimmer or older. The second picture shows Queen Julia, a grown woman, in the outfit: it "
         "is a guide to the outfit's design and colours only. Do not copy her face, hair or grown-up figure: draw Clementine in a "
         "child-sized version of the same outfit, made to fit a little girl. Draw her now wearing ")

JWEAR = ("The first picture is the approved reference picture of Queen Julia in her rainbow gown. Keep everything in it exactly the "
         "same: her face, skin and make-up, her very long, straight, glossy black hair falling behind her shoulders with her "
         "shoulders and arms clear of hair, her gold hoop earrings, her proportions (a grown woman about six heads tall), the pose, "
         "the drawing style and the plain background. The second picture shows Princess Clementine, a small child, in the gown: it "
         "is a guide to the gown's design and colours only. Do not copy her face, hair or child's figure: draw an elegant, "
         "grown-up version of the same gown fitted to Julia. Change only her gown, shoes and crown. Draw her now wearing ")

def paint(prompt, images, quality, size='1024x1536'):
    b = uuid.uuid4().hex; parts = []
    for k, v in (('model', 'gpt-image-2'), ('prompt', prompt), ('size', size), ('quality', quality), ('n', '1'), ('stream', 'true'), ('partial_images', '2')):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for i, im in enumerate(images):
        buf = io.BytesIO(); im.convert('RGB').save(buf, 'PNG')
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="image[]"; filename="ref{i}.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + buf.getvalue() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    req = urllib.request.Request('https://api.openai.com/v1/images/edits', data=b''.join(parts), headers={'Content-Type': f'multipart/form-data; boundary={b}', 'Accept': 'text/event-stream'})
    final = None
    with urllib.request.urlopen(req, timeout=600) as r:   # streamed: the sandbox proxy drops idle requests
        for raw in r:
            line = raw.decode('utf-8', 'ignore').strip()
            if not line.startswith('data:'): continue
            data = line[5:].strip()
            if not data or data == '[DONE]': continue
            ev = json.loads(data)
            if ev.get('type', '').endswith('completed') and ev.get('b64_json'): final = ev['b64_json']
            if ev.get('error'): raise RuntimeError(ev['error'])
    if not final: raise RuntimeError('no finished image in the stream')
    return base64.b64decode(final)


if __name__ == '__main__':   # (tools/paint_map.py imports paint() from here)
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    opt = lambda name, default: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
    quality, view = opt('--quality', 'high'), opt('--view', 'front')
    args = [a for a in args if a not in (quality, view, opt('--also', ''))]
    who, out = args[0], args[1]
    c = CAST[who] if who in CAST else PROPS[who]
    if view == 'front' and c.get('pose') == 'quad': view = 'quad'
    if view == 'front' and c.get('pose') == 'prop': view = 'prop'
    images = []
    for fn, box in c['refs']:
        im = Image.open(os.path.join(ROOT, fn) if '/' in fn else os.path.join(STYLE_DIR, fn))
        if box:
            im = im.crop(box); im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
        images.append(im)
    extra = [Image.open(p) for p in opt('--also', '').split(',') if p]
    try:
        data = paint(f"{RESTYLE if c.get('restyle') else ''}{c['who'].replace('CWEAR', CWEAR, 1).replace('JWEAR', JWEAR, 1).replace('JLOOK', JLOOK, 1).replace('JGOWN', JGOWN, 1).replace('GOWN', GOWN, 1)}\n\n{POSE[view]}\n\n{PROP_COMMON if who in PROPS else COMMON}", images + extra, quality,
                     '1536x1024' if view == 'quad' else '1024x1024' if view == 'prop' else '1024x1536')
    except urllib.error.HTTPError as e:
        sys.exit(f'HTTP {e.code} {e.read()[:400]}')
    open(out, 'wb').write(data)
    print('wrote', out, len(data), 'bytes')
