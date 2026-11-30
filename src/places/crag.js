// The Witch's Crag (version 117): a big rocky hill outside the north-west corner of the outer wall, with the castle's
// old round tower on its top (Sam, 30 November 2026: "The witches crag is still just the tower, it should be the actual
// cool crag. Get rid of the old tower I think, move it to the crag. I'm sure the crag needs to be much bigger").
// Until version 116 the crag was one sourced model, a thin pinnacle with a little tower; the round tower with the blue
// roof and the gold star stood in the castle as the Library. Now the crag is a place you can climb: a joined place on
// the castle's own ground (like the garden), seen from the castle, whose ground rises (`ground`, the first place with
// height: friends are drawn on the slope) in bands of rock between the turns of a path that winds up round it, one and
// a quarter times, from the foot by the Ice Kingdom's path to a terrace on the top, where the tower's door leads in to
// the Witch's Tower (src/places/witchtower.js, now a place inside this one).
// The rock: the ground itself, faceted where it is steep and painted the mountains' blue-grey and violet, and scanned
// rocks and cliffs from Poly Haven (CC0, thinned and stripped of their photo textures by tools/models/rock_kit.mjs),
// coloured from the palette by which way each face looks: moss on top, rock on the sides.
// The way in: out through the ballroom's balcony doors and the postern, west along the Ice Kingdom's path, then up.
import * as THREE from 'three';
import { definePlace } from '../engine/places.js';
import { CRAG_LINES } from '../content/lines.js';
import { DEG, TAU, V3, clamp, faceTo, lerp, mulberry32, smoothstep } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mergeGeos, mesh, portalGeo } from '../engine/geometry.js';
import { MAT, glowMat, std } from '../engine/materials.js';
import { TEX } from '../engine/textures.js';
import { Models } from '../engine/assets.js';
import { NATURE_MAT, treeKinds } from '../engine/nature.js';
import { AudioSys } from '../engine/audio.js';
import { NORTH } from './wilds.js';
import { OUTER } from './grounds.js';

let FX, Glow, HIT_MAT, View, WINDOW_MATS, addProp, addWindow, onTick, pickLine, roomProxy, sayLine, spot;
function useKit(k) { ({ FX, Glow, HIT_MAT, View, WINDOW_MATS, addProp, addWindow, onTick, pickLine, roomProxy, sayLine, spot } = k); }

// ---------- the shape of the crag ----------
const C = { x: -42, z: -32.5 };        // its middle (as big as fits between the outer wall and the stream)
const HT = 12, RP = 5.5, RB = 13.75;      // the top's height, the top's radius, the foot's radius (before the wobble)
// not a circle: the outline wobbles and stretches, the same way at every height (so the path keeps to its ledge)
const dA = (a, b) => ((((a - b + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const wob = (a) => 1 - 0.1 * Math.cos(2 * a) + 0.06 * Math.sin(3 * a + 1.3) + 0.035 * Math.sin(5 * a + 0.4) - 0.09 * Math.exp(-(dA(a, 2.36) ** 2) / 0.3);   // (narrower east and west, a dent by the stream)
const mound = (rho) => HT * Math.pow(1 - clamp((rho - RP) / (RB - RP), 0, 1), 1.12);   // (nearly a cone: steep all the way, so the path climbs from the very start)
const polar = (x, z) => { const dx = x - C.x, dz = z - C.z, a = Math.atan2(dz, dx); return { a, rho: Math.hypot(dx, dz) / wob(a) }; };
const at = (a, rho, y = 0) => V3(C.x + Math.cos(a) * rho * wob(a), y, C.z + Math.sin(a) * rho * wob(a));
// the path: from the foot (north-east, by the Ice Kingdom's path) one and a quarter times round, rising all the way
const A0 = Math.atan2(-15.5, 4.5), TURNS = 1.25, RHO0 = 13.4, RHO1 = 5.8;
const PATH = [];
for (let i = 0, n = 220; i <= n; i++) {
  const t = i / n, a = A0 + t * TURNS * TAU, rho = lerp(RHO0, RHO1, t);
  const p = at(a, rho); p.y = mound(rho); p.t = t; PATH.push(p);
}
const A1 = A0 + TURNS * TAU;                       // where the path reaches the top
const TOP = at(A1, RP - 1.9, HT);                  // the terrace, in front of the tower's door
const TW = (() => { const p = at(A1 + Math.PI, 1.6); return { x: p.x, z: p.z, R: 3.2, H: 7.6 }; })();   // the tower, back from the terrace
const nearPath = (x, z) => { let best = 1e9, bi = 0; for (let i = 0; i < PATH.length; i += 2) { const d = (PATH[i].x - x) ** 2 + (PATH[i].z - z) ** 2; if (d < best) { best = d; bi = i; } } for (let i = Math.max(0, bi - 2); i <= Math.min(PATH.length - 1, bi + 2); i++) { const d = (PATH[i].x - x) ** 2 + (PATH[i].z - z) ** 2; if (d < best) { best = d; bi = i; } } return { i: bi, d: Math.sqrt(best) }; };
// the ground: the hill, cut into a level ledge along the path, flat on the top
function groundAt(x, z) {
  const { rho } = polar(x, z); if (rho >= RB) return 0;
  const m = mound(rho); if (rho <= RP) return HT;
  const { i, d } = nearPath(x, z), w = 1 - smoothstep(1.2, 2.5, d);
  return lerp(m, PATH[i].y, w);
}
const inCrag = (x, z) => polar(x, z).rho < RB + 0.9;

const CRAG = definePlace({
  id: 'crag', name: "Witch's Crag", floor: 1, key: 'k',
  joined: true, flatten: true, x: C.x, z: C.z,
  area: inCrag,
  ground: groundAt,
  walk: cragWalk,
  button: { icon: 'tower', label: "Witch's Crag", go: "Climb the witch's crag", back: 'Go back to the castle', group: 'castle' },
  narration: CRAG_LINES.narrator,
  overlay(mat) {
    // the path and the top, lit up
    const pts = PATH.filter((_, i) => i % 3 === 0), geos = [];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = a.distanceTo(b), g = new THREE.PlaneGeometry(1.8, len + 0.1).toNonIndexed(); g.rotateX(-Math.PI / 2); g.rotateY(-Math.atan2(b.z - a.z, b.x - a.x) + Math.PI / 2); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.08, (a.z + b.z) / 2); geos.push(g); }
    const top = new THREE.CircleGeometry(RP - 0.4, 40).toNonIndexed(); top.rotateX(-Math.PI / 2); top.translate(C.x, HT + 0.06, C.z); geos.push(top);
    mesh(mergeGeos(geos), mat, 0, 0, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = CRAG_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  models: ['rocks/namaqualand_cliff_01', 'rocks/namaqualand_boulder_03', 'rocks/moon_rock_02', 'rocks/moon_rock_06'],
  build() { buildCrag(); },
});
CRAG.camera = { home: [C.x + 2, HT * 0.5, C.z + 3], zoom: 1.0, min: 20, max: 52, bounds: [C.x - 14, C.x + 14, C.z - 14, C.z + 14] };
CRAG.labelAt = [TW.x, HT + TW.H + 7.4, TW.z];
// the way in: out of the ballroom's balcony doors and the postern, west along the Ice Kingdom's path to the crag's foot
CRAG.portal = { outside: NORTH.door.clone(), castleSide: NORTH.cragWay(), arrive: PATH[0].clone().setY(0), placeSide: [PATH[2].clone().setY(0)], foot: PATH[2].clone().setY(0) };
CRAG.top = TOP; CRAG.tower = TW; CRAG.HT = HT;
OUTER.cragTop = V3(TW.x, HT + TW.H + 5.6, TW.z);   // (the bats circle the tower's roof: main.js)

// walking on the crag: along the path from the nearest bend to the nearest bend, then across (version 117)
function cragWalk(a, b) {
  const on = (p) => polar(p.x, p.z).rho < RP - 0.3 ? PATH.length - 1 : nearPath(p.x, p.z).i;
  const ia = on(a), ib = on(b), out = [];
  const step = ia < ib ? 3 : -3;
  if (Math.abs(ia - ib) > 3) for (let i = ia + step; step > 0 ? i < ib : i > ib; i += step) out.push({ p: PATH[i].clone().setY(0) });
  if (ib === PATH.length - 1) out.push({ p: TOP.clone().setY(0) });
  out.push({ p: b.clone().setY(0) });
  return out;
}

const PAL = { grass: 0x9ccf7c, grass2: 0x86bf6c, moss: 0x6f9f62, path: 0xd8b47a, rock: 0x7d8aa6, rock2: 0x8b84ad, rock3: 0x67748e, dark: 0x56607a };

// a rock from the kit: its triangles, scaled, turned and placed, painted by which way each face looks (moss on top)
function rockGeo(name, x, y, z, s, ry, tilt = 0, seed = 1) {
  const root = Models.has(name) && Models.clone(name); if (!root) return null;
  let src = null; root.traverse((o) => { if (o.isMesh && !src) src = o; });
  const g = src.geometry.clone().toNonIndexed(); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const R = mulberry32(seed), m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * (R() - 0.5), ry, tilt * (R() - 0.5))), V3(s, s, s));
  g.applyMatrix4(m); g.computeVertexNormals();
  const pos = g.attributes.position, n = g.attributes.normal, col = [], c = new THREE.Color(), tint = [PAL.rock, PAL.rock2, PAL.rock3][(R() * 3) | 0];
  for (let i = 0; i < pos.count; i += 3) {
    const ny = (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3, h = R();
    c.set(ny > 0.72 ? (h < 0.5 ? PAL.moss : PAL.grass2) : ny > 0.5 && h < 0.4 ? PAL.moss : tint);
    if (ny < -0.2) c.set(PAL.dark);
    c.multiplyScalar(0.9 + h * 0.18);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function buildCrag() {
  const g = new THREE.Group(); scene.add(g); g.visible = true; CRAG.group = g;
  const r = mulberry32(5858), b = new Batch();

  // ---- the ground: a fan of rings round the middle, faceted, coloured grass, path and rock ----
  {
    const NA = 104, NR = 46, rhoAt = (j) => RB * Math.pow(j / NR, 0.8), verts = [], cols = [];
    const grid = [];
    for (let j = 0; j <= NR; j++) {
      const row = [];
      for (let i = 0; i < NA; i++) {
        const a = i / NA * TAU, rho = j === 0 ? 0 : rhoAt(j), p = at(a, rho);
        let y = j === NR ? -0.02 : groundAt(p.x, p.z);
        row.push({ x: p.x, y, z: p.z, rho, a, d: nearPath(p.x, p.z).d });
      }
      grid.push(row);
    }
    // where the ground is steep, crumple it a little so the rock reads as rock (not on the path, nor on the top)
    const R2 = mulberry32(77);
    for (let j = 1; j < NR; j++) for (let i = 0; i < NA; i++) {
      const v = grid[j][i], o = grid[j - 1][i], u = grid[j + 1][i], slope = Math.abs(u.y - o.y) / Math.max(0.01, (u.rho - o.rho));
      v.slope = slope;
      if (slope > 0.9 && v.d > 2.4 && v.rho > RP + 0.4) { const k = Math.min(1, (slope - 0.9) / 1.2); v.y += (R2() - 0.5) * 0.7 * k; const push = (R2() - 0.3) * 0.5 * k; v.x += Math.cos(v.a) * push; v.z += Math.sin(v.a) * push; }
    }
    const colOf = (v, h) => {
      if (v.rho <= RP + 0.05) return v.rho > RP - 1.2 && h < 0.5 ? PAL.moss : PAL.grass2;
      if (v.d < 0.8 && v.rho < RB + 0.2) return PAL.path;
      if (v.d < 1.9 && v.rho < RB) return h < 0.6 ? PAL.grass2 : PAL.moss;   // (grass along the ledge)
      const s = v.slope || 0;
      if (s > 0.95) { const band = Math.floor(v.y / 1.4 + h * 0.4) % 3; return [PAL.rock, PAL.rock2, PAL.rock3][band]; }   // (the rock in layers)
      if (s > 0.6) return h < 0.5 ? PAL.moss : PAL.rock2;
      return h < 0.3 ? PAL.grass2 : PAL.grass;
    };
    const c = new THREE.Color(), push = (v) => verts.push(v.x, v.y, v.z);
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
      const a = grid[j][i], b2 = grid[j][(i + 1) % NA], cc = grid[j + 1][(i + 1) % NA], d = grid[j + 1][i];
      for (const tri of j === 0 ? [[a, cc, d]] : [[a, cc, d], [a, b2, cc]]) {
        const h = r(), mid = { y: (tri[0].y + tri[1].y + tri[2].y) / 3, rho: (tri[0].rho + tri[1].rho + tri[2].rho) / 3, d: Math.min(tri[0].d, tri[1].d, tri[2].d), slope: Math.max(tri[0].slope || 0, tri[1].slope || 0, tri[2].slope || 0) };
        c.set(colOf(mid, h)).multiplyScalar(0.94 + r() * 0.1);
        for (const v of tri) { push(v); cols.push(c.r, c.g, c.b); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, std({ vertexColors: true, flatShading: true, roughness: 0.95 })); m.receiveShadow = true; m.castShadow = true; m.userData.keep = true; g.add(m);
    // what a tap on the hill finds: a low cone the shape of it
    const prof = []; for (let k = 0; k <= 12; k++) { const rho = RB * k / 12; prof.push(new THREE.Vector2(Math.max(0.01, rho), mound(rho))); }
    const hit = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 24), HIT_MAT); hit.position.set(C.x, 0, C.z); hit.userData.keep = true; g.add(hit); roomProxy(hit, 'crag');
  }

  // ---- rocks: crags along the banks between the turns of the path, a crown round the top, boulders at the foot ----
  const rocks = [], add = (geo) => geo && rocks.push(geo);
  const bankRho = (a) => { const t = (a - A0) / (TURNS * TAU); return lerp(RHO0, RHO1, t) - (RHO0 - RHO1) / TURNS / 2; };   // halfway between this turn and the next one in
  for (let a = A0 + 0.35; a < A1 - 0.6; a += 0.34 + r() * 0.2) {
    const rho = bankRho(a) + (r() - 0.5) * 1.2; if (rho < RP + 1.2) continue;
    const p = at(a, rho), y = groundAt(p.x, p.z), big = r() < 0.55;
    add(rockGeo(big ? 'rocks/namaqualand_cliff_01' : 'rocks/namaqualand_boulder_03', p.x, y - (big ? 2.2 : 0.9), p.z, big ? 0.55 + r() * 0.2 : 1.2 + r() * 0.7, -a + Math.PI / 2 + (r() - 0.5) * 0.5, 0.25, 900 + rocks.length));
  }
  for (let a = A1 + 0.55; a < A1 + TAU - 0.55; a += 0.5 + r() * 0.3) {   // the crown: rocks round the rim of the top, leaving the way in open
    const p = at(a, RP + 0.6); add(rockGeo('rocks/namaqualand_boulder_03', p.x, HT - 1.5, p.z, 1.1 + r() * 0.7, -a + Math.PI / 2 + r(), 0.3, 950 + rocks.length));
  }
  for (let i = 0; i < 14; i++) {   // boulders and stones round the foot
    const a = r() * TAU, rho = RB - 0.6 + r() * 1.6, p = at(a, rho); if (nearPath(p.x, p.z).d < 2.5 || Math.abs(((a - A0) % TAU + TAU) % TAU) < 0.25) continue;
    add(rockGeo(r() < 0.5 ? 'rocks/moon_rock_02' : 'rocks/moon_rock_06', p.x, -0.15, p.z, 6 + r() * 7, r() * TAU, 0.4, 1000 + i));
  }
  if (rocks.length) { const m = new THREE.Mesh(mergeGeos(rocks), std({ vertexColors: true, flatShading: true, roughness: 0.95 })); m.castShadow = true; m.receiveShadow = true; m.userData.keep = true; g.add(m); }

  // ---- pines on the ledges and round the foot, leaning out a little ----
  const TK = treeKinds('near')[1];
  for (let i = 0, n = 0; i < 160 && n < 11; i++) {
    const a = r() * TAU, rho = n < 7 ? RB - 1.5 + r() * 3 : RP + 1 + r() * (RB - RP), p = at(a, rho), dp = nearPath(p.x, p.z).d;
    if (dp < 2.0 || dp > 3.6 && rho < RB - 1) continue;   // (beside the path, on the outer edge of a ledge, or round the foot)
    const y = groundAt(p.x, p.z), s = 1.0 + r() * 0.7;
    for (const [geo, key, gy] of TK) b.add(geo, NATURE_MAT[key], p.x, y - 0.1 + gy * s, p.z, (r() - 0.5) * 0.15, r() * TAU, (r() - 0.5) * 0.15, s, s, s);
    n++;
  }

  // ---- along the path: little stone posts, and lanterns at the bends ----
  const lanternM = MAT.plain(0xfff1c8, { emissive: 0xffc46b, emissiveIntensity: 1.1 });
  for (let i = 12; i < PATH.length - 6; i += 24) {
    const p = PATH[i], q = PATH[i + 1], out = V3(p.x - C.x, 0, p.z - C.z).normalize(), side = V3(q.x - p.x, 0, q.z - p.z).normalize();
    const lx = p.x + out.x * 1.25, lz = p.z + out.z * 1.25, y = groundAt(lx, lz);
    b.add(cylGeo(0.05, 0.06, 1.5, 6), MAT.woodDark, lx, y + 0.75, lz);
    b.add(boxGeo(0.5, 0.05, 0.05), MAT.woodDark, lx - side.x * 0.2, y + 1.48, lz - side.z * 0.2, 0, -Math.atan2(side.z, side.x), 0);
    const lp = V3(lx - side.x * 0.4, y + 1.28, lz - side.z * 0.4);
    mesh(G.sphLo, lanternM, lp.x, lp.y, lp.z, g, { cast: false }).scale.set(0.13, 0.17, 0.13);
    Glow.add(lp, 0xffc46b, 0.6, 0.45);
  }
  // a signpost at the foot
  { const p = PATH[4], o = V3(p.x - C.x, 0, p.z - C.z).normalize(), x = p.x + o.x * 1.6 + 0.6, z = p.z + o.z * 1.6;
    b.add(cylGeo(0.07, 0.08, 1.9, 6), MAT.woodDark, x, 0.95, z);
    b.add(boxGeo(1.25, 0.32, 0.06), MAT.wood, x + 0.35, 1.65, z, 0, 0.6, 0.12);
    b.add(G.coneLo, MAT.plain(0x6a2c8f), x, 2.05, z, 0, 0, 0.25, 0.22, 0.45, 0.22);   // (a witch's hat on top of it)
    b.add(cylGeo(0.36, 0.36, 0.03, 10), MAT.plain(0x6a2c8f), x, 1.86, z); }

  // ---- the top: a terrace in front of the tower, a low wall round the edge, pumpkins, a bench ----
  {
    const capM = MAT.stoneCap;
    for (let a = A1 + 0.5; a < A1 + TAU - 0.5; a += 0.16) { const p = at(a, RP - 0.25); b.add(boxGeo(0.95, 0.5, 0.42), MAT.stone, p.x, HT + 0.25, p.z, 0, -a + Math.PI / 2, 0); b.add(boxGeo(1.0, 0.1, 0.5), capM, p.x, HT + 0.55, p.z, 0, -a + Math.PI / 2, 0); }
    const toTower = Math.atan2(TW.z - TOP.z, TW.x - TOP.x);
    const side = (k) => V3(TOP.x + Math.cos(toTower + Math.PI / 2) * k, HT, TOP.z + Math.sin(toTower + Math.PI / 2) * k);
    for (const [k, s] of [[-2.0, 0.34], [-2.5, 0.24], [2.4, 0.3]]) { const p = side(k); b.add(G.sph, MAT.plain(0xf2a93a, { roughness: 0.7 }), p.x, HT + s * 0.8, p.z, 0, 0, 0, s, s * 0.8, s); b.add(G.cylLo, MAT.plain(0x58b377), p.x, HT + s * 1.6, p.z, 0, 0, 0, 0.04, 0.12, 0.04); }
    const bp = side(2.0); b.push(bp.x + Math.cos(toTower) * -0.4, HT, bp.z + Math.sin(toTower) * -0.4, -toTower + Math.PI / 2);
    b.add(boxGeo(1.5, 0.08, 0.45), MAT.wood, 0, 0.45, 0); for (const sx of [-0.6, 0.6]) b.add(boxGeo(0.1, 0.45, 0.4), MAT.woodDark, sx, 0.22, 0);
    b.pop();
  }

  // ---- the tower: the castle's old round tower, moved up here (the Library until version 116) ----
  buildTowerOutside(g, b);
  b.build(g);

  // ---- where friends can go ----
  const sp = (p, fx, fz, verbs, o = {}) => { if (!inCrag(p.x, p.z)) console.warn('crag: a spot off the crag', p.x, p.z); return spot('crag', p.x, p.z, { face: faceTo(p.x, p.z, fx, fz), verbs, sp: 'hqf', ...o }); };
  const look = (i, k = 0.9) => { const p = PATH[i], o = V3(p.x - C.x, 0, p.z - C.z).normalize(); return V3(p.x + o.x * k, 0, p.z + o.z * k); };
  { const p = look(40); sp(p, p.x + (p.x - C.x), p.z + (p.z - C.z), ['look', 'idle', 'sing']); }      // lookouts along the path
  { const p = look(95); sp(p, p.x + (p.x - C.x), p.z + (p.z - C.z), ['look', 'stargaze', 'idle']); }
  { const p = look(150); sp(p, p.x + (p.x - C.x), p.z + (p.z - C.z), ['look', 'magic', 'dance']); }
  { const p = look(196); sp(p, p.x + (p.x - C.x), p.z + (p.z - C.z), ['look', 'idle', 'stargaze']); }
  const toTower = Math.atan2(TW.z - TOP.z, TW.x - TOP.x), tp = (fwd, k) => V3(TOP.x + Math.cos(toTower) * fwd + Math.cos(toTower + Math.PI / 2) * k, 0, TOP.z + Math.sin(toTower) * fwd + Math.sin(toTower + Math.PI / 2) * k);
  { const p = tp(-0.8, 0); sp(p, p.x - Math.cos(toTower) * 4, p.z - Math.sin(toTower) * 4, ['stargaze', 'look', 'magic'], { owner: 'moth' }); }   // at the edge of the terrace, looking out over the kingdom
  { const p = tp(0.4, -1.4); sp(p, TOP.x, TOP.z, ['dance', 'magic', 'idle']); }
  { const p = tp(0.2, 1.4); sp(p, p.x - Math.cos(toTower) * 4, p.z - Math.sin(toTower) * 4, ['sit', 'look', 'idle']); }
  { const p = PATH[6].clone(); const o = V3(p.x - C.x, 0, p.z - C.z).normalize(); sp(V3(p.x - o.x * 0.5, 0, p.z - o.z * 0.5), p.x + o.x * 4, p.z + o.z * 4, ['look', 'idle']); }   // at the foot of the path, by the signpost (inside the crag's edge: version 117)
  CRAG.hub = TOP.clone().setY(0);
  CRAG.wander = [tp(-0.4, -0.9), tp(-0.4, 0.9), look(120, 0.3), look(60, 0.3), tp(0.6, 0)];
}

// the round tower on the top: stone, windows warm at night, a ring of corbels, a tall pointed blue roof with a little
// lean and a gold star turning on its tip, and an arched door with a lantern facing the terrace
function buildTowerOutside(g, b) {
  const X = TW.x, Z = TW.z, Y = HT, R = TW.R, H = TW.H, toDoor = Math.atan2(TOP.z - Z, TOP.x - X);
  const grp = new THREE.Group(); grp.position.set(X, Y, Z); grp.userData.keep = true; g.add(grp);
  const stone = MAT.stone, cap = MAT.stoneCap;
  b.add(cylGeo(R, R + 0.25, H, 30), stone, X, Y + H / 2 - 0.4, Z);
  b.add(cylGeo(R + 0.35, R + 0.25, 0.5, 30), MAT.stoneDark || stone, X, Y + 0.0, Z);
  b.add(cylGeo(R + 0.32, R + 0.06, 0.45, 30), cap, X, Y + H - 0.2, Z);
  for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; b.add(boxGeo(0.3, 0.3, 0.3), cap, X + Math.cos(a) * (R + 0.15), Y + H - 0.55, Z + Math.sin(a) * (R + 0.15)); }
  // the windows, two rows round the tower: warm lamplight at night
  const pane = MAT.window.clone(); if (WINDOW_MATS) WINDOW_MATS.push({ mat: pane, glow: new THREE.Color(0xffc46b) });
  for (const [deg, y, w, h] of [[30, 5.0, 0.62, 1.35], [-40, 5.0, 0.62, 1.35], [100, 5.0, 0.62, 1.35], [-120, 5.0, 0.62, 1.35], [170, 5.0, 0.62, 1.35], [-80, 2.2, 0.36, 0.9], [60, 2.6, 0.36, 0.9], [150, 2.2, 0.36, 0.9]]) {
    const a = toDoor + deg * DEG; addWindow(grp, Math.cos(a) * (R + 0.02), y, Math.sin(a) * (R + 0.02), Math.atan2(Math.cos(a), Math.sin(a)), w, h, { mat: pane, frame: cap, sill: false, mull: false });
  }
  // the door, with steps and a lantern
  const da = toDoor, dx = Math.cos(da), dz = Math.sin(da), face = Math.atan2(dx, dz);
  const door = mesh(portalGeo(1.7, 1.5, 0.5, 0.25, 0.6), cap, dx * (R - 0.1), 0, dz * (R - 0.1), grp); door.rotation.y = face;
  const leaf = mesh(boxGeo(1.12, 1.9, 0.08), MAT.plain(0x4a2a6a, { roughness: 0.7 }), dx * (R + 0.02), 0.95, dz * (R + 0.02), grp); leaf.rotation.y = face;
  b.add(boxGeo(1.9, 0.14, 0.8), cap, X + dx * (R + 0.45), Y + 0.07, Z + dz * (R + 0.45), 0, -da + Math.PI / 2, 0);
  const lamp = V3(X + dx * (R + 0.3) + Math.cos(da + Math.PI / 2) * 1.05, Y + 2.15, Z + dz * (R + 0.3) + Math.sin(da + Math.PI / 2) * 1.05);
  mesh(G.sphLo, MAT.plain(0xfff1c8, { emissive: 0xc49bff, emissiveIntensity: 1.2 }), lamp.x - X, lamp.y - Y, lamp.z - Z, grp, { cast: false }).scale.set(0.16, 0.2, 0.16);
  Glow.add(lamp, 0xc49bff, 0.8, 0.55);
  const doorHit = mesh(boxGeo(1.6, 2.4, 1.2), HIT_MAT, dx * (R + 0.2), 1.2, dz * (R + 0.2), grp, { cast: false, receive: false }); doorHit.rotation.y = face;
  addProp(doorHit, 'witchDoor', () => { FX.burst('sparkle', lamp, 18, { color: 0xc49bff }); AudioSys.magic && AudioSys.magic(); setTimeout(() => View.go('tower'), 350); });
  // the roof: tall, pointed, leaning a little, with a gold star on its tip
  const prof = [], Rr = R + 1.15, Hh = 5.6;
  for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new THREE.Vector2(Math.max(0.02, Rr * Math.pow(1 - t, 1.3)), t * Hh)); }
  const rg = new THREE.LatheGeometry(prof, 30), rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const y = rp.getY(i); if (y > 2.4) { const k = y - 2.4; rp.setX(i, rp.getX(i) + k * k * 0.035); } }
  rg.computeVertexNormals();
  const ruv = rg.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * 12, ruv.getY(i) * 3);
  const roof = mesh(rg, MAT.roofBlue, 0, H, 0, grp);
  const tipX = 3.2 * 3.2 * 0.035, tipY = H + Hh;
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.18 : 0.42; if (i) starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const star = mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.1, bevelEnabled: false }), MAT.gold, tipX, tipY + 0.4, 0, grp); star.userData.keep = true;
  const glow = new THREE.Sprite(glowMat(0xffd76a, 0.6)); glow.position.set(tipX, tipY + 0.5, 0); glow.scale.setScalar(1.8); grp.add(glow);
  onTick((t) => { star.rotation.y = t * 0.8; glow.material.opacity = 0.35 + 0.25 * Math.sin(t * 2); });
  // a tap on the roof: a shooting star, and the bats wake
  const roofHit = mesh(new THREE.ConeGeometry(Rr, Hh, 12), HIT_MAT, 0.6, H + Hh / 2, 0, grp, { cast: false, receive: false });
  addProp(roofHit, 'towerRoof', () => { FX.shootingStar(V3(X, Y + H, Z)); FX.batBurst && FX.batBurst(); AudioSys.chime && AudioSys.chime(2); });
  roof.userData.keep = true;
  // the body counts as the Witch's Tower when a friend is sent
  const body = mesh(new THREE.CylinderGeometry(R + 0.3, R + 0.3, H, 14), HIT_MAT, 0, H / 2, 0, grp, { cast: false, receive: false }); roomProxy(body, 'tower');
}

export { CRAG, useKit };
