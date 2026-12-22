// The Royal Wing (version 95): the castle grows north. Across the moat behind the Throne Room a covered stone bridge
// leads to a second, bigger building: the Great Hall, the ballroom (no longer a place of its own: a room you can see
// from the castle), and a bedroom for each of the castle friends who had none, three down each side. The whole wing is
// part of the castle's own floor grid, so friends walk to it like any other room; its outer walls sink towards the
// camera like the castle's curtain walls, and corner towers stand at its corners.
//
// The layout is data (WING), read by main.js when it lays out the floor grid: regions are rectangles in world units
// (cells whose middles fall inside), doors are openings along a wall line. Everything else here is built by
// buildWing(), with what it needs from main.js handed in through the kit (useKit), as for the other place files.
import * as THREE from 'three';
import { TAU, V3, faceTo } from '../engine/util.js';
import { G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { bannerTex } from '../engine/textures.js';
import { AudioSys } from '../engine/audio.js';
import { buildBallroom } from './ballroom.js';

let K = null;
function useKit(k) { K = k; }

// The bedrooms: who sleeps in each, which side of the wing it is on, its rectangle, its colours and the door into it.
const BEDS = [
  { id: 'clemroom', who: 'clementine', name: "Clementine's Bedroom", side: -1, z0: -25.5, z1: -19.5, door: [-23, -21], cover: 0xffb3cf, wood: 0xfff0f6, rug: 0xff8fb8, glow: 0xffc0e0 },
  { id: 'irisroom', who: 'iris', name: "Iris's Bedroom", side: -1, z0: -30.5, z1: -25.5, door: [-29, -27], cover: 0xffe27a, wood: 0xd9f2c8, rug: 0x9fe0a0, glow: 0xfff1a0 },
  { id: 'noctroom', who: 'nocturna', name: "Nocturna's Bedroom", side: -1, z0: -35.5, z1: -30.5, door: [-34, -32], cover: 0x6a4ab0, wood: 0x3a2a58, rug: 0x8a6ad0, glow: 0xc8a8ff },
  { id: 'juliaroom', who: 'julia', name: "Julia's Bedroom", side: 1, z0: -25.5, z1: -19.5, door: [-23, -21], cover: 0xe2557a, wood: 0xfff1d8, rug: 0xf2c14e, glow: 0xffd98a },
  { id: 'mochiroom', who: 'mochi', name: "Mochi's Bedroom", side: 1, z0: -30.5, z1: -25.5, door: [-29, -27], cover: 0xffa64d, wood: 0xe9c79a, rug: 0xffc98a, glow: 0xffc070, quad: true },
  { id: 'starroom', who: 'stardust', name: "Stardust's Bedroom", side: 1, z0: -35.5, z1: -30.5, door: [-34, -32], cover: 0xc8a8ff, wood: 0xfff4e0, rug: 0x8fd0ff, glow: 0xd8c8ff, quad: true },
];
const region = (r) => 'bed_' + r.who;

const WING = {
  // [region, x0, x1, z0, z1]
  regions: [
    ['span', -8, -5, -19.5, -11.5],      // the covered bridge over the moat, from the Throne Room
    ['hall', -10, 10, -24.5, -19.5],     // the Great Hall
    ['ballroom', -10, 10, -38.5, -24.5],
    ...BEDS.map((r) => [region(r), r.side < 0 ? -17 : 10, r.side < 0 ? -10 : 17, r.z0, r.z1]),
  ],
  // ['x', z, x0, x1, opts]: a door in a wall running along x at z; ['z', x, z0, z1, opts]: one in a wall along z at x
  doors: [
    ['x', -11.5, -8, -5, { style: 'arch' }],
    ['x', -19.5, -8, -5, { style: 'arch' }],
    ['x', -24.5, -2, 2, { style: 'grand', torches: true, side: 1 }],
    ...BEDS.map((r) => ['z', r.side * 10, r.door[0], r.door[1], { style: 'arch' }]),
  ],
  // the room each region belongs to (the bridge counts as the hall)
  regionRoom: { span: 'hall', hall: 'hall', ballroom: 'ballroom', ...Object.fromEntries(BEDS.map((r) => [region(r), r.id])) },
  // floors, by material name (the ballroom lays its own)
  floors: { span: 'flag', hall: 'flagWarm', ...Object.fromEntries(BEDS.map((r) => [region(r), 'planks'])) },
  beds: BEDS,
};

// a point on the inner face of one of the wing's outer walls, and the angle that faces into the room
// (side: 'N' a wall at z = line whose room is south of it, 'S' room north, 'E' room west, 'W' room east)
function wallSpot(side, line, t, y) {
  const inset = K.CUR.T / 2 + 0.02;
  if (side === 'N') return [t, y, line + inset, 0];
  if (side === 'S') return [t, y, line - inset, Math.PI];
  if (side === 'E') return [line - inset, y, t, -Math.PI / 2];
  return [line + inset, y, t, Math.PI / 2];
}
const deco = (side) => K.SIDES['w' + side].deco;
const torch = (side, line, t, y = 2.0) => { const [x, yy, z, a] = wallSpot(side, line, t, y); return K.addTorch(deco(side), x, yy, z, a, 'w' + side); };
const win = (side, line, t, y = 1.2, w = 0.8, h = 1.5) => { const [x, yy, z, a] = wallSpot(side, line, t, y); return K.addWindow(deco(side), x, yy, z, a, w, h); };
const banner = (side, line, t, tex, y = 3.1, w = 0.8, h = 1.5) => { const [x, yy, z, a] = wallSpot(side, line, t, y); return K.addBanner(deco(side), x, yy, z, a, tex, w, h); };

function buildWing() {
  buildBridge();
  buildHall();
  buildBallroom();
  for (const r of BEDS) buildBedroom(r);
  // corner towers at the wing's corners, and two either side of the ballroom's north front
  const pink = MAT.roofViolet || MAT.roofBlue;
  for (const [x, z, roof, flag] of [[-17.6, -36.1, MAT.roofBlue, 0xe2557a], [17.6, -36.1, MAT.roofBlue, 0x4d6fe0], [-17.6, -19.0, pink, 0xffd35c], [17.6, -19.0, pink, 0x9a4ae0], [-10.6, -39.1, MAT.roofRed, 0xf3c653], [10.6, -39.1, MAT.roofRed, 0xf3c653]]) {
    K.cornerTower(x, z, roof, flag); K.blockCircle(x, z, 1.9);
  }
}

// the covered bridge: a stone pier across the moat under it, torches inside, windows looking out over the water
function buildBridge() {
  const b = K.SB;
  b.add(boxGeo(3.6, 1.5, 4.0), MAT.stone, -6.5, -0.76, -15.7);
  for (const z of [-16.6, -14.8]) b.add(boxGeo(3.7, 0.12, 0.3), MAT.stoneCap, -6.5, -0.02, z);
  torch('E', -5, -15.5); torch('W', -8, -17.5);
  win('W', -8, -14.0, 1.2, 0.6, 1.1); win('E', -5, -18.2, 1.2, 0.6, 1.1);
  K.Glow.add(V3(-6.5, 2.6, -15.5), 0xffc27a, 1.2, 0.35);
}

// the Great Hall: a red carpet from the bridge to the ballroom's golden doors, a long feasting table, a fireplace,
// two suits of armour by the doors and banners of every friend's colours
function buildHall() {
  const b = K.SB;
  b.add(K.runnerGeo(2.0, 4.6), MAT.carpet, -6.5, 0.03, -21.9);
  b.add(K.runnerGeo(2.4, 6.6), MAT.carpet, -3.3, 0.032, -23.1, 0, Math.PI / 2, 0);
  // the feasting table, east of the carpet, with benches, bowls of fruit and candles (set clear of the fireplace corner)
  K.table(b, 6.1, -22.0, 4.4, 1.1, 0.8, 0, MAT.wood);
  b.add(boxGeo(4.5, 0.02, 1.15), MAT.cloth(0xb32450), 6.1, 0.82, -22.0);
  for (const dz of [-0.9, 0.9]) b.add(boxGeo(3.8, 0.12, 0.36), MAT.woodDark, 6.1, 0.45, -22.0 + dz);
  for (const dz of [-0.9, 0.9]) for (const dx of [-1.6, 1.6]) b.add(boxGeo(0.12, 0.42, 0.3), MAT.woodDark, 6.1 + dx, 0.21, -22.0 + dz);
  const fruit = [MAT.plain(0xe0443a, { roughness: 0.5 }), MAT.plain(0xf2c14e, { roughness: 0.5 }), MAT.plain(0x7a68d0, { roughness: 0.5 })];
  for (const x of [4.6, 7.6]) { b.add(cylGeo(0.32, 0.2, 0.14, 12), MAT.gold, x, 0.9, -22.0); for (let k = 0; k < 5; k++) b.add(G.sphLo, fruit[k % 3], x + Math.cos(k * 1.3) * 0.15, 1.0 + (k > 2 ? 0.08 : 0), -22.0 + Math.sin(k * 1.3) * 0.15, 0, 0, 0, 0.1, 0.1, 0.1); }
  K.addCandles(K.world, 6.1, 0.83, -22.0, 3, 0.3);
  K.block(4.0, -23.2, 8.2, -20.8);
  // the fireplace in the middle of the south wall, with a fire in it
  b.add(boxGeo(2.6, 1.9, 0.6), MAT.brick, 0.6, 0.95, -19.95); b.add(boxGeo(3.0, 0.2, 0.75), MAT.stoneCap, 0.6, 1.95, -20.0);
  b.add(boxGeo(1.5, 1.0, 0.1), MAT.soot, 0.6, 0.5, -20.27);
  for (const dx of [-0.3, 0, 0.3]) b.add(G.coneLo, MAT.fire, 0.6 + dx, 0.35, -20.4, 0, 0, 0, 0.16, 0.5, 0.16);
  K.Glow.add(V3(0.6, 0.6, -20.5), 0xffa24a, 1.6, 0.7);
  K.addLight(0.6, 1.2, -20.9, 0xffa860, 6, 8, 0.15);
  K.block(-0.8, -20.6, 2.0, -19.6);
  // suits of armour either side of the ballroom doors
  for (const x of [-2.8, 2.8]) { K.buildArmour(x, -24.0, 0); K.block(x - 0.35, -24.3, x + 0.35, -23.7); }
  // banners in the friends' colours along the south wall, torches and windows
  const tex = [bannerTex('#ff8fb8', '#ffffff', 'crown'), bannerTex('#8fc6ff', '#ffffff', 'flake'), bannerTex('#c49bff', '#f3c653', 'moon'), bannerTex('#ffd35c', '#e2557a', 'star')];
  [-8.6, -3.6, 4.8, 8.6].forEach((x, i) => banner('S', -19.5, x, tex[i], 3.1, 0.75, 1.4));
  torch('S', -19.5, -2.0); torch('S', -19.5, 3.2);
  K.Glow.add(V3(0, 2.6, -22), 0xffd08a, 1.4, 0.25);
  // spots
  const sp = (x, z, o) => K.spot('hall', x, z, o);
  for (const [x, dz] of [[4.6, -1], [6.1, -1], [7.6, -1], [5.1, 1], [7.1, 1]]) sp(x, -22.0 + dz * 1.65, { face: dz < 0 ? Math.PI : 0, verbs: ['eat', 'drink', 'idle'], sp: 'hfq' });
  sp(0.6, -21.3, { face: Math.PI, verbs: ['look', 'idle', 'nap'], sp: 'hfq' });   // warming by the fire
  sp(-6.5, -22.6, { face: Math.PI, verbs: ['idle', 'dance', 'look'], sp: 'hfq' });
  sp(-2.2, -23.1, { face: Math.PI, verbs: ['dance', 'magic', 'idle'], sp: 'hfq' });
  sp(-8.8, -21.0, { face: Math.PI / 2, verbs: ['look', 'idle'], sp: 'hfq' });
}

// a bedroom: the bed's head against the outer wall, a rug, a lamp, a window, and each friend's own things
function buildBedroom(r) {
  const b = K.SB, s = r.side, cz = (r.z0 + r.z1) / 2, outer = s * 17, inner = s * 10, side = s < 0 ? 'W' : 'E';
  const bx = outer - s * 1.75, wood = MAT.plain(r.wood, { roughness: 0.7 }), cover = MAT.plain(r.cover, { roughness: 0.9 }), white = MAT.plain(0xfffaf4);
  const lamp = (x, z) => { b.add(boxGeo(0.55, 0.55, 0.5), wood, x, 0.28, z); b.add(G.cylLo, MAT.gold, x, 0.75, z, 0, 0, 0, 0.03, 0.4, 0.03); b.add(new THREE.ConeGeometry(0.22, 0.26, 10, 1, true), MAT.plain(r.glow, { emissive: r.glow, emissiveIntensity: 0.5 }), x, 1.02, z); K.Glow.add(V3(x, 1.0, z), r.glow, 0.9, 0.5); };
  if (!r.quad) {
    // a four-poster bed, head to the wall
    b.push(bx, 0, cz, s < 0 ? 0 : Math.PI);
    b.add(boxGeo(2.6, 0.35, 1.9), wood, 0, 0.25, 0);
    b.add(boxGeo(2.45, 0.2, 1.75), white, 0, 0.52, 0);
    b.add(boxGeo(1.5, 0.1, 1.82), cover, 0.5, 0.65, 0);
    for (const dz of [-0.42, 0.42]) b.add(boxGeo(0.5, 0.15, 0.7), white, -0.9, 0.7, dz);
    b.add(boxGeo(0.16, 1.4, 1.9), wood, -1.24, 0.7, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(cylGeo(0.06, 0.06, 2.3, 8), wood, sx * 1.22, 1.15, sz * 0.9);
    for (const sz of [-1, 1]) b.add(boxGeo(2.56, 0.2, 0.06), cover, 0, 2.25, sz * 0.9);   // an open canopy: a frill round the top, so a sleeper shows from above
    for (const sx of [-1, 1]) b.add(boxGeo(0.06, 0.2, 1.86), cover, sx * 1.22, 2.25, 0);
    b.pop();
    K.block(bx - 1.3, cz - 1.0, bx + 1.3, cz + 1.0);
    K.spot(r.id, bx - s * 0.9, cz, { y: 0.64, face: s < 0 ? Math.PI / 2 : -Math.PI / 2, verbs: ['sleep', 'nap'], sp: 'hf', owner: r.who, approach: [bx - s * 2.2, cz], hop: 0.45, pose: 'bed' });
  } else {
    // a big round floor cushion (Mochi) or a nest of hay and stars (Stardust)
    const hay = r.who === 'stardust';
    b.add(cylGeo(1.15, 1.25, 0.28, 18), hay ? MAT.hay : cover, bx, 0.14, cz);
    b.add(new THREE.TorusGeometry(1.1, 0.22, 8, 22), hay ? MAT.hay : MAT.plain(0xffd0a0, { roughness: 0.9 }), bx, 0.3, cz, Math.PI / 2, 0, 0);
    if (hay) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(new THREE.OctahedronGeometry(0.09), MAT.plain(0xfff1a0, { emissive: 0xffd35c, emissiveIntensity: 0.8 }), bx + Math.cos(a) * 1.1, 0.55, cz + Math.sin(a) * 1.1); }
    K.spot(r.id, bx, cz, { y: 0.2, face: s < 0 ? Math.PI / 2 : -Math.PI / 2, verbs: ['sleep', 'nap'], sp: 'q', owner: r.who, approach: [bx - s * 1.7, cz], hop: 0.2 });
  }
  lamp(outer - s * 0.6, cz + (r.z1 - r.z0) / 2 - 0.6);
  K.flatCircle(1.25, 0.035, MAT.plain(r.rug, { roughness: 1 }), (outer + inner) / 2 + s * 0.4, cz, K.world, 1);
  win(side, outer, cz - 1.6, 1.25, 0.7, 1.2);
  // the friend's own things
  const things = {
    clementine() {   // a toy chest with a crown on a cushion, and a little dolls' house
      const x = inner + s * 0.8, z = r.z0 + 0.8;
      b.add(boxGeo(1.0, 0.55, 0.65), MAT.plain(0xff8fb8), x, 0.28, z); b.add(boxGeo(1.04, 0.07, 0.7), MAT.gold, x, 0.58, z);
      b.add(boxGeo(0.4, 0.1, 0.4), MAT.cloth(0xb32450), x, 0.66, z); b.add(cylGeo(0.13, 0.15, 0.12, 8), MAT.gold, x, 0.77, z);
      K.block(x - 0.55, z - 0.4, x + 0.55, z + 0.4);
      const hx = outer - s * 0.7, hz = r.z1 - 1.6;
      b.add(boxGeo(0.7, 0.7, 0.9), MAT.plain(0xfff0f6), hx, 0.35, hz); b.add(new THREE.ConeGeometry(0.62, 0.45, 4), MAT.roofViolet || MAT.roofRed, hx, 0.92, hz, 0, Math.PI / 4, 0);
      K.spot(r.id, x + s * 0.2, z + 1.1, { face: Math.PI, verbs: ['play', 'dance', 'idle'], sp: 'hfq' });
    },
    julia() {   // a dressing table with a gold mirror
      const x = inner + s * 1.3, z = r.z0 + 0.7;
      K.table(b, x, z, 1.4, 0.55, 0.78, 0, wood); b.add(cylGeo(0.4, 0.4, 0.05, 20), MAT.gold, x, 1.5, z - 0.22, Math.PI / 2, 0, 0);
      b.add(cylGeo(0.34, 0.34, 0.03, 20), MAT.plain(0xd8ecff, { roughness: 0.1 }), x, 1.5, z - 0.19, Math.PI / 2, 0, 0);
      K.stool(b, x, z + 0.7, 0.42); K.block(x - 0.75, z - 0.35, x + 0.75, z + 0.35);
      K.spot(r.id, x, z + 1.2, { face: Math.PI, verbs: ['brush', 'look', 'sing'], sp: 'hf' });
    },
    nocturna() {   // a little cauldron and a moon lamp
      const x = inner + s * 2.6, z = r.z0 + 0.9;
      b.add(cylGeo(0.42, 0.3, 0.5, 12), MAT.iron, x, 0.3, z); b.add(cylGeo(0.36, 0.36, 0.04, 12), MAT.plain(0x7cf0a0, { emissive: 0x3ad070, emissiveIntensity: 0.6 }), x, 0.53, z);
      K.Glow.add(V3(x, 0.7, z), 0x8affb0, 0.9, 0.5); K.blockCircle(x, z, 0.55);
      K.spot(r.id, x + s * 0.2, z + 1.0, { face: faceTo(x + s * 0.2, z + 1.0, x, z), verbs: ['brew', 'magic', 'idle'], sp: 'hf' });
    },
    iris() {   // pots of flowers and a toadstool
      for (let i = 0; i < 3; i++) { const x = inner + s * (0.6 + i * 0.7), z = r.z0 + 0.6; b.add(cylGeo(0.2, 0.15, 0.3, 10), MAT.plain(0xd07a45), x, 0.15, z); b.add(G.ico, MAT.leaf, x, 0.45, z, 0, 0, 0, 0.22, 0.2, 0.22); b.add(G.sphLo, MAT.plain([0xff8fb8, 0xffd35c, 0xc8a8ff][i]), x, 0.6, z, 0, 0, 0, 0.12, 0.12, 0.12); }
      const tx = inner + s * 3.0, tz = r.z1 - 0.9;
      b.add(G.cylLo, MAT.plain(0xfff4e0), tx, 0.25, tz, 0, 0, 0, 0.12, 0.5, 0.12); b.add(G.sph, MAT.plain(0xe0443a), tx, 0.55, tz, 0, 0, 0, 0.45, 0.22, 0.45);
      K.blockCircle(tx, tz, 0.45);
      K.spot(r.id, inner + s * 1.3, r.z0 + 1.5, { face: Math.PI, verbs: ['water', 'dance', 'magic'], sp: 'hfq' });
    },
    mochi() {   // a tub for a bath and a basket of oranges
      const x = inner + s * 2.0, z = r.z0 + 1.1;
      b.add(cylGeo(0.75, 0.6, 0.45, 16), MAT.plain(0xfff4e0), x, 0.23, z); b.add(cylGeo(0.66, 0.66, 0.03, 16), MAT.plain(0x8fd0ff, { roughness: 0.15 }), x, 0.43, z);
      K.blockCircle(x, z, 0.8);
      b.add(cylGeo(0.3, 0.22, 0.22, 10), MAT.wood, inner + s * 0.5, 0.11, r.z1 - 0.6); for (let k = 0; k < 4; k++) b.add(G.sphLo, MAT.plain(0xff9a2e), inner + s * 0.5 + (k % 2 - 0.5) * 0.2, 0.28, r.z1 - 0.6 + (k > 1 ? 0.1 : -0.1), 0, 0, 0, 0.1, 0.1, 0.1);
      K.spot(r.id, x + s * 0.2, z + 1.3, { face: Math.PI, verbs: ['bathe', 'eat', 'idle'], sp: 'q' });
    },
    stardust() {   // a rainbow rocking horse and a star mobile
      const x = inner + s * 2.4, z = r.z0 + 0.9;
      b.add(boxGeo(0.25, 0.45, 0.9), MAT.plain(0xffffff), x, 0.5, z); b.add(boxGeo(0.22, 0.4, 0.3), MAT.plain(0xffffff), x, 0.85, z - 0.45);
      b.add(new THREE.TorusGeometry(0.55, 0.04, 6, 18, Math.PI), MAT.plain(0xff8fb8), x, 0.25, z, 0, Math.PI / 2, Math.PI);
      K.blockCircle(x, z, 0.6);
      K.spot(r.id, x + s * 0.2, z + 1.4, { face: Math.PI, verbs: ['prance', 'idle', 'eat'], sp: 'q' });
    },
  };
  things[r.who]();
  K.spot(r.id, (outer + inner) / 2 + s * 0.4, cz + 0.2, { face: faceTo(0, 0, -s, 0), verbs: ['idle', 'dance', 'look', 'play'], sp: 'hfq' });
}

// what a friend says on walking into a room of the wing (the ballroom's lines, as when it was a place of its own)
const ROOM_HOOKS = { ballroom: { onArrive: (a) => K.ballroomArrive(a) } };

export { WING, ROOM_HOOKS, buildWing, useKit, wallSpot };
