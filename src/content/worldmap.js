// The world map (version 64): a painted picture-book map of the kingdom (assets/map/world.webp, painted by
// tools/paint_map.py) with a name over each place. Plain data, read by src/ui/worldmap.js.
// Each spot: an id, its name, where its name sits on the picture (`at`: per cent of the width and the height), and what
// tapping it does: `place` (a place id: View.go there), or `look` (castle ground [x, z] the camera glides to, with
// `view`, how much it shows), or `soon` (not built yet: the storyteller says so; MAP_LINES.soon in lines.js by id).
// `holds` lists the places inside it, so friends indoors show on the map too (the inn is in the village, and so on).
// When a new place is built, give its spot a `place` and drop `soon`.
const WORLD_MAP = {
  picture: 'assets/map/world.webp',
  spots: [
    { id: 'castle', name: 'Bramblemoon Castle', at: [49, 24], place: 'castle', holds: ['castle', 'dungeon', 'nest', 'dream'] },
    { id: 'orchard', name: 'The Orchard', at: [27, 29], look: [2, -44], view: 22 },
    { id: 'garden', name: 'Kitchen Garden', at: [31, 50], place: 'garden', holds: ['garden'] },
    { id: 'paddock', name: 'Pony Paddock', at: [60, 47], place: 'paddock', holds: ['paddock'] },
    { id: 'crag', name: "The Witch's Crag", at: [12, 40], place: 'crag', holds: ['crag', 'tower'], look: [-42, -32.5], view: 34 },   // (a place you climb since version 117, with the Witch's Tower on its top)
    { id: 'village', name: 'The Village', at: [60, 75], place: 'village', holds: ['village', 'inn', 'hideout'] },
    { id: 'lake', name: 'The Lake', at: [81, 33], place: 'lake', holds: ['lake'] },
    { id: 'forest', name: 'Bramblemoon Forest', at: [42, 10], place: 'forest', holds: ['forest', 'clouds'] },
    { id: 'ice', name: 'The Ice Kingdom', at: [16, 11], place: 'ice', holds: ['ice', 'icehall'] },
    { id: 'caves', name: 'The Caves and Mines', at: [85, 11], place: 'caves', holds: ['caves'] },
    { id: 'cliffs', name: 'The Sea Cliffs', at: [70, 94], place: 'cliffs', holds: ['cliffs'] },   // (version 127: down the village's south lane, where the sea comes round)
    { id: 'unicorn', name: 'Unicorn Island', at: [88, 90], place: 'island', holds: ['island', 'lagoon'] },
  ],
};

export { WORLD_MAP };
