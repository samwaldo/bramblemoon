// The Sea Cliffs (version 127; docs/roadmap.md, "new corners of the map": "the Bramble Road south... to a windmill hill
// and the sea cliffs; a lighthouse"). Down the village's south lane, past a signpost, the land ends in a grassy headland
// high over the sea, on its own plot under the castle's sky and time of day. A red and white lighthouse stands near the
// edge, and friends climb the stair that winds up round its outside to a little balcony under the lamp; at evening and
// at night its lamp turns and sweeps the sea (tap it and it flashes and hoots). A windmill turns on a grassy hill, with a
// path up to it (tap it and its sails whirl). Along the edge a white fence keeps everyone safe, with a bench and a
// telescope looking out to sea; gulls wheel overhead (tap one), the waves foam at the foot of the cliffs, and boats sail
// past far out. Its parent is the village, so friends walk down the road, through the square and out along the lane.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { CLIFF_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { canvasTex, textTex } from '../engine/textures.js';
import { NATURE_MAT, bushGeo, scatterFlowers, scatterGrass, treeKinds } from '../engine/nature.js';
import { islandR, storyWater } from '../engine/water.js';
import { climbing } from '../engine/climb.js';

let Day, FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ Day, FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const VIL = { x: 52, z: 69.5 };   // the village's middle (src/places/village.js; joined to the castle's ground)
const GATE = { x: VIL.x + 0.5, z: VIL.z + 23.5 };   // the signpost at the end of its south lane
const CLIFFS = definePlace({
  id: 'cliffs', name: 'The Sea Cliffs', parent: 'village', floor: 0, key: 'y', x: 1500,   // (its own plot at the end, so no other place moves)
  button: { icon: 'lighthouse', label: 'Sea Cliffs', go: 'Go down the lane to the sea cliffs', back: 'Go back to the village' },
  music: { bpm: 80, per: 8, root: 62, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'flute', arp: 'harp', dens: 0.45 },
  narration: CLIFF_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - GATE.x, z - GATE.z) < 1.4,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.4, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, GATE.x, 0.07, GATE.z, PLACES.village.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(11, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, -2, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = CLIFF_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildCliffs(); },
});
CLIFFS.camera = { home: [CLIFFS.x + 0.5, 0, -0.5], zoom: 0.82, min: 18, max: 46, bounds: [CLIFFS.x - 13, CLIFFS.x + 13, -12, 9] };
CLIFFS.labelAt = [CLIFFS.x, 8.5, -9];
CLIFFS.doorLabel = [GATE.x, 4.6, GATE.z];
const CP = (lx, y, lz) => V3(CLIFFS.x + lx, y, lz);
// the way in: from the village square down its south lane to the signpost, and onto the headland from the north
CLIFFS.portal = { outside: V3(VIL.x + 0.3, 0, VIL.z + 13.5), castleSide: [V3(VIL.x + 0.4, 0, VIL.z + 19), V3(GATE.x, 0, GATE.z)], arrive: CP(0, 0, -11), placeSide: [CP(0, 0, -8.5)], foot: CP(0, 0, -8.5) };

// the land: a headland whose south and east edges are the cliff tops (the sea's shader finds the same coast)
const COAST = { r: 17.2, waves: [[1.3, 3, 0.4], [0.8, 5, 1.7], [0.5, 7, 2.9], [0.3, 11, 0.2]] };
const MID = { x: 0, z: -13.5 };   // the middle the coast is measured from
const DROP = 5.6;                 // how far down the sea is
// the lighthouse, and the stair that winds up round it to a balcony under the lamp
const LH = { x: 6.6, z: 0.6, r: 1.15, H: 6.4 };
const STAIR_R = LH.r + 0.85, A0 = Math.PI * 0.95, TURN = 0.86;
const stairAt = (t) => { const a = A0 - t * TURN * TAU; return [LH.x + Math.cos(a) * STAIR_R, LH.z + Math.sin(a) * STAIR_R, t * LH.H, a]; };
const LANDING = (() => { const [x, z, , a] = stairAt(1); return { x: x + Math.cos(a) * 0.15, z: z + Math.sin(a) * 0.15, r: 0.75, a }; })();
// the windmill on its hill, and the path up
const WM = { x: -6.8, z: -5.2, r: 2.4, y: 1.7 };
const WMUP = [[-2.6, -2.2, 0], [-3.6, -3.0, 0.6], [-4.4, -3.7, 1.25], [-4.9, -4.1, 1.7]];
climbing(CLIFFS, [
  { path: [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1].map((t) => { const [x, z, y] = stairAt(t); return CP(x, y, z); }), top: { x: CLIFFS.x + LANDING.x, z: LANDING.z, r: LANDING.r, y: LH.H }, width: 0.9 },
  { path: WMUP.map(([x, z, y]) => CP(x, y, z)), top: { x: CLIFFS.x + WM.x, z: WM.z, r: WM.r, y: WM.y }, width: 1.3 },
]);

const C = { grass: 0x9fd18a, rock: 0xe2cfa8, rock2: 0xc8a8b8, white: 0xfff8ee, red: 0xe2554a, gold: 0xf2c14e, teal: 0x2f8f8a, sail: 0xfff3d6, wood: 0x9a6a4a };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.8, ...o })); return m.get(k); }; })();
// the cliff face: bands of cream, ochre and lilac rock with cracks, like a layered cake
const strataTex = () => canvasTex(512, 512, (g, w, h) => {
  const r = mulberry32(2727), bands = ['#efe0bf', '#e2c79a', '#d8b8c4', '#f2e6cc', '#cfae8c', '#e8d2b2'];
  let y = 0, i = 0; while (y < h) { const bh = 26 + r() * 46; g.fillStyle = bands[i++ % bands.length]; g.fillRect(0, y, w, bh + 1); g.fillStyle = 'rgba(90,60,70,0.25)'; g.fillRect(0, y + bh - 3, w, 3); y += bh; }
  g.strokeStyle = 'rgba(90,60,70,0.35)'; g.lineWidth = 2; for (let k = 0; k < 40; k++) { const x = r() * w, yy = r() * h; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - 0.5) * 20, yy + 20 + r() * 40); g.stroke(); }
});

function buildCliffs() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; CLIFFS.group = g;
  const X = CLIFFS.x, b = new Batch(), r = mulberry32(2626), posts = CLIFFS.posts;
  b.push(X, 0, 0);

  // ---- the sea far below, and the headland: grass on top of a layered cliff ----
  const sea = new THREE.CircleGeometry(80, 48); sea.rotateX(-Math.PI / 2);
  const seaM = storyWater({ deep: 0x1f7fa8, shallow: 0x7fd0d0, blob: { x: X + MID.x, z: MID.z, r: COAST.r + 0.5, waves: COAST.waves }, bank: 0.5, fade: 12, wobble: 0.5, flow: [0.05, 0.12] });
  const seaMesh = mesh(sea, seaM, X, -DROP, 0, g, { cast: false }); seaMesh.userData.noAO = true; seaMesh.userData.keep = true;
  const coast = (inset, n = 120) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = islandR(COAST, a) - inset; pts.push(new THREE.Vector2(MID.x + Math.cos(a) * rr, -(MID.z + Math.sin(a) * rr))); } return new THREE.Shape(pts); };
  { const land = new THREE.ExtrudeGeometry(coast(0), { depth: DROP + 0.4, bevelEnabled: false, curveSegments: 4 }); land.rotateX(-Math.PI / 2); land.translate(0, -DROP - 0.4, 0);
    const strata = strataTex(); strata.repeat.set(0.25, 0.25);
    const lm = new THREE.Mesh(land, [paint(C.grass, { roughness: 0.95 }), MAT.plain(0xffffff, { map: strata, roughness: 0.95 })]); lm.position.x = X; lm.receiveShadow = true; lm.castShadow = false; g.add(lm); }
  { const top = new THREE.ShapeGeometry(coast(0.02), 4); top.rotateX(-Math.PI / 2); const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.12, uv.getY(i) * 0.12);
    const tm = new THREE.Mesh(top, MAT.grass); tm.position.set(X, 0.004, 0); tm.receiveShadow = true; g.add(tm); }
  // rocks tumbled in the surf at the foot of the cliffs, and sea stacks
  for (let k = 0; k < 26; k++) { const a = -0.2 + r() * 3.6, d = islandR(COAST, a) + 0.4 + r() * 2.2, s = 0.7 + r() * 1.4; b.add(G.dodec, paint(r() < 0.5 ? C.rock : C.rock2, { flatShading: true }), MID.x + Math.cos(a) * d, -DROP + s * 0.3, MID.z + Math.sin(a) * d, r(), r() * 6, 0, s, s * 0.8, s); }
  for (const [x, z, s] of [[16, 9, 1.3], [-11, 14, 1.0], [21, 2, 0.9]]) { b.add(G.dodec, paint(C.rock, { flatShading: true }), x, -DROP + s * 2, z, 0, x, 0, s * 1.6, s * 4, s * 1.4); b.add(G.sphLo, paint(C.grass), x, -DROP + s * 4.6, z, 0, 0, 0, s * 1.2, s * 0.4, s); }

  // ---- the fence along the edge, a bench and a telescope looking out to sea ----
  { const fence = paint(C.white, { roughness: 0.7 });
    for (let a = -0.35, i = 0; a < Math.PI + 0.35; a += 0.085, i++) {
      const rr = islandR(COAST, a) - 1.1, x = MID.x + Math.cos(a) * rr, z = MID.z + Math.sin(a) * rr; if (z < -12) continue;
      b.add(boxGeo(0.1, 0.9, 0.1), fence, x, 0.45, z);
      const a2 = a + 0.085, r2 = islandR(COAST, a2) - 1.1, x2 = MID.x + Math.cos(a2) * r2, z2 = MID.z + Math.sin(a2) * r2, len = Math.hypot(x2 - x, z2 - z), ry = Math.atan2(x2 - x, z2 - z);
      for (const y of [0.42, 0.78]) b.add(boxGeo(0.06, 0.07, len + 0.04), fence, (x + x2) / 2, y + (i % 2) * 0.004, (z + z2) / 2, 0, ry, 0);
    } }
  const BENCH = { x: -1.6, z: 2.6 };
  b.push(BENCH.x, 0, BENCH.z, 0);
  b.add(boxGeo(1.5, 0.09, 0.45), MAT.wood, 0, 0.45, 0); b.add(boxGeo(1.5, 0.4, 0.07), MAT.wood, 0, 0.72, -0.22);
  for (const s of [-1, 1]) b.add(boxGeo(0.09, 0.45, 0.42), MAT.woodDark || MAT.wood, s * 0.62, 0.22, 0);
  b.pop();
  const TEL = { x: 2.2, z: 3.2 };
  b.add(cylGeo(0.05, 0.08, 1.1, 6), MAT.iron, TEL.x, 0.55, TEL.z); b.add(cylGeo(0.08, 0.11, 0.7, 10), paint(C.gold, { metalness: 0.5, roughness: 0.35 }), TEL.x, 1.2, TEL.z + 0.15, 1.1, 0, 0);
  posts.push([X + TEL.x, TEL.z, 0.35], [X + BENCH.x, BENCH.z, 0.6]);

  // ---- the lighthouse: red and white bands, a gallery, a glass lamp room and a red cap; a stair winds up outside ----
  for (let k = 0; k < 5; k++) { const y0 = k * LH.H / 5, rr0 = LH.r + 0.18 - k * 0.04, rr1 = rr0 - 0.04; b.add(cylGeo(rr1, rr0, LH.H / 5 + 0.002, 18), paint(k % 2 ? C.red : C.white, { roughness: 0.6 }), LH.x, y0 + LH.H / 10, LH.z); }
  b.add(cylGeo(LH.r + 0.55, LH.r + 0.55, 0.14, 20), paint(0x3a3a48), LH.x, LH.H + 0.02, LH.z);
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; b.add(cylGeo(0.025, 0.025, 0.6, 4), MAT.iron, LH.x + Math.cos(a) * (LH.r + 0.5), LH.H + 0.38, LH.z + Math.sin(a) * (LH.r + 0.5)); }
  { const ring = new THREE.TorusGeometry(LH.r + 0.5, 0.03, 4, 28); ring.rotateX(Math.PI / 2); b.add(ring, MAT.iron, LH.x, LH.H + 0.68, LH.z); }
  b.add(cylGeo(LH.r * 0.75, LH.r * 0.75, 0.15, 14), paint(0x3a3a48), LH.x, LH.H + 1.8, LH.z);
  b.add(new THREE.ConeGeometry(LH.r * 0.85, 1.1, 14), paint(C.red, { roughness: 0.5 }), LH.x, LH.H + 2.4, LH.z); b.add(G.sphLo, MAT.gold, LH.x, LH.H + 3.0, LH.z, 0, 0, 0, 0.14, 0.14, 0.14);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add(cylGeo(0.035, 0.035, 1.6, 4), paint(0x3a3a48), LH.x + Math.cos(a) * LH.r * 0.72, LH.H + 0.95, LH.z + Math.sin(a) * LH.r * 0.72); }
  b.add(boxGeo(0.8, 1.4, 0.12), paint(C.teal), LH.x + Math.cos(Math.PI * 0.6) * (LH.r + 0.1), 0.7, LH.z + Math.sin(Math.PI * 0.6) * (LH.r + 0.1), 0, Math.PI / 2 - Math.PI * 0.6, 0);   // the door, facing the path
  // the stair: a slab every little rise on an iron bracket, a rail on the outside
  { const n = 34; for (let i = 0; i <= n; i++) {
      const t = i / n, [x, z, y, a] = stairAt(t);
      b.add(boxGeo(0.95, 0.09, 0.55), paint(i % 2 ? 0xe8dcc8 : 0xdccfb8, { roughness: 0.8 }), x, Math.max(0.05, y) - 0.05, z, 0, -a, 0);
      if (y > 0.3) b.add(boxGeo(0.06, 0.06, 0.5), MAT.iron, LH.x + Math.cos(a) * (LH.r + 0.3), y - 0.14, LH.z + Math.sin(a) * (LH.r + 0.3), 0, -a + Math.PI / 2, 0);
      if (i % 2 === 0) b.add(cylGeo(0.022, 0.022, 0.8, 4), MAT.iron, LH.x + Math.cos(a) * (STAIR_R + 0.42), y + 0.4, LH.z + Math.sin(a) * (STAIR_R + 0.42));
    }
    b.add(cylGeo(LANDING.r, LANDING.r, 0.12, 14), paint(0xe8dcc8), LANDING.x, LH.H - 0.06, LANDING.z);
    for (let k = 0; k < 8; k++) { const a = LANDING.a - 1.4 + k * 0.4; b.add(cylGeo(0.022, 0.022, 0.75, 4), MAT.iron, LANDING.x + Math.cos(a) * (LANDING.r - 0.05), LH.H + 0.38, LANDING.z + Math.sin(a) * (LANDING.r - 0.05)); } }
  posts.push([X + LH.x, LH.z, STAIR_R + 0.55]);
  // the lamp: glows at evening and night, and its beam sweeps round the sea
  const lampM = MAT.plain(0xfff2b0, { emissive: 0xffd36b, emissiveIntensity: 0.4 });
  const lamp = mesh(G.sph, lampM, X + LH.x, LH.H + 0.95, LH.z, g, { cast: false }); lamp.scale.setScalar(0.42);
  const beamGeo = new THREE.ConeGeometry(1.2, 14, 16, 1, true); beamGeo.translate(0, -7, 0); beamGeo.rotateZ(Math.PI / 2);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beam = mesh(beamGeo, beamM, X + LH.x, LH.H + 0.95, LH.z, g, { cast: false, receive: false }); beam.userData.noAO = true; beam.userData.keep = true;
  let flash = 0;
  const lampHit = mesh(cylGeo(1.2, 1.2, 2.6, 8), HIT_MAT, X + LH.x, LH.H + 1.4, LH.z, g, { cast: false, receive: false });
  addProp(lampHit, 'lighthouse', () => { flash = 2.2; AudioSys.bell && AudioSys.bell(196, 0, 0.25, 2.4); AudioSys.bell && AudioSys.bell(147, 0.5, 0.25, 2.4); FX.burst('star', CP(LH.x, LH.H + 1.2, LH.z), 20, { color: 0xfff2b0 }); sayLine('narrator', pickLine('narrator', CLIFF_LINES.lamp), 2); });

  // ---- the windmill on its hill: a grassy mound, a white tower with a teal cap, four sails ----
  { const hill = new THREE.CylinderGeometry(WM.r + 0.1, WM.r + 1.6, WM.y, 22, 2); b.add(hill, paint(C.grass, { roughness: 0.95 }), WM.x, WM.y / 2 - 0.02, WM.z);
    const cap = new THREE.CircleGeometry(WM.r + 0.08, 22); cap.rotateX(-Math.PI / 2); b.add(cap, MAT.grass, WM.x, WM.y + 0.004, WM.z);
    for (let i = 0; i < WMUP.length - 1; i++) { const [x0, z0, y0] = WMUP[i], [x1, z1, y1] = WMUP[i + 1], n = Math.max(1, Math.round((y1 - y0) / 0.22)), len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      for (let s = 0; s < n; s++) { const t = (s + 1) / n, y = y0 + (y1 - y0) * t; b.add(boxGeo(1.3 + (s % 2) * 0.03, y, len / n + 0.03), paint(s % 2 ? 0xd8c8a8 : 0xe8dcc0), x0 + (x1 - x0) * t, y / 2, z0 + (z1 - z0) * t, 0, ry, 0); } }
    b.add(cylGeo(0.9, 1.25, 3.0, 14), paint(C.white, { roughness: 0.7 }), WM.x - 0.4, WM.y + 1.5, WM.z - 0.5);
    b.add(new THREE.ConeGeometry(1.15, 1.1, 14), paint(C.teal), WM.x - 0.4, WM.y + 3.55, WM.z - 0.5);
    b.add(boxGeo(0.55, 0.95, 0.08), paint(C.wood), WM.x - 0.4 + 0.75, WM.y + 0.48, WM.z - 0.5 + 0.9, 0, 0.7, 0);
    for (let k = 0; k < 10; k++) { const a = r() * TAU, d = 1.4 + r() * 0.7; b.add(G.sphLo, paint([0xff8fb8, 0xffd27a, 0xffffff, 0xc8a8ff][k % 4]), WM.x + Math.cos(a) * d, WM.y + 0.08, WM.z + Math.sin(a) * d, 0, 0, 0, 0.12, 0.08, 0.12); } }
  posts.push([X + WM.x, WM.z, WM.r + 1.5]);
  const sails = new THREE.Group(); sails.position.set(X + WM.x - 0.4 + 0.7, WM.y + 2.6, WM.z - 0.5 + 0.85); sails.rotation.y = 0.7; g.add(sails);
  { const sb = new Batch(); sb.add(cylGeo(0.1, 0.1, 0.3, 8), paint(C.wood), 0, 0, 0, Math.PI / 2, 0, 0);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; sb.push(0, 0, 0.12); sb.add(boxGeo(0.08, 2.3, 0.05), paint(C.wood), Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0, 0, 0, -a); sb.add(boxGeo(0.55, 1.7, 0.03), paint(k % 2 ? C.sail : 0xffe0ec), Math.sin(a) * 1.3 + Math.cos(a) * 0.3, Math.cos(a) * 1.3 - Math.sin(a) * 0.3, 0.02, 0, 0, -a); sb.pop(); }
    sb.build(sails, { cast: false }); }
  let whirl = 0;
  const millHit = mesh(cylGeo(1.6, 1.6, 4.2, 8), HIT_MAT, X + WM.x - 0.4, WM.y + 2.1, WM.z - 0.5, g, { cast: false, receive: false });
  addProp(millHit, 'windmill', () => { whirl = 4; AudioSys.whoosh && AudioSys.whoosh(); FX.burst('sparkle', CP(WM.x, WM.y + 3, WM.z), 14, { color: 0xffffff }); sayLine('narrator', pickLine('narrator', CLIFF_LINES.mill), 2); });

  // ---- the signpost and a gate of driftwood at the end of the village's south lane (the way in) ----
  { const vg = new THREE.Group(); vg.userData.keep = true; PLACES.village.group.add(vg); const vb = new Batch();
    vb.add(cylGeo(0.09, 0.1, 2.4, 6), MAT.wood, GATE.x - 1.5, 1.2, GATE.z); vb.add(boxGeo(1.4, 0.36, 0.06), MAT.wood, GATE.x - 0.9, 2.0, GATE.z, 0, 0, 0.08);
    for (const s of [-1, 1]) { vb.add(cylGeo(0.13, 0.16, 2.9, 7), paint(0xc8b49a), GATE.x + s * 1.1, 1.45, GATE.z, 0, 0, s * 0.05); vb.add(G.sphLo, paint(0xfff3d6), GATE.x + s * 1.1, 2.95, GATE.z, 0, 0, 0, 0.2, 0.2, 0.2); }
    const arch = new THREE.TorusGeometry(1.1, 0.08, 5, 18, Math.PI); vb.add(arch, paint(0xc8b49a), GATE.x, 2.85, GATE.z);
    for (let k = 0; k < 7; k++) { const a = Math.PI * (0.1 + k * 0.13); vb.add(G.sphLo, paint([0xffffff, 0xffd0e6, 0x8fd0ff][k % 3]), GATE.x + Math.cos(a) * 1.1, 2.85 + Math.sin(a) * 1.1, GATE.z + 0.05, 0, 0, 0, 0.13, 0.1, 0.06); }
    vb.build(vg);
    const sign = mesh(new THREE.PlaneGeometry(1.3, 0.32), MAT.plain(0xffffff, { map: textTex('To the Sea Cliffs', { w: 512, h: 128, size: 52, bg: '#2f8f8a', fg: '#fff3d6', border: '#1f5f5c' }), roughness: 0.8 }), GATE.x - 0.9, 2.0, GATE.z + 0.04, vg, { cast: false }); sign.rotation.z = 0.08; }

  // ---- grass, flowers, a few wind-bent trees, the path from the way in ----
  const busy = (x, z, m = 0) => posts.some(([px, pz, pr]) => Math.hypot(X + x - px, z - pz) < pr + m) || Math.hypot(x - LH.x, z - LH.z) < STAIR_R + 0.8;
  const inLand = (x, z, m) => Math.hypot(x - MID.x, z - MID.z) < islandR(COAST, Math.atan2(z - MID.z, x - MID.x)) - m;
  { const path = paint(0xe8d8b0, { roughness: 1 });
    for (const [x0, z0, x1, z1] of [[0, -12, 0.2, -4], [0.2, -4, 4.4, 0.2], [0.2, -4, -2.4, -2.4]]) { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.9), ry = Math.atan2(x1 - x0, z1 - z0); for (let s = 0; s < n; s++) { const t = (s + 0.5) / n; b.add(new THREE.CircleGeometry(0.42 + (s % 3) * 0.06, 8).rotateX(-Math.PI / 2), path, x0 + (x1 - x0) * t + (s % 2 ? 0.3 : -0.3), 0.012 + (s % 4) * 0.002, z0 + (z1 - z0) * t, 0, ry + s, 0); } } }
  for (let k = 0, n = 0; k < 200 && n < 7; k++) { const x = -12 + r() * 24, z = -11 + r() * 6; if (busy(x, z, 2.5) || Math.abs(x) < 2.5) continue; const s = 0.9 + r() * 0.4; for (const [geo, key, y] of treeKinds('near')[n % 2]) b.add(geo, NATURE_MAT[key], x, y * s, z, 0, r() * 6, 0, s * 1.1, s * 0.85, s); posts.push([X + x, z, 0.7]); n++; }
  for (let k = 0; k < 24; k++) { const x = -11 + r() * 22, z = -9 + r() * 15; if (busy(x, z, 0.6) || !inLand(x, z, 2)) continue; b.add(bushGeo(), NATURE_MAT.leaf, x, 0.25, z, 0, r() * 6, 0, 0.5, 0.45, 0.5); }
  scatterFlowers(g, (add) => { for (let i = 0; i < 260; i++) { const x = -12 + r() * 24, z = -11 + r() * 17; if (busy(x, z, 0.3) || !inLand(x, z, 1.6)) continue; add(X + x, z); } });
  scatterGrass(g, (add) => { for (let i = 0; i < 480; i++) { const x = -12 + r() * 24, z = -11 + r() * 17; if (busy(x, z, 0.2) || !inLand(x, z, 1.3)) continue; add(X + x, z); } });
  // boats sailing far out
  const boats = [];
  for (let i = 0; i < 3; i++) { const bg = new THREE.Group(); g.add(bg); const bb = new Batch();
    bb.add(boxGeo(1.6, 0.4, 0.6), paint([C.red, C.teal, C.gold][i]), 0, 0.2, 0); bb.add(cylGeo(0.04, 0.04, 2.0, 4), paint(C.wood), 0, 1.3, 0);
    const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0.05, 0.5, 0, 0.05, 2.2, 0, 1.0, 0.5, 0], 3)); sail.computeVertexNormals(); bb.add(sail, paint(C.white, { side: THREE.DoubleSide }), 0, 0, 0);
    bb.build(bg, { cast: false }); boats.push({ bg, a: i * 2.1, d: 30 + i * 6, sp: 0.02 + i * 0.006 }); }
  // gulls wheeling overhead
  const gullGeo = new THREE.BufferGeometry(); gullGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.45, 0.15, -0.08, -0.1, 0, 0.06, 0, 0, 0, 0.1, 0, 0.06, 0.45, 0.15, -0.08], 3)); gullGeo.computeVertexNormals();
  const gullM = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), gulls = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(gullGeo, gullM); m.scale.setScalar(1.4); g.add(m); gulls.push({ m, a: i * 1.3, r: 6 + i * 1.6, h: 7 + (i % 3) * 1.3, sp: 0.25 + (i % 2) * 0.12, cx: 4 - i, cz: 4 + (i % 3) }); }
  const gullHit = mesh(new THREE.SphereGeometry(5, 8, 6), HIT_MAT, X + 2, 8.5, 5, g, { cast: false, receive: false });
  addProp(gullHit, 'gulls', () => { for (const q of gulls) q.sp *= 2.5; setTimeout(() => { for (const q of gulls) q.sp /= 2.5; }, 2500); AudioSys.pop && AudioSys.pop(); sayLine('narrator', pickLine('narrator', CLIFF_LINES.gulls), 2); });

  b.pop(); b.build(g);

  // ---- where friends can go ----
  CLIFFS.hub = CP(0.4, 0, -3.2);
  CLIFFS.wander = [CP(-3, 0, -6), CP(3.5, 0, -5), CP(-4.6, 0, 0.8), CP(4.2, 0, -1.6), CP(0, 0, 0.6), CP(-8.4, 0, -1.2), CP(8.6, 0, -4.4)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('cliffs', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  spot('cliffs', X + BENCH.x, BENCH.z, { face: 0, y: 0.45, verbs: ['sit', 'nap', 'look'], sp: 'h', approach: [X + BENCH.x, BENCH.z - 0.8], hop: 0.25, pose: 'bench' });   // on the bench, looking out to sea
  sp(TEL.x - 0.1, TEL.z - 0.7, TEL.x, TEL.z + 2, ['look', 'stargaze']);   // at the telescope
  sp(LANDING.x + Math.cos(LANDING.a) * 0.2, LANDING.z + Math.sin(LANDING.a) * 0.2, LANDING.x + Math.cos(LANDING.a) * 3, LANDING.z + Math.sin(LANDING.a) * 3, ['look', 'stargaze', 'sing']);   // up on the lighthouse's balcony
  sp(WM.x + 1.5, WM.z + 1.2, WM.x + 6, WM.z + 6, ['look', 'dance', 'sing']);   // on the windmill's hill
  sp(WM.x + 0.3, WM.z + 1.9, 0, 4, ['sit', 'look', 'nap']);
  sp(-4.6, 0.8, -4, 6, ['play', 'prance', 'dance']);                          // the meadow by the edge, for running about
  sp(3.4, -3.2, 3, 2, ['play', 'prance', 'eat']);
  sp(-0.6, -1.0, 0, 4, ['look', 'idle', 'magic']);

  // ---- every frame: the lamp at night, its beam, the sails, the boats and the gulls ----
  onTick((t, dt) => {
    if (!g.visible) return;
    const night = Day.night || 0; flash = Math.max(0, flash - dt);
    lampM.emissiveIntensity = 0.4 + night * 1.6 + flash * 1.2;
    beam.rotation.y = t * 0.6; beamM.opacity = Math.min(0.5, night * 0.32 + flash * 0.25);
    whirl = Math.max(0, whirl - dt); sails.rotation.z -= dt * (0.6 + whirl * 2.2);
    for (const q of boats) { q.a += dt * q.sp; q.bg.position.set(X + Math.cos(q.a) * q.d, -DROP + Math.sin(t + q.a) * 0.08, 18 + Math.sin(q.a) * q.d * 0.4); q.bg.rotation.y = -q.a; }
    for (const q of gulls) { q.a += dt * q.sp; q.m.position.set(X + q.cx + Math.cos(q.a) * q.r, q.h + Math.sin(t * 0.8 + q.a) * 0.6, q.cz + Math.sin(q.a) * q.r * 0.6); q.m.rotation.y = -q.a; q.m.scale.y = 1.4 * (0.5 + Math.abs(Math.sin(t * 6 + q.a))); }
  });
}

export { CLIFFS, useKit };
