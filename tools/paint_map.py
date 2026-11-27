# Paints the world map of Bramblemoon (version 64): a picture-book kingdom map in Sam's storybook ink style, with the
# places already built (the castle and its grounds, the village, the lake) and the ones still to come (the forest, the
# ice kingdom, the caves and mines, Unicorn Island). No writing on it: the names are added by the game, over the picture,
# so they stay crisp and can change as places are built. Uses OpenAI's image model through the environment's
# credential, streamed (tools/char_sheet.py's paint()).
# Usage: python3 tools/paint_map.py out.png [--quality high]
# Then: look at it, make the game's copy with
#   python3 -c "from PIL import Image; Image.open('out.png').convert('RGB').save('assets/map/world.webp', quality=86)"
# and set each place's spot on it (`at`, in per cent of the picture's width and height) in src/content/worldmap.js.
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from char_sheet import paint, STYLE_DIR

PROMPT = (
    "The pictures are only a guide to the drawing style: hand-inked storybook illustration with a dark, slightly loose ink "
    "outline, clean flat colour fills with one simple shadow tone, a warm palette of teal, cream, amber and soft rose. "
    "Draw a bright, cheerful picture-book map of a small fairy-tale kingdom, seen from above at a gentle angle like a "
    "children's storybook map, on warm cream parchment with a simple decorative border and a small compass rose in one "
    "corner. Every place is drawn as a little picture, big and easy to tell apart, with winding paths joining them:\n"
    "- In the middle: a fairy-tale castle on a gentle green hill, pale stone walls and towers with bright blue scalloped roofs "
    "and little flags, inside a round outer wall; just inside the wall a kitchen garden of vegetable beds (on the castle's "
    "left), an orchard of round apple trees with a treehouse (behind the castle, upper left), and a sandy oval pony paddock "
    "with a white fence (on the castle's right). Just outside the wall at the upper left, a crooked witch's tower on a tall "
    "rocky crag, joined to the wall by a little bridge.\n"
    "- Lower right of the castle, along a winding road: a cosy village round a cobbled square with a well, timber houses with "
    "roofs in every colour of the rainbow, an inn, a windmill and a bell tower.\n"
    "- Right of the castle: a blue lake made of three round pools, with lily pads, reeds, a wooden jetty, a small boathouse "
    "and a white swan boat.\n"
    "- Across the top, behind the castle: a deep, friendly green forest of round and pointed trees, with a path going in.\n"
    "- Top left corner: snowy mountains with a sparkling pale-blue ice palace among them.\n"
    "- Top right: rocky hills with a cave mouth and a little mine entrance with a mine cart and lanterns.\n"
    "- Bottom right corner: a turquoise sea with a small round island, a rainbow arching over it and tiny white unicorns.\n"
    "- Bottom left: rolling meadows with flowers and a stream winding from the mountains past the castle.\n"
    "Lots of small happy details: butterflies, tiny trees, little bridges over the stream, puffy clouds at the edges. "
    "No people. Absolutely no writing: no words, no letters, no labels, no numbers, no banners with text.")

if __name__ == '__main__':
    out = [a for a in sys.argv[1:] if not a.startswith('--')][0]
    quality = sys.argv[sys.argv.index('--quality') + 1] if '--quality' in sys.argv else 'high'
    refs = [Image.open(os.path.join(STYLE_DIR, f)) for f in ('moth-rooftop.jpg', 'village-girl-walking.jpg')]
    data = paint(PROMPT, refs, quality, size='1536x1024')
    open(out, 'wb').write(data)
    print('wrote', out, len(data), 'bytes')
