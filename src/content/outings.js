// Outings (version 124; docs/roadmap.md, "friends who want things": "a wish, a journey, a small celebration"). One of
// Sam's own cast at a time wants to go somewhere special: a little map 🗺️ floats over their head and their face in the
// bar. Tap them and they say where and why; take them there (tap them, then Places and the picture of the place, or drag
// them to its door) and when they are there (with a friend, or at a time of day, when the outing says so) it is a small
// celebration, a heart for the kindness jar and a sticker in the journal. Plain data, read by src/features/outings.js;
// what they say is in OUTING_LINES (src/content/lines.js) by the same id.
// Each: an id, who wants to go (`who`), the room or place they want (`room`, as `a.room` reads it), its picture
// (`icon`), what they do there when they arrive (`verb`), and optionally a friend who must come along (`with`) or the
// time of day it must be (`tod`: 0 morning, 1 midday, 2 evening, 3 midnight).
const OUTINGS = [
  { id: 'snowcastle', who: 'clementine', room: 'ice', icon: '🏰', verb: 'magic' },
  { id: 'unicorns', who: 'julia', room: 'island', icon: '🦄', verb: 'dance' },
  { id: 'cloudnap', who: 'mochi', room: 'dream', icon: '☁️', verb: 'nap' },
  { id: 'stars', who: 'moth', room: 'crag', icon: '🌠', verb: 'stargaze', tod: 3 },
  { id: 'mushrooms', who: 'mum', room: 'forest', icon: '🍄', verb: 'look' },
  { id: 'crystals', who: 'girl', room: 'caves', icon: '💎', verb: 'look' },
  { id: 'unicornboy', who: 'stableboy', room: 'paddock', icon: '🐴', verb: 'brush', with: 'stardust' },
  { id: 'mermaids', who: 'clementine', room: 'lagoon', icon: '🧜', verb: 'dance', with: 'julia' },
  { id: 'cauldron', who: 'girl', room: 'tower', icon: '🧪', verb: 'look', with: 'moth' },
  { id: 'ball', who: 'julia', room: 'ballroom', icon: '💃', verb: 'dance', tod: 2 },
  { id: 'lookout', who: 'stableboy', room: 'village', icon: '🔔', verb: 'look' },
  { id: 'boat', who: 'mochi', room: 'lake', icon: '🚣', verb: 'bathe' },
  { id: 'lighthouse', who: 'girl', room: 'cliffs', icon: '🗼', verb: 'look' },   // (version 127)
];

export { OUTINGS };
