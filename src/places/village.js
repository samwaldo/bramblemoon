// The village (version 31): the first place outdoors, down the east path from the signpost on the castle road. A
// cobbled square with a well, Mum's inn, timber houses with roofs in every colour of the rainbow, a windmill, a bell
// tower, a blacksmith, a stable and a little market. The buildings are free models (Quaternius's Medieval Village
// pack, CC0; see assets/CREDITS.md) packed into assets/models/village.glb by tools/models/obj_kit.mjs. Each part of a
// building is named after what it is made of (Plaster, RoofTiles, Wood ...) and takes its colour here, so the whole
// village is painted from the style guide's palette, brighter than anywhere else: home base should sing.
import * as THREE from 'three';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { VILLAGE_LINES } from '../content/lines.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX, canvasTex, textTex } from '../engine/textures.js';
import { floorDisc, squareRose } from '../engine/floors.js';
import { climbing } from '../engine/climb.js';
import { Models } from '../engine/assets.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { NATURE_MAT, scatterFlowers, scatterGrass, treeKinds } from '../engine/nature.js';

// What this file takes from the rest of the game until those parts are modules of their own (see ballroom.js).
let FX, Glow, HIT_MAT, View, WINDOW_MATS, addProp, flatCircle, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, Glow, HIT_MAT, View, WINDOW_MATS, addProp, flatCircle, onTick, pickLine, sayLine, spot } = k); }

// the way there from the castle: out of the meadow, down the road, and along the east path from the signpost to the
// village's north lane (version 45: the village is down the road, part of the castle's own ground)
const WAY = { out: V3(0, 0, 22.0), road: [V3(0.2, 0, 27), V3(1.3, 0, 35), V3(5.8, 0, 37.7), V3(16, 0, 38.5), V3(26, 0, 42.5), V3(38, 0, 44.5), V3(50, 0, 42.5), V3(60.2, 0, 43.5)] };

const VILLAGE = definePlace({
  id: 'village', name: 'Village', floor: 0, key: 'v',
  // joined to the castle's ground (version 45), down the road to the south-east: no curtain, no jump, the same world
  joined: true, x: 52, z: 69.5,
  area: (x, z) => Math.hypot(x - 52, z - 70) < 27,
  models: ['village'],
  // no `light`: it is outdoors, so it has the castle's sky and time of day
  button: { icon: 'house', label: 'Village', go: 'Go to the village', back: 'Go back to the castle' },
  narration: VILLAGE_LINES.narrator,
  entrance: (x, z) => x > 2.6 && x < 13 && z > 34.5 && z < 41.5,   // the east path, by the signpost
  overlay(mat, castleGrp) {
    const pa = new THREE.PlaneGeometry(9, 2.4); pa.rotateX(-Math.PI / 2);
    mesh(pa, mat, 7.5, 0.06, 37.6, castleGrp, { cast: false, receive: false }).renderOrder = 3;
    const sq = new THREE.CircleGeometry(SQ.r, 40); sq.rotateX(-Math.PI / 2);
    mesh(sq, mat, this.x, 0.07, this.z + SQ.z, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = VILLAGE_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildVillage(); },
});
const SQ = { r: 8.2, z: 0.5 };   // the cobbled square (in the village's own coordinates: add VILLAGE.x and VILLAGE.z)
VILLAGE.camera = { home: [VILLAGE.x, 0, VILLAGE.z + 0.5], zoom: 0.92, min: 20, max: 58, bounds: [VILLAGE.x - 15, VILLAGE.x + 15, VILLAGE.z - 15, VILLAGE.z + 15] };
VILLAGE.labelAt = [VILLAGE.x, 10.5, VILLAGE.z - 13];
const VP = (lx, y, lz) => V3(VILLAGE.x + lx, y, VILLAGE.z + lz);
// (version 122) the bell tower stands up on a grassy knoll behind a curving stone wall, with steps down to the square
// (Sam: "the village on a slope"); friends climb them (VILLAGE.ground and VILLAGE.walk)
const BELL = { x: -11.8, z: -12.2, r: 4.0, y: 1.5 };
const BELLUP = [[-5.9, -6.9, 0], [-7.3, -8.2, 0.55], [-8.5, -9.3, 1.1], [-9.0, -9.7, 1.5]];
climbing(VILLAGE, [{ path: BELLUP.map(([x, z, y]) => VP(x, y, z)), top: { x: VILLAGE.x + BELL.x, z: VILLAGE.z + BELL.z, r: BELL.r, y: BELL.y }, width: 1.5 }]);

// ---------- colours ----------
// What each material in the building kit becomes. A building can override any of them (its roof, mostly).
const PAINT = {
  Plaster: 0xfbefd2, Beige: 0xf8e0a6, Stone: 0xd3d6c6, Stone_Light: 0xe6e7d8, Stone_Dark: 0xa3b3a8,
  Wood: 0x9c6a44, Wood_Light: 0xcc915e, Wood_Side: 0xb37c50, DarkWood: 0x6e4a32, Metal: 0x7d8c94, Bell: 0xf0c14a, Green: 0x5fb37a,
  RoofTiles: 0x2f9aa8, RoofTiles_Red: 0xd43d2c,
};
// the old sawmill's weathered colours: greyed wood, a faded slate roof, dingy plaster
const OLD = { Wood: 0x8c7a68, Wood_Light: 0xb09c84, Wood_Side: 0x9a8670, DarkWood: 0x5c4c42, RoofTiles: 0x6f8794, RoofTiles_Red: 0x8f6a5e,
  Plaster: 0xe8dcc0, Beige: 0xe0cfa8, Stone: 0xb9bbaa, Stone_Light: 0xcfd0c0, Stone_Dark: 0x8f9a90, Metal: 0x8a8378 };
const ROOF = { red: 0xd43d2c, amber: 0xf2a93a, teal: 0x2f9aa8, pink: 0xee7fa8, violet: 0x7a68d0, orange: 0xe8703c, green: 0x58b377, blue: 0x4f8fe0 };
const paints = new Map();
const paint = (hex) => { let m = paints.get(hex); if (!m) paints.set(hex, m = std({ color: hex, roughness: 1 })); return m; };
let glass = null;   // the windows: sky-coloured by day, glowing warm at night (the game tints everything in WINDOW_MATS)

// A geometry from the kit as plain numbers, in the building's own space. (The file stores positions and normals
// packed small; batches need them unpacked, with the texture coordinates every other geometry has.)
function kitGeo(m, root) {
  const src = m.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), v = new THREE.Vector3();
  m.updateWorldMatrix(true, false);
  const mx = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(m.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(mx);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(mx); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
    v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(nm).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (src.index) g.setIndex(Array.from(src.index.array));
  return g;
}
const KIT = {};   // name -> { parts: [[geometry, material name]], size: [x, y, z] }, each standing on the ground, centred
function readKit() {
  const g = Models.gltf.village; if (!g) return false;
  g.scene.updateMatrixWorld(true);
  for (const node of g.scene.children) {
    const parts = [];
    node.traverse((o) => { if (o.isMesh) parts.push([kitGeo(o, g.scene), o.material.name]); });
    KIT[node.name] = { parts, size: (node.userData && node.userData.size) || [4, 3, 4] };
  }
  return true;
}

// One building in a group of its own: placed by the middle of its footprint, turned to face `ry` (0 faces south,
// towards the camera's home), scaled, and painted. Buildings between the camera and the square sink like the
// castle's walls do, so they are added to the place's `walls`.
function building(name, lx, lz, ry, s, colours = {}) {
  const grp = new THREE.Group(); grp.position.set(VILLAGE.x + lx, 0, VILLAGE.z + lz); VILLAGE.group.add(grp);
  const b = new Batch(), k = KIT[name], roofs = new Set();
  if (k) {
    b.push(0, 0, 0, ry, s);
    for (const [geo, mat] of k.parts) { const m = mat === 'Windows' ? glass : paint(colours[mat] ?? PAINT[mat] ?? 0xff00ff); if (/^Roof/.test(mat)) roofs.add(m); b.add(geo, m); }
    b.pop();
  } else {   // the kit did not load (the page was opened from disk): a plain house with a pointed roof
    const w = 5.5, h = 3.6;
    b.push(0, 0, 0, ry);
    b.add(boxGeo(w, h, w * 0.8), paint(PAINT.Plaster), 0, h / 2, 0);
    b.add(new THREE.ConeGeometry(w * 0.78, 2.6, 4), paint(colours.RoofTiles ?? colours.RoofTiles_Red ?? PAINT.RoofTiles), 0, h + 1.3, 0, 0, Math.PI / 4, 0);
    b.add(boxGeo(1.0, 1.8, 0.1), paint(PAINT.Wood), 0, 0.9, w * 0.4 + 0.03);
    b.pop();
  }
  b.build(grp);
  const size = k ? k.size.map((v) => v * s) : [5.5, 6, 4.4], r = Math.hypot(lx, lz - SQ.z) || 1;
  // (the roof goes while the house is lowered, so a house in the way reads as a cut-away, like the castle's rooms, not a
  // roof squashed flat on the grass: version 137)
  const deco = []; grp.traverse((o) => { if (o.isMesh && roofs.has(o.material)) deco.push(o); });
  VILLAGE.walls.push({ group: grp, n: V3(lx / r, 0, (lz - SQ.z) / r), k: 1, deco });
  VILLAGE.posts.push([VILLAGE.x + lx, VILLAGE.z + lz, Math.max(size[0], size[2]) * 0.56]);
  return { grp, size };
}

function buildVillage() {
  const g = new THREE.Group(); scene.add(g); g.visible = VILLAGE.joined; VILLAGE.group = g;   // (joined: seen from the castle from the start)
  const X = VILLAGE.x, Z = VILLAGE.z, r = mulberry32(3131);
  glass = std({ color: 0xa6d2cf, roughness: 0.3, emissive: 0x000000 });
  WINDOW_MATS.push({ mat: glass, glow: new THREE.Color(0xffc46b) });
  readKit();
  const b = new Batch(); b.push(X, 0, Z);

  // ---- the ground: a wide green, the cobbled square, and the road in from the north ----
  // (the grass is the castle's own meadow since version 45: the village sits on it)
  flatCircle(SQ.r, 0.012, MAT.cobble, X, Z + SQ.z, g, 5);
  flatCircle(SQ.r + 0.7, 0.006, paint(0xe9d9b0), X, Z + SQ.z, g);   // a pale rim round the cobbles
  { const d = floorDisc(squareRose(), SQ.r, 0.02); d.position.set(X, 0.02, Z + SQ.z); d.receiveShadow = true; g.add(d); }   // (version 123: rings and spokes of darker setts laid in the cobbles)
  const roadMat = TEX.road ? std({ map: TEX.road, roughness: 1 }) : paint(0xdcc79e);
  let laneN = 0;
  const strip = (x0, z0, x1, z1, w, mat = roadMat) => {
    const len = Math.hypot(x1 - x0, z1 - z0), geo = new THREE.PlaneGeometry(w, len); geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / w);
    const m = mesh(geo, mat, X + (x0 + x1) / 2, 0.009 + (laneN++ % 6) * 0.003, Z + (z0 + z1) / 2, g, { cast: false });   // (each lane a hair above the last, so where they cross doesn't flicker: version 120) m.rotation.y = Math.atan2(x1 - x0, z1 - z0); return m;
  };
  strip(8.2, -28, 8.2, -14, 3.2); strip(8.2, -14.4, 5.2, -5.6, 3.2);            // in from the castle
  strip(-7.2, 3.6, -13, 7.4, 2.2); strip(7.4, 4, 12, 9, 2.2); strip(0, 8, 0.6, 30, 2.6);   // lanes to the mill, the stable and on south

  // ---- the buildings, round the square; every roof a different colour ----
  const inn = building('Inn', 0, -13.2, 0, 2.6, { RoofTiles_Red: ROOF.red, Plaster: 0xfff3d6 });
  building('Bell_Tower', -11.9, -12.9, 0.25, 2.3, { RoofTiles: ROOF.violet }).grp.position.y = BELL.y;
  // the knoll it stands on: a curving wall of stone with a cap, grass on top, steps down to the square, flowers
  { const kb = new Batch(), stoneM = MAT.stone, capM = MAT.stoneCap || MAT.stone, grassTop = MAT.grass, stepM = MAT.stoneCap || MAT.stone;
    kb.add(cylGeo(BELL.r, BELL.r + 0.25, BELL.y, 28), stoneM, X + BELL.x, BELL.y / 2 - 0.01, Z + BELL.z);
    kb.add(cylGeo(BELL.r + 0.12, BELL.r + 0.12, 0.16, 28), capM, X + BELL.x, BELL.y - 0.02, Z + BELL.z);
    const top = new THREE.CircleGeometry(BELL.r, 28); top.rotateX(-Math.PI / 2); kb.add(top, grassTop, X + BELL.x, BELL.y + 0.065, Z + BELL.z);
    for (let i = 0; i < BELLUP.length - 1; i++) {
      const [x0, z0, y0] = BELLUP[i], [x1, z1, y1] = BELLUP[i + 1], n = Math.max(1, Math.round((y1 - y0) / 0.25)), len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      for (let s = 0; s < n; s++) { const t = (s + 1) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; kb.add(boxGeo(1.6 + (s % 2) * 0.03, y, len / n + 0.04), s % 2 ? stoneM : stepM, X + x, y / 2, Z + z, 0, ry, 0); }
    }
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, d = BELL.r - 0.35; if (Math.abs(((a - Math.atan2(-9.7 - BELL.z, -9.0 - BELL.x)) + 9 * Math.PI) % TAU - Math.PI) < 0.35) continue; kb.add(G.sphLo, paint([0xff8fb8, 0xffd27a, 0xffffff, 0xc8a8ff][k % 4]), X + BELL.x + Math.cos(a) * d, BELL.y + 0.16, Z + BELL.z + Math.sin(a) * d, 0, 0, 0, 0.16, 0.1, 0.16); }
    kb.build(g);
    VILLAGE.posts.push([X + BELL.x, Z + BELL.z, BELL.r + 0.35]); }
  building('House_1', 15, -11, -0.45, 2.5, { RoofTiles: ROOF.amber });
  building('House_2', -19.5, -9.5, Math.atan2(19.5, 10), 2.4, { RoofTiles: ROOF.teal, Beige: 0xffe6c0 });
  // the old sawmill on the west side of the square, out of use for years, in weathered wood (since version 40 someone
  // lives in its loft: src/places/hideout.js dresses it). `at` turns a point in the mill's own frame (x along its front,
  // z out of it, its door at x = -2.3) into the world, and `local` turns a world point back.
  const HX = -16.5, HZ = 0, hry = Math.atan2(-HX, SQ.z - HZ);
  const mill = building('Sawmill', HX, HZ, hry, 2.0, OLD), mc = Math.cos(hry), ms = Math.sin(hry);
  VILLAGE.sawmill = {
    group: mill.grp, ry: hry, size: mill.size, front: mill.size[2] / 2, door: -2.3,
    at: (x, y, z) => VP(HX + x * mc + z * ms, y, HZ - x * ms + z * mc),
    local: (wx, wz) => { const dx = wx - VILLAGE.x - HX, dz = wz - VILLAGE.z - HZ; return [dx * mc - dz * ms, dx * ms + dz * mc]; },
  };
  building('Mill', -15.5, 10, Math.PI / 2 + 0.5, 2.3, { RoofTiles: ROOF.pink, Green: 0xfff3d6 });
  building('Blacksmith', 17, 1.5, -Math.PI / 2, 2.3, { RoofTiles_Red: ROOF.orange });
  building('Stable', 14, 13.5, Math.PI + 0.6, 2.1, { RoofTiles: ROOF.green });
  building('House_3', 4.5, 16.5, Math.PI, 2.3, { Stone: 0xf4d9c2, Stone_Light: 0xfbe9d6 });
  building('House_4', -6, 17, Math.PI - 0.2, 2.4, { Stone: 0xcfe3dc, Stone_Light: 0xe4f1ea });

  // the inn's sign and lantern, and a bench either side of its door
  const innZ = -13.2 + inn.size[2] / 2;
  // its door, for the way inside (src/places/inn.js): the step at the door and a point on the square in front of it
  VILLAGE.innDoor = { at: VP(0, 0, innZ + 0.35), front: VP(0, 0, innZ + 1.9), z: innZ };
  const sign = mesh(new THREE.BoxGeometry(1.9, 0.62, 0.08), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('The Inn', { w: 512, h: 168, size: 84, bg: '#b53221', fg: '#fff3d6', border: '#7a1f14' }), roughness: 0.8 }), MAT.wood], X - 4.5, 2.75, Z + innZ + 0.75, g);
  b.add(boxGeo(0.14, 3.3, 0.14), MAT.woodDark, -5.6, 1.65, innZ + 0.75); b.add(boxGeo(1.5, 0.1, 0.1), MAT.woodDark, -4.9, 3.2, innZ + 0.75);
  Glow.add(VP(-5.6, 3.45, innZ + 0.75), 0xffc070, 1.0, 0.45);
  const BENCH = [-2.7, 2.7];
  for (const sx of BENCH) {
    b.add(boxGeo(1.9, 0.1, 0.5), MAT.woodPale, sx, 0.42, innZ + 0.75);
    for (const dx of [-0.8, 0.8]) b.add(boxGeo(0.1, 0.42, 0.44), MAT.woodPale, sx + dx, 0.21, innZ + 0.75);
  }

  // ---- the well in the middle of the square (click it) ----
  const wz = SQ.z;
  b.add(cylGeo(1.05, 1.15, 0.75, 14), paint(PAINT.Stone), 0, 0.375, wz);
  b.add(cylGeo(1.12, 1.12, 0.12, 14), paint(PAINT.Stone_Light), 0, 0.81, wz);
  b.add(cylGeo(0.82, 0.82, 0.04, 14), paint(0x2f9aa8), 0, 0.62, wz);
  for (const sx of [-0.92, 0.92]) b.add(boxGeo(0.14, 2.3, 0.14), MAT.wood, sx, 1.15, wz);
  b.add(G.cylLo, MAT.woodDark, 0, 1.75, wz, 0, 0, Math.PI / 2, 0.07, 1.84, 0.07);
  for (const s of [-1, 1]) b.add(boxGeo(2.5, 0.08, 1.05), paint(ROOF.blue), 0, 2.55, wz + s * 0.38, s * 0.62, 0, 0);
  b.add(G.cylLo, MAT.woodDark, 0.2, 1.3, wz, 0, 0, 0, 0.015, 0.9, 0.015); b.add(cylGeo(0.16, 0.13, 0.22, 10), MAT.wood, 0.2, 0.95, wz);   // rope and bucket
  const wellHit = mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.9, 10), HIT_MAT, X, 1.45, Z + wz, g, { cast: false, receive: false });
  addProp(wellHit, 'well', () => { FX.burst('sparkle', VP(0, 1.2, wz), 22, { color: 0x9fe6ff }); FX.burst('star', VP(0, 1.6, wz), 6); AudioSys.sparkle(); });
  VILLAGE.posts.push([X, Z + wz, 1.75]);

  // ---- the market: two stalls with striped awnings, baskets of fruit, barrels and crates ----
  const stripes = (a, c) => canvasTex(64, 64, (ctx, w) => { for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? a : c; ctx.fillRect(i * w / 4, 0, w / 4, w); } });
  const stall = (lx, lz, ry, tex, fruit) => {
    b.push(lx, 0, lz, ry);
    b.add(boxGeo(2.6, 0.12, 1.1), MAT.woodPale, 0, 0.85, 0); b.add(boxGeo(2.5, 0.75, 1.0), MAT.wood, 0, 0.4, 0);
    for (const [px, pz] of [[-1.25, -0.5], [1.25, -0.5], [-1.25, 0.5], [1.25, 0.5]]) b.add(boxGeo(0.09, 2.4, 0.09), MAT.woodDark, px, 1.2, pz);
    b.add(boxGeo(3.0, 0.06, 1.7), std({ map: tex, roughness: 0.9 }), 0, 2.42, 0.12, 0.3, 0, 0);
    fruit.forEach((col, i) => {
      const fx = -0.85 + i * 0.85;
      b.add(cylGeo(0.3, 0.24, 0.16, 10), paint(0xd9b06a), fx, 0.99, 0);
      for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; b.add(G.sphLo, paint(col), fx + Math.cos(a) * 0.14, 1.1 + (j % 2) * 0.05, Math.sin(a) * 0.14, 0, 0, 0, 0.1, 0.1, 0.1); }
    });
    b.pop();
    VILLAGE.posts.push([X + lx, Z + lz, 1.7]);
  };
  stall(-5.6, -6.2, 0.5, stripes('#d43d2c', '#fff3d6'), [0xe8452e, 0xf2a93a, 0x7ac74f]);
  stall(6.2, 7.6, Math.PI - 0.6, stripes('#2f9aa8', '#fff3d6'), [0xf6d24a, 0xee7fa8, 0x8a5cc8]);
  for (const [x, z, s] of [[-7.6, -4.4, 1], [-8.1, -5.2, 0.8], [8.1, 6.2, 0.9]]) { b.add(cylGeo(0.36 * s, 0.32 * s, 0.8 * s, 10), MAT.wood, x, 0.4 * s, z); b.add(cylGeo(0.38 * s, 0.38 * s, 0.06, 10), MAT.woodDark, x, 0.56 * s, z); }
  for (const [x, z, ry] of [[8.4, 8.6, 0.3], [-3.6, -7.4, 0.8]]) b.add(boxGeo(0.7, 0.6, 0.7), MAT.woodPale, x, 0.3, z, 0, ry, 0);

  // ---- bunting across the square, in rainbow colours, on four tall poles ----
  const poles = [[-7.4, -6.6], [7.4, -6.2], [7.6, 7.2], [-7.2, 7.6]], flagCols = [0xe8452e, 0xf2a93a, 0xf6d24a, 0x58b377, 0x4f8fe0, 0x7a68d0, 0xee7fa8];
  for (const [px, pz] of poles) { b.add(G.cylLo, MAT.woodDark, px, 2.2, pz, 0, 0, 0, 0.06, 4.4, 0.06); b.add(G.sphLo, MAT.gold, px, 4.45, pz, 0, 0, 0, 0.12, 0.12, 0.12); }
  const flagGeo = new THREE.BufferGeometry(); flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, -0.66, 0], 3));
  flagGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); flagGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  const flagMat = (hex) => { const m = std({ color: hex, roughness: 1, side: THREE.DoubleSide, emissive: hex, emissiveIntensity: 0.25 }); m.userData.noAO = true; return m; }, flagMats = flagCols.map(flagMat);
  poles.forEach(([ax, az], i) => {
    const [bx, bz] = poles[(i + 1) % 4], n = 8, ang = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
    for (let j = 1; j < n; j++) { const t = j / n, sag = Math.sin(t * Math.PI) * 0.7; b.add(flagGeo, flagMats[(i * 3 + j) % flagMats.length], ax + (bx - ax) * t, 4.3 - sag, az + (bz - az) * t, 0, ang, 0); }
    b.add(boxGeo(0.03, 0.03, Math.hypot(bx - ax, bz - az)), MAT.woodDark, (ax + bx) / 2, 3.95, (az + bz) / 2, 0, Math.atan2(bx - ax, bz - az), 0);
  });

  // ---- lamp posts that glow, flower tubs, fences, and trees round the edge ----
  for (const [x, z] of [[-8.6, -8.6], [9.4, -1.8], [3.0, 9.4], [-9.0, 2.4]]) {
    b.add(G.cylLo, MAT.iron, x, 1.3, z, 0, 0, 0, 0.05, 2.6, 0.05); b.add(boxGeo(0.3, 0.36, 0.3), paint(0xffe2a0), x, 2.78, z); b.add(new THREE.ConeGeometry(0.3, 0.22, 4), MAT.iron, x, 3.07, z, 0, Math.PI / 4, 0);
    Glow.add(VP(x, 2.8, z), 0xffc870, 0.9, 0.5);
  }
  const petals = [0xee7fa8, 0xf6d24a, 0xe8452e, 0x7a68d0, 0xffffff, 0x4f8fe0];
  let tubs = 0;
  const tub = (x, z) => {
    const k = tubs++;
    b.add(cylGeo(0.42, 0.34, 0.4, 10), MAT.wood, x, 0.2, z); b.add(cylGeo(0.4, 0.4, 0.06, 10), MAT.earth, x, 0.4, z);
    VILLAGE.posts.push([X + x, Z + z, 0.45]);   // (version 142: round the tubs, not through them)
    for (let j = 0; j < 6; j++) {
      const a = j / 6 * TAU + k;
      b.add(G.sphLo, paint(petals[(j % 2 ? k : k + 3) % petals.length]), x + Math.cos(a) * 0.24, 0.56 + (j % 2) * 0.08, z + Math.sin(a) * 0.24, 0, 0, 0, 0.13, 0.13, 0.13);
      b.add(G.sphLo, MAT.leaf, x + Math.cos(a) * 0.18, 0.46, z + Math.sin(a) * 0.18, 0, 0, 0, 0.14, 0.1, 0.14);
    }
  };
  for (const [x, z] of [[-6.6, innZ + 0.9], [4.6, innZ + 0.8], [-10.2, -6.4], [10.6, -6.0], [-10.6, 5.6], [9.8, 10.4], [1.9, 11.2], [-3.0, 11.4]]) tub(x, z);
  const fence = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 1.4));
    for (const y of [0.42, 0.78]) b.add(boxGeo(0.07, 0.09, len), MAT.woodPale, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, ry, 0);
    for (let i = 0; i <= n; i++) b.add(boxGeo(i ? 0.11 : 0.118, i ? 1.0 : 1.012, i ? 0.11 : 0.118), MAT.woodPale, x0 + (x1 - x0) * i / n, 0.5, z0 + (z1 - z0) * i / n);
  };
  fence(-21, 4.5, -21, 16); fence(-21, 16, -12, 21.5); fence(19, 19, 9.5, 21.5); fence(21.5, -6, 21.5, 8);
  // wild flowers in the grass, and woods all round: the three kinds of tree the castle's woods have
  // (version 44: the nature kit's flowers with petals and leaves, grass tufts, and storybook trees)
  const clear = (x, z, m) => Math.hypot(x, z - SQ.z) < SQ.r + m || VILLAGE.posts.some(([px, pz, pr]) => Math.hypot(X + x - px, Z + z - pz) < pr + 0.3) || (Math.abs(x - 8.2) < 2.2 && z < -5) || X + x < 28;   // (and not out towards the castle's road)
  scatterFlowers(g, (add) => {
    for (let p = 0; p < 26; p++) {
      const a = r() * TAU, d = 10 + r() * 30, px = Math.cos(a) * d, pz = Math.sin(a) * d, c = petals[p % petals.length], tul = r() < 0.3;
      for (let i = 0; i < 7; i++) { const x = px + (r() - 0.5) * 1.6, z = pz + (r() - 0.5) * 1.3; if (!clear(x, z, 1.2)) add(X + x, Z + z, c, tul); }
    }
  });
  scatterGrass(g, (add) => { for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = 8 + r() * 34, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 0.6)) add(X + x, Z + z); } });
  // the woods round the edge: in four batches, one per corner, so the ones out of sight are not drawn (the village is
  // part of the castle's world since version 45), and the outer trees in the lighter kind the far woods use
  const TK = treeKinds('near'), TF = treeKinds('far'), woods = [0, 1, 2, 3].map(() => { const w = new Batch(); w.push(X, 0, Z); return w; });
  const tree = (x, z, s, kind) => {
    const ry = r() * TAU, w = woods[(x < 0 ? 0 : 1) + (z < 0 ? 0 : 2)], kit = Math.hypot(x, z - SQ.z) > 27 ? TF : TK;
    for (const [geo, key, y] of kit[kind]) w.add(geo, NATURE_MAT[key], x, y * s, z, 0, ry, 0, s, s, s);
  };
  for (let i = 0, n = 0; i < 1400 && n < 150; i++) {
    const a = r() * TAU, d = 19 + Math.pow(r(), 0.8) * 30, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d;
    if (Math.abs(x - 8.2) < 3.4 && z < 0) continue;                 // the road in
    if (X + x < 30 || (z < -18 && x < 14 && x > -22)) continue;     // clear of the castle's road and the path in (version 45)
    if (Math.abs(x) < 3 && z > 0) continue;                         // the lane south
    if (VILLAGE.posts.some(([px, pz, pr]) => Math.hypot(X + x - px, Z + z - pz) < pr + 2.2)) continue;
    const k = r(); tree(x, z, 0.9 + r() * 0.8, k < 0.42 ? 0 : k < 0.84 ? 1 : 2); n++;
  }
  b.build(g);
  for (const w of woods) w.build(g);
  // keep walking routes clear of the benches outside the inn (added after scattering flowers/trees so their layout stays identical)
  for (const sx of BENCH) for (const dx of [-0.5, 0.5]) VILLAGE.posts.push([X + sx + dx, Z + innZ + 0.75, 0.48]);

  // ---- the way in: down the road from the castle, in past the inn to the edge of the square ----
  VILLAGE.portal = { outside: WAY.out, castleSide: WAY.road, arrive: VP(8.2, 0, -24), placeSide: [VP(8.2, 0, -14.2), VP(6.8, 0, -9.2), VP(5.0, 0, -5.2)], foot: VP(5.0, 0, -5.2) };
  // clicking the road north takes the camera back up to the castle
  const back = mesh(boxGeo(4, 0.5, 9), HIT_MAT, X + 8.2, 0.25, Z - 22, g, { cast: false, receive: false });
  addProp(back, 'roadHome', () => View.go('castle'));

  // ---- where friends can go (in the village's own coordinates) ----
  const sp = (x, z, o = {}) => spot('village', x, Z + z, o.approach ? { ...o, approach: [o.approach[0], Z + o.approach[1]] } : o);
  VILLAGE.hub = VP(0, 0, SQ.z + 3.6);
  VILLAGE.wander = [VP(3.6, 0, -3.4), VP(-3.8, 0, -2.6), VP(-4.4, 0, 4.4), VP(4.2, 0, 4.0), VP(0.4, 0, -5.8), VP(-6.2, 0, 0.8), VP(6.4, 0, 0.2), VP(0, 0, 6.4)];
  sp(X + BELL.x + 2.4, BELL.z + 1.9, { face: faceTo(BELL.x + 2.4, BELL.z + 1.9, 0, SQ.z), verbs: ['look', 'sing', 'idle'], sp: 'hqf' });   // (version 122) up by the bell tower, looking down on the square
  sp(X + BELL.x + 0.6, BELL.z + 3.1, { face: faceTo(BELL.x + 0.6, BELL.z + 3.1, -2, 6), verbs: ['look', 'dance', 'play'], sp: 'hqf' });
  sp(X + 1.9, wz - 0.9, { face: faceTo(1.9, wz - 0.9, 0, wz), verbs: ['look', 'drink', 'water', 'idle'], sp: 'hqf' });
  sp(X - 1.9, wz + 0.9, { face: faceTo(-1.9, wz + 0.9, 0, wz), verbs: ['look', 'drink', 'magic', 'idle'], sp: 'hqf' });
  for (const sx of BENCH) sp(X + sx, innZ + 0.75, { y: 0.42, face: 0, verbs: ['sit', 'nap', 'eat'], sp: 'hf', approach: [X + sx, innZ + 1.9], hop: 0.3, pose: 'bench' });
  sp(X - 4.6, -4.6, { face: faceTo(-4.6, -4.6, -5.6, -6.2), verbs: ['eat', 'look'], sp: 'hqf' });
  sp(X + 5.2, 6.1, { face: faceTo(5.2, 6.1, 6.2, 7.6), verbs: ['eat', 'look'], sp: 'hqf' });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.5, x = Math.cos(a) * 4.6, z = SQ.z + Math.sin(a) * 4.6; sp(X + x, z, { face: faceTo(x, z, 0, SQ.z), verbs: ['dance', 'play', 'magic', 'sing', 'idle'], sp: 'hqf' }); }
  sp(X + 10.6, 9.6, { face: faceTo(10.6, 9.6, 14, 13.5), verbs: ['eat', 'idle', 'prance'], sp: 'q' });   // outside the stable
  sp(X - 8.6, -8.2, { face: faceTo(-8.6, -8.2, -11.5, -12), verbs: ['look', 'stargaze', 'idle'], sp: 'hfq' });   // looking up at the bell tower

  // ---- everything that moves: the bell rings when its tower is clicked ----
  const bellHit = mesh(boxGeo(4.6, 11, 5), HIT_MAT, X - 11.5, 5.5, Z - 12, g, { cast: false, receive: false });
  let ring = 0;
  addProp(bellHit, 'bell', () => { ring = 1.6; AudioSys.bell(523, 0, 0.14, 2.2); AudioSys.bell(659, 0.5, 0.12, 2.2); FX.burst('note', VP(-11.5, 9.5, -12), 10); });
  onTick((t, dt) => { if (ring > 0) { ring -= dt; if (ring > 0.9 && Math.random() < dt * 6) FX.burst('note', VP(-11.5, 9.5, -12), 1); } sign.rotation.x = Math.sin(t * 1.3) * 0.05; });
  // the people who live here (Mum, her daughter, the stable boy) are characters of their own since version 38: see the
  // second tier in src/content/cast.js
}

export { VILLAGE, useKit };
