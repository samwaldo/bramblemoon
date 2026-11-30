// The castle's outer grounds (version 46, castle stage 1; moved out of main.js in version 48): the curving curtain wall
// with its towers and outer gatehouse, the stream in front of it under a stone bridge, and the hills far beyond.
// Built into the castle's static batch (SB) and its world group, which main.js hands in through the kit.
import * as THREE from 'three';
import { TAU, V3, mulberry32 } from '../engine/util.js';
import { Batch, G, boxGeo, cylGeo, mesh, portalGeo } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { NATURE_MAT, fruitGeo, treeKinds } from '../engine/nature.js';
import { CASTLE } from './castle.js';
import { PLACES } from '../engine/places.js';
import { sourcedProp } from '../engine/assets.js';
import { AudioSys } from '../engine/audio.js';
import { storyWater } from '../engine/water.js';
import { RIDE_LINES } from '../content/lines.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let Cam, FX, HIT_MAT, SB, View, addFlag, addProp, alight, blockCircle, board, hazeMat, narrate, onTick, ribbon, roofGeo, world;
function useKit(k) { ({ Cam, FX, HIT_MAT, SB, View, addFlag, addProp, alight, blockCircle, board, hazeMat, narrate, onTick, ribbon, roofGeo, world } = k); }

// A curving curtain wall now rings the whole castle (the moat, the meadow and the tea lawn inside it), following the
// lie of the land rather than a rectangle, with round and square towers of different heights and an outer gatehouse
// where the road leaves. In front of it a stream winds across the land under a stone bridge, and rolling hills rise
// beyond the woods. Today's rooms are the upper ward inside it, unchanged. Nothing here is walked on but the road.
const OUTER = { pts: null, gate: V3(0.8, 0, 31), postern: V3(0, 0, -52.6), stream: null,
  cragTop: V3(-43, 20, -33) };           // the top of the witch's tower on the crag (set by src/places/crag.js since version 117)   // (the postern: a little back gate in the north wall, version 100)
// the witch's crag (version 58) stands outside the north-west corner; the far woods keep clear of it (inClearing)
const CRAG = [-42, -32.5];   // (version 117: the crag is a big hill you climb now, src/places/crag.js)
const FAIRY = [24, -36.5];   // Iris's fairy house (version 59; moved north-east in version 95, for the Royal Wing)
const CLEARINGS = [[CRAG[0], CRAG[1], 17]];
const inClearing = (x, z) => CLEARINGS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
// (version 100: the stream runs down from the snowy mountains in the north-west, past the witch's crag, as on the world map)
const STREAM_CTRL = [[-88, -84], [-73, -63], [-61, -42], [-54, -20], [-51, 2], [-43, 22], [-30, 38.5], [-12, 35], [1.3, 34.5], [16, 33.8], [34, 30.5], [52, 34], [78, 31], [120, 38], [170, 33]];
const STREAM_PTS = new THREE.CatmullRomCurve3(STREAM_CTRL.map(([x, z]) => V3(x, 0, z))).getSpacedPoints(300);
const nearStream = (x, z) => STREAM_PTS.reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), 1e9);
// (version 95: the north side pushed out round the Royal Wing; the corner tower by the crag stays where it was, for its bridge)
const OUTER_CTRL = [[0.8, 31], [12, 30.5], [24, 27.5], [33, 18], [37.5, 4], [35, -10], [33, -28], [24, -44], [8, -52], [-8, -52.5], [-20, -46], [-27, -26], [-35.5, -13], [-38, 2], [-34.5, 16], [-25, 26.5], [-12, 30.8]];
function insideOuter(x, z, margin = 0) {   // inside the outer wall (with a margin outwards)
  const P = OUTER.pts; let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; }
  if (inside || !margin) return inside;
  return P.some(([px, pz]) => Math.hypot(px - x, pz - z) < margin);
}
// The wall is built in sectors round the ring (by angle from the castle's middle), each its own group that sinks like the
// castle's walls when it stands between the camera and where it is looking, close up (version 48: it hid the paddock).
const SECTORS = 8;
function buildOuterWall() {
  const curve = new THREE.CatmullRomCurve3(OUTER_CTRL.map(([x, z]) => V3(x, 0, z)), true, 'centripetal');
  const N = 150, pts = curve.getSpacedPoints(N).slice(0, N); OUTER.pts = pts.map((p) => [p.x, p.z]);
  const stone = MAT.stone, cap = MAT.stoneCap, H = 3.0, T = 1.1;
  const secs = [];
  for (let k = 0; k < SECTORS; k++) {
    const a = (k + 0.5) / SECTORS * TAU, group = new THREE.Group(); group.userData.keep = true; world.add(group);
    secs.push({ b: new Batch(), group, n: V3(Math.cos(a), 0, Math.sin(a)), sum: V3(0, 0, 0), cnt: 0, deco: [] });
  }
  const secOf = (x, z) => { const s = secs[Math.floor((((Math.atan2(z, x) / TAU) % 1 + 1) % 1) * SECTORS) % SECTORS]; s.sum.x += x; s.sum.z += z; s.cnt++; return s; };
  const gi = pts.reduce((bi, p, i) => (p.distanceTo(OUTER.gate) < pts[bi].distanceTo(OUTER.gate) ? i : bi), 0);
  const pi = pts.reduce((bi, p, i) => (p.distanceTo(OUTER.postern) < pts[bi].distanceTo(OUTER.postern) ? i : bi), 0);
  OUTER.postern.copy(pts[pi]);
  const inGate = (i) => { const d = Math.min(Math.abs(i - gi), N - Math.abs(i - gi)), e = Math.min(Math.abs(i - pi), N - Math.abs(i - pi)); return d <= 2 || e <= 1; };
  // the wall: a stone piece between each pair of points, a cap along its top and crenellations on the outside edge
  for (let i = 0; i < N; i++) {
    const a = pts[i], c = pts[(i + 1) % N]; if (inGate(i) || inGate(i + 1)) continue;
    const len = a.distanceTo(c) + 0.06, mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, ry = Math.atan2(c.x - a.x, c.z - a.z), b = secOf(mx, mz).b;
    b.add(boxGeo(T, H, len), stone, mx, H / 2, mz, 0, ry, 0);
    b.add(boxGeo(T + 0.2, 0.18, len), cap, mx, H + 0.05 + (i % 2) * 0.008, mz, 0, ry, 0);   // (alternate caps a hair higher where they overlap: version 120)
    const ox = Math.cos(ry) * (T / 2 - 0.15), oz = -Math.sin(ry) * (T / 2 - 0.15), out = insideOuter(mx + ox * 4, mz + oz * 4) ? -1 : 1;
    if (i % 2 === 0) b.add(boxGeo(0.32, 0.42, Math.min(len * 0.55, 0.8)), cap, mx + ox * out, H + 0.35, mz + oz * out, 0, ry, 0);
  }
  // the towers, at the bends: round ones with pointed roofs and square ones with battlements, of different heights
  const roofs = [MAT.roofBlue, MAT.roofRed || MAT.roofBlue], flags = [0xe2557a, 0x2f8f8a, 0xf0c35a, 0x7a68d0];
  const deco = (sec, o) => { sec.deco.push(o); return o; };
  OUTER_CTRL.forEach(([x, z], k) => {
    if (k === 0) return;   // the gate has its own towers
    const round = k % 3 !== 1, h = 5.2 + ((k * 7) % 5) * 0.7, sec = secOf(x, z), b = sec.b;
    if (round) {
      const r = 1.5 + (k % 2) * 0.4;
      b.add(cylGeo(r, r + 0.15, h, 18), stone, x, h / 2, z); b.add(cylGeo(r + 0.2, r + 0.05, 0.36, 18), cap, x, h - 0.15, z);
      deco(sec, mesh(roofGeo(r + 0.45, 2.6 + (k % 3) * 0.6), roofs[k % 2], x, h + 1.3 + (k % 3) * 0.3, z, sec.group));
      deco(sec, addFlag(sec.group, x, h + 2.6 + (k % 3) * 0.6, z, flags[k % flags.length], 1.0));
    } else {
      const w = 3.2;
      b.add(boxGeo(w, h, w), stone, x, h / 2, z); b.add(boxGeo(w + 0.3, 0.3, w + 0.3), cap, x, h + 0.1, z);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = i * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a); b.add(boxGeo(0.62, 0.5, 0.42), cap, x + nx * (w / 2 - 0.2) + nz * s * w * 0.28, h + 0.5, z + nz * (w / 2 - 0.2) - nx * s * w * 0.28, 0, a, 0); }
      deco(sec, addFlag(sec.group, x, h + 0.2, z, flags[k % flags.length], 1.1));
    }
  });
  // the outer gatehouse over the road: two round towers and an arch with the castle's colours over it
  const g = OUTER.gate, ry = Math.atan2(pts[(gi + 1) % N].x - pts[(gi - 1 + N) % N].x, pts[(gi + 1) % N].z - pts[(gi - 1 + N) % N].z), gs = secOf(g.x, g.z);
  for (const s of [-1, 1]) {
    const x = g.x + Math.sin(ry) * 3.4 * s, z = g.z + Math.cos(ry) * 3.4 * s;
    gs.b.add(cylGeo(1.7, 1.85, 6.6, 20), stone, x, 3.3, z); gs.b.add(cylGeo(1.95, 1.8, 0.36, 20), cap, x, 6.5, z);
    deco(gs, mesh(roofGeo(2.2, 3.4), MAT.roofBlue, x, 6.6 + 1.7, z, gs.group)); deco(gs, addFlag(gs.group, x, 9.9, z, 0xe2557a, 1.2));
  }
  const arch = portalGeo(4.2, 2.8, 0.9, 0.5, 1.3, 0.6); arch.translate(0, 0, -0.65);
  gs.b.add(arch, stone, g.x, 0, g.z, 0, ry - Math.PI / 2, 0);
  // the postern in the north wall (version 100): two little turrets under green roofs and an arch, its oak door open
  // onto the path north to the forest and the mountains
  const q = OUTER.postern, qry = Math.atan2(pts[(pi + 1) % N].x - pts[(pi - 1 + N) % N].x, pts[(pi + 1) % N].z - pts[(pi - 1 + N) % N].z), qs = secOf(q.x, q.z);
  for (const s of [-1, 1]) {
    const x = q.x + Math.sin(qry) * 2.5 * s, z = q.z + Math.cos(qry) * 2.5 * s;
    qs.b.add(cylGeo(1.15, 1.25, 4.6, 16), stone, x, 2.3, z); qs.b.add(cylGeo(1.35, 1.2, 0.3, 16), cap, x, 4.5, z);
    deco(qs, mesh(roofGeo(1.55, 2.4), MAT.roofTeal || MAT.roofBlue, x, 4.6 + 1.2, z, qs.group)); deco(qs, addFlag(qs.group, x, 7.0, z, 0x58b377, 0.9));
  }
  const parch = portalGeo(2.6, 2.4, 0.9, 0.45, 0.9, 0.5); parch.translate(0, 0, -0.45);
  qs.b.add(parch, stone, q.x, 0, q.z, 0, qry - Math.PI / 2, 0);
  qs.b.add(boxGeo(1.1, 2.0, 0.08), MAT.woodDark || MAT.wood, q.x + Math.sin(qry) * 1.05 - Math.cos(qry) * 0.55, 1.0, q.z + Math.cos(qry) * 1.05 + Math.sin(qry) * 0.55, 0, qry - 0.9, 0);
  // each sector sinks only when it is near where the camera looks, and the camera is close in
  for (const s of secs) {
    s.b.build(s.group);
    const c = s.cnt ? V3(s.sum.x / s.cnt, 0, s.sum.z / s.cnt) : s.n.clone().multiplyScalar(30);
    CASTLE.walls.push({ group: s.group, n: s.n, k: 1, deco: s.deco, near: (goal, view) => view < 44 && Math.hypot(goal.x - c.x, goal.z - c.z) < 21 });
  }
}
function buildStream() {
  // a stream winding across the land in front of the outer wall, under a stone bridge on the road
  const C = new THREE.CatmullRomCurve3(STREAM_CTRL.map(([x, z]) => V3(x, 0, z)));
  OUTER.stream = C;
  // (version 102: storybook water, its sandy banks and its flow drawn by one shader: src/engine/water.js)
  const w = ribbon(C, 5.4, 0.014, storyWater({ ribbon: 5.4, bank: 0.9, fade: 1.6, wobble: 0.22, flow: [0.0, 0.0], hazy: true }), 240); w.userData.noAO = true; w.userData.keep = true;
  // the bridge: a stone deck with low parapets and a hump of arches either side
  const b = SB, [bx, bz] = [1.35, 34.5], deck = MAT.flag || MAT.stone;
  b.add(boxGeo(4.4, 0.12, 6.2), deck, bx, 0.06, bz);
  for (const s of [-1, 1]) { b.add(boxGeo(0.35, 0.6, 6.2), MAT.stone, bx + s * 2.3, 0.3, bz); b.add(boxGeo(0.45, 0.1, 6.3), MAT.stoneCap, bx + s * 2.3, 0.64, bz); }
}
function buildHills() {
  // rolling hills beyond the woods, fading into the haze: the castle and its village sit up high in the middle
  const m = hazeMat(MAT.grass), r = mulberry32(777);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + r() * 0.3, d = 120 + r() * 35, x = Math.cos(a) * d * 1.1 + 20, z = Math.sin(a) * d + 30;
    if (z < -20 && x < 70) { r(); r(); r(); r(); continue; }   // (the north is Bramblemoon Forest and the snowy mountains now, version 100)
    const h = mesh(G.sph, m, x, -6 - r() * 4, z, world, { cast: false }); h.scale.set(28 + r() * 26, 14 + r() * 8, 22 + r() * 18); h.rotation.y = r() * TAU; h.userData.noAO = true;
  }
}

// the orchard (version 48, castle stage 2): rows of apple, pear and plum trees on the north lawn behind the castle,
// beyond the Royal Wing since version 95, with fruit in the grass and a ladder against one tree
function buildOrchard() {
  const b = SB, r = mulberry32(919), TK = treeKinds('mid');
  const fruit = [MAT.plain(0xe0443a, { roughness: 0.5 }), MAT.plain(0xf2c14e, { roughness: 0.5 }), MAT.plain(0x7a68d0, { roughness: 0.5 })];
  for (const [row, z] of [[0, -43], [1, -47]]) for (let i = 0; i < 9; i++) {
    const x = -18 + i * 5 + (row ? 2.5 : 0) + (r() - 0.5) * 0.8, zz = z + (r() - 0.5) * 0.8;
    if (!insideOuter(x, zz - 2.5) || Math.abs(x) > 23) continue;
    if (Math.hypot(x - FAIRY[0], zz - FAIRY[1]) < 3.6) continue;   // (the fairy house's corner)
    if (Math.hypot(x + 24.2, zz + 21.8) < 5.6) continue;   // (the treehouse's corner)
    if (Math.abs(x) < 2.8 || x < -14) continue;   // (the paths from the ballroom's balcony doors to the postern, version 100, and to the Witch's Tower, version 101)
    const s = 0.85 + r() * 0.25, ry = r() * TAU;
    for (const [geo, key, y] of TK[0]) b.add(geo, NATURE_MAT[key], x, y * s, zz, 0, ry, 0, s, s, s);
    b.add(fruitGeo(20 + i + row * 9, 12), fruit[(i + row) % 3], x, 0, zz, 0, ry, 0, s, s, s);
    for (let k = 0; k < 3; k++) { const a = r() * TAU; b.add(G.sphLo, fruit[(i + row) % 3], x + Math.cos(a) * (0.6 + r()), 0.08, zz + Math.sin(a) * (0.6 + r()), 0, 0, 0, 0.1, 0.1, 0.1); }
  }
  // a ladder against a tree, and a wheelbarrow of apples
  const OZ = -20.6;   // (version 95: the orchard moved this far north)
  b.add(boxGeo(0.06, 2.4, 0.06), MAT.wood, 6.6, 1.15, -22.0 + OZ, 0.3, 0, 0); b.add(boxGeo(0.06, 2.4, 0.06), MAT.wood, 7.2, 1.15, -22.0 + OZ, 0.3, 0, 0);
  for (let k = 0; k < 6; k++) b.add(boxGeo(0.6, 0.05, 0.05), MAT.wood, 6.9, 0.25 + k * 0.36, -22.0 + OZ - 0.1 - k * 0.11);
  b.add(boxGeo(1.0, 0.35, 0.7), MAT.woodDark, -8.0, 0.5, -24.4 + OZ); b.add(cylGeo(0.25, 0.25, 0.08, 10), MAT.woodDark, -8.6, 0.25, -24.4 + OZ, 0, 0, Math.PI / 2);
  for (let k = 0; k < 7; k++) b.add(G.sphLo, fruit[0], -8.2 + (k % 4) * 0.2, 0.72, -24.55 + OZ + (k > 3 ? 0.25 : 0), 0, 0, 0, 0.11, 0.11, 0.11);
}

// ---------- the meadow's toys (version 54): props built by Meshy from storybook pictures painted for them ----------
// (tools/char_sheet.py carriage|balloon, then image-to-3d with smart topology, then tools/models/shrink_glb.py; task ids
// in assets/CREDITS.md). Each stands on the meadow inside the outer wall, clear of the ways friends walk, and does
// something when tapped: the golden pumpkin carriage goes for a little drive, the rainbow balloon floats up and away
// and drifts back down.
function buildMeadowToys() {
  // the golden pumpkin carriage, on the west of the meadow, its door to the camera: tap it and it drives a little loop
  const car = sourcedProp('props/carriage', 2.3);
  if (car) {
    const home = V3(-4.6, 0, 27.3); car.position.copy(home); car.rotation.y = 0.5; world.add(car); blockCircle(home.x, home.z, 1.6);
    let drive = -1, trip = null;
    // (version 128) with a friend aboard (standing on the step at its front), it drives the whole road to the village,
    // sets them down by the square, and goes home again empty
    const tripTo = () => { const P = PLACES.village.portal; if (!P) return null; const pts = [home.clone(), V3(0.2, 0, 29.5), ...P.castleSide.slice(1).map((p) => p.clone()), P.placeSide[0].clone(), P.foot.clone()]; return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3); };
    const faceAlong = (curve, u) => { const d = curve.getTangentAt(Math.min(0.999, Math.max(0.001, u))); return Math.atan2(-d.z, d.x); };
    onTick((t, dt) => {
      if (!trip) return;
      const L = trip.curve.getLength(); trip.u = Math.min(1, trip.u + dt * 3.4 / L);
      const u = trip.back ? 1 - trip.u : trip.u, p = trip.curve.getPointAt(u);
      car.position.set(p.x, Math.abs(Math.sin(t * 9)) * 0.04, p.z); car.rotation.y = faceAlong(trip.curve, u) + (trip.back ? Math.PI : 0);
      if (Math.random() < dt * 3) FX.burst('sparkle', car.position.clone().add(V3(0, 0.3, 0)), 2, { color: 0xffe39a });
      if (trip.u >= 1 && !trip.back) { const r = trip.rider, q = trip.curve.getPointAt(1); trip = { curve: trip.curve, u: 0, back: true }; if (r) alight(r, q.x + 1.4, q.z + 0.8, 0.4); }
      else if (trip.u >= 1) { trip = null; car.position.copy(home); car.rotation.y = 0.5; }
    });
    addProp(car, 'carriage', (who) => {
      if (drive >= 0 || trip) return;
      if (who && who.def && board) { const curve = tripTo(); if (curve) { trip = { curve, u: 0, back: false, rider: who }; board(who, car, V3(1.05, 0.3, 0), Math.PI / 2); narrate && narrate(RIDE_LINES.carriage); AudioSys.bell && AudioSys.bell(784, 0, 0.1, 1.2); AudioSys.bell && AudioSys.bell(988, 0.25, 0.1, 1.2); return; } }
      drive = 0; AudioSys.bell && AudioSys.bell(784, 0, 0.1, 1.2); AudioSys.bell && AudioSys.bell(988, 0.25, 0.1, 1.2); FX.burst('sparkle', car.position.clone().add(V3(0, 2, 0)), 20, { color: 0xffe39a }); });
    onTick((t, dt) => {
      if (drive < 0) return;
      drive = Math.min(1, drive + dt * 0.16); const a = drive * TAU, r = 1.6;   // a small circle out and back to where it stood
      car.position.set(home.x + Math.sin(a) * r, Math.abs(Math.sin(t * 9)) * 0.04, home.z + (1 - Math.cos(a)) * r * -0.6);
      car.rotation.y = 0.5 + Math.sin(a) * 0.4 + (drive < 1 ? Math.sin(t * 9) * 0.015 : 0);
      if (Math.random() < dt * 3) FX.burst('sparkle', car.position.clone().add(V3(0, 0.3, 0)), 2, { color: 0xffe39a });
      if (drive >= 1) { drive = -1; car.position.copy(home); car.rotation.y = 0.5; }
    });
  }
  // the treehouse (version 55), in the orchard's north-west corner: tapped, the tree shakes and rustles and its flag flutters
  const th = sourcedProp('props/treehouse', 6.4);
  if (th) {
    const home = V3(-24.2, 0, -21.8); th.position.copy(home); th.rotation.y = 0.55; world.add(th); blockCircle(home.x, home.z, 1.4);
    let shake = 0;
    addProp(th, 'treehouse', () => { shake = 1.6; AudioSys.rustle && AudioSys.rustle(); FX.burst('sparkle', home.clone().add(V3(0, 4.6, 0)), 16, { color: 0x9fe0c8 }); FX.burst('heart', home.clone().add(V3(0, 3.8, 0)), 3); });
    onTick((t, dt) => { if (shake <= 0) return; shake = Math.max(0, shake - dt); th.rotation.z = Math.sin(t * 22) * 0.025 * shake; th.rotation.x = Math.cos(t * 17) * 0.015 * shake; });
  }
  // (the witch's crag stood here, a sourced model, from version 58 to 116; since version 117 it is a place you climb: src/places/crag.js)
  // Iris's fairy house (version 59): a red-spotted toadstool with a rainbow flag in the orchard's north-east corner;
  // tapped, rainbow sparkles pour from its chimney and it gives a little hop
  const fh = sourcedProp('props/fairyhouse', 2.7);
  if (fh) {
    const [hx, hz] = FAIRY; fh.position.set(hx, 0, hz); fh.rotation.y = 0.35; world.add(fh); blockCircle(hx, hz, 1.4);
    let hop = 0;
    addProp(fh, 'fairyhouse', () => { hop = 1; FX.burst('rainbow', V3(hx + 0.4, 2.6, hz - 0.2), 24); FX.burst('sparkle', V3(hx, 1.4, hz + 1), 14, { color: 0xffe39a }); AudioSys.magic && AudioSys.magic('iris'); });
    onTick((t, dt) => { if (hop <= 0) return; hop = Math.max(0, hop - dt * 1.8); fh.position.y = Math.abs(Math.sin(hop * Math.PI * 2)) * 0.25 * hop; fh.scale.set(1 + hop * 0.05, 1 - hop * 0.05, 1 + hop * 0.05); });
  }
  // the rainbow hot-air balloon, east of the gate road: it sways on its ropes, and tapped it floats up, drifts round and comes back down
  const bal = sourcedProp('props/balloon', 4.4);
  if (bal) {
    const home = V3(9.2, 0, 27.6); bal.position.copy(home); world.add(bal); blockCircle(home.x, home.z, 1.0);
    let fly = -1, rider = null, view0 = 0;
    // (version 128) with a friend: they climb into the basket and it flies them all the way round the castle, high up,
    // the camera going with them for a view of the whole kingdom, and lands back where it stood
    const C0 = V3(0, 0, 2), R0 = Math.hypot(home.x - C0.x, home.z - C0.z), A0 = Math.atan2(home.z - C0.z, home.x - C0.x);
    addProp(bal, 'balloon', (who) => {
      if (fly >= 0) return; fly = 0; AudioSys.whoosh && AudioSys.whoosh(); FX.burst('rainbow', home.clone().add(V3(0, 1, 0)), 20);
      if (who && who.def && board) { rider = who; board(who, bal, V3(0, 0.14, 0)); view0 = Cam.viewGoal; if (Cam.follow === who) Cam.viewGoal = 54; narrate && narrate(RIDE_LINES.balloon); }
    });
    onTick((t, dt) => {
      bal.rotation.z = Math.sin(t * 0.9) * 0.025; bal.rotation.x = Math.cos(t * 0.7) * 0.02;
      if (fly < 0) { bal.position.y = 0; return; }
      if (rider) {   // the long way round, with a passenger
        fly = Math.min(1, fly + dt / 44); const up = smooth(0, 0.14, fly) * (1 - smooth(0.86, 1, fly)), a = A0 + TAU * smooth(0.1, 0.9, fly);
        bal.position.set(C0.x + Math.cos(a) * R0, up * 15, C0.z + Math.sin(a) * R0); bal.rotation.y = -a;
        if (Math.random() < dt * 4) FX.burst('sparkle', bal.position.clone().add(V3(0, 2.5, 0)), 2, { color: 0xffe39a });
        if (fly >= 1) { fly = -1; bal.position.copy(home); bal.rotation.y = 0; const r = rider; rider = null; alight(r, 5.4, 23.4, 0.3); if (Cam.follow === r && view0) Cam.viewGoal = view0; FX.burst('sparkle', home.clone().add(V3(0, 0.5, 0)), 14); }
        return;
      }
      fly = Math.min(1, fly + dt / 16); const up = Math.sin(Math.min(fly, 1) * Math.PI), a = fly * TAU;
      bal.position.set(home.x + Math.sin(a) * 6 * up, up * 13, home.z - (1 - Math.cos(a)) * 5 * up);
      if (fly >= 1) { fly = -1; bal.position.copy(home); FX.burst('sparkle', home.clone().add(V3(0, 0.5, 0)), 14); }
    });
  }
}

export { OUTER, buildHills, buildMeadowToys, inClearing, buildOrchard, buildOuterWall, buildStream, insideOuter, nearStream, useKit };
