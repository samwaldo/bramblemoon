// The little animals round the grounds (version 60): plain data, read by src/features/critters.js.
// Each: an id, its model (made in Meshy, assets/models/props/), its height, the place it lives in (its group draws it),
// where it lives (`home`, world x and z), how far it roams (`range`), how it moves (`move`), when it is out (`when`:
// 'day', 'night' or 'any'), and what it does when tapped (`sound`, a sound in AudioSys, and `fx`, a burst kind).
//   move: 'hop'    small hops to a spot nearby, a pause, another hop (the bunnies)
//         'waddle' a slow walk with a sway, a pause to sniff (the hedgehog)
//         'perch'  stays put, turning its head now and then (the owl on the scarecrow's hat, `y` its height)
//         'lily'   sits on a lily pad and leaps to another (`pads`, the frog)
//         'peek'   waits behind cover (`home`), trots out to look (`out`), then back (the fox)
const CRITTERS = [
  { id: 'bunny', model: 'props/bunny', height: 0.85, place: 'garden', home: [-30.2, 7.0], range: 3.6, move: 'hop', when: 'day', sound: 'boing', fx: 'heart' },
  { id: 'bunny2', model: 'props/bunny', height: 0.72, place: 'garden', home: [-25.6, 3.2], range: 2.6, move: 'hop', when: 'day', sound: 'boing', fx: 'heart' },
  { id: 'hedgehog', model: 'props/hedgehog', height: 0.62, place: 'castle', home: [1.5, -24.6], range: 5, move: 'waddle', when: 'any', sound: 'squeak', fx: 'heart' },
  { id: 'owl', model: 'props/owl', height: 0.9, place: 'garden', home: [-32.8, 15.6], y: 2.26, move: 'perch', when: 'night', sound: 'flutter', fx: 'star' },   // on the scarecrow's hat
  { id: 'frog', model: 'props/frog', height: 0.6, place: 'lake', home: [62, -3], move: 'lily', pads: [[62, -3], [66, 2.5], [60.5, 5.6], [57, -4.2], [68.5, -2.5], [64, 5.5]], when: 'any', sound: 'boing', fx: 'splash' },
  { id: 'fox', model: 'props/fox', height: 1.1, place: 'castle', home: [44.6, 21.2], out: [47.6, 23.4], move: 'peek', when: 'day', sound: 'pop', fx: 'heart' },
];

export { CRITTERS };
