// The Caves and Mines (version 68, the last of the world map's "coming soon" places): a mine entrance in the rocks north
// of the lake leads down into a great cavern lit by glowing crystals and lanterns. A little railway runs in a loop round
// the cavern floor with a mine cart heaped with gems (tap it and it rattles round the loop), an underground pool where
// glowing fish swim (tap it: one jumps), gem veins sparkling in the rock walls (tap the big one and gems shower out),
// clusters of singing crystals (tap them: they chime), and a mole miner in a helmet pottering about the cart
// (src/content/critters.js). Indoors on its own plot with its own dim light, the same at any time of day. Its parent is
// the lake, so friends walk round the lake's north shore and in at the mine entrance.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { RIDE_LINES, CAVE_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32, smoothstep } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mergeGeos, mesh } from '../engine/geometry.js';
import { rockGeo, rockMat } from '../engine/rocks.js';
import { MAT } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { sourcedProp } from '../engine/assets.js';
import { storyWater } from '../engine/water.js';

let FX, Glow, HIT_MAT, View, addProp, alight, board, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, Glow, HIT_MAT, View, addProp, alight, board, onTick, pickLine, sayLine, spot } = k); }

const MOUTH = { x: 54.6, z: -11.4 };   // the mine entrance on the lake's north side (the lake's own ground)
const GEMS = [0xff8fb8, 0x8fd0ff, 0x9fe0a0, 0xffd27a, 0xc8a8ff, 0xff9f7a];
const CAVES = definePlace({
  id: 'caves', name: 'The Caves and Mines', parent: 'lake', floor: -1, key: 'c',
  models: ['props/cavemouth', 'props/minecart', 'props/crystals', 'rocks/namaqualand_boulder_03', 'rocks/moon_rock_02', 'rocks/moon_rock_06'],
  ground: (x, z) => caveG(x - CAVES.x, z),   // (version 118: the back of the cavern is a raised terrace)
  button: { icon: 'pot', label: 'Caves', go: 'Go down into the Caves and Mines', back: 'Go back up to the lake' },
  // cool teal and violet light from the crystals, warm lanterns: the same at any time of day
  light: { sun: 0x9fd8ff, sunI: 0.9, sky: 0x6a7ab8, ground: 0x241d38, hemiI: 0.75, amb: 0.16, exposure: 1.3, fog: 0x141a2a, env: 0.08,
    top: '#1f2a45', bot: '#0a0c15', lift: [0.02, 0.03, 0.07], gain: [1.02, 1.0, 1.05], sat: 1.15, con: 1.08, vig: 0.5, bl: 0.85, bt: 0.75 },
  music: { bpm: 72, per: 8, root: 57, prog: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 10, 14]], lead: 'flute', arp: 'harp', dens: 0.38 },
  narration: CAVE_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - MOUTH.x - 2.6, z - MOUTH.z - 0.2) < 1.4,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.4, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, MOUTH.x + 2.6, 0.07, MOUTH.z + 0.2, PLACES.lake.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(9.5, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = CAVE_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildCaves(); },
});
CAVES.camera = { home: [CAVES.x, 0, 0.5], zoom: 0.62, min: 14, max: 36, bounds: [CAVES.x - 11, CAVES.x + 11, -10, 11] };
CAVES.labelAt = [CAVES.x, 6.0, -10];
CAVES.doorLabel = [MOUTH.x, 4.6, MOUTH.z];
const CP = (lx, y, lz) => V3(CAVES.x + lx, y, lz);
// the way in: from the lake's west shore, north round the small pool to the mine entrance; in at the cavern's south-east
CAVES.portal = { outside: V3(49.4, 0, -6.6), castleSide: [V3(51.2, 0, -9.6), V3(55.4, 0, -9.8), V3(MOUTH.x + 2.6, 0, MOUTH.z + 0.2)], arrive: CP(7.2, 0, 8.0), placeSide: [CP(5.0, 0, 5.6)], foot: CP(5.0, 0, 5.6) };

const C_ROCK = { rock: 0x6a6280, rock2: 0x7e7494, rock3: 0x544d68 };
const C = { rock: 0x6a6280, rock2: 0x7e7494, rock3: 0x544d68, floor: 0x5c5672, rail: 0x8a8a96, sleeper: 0x6e4a2a, lantern: 0xffc86a, water: 0x2f8fa8, wood: 0x7a5232 };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.9, ...o })); return m.get(k); }; })();
const glowMat = (c, k = 0.9) => MAT.plain(c, { emissive: c, emissiveIntensity: k, roughness: 0.3 });
const pick = (a) => a[(Math.random() * a.length) | 0];
const RAIL = { rx: 6.4, rz: 4.4, cx: 1.0, cz: 0.6 };   // the railway's oval
const onRail = (a) => [RAIL.cx + Math.cos(a) * RAIL.rx, RAIL.cz + Math.sin(a) * RAIL.rz];
// the cavern's wall (version 106): a wobbly edge with two deep side chambers, the crystal grotto to the west and the
// stream chamber to the north
const bump = (a, at, w, h) => { let d = Math.abs(((a - at) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); return h * Math.exp(-(d / w) * (d / w)); };
const caveR = (a) => 11.6 + 0.5 * Math.sin(a * 5 + 1) + bump(a, Math.PI * 1.03, 0.24, 4.2) + bump(a, Math.PI * 1.5, 0.22, 3.8);
// the floor (version 118): level at the front, rising up a long slope to a terrace across the back of the cavern, where
// the crystals and the gem vein are and down which the stream tumbles; friends walk up and down it (CAVES.ground)
const LIFT = 1.7;
const caveG = (lx, z) => LIFT * smoothstep(-4.4, -7.0, z + 0.6 * Math.sin(lx * 0.45));
const ROCK_PAL = { top: [0x8a84a8, 0x5f8f8a], side: [C_ROCK.rock, C_ROCK.rock2, C_ROCK.rock3], under: 0x2e2840 };

function buildCaves() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; CAVES.group = g;
  const X = CAVES.x, b = new Batch(), r = mulberry32(6868), posts = CAVES.posts;
  b.push(X, 0, 0);

  // ---- the cavern (version 118): a floor of dark stone that rises to a terrace at the back, walled with scanned
  // rocks from Poly Haven (src/engine/rocks.js) painted the cave's violets with pale and teal tops: tall cliffs round
  // the back and sides, low boulders at the front so you can see in, pebbles about the floor ----
  {
    const NA = 96, NR = 18, verts = [], cols = [], c = new THREE.Color(), grid = [];
    for (let j = 0; j <= NR; j++) { const row = []; for (let i = 0; i < NA; i++) { const a = i / NA * TAU, rr = (caveR(a) + 1.8) * Math.pow(j / NR, 0.85), x = Math.cos(a) * rr, z = Math.sin(a) * rr; row.push({ x, z, y: caveG(x, z) + (j === NR ? 0.4 : 0), rr }); } grid.push(row); }
    const tint = (v) => { const n = Math.sin(v.x * 0.7 + 1.3) * Math.sin(v.z * 0.6 - 0.4) + 0.4 * Math.sin(v.x * 1.9 + v.z * 1.3); return n > 0.55 ? 0x4d4762 : n < -0.6 ? 0x6a6486 : C.floor; };
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
      const p = grid[j][i], q = grid[j][(i + 1) % NA], u = grid[j + 1][(i + 1) % NA], w = grid[j + 1][i];
      for (const tri of j === 0 ? [[p, u, w]] : [[p, u, w], [p, q, u]]) {
        const m = { x: (tri[0].x + tri[1].x + tri[2].x) / 3, z: (tri[0].z + tri[1].z + tri[2].z) / 3 }, dy = Math.abs(tri[0].y - tri[1].y) + Math.abs(tri[1].y - tri[2].y);
        c.set(dy > 0.35 ? C.rock3 : tint(m)).multiplyScalar(0.95 + r() * 0.08);
        for (const v of tri) { verts.push(v.x, v.y, v.z); cols.push(c.r, c.g, c.b); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const fm = new THREE.Mesh(geo, MAT.plain(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.95 })); fm.position.x = X; fm.receiveShadow = true; fm.userData.keep = true; g.add(fm);
  }
  {
    const rocks = [], R2 = mulberry32(118), rock = (name, x, y, z, s, ry, sy = 1) => { const geo = rockGeo(name, x, y, z, s, ry, { tilt: 0.25, seed: 1200 + rocks.length, pal: ROCK_PAL, sy }); if (geo) rocks.push(geo); };
    for (let a = 0; a < TAU; a += 0.2 + R2() * 0.12) {
      const front = Math.cos(a) + Math.sin(a) > 0.6, side = Math.min(1, bump(a, Math.PI * 1.03, 0.4, 1) + bump(a, Math.PI * 1.5, 0.4, 1)), d = caveR(a) + 0.5 + R2() * 0.7;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = caveG(x, z) - 0.3, face = -a - Math.PI / 2;
      if (Math.hypot(x - 8.2, z - 9.2) < 2.6) continue;   // (the tunnel in)
      if (front) { rock('rocks/namaqualand_boulder_03', x, y - 0.2, z, 0.75 + R2() * 0.45, face + R2()); continue; }
      const s1 = (1.7 + R2() * 0.7) * (1 - 0.4 * side);   // (big boulders piled up into walls: solid all round, unlike the scanned cliff faces)
      rock('rocks/namaqualand_boulder_03', x, y - 0.5, z, s1, face + (R2() - 0.5) * 0.8, 1.5);
      if (R2() < 0.75) rock('rocks/namaqualand_boulder_03', x + Math.cos(a) * 1.2, y + s1 * 1.6, z + Math.sin(a) * 1.2, s1 * (0.7 + R2() * 0.3), R2() * TAU, 1.3);   // (and piled higher behind)
    }
    for (let i = 0; i < 26; i++) {   // pebbles and stones about the edges of the floor
      const a = R2() * TAU, d = 7.4 + R2() * (caveR(a) - 7.6), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - 8.2, z - 9.2) < 3) continue;
      rock(R2() < 0.5 ? 'rocks/moon_rock_02' : 'rocks/moon_rock_06', x, caveG(x, z) - 0.05, z, 2.5 + R2() * 4, R2() * TAU, 0.7);
    }
    for (const sd of [-1, 1]) { const a = Math.PI / 4, x = 8.6 + Math.cos(a) * sd * 2.4, z = 9.4 - Math.sin(a) * sd * 2.4; rock('rocks/namaqualand_boulder_03', x, -0.3, z, 1.2, R2() * TAU, 1.5); }   // (either side of the tunnel's frame)
    if (rocks.length) { const m = new THREE.Mesh(mergeGeos(rocks), rockMat()); m.position.x = X; m.castShadow = true; m.receiveShadow = true; m.userData.keep = true; g.add(m); }
  }
  // the tunnel mouth they come in by, at the south-east: two rocks and a wooden frame
  b.push(8.6, 0, 9.4, Math.PI / 4);
  for (const s of [-1, 1]) b.add(boxGeo(0.3, 2.6, 0.3), paint(C.wood), s * 1.2, 1.3, 0);
  b.add(boxGeo(2.8, 0.3, 0.34), paint(C.wood), 0, 2.6, 0);
  b.pop();
  // gem veins in the walls: little glowing points of colour, a few big ones
  const veinMats = GEMS.map((c) => glowMat(c, 0.7)), gemGeo = new THREE.OctahedronGeometry(1, 0);
  const veins = [];
  for (let i = 0; i < 60; i++) {
    const a = Math.PI * (0.9 + r() * 1.3), d = caveR(a) - 0.4 + r() * 0.8, s = 0.08 + r() * 0.14;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = caveG(x, z) + 0.4 + r() * 3.6, m = veinMats[i % GEMS.length];
    b.add(gemGeo, m, x, y, z, r() * 3, r() * 3, 0, s, s * 1.4, s);
    if (i % 6 === 0) veins.push([x, y, z, GEMS[i % GEMS.length]]);
  }
  // stalagmites rising from the floor near the walls
  for (let i = 0; i < 16; i++) { const a = Math.PI * (0.85 + r() * 1.4), d = 9 + r() * 1.6, h = 0.8 + r() * 1.8; b.add(new THREE.ConeGeometry(0.25 + h * 0.12, h, 6), paint(C.rock2), Math.cos(a) * d, caveG(Math.cos(a) * d, Math.sin(a) * d) + h / 2 - 0.1, Math.sin(a) * d, 0, r() * 6, 0); posts.push([X + Math.cos(a) * d, Math.sin(a) * d, 0.5]); }

  // ---- the side chambers (version 106) ----
  { // the crystal grotto to the west: big glowing crystals, and the dark mouth of a tunnel going on into the hill
    const ga = Math.PI * 1.03, gx = Math.cos(ga) * 13.4, gz = Math.sin(ga) * 13.4;
    for (let k = 0; k < 9; k++) { const c = GEMS[k % GEMS.length], h = 0.8 + r() * 1.8, ox = (r() - 0.5) * 3.2, oz = (r() - 0.5) * 3.4; b.add(new THREE.ConeGeometry(0.22 + h * 0.12, h, 6), glowMat(c, 0.75), gx + ox + 0.8, h / 2, gz + oz, (r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); }
    const tm = new THREE.CircleGeometry(1.4, 20, 0, Math.PI); b.add(tm, MAT.plain(0x120e1c, { roughness: 1 }), Math.cos(ga) * (caveR(ga) + 0.4), 0.0, Math.sin(ga) * (caveR(ga) + 0.4), 0, Math.PI / 2 + 0.1, 0);
    // the railway's spur, running off the oval into the tunnel
    const s0 = [RAIL.cx - RAIL.rx, RAIL.cz], s1 = [Math.cos(ga) * (caveR(ga) + 0.2), Math.sin(ga) * (caveR(ga) + 0.2)], len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), ry = Math.atan2(s1[0] - s0[0], s1[1] - s0[1]);
    for (let k = 0; k < len / 0.55; k++) { const t = k * 0.55 / len; b.add(boxGeo(0.95, 0.06, 0.2), paint(C.sleeper), s0[0] + (s1[0] - s0[0]) * t, 0.04, s0[1] + (s1[1] - s0[1]) * t, 0, ry, 0); }
    for (const off of [-0.32, 0.32]) b.add(boxGeo(0.07, 0.07, len), paint(C.rail, { metalness: 0.5, roughness: 0.4 }), (s0[0] + s1[0]) / 2 + Math.cos(ry) * off, 0.1, (s0[1] + s1[1]) / 2 - Math.sin(ry) * off, 0, ry, 0);
    posts.push([X + gx + 0.8, gz, 1.8]);
  }
  { // the stream chamber to the north: an underground stream from rock to rock under a little wooden footbridge
    // (it runs out of the rocks and round the back of the cavern behind the pool, under the footbridge)
    const curve = new THREE.CatmullRomCurve3([1.06, 1.14, 1.22, 1.3, 1.38, 1.46].map((k, i) => { const a = Math.PI * k, rr = 9.7 + (i % 2) * 0.5; return V3(Math.cos(a) * rr, 0, Math.sin(a) * rr); }));
    const N = 40, pos = [], uv = [], idx = []; let len = 0, prev = null;
    for (let i = 0; i <= N; i++) { const p = curve.getPoint(i / N), t = curve.getTangent(i / N); if (prev) len += p.distanceTo(prev); prev = p; pos.push(p.x - t.z * 1.1, caveG(p.x - t.z * 1.1, p.z + t.x * 1.1) + 0.05, p.z + t.x * 1.1, p.x + t.z * 1.1, caveG(p.x + t.z * 1.1, p.z - t.x * 1.1) + 0.05, p.z - t.x * 1.1); /* (tumbling down the slope: version 118) */ uv.push(0, len / 2.2, 1, len / 2.2); if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals();
    const sw = mesh(sg, storyWater({ deep: 0x0f5f80, shallow: 0x3fc8e0, ribbon: 2.2, bank: 0.3, fade: 0.6, glow: 0.08, wobble: 0.1, bankCol: 0x5c5672 }), X, 0, 0, g, { cast: false }); sw.userData.noAO = true; sw.userData.keep = true;
    const bp = curve.getPoint(0.5), bt = curve.getTangent(0.5), bry = Math.atan2(bt.x, bt.z);
    b.push(bp.x, caveG(bp.x, bp.z), bp.z, bry + Math.PI / 2);
    for (let k = 0; k < 7; k++) b.add(boxGeo(0.34, 0.08, 1.1), paint(C.wood), -1.05 + k * 0.35, 0.22 + Math.sin(k / 6 * Math.PI) * 0.14, 0);
    for (const sd of [-1, 1]) { b.add(boxGeo(2.4, 0.06, 0.06), paint(C.sleeper), 0, 0.72, sd * 0.52); for (const x of [-1.1, 0, 1.1]) b.add(boxGeo(0.07, 0.55, 0.07), paint(C.sleeper), x, 0.48, sd * 0.52); }
    b.pop();
    for (const k of [0.3, 0.68, 0.9]) { const p = curve.getPoint(k); posts.push([X + p.x, p.z, 1.2]); }
  }
  // glow-worms on the walls, and the miners' things lying about
  const worm = glowMat(0x8ff8ff, 1.2);
  for (let i = 0; i < 120; i++) { const a = Math.PI * (0.8 + r() * 1.5), d = caveR(a) + 0.2 + r() * 0.6, y = caveG(Math.cos(a) * d, Math.sin(a) * d) + 2.6 + r() * 3.6; b.add(G.sphLo, worm, Math.cos(a) * d, y, Math.sin(a) * d, 0, 0, 0, 0.035, 0.035, 0.035); }
  for (const [x, z, ry] of [[-8.6, 3.4, 0.4], [-7.8, 4.4, 1.2], [9.4, -2.2, 0.2]]) { b.add(boxGeo(0.8, 0.6, 0.8), paint(C.wood), x, 0.3, z, 0, ry, 0); b.add(boxGeo(0.84, 0.06, 0.84), paint(C.sleeper), x, 0.62, z, 0, ry, 0); posts.push([X + x, z, 0.6]); }
  b.add(cylGeo(0.03, 0.03, 1.3, 5), paint(C.wood), -7.0, 0.62, 5.0, 0.3, 0, 0.2); b.add(boxGeo(0.5, 0.06, 0.08), paint(C.rail, { metalness: 0.6, roughness: 0.4 }), -6.85, 1.25, 4.85, 0.3, 0.6, 0.2);   // a pickaxe against the crates
  for (const [x, z] of [[-9.6, -4.6], [7.8, -7.4], [-2.6, 9.2]]) { const y = caveG(x, z); b.add(cylGeo(0.05, 0.06, 1.6, 6), paint(C.sleeper), x, y + 0.8, z); b.add(boxGeo(0.22, 0.28, 0.22), glowMat(C.lantern, 1.0), x, y + 1.7, z); posts.push([X + x, z, 0.3]); }

  // ---- the railway: an oval of rails on sleepers ----
  const railPts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; railPts.push(V3(RAIL.cx + Math.cos(a) * RAIL.rx, 0, RAIL.cz + Math.sin(a) * RAIL.rz)); }
  for (const off of [-0.32, 0.32]) {
    const pts = railPts.map((p, i) => { const a = i / 64 * TAU, nx = Math.cos(a) * RAIL.rz, nz = Math.sin(a) * RAIL.rx, l = Math.hypot(nx, nz); return V3(p.x + nx / l * off, 0.09, p.z + nz / l * off); });
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.045, 4, true), paint(C.rail, { metalness: 0.5, roughness: 0.4 }), 0, 0, 0);
  }
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, [x, z] = onRail(a), ang = Math.atan2(Math.cos(a) * RAIL.rz, -Math.sin(a) * RAIL.rx); b.add(boxGeo(0.95, 0.06, 0.2), paint(C.sleeper), x, 0.04, z, 0, -ang, 0); }

  // ---- the underground pool, with glowing fish ----
  const pool = [-4.6, -1.8], PR = 2.4;   // (a little forward of the terrace's slope: version 118)
  const water = storyWater({ deep: 0x0f5f80, shallow: 0x3fc8e0, circles: [[X + pool[0], pool[1], PR - 0.1]], bank: 0.3, fade: 1.6, glow: 0.35, wobble: 0.15, bankCol: 0x6a6280 });   // (storybook water, version 102)
  { const w = new THREE.PlaneGeometry(PR * 2 + 1, PR * 2 + 1); w.rotateX(-Math.PI / 2); const wm = mesh(w, water, X + pool[0], 0.04, pool[1], g, { cast: false }); wm.userData.noAO = true; wm.userData.keep = true; }
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = 0.3 + r() * 0.2; b.add(G.sphLo, paint(C.rock2), pool[0] + Math.cos(a) * (PR + 0.1), 0.05, pool[1] + Math.sin(a) * (PR + 0.1), 0, 0, 0, s, s * 0.5, s); }
  posts.push([X + pool[0], pool[1], PR + 0.3]);
  const fishGeo = new THREE.SphereGeometry(0.12, 8, 5); fishGeo.scale(1.6, 0.6, 0.8);
  const fish = [0xffa86a, 0x8fe0ff, 0xffd27a, 0xff8fb8, 0x9fe0a0].map((c, i) => { const f = mesh(fishGeo, glowMat(c, 1.1), X + pool[0], 0.0, pool[1], g, { cast: false }); f.userData.noAO = true; return { f, ph: i * 1.3, rr: 0.6 + i * 0.32, sp: 0.5 + i * 0.12, jump: 0 }; });

  // ---- the crystals (made in Meshy): three clusters, each with a glow ----
  const clusters = [];
  [[-7.6, 2.6, 2.4, 0.4], [3.6, -7.2, 3.0, -0.3], [8.4, -2.2, 2.0, 1.2]].forEach(([x, z, h, ry], i) => {
    const cr = sourcedProp('props/crystals', h); const cg = new THREE.Group(); cg.position.set(X + x, caveG(x, z) - 0.05, z); cg.rotation.y = ry; cg.userData.keep = true; g.add(cg);
    if (cr) cg.add(cr); else for (let k = 0; k < 4; k++) mesh(new THREE.ConeGeometry(0.25, h * (0.6 + k * 0.12), 6), glowMat(GEMS[k], 0.6), (k - 1.5) * 0.3, h * 0.35, 0, cg);
    Glow.add(CP(x, caveG(x, z) + h * 0.6, z), GEMS[(i * 2 + 1) % GEMS.length], 1.4, 0.55);
    posts.push([X + x, z, h * 0.45]); clusters.push({ cg, x, z, h, ring: 0 });
    addProp(cg, 'caveCrystals' + i, () => { [0, 4, 7, 12].forEach((n, k) => AudioSys.tone && AudioSys.tone({ f: 440 * Math.pow(2, (n + i * 2) / 12), at: k * 0.11, dur: 1.1, gain: 0.07, type: 'sine', rev: 0.7 })); FX.burst('sparkle', CP(x, caveG(x, z) + h + 0.3, z), 14, { color: GEMS[(i * 2 + 1) % GEMS.length] }); });
  });

  // ---- lanterns on posts round the railway ----
  const lanternM = glowMat(C.lantern, 1.4);
  for (const a of [0.4, 1.9, 3.3, 4.6, 5.6]) {
    const [x, z] = onRail(a), ox = Math.cos(a) * 1.0, oz = Math.sin(a) * 1.0;
    b.add(boxGeo(0.1, 1.8, 0.1), paint(C.wood), x + ox, 0.9, z + oz); b.add(boxGeo(0.5, 0.08, 0.1), paint(C.wood), x + ox * 0.8, 1.78, z + oz * 0.8);
    b.add(boxGeo(0.22, 0.3, 0.22), lanternM, x + ox * 0.62, 1.52, z + oz * 0.62);
    Glow.add(CP(x + ox * 0.62, 1.55, z + oz * 0.62), C.lantern, 1.0, 0.6);
    posts.push([X + x + ox, z + oz, 0.25]);
  }
  // a little hut of planks and a pile of picks and shovels by the rails
  b.push(-2.4, 0, 7.4, -0.3);
  b.add(boxGeo(1.6, 0.9, 0.9), paint(C.wood), 0, 0.45, 0); b.add(boxGeo(1.7, 0.08, 1.0), paint(0x8a6a42), 0, 0.92, 0);
  for (let k = 0; k < 3; k++) { b.add(boxGeo(0.05, 1.1, 0.05), paint(C.wood), -0.4 + k * 0.3, 0.55, 0.5, 0.3, 0, 0.2 * (k - 1)); b.add(boxGeo(0.4, 0.06, 0.06), paint(C.rail, { metalness: 0.5 }), -0.4 + k * 0.3 + 0.1 * (k - 1), 1.08, 0.55); }
  b.pop();
  posts.push([X - 2.4, 7.4, 1.0]);
  b.build(g);

  // ---- the mine cart (made in Meshy): tap it and it rattles round the railway ----
  const cart = sourcedProp('props/minecart', 1.1);
  const cartG = new THREE.Group(); cartG.userData.keep = true; g.add(cartG);
  if (cart) cartG.add(cart); else { mesh(boxGeo(1, 0.6, 0.7), paint(C.wood), 0, 0.5, 0, cartG); for (let k = 0; k < 6; k++) mesh(gemGeo, veinMats[k], (k % 3 - 1) * 0.25, 0.85, (k > 2 ? 0.15 : -0.15), cartG).scale.setScalar(0.12); }
  const PARK = 0.95;   // where on the oval it waits
  let ride = -1, rattle = 0, rider = null;
  const placeCart = (a) => { const [x, z] = onRail(a); cartG.position.set(X + x, 0.08, z); cartG.rotation.y = Math.atan2(-Math.sin(a) * RAIL.rx, Math.cos(a) * RAIL.rz) + Math.PI / 2; };
  placeCart(PARK);
  addProp(cartG, 'mineCart', (who) => { if (ride >= 0) return; ride = 0; AudioSys.go && AudioSys.go(); if (who && who.def && board) { rider = who; board(who, cartG, V3(0, 0.35, 0)); sayLine('narrator', RIDE_LINES.cart, 2); } else sayLine('narrator', pick(CAVE_LINES.cart), 2); });   // (version 128: a friend can ride it)

  // ---- the pool: tap and a fish jumps; the big vein: tap and gems shower out ----
  const poolHit = mesh(cylGeo(PR, PR, 0.5, 16), HIT_MAT, X + pool[0], 0.25, pool[1], g, { cast: false, receive: false });
  addProp(poolHit, 'cavePool', () => { const f = pick(fish); f.jump = 1; AudioSys.splash && AudioSys.splash(); FX.burst('splash', CP(pool[0], 0.2, pool[1]), 14); });
  const bigVein = [-3.2, -9.6];
  const BVY = caveG(bigVein[0], bigVein[1]) + 1.6;
  const bv = new THREE.Group(); bv.position.set(X + bigVein[0], BVY, bigVein[1]); bv.userData.keep = true; g.add(bv);
  GEMS.forEach((c, k) => { const m = mesh(gemGeo, veinMats[k], Math.cos(k) * 0.5, Math.sin(k * 1.7) * 0.5, 0.3, bv, { cast: false }); m.scale.set(0.2, 0.28, 0.2); m.rotation.set(k, k * 0.7, 0); });
  Glow.add(CP(bigVein[0], BVY, bigVein[1] + 0.4), 0xffc8ec, 1.6, 0.5);
  addProp(bv, 'gemVein', () => { AudioSys.sparkle && AudioSys.sparkle(); AudioSys.chime && AudioSys.chime(2); for (const c of GEMS) FX.burst('star', CP(bigVein[0], BVY + 0.2, bigVein[1] + 0.6), 5, { color: c }); });
  const back = mesh(boxGeo(3, 3, 3), HIT_MAT, X + 8.6, 1.5, 9.4, g, { cast: false, receive: false });
  addProp(back, 'caveHome', () => View.go('lake'));

  // ---- the mine entrance on the lake's side (made in Meshy) ----
  const mouth = sourcedProp('props/cavemouth', 4.2);
  const mg = new THREE.Group(); mg.position.set(MOUTH.x + 0.9, 0, MOUTH.z - 0.9); mg.rotation.y = 1.45; mg.userData.keep = true; PLACES.lake.group.add(mg);
  if (mouth) mg.add(mouth); else { mesh(G.sphLo, paint(C.rock2), 0, 1.2, 0, mg).scale.set(2.6, 2.2, 2.0); mesh(boxGeo(1.6, 2, 0.3), paint(0x1a1a24), 0, 1, 1.6, mg); }
  addProp(mg, 'mineEntrance', () => View.go('caves'));

  // ---- where friends can go ----
  CAVES.hub = CP(1.0, 0, 0.6);
  CAVES.wander = [CP(-2.6, 0, 1.4), CP(4.0, 0, 2.4), CP(-1.4, 0, -4.8), CP(5.0, 0, 5.6), CP(-5.6, 0, 4.4), CP(2.0, 0, -3.0), CP(0.4, 0, 4.0)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('caves', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(-2.0, -2.0, pool[0], pool[1], ['look', 'splash', 'drink', 'bathe']);   // by the pool, watching the fish
  sp(-4.2, -0.4, pool[0], pool[1], ['look', 'sing', 'idle']);
  sp(-5.8, 3.4, -7.6, 2.6, ['magic', 'look', 'sparkle']);                    // at the crystals
  sp(2.4, -5.6, 3.6, -7.2, ['magic', 'sing', 'look']);
  sp(-3.0, -7.6, bigVein[0], bigVein[1], ['play', 'look', 'magic']);         // digging at the gem vein
  sp(-1.2, 6.2, -2.4, 7.4, ['play', 'look', 'idle']);                        // by the miners' hut
  sp(6.6, -1.0, 8.4, -2.2, ['look', 'stargaze', 'idle']);                    // gazing up at the glowing roof
  sp(2.6, 1.6, 1.0, 0.6, ['dance', 'prance', 'play']);                       // in the middle of the oval

  onTick((t, dt) => {
    if (!g.visible) return;
    water.uniforms.uGlow.value = 0.3 + Math.sin(t * 1.3) * 0.06;
    for (const f of fish) {
      const a = t * f.sp + f.ph, j = f.jump; f.jump = Math.max(0, j - dt * 1.4);
      f.f.position.set(X + pool[0] + Math.cos(a) * f.rr, 0.0 + Math.sin(j * Math.PI) * 1.2, pool[1] + Math.sin(a) * f.rr * 0.8);
      f.f.rotation.y = -a; f.f.rotation.z = j > 0 ? Math.cos(j * Math.PI) * 1.2 : 0;
    }
    if (ride >= 0) {   // round the oval once, faster in the middle, a rattle of clicks
      ride += dt * 0.11; const k = Math.min(ride, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      placeCart(PARK + e * TAU); cartG.position.y = 0.08 + Math.abs(Math.sin(t * 22)) * 0.03;
      if ((rattle -= dt) < 0) { rattle = 0.12; AudioSys.tone && AudioSys.tone({ f: 180 + Math.random() * 60, dur: 0.05, gain: 0.04, type: 'square', lp: 900 }); if (Math.random() < 0.4) FX.burst('sparkle', cartG.position.clone().add(V3(0, 1.0, 0)), 2, { color: pick(GEMS) }); }
      if (ride >= 1) { ride = -1; placeCart(PARK); AudioSys.chime && AudioSys.chime(1); if (rider) { const r = rider; rider = null; const [x, z] = onRail(PARK); alight(r, X + x * 0.8, z * 0.8, 0); } }
    }
    if (Math.random() < dt * 2) { const v = pick(veins); FX.burst('sparkle', CP(v[0], v[1], v[2]), 1, { color: v[3] }); }
  });
}

export { CAVES, useKit };
