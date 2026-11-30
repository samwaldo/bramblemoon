// The lake (version 50, castle stage 3): beyond the outer wall to the north-east, as in docs/concepts/castle-concept.jpg.
// A lake of three round pools run together, with reeds and lily pads round its edge, a boathouse on the west shore with
// its water door open, a jetty with a little rowing boat tied at the end (tap it and it rows a lap of the lake), two
// swans gliding, a picnic blanket and a bench. Friends walk out of the castle gate, along the village road and up a
// path over a wooden footbridge across the stream. A joined place, like the garden: the castle's ground, no curtain.
import * as THREE from 'three';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { RIDE_LINES, LAKE_LINES } from '../content/lines.js';
import { Batch, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX, textTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { NATURE_MAT, scatterFlowers, scatterGrass, treeKinds } from '../engine/nature.js';
import { sourcedProp } from '../engine/assets.js';
import { storyWater } from '../engine/water.js';

let FX, HIT_MAT, addProp, alight, board, onTick, pickLine, ribbon, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, addProp, alight, board, onTick, pickLine, ribbon, sayLine, spot } = k); }

const POOLS = [[64, 0, 8.5], [56.5, -3, 4.5], [59, 4.5, 4.5]];   // the water: [x, z, radius]
const JETTY = { root: V3(53.4, 0, 6.9), end: V3(57.6, 0, 5.6) };
const LAKE = definePlace({
  id: 'lake', name: 'Lake', floor: 0, key: 'l',
  joined: true, flatten: true, x: 60, z: 2,
  models: ['props/swanboat'],
  area: (x, z) => x > 44.5 && Math.hypot(x - 60, z - 2) < 17.5,
  button: { icon: 'boat', label: 'Lake', go: 'Go down to the lake', back: 'Go back to the castle' },   // (for the Places sheet: version 93)
  narration: LAKE_LINES.narrator,
  overlay(mat) {
    const c = new THREE.CircleGeometry(16, 40); c.rotateX(-Math.PI / 2);
    mesh(c, mat, 60, 0.08, 2, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = LAKE_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildLake(); },
});
LAKE.camera = { home: [59, 0, 3], zoom: 0.9, min: 18, max: 52, bounds: [46, 72, -12, 18] };
LAKE.labelAt = [60, 4.2, -9];
// the way in: out of the castle's gate and over the bridge, east along the village road, then north up a path and over
// a footbridge across the stream (the foot is also the last step in)
const WAY = [V3(0.2, 0, 27), V3(1.3, 0, 35), V3(5.8, 0, 37.7), V3(16, 0, 38.5), V3(26, 0, 42.5), V3(38, 0, 44.5), V3(43.4, 0, 38.6), V3(44.6, 0, 32.2), V3(46.2, 0, 25)];
LAKE.portal = { outside: V3(0, 0, 22), castleSide: WAY, arrive: V3(48.4, 0, 18.2), placeSide: [V3(50.4, 0, 12.6)], foot: V3(50.4, 0, 12.6) };

const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.85, ...o })); return m.get(k); }; })();
const inWater = (x, z, m = 0) => POOLS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + m);

function swanGeo() {
  // a body, a curved neck (a tube along an S), a head and an orange beak, all in one white piece but the beak
  const body = new THREE.SphereGeometry(0.32, 10, 7); body.scale(1, 0.62, 1.5); body.translate(0, 0.16, 0);
  const tail = new THREE.ConeGeometry(0.16, 0.34, 6); tail.rotateX(-2.3); tail.translate(0, 0.32, -0.5);
  const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.22, 0.32), V3(0, 0.5, 0.42), V3(0, 0.72, 0.3), V3(0, 0.86, 0.36)]), 8, 0.055, 6);
  const head = new THREE.SphereGeometry(0.09, 8, 6); head.translate(0, 0.88, 0.42);
  return { white: [body, tail, neck, head], beak: (() => { const g = new THREE.ConeGeometry(0.035, 0.14, 6); g.rotateX(Math.PI / 2); g.translate(0, 0.86, 0.55); return g; })() };
}

function buildLake() {
  const g = new THREE.Group(); scene.add(g); g.visible = true; LAKE.group = g;
  const b = new Batch(), r = mulberry32(5050);

  // ---- the water: a pale shore under three round pools, and lily pads ----
  // (version 102: one storybook water over the three pools, with a wobbly sandy shore: src/engine/water.js)
  { const x0 = Math.min(...POOLS.map(([x, , r]) => x - r)) - 2, x1 = Math.max(...POOLS.map(([x, , r]) => x + r)) + 2, z0 = Math.min(...POOLS.map(([, z, r]) => z - r)) - 2, z1 = Math.max(...POOLS.map(([, z, r]) => z + r)) + 2;
    const pl = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); pl.rotateX(-Math.PI / 2);
    const w = mesh(pl, storyWater({ circles: POOLS, bank: 1.2, fade: 3.2, hazy: true }), (x0 + x1) / 2, 0.03, (z0 + z1) / 2, g, { cast: false }); w.userData.noAO = true; w.userData.keep = true; w.receiveShadow = false; }
  for (const [x, z, rad] of POOLS) LAKE.posts.push([x, z, rad + 0.25]);
  for (let i = 0; i < 26; i++) {
    const [px, pz, rad] = POOLS[i % 3], a = r() * TAU, d = rad * (0.45 + r() * 0.45), x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
    if (Math.hypot(x - JETTY.end.x, z - JETTY.end.z) < 2.2) continue;
    b.add(new THREE.CircleGeometry(0.32, 9, 0.3, TAU - 0.6).rotateX(-Math.PI / 2), MAT.leaf, x, 0.06 + (i % 5) * 0.003, z, 0, r() * TAU, 0);
    if (i % 4 === 0) b.add(new THREE.SphereGeometry(0.1, 6, 4), paint(0xffa6cf), x, 0.1, z, 0, 0, 0, 1, 0.6, 1);
  }
  // reeds and bulrushes round the edge, in clumps (not by the jetty, the boathouse or the shallows)
  for (let i = 0; i < 40; i++) {
    const [px, pz, rad] = POOLS[(i * 7) % 3], a = r() * TAU, x = px + Math.cos(a) * (rad + 0.1), z = pz + Math.sin(a) * (rad + 0.1);
    if (inWater(x, z, -0.4) || x < 54 && z > -0.5 && z < 8.5 || x < 54.5 && z < -0.5 && z > -5.5) continue;
    for (let k = 0; k < 4; k++) {
      const h = 0.7 + r() * 0.6, dx = (r() - 0.5) * 0.5, dz = (r() - 0.5) * 0.5;
      b.add(cylGeo(0.018, 0.025, h, 4), paint(0x58b377), x + dx, h / 2, z + dz, (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2);
      if (k % 2) b.add(cylGeo(0.045, 0.045, 0.2, 6), paint(0x7a4a2a), x + dx, h - 0.05, z + dz);
    }
  }

  // ---- the jetty: planks on posts from the shore, a mooring post at the end ----
  const jd = JETTY.end.clone().sub(JETTY.root), jl = jd.length() + 0.6, jry = Math.atan2(jd.x, jd.z), jm = JETTY.root.clone().lerp(JETTY.end, 0.5);
  b.push(jm.x, 0, jm.z, jry);
  b.add(boxGeo(1.5, 0.1, jl), MAT.wood, 0, 0.07, 0);   // (low over the water, so friends walk out on it)
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) b.add(cylGeo(0.08, 0.08, 0.5, 6), MAT.woodDark, s * 0.68, 0.1, -jl / 2 + i * jl / 4);
  b.add(cylGeo(0.1, 0.1, 1.0, 8), MAT.woodDark, 0.62, 0.5, jl / 2 - 0.15);
  b.pop();

  // ---- the rowing boat, tied at the jetty's end; tap it and it rows a lap of the big pool ----
  const boat = new THREE.Group(); g.add(boat); boat.userData.keep = true;
  const hull = new THREE.CylinderGeometry(0.55, 0.55, 2.0, 12, 1, true, -Math.PI / 2, Math.PI); hull.rotateX(Math.PI / 2); hull.scale(0.75, 0.7, 1);
  mesh(hull, paint(0xd43d2c, { side: THREE.DoubleSide }), 0, 0.42, 0, boat);
  for (const sx of [-1, 1]) mesh(boxGeo(0.06, 0.06, 1.98), paint(0xfff3d6), sx * 0.41, 0.44, 0, boat);   // the white rim, so the red hull shows inside
  for (const z of [-0.93, 0.93]) mesh(boxGeo(0.86, 0.066, 0.1), paint(0xfff3d6), 0, 0.443, z, boat);
  mesh(boxGeo(0.7, 0.05, 0.28), MAT.wood, 0, 0.34, 0.25, boat); mesh(boxGeo(0.7, 0.05, 0.28), MAT.wood, 0, 0.34, -0.5, boat);
  for (const s of [-1, 1]) { const oar = mesh(boxGeo(0.05, 0.05, 1.3), MAT.woodDark, s * 0.5, 0.55, -0.1, boat); oar.rotation.y = s * 0.5; }
  const dock = { x: JETTY.end.x + 0.6, z: JETTY.end.z - 1.4, ry: jry + Math.PI / 2 };
  boat.position.set(dock.x, 0, dock.z); boat.rotation.y = dock.ry;
  let row = -1, rower = null;
  addProp(boat, 'rowboat', (who) => { if (row < 0) { row = 0; AudioSys.splash && AudioSys.splash(); FX.burst('splash', boat.position.clone().add(V3(0, 0.5, 0)), 10); if (who && who.def && board) { rower = who; board(who, boat, V3(0, 0.2, 0.25), Math.PI); sayLine('narrator', RIDE_LINES.boat, 2); } } });   // (version 128: a friend can row it)

  // ---- the swan boat (version 59, made in Meshy): moored at the boathouse's water door; tapped, it glides a loop of the
  // little pool and comes home ----
  const swan = sourcedProp('props/swanboat', 1.5);
  if (swan) {
    const sh = V3(55.2, 0.02, -2.9); swan.position.copy(sh); swan.rotation.y = Math.PI / 2; g.add(swan);
    let glide = -1, swanRider = null;
    addProp(swan, 'swanboat', (who) => { if (glide >= 0) return; glide = 0; AudioSys.splash && AudioSys.splash(); FX.burst('heart', sh.clone().add(V3(0, 1.4, 0)), 4); if (who && who.def && board) { swanRider = who; board(who, swan, V3(0, 0.25, -0.1)); } });
    onTick((t, dt) => {
      if (glide < 0) { swan.position.y = 0.02 + Math.sin(t * 1.4) * 0.025; return; }
      glide = Math.min(1, glide + dt * 0.09); const a = glide * TAU, cx = 57.6, cz = -3.1, R = 2.4;
      swan.position.set(cx + Math.cos(a + Math.PI) * R, 0.02 + Math.sin(t * 2) * 0.03, cz - Math.sin(a + Math.PI) * R * 0.85);
      swan.rotation.y = a + Math.PI;   // (heading round the pool)
      if (Math.random() < dt * 4) FX.burst('splash', swan.position.clone(), 2);
      if (glide >= 1) { glide = -1; swan.position.copy(sh); swan.rotation.y = Math.PI / 2; if (swanRider) { const r = swanRider; swanRider = null; alight(r, sh.x - 1.6, sh.z + 0.6, 0); } }
    });
  }

  // ---- the boathouse on the west shore: wooden walls, a teal roof, its water door open on the small pool ----
  const hx = 51.6, hz = -2.8, hw = 3.4, hd = 4.0, hh = 2.4;
  b.push(hx, 0, hz, 0);
  b.add(boxGeo(hw, hh, 0.14), MAT.wood, 0, hh / 2, -hd / 2); b.add(boxGeo(hw, hh, 0.14), MAT.wood, 0, hh / 2, hd / 2);
  b.add(boxGeo(0.14, hh, hd), MAT.wood, -hw / 2, hh / 2, 0);
  for (const s of [-1, 1]) b.add(boxGeo(0.14, hh, 1.0), MAT.wood, hw / 2, hh / 2, s * (hd / 2 - 0.5));   // the water door, open in the middle
  b.add(boxGeo(0.16, 0.5, hd), MAT.woodDark, hw / 2, hh - 0.25, 0);
  b.add(boxGeo(1.0, 1.8, 0.06), MAT.woodDark, -0.6, 0.9, hd / 2 + 0.04);   // the door on the land side
  b.add(boxGeo(0.7, 0.6, 0.06), paint(0xa6d2cf), 0.8, 1.5, hd / 2 + 0.05);   // a window
  for (const s of [-1, 1]) b.add(boxGeo(hw + (s > 0 ? 0.71 : 0.7), 0.12, hd / 2 / Math.cos(0.5) + 0.3), MAT.roofBlue || paint(0x2f9aa8), 0, hh + Math.tan(0.5) * hd / 4 + (s > 0 ? 0.006 : 0), s * hd / 4, s * 0.5, 0, 0);
  const gab = new THREE.BufferGeometry(); gab.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -hd / 2, 0, 0, hd / 2, 0, Math.tan(0.5) * hd / 2, 0], 3)); gab.computeVertexNormals();
  for (const s of [-1, 1]) b.add(gab, paint(0xcc915e, { side: THREE.DoubleSide }), s * hw / 2, hh, 0);
  b.pop();
  LAKE.posts.push([hx - 0.3, hz, 2.3]);
  const sign = mesh(new THREE.BoxGeometry(1.5, 0.4, 0.06), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('Boathouse', { w: 512, h: 128, size: 60 }), roughness: 0.8 }), MAT.wood], hx, hh - 0.1, hz + hd / 2 + 0.08, g);
  sign.userData.keep = true;

  // ---- the swans, gliding round the big pool; tap one and they both say hello ----
  const S = swanGeo(), white = paint(0xffffff, { roughness: 0.6 }), swans = [];
  for (let i = 0; i < 2; i++) {
    const sw = new THREE.Group(); g.add(sw); sw.userData.keep = true;
    for (const geo of S.white) mesh(geo, white, 0, 0, 0, sw, { cast: false });
    mesh(S.beak, paint(0xf2a93a), 0, 0, 0, sw, { cast: false });
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.018, 5, 4), paint(0x1a1030), s * 0.07, 0.9, 0.48, sw, { cast: false });
    sw.scale.setScalar(i ? 0.9 : 1); swans.push({ sw, ph: i * 0.55, hop: 0 });
    addProp(sw, 'swan', () => { for (const s of swans) s.hop = 1; AudioSys.quack && AudioSys.quack(); FX.burst('heart', sw.position.clone().add(V3(0, 1.1, 0)), 4); });
  }

  // ---- a picnic blanket with a basket and a bench looking over the water ----
  const px = 48.8, pz = 3.6;
  b.add(boxGeo(2.2, 0.03, 1.8), paint(0xe2557a), px, 0.02, pz);
  for (let i = 0; i < 4; i++) b.add(boxGeo(2.21, 0.035, 0.18), paint(0xfff3d6), px, 0.022, pz - 0.7 + i * 0.47);
  b.add(boxGeo(0.6, 0.35, 0.4), paint(0xc89a48), px + 0.7, 0.2, pz - 0.5); b.add(boxGeo(0.62, 0.04, 0.42), paint(0xa8743a), px + 0.7, 0.4, pz - 0.5);
  for (const [dx, dz, c] of [[-0.4, 0.3, 0xe0443a], [-0.1, 0.45, 0xf2c14e], [0.2, 0.2, 0x58b377]]) b.add(new THREE.SphereGeometry(0.09, 7, 5), paint(c), px + dx, 0.1, pz + dz);
  const bx = 55.2, bz = 11.2, bry = faceTo(bx, bz, 59, 4.5);
  b.push(bx, 0, bz, bry);
  b.add(boxGeo(1.8, 0.08, 0.5), MAT.wood, 0, 0.45, 0); b.add(boxGeo(1.8, 0.4, 0.07), MAT.wood, 0, 0.75, -0.25);
  for (const s of [-1, 1]) b.add(boxGeo(0.08, 0.45, 0.45), MAT.woodDark, s * 0.8, 0.22, 0);
  b.pop();
  LAKE.posts.push([bx, bz, 0.9]);

  // ---- trees round the far shore ----
  const TK = treeKinds('mid');
  for (let i = 0; i < 9; i++) {
    const a = -1.4 + i * 0.36 + r() * 0.15, x = 63 + Math.cos(a) * 13.5, z = 1 + Math.sin(a) * 12;   // (the east and south shores: the west is the way in)
    if (inWater(x, z, 1.6)) continue;
    const s = 0.9 + r() * 0.4, kind = i % 3 === 1 ? 1 : i % 3 === 2 ? 2 : 0;
    for (const [geo, key, y] of TK[kind]) b.add(geo, NATURE_MAT[key], x, y * s, z, 0, r() * TAU, 0, s, s, s);
  }

  // ---- the path up from the road and the footbridge over the stream ----
  const road = TEX.road ? std({ map: TEX.road, roughness: 1 }) : paint(0xdcc79e, { roughness: 1 });
  ribbon(new THREE.CatmullRomCurve3([WAY[5], ...WAY.slice(6), LAKE.portal.arrive, LAKE.portal.foot, V3(51.6, 0, 9.5)]), 2.0, 0.02, road, 60);
  b.push(44.6, 0, 32.3, 0.08);
  b.add(boxGeo(1.9, 0.12, 5.4), MAT.wood, 0, 0.12, 0);
  for (const s of [-1, 1]) { b.add(boxGeo(0.08, 0.08, 5.4), MAT.woodDark, s * 0.895, 0.756, 0); for (let i = 0; i < 5; i++) b.add(boxGeo(0.1, 0.7, 0.1), MAT.woodDark, s * 0.89, 0.4, -2.4 + i * 1.2); }
  b.pop();

  b.build(g);
  // grass and flowers round the shore
  const cols = [0xf2b8a2, 0xf6d24a, 0xfff6ea, 0xc8a8ff, 0xe8857a, 0xff9fc4];
  scatterFlowers(g, (add) => { for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 9 + r() * 7, x = 61 + Math.cos(a) * d, z = 2 + Math.sin(a) * d * 0.85; if (x < 45 || inWater(x, z, 1.2) || LAKE.posts.some(([qx, qz, qr]) => Math.hypot(qx - x, qz - z) < qr + 0.4)) continue; add(x, z, cols[i % cols.length], r() < 0.3); } });
  scatterGrass(g, (add) => { for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 4 + r() * 13, x = 60 + Math.cos(a) * d, z = 2 + Math.sin(a) * d; if (x < 45 || inWater(x, z, 1.0) || LAKE.posts.some(([qx, qz, qr]) => Math.hypot(qx - x, qz - z) < qr)) continue; add(x, z); } });

  // ---- where friends can go: the jetty's root is the hub (a walk to the jetty's end goes along it) ----
  LAKE.hub = JETTY.root.clone();
  LAKE.wander = [V3(50.4, 0, 9.6), V3(48.6, 0, 6.2), V3(48.4, 0, 0.6), V3(49.4, 0, -6.6), V3(53.2, 0, 10.4), V3(52.8, 0, 1.6)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('lake', x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(JETTY.end.x - 0.2, JETTY.end.z + 0.05, 64, 0, ['look', 'sing', 'stargaze', 'idle']);   // at the end of the jetty
  sp(JETTY.root.x + 1.6, JETTY.root.z - 0.4, 60, 3, ['look', 'splash', 'idle']);
  sp(53.0, 1.4, 56, 0.5, ['bathe', 'splash', 'drink', 'look']);             // the shallows between the pools
  sp(px - 0.5, pz + 0.3, px + 0.7, pz - 0.5, ['eat', 'sit', 'idle']);        // the picnic
  sp(px + 0.4, pz + 0.5, px - 0.4, pz - 0.2, ['eat', 'play', 'idle']);
  sp(bx, bz + 0.05, 59, 4.5, ['sit', 'nap', 'look'], { y: 0.42, pose: 'bench', hop: 0.3, approach: [bx - 0.2, bz + 1.0] });
  sp(hx - 0.6, hz + hd / 2 + 1.0, hx - 0.6, hz, ['look', 'idle', 'magic']);   // at the boathouse door
  sp(50.6, 7.8, 59, 4.5, ['dance', 'play', 'prance', 'idle']);

  onTick((t, dt) => {
    for (const s of swans) {
      const a = t * 0.12 + s.ph, x = 64 + Math.cos(a) * 5.2, z = Math.sin(a) * 4.4;
      s.hop = Math.max(0, s.hop - dt * 1.2);
      s.sw.position.set(x, 0.03 + Math.sin(t * 1.3 + s.ph) * 0.02 + Math.abs(Math.sin(s.hop * Math.PI * 2)) * 0.15 * s.hop, z);
      s.sw.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));   // (heading round the circle)
    }
    if (row >= 0) {   // out from the jetty, a lap of the big pool, and back
      row += dt * 0.08;
      const k = Math.min(row, 1), a = Math.PI * 0.85 + k * TAU, x = 64 + Math.cos(a) * 5.8, z = Math.sin(a) * 5.0;
      const ease = Math.min(1, row * 12, (1 - row) * 12);
      boat.position.set(dock.x + (x - dock.x) * ease, Math.sin(t * 2) * 0.03, dock.z + (z - dock.z) * ease);
      boat.rotation.y = ease > 0.5 ? Math.atan2(-Math.sin(a), Math.cos(a)) : dock.ry;
      if (row >= 1) { row = -1; boat.position.set(dock.x, 0, dock.z); boat.rotation.y = dock.ry; if (rower) { const r = rower; rower = null; alight(r, JETTY.end.x - Math.sin(jry) * 0.6, JETTY.end.z - Math.cos(jry) * 0.6, jry + Math.PI); } }
    } else boat.position.y = Math.sin(t * 1.6) * 0.03;
  });
}

export { LAKE, useKit };
