// The rooms friends can be sent to: display name, icon and where the label floats. Pure data (the voice tools read it too).

// ---------- rooms ----------
const ROOMS = {
  crag: { name: "Witch's Crag", icon: 'crag', label: [-42, 12.4, -32.5] },   // the big rocky hill outside the north-west corner of the outer wall (version 117, a place: src/places/crag.js)
  tower: { name: "Witch's Tower", icon: 'tower', label: [-42, 26, -33] },   // at the top of the witch's crag (a place: src/places/witchtower.js); its label floats over the tower's roof (PLACES.tower.doorLabel)
  library: { name: 'Library', icon: 'book', label: [-12.5, 3.4, -7.0] },   // the castle's north-west corner (version 117: a room of shelves; the round tower it had is up on the witch's crag now)
  throne: { name: 'Throne Room', icon: 'crown', label: [0, 3.6, -7.0] },
  kitchen: { name: 'Kitchen', icon: 'pot', label: [12.5, 3.2, -6.5] },
  gallery: { name: 'Long Gallery', icon: 'frame', label: [-2.6, 3.0, -1.0] },
  bedroom: { name: "Tindra's Bedroom", icon: 'bed', label: [-12, 3.0, 6.5] },
  court: { name: 'Courtyard', icon: 'fountain', label: [0, 3.4, 5.2] },
  stable: { name: 'Unicorn Stable', icon: 'horseshoe', label: [12, 3.0, 6.0] },
  meadow: { name: 'Meadow', icon: 'flower', label: [0, 2.4, 20.5] },
  dungeon: { name: 'Dungeon', icon: 'ghost', label: [-6, 1.7, -6.0] },
  ballroom: { name: 'Ballroom', icon: 'music', label: [0, 5.2, -31.5] },   // in the Royal Wing across the moat since version 95
  hall: { name: 'Great Hall', icon: 'castle', label: [-1.5, 3.6, -22.0] },   // the Royal Wing's hall (version 95), between the bridge and the ballroom
  clemroom: { name: "Clementine's Bedroom", icon: 'bed', label: [-13.5, 3.4, -22.5] },   // the bedrooms of the Royal Wing (version 95)
  irisroom: { name: "Iris's Bedroom", icon: 'bed', label: [-13.5, 3.4, -28.0] },
  noctroom: { name: "Nocturna's Bedroom", icon: 'bed', label: [-13.5, 3.4, -33.0] },
  juliaroom: { name: "Julia's Bedroom", icon: 'bed', label: [13.5, 3.4, -22.5] },
  mochiroom: { name: "Mochi's Bedroom", icon: 'bed', label: [13.5, 3.4, -28.0] },
  starroom: { name: "Stardust's Bedroom", icon: 'bed', label: [13.5, 3.4, -33.0] },
  village: { name: 'Village', icon: 'house', label: [52, 7.5, 60] },   // over the village square, down the road (version 45)
  inn: { name: 'Inn', icon: 'mug', label: [7.5, 2.6, 37.6] },   // inside the village: its label floats over the inn's door there (PLACES.inn.doorLabel)
  hideout: { name: "Moth's Hideout", icon: 'moon', label: [7.5, 2.6, 37.6] },   // inside the village (version 40): its label floats over the old sawmill's door there
  garden: { name: 'Kitchen Garden', icon: 'carrot', label: [-30.2, 3.0, 6.75] },   // on the west lawn inside the outer wall (version 48)
  paddock: { name: 'Pony Paddock', icon: 'fence', label: [31, 3.0, 1.6] },         // on the east lawn, beside the stable (version 48)
  lake: { name: 'Lake', icon: 'boat', label: [60, 3.0, 2] },   // beyond the outer wall to the north-east (version 50)
  dream: { name: 'Dream Room', icon: 'dress', label: [17.8, 7.6, -12.3] },   // through the Secret Tower's wardrobe (version 52): its label floats over the Secret Tower's door in the castle
  forest: { name: 'Forest', icon: 'tree', label: [-23.6, 4.6, 48.4] },   // through the leafy arch on the west path (version 65)
  island: { name: 'Unicorn Island', icon: 'rainbow', label: [71.4, 5.6, 6.6] },   // up the rainbow on the lake's far shore (version 66)
  ice: { name: 'Ice Kingdom', icon: 'crown', label: [-36.4, 5.0, 48.6] },   // through the frosty arch at the far end of the west path (version 67)
  caves: { name: 'Caves', icon: 'pot', label: [54.6, 5.0, -11.4] },   // the mine entrance north of the lake (version 68)
  icehall: { name: 'Ice Palace', icon: 'crown', label: [-36.4, 5.6, 48.6] },   // inside the Ice Kingdom's palace (version 78): its label floats over the palace door there (PLACES.icehall.doorLabel)
  lagoon: { name: 'Mermaid Lagoon', icon: 'boat', label: [71.4, 5.6, 6.6] },   // under the sea by Unicorn Island (version 88): its label floats over the bubbling pool there (PLACES.lagoon.doorLabel)
  clouds: { name: 'Cloud Kingdom', icon: 'cloud', label: [608.4, 7.5, -1.2] },   // up the beanstalk in the forest (version 133): its label floats over the beanstalk there
  cliffs: { name: 'Sea Cliffs', icon: 'lighthouse', label: [52.5, 4.6, 93] },   // down the village's south lane (version 127): its label floats over the gate there (PLACES.cliffs.doorLabel)
  nest: { name: 'Secret Tower', icon: 'bat', label: [17.8, 7.6, -12.3] },   // up in the north-east tower; in the tower, over its middle   // over the stairwell; in the dungeon, over its middle
};
const ROOM_IDS = Object.keys(ROOMS);
// how friends say a room's name ("Off to the kitchen!"); tools/export_lines.cjs uses this too
// (every bedroom is just "bedroom", whoever's it is: version 95)
const roomWord = (id) => ROOMS[id].name.replace(/^[A-Z][a-z]+'s Bedroom$/, 'Bedroom').replace("Moth's ", '').replace('Unicorn ', '').toLowerCase();

export { ROOMS, ROOM_IDS, roomWord };
