// Clementine's adventures (version 140; Sam: "opening quests that draw Clementine in by offering things to her and about
// her character. Like an adventure to get a new dress"). A letter arrives for Princess Clementine: a friend wants to
// make her something special, and the letter shows what. She goes on a little adventure for it, a few steps across the
// map: go and see the friend, find the things they need, bring them back. The prize is hers for the wardrobe. Plain
// data, read by src/features/adventures.js; what everyone says is in ADVENTURE_LINES in lines.js, by the same id.
//
// Each: an id, its `title`, the friend who makes the prize (`giver`, one of Sam's cast), the prize (`gift`, a sparkly
// thing in src/content/wardrobe.js with `unlock: 'adventure:<id>'`), its `icon`, and the `steps`:
//   { kind: 'visit', room }   Clementine goes to see the giver there (the giver is sent there to wait for her)
//   { kind: 'find', room, item, emoji, at, tod }   something glinting to pick up there: Clementine walks to it. `at`
//      is a world position for the castle and places joined to it, and from the plot for a place on its own plot (as in
//      quests.js); `tod` the times of day it shows (0 morning to 3 midnight), if not always
//   { kind: 'return', room }   back to the giver with everything
// They come in this order; a later one waits for the one before.
const ADVENTURES = [
  { id: 'moonCape', title: 'The Moonlight Cape', giver: 'moth', gift: 'moonCape', icon: '🌙', steps: [
    { kind: 'visit', room: 'hideout' },
    { kind: 'find', room: 'dungeon', item: 'cobweb', emoji: '🕸️', at: [3.2, 0, -2.4] },
    { kind: 'find', room: 'crag', item: 'moonbeam', emoji: '🌙', at: [-38.5, 0, -31.5], tod: [2, 3] },
    { kind: 'return', room: 'hideout' },
  ] },
  { id: 'rainbowTrain', title: 'The Rainbow Ribbon Train', giver: 'julia', gift: 'rainbowTrain', icon: '🎀', steps: [
    { kind: 'visit', room: 'throne' },
    { kind: 'find', room: 'island', item: 'raindrops', emoji: '💧', at: [1.6, 0, 2.4] },
    { kind: 'find', room: 'village', item: 'ribbon', emoji: '🎀', at: [52.4, 0, 63.7] },
    { kind: 'return', room: 'throne' },
  ] },
  { id: 'blossomCrown', title: 'The Clementine Blossom Crown', giver: 'mochi', gift: 'blossomCrown', icon: '🌼', steps: [
    { kind: 'visit', room: 'garden' },
    { kind: 'find', room: 'forest', item: 'blossoms', emoji: '🌼', at: [-1.4, 0, 4.4] },
    { kind: 'find', room: 'inn', item: 'thread', emoji: '🧵', at: [3.6, 0, 0.2] },
    { kind: 'return', room: 'garden' },
  ] },
  // (version 147: three more, from the rest of Sam's cast)
  { id: 'bakingApron', title: 'The Baking Day Apron', giver: 'mum', gift: 'bakingApron', icon: '🧁', steps: [
    { kind: 'visit', room: 'inn' },
    { kind: 'find', room: 'garden', item: 'strawberries', emoji: '🍓', at: [-25.2, 0, 10.3] },
    { kind: 'find', room: 'village', item: 'flour', emoji: '🌾', at: [45.8, 0, 70.3] },
    { kind: 'return', room: 'inn' },
  ] },
  { id: 'friendBracelets', title: 'The Friendship Bracelets', giver: 'girl', gift: 'friendBracelets', icon: '💞', steps: [
    { kind: 'visit', room: 'village' },
    { kind: 'find', room: 'cliffs', item: 'shells', emoji: '🐚', at: [-4.6, 0, 0.8] },
    { kind: 'find', room: 'caves', item: 'beads', emoji: '💎', at: [3.0, 0, 2.4] },
    { kind: 'return', room: 'village' },
  ] },
  { id: 'ponyRosette', title: 'The Pony Rosette', giver: 'stableboy', gift: 'ponyRosette', icon: '🏅', steps: [
    { kind: 'visit', room: 'paddock' },
    { kind: 'find', room: 'lake', item: 'apple', emoji: '🍎', at: [50.4, 0, 9.6] },
    { kind: 'find', room: 'island', item: 'unicornHair', emoji: '✨', at: [-3.6, 0, 4.8] },
    { kind: 'return', room: 'paddock' },
  ] },
];

export { ADVENTURES };
