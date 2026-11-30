// The pony paddock (version 48, castle stage 2): on the east lawn inside the outer wall, beside the unicorn stable. An
// oval of sand inside a white post-and-rail fence with a wide gate at the south end, two little jumps with striped
// poles, a field shelter with hay at the north end, and outside the gate a water trough and a stack of hay bales.
// A joined place like the garden: friends walk to it round the south-east of the moat from the meadow. The fence is a
// ring of round posts on the open floor, so friends go in and out by the gate; every spot is in sight of the gate.
// Click a jump, the trough or the hay.
import * as THREE from 'three';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { PADDOCK_LINES } from '../content/lines.js';
import { Batch, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { textTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { scatterFlowers, scatterGrass } from '../engine/nature.js';

let FX, HIT_MAT, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, addProp, onTick, pickLine, sayLine, spot } = k); }

const RING = { x: 31, z: 1.6, rx: 4.4, rz: 9.6, gate: 0.36 };   // the fence's oval; the gate is the gap either side of its south tip
const PADDOCK = definePlace({
  id: 'paddock', name: 'Pony Paddock', floor: 0, key: 'p',
  joined: true, flatten: true, x: RING.x, z: RING.z,
  area: (x, z) => x > 24.2 && x < 39 && z > -16.5 && z < 19,
  button: { icon: 'horseshoe', label: 'Paddock', go: 'Go to the pony paddock', back: 'Go back to the castle', group: 'castle' },   // (for the Places sheet: version 93; inside the outer wall, so with the castle)
  narration: PADDOCK_LINES.narrator,
  overlay(mat) {
    const pa = new THREE.PlaneGeometry(12, 33); pa.rotateX(-Math.PI / 2);
    mesh(pa, mat, 31, 0.06, 1.5, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = PADDOCK_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildPaddock(); },
});
PADDOCK.camera = { home: [RING.x, 0, 3], zoom: 0.9, min: 18, max: 50, bounds: [25, 37, -14, 18] };
PADDOCK.labelAt = [RING.x, 4.2, -9];
// the way in: from the meadow in front of the drawbridge, round the south-east of the moat to the gate
PADDOCK.portal = { outside: V3(0, 0, 22), castleSide: [V3(6, 0, 24.2), V3(14, 0, 24.4), V3(21, 0, 22.4)], arrive: V3(25.6, 0, 17.6), placeSide: [V3(28.2, 0, 15.4), V3(RING.x, 0, 13.6), V3(RING.x, 0, 11.2)], foot: V3(RING.x, 0, 11.2) };   // (in through the middle of the gate)

const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.85, ...o })); return m.get(k); }; })();
const C = { rail: 0xfff3d6, sand: 0xead29c, sandRim: 0xd9bb80, red: 0xe2557a, teal: 0x2f8f8a, amber: 0xf2a93a, hay: 0xe6c36a, roof: 0x2f9aa8, water: 0x5fb3c4 };
const ringAt = (a, k = 1) => [RING.x + Math.cos(a) * RING.rx * k, RING.z + Math.sin(a) * RING.rz * k];
const inGate = (a) => { const d = Math.abs(((a - Math.PI / 2) % TAU + TAU + Math.PI) % TAU - Math.PI); return d < RING.gate; };

function buildPaddock() {
  const g = new THREE.Group(); scene.add(g); g.visible = true; PADDOCK.group = g;
  const b = new Batch(), r = mulberry32(5151);

  // ---- the sand, with a paler rim ----
  const sand = new THREE.CircleGeometry(1, 40); sand.rotateX(-Math.PI / 2);
  b.add(sand, paint(C.sandRim, { roughness: 1 }), RING.x, 0.012, RING.z, 0, 0, 0, RING.rx + 0.5, 1, RING.rz + 0.5);
  b.add(sand, paint(C.sand, { roughness: 1 }), RING.x, 0.018, RING.z, 0, 0, 0, RING.rx - 0.2, 1, RING.rz - 0.2);

  // ---- the fence: white posts round the oval with two rails, and the gate standing open ----
  const N = 34, rail = paint(C.rail);
  for (let i = 0; i < N; i++) {
    const a0 = i / N * TAU, a1 = (i + 1) / N * TAU;
    const [x0, z0] = ringAt(a0), [x1, z1] = ringAt(a1);
    if (inGate(a0)) continue;
    b.add(boxGeo(0.14, 1.05, 0.14), rail, x0, 0.52, z0);
    b.add(boxGeo(0.18, 0.06, 0.18), paint(C.red), x0, 1.07, z0);
    PADDOCK.posts.push([x0, z0, 0.75]);
    if (inGate(a1)) continue;
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
    for (const y of [0.5, 0.9]) b.add(boxGeo(0.06, 0.09, len), rail, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, ry, 0);
  }
  // the gate posts (taller, with gold knobs) and the gate itself swung open inwards
  const gl = ringAt(Math.PI / 2 + RING.gate), gr = ringAt(Math.PI / 2 - RING.gate);
  for (const [x, z] of [gl, gr]) { b.add(boxGeo(0.2, 1.4, 0.2), rail, x, 0.7, z); b.add(new THREE.IcosahedronGeometry(0.13, 1), MAT.gold, x, 1.5, z); PADDOCK.posts.push([x, z, 0.6]); }
  const gw = Math.hypot(gr[0] - gl[0], gr[1] - gl[1]) * 0.5;
  b.push(gr[0], 0, gr[1], Math.PI * 0.75);
  for (const y of [0.35, 0.65, 0.95]) b.add(boxGeo(0.05, 0.08, gw), rail, 0, y, -gw / 2 - 0.1);
  b.add(boxGeo(0.064, 0.08, Math.hypot(gw, 0.6)), rail, 0, 0.65, -gw / 2 - 0.1, Math.atan2(0.6, gw), 0, 0);
  b.pop();

  // ---- two little jumps: striped poles on stands ----
  const jumps = [];
  for (const [jz, col] of [[-1.2, C.red], [4.6, C.teal]]) {
    const jg = new THREE.Group(); jg.position.set(RING.x, 0, jz); g.add(jg);
    for (const sx of [-1.35, 1.35]) { mesh(boxGeo(0.14, 0.9, 0.14), paint(C.rail), sx, 0.45, 0, jg); mesh(boxGeo(0.5, 0.06, 0.3), paint(C.rail), sx, 0.03, 0, jg); }
    for (let k = 0; k < 6; k++) mesh(cylGeo(0.05, 0.05, 0.45, 8), paint(k % 2 ? C.rail : col), -1.125 + k * 0.45, 0.55, 0, jg).rotation.z = Math.PI / 2;
    for (let k = 0; k < 6; k++) mesh(cylGeo(0.045, 0.045, 0.45, 8), paint(k % 2 ? col : C.rail), -1.125 + k * 0.45, 0.25, 0, jg).rotation.z = Math.PI / 2;
    jumps.push({ jg, k: 0 });
    addProp(jg, 'jump', () => { jumps.find((j) => j.jg === jg).k = 1; AudioSys.boing && AudioSys.boing(); FX.burst('star', V3(RING.x, 1.1, jz), 12); });
  }

  // ---- the field shelter at the north end: three wooden walls, a sloping teal roof, hay inside ----
  const sx = RING.x, sz = -5.8, sw = 3.6, sd = 2.0, sh = 2.0;
  b.add(boxGeo(sw, sh, 0.14), MAT.wood, sx, sh / 2, sz - sd / 2);
  for (const s of [-1, 1]) b.add(boxGeo(0.14, sh, sd), MAT.wood, sx + s * sw / 2, sh / 2, sz);
  for (const s of [-1, 1]) b.add(boxGeo(0.16, sh + 0.3, 0.16), MAT.woodDark, sx + s * sw / 2, (sh + 0.3) / 2, sz + sd / 2);
  b.add(boxGeo(sw + 0.6, 0.12, sd + 0.8), MAT.roofBlue || paint(C.roof), sx, sh + 0.3, sz + 0.1, -0.16, 0, 0);
  b.add(boxGeo(sw - 0.4, 0.5, 0.8), paint(C.hay), sx, 0.25, sz - 0.4);
  b.add(boxGeo(1.2, 0.5, 0.25), MAT.woodDark, sx + 1.0, 1.0, sz - sd / 2 + 0.2);   // a hay rack
  for (let k = 0; k < 5; k++) b.add(new THREE.ConeGeometry(0.08, 0.3, 4), paint(C.hay), sx + 0.6 + k * 0.2, 1.3, sz - sd / 2 + 0.22, 0, 0, (k - 2) * 0.2);
  // a rosette and a horseshoe over the door
  b.add(cylGeo(0.2, 0.2, 0.03, 12), paint(C.red), sx, sh - 0.15, sz + sd / 2 + 0.03, Math.PI / 2, 0, 0);
  b.add(cylGeo(0.1, 0.1, 0.04, 10), MAT.gold, sx, sh - 0.15, sz + sd / 2 + 0.05, Math.PI / 2, 0, 0);
  PADDOCK.posts.push([sx - 0.9, sz - 0.2, 1.25], [sx + 0.9, sz - 0.2, 1.25]);

  // ---- outside the gate: a water trough and a stack of hay bales ----
  const tx = 27.0, tz = 12.4;
  b.push(tx, 0, tz, 0.5);   // an open wooden trough on two legs
  b.add(boxGeo(1.56, 0.08, 0.66), MAT.woodDark, 0, 0.18, 0);
  for (const s of [-1, 1]) { b.add(boxGeo(1.6, 0.36, 0.08), MAT.woodDark, 0, 0.36, s * 0.31); b.add(boxGeo(0.082, 0.364, 0.69), MAT.woodDark, s * 0.761, 0.362, 0); b.add(boxGeo(0.12, 0.2, 0.6), MAT.wood, s * 0.6, 0.08, 0); }
  b.pop();
  const water = new THREE.PlaneGeometry(1.4, 0.5); water.rotateX(-Math.PI / 2);
  const wm = mesh(water, paint(C.water, { roughness: 0.2, metalness: 0.1 }), tx, 0.44, tz, g, { cast: false }); wm.rotation.y = 0.5; wm.userData.noAO = true;
  PADDOCK.posts.push([tx, tz, 1.0]);
  const trough = mesh(boxGeo(1.8, 0.8, 1.0), HIT_MAT, tx, 0.4, tz, g, { cast: false, receive: false }); trough.rotation.y = 0.5;
  addProp(trough, 'trough', () => { AudioSys.splash && AudioSys.splash(); FX.burst('splash', V3(tx, 0.6, tz), 10); });
  const hx = 34.6, hz = 12.6, bales = new THREE.Group(); g.add(bales);
  const bale = (x, y, z, ry) => { b.add(boxGeo(1.1, 0.5, 0.6), paint(C.hay), x, y, z, 0, ry, 0); for (const dx of [-0.3, 0.3]) b.add(boxGeo(0.03, 0.52, 0.62), paint(0xc89a48), x + Math.cos(ry) * dx, y, z - Math.sin(ry) * dx, 0, ry, 0); };
  bale(hx - 0.3, 0.25, hz, 0.2); bale(hx + 0.6, 0.25, hz + 0.3, -0.1); bale(hx + 0.15, 0.75, hz + 0.15, 0.05);
  PADDOCK.posts.push([hx + 0.15, hz + 0.15, 1.2]);
  const hayHit = mesh(boxGeo(2.2, 1.1, 1.4), HIT_MAT, hx + 0.15, 0.55, hz + 0.15, g, { cast: false, receive: false });
  addProp(hayHit, 'hay', () => { AudioSys.rustle && AudioSys.rustle(); FX.burst('crumb', V3(hx, 1.1, hz), 12); });

  // ---- a signpost at the way in ----
  b.add(boxGeo(0.12, 1.6, 0.12), MAT.woodDark, 26.8, 0.8, 16.0);
  const sign = mesh(new THREE.BoxGeometry(1.6, 0.42, 0.06), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('Pony Paddock', { w: 512, h: 128, size: 54 }), roughness: 0.8 }), MAT.wood], 26.8, 1.45, 16.0, g);
  sign.rotation.y = Math.PI / 4;
  b.build(g);

  // ---- flowers by the fence and grass outside it ----
  const cols = [0xf2b8a2, 0xf6d24a, 0xfff6ea, 0xc8a8ff, 0xe8857a, 0xff9fc4];
  scatterFlowers(g, (add) => { for (let i = 0; i < 40; i++) { const a = r() * TAU; if (inGate(a) || Math.abs(a - Math.PI * 1.5) < 0.5) continue; const [x, z] = ringAt(a, 1.12 + r() * 0.06); add(x, z, cols[i % cols.length], r() < 0.3); } });
  scatterGrass(g, (add) => { for (let i = 0; i < 260; i++) { const x = 24.5 + r() * 12.5, z = -15 + r() * 33, q = ((x - RING.x) / RING.rx) ** 2 + ((z - RING.z) / RING.rz) ** 2; if (q < 1.25 || PADDOCK.posts.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr)) continue; add(x, z); } });

  // ---- where friends can go: inside the ring (all in sight of the gate) and just outside it ----
  PADDOCK.hub = V3(RING.x, 0, 9.2);
  PADDOCK.wander = [V3(RING.x, 0, 1.6), V3(29.6, 0, 6.6), V3(32.4, 0, 6.6), V3(29.8, 0, -3.0), V3(32.2, 0, -3.0), V3(30.4, 0, 13.4), V3(32.6, 0, 14.4)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('paddock', x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(RING.x, 1.6, RING.x, -1.2, ['prance', 'dance', 'play', 'idle']);        // between the jumps
  sp(29.4, 7.2, RING.x, 4.6, ['prance', 'dance', 'play']);
  sp(32.6, 7.2, RING.x, 4.6, ['prance', 'look', 'play']);
  sp(29.6, -3.2, RING.x, -1.2, ['prance', 'idle', 'look']);
  sp(RING.x, -3.9, RING.x, sz, ['eat', 'nap', 'idle', 'brush']);             // at the shelter's hay
  sp(32.6, -3.4, sx + 1.0, sz - 0.8, ['brush', 'eat', 'look']);
  sp(28.2, 13.3, tx, tz, ['drink', 'look', 'idle']);                         // at the trough
  sp(33.4, 13.9, hx, hz, ['eat', 'brush', 'look']);                          // by the hay
  sp(RING.x, 12.4, RING.x, 4.6, ['look', 'sing', 'dance', 'idle']);          // watching from the gate

  onTick((t, dt) => {
    for (const j of jumps) if (j.k > 0) { j.k = Math.max(0, j.k - dt * 1.5); j.jg.position.y = Math.abs(Math.sin(j.k * Math.PI * 2)) * 0.15 * j.k; }
  });
}

export { PADDOCK, useKit };
