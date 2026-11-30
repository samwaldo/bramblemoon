// The kitchen garden (version 48, castle stage 2): on the west lawn inside the outer wall, between the moat and the
// wall. Eight raised beds (cabbages, carrots, pumpkins, lettuces, strawberries, beans, tomatoes and sunflowers) either
// side of a path, a glass greenhouse with seedlings, two straw beehives with bees, a scarecrow and four apple trees.
// A joined place (like the village): it is part of the castle's ground and seen from the castle, and friends walk to
// it round the moat from the meadow. Click the scarecrow, a pumpkin or the beehives.
import * as THREE from 'three';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { GARDEN_LINES } from '../content/lines.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { textTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { NATURE_MAT, fruitGeo, scatterFlowers, scatterGrass, treeKinds } from '../engine/nature.js';

let FX, HIT_MAT, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, addProp, onTick, pickLine, sayLine, spot } = k); }

const PX = -30.2;                       // the path down the middle
const BEDS = { cols: [-32.8, -27.6], rows: [1.5, 5, 8.5, 12], w: 3.2, d: 1.4 };
const GH = { x: PX, z: -4.6, w: 5.4, d: 3.8 };   // the greenhouse
const GARDEN = definePlace({
  id: 'garden', name: 'Kitchen Garden', floor: 0, key: 'g',
  joined: true, flatten: true, x: PX, z: 3,
  area: (x, z) => x < -24.2 && x > -39 && z > -16.5 && z < 19,
  button: { icon: 'carrot', label: 'Garden', go: 'Go to the kitchen garden', back: 'Go back to the castle', group: 'castle' },   // (for the Places sheet: version 93; inside the outer wall, so with the castle)
  narration: GARDEN_LINES.narrator,
  overlay(mat) {
    const pa = new THREE.PlaneGeometry(12.5, 33); pa.rotateX(-Math.PI / 2);
    mesh(pa, mat, -30.9, 0.06, 1.5, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = GARDEN_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildGarden(); },
});
GARDEN.camera = { home: [PX, 0, 3], zoom: 0.9, min: 18, max: 50, bounds: [-36, -24, -14, 18] };
GARDEN.labelAt = [PX, 4.2, -9];
// the way in: from the meadow in front of the drawbridge, round the south-west of the moat
GARDEN.portal = { outside: V3(0, 0, 22), castleSide: [V3(-6, 0, 24.2), V3(-14, 0, 24.6), V3(-21, 0, 22.6)], arrive: V3(-26, 0, 17.8), placeSide: [V3(-28.4, 0, 15.9), V3(PX, 0, 14.6)], foot: V3(PX, 0, 14.6) };   // (the foot is the last step in: a route walks on from there)

const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.85, ...o })); return m.get(k); }; })();
const C = { soil: 0x7a5238, cabbage: 0x8cc46a, cabbageIn: 0xc4e39a, carrot: 0xe8703c, top: 0x58b377, pumpkin: 0xf2a93a, lettuce: 0xb5dd7a, berryLeaf: 0x4f9a5e,
  red: 0xe0443a, pole: 0xb48a5a, sun: 0xf6d24a, sunMid: 0x7a4a2a, cream: 0xfff3d6, teal: 0x2f8f8a, straw: 0xe6c36a, shirt: 0x4f8fe0, hat: 0xd9a441, pot: 0xd9773e, apple: 0xe0443a, gold: 0xf2c14e };

function buildGarden() {
  const g = new THREE.Group(); scene.add(g); g.visible = true; GARDEN.group = g;
  const b = new Batch(), r = mulberry32(4848);
  const ico = (rad, d = 0) => new THREE.IcosahedronGeometry(rad, d);

  // ---- the raised beds, and what grows in each ----
  const crops = ['cabbage', 'carrot', 'pumpkin', 'lettuce', 'strawberry', 'beans', 'tomato', 'sunflower'];
  const pumpkins = [];
  BEDS.rows.forEach((bz, ri) => BEDS.cols.forEach((bx, ci) => {
    b.add(boxGeo(BEDS.w, 0.34, BEDS.d), MAT.wood, bx, 0.17, bz);
    b.add(boxGeo(BEDS.w - 0.16, 0.06, BEDS.d - 0.16), paint(C.soil, { roughness: 1 }), bx, 0.33, bz);
    GARDEN.posts.push([bx - 0.8, bz, 1.0], [bx + 0.8, bz, 1.0]);
    const kind = crops[ri * 2 + ci], y = 0.36;
    const row = (n, fn) => { for (let i = 0; i < n; i++) for (const dz of [-0.3, 0.3]) fn(bx - BEDS.w / 2 + 0.35 + i * (BEDS.w - 0.7) / (n - 1), bz + dz, i); };
    if (kind === 'cabbage') row(5, (x, z) => { b.add(ico(0.22, 1), paint(C.cabbage), x, y + 0.14, z, 0, r() * TAU, 0, 1, 0.8, 1); b.add(ico(0.13, 1), paint(C.cabbageIn), x, y + 0.26, z); });
    if (kind === 'carrot') row(7, (x, z) => { b.add(G.coneLo || new THREE.ConeGeometry(1, 1, 6), paint(C.carrot), x, y + 0.03, z, 0, 0, 0, 0.06, 0.1, 0.06); for (let k = 0; k < 3; k++) b.add(new THREE.ConeGeometry(0.03, 0.3, 4), paint(C.top), x, y + 0.2, z, (k - 1) * 0.35, k * 2.1, (k - 1) * 0.3); });
    if (kind === 'lettuce') row(6, (x, z) => b.add(ico(0.16, 0), paint(C.lettuce), x, y + 0.1, z, 0, r() * TAU, 0, 1, 0.75, 1));
    if (kind === 'strawberry') row(6, (x, z) => { b.add(ico(0.15, 0), paint(C.berryLeaf), x, y + 0.08, z, 0, r() * TAU, 0, 1, 0.6, 1); for (let k = 0; k < 3; k++) { const a = r() * TAU; b.add(ico(0.045, 0), paint(C.red), x + Math.cos(a) * 0.13, y + 0.05, z + Math.sin(a) * 0.13); } });
    if (kind === 'pumpkin') {
      for (let i = 0; i < 6; i++) b.add(new THREE.CircleGeometry(0.2, 7), paint(C.top, { side: THREE.DoubleSide }), bx - 1.2 + i * 0.48, y + 0.02, bz + (i % 2 ? 0.35 : -0.35), -Math.PI / 2, 0, 0);
      [-0.95, 0.1, 1.0].forEach((dx, i) => {
        const pg = new THREE.Group(); pg.position.set(bx + dx, y, bz + (i === 1 ? 0.12 : -0.1)); g.add(pg);
        const s = i === 1 ? 1.35 : 0.9;
        const body = mesh(new THREE.SphereGeometry(0.3, 10, 6), paint(C.pumpkin), 0, 0.2 * s, 0, pg); body.scale.set(s, 0.72 * s, s);
        mesh(cylGeo(0.035, 0.05, 0.14, 5), paint(C.top), 0, 0.42 * s, 0, pg);
        pumpkins.push({ pg, k: 1, goal: 1 });
      });
    }
    if (kind === 'beans' || kind === 'tomato') {
      for (const dx of [-0.9, 0.9]) {
        if (kind === 'beans') {   // a teepee of three poles with a vine climbing it
          for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; b.add(cylGeo(0.025, 0.03, 1.5, 5), paint(C.pole), bx + dx + Math.cos(a) * 0.22, y + 0.7, bz + Math.sin(a) * 0.22, Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); }
          for (let k = 0; k < 9; k++) { const a = k * 1.7, h = 0.15 + k * 0.13, rr = 0.2 * (1 - h / 1.6); b.add(ico(0.09, 0), paint(C.top), bx + dx + Math.cos(a) * rr, y + h, bz + Math.sin(a) * rr); }
        } else {   // tomatoes on a stake
          for (const dz of [-0.3, 0.3]) {
            b.add(cylGeo(0.02, 0.025, 0.9, 5), paint(C.pole), bx + dx, y + 0.45, bz + dz);
            b.add(ico(0.2, 1), paint(C.berryLeaf), bx + dx, y + 0.5, bz + dz, 0, 0, 0, 1, 1.4, 1);
            for (let k = 0; k < 4; k++) { const a = k * 1.6 + dz; b.add(ico(0.06, 0), paint(C.red), bx + dx + Math.cos(a) * 0.18, y + 0.35 + k * 0.1, bz + dz + Math.sin(a) * 0.18); }
          }
        }
      }
    }
    if (kind === 'sunflower') for (let i = 0; i < 4; i++) {
      const x = bx - 1.2 + i * 0.8, z = bz + (i % 2 ? 0.2 : -0.2), h = 1.3 + (i % 2) * 0.25;
      b.add(cylGeo(0.03, 0.04, h, 5), paint(C.top), x, y + h / 2, z);
      b.add(cylGeo(0.24, 0.24, 0.04, 12), paint(C.sun), x, y + h, z + 0.04, Math.PI / 2 - 0.3, 0, 0);
      b.add(cylGeo(0.11, 0.11, 0.06, 10), paint(C.sunMid), x, y + h + 0.02, z + 0.07, Math.PI / 2 - 0.3, 0, 0);
      b.add(new THREE.ConeGeometry(0.12, 0.3, 4), paint(C.top), x + 0.1, y + h * 0.45, z, 0, 0, -1.0);
    }
  }));
  // the path down the middle, and stepping stones across
  b.add(boxGeo(1.7, 0.02, 15.5), paint(0xe9d9b0, { roughness: 1 }), PX, 0.012, 7);
  for (let i = 0; i < 3; i++) b.add(cylGeo(0.32, 0.34, 0.05, 9), paint(0xd3d6c6), PX + (i % 2 ? 0.2 : -0.2), 0.03, -1.1 - i * 0.55);   // on to the greenhouse

  // ---- the greenhouse: a low brick base, white frames and glass, seedlings in pots on a bench ----
  const frame = paint(C.cream), glass = new THREE.MeshStandardMaterial({ color: 0xcfeeea, transparent: true, opacity: 0.3, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const { x: hx, z: hz, w: hw, d: hd } = GH, wallH = 2.1, ridge = 1.3;
  for (const [x0, z0, x1, z1] of [[-hw / 2, -hd / 2, hw / 2, -hd / 2], [-hw / 2, -hd / 2, -hw / 2, hd / 2], [hw / 2, -hd / 2, hw / 2, hd / 2], [-hw / 2, hd / 2, -0.6, hd / 2], [0.6, hd / 2, hw / 2, hd / 2]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), mx = hx + (x0 + x1) / 2, mz = hz + (z0 + z1) / 2;
    b.add(boxGeo(0.16, 0.5 + (mx + mz > 0 ? 0.008 : 0), len + (mx + mz > 0 ? 0.17 : 0.15)), MAT.brick || paint(0xc8644a), mx, 0.25, mz, 0, ry, 0);   // (alternate walls a hair taller, so the corners don't flicker: version 120)
    const pane = new THREE.PlaneGeometry(len, wallH - 0.5); const m = mesh(pane, glass, mx, 0.5 + (wallH - 0.5) / 2, mz, g, { cast: false, receive: false }); m.rotation.y = ry + Math.PI / 2; m.userData.noAO = true;
    const n = Math.max(1, Math.round(len / 0.9));
    for (let i = 0; i <= n; i++) { const t = i / n; b.add(boxGeo(0.06, wallH - 0.5, 0.06), frame, hx + x0 + (x1 - x0) * t, 0.5 + (wallH - 0.5) / 2, hz + z0 + (z1 - z0) * t); }
    b.add(boxGeo(0.07, 0.07, len), frame, mx, wallH, mz, 0, ry, 0);
  }
  // the door frame (open), and the glass roof: two slopes and a ridge with a gold finial at each end
  for (const sx of [-0.6, 0.6]) b.add(boxGeo(0.08, wallH, 0.08), frame, hx + sx, wallH / 2, hz + hd / 2);
  const slope = Math.hypot(hd / 2, ridge), tilt = Math.atan2(ridge, hd / 2);
  for (const s of [-1, 1]) {
    const pane = new THREE.PlaneGeometry(hw + 0.2, slope), m = mesh(pane, glass, hx, wallH + ridge / 2, hz + s * hd / 4, g, { cast: false, receive: false });
    m.rotation.x = -s * (Math.PI / 2 - tilt); m.userData.noAO = true;
    for (let i = 0; i <= 5; i++) b.add(boxGeo(0.06, 0.06, slope), frame, hx - hw / 2 + i * hw / 5, wallH + ridge / 2, hz + s * hd / 4, s * tilt, 0, 0);
  }
  // gable ends of glass
  const gab = new THREE.BufferGeometry(); gab.setAttribute('position', new THREE.Float32BufferAttribute([-hd / 2, 0, 0, hd / 2, 0, 0, 0, ridge, 0], 3)); gab.computeVertexNormals();
  for (const s of [-1, 1]) { const m = mesh(gab, glass, hx + s * hw / 2, wallH, hz, g, { cast: false, receive: false }); m.rotation.y = Math.PI / 2; m.userData.noAO = true; }
  b.add(boxGeo(hw + 0.2, 0.09, 0.09), frame, hx, wallH + ridge, hz);
  for (const s of [-1, 1]) b.add(ico(0.12, 1), MAT.gold, hx + s * (hw / 2 + 0.1), wallH + ridge + 0.1, hz);
  // inside: a bench along the back with pots of seedlings
  b.add(boxGeo(hw - 0.6, 0.08, 0.8), MAT.wood, hx, 0.8, hz - hd / 2 + 0.6);
  for (const sx of [-1, 1]) b.add(boxGeo(0.08, 0.8, 0.7), MAT.wood, hx + sx * (hw / 2 - 0.5), 0.4, hz - hd / 2 + 0.6);
  for (let i = 0; i < 8; i++) { const x = hx - hw / 2 + 0.7 + i * (hw - 1.4) / 7; b.add(cylGeo(0.13, 0.09, 0.2, 8), paint(C.pot), x, 0.94, hz - hd / 2 + 0.6); b.add(ico(0.12, 0), paint(i % 3 ? C.top : C.lettuce), x, 1.1, hz - hd / 2 + 0.6, 0, 0, 0, 1, 1.3, 1); }
  GARDEN.posts.push([hx - 1.35, hz, 1.9], [hx + 1.35, hz, 1.9]);

  // ---- the beehives: two straw skeps on a stand, with bees ----
  const hives = [[-35.0, -0.6], [-35.0, -2.4]];
  for (const [x, z] of hives) {
    b.add(boxGeo(1.0, 0.5, 1.0), MAT.woodDark, x, 0.25, z);
    for (let k = 0; k < 5; k++) b.add(cylGeo(0.42 - k * 0.07, 0.46 - k * 0.07, 0.15, 12), paint(C.straw), x, 0.57 + k * 0.13, z);
    b.add(ico(0.12, 1), paint(C.straw), x, 1.2, z);
    b.add(boxGeo(0.16, 0.1, 0.05), paint(0x3a2a20), x + 0.42, 0.6, z, 0, Math.PI / 2, 0);
    GARDEN.posts.push([x, z, 0.8]);
  }
  const bees = [];
  const beeWings = new THREE.PlaneGeometry(0.16, 0.06).rotateX(-Math.PI / 2), beeBody = new THREE.SphereGeometry(0.05, 6, 4), beeMat = paint(0xf6d24a), wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 6; i++) {
    const bee = new THREE.Group(); g.add(bee); bee.userData.noAO = true; bee.userData.keep = true;   // (keep: they move)
    mesh(beeBody, beeMat, 0, 0, 0, bee, { cast: false }).scale.set(1, 0.9, 1.4);
    mesh(beeWings, wingMat, 0, 0.04, 0, bee, { cast: false });
    bees.push({ bee, hive: hives[i % 2], ph: i * 0.8, rad: 0.7 + (i % 3) * 0.5, sp: 0.8 + (i % 4) * 0.25, out: 0 });
  }
  let buzz = 0;
  const hiveHit = mesh(boxGeo(1.4, 1.6, 3.4), HIT_MAT, -35.0, 0.8, -1.5, g, { cast: false, receive: false });
  addProp(hiveHit, 'beehive', () => { buzz = 4; AudioSys.flutter && AudioSys.flutter(); FX.burst('sparkle', V3(-35, 1.4, -1.5), 10); });

  // ---- the scarecrow, in a patchwork shirt and a straw hat; he wobbles when tapped ----
  const sc = new THREE.Group(); sc.position.set(-32.8, 0, 15.6); sc.rotation.y = 0.5; g.add(sc);
  mesh(cylGeo(0.05, 0.06, 1.9, 6), paint(C.pole), 0, 0.95, 0, sc);
  mesh(cylGeo(0.04, 0.04, 1.5, 6), paint(C.pole), 0, 1.45, 0, sc).rotation.z = Math.PI / 2;
  mesh(boxGeo(0.62, 0.6, 0.3), paint(C.shirt), 0, 1.3, 0, sc);
  mesh(boxGeo(0.2, 0.2, 0.31), paint(0xee7fa8), 0.12, 1.2, 0.01, sc);   // a patch
  for (const s of [-1, 1]) { mesh(boxGeo(0.45, 0.2, 0.22), paint(C.shirt), s * 0.5, 1.45, 0, sc); mesh(new THREE.ConeGeometry(0.1, 0.2, 5), paint(C.straw), s * 0.78, 1.45, 0, sc).rotation.z = -s * Math.PI / 2; }
  mesh(ico(0.23, 1), paint(C.cream), 0, 1.86, 0, sc);
  for (const s of [-1, 1]) mesh(ico(0.03, 0), paint(0x2a2030), s * 0.08, 1.9, 0.2, sc);
  mesh(boxGeo(0.14, 0.025, 0.02), paint(0xc8402e), 0, 1.8, 0.21, sc);
  mesh(cylGeo(0.42, 0.42, 0.04, 14), paint(C.hat), 0, 2.03, 0, sc); mesh(cylGeo(0.18, 0.22, 0.24, 12), paint(C.hat), 0, 2.15, 0, sc);
  mesh(cylGeo(0.225, 0.225, 0.06, 12), paint(0xc8402e), 0, 2.08, 0, sc);
  GARDEN.posts.push([-32.8, 15.6, 0.6]);
  let wob = 0;
  addProp(sc, 'scarecrow', () => { wob = 1; AudioSys.boing && AudioSys.boing(); FX.burst('star', V3(-32.8, 2.2, 15.6), 8); });
  pumpkins.forEach((p) => addProp(p.pg, 'pumpkin', () => { p.goal = p.goal >= 1.6 ? 1 : p.goal + 0.3; AudioSys.pop && AudioSys.pop(); FX.burst('sparkle', p.pg.position.clone().add(V3(0, 0.6, 0)), 8); }));

  // ---- the apple trees at the north end ----
  const TK = treeKinds('near');
  [[-33.2, -9.4], [-28.0, -9.8], [-31.0, -13.2], [-26.4, -13.4]].forEach(([x, z], i) => {
    const s = 0.95 + (i % 2) * 0.15, ry = r() * TAU;
    for (const [geo, key, y] of TK[0]) b.add(geo, NATURE_MAT[key], x, y * s, z, 0, ry, 0, s, s, s);
    b.add(fruitGeo(11 + i, 14), paint(i === 2 ? C.gold : C.apple, { roughness: 0.5 }), x, 0, z, 0, ry, 0, s, s, s);
    GARDEN.posts.push([x, z, 0.6]);
  });
  // windfalls in the grass, and a basket
  for (let i = 0; i < 6; i++) b.add(ico(0.1, 0), paint(C.apple), -30.4 + r() * 3, 0.08, -11.2 + r() * 2);
  b.add(cylGeo(0.32, 0.25, 0.3, 10), paint(C.straw), -29.6, 0.15, -11.6);
  for (let i = 0; i < 5; i++) b.add(ico(0.1, 0), paint(C.apple), -29.6 + (i - 2) * 0.1, 0.33, -11.6 + (i % 2) * 0.08);

  // ---- a signpost at the way in ----
  b.add(boxGeo(0.12, 1.6, 0.12), MAT.woodDark, -26.4, 0.8, 16.4);
  const sign = mesh(new THREE.BoxGeometry(1.6, 0.42, 0.06), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('Kitchen Garden', { w: 512, h: 128, size: 52 }), roughness: 0.8 }), MAT.wood], -26.4, 1.45, 16.4, g);
  sign.rotation.y = Math.PI / 4;
  b.build(g);

  // ---- flowers along the wall side and grass round the beds ----
  const cols = [0xf2b8a2, 0xf6d24a, 0xfff6ea, 0xc8a8ff, 0xe8857a, 0xff9fc4];
  scatterFlowers(g, (add) => { for (let i = 0; i < 48; i++) { const z = -8 + r() * 25, x = -35.6 + r() * 1.2; if (z > -3.5 && z < 0.5) continue; add(x, z, cols[i % cols.length], r() < 0.3); } });
  scatterGrass(g, (add) => { for (let i = 0; i < 320; i++) { const x = -36 + r() * 11.5, z = -15 + r() * 33; if (GARDEN.posts.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr)) continue; if (Math.abs(x - PX) < 0.9 && z > -1 && z < 15) continue; add(x, z); } });

  // ---- where friends can go ----
  GARDEN.hub = V3(PX, 0, 6.75);
  GARDEN.wander = [V3(PX, 0, 3.25), V3(PX, 0, 10.25), V3(PX, 0, 14.2), V3(-25.2, 0, 3.25), V3(-25.2, 0, 10.25), V3(PX, 0, -0.6), V3(-30.4, 0, -10.6), V3(-25.8, 0, -5.5)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('garden', x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  for (const [ri, bz] of BEDS.rows.entries()) for (const bx of BEDS.cols) {
    if (ri % 2 && bx < PX) continue;   // (not every bed: room to pass)
    sp(bx + (bx < PX ? 0.6 : -0.6), bz + 1.75, bx, bz, ['water', 'look', 'eat', 'idle']);
  }
  sp(PX, -2.0, PX, GH.z, ['look', 'water', 'magic']);           // at the greenhouse door
  sp(-33.4, -1.5, -35, -1.5, ['look', 'idle', 'sing']);          // watching the bees
  sp(-30.4, -10.6, -31, -13.2, ['eat', 'look', 'idle']);         // under the apple trees
  sp(-27.0, -11.6, -26.4, -13.4, ['eat', 'look', 'nap']);
  sp(-31.4, 15.0, -32.8, 15.6, ['look', 'dance', 'play']);       // by the scarecrow

  onTick((t, dt) => {
    for (const p of pumpkins) { p.k += (p.goal - p.k) * Math.min(1, dt * 4); p.pg.scale.setScalar(p.k); }
    if (wob > 0) { wob = Math.max(0, wob - dt * 0.6); sc.rotation.z = Math.sin(t * 14) * 0.18 * wob; }
    buzz = Math.max(0, buzz - dt);
    for (const e of bees) {
      e.out += ((buzz > 0 ? 1.8 : 1) - e.out) * Math.min(1, dt * 2);
      const a = t * e.sp * (buzz > 0 ? 2.2 : 1) + e.ph, rr = e.rad * e.out;
      e.bee.position.set(e.hive[0] + 1.0 + Math.cos(a) * rr, 1.1 + Math.sin(a * 2.3) * 0.25, e.hive[1] + Math.sin(a) * rr);
      e.bee.rotation.y = -a;
    }
  });
}

export { GARDEN, useKit };
