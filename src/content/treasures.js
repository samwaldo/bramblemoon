// The treasure hunt (version 57): twelve gems hidden round the world, one in each corner of it, and since version 82
// six more in the new places (`round: 2`). Plain data.
// Each: an id, the place it is in, where (`at`: the world position for the castle and the places joined to it; for a
// place on its own plot, measured from the plot, so add the place's x), its colour, and the storyteller's hint, which is
// in TREASURE_LINES.hint in lines.js by the same id. To hide another, add it here and its hint there, then record.
const TREASURES = [
  { id: 'scarecrow', place: 'garden', at: [-32.2, 0.18, 16.3], color: 0xe2557a },
  { id: 'hay', place: 'paddock', at: [31.0, 0.6, -6.4], color: 0xf2c14e },
  { id: 'reeds', place: 'lake', at: [73.5, 0.18, 1.5], color: 0x4fa3e0 },
  { id: 'ladder', place: 'castle', at: [-23.0, 0.18, -20.3], color: 0x58b377 },
  { id: 'barrow', place: 'castle', at: [-8.0, 0.85, -45.0], color: 0xe8703c },
  { id: 'balloon', place: 'castle', at: [9.2, 0.18, 27.6], color: 0x7a68d0 },   // under the balloon's basket: found when it floats away
  { id: 'well', place: 'village', at: [53.6, 0.18, 71.4], color: 0x2f9aa8 },
  { id: 'cat', place: 'hideout', at: [-4.2, 0.18, 0.4], color: 0xc8b4ff },
  { id: 'dollhouse', place: 'nest', at: [3.7, 0.18, 2.3], color: 0xff9fc4 },
  { id: 'bed', place: 'dream', at: [6.8, 0.98, 3.4], color: 0xfff2b0 },
  { id: 'mushrooms', place: 'dungeon', at: [-1.6, 0.18, -4.0], color: 0x9fe0c8 },
  { id: 'piano', place: 'castle', at: [-6.9, 1.98, -35.9], color: 0xffd24a },   // (on the ballroom's piano, in the Royal Wing since version 95)
  // the second round (version 82): six more in the new places; all eighteen bring the crystal crown
  { id: 'oak', place: 'forest', at: [-4.2, 0.18, -3.4], color: 0x9fe0a0, round: 2 },
  { id: 'waterfall', place: 'island', at: [1.8, 0.18, -5.4], color: 0xff9fc4, round: 2 },
  { id: 'snowman', place: 'ice', at: [6.9, 0.18, 2.6], color: 0x8fd0ff, round: 2 },
  { id: 'throne', place: 'icehall', at: [1.1, 0.18, -4.8], color: 0xd8c8ff, round: 2 },
  { id: 'cart', place: 'caves', at: [6.4, 0.18, -0.4], color: 0xffd27a, round: 2 },
  { id: 'rainbow', place: 'lake', at: [72.8, 0.18, 8.4], color: 0xff8f6a, round: 2 },
];

export { TREASURES };
