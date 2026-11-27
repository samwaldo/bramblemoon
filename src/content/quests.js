// The little errands (version 63): each of the castle seven has lost something and asks for help finding it. Plain
// data, read by src/features/quests.js; what they say is in QUEST_LINES in lines.js, by the same id.
// Each: an id, its `name` (for the badge: "Clementine's teddy"), who asks (`giver`, a friend id), the lost thing (`model`, made in Meshy, assets/models/props/, its
// `height` and `emoji` for the little badge), the place it is in and where (`at`: the world position for the castle and
// the places joined to it; for a place on its own plot, measured from the plot, as in treasures.js), how it is turned
// (`ry`), and the style stars it earns (`stars`). Help everyone and the heart locket appears among the wardrobe's
// sparkly things (src/content/wardrobe.js, `unlock: 'quests'`).
const QUESTS = [
  { id: 'teddy', name: 'teddy', giver: 'clementine', model: 'props/teddy', height: 0.5, emoji: '🧸', place: 'castle', at: [-25.6, 0, -19.9], ry: 0.8, stars: 1 },
  { id: 'spellbook', name: 'spellbook', giver: 'nocturna', model: 'props/spellbook', height: 0.26, emoji: '📕', place: 'garden', at: [-26.5, 0, 13.6], ry: 0.9, stars: 1 },
  { id: 'duck', name: 'duck', giver: 'mochi', model: 'props/duck', height: 0.4, emoji: '🦆', place: 'castle', at: [1.25, 0.62, 6.0], ry: -1.2, stars: 1 },
  { id: 'horseshoe', name: 'horseshoe', giver: 'stardust', model: 'props/horseshoe', height: 0.6, emoji: '🍀', place: 'paddock', at: [29.0, 0, 5.5], ry: 0.8, stars: 1 },
  { id: 'paintpot', name: 'paint pot', giver: 'iris', model: 'props/paintpot', height: 0.44, emoji: '🎨', place: 'village', at: [45.0, 0, 64.9], ry: 0.5, stars: 1 },
  { id: 'musicbox', name: 'music box', giver: 'julia', model: 'props/musicbox', height: 0.46, emoji: '🎶', place: 'lake', at: [51.4, 0, 1.4], ry: 1.4, stars: 1 },
  { id: 'iceskate', name: 'ice skate', giver: 'isla', model: 'props/iceskate', height: 0.5, emoji: '⛸️', place: 'lake', at: [66.2, 0, -9.4], ry: 2.6, stars: 1 },
];

export { QUESTS };
