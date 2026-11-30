// Bramblemoon Forest (version 65, the first of the world map's "coming soon" places): a sunny glade deep in the woods,
// on its own plot, under the castle's own sky and time of day. A ring of old trees round a meadow of grass and flowers;
// a big hollow oak with a little door, a fairy's toadstool cottage, a fairy ring of red-spotted mushrooms (tap it and the
// fairies dance), a brook with a footbridge, a picnic blanket and a fallen log to sit on. Sunbeams slant through the
// leaves by day; at night the little mushrooms glow blue and lilac and fireflies drift about. A fawn peeks out of the
// trees and a squirrel scampers round the oak (src/content/critters.js). The way in (version 100, where the world map has
// it): out through the ballroom's balcony doors and the postern in the north wall, up the path to the edge of the deep
// wood that fills the north, under two giant old trees whose boughs meet over the path (src/places/wilds.js); the
// curtain falls there and friends come out on the glade's path.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { FOREST_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX, textTex } from '../engine/textures.js';
import { AudioSys } from '../engine/audio.js';
import { NATURE_MAT, bushGeo, scatterFlowers, scatterGrass, treeKinds } from '../engine/nature.js';
import { sourcedProp } from '../engine/assets.js';
import { NORTH } from './wilds.js';
import { storyWater } from '../engine/water.js';

let Day, FX, HIT_MAT, View, addProp, onTick, pickLine, ribbon, sayLine, spot;
function useKit(k) { ({ Day, FX, HIT_MAT, View, addProp, onTick, pickLine, ribbon, sayLine, spot } = k); }

const GATE = NORTH.forestGate;   // the giant trees over the forest path, on the castle's ground (version 100)
const FOREST = definePlace({
  id: 'forest', name: 'Bramblemoon Forest', floor: 0, key: 'f',
  models: ['props/hollowtree', 'props/toadstool'],
  button: { icon: 'tree', label: 'Forest', go: 'Go into Bramblemoon Forest', back: 'Go back to the castle' },
  music: { bpm: 76, per: 8, root: 62, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: 'flute', arp: 'harp', dens: 0.42 },
  narration: FOREST_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - GATE.x, z - GATE.z) < 1.5,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.6, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, GATE.x, 0.06, GATE.z, PLACES.castle.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(9.5, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = FOREST_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildForest(); },
});
FOREST.camera = { home: [FOREST.x, 0, 1.5], zoom: 0.8, min: 16, max: 44, bounds: [FOREST.x - 13, FOREST.x + 13, -12, 14] };
FOREST.labelAt = [FOREST.x, 4.5, -10];
FOREST.doorLabel = [GATE.x, 9.5, GATE.z];
const FP = (lx, y, lz) => V3(FOREST.x + lx, y, lz);
// the way in: through the ballroom's balcony doors, out of the postern and up the path north to the giant trees; out
// of the trees on the glade's path, at its south-east edge
FOREST.portal = {
  outside: NORTH.door.clone(), castleSide: NORTH.forestWay(),
  arrive: FP(3.2, 0, 15), placeSide: [FP(2.2, 0, 9.6)], foot: FP(2.2, 0, 9.6),
};

const C = { red: 0xd8473a, cream: 0xfff3dc, wood: 0x9a6a3e, woodDark: 0x6e4a2a, moss: 0x7fb069, rose: 0xee7fa8, gold: 0xf2c14e, blanket: 0xf2b8a2, water: 0x6fc3d8, stone: 0xc9c1b0 };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.8, ...o })); return m.get(k); }; })();
// a mushroom: a stalk and a round cap, standing at the origin, `s` its height
const CAP = new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), STALK = new THREE.CylinderGeometry(0.32, 0.42, 1, 8);

function buildForest() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; FOREST.group = g;
  const X = FOREST.x, b = new Batch(), r = mulberry32(6565);
  b.push(X, 0, 0);
  const posts = FOREST.posts;

  // ---- the ground: grass to the edge of sight, a soft earth path in from the south-east ----
  const ground = new THREE.CircleGeometry(40, 48); ground.rotateX(-Math.PI / 2);
  { const uv = ground.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 14); }
  if (TEX.grass) { TEX.grass.wrapS = TEX.grass.wrapT = THREE.RepeatWrapping; }
  const gm = mesh(ground, MAT.grass, X, 0, 0, g, { cast: false }); gm.receiveShadow = true;
  const pathM = TEX.road ? std({ map: TEX.road, roughness: 1 }) : MAT.plain(0xd8b47a, { roughness: 1 });
  const pathMesh = ribbon(new THREE.CatmullRomCurve3([FP(4.4, 0, 24), FP(3.2, 0, 15), FP(2.2, 0, 9.6), FP(1.2, 0, 5.5), FP(0.4, 0, 2.2)]), 1.8, 0.02, pathM, 40); g.add(pathMesh);

  // ---- the brook: in from the north-west, past the glade's west side and away to the south, with a footbridge ----
  const brook = new THREE.CatmullRomCurve3([FP(-14, 0, -16), FP(-11.5, 0, -7), FP(-10.2, 0, 0), FP(-11, 0, 6), FP(-8.4, 0, 13), FP(-9.5, 0, 22)]);
  const water = storyWater({ ribbon: 2.2, bank: 0.35, fade: 0.7, wobble: 0.12, flow: [0, 0], scale: 0.6, bankCol: 0xc9b98c });   // (storybook water, version 102)
  { const m = ribbon(brook, 2.2, 0.03, water, 70); m.userData.noAO = true; m.userData.keep = true; g.add(m); }
  for (let i = 0; i < 26; i++) { const p = brook.getPoint(i / 25), s = 0.18 + r() * 0.2; b.add(G.sphLo, paint(C.stone), p.x - X + (r() < 0.5 ? -0.95 : 0.95), 0.04, p.z + (r() - 0.5) * 0.6, 0, r() * 6, 0, s * 1.3, s * 0.6, s); }
  { // the footbridge, at the brook's bend west of the glade
    const p = brook.getPoint(0.42), bx = p.x - X, bz = p.z;
    b.push(bx, 0, bz, 0.25);
    for (let i = 0; i < 7; i++) b.add(boxGeo(0.34, 0.08, 1.2), paint(C.wood), -1.05 + i * 0.35, 0.2 + Math.sin(i / 6 * Math.PI) * 0.12, 0);
    for (const s of [-1, 1]) { for (const x of [-1.1, 0, 1.1]) b.add(boxGeo(0.08, 0.6, 0.08), paint(C.woodDark), x, 0.45 + (x ? 0 : 0.1), s * 0.58); b.add(boxGeo(2.3, 0.07, 0.07), paint(C.woodDark), 0, 0.74, s * 0.58); }
    b.pop();
    FOREST.bridge = [bx, bz];
  }

  // ---- the hollow oak (made in Meshy), with the fairy's toadstool cottage across the glade ----
  const oak = [-6.2, -6.0], cot = [6.4, -5.6];
  const tree = sourcedProp('props/hollowtree', 7.0);
  const oakG = new THREE.Group(); oakG.position.set(X + oak[0], 0, oak[1]); oakG.rotation.y = 0.65; oakG.userData.keep = true; g.add(oakG);
  if (tree) oakG.add(tree);
  else { for (const [geo, key, y] of treeKinds('near')[0]) mesh(geo, NATURE_MAT[key], 0, y * 2.6, 0, oakG).scale.setScalar(2.6); }
  posts.push([X + oak[0], oak[1], 2.2]);
  const cottage = sourcedProp('props/toadstool', 3.4);
  const cotG = new THREE.Group(); cotG.position.set(X + cot[0], 0, cot[1]); cotG.rotation.y = -0.6; cotG.userData.keep = true; g.add(cotG);
  if (cottage) cotG.add(cottage);
  else { mesh(STALK, paint(C.cream), 0, 0.9, 0, cotG).scale.set(2.2, 1.8, 2.2); mesh(CAP, paint(C.red), 0, 1.7, 0, cotG).scale.set(1.8, 1.3, 1.8); }
  posts.push([X + cot[0], cot[1], 1.6]);

  // ---- the fairy ring: red-spotted mushrooms in a circle on the west side of the glade ----
  const ring = [-4.4, 2.6], RR = 1.7, capMat = paint(C.red, { emissive: 0xff6a6a, emissiveIntensity: 0 });
  const ringG = new THREE.Group(); ringG.userData.keep = true; g.add(ringG);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU, s = 0.28 + r() * 0.12, x = X + ring[0] + Math.cos(a) * RR, z = ring[1] + Math.sin(a) * RR;
    mesh(STALK, paint(C.cream), x, s * 0.5, z, ringG, { cast: false }).scale.set(s * 0.5, s, s * 0.5);
    const cap = mesh(CAP, capMat, x, s * 0.92, z, ringG, { cast: false }); cap.scale.set(s * 0.62, s * 0.5, s * 0.62);
    for (let k = 0; k < 3; k++) { const aa = k * 2.1 + i, e = 0.5 + k * 0.25; mesh(G.sphLo, paint(C.cream), x + Math.cos(aa) * s * 0.42 * Math.cos(e), s * 0.92 + s * 0.42 * Math.sin(e) + 0.01, z + Math.sin(aa) * s * 0.42 * Math.cos(e), ringG, { cast: false }).scale.setScalar(s * 0.09); }
  }

  // ---- glowing mushrooms round the roots and the trees' feet: faint by day, bright at night ----
  const glowMats = [0x7fe0ff, 0xc8a8ff, 0x9fffd8].map((c) => MAT.plain(c, { emissive: c, emissiveIntensity: 0.1, roughness: 0.5 }));
  const gb = new Batch(); gb.push(X, 0, 0);
  const cluster = (cx, cz, n) => { for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * 1.4, z = cz + (r() - 0.5) * 1.4, s = 0.2 + r() * 0.18, m = glowMats[(r() * 3) | 0]; gb.add(STALK, paint(C.cream), x, s * 0.5, z, 0, 0, 0, s * 0.4, s, s * 0.4); gb.add(CAP, m, x, s * 0.9, z, 0, 0, 0, s * 0.55, s * 0.45, s * 0.55); } };
  for (const [x, z] of [[-4.3, -4.4], [-7.8, -4.4], [4.8, -4.2], [8.4, -3.4], [-8.6, 4.4], [9.4, 4.4], [-2.2, -9.4], [3.6, -10.2], [10, -8], [-10.6, -6.2], [7.8, 9.4]]) cluster(x, z, 5);
  gb.build(g);

  // ---- the picnic blanket with a basket, and a fallen log with moss ----
  const pic = [3.6, 3.4];
  b.push(pic[0], 0, pic[1], 0.3);
  b.add(boxGeo(2.4, 0.04, 1.9), paint(C.blanket), 0, 0.03, 0);
  for (let i = -2; i <= 2; i++) { b.add(boxGeo(0.16, 0.045, 1.88), paint(C.rose), i * 0.45, 0.034, 0); b.add(boxGeo(2.38, 0.046, 0.14), paint(C.rose), 0, 0.038, i * 0.36); }
  b.add(cylGeo(0.3, 0.24, 0.32, 10), paint(0xc8955a), 0.7, 0.19, -0.45); b.add(boxGeo(0.5, 0.05, 0.05), paint(0x8a5a2e), 0.7, 0.48, -0.45, 0, 0, 0);
  for (let i = 0; i < 4; i++) b.add(G.sphLo, paint([0xe8452e, 0xf2a93a, 0x7ac74f, 0xe8452e][i]), 0.6 + (i % 2) * 0.16, 0.38, -0.5 + (i > 1 ? 0.12 : 0), 0, 0, 0, 0.08, 0.08, 0.08);
  b.add(cylGeo(0.07, 0.07, 0.12, 8), paint(C.cream), -0.5, 0.09, 0.3); b.add(cylGeo(0.07, 0.07, 0.12, 8), paint(C.cream), -0.2, 0.09, 0.45);
  b.pop();
  const log = [-1.6, 7.6];
  b.push(log[0], 0, log[1], -0.35);
  b.add(cylGeo(0.36, 0.4, 2.8, 10), paint(C.wood), 0, 0.36, 0, 0, 0, Math.PI / 2);
  b.add(cylGeo(0.3, 0.3, 0.02, 10), paint(0xe8c896), 1.41, 0.36, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) b.add(G.sphLo, paint(C.moss), -1 + i * 0.5, 0.68, (r() - 0.5) * 0.3, 0, 0, 0, 0.26, 0.1, 0.22);
  b.pop();
  posts.push([X + log[0], log[1], 1.0]);

  // ---- the woods round the glade: near trees in the first rings, lighter ones behind, a gap for the path ----
  const TK = treeKinds('near'), TF = treeKinds('far'), woods = [0, 1, 2, 3].map(() => { const w = new Batch(); w.push(X, 0, 0); return w; });
  const nearBrook = (x, z) => { for (let i = 0; i <= 40; i++) { const p = brook.getPoint(i / 40); if (Math.hypot(p.x - X - x, p.z - z) < 1.6) return true; } return false; };
  for (let i = 0, n = 0; i < 3000 && n < 230; i++) {
    const a = r() * TAU, d = 11 + Math.pow(r(), 0.9) * 26, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.95;
    if (Math.abs(x - 3.3) < 3.2 && z > 8) continue;                      // the path in
    if (nearBrook(x, z)) continue;
    if ((x + z) > 0 && d < 17 && r() < 0.85) continue;                  // thin on the camera's side, so the glade shows
    if (Math.hypot(x - oak[0], z - oak[1]) < 4.5 || Math.hypot(x - cot[0], z - cot[1]) < 3.6) continue;
    const k = r(), kind = k < 0.4 ? 0 : k < 0.85 ? 1 : 2, s = 1.1 + r() * 0.9, ry = r() * TAU, w = woods[(x < 0 ? 0 : 1) + (z < 0 ? 0 : 2)];
    for (const [geo, key, y] of (d < 17 ? TK : TF)[kind]) w.add(geo, NATURE_MAT[key], x, y * s, z, 0, ry, 0, s, s, s);
    if (d < 13) posts.push([X + x, z, 0.6]);
    n++;
  }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 9.8 + r() * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d; if ((Math.abs(x - 3) < 2.6 && z > 7) || nearBrook(x, z)) continue; const s = 0.9 + r() * 0.8; woods[0].add(bushGeo(), NATURE_MAT.leaf, x, 0.3 * s, z, 0, r() * 6, 0, s, s * 0.8, s); }
  b.build(g);
  for (const w of woods) w.build(g);

  // ---- flowers and grass in the glade ----
  const cols = [0xf2b8a2, 0xf6d24a, 0xfff6ea, 0xc8a8ff, 0xe8857a, 0xff9fc4];
  const busy = (x, z, m = 0.6) => posts.some(([px, pz, pr]) => Math.hypot(px - X - x, pz - z) < pr + m) || Math.hypot(x - ring[0], z - ring[1]) < RR + 0.4 || Math.hypot(x - pic[0], z - pic[1]) < 1.6 || nearBrook(x, z);
  scatterFlowers(g, (add) => { for (let i = 0, n = 0; i < 400 && n < 90; i++) { const a = r() * TAU, d = 3 + r() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d; if (busy(x, z) || (Math.abs(x - 2) < 1.4 && z > 2)) continue; add(X + x, z, cols[n % cols.length], r() < 0.3); n++; } });
  scatterGrass(g, (add) => { for (let i = 0; i < 700; i++) { const a = r() * TAU, d = 1 + r() * 16, x = Math.cos(a) * d, z = Math.sin(a) * d; if (busy(x, z, 0.2) || (Math.abs(x - 2) < 0.9 && z > 1)) continue; add(X + x, z); } });

  // ---- sunbeams slanting through the leaves (by day), fireflies (at night) ----
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beams = [];
  for (const [x, z, w] of [[-2.5, -2, 1.3], [2.6, 1.2, 1.0], [-0.4, 5.2, 0.8], [5.5, -1.5, 0.9], [-6.6, 4.4, 0.8]]) {
    const geo = new THREE.CylinderGeometry(w * 0.55, w, 12, 12, 1, true); geo.translate(0, 6, 0);
    const m = mesh(geo, beamM, X + x, 0, z, g, { cast: false, receive: false }); m.rotation.set(0.32, 0.7, -0.28); m.userData.noAO = true; m.renderOrder = 4; beams.push(m);
  }
  const FN = 46, fpos = new Float32Array(FN * 3), fseed = [];
  for (let i = 0; i < FN; i++) { fseed.push([(r() - 0.5) * 22, 0.4 + r() * 2.2, (r() - 0.5) * 20, r() * TAU, 0.3 + r() * 0.6]); }
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  const fmat = new THREE.PointsMaterial({ color: 0xfff0a0, size: 6, sizeAttenuation: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flies = new THREE.Points(fgeo, fmat); flies.frustumCulled = false; flies.userData.noAO = true; flies.position.x = X; g.add(flies);

  // ---- things to tap ----
  let dance = 0, shake = 0;
  const ringHit = mesh(cylGeo(RR + 0.3, RR + 0.3, 0.6, 16), HIT_MAT, X + ring[0], 0.3, ring[1], g, { cast: false, receive: false });
  addProp(ringHit, 'fairyRing', () => { dance = 4; AudioSys.sparkle && AudioSys.sparkle(); AudioSys.chime && AudioSys.chime(2); sayLine('narrator', pick(FOREST_LINES.fairies), 2); });
  addProp(oakG, 'hollowOak', () => { shake = 1; AudioSys.flutter && AudioSys.flutter(); FX.burst('star', FP(oak[0], 4.5, oak[1]), 10, { color: 0xc8955a }); FX.burst('sparkle', FP(oak[0], 1.0, oak[1] + 1.2), 8); });
  addProp(cotG, 'toadstool', () => { AudioSys.chime && AudioSys.chime(1); for (let i = 0; i < 4; i++) setTimeout(() => FX.burst('sparkle', cotG.position.clone().add(V3(0.6, 3.6 + i * 0.35, -0.2)), 5, { color: 0xffffff }), i * 220); });
  const brookHit = mesh(boxGeo(3, 0.6, 5), HIT_MAT, X - 10.6, 0.3, 4, g, { cast: false, receive: false });
  addProp(brookHit, 'brook', () => { AudioSys.splash && AudioSys.splash(); FX.burst('splash', FP(-10.6, 0.3, 4.5), 18); });
  // the arch on the castle's side is the way in, and the path home on this side is the way back
  const back = mesh(boxGeo(4, 0.5, 6), HIT_MAT, X + 3.6, 0.25, 17, g, { cast: false, receive: false });
  addProp(back, 'forestHome', () => View.go('castle'));

  // ---- the way in on the castle's side: a leafy arch over the west path, with a sign ----
  buildGate();

  // ---- where friends can go ----
  FOREST.hub = FP(0.6, 0, 1.4);
  FOREST.wander = [FP(-2.2, 0, -2.4), FP(3.2, 0, -1.6), FP(-1.4, 0, 4.4), FP(5.8, 0, 1.0), FP(-6.6, 0, -1.2), FP(1.0, 0, -6.2), FP(2.2, 0, 9.6), FP(-5.6, 0, 6.4)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('forest', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o, approach: o.approach && [X + o.approach[0], o.approach[1]] });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; sp(ring[0] + Math.cos(a) * 0.8, ring[1] + Math.sin(a) * 0.8, ring[0], ring[1], ['dance', 'magic', 'sing', 'prance']); }   // dancing in the fairy ring
  sp(pic[0] - 0.4, pic[1] + 0.1, pic[0] + 0.6, pic[1] - 0.4, ['eat', 'sit', 'tea', 'idle']);   // the picnic
  sp(pic[0] + 0.7, pic[1] + 0.6, pic[0] - 0.2, pic[1] - 0.2, ['eat', 'play', 'idle']);
  sp(log[0] + 0.2, log[1] - 0.9, log[0], log[1] - 3, ['sit', 'look', 'sing', 'read']);   // on the log (sitting in front of it)
  sp(oak[0] + 1.6, oak[1] + 2.2, oak[0], oak[1], ['look', 'magic', 'idle', 'read']);   // at the oak's little door
  sp(cot[0] - 1.2, cot[1] + 2.0, cot[0], cot[1], ['look', 'idle', 'play']);   // knocking at the toadstool
  sp(-8.4, 2.2, -10.4, 1.6, ['splash', 'drink', 'look', 'bathe']);   // by the brook
  sp(-0.6, -3.4, 0, -12, ['stargaze', 'look', 'sleep', 'nap']);   // lying in the grass, looking up through the leaves
  sp(4.6, 7.0, 3.6, 3.4, ['prance', 'play', 'eat', 'idle']);   // a patch of clover (good for Stardust and Mochi)

  onTick((t, dt) => {
    if (!g.visible) return;
    const night = Day.night || 0;
    beamM.opacity = 0.11 * (1 - night) * (0.8 + Math.sin(t * 0.6) * 0.2);
    for (const m of beams) m.visible = night < 0.9;
    for (const m of glowMats) m.emissiveIntensity = 0.1 + night * 2.4 + Math.sin(t * 1.7) * 0.05 * night;
    fmat.opacity = night * 0.95;
    if (night > 0.05) {
      for (let i = 0; i < FN; i++) { const [x, y, z, ph, sp2] = fseed[i]; fpos[i * 3] = x + Math.sin(t * sp2 + ph) * 1.2; fpos[i * 3 + 1] = y + Math.sin(t * sp2 * 1.7 + ph) * 0.35; fpos[i * 3 + 2] = z + Math.cos(t * sp2 * 0.8 + ph) * 1.2; }
      fgeo.attributes.position.needsUpdate = true;
    }
    if (dance > 0) {   // the fairies dance: sparkles whirl round the ring, the caps glow
      dance -= dt; capMat.emissiveIntensity = Math.min(1, dance) * 0.6;
      const a = t * 3.2;
      for (let k = 0; k < 3; k++) if (Math.random() < dt * 14) { const aa = a + k * TAU / 3; FX.burst('sparkle', FP(ring[0] + Math.cos(aa) * RR, 0.5 + Math.sin(t * 4 + k) * 0.3 + 0.4, ring[1] + Math.sin(aa) * RR), 1, { color: [0xffc8ec, 0xc8b4ff, 0xffe39a][k] }); }
    }
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); oakG.rotation.z = Math.sin(shake * 30) * 0.02 * shake; }
  });
}
const pick = (a) => a[(Math.random() * a.length) | 0];

// the way in on the castle's side (version 100): two giant old trees either side of the path at the forest's edge, their
// boughs meeting overhead in a leafy arch hung with lanterns, glowing toadstools at their roots and a signboard on a post
function buildGate() {
  const g = PLACES.castle.group, b = new Batch(), TK = treeKinds('near');
  b.push(GATE.x, 0, GATE.z, 0);
  const crown = paint(0x7fb069, { roughness: 0.85 }), crown2 = paint(0x65a05e, { roughness: 0.85 }), bark = paint(0x7a5232);   // (a warmer green than the woods behind, so the gate stands out)
  for (const [sx, s, ry] of [[-3.6, 3.4, 0.4], [3.8, 3.1, 2.2]]) for (const [geo, key, y] of TK[0]) b.add(geo, key === 'trunk' ? bark : crown, sx, y * s, 0.4, 0, ry, 0, s, s * 1.12, s);
  // the boughs: thick branches reaching in from each trunk, and leafy clumps all along the arch
  for (const s of [-1, 1]) b.add(cylGeo(0.22, 0.42, 3.6, 7), bark, s * 2.0, 5.0, 0.4, 0, 0, s * 1.05);
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI, x = Math.cos(a) * 3.5, y = 4.4 + Math.sin(a) * 2.4; b.add(bushGeo(), i % 2 ? crown2 : crown, x, y, 0.4 + (i % 3 - 1) * 0.4, 0, i, 0, 2.3, 1.9, 2.3); }
  // blossoms all along the arch, pink, cream and gold
  for (let i = 0; i < 14; i++) { const a = 0.15 + i / 13 * (Math.PI - 0.3), x = Math.cos(a) * 3.5, y = 4.4 + Math.sin(a) * 2.4 - 0.9; b.add(G.sphLo, paint([0xff9fc4, 0xfff6ea, 0xf6d24a][i % 3]), x, y, 1.45 + (i % 2) * 0.2, 0, 0, 0, 0.2, 0.2, 0.2); }
  // ivy down the trunks' inner sides, toadstools at their roots
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(bushGeo(), NATURE_MAT.leafDark, s * (2.75 - i * 0.05), 0.5 + i * 0.85, 0.9, 0, i, 0, 0.6, 0.7, 0.6);
  const capM = paint(C.red), stemM = paint(C.cream);
  for (const [x, z, s] of [[-2.4, 1.6, 0.55], [-2.9, 1.9, 0.38], [2.6, 1.7, 0.6], [3.1, 1.2, 0.4], [-1.8, 2.3, 0.3], [5.2, 1.8, 0.45], [-5.4, 1.4, 0.5]]) { b.add(STALK, stemM, x, s * 0.5, z, 0, 0, 0, s * 0.6, s, s * 0.6); b.add(CAP, capM, x, s * 0.95, z, 0, 0, 0, s * 0.95, s * 0.75, s * 0.95); }
  // the signpost
  b.add(cylGeo(0.09, 0.11, 2.6, 6), paint(C.woodDark), -2.0, 1.3, 2.9);
  b.build(g);
  const sign = mesh(new THREE.BoxGeometry(2.2, 0.48, 0.07), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('Bramblemoon Forest', { w: 512, h: 112, size: 44 }), roughness: 0.8 }), MAT.wood], GATE.x - 2.0, 2.35, GATE.z + 2.95, g);
  sign.rotation.y = 0.35; sign.castShadow = false;
  // lanterns hanging from the arch, lit at dusk
  const lampM = MAT.plain(0xffd27a, { emissive: 0xffb84d, emissiveIntensity: 0.3, roughness: 0.4 });
  for (const x of [-1.7, 0, 1.7]) {
    const y = 4.4 + Math.sin(Math.acos(x / 3.5)) * 2.4 - 1.5;
    mesh(cylGeo(0.012, 0.012, 1.0, 3), MAT.woodDark, GATE.x + x, y + 0.6, GATE.z + 0.4, g, { cast: false });
    mesh(G.sphLo, lampM, GATE.x + x, y, GATE.z + 0.4, g, { cast: false }).scale.set(0.3, 0.4, 0.3);
  }
  onTick(() => { lampM.emissiveIntensity = 0.3 + (Day.night || 0) * 2.2; });
  // (tapping the giant trees goes into the forest)
  const hit = mesh(boxGeo(10, 8, 3), HIT_MAT, GATE.x, 4, GATE.z + 0.4, g, { cast: false, receive: false });
  addProp(hit, 'forestGate', () => View.go('forest'));
}

export { FOREST, useKit };
