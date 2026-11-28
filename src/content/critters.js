// The little animals round the grounds (version 60): plain data, read by src/features/critters.js.
// Each: an id, its model (made in Meshy, assets/models/props/), its height, the place it lives in (its group draws it),
// where it lives (`home`, world x and z; for a place on its own plot, measured from the plot), how far it roams (`range`), how it moves (`move`), when it is out (`when`:
// 'day', 'night' or 'any'), and what it does when tapped (`sound`, a sound in AudioSys, and `fx`, a burst kind).
//   move: 'hop'    small hops to a spot nearby, a pause, another hop (the bunnies)
//         'waddle' a slow walk with a sway, a pause to sniff (the hedgehog)
//         'perch'  stays put, turning its head now and then (the owl on the scarecrow's hat, `y` its height)
//         'lily'   sits on a lily pad and leaps to another (`pads`, the frog)
//         'graze'  ambles to a spot nearby with a gentle nod, then a long pause to graze (the unicorns)
//         'follow' a pet: trots after the friend named by `follow`, everywhere (Biscuit, Clementine's puppy)
//         'peek'   waits behind cover (`home`), trots out to look (`out`), then back (the fox)
const CRITTERS = [
  { id: 'bunny', model: 'props/bunny', height: 0.85, place: 'garden', home: [-30.2, 7.0], range: 3.6, move: 'hop', when: 'day', sound: 'boing', fx: 'heart' },
  { id: 'bunny2', model: 'props/bunny', height: 0.72, place: 'garden', home: [-25.6, 3.2], range: 2.6, move: 'hop', when: 'day', sound: 'boing', fx: 'heart' },
  { id: 'hedgehog', model: 'props/hedgehog', height: 0.62, place: 'castle', home: [1.5, -24.6], range: 5, move: 'waddle', when: 'any', sound: 'squeak', fx: 'heart' },
  { id: 'owl', model: 'props/owl', height: 0.9, place: 'garden', home: [-32.8, 15.6], y: 2.26, move: 'perch', when: 'night', sound: 'flutter', fx: 'star' },   // on the scarecrow's hat
  { id: 'frog', model: 'props/frog', height: 0.6, place: 'lake', home: [62, -3], move: 'lily', pads: [[62, -3], [66, 2.5], [60.5, 5.6], [57, -4.2], [68.5, -2.5], [64, 5.5]], when: 'any', sound: 'boing', fx: 'splash' },
  // the village (version 62): two hens pecking about the square, and a ginger cat strolling by the inn
  { id: 'hen', model: 'props/hen', height: 0.85, place: 'village', home: [47.6, 73.8], range: 2.4, move: 'waddle', when: 'day', sound: 'pop', fx: 'heart' },
  { id: 'hen2', model: 'props/hen', height: 0.75, place: 'village', home: [56.8, 66.6], range: 2.2, move: 'waddle', when: 'day', sound: 'pop', fx: 'heart' },
  { id: 'cat', model: 'props/cat', height: 0.8, place: 'village', home: [49.4, 63.6], range: 1.8, move: 'waddle', when: 'any', sound: 'meow', fx: 'heart' },
  // Bramblemoon Forest (version 65; a place on its own plot, so `home` is measured from the plot): a fawn peeking out of
  // the trees by the brook, and a squirrel scampering round the hollow oak
  { id: 'deer', model: 'props/deer', height: 1.25, place: 'forest', home: [-8.6, -9.6], out: [-5.6, -2.6], move: 'peek', when: 'day', sound: 'pop', fx: 'heart' },
  { id: 'squirrel', model: 'props/squirrel', height: 0.42, place: 'forest', home: [-3.4, -4.2], range: 2.2, move: 'hop', when: 'day', sound: 'squeak', fx: 'heart' },
  // Unicorn Island (version 66): two grown-up unicorns and two foals grazing and trotting about the meadow
  { id: 'unicorn', model: 'props/unicorn', height: 1.7, place: 'island', home: [2.6, -2.2], range: 3.2, move: 'graze', when: 'any', sound: 'neigh', fx: 'heart' },
  { id: 'unicorn2', model: 'props/unicorn', height: 1.55, place: 'island', home: [-2.4, 5.4], range: 2.6, move: 'graze', when: 'any', sound: 'neigh', fx: 'heart' },
  { id: 'foal', model: 'props/foal', height: 1.0, place: 'island', home: [3.6, -0.8], range: 3.4, move: 'graze', when: 'any', sound: 'boing', fx: 'heart' },
  { id: 'foal2', model: 'props/foal', height: 0.9, place: 'island', home: [-1.2, 6.6], range: 2.4, move: 'graze', when: 'day', sound: 'boing', fx: 'heart' },
  // the Ice Kingdom (version 67): three baby penguins in scarves round the frozen pond, an arctic fox in the pines
  { id: 'penguin', model: 'props/penguin', height: 0.85, place: 'ice', home: [4.6, 1.4], range: 2.2, move: 'waddle', when: 'any', sound: 'squeak', fx: 'heart' },
  { id: 'penguin2', model: 'props/penguin', height: 0.75, place: 'ice', home: [-4.6, 4.6], range: 1.8, move: 'waddle', when: 'any', sound: 'squeak', fx: 'heart' },
  { id: 'penguin3', model: 'props/penguin', height: 0.65, place: 'ice', home: [2.0, -2.0], range: 1.6, move: 'waddle', when: 'any', sound: 'squeak', fx: 'heart' },
  { id: 'arcticfox', model: 'props/arcticfox', height: 1.05, place: 'ice', home: [-10.2, -1.2], out: [-6.8, -0.4], move: 'peek', when: 'any', sound: 'pop', fx: 'heart' },
  // the Caves and Mines (version 68): a mole miner in a helmet, pottering about by the mine cart
  { id: 'mole', model: 'props/mole', height: 0.6, place: 'caves', home: [5.0, -3.4], range: 2.0, move: 'waddle', when: 'any', sound: 'squeak', fx: 'star' },
  // Clementine's puppy, Biscuit (version 83): goes everywhere she goes
  { id: 'biscuit', model: 'props/puppy', height: 0.55, follow: 'clementine', move: 'follow', when: 'any', sound: 'yip', fx: 'heart', hats: [0, 0.535, 0.2] },   // (`hats`: where his hats sit; each tap puts on the next, version 84)
  // more pets (version 86), from models already in the game: Pip the penguin waddles after Tindra, and Sprinkle the
  // unicorn foal trots after Stardust
  { id: 'pip', model: 'props/penguin', height: 0.5, follow: 'isla', move: 'follow', when: 'any', sound: 'squeak', fx: 'heart' },
  { id: 'sprinkle', model: 'props/foal', height: 0.85, follow: 'stardust', move: 'follow', when: 'any', sound: 'boing', fx: 'heart' },
  // Mermaid Lagoon (version 88): a sea turtle gliding about above the sand, and two seahorses bobbing in the coral
  { id: 'turtle', model: 'props/turtle', height: 0.7, place: 'lagoon', home: [0.4, -1.8], range: 4.2, y: 1.4, move: 'waddle', when: 'any', sound: 'flutter', fx: 'heart' },
  { id: 'seahorse', model: 'props/seahorse', height: 0.6, place: 'lagoon', home: [-6.0, -2.2], y: 1.0, move: 'perch', when: 'any', sound: 'chime', fx: 'sparkle' },
  { id: 'seahorse2', model: 'props/seahorse', height: 0.5, place: 'lagoon', home: [3.4, -6.4], y: 1.2, move: 'perch', when: 'any', sound: 'chime', fx: 'sparkle' },
  { id: 'fox', model: 'props/fox', height: 1.1, place: 'castle', home: [44.6, 21.2], out: [47.6, 23.4], move: 'peek', when: 'day', sound: 'pop', fx: 'heart' },
];

// the kinds of animal, for the sticker book (version 77): by model, a name and an emoji. Tapping one adds it to the
// animal friends the player has met (the one save, 'met').
const CRITTER_KINDS = {
  'props/bunny': ['Bunny', '🐰'], 'props/hedgehog': ['Hedgehog', '🦔'], 'props/owl': ['Owl', '🦉'], 'props/frog': ['Frog prince', '🐸'],
  'props/fox': ['Fox', '🦊'], 'props/hen': ['Hen', '🐔'], 'props/cat': ['Village cat', '🐱'], 'props/deer': ['Fawn', '🦌'],
  'props/squirrel': ['Squirrel', '🐿️'], 'props/unicorn': ['Unicorn', '🦄'], 'props/foal': ['Unicorn foal', '🐴'], 'props/penguin': ['Penguin', '🐧'],
  'props/arcticfox': ['Arctic fox', '🤍'], 'props/mole': ['Mole miner', '⛏️'], 'props/puppy': ['Biscuit the puppy', '🐶'], 'props/turtle': ['Sea turtle', '🐢'], 'props/seahorse': ['Seahorse', '🐠'],
};

export { CRITTERS, CRITTER_KINDS };
