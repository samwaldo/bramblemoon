// Outings (version 124; docs/roadmap.md, "friends who want things": "a wish, a journey, a small celebration"). One of
// Sam's own cast at a time wants to go somewhere special: a little map 🗺️ floats over their head and their face in the
// bar. Tap them and they say where and why; take them there (tap them, then Places and the picture of the place, or drag
// them to its door) and when they are there (with a friend, or at a time of day, when the outing says so) it is a small
// celebration, a heart for the kindness jar and a sticker in the journal. Plain data, read by src/features/outings.js;
// what they say is in OUTING_LINES (src/content/lines.js) by the same id.
// Each: an id, who wants to go (`who`), the room or place they want (`room`, as `a.room` reads it), its picture
// (`icon`), what they do there when they arrive (`verb`), and optionally a friend who must come along (`with`) or the
// time of day it must be (`tod`: 0 morning, 1 midday, 2 evening, 3 midnight). `gift` (version 131) is the sparkly thing
// they give Clementine for her wardrobe afterwards (src/content/wardrobe.js, `unlock: 'outing:<id>'`).
const OUTINGS = [
  { id: 'snowcastle', who: 'clementine', room: 'ice', icon: '🏰', verb: 'magic', gift: 'snowflakeClips' },
  { id: 'unicorns', who: 'julia', room: 'island', icon: '🦄', verb: 'dance', gift: 'hornPendant' },
  { id: 'cloudnap', who: 'mochi', room: 'dream', icon: '☁️', verb: 'nap', gift: 'cloudClips' },
  { id: 'stars', who: 'moth', room: 'crag', icon: '🌠', verb: 'stargaze', tod: 3, gift: 'shootingStar' },
  { id: 'mushrooms', who: 'mum', room: 'forest', icon: '🍄', verb: 'look', gift: 'mushroomClip' },
  { id: 'crystals', who: 'girl', room: 'caves', icon: '💎', verb: 'look', gift: 'crystalPendant' },
  { id: 'unicornboy', who: 'stableboy', room: 'paddock', icon: '🐴', verb: 'brush', with: 'stardust', gift: 'horseshoePendant' },
  { id: 'mermaids', who: 'clementine', room: 'lagoon', icon: '🧜', verb: 'dance', with: 'julia', gift: 'shellPendant' },
  { id: 'cauldron', who: 'girl', room: 'tower', icon: '🧪', verb: 'look', with: 'moth', gift: 'potionPendant' },
  { id: 'ball', who: 'julia', room: 'ballroom', icon: '💃', verb: 'dance', tod: 2, gift: 'ballBow' },
  { id: 'lookout', who: 'stableboy', room: 'village', icon: '🔔', verb: 'look', gift: 'bellPendant' },
  { id: 'boat', who: 'mochi', room: 'lake', icon: '🚣', verb: 'bathe', gift: 'boatClip' },
  { id: 'beanstalk', who: 'moth', room: 'clouds', icon: '🌱', verb: 'look', gift: 'goldenEgg' },   // (version 133)
  { id: 'lighthouse', who: 'girl', room: 'cliffs', icon: '🗼', verb: 'look', gift: 'lighthousePendant' },   // (version 127)
];

export { OUTINGS };
