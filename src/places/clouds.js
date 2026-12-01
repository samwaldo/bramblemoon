// The Cloud Kingdom (version 133; docs/roadmap.md, new corners of the map: "the giant's beanstalk in the forest; a cloud
// kingdom"). A giant beanstalk grows on the east side of Bramblemoon Forest's clearing, twisting up out of sight with
// leaves as big as umbrellas; friends who walk to its foot climb it (the curtain is a swirl, `veil: 'magic'`) and come out
// at its top, on a great cloud high in the sky, on its own plot with its own bright sky. On the cloud: a white and gold
// castle up on a higher cloud terrace, reached by a stair of cloud; a golden harp before it that plays when tapped; a
// golden goose on her nest who lays a golden egg when tapped (it sparkles and rolls away into nothing); rainbow bridges
// to two little cloud islets, one with a bench and one with a swing; balloons and birds drifting past; and far below,
// glimpsed through gaps in the cloud sea, the green of the kingdom. Its parent is the forest.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { CLOUD_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { climbing } from '../engine/climb.js';

let FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const FX0 = 600;                       // the forest's plot (src/places/forest.js)
const STALK = { x: FX0 + 8.4, z: -1.2 };   // the beanstalk's foot, on the east side of the forest's clearing
const CLOUDS = definePlace({
  id: 'clouds', name: 'The Cloud Kingdom', parent: 'forest', floor: 3, key: 'z', x: 1600,   // (its own plot past the last one, so no other place moves)
  veil: 'magic',
  light: { sun: 0xfff2e0, sunI: 1.45, sky: 0xcfe6ff, ground: 0x9f8fd8, hemiI: 0.9, amb: 0.22, exposure: 0.95, fog: 0x9fcaf4, env: 0.12,
    top: '#5fa6f0', bot: '#ffc0de', lift: [0.0, 0.0, 0.03], gain: [1.02, 0.99, 1.03], sat: 1.18, con: 1.12, vig: 0.3, bl: 0.3, bt: 0.92 },
  button: { icon: 'cloud', label: 'Cloud Kingdom', go: 'Climb the beanstalk to the Cloud Kingdom', back: 'Climb back down to the forest' },
  music: { bpm: 72, per: 8, root: 67, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [4, 7, 11]], lead: 'flute', arp: 'harp', dens: 0.5 },
  narration: CLOUD_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - STALK.x, z - STALK.z) < 1.3,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.4, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, STALK.x - 1.2, 0.07, STALK.z + 0.6, PLACES.forest.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(9.5, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = CLOUD_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildClouds(); },
});
CLOUDS.camera = { home: [CLOUDS.x, 0.8, 0], zoom: 0.85, min: 16, max: 46, bounds: [CLOUDS.x - 12, CLOUDS.x + 12, -12, 11] };
CLOUDS.labelAt = [CLOUDS.x, 8, -9];
CLOUDS.doorLabel = [STALK.x, 7.5, STALK.z];
const CP = (lx, y, lz) => V3(CLOUDS.x + lx, y, lz);
const TOP = { x: 7.2, z: 5.4 };   // where the beanstalk comes up through the cloud, at the south-east edge
CLOUDS.portal = { outside: V3(FX0 + 5.6, 0, -0.4), castleSide: [V3(STALK.x - 1.2, 0, STALK.z + 0.6)], arrive: CP(TOP.x - 1.2, 0, TOP.z - 0.6), placeSide: [CP(5.0, 0, 3.6)], foot: CP(5.0, 0, 3.6) };
// the castle's terrace, a stair of cloud up to it
const TERR = { x: -1.0, z: -6.4, r: 3.6, y: 2.2 };
const UP = [[1.6, -1.2, 0], [1.2, -2.0, 0.6], [0.6, -2.6, 1.3], [0.1, -3.0, 2.0], [-0.1, -3.05, 2.2]];
climbing(CLOUDS, [{ path: UP.map(([x, z, y]) => CP(x, y, z)), top: { x: CLOUDS.x + TERR.x, z: TERR.z, r: TERR.r, y: TERR.y }, width: 1.4 }]);

const C = { cloud: 0xfffaff, cloud2: 0xf2ecff, gold: 0xf2c14e, white: 0xffffff, pink: 0xffd0e6, lilac: 0xc8b4ff, sky: 0xbfe6ff, mint: 0x9fe0c8, leaf: 0x58b377, leaf2: 0x3f9a5e, stalk: 0x4f9a52 };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.75, ...o })); return m.get(k); }; })();

// a beanstalk: a twisting green stalk up from (x, z), with leaves, `h` tall
function beanstalk(b, x, z, h, r, seed) {
  const rr = mulberry32(seed), stalk = paint(C.stalk, { roughness: 0.6 }), leafM = paint(C.leaf, { roughness: 0.7, side: THREE.DoubleSide }), leaf2 = paint(C.leaf2, { roughness: 0.7, side: THREE.DoubleSide });
  const n = Math.round(h / 0.6), leafGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.7, 0.5, 0, 1.6); s.quadraticCurveTo(-0.7, 0.5, 0, 0); const g = new THREE.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2 + 0.5); return g; })();
  let px = x, pz = z; const strands = [[], []];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * TAU * 2.2 + seed, k = r * (1 - t * 0.55), cx = x + Math.cos(a) * 0.35 * (1 + t), cz = z + Math.sin(a) * 0.35 * (1 + t), y = i * h / n;
    for (const s of [0, 1]) { const sa = a + s * Math.PI; strands[s].push(V3(cx + Math.cos(sa) * k * 0.45, y, cz + Math.sin(sa) * k * 0.45)); }
    if (i % 3 === 1) { const la = a + rr() * 2, s = 0.9 + rr() * 0.8 + (1 - t) * 0.6; b.add(leafGeo, i % 2 ? leafM : leaf2, cx, y, cz, 0, -la + Math.PI / 2, 0, s, s, s); }
    if (i % 5 === 2) { const ca = a + 1.5; b.add(new THREE.TorusGeometry(0.25, 0.05, 4, 10, Math.PI * 1.4), stalk, cx + Math.cos(ca) * k * 1.4, y, cz + Math.sin(ca) * k * 1.4, Math.PI / 2, 0, ca); }   // curly tendrils
    px = cx; pz = cz;
  }
  // (version 137) each of the two twisting strands is one smooth tube that narrows as it climbs, not short stepped
  // cylinders, which read as a stack of green blocks
  for (const pts of strands) {
    const curve = new THREE.CatmullRomCurve3(pts), segs = pts.length * 2, rad = 10, tube = new THREE.TubeGeometry(curve, segs, r * 0.55, rad, false), pos = tube.attributes.position, c = new THREE.Vector3();
    for (let j = 0; j <= segs; j++) { curve.getPointAt(j / segs, c); const f = 1 - (j / segs) * 0.6; for (let q = 0; q <= rad; q++) { const i = j * (rad + 1) + q; pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * f, c.y + (pos.getY(i) - c.y) * f, c.z + (pos.getZ(i) - c.z) * f); } }
    tube.computeVertexNormals(); b.add(tube, stalk, 0, 0, 0);
  }
  return [px, pz];
}

function buildClouds() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; CLOUDS.group = g;
  const X = CLOUDS.x, b = new Batch(), r = mulberry32(3333), posts = CLOUDS.posts;
  b.push(X, 0, 0);
  const cloud = paint(C.cloud, { roughness: 1, emissive: 0xfff0fa, emissiveIntensity: 0.04 }), cloud2 = paint(0xe4dcff, { roughness: 1, emissive: 0xe8e0ff, emissiveIntensity: 0.03 });

  // ---- the great cloud: a soft wobbly top, puffs all round its edge, and puffs beneath ----
  const R = 10.2, edge = (a) => R + Math.sin(a * 3 + 0.5) * 0.9 + Math.sin(a * 5 + 1.7) * 0.5;
  { const pts = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; pts.push(new THREE.Vector2(Math.cos(a) * edge(a), -Math.sin(a) * edge(a))); }
    const top = new THREE.ShapeGeometry(new THREE.Shape(pts), 2); top.rotateX(-Math.PI / 2); b.add(top, cloud, 0, 0, 0); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, d = edge(a) - 0.2, s = 1.1 + r() * 0.9; b.add(G.sph, i % 3 ? cloud : cloud2, Math.cos(a) * d, -0.35, Math.sin(a) * d, 0, 0, 0, s * 1.3, s * 0.6, s * 1.2); }
  for (let i = 0; i < 18; i++) { const a = r() * TAU, d = r() * 7, s = 2 + r() * 2.2; b.add(G.sph, cloud2, Math.cos(a) * d, -1.6 - r(), Math.sin(a) * d, 0, 0, 0, s * 1.3, s * 0.7, s * 1.2); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * (R - 2), s = 0.3 + r() * 0.35; b.add(G.sphLo, cloud2, Math.cos(a) * d, 0.02, Math.sin(a) * d, 0, 0, 0, s * 1.5, s * 0.35, s * 1.3); }   // soft lumps in the cloud's top
  // the sea of clouds far below, with the green of the kingdom glimpsed through it
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 16 + r() * 32, s = 2.8 + r() * 3.6; b.add(G.sph, r() < 0.5 ? cloud : cloud2, Math.cos(a) * d, -14 - r() * 3, Math.sin(a) * d, 0, 0, 0, s * 1.8, s * 0.5, s * 1.4); }
  for (let i = 0; i < 8; i++) { const a = r() * TAU, d = 20 + r() * 20, s = 4 + r() * 5; b.add(G.sphLo, paint(0x8fcf8a, { roughness: 1 }), Math.cos(a) * d, -22, Math.sin(a) * d, 0, 0, 0, s * 1.6, 0.6, s); }

  // ---- the beanstalk coming up through the cloud at the south-east edge (the way down) ----
  beanstalk(b, TOP.x, TOP.z, 8, 0.6, 7);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add(G.sph, cloud, TOP.x + Math.cos(a) * 0.9, 0.0, TOP.z + Math.sin(a) * 0.9, 0, 0, 0, 0.8, 0.4, 0.7); }
  posts.push([X + TOP.x, TOP.z, 1.0]);

  // ---- the castle on its terrace: white walls and towers with gold roofs, a big open door, flags ----
  { const T = TERR, wall = paint(C.white, { roughness: 0.6 }), gold = paint(C.gold, { roughness: 0.35, metalness: 0.4 }), roof = paint(0xffe39a, { roughness: 0.4, emissive: 0xffd36b, emissiveIntensity: 0.15 });
    b.add(cylGeo(T.r + 0.2, T.r + 1.1, T.y, 24), cloud, T.x, T.y / 2 - 0.05, T.z);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = 0.8 + r() * 0.5; b.add(G.sph, i % 2 ? cloud : cloud2, T.x + Math.cos(a) * (T.r + 0.8), T.y * 0.55, T.z + Math.sin(a) * (T.r + 0.8), 0, 0, 0, s * 1.2, s * 0.7, s); }
    const top = new THREE.CircleGeometry(T.r + 0.15, 28); top.rotateX(-Math.PI / 2); b.add(top, cloud, T.x, T.y + 0.003, T.z);
    const cx = T.x - 0.6, cz = T.z - 1.6, y0 = T.y;
    b.add(boxGeo(4.6, 2.8, 2.2), wall, cx, y0 + 1.4, cz); b.add(boxGeo(4.8, 0.25, 2.4), gold, cx, y0 + 2.85, cz);
    for (let k = 0; k < 6; k++) b.add(boxGeo(0.5, 0.45, 0.5), wall, cx - 2.0 + k * 0.8, y0 + 3.2, cz + 1.0);
    for (const [dx, h, rr] of [[-2.5, 5.0, 0.75], [2.5, 5.0, 0.75], [0, 6.4, 0.9]]) { const tz = dx ? cz : cz - 0.6;
      b.add(cylGeo(rr, rr + 0.08, h, 14), wall, cx + dx, y0 + h / 2, tz); b.add(cylGeo(rr + 0.15, rr + 0.15, 0.2, 14), gold, cx + dx, y0 + h, tz);
      b.add(new THREE.ConeGeometry(rr + 0.2, 1.8, 14), roof, cx + dx, y0 + h + 1.0, tz); b.add(G.sphLo, gold, cx + dx, y0 + h + 2.0, tz, 0, 0, 0, 0.15, 0.15, 0.15);
      for (const wy of [h * 0.5, h * 0.75]) b.add(boxGeo(0.28, 0.45, 0.05), paint(0xbfe6ff, { emissive: 0x8fc8ff, emissiveIntensity: 0.4 }), cx + dx, y0 + wy, tz + rr + 0.01); }
    b.add(boxGeo(1.3, 1.9, 0.06), paint(0xffe39a, { emissive: 0xffd36b, emissiveIntensity: 0.55 }), cx, y0 + 0.95, cz + 1.11);   // the open door, golden light inside
    const arch = new THREE.TorusGeometry(0.65, 0.1, 6, 14, Math.PI); b.add(arch, gold, cx, y0 + 1.9, cz + 1.13);
    posts.push([X + cx, cz, 2.6]);
    // the stair of cloud
    for (let i = 0; i < UP.length - 1; i++) { const [x0, z0, ya] = UP[i], [x1, z1, yb] = UP[i + 1], n = Math.max(1, Math.round((yb - ya) / 0.22)), len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      for (let s = 0; s < n; s++) { const t = (s + 1) / n, y = ya + (yb - ya) * t, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; b.add(boxGeo(1.4 + (s % 2) * 0.03, 0.12, len / n + 0.05), paint(s % 2 ? C.pink : C.white, { roughness: 0.5 }), x, y - 0.06, z, 0, ry, 0); b.add(G.sphLo, cloud2, x, y - 0.4, z, 0, ry, 0, 0.8, 0.35, 0.5); } } }

  // ---- rainbow bridges to two little islets: a bench on one, a swing on the other ----
  const RB = [0xff8fa3, 0xffb86b, 0xffe27a, 0x9fe0a0, 0x8fd0ff, 0xc8a8ff];
  for (const [ia, idist, ih, what] of [[Math.PI * 0.95, 14.5, 0.6, 'bench'], [Math.PI * 1.65, 14.0, 1.0, 'swing']]) {
    const ix = Math.cos(ia) * idist, iz = Math.sin(ia) * idist, ex = Math.cos(ia) * (R - 0.4), ez = Math.sin(ia) * (R - 0.4);
    const curve = new THREE.QuadraticBezierCurve3(V3(ex, 0.02, ez), V3((ex + ix) / 2, 1.6, (ez + iz) / 2), V3(ix, ih, iz));
    RB.forEach((c, k) => { const off = (k - 2.5) * 0.14, pts = curve.getPoints(24).map((p) => { const d = V3(iz - ez, 0, ex - ix).normalize(); return p.clone().addScaledVector(d, off); }); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 4, false), paint(c, { emissive: c, emissiveIntensity: 0.3 }), 0, 0, 0); });
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, s = 0.8 + r() * 0.4; b.add(G.sph, k % 2 ? cloud : cloud2, ix + Math.cos(a) * 1.6, ih - 0.3, iz + Math.sin(a) * 1.6, 0, 0, 0, s * 1.2, s * 0.6, s); }
    b.add(cylGeo(2.0, 1.4, 0.4, 16), cloud, ix, ih - 0.2, iz);
    if (what === 'bench') { b.push(ix, ih, iz, -ia + Math.PI / 2); b.add(boxGeo(1.4, 0.08, 0.45), paint(C.gold), 0, 0.45, 0); b.add(boxGeo(1.4, 0.4, 0.06), paint(C.gold), 0, 0.7, -0.2); for (const s of [-1, 1]) b.add(boxGeo(0.08, 0.45, 0.4), paint(C.gold), s * 0.6, 0.22, 0); b.pop(); }
    else { for (const s of [-1, 1]) b.add(cylGeo(0.06, 0.06, 2.6, 6), paint(C.gold), ix + s * 0.8, ih + 1.3, iz); b.add(boxGeo(1.8, 0.1, 0.1), paint(C.gold), ix, ih + 2.6, iz); for (const s of [-1, 1]) b.add(cylGeo(0.015, 0.015, 1.9, 4), paint(C.white), ix + s * 0.35, ih + 1.6, iz); b.add(boxGeo(0.9, 0.06, 0.3), paint(C.pink), ix, ih + 0.65, iz); }
  }

  // ---- the golden harp before the castle: tap it and it plays ----
  const harpAt = [-3.6, -1.4];
  const harp = new THREE.Group(); harp.position.set(X + harpAt[0], 0, harpAt[1]); harp.rotation.y = 0.6; harp.userData.keep = true; g.add(harp);
  { const hb = new Batch(), gold = paint(C.gold, { roughness: 0.3, metalness: 0.5, emissive: 0xffb020, emissiveIntensity: 0.15 });
    hb.add(boxGeo(0.7, 0.18, 0.4), gold, 0, 0.09, 0); hb.add(cylGeo(0.07, 0.09, 1.7, 8), gold, -0.28, 0.95, 0, 0, 0, -0.12);
    const neck = new THREE.TorusGeometry(0.45, 0.06, 6, 16, Math.PI * 0.9); hb.add(neck, gold, 0.06, 1.55, 0, 0, 0, 0.2);
    hb.add(cylGeo(0.06, 0.08, 1.4, 8), gold, 0.42, 0.85, 0, 0, 0, 0.35);
    for (let k = 0; k < 7; k++) hb.add(cylGeo(0.008, 0.008, 1.1 - Math.abs(k - 3) * 0.08, 3), paint(0xfff6e0), -0.18 + k * 0.08, 0.85, 0);
    hb.build(harp); }
  posts.push([X + harpAt[0], harpAt[1], 0.6]);
  const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
  addProp(harp, 'cloudHarp', () => { NOTES.forEach((f, i) => AudioSys.tone && AudioSys.tone({ f, at: i * 0.11, dur: 1.4, gain: 0.05, type: 'triangle', rev: 0.7 })); FX.burst('star', CP(harpAt[0], 1.6, harpAt[1]), 16, { color: 0xffe39a }); sayLine('narrator', pickLine('narrator', CLOUD_LINES.harp), 2); });

  // ---- the golden goose on her nest: tap her and she lays a golden egg ----
  const gooseAt = [4.2, -3.8];
  const goose = new THREE.Group(); goose.position.set(X + gooseAt[0], 0, gooseAt[1]); goose.rotation.y = -0.8; goose.userData.keep = true; g.add(goose);
  { const gb = new Batch(), white = paint(0xffffff, { roughness: 0.6 }), straw = paint(0xe6c36a, { roughness: 1 });
    gb.add(new THREE.TorusGeometry(0.55, 0.22, 6, 14), straw, 0, 0.15, 0, Math.PI / 2, 0, 0);
    gb.add(G.sph, white, 0, 0.5, 0, 0, 0, 0, 0.5, 0.36, 0.38); gb.add(cylGeo(0.09, 0.12, 0.55, 8), white, 0, 0.82, 0.32, -0.4, 0, 0); gb.add(G.sphLo, white, 0, 1.08, 0.42, 0, 0, 0, 0.15, 0.14, 0.18);
    gb.add(new THREE.ConeGeometry(0.06, 0.2, 6), paint(0xf2a93a), 0, 1.06, 0.6, Math.PI / 2, 0, 0); for (const s of [-1, 1]) gb.add(G.sphLo, paint(0x2a2150), s * 0.08, 1.12, 0.52, 0, 0, 0, 0.025, 0.025, 0.025);
    gb.add(new THREE.ConeGeometry(0.3, 0.5, 4), white, 0, 0.55, -0.42, -1.2, 0, 0);
    gb.add(G.sphLo, paint(0xf2c14e, { metalness: 0.5, roughness: 0.25, emissive: 0xffb020, emissiveIntensity: 0.3 }), 0.4, 0.2, 0.1, 0, 0, 0, 0.13, 0.17, 0.13);
    gb.build(goose); }
  posts.push([X + gooseAt[0], gooseAt[1], 0.9]);
  const eggs = [];
  addProp(goose, 'goldenGoose', () => {
    AudioSys.pop && AudioSys.pop(); AudioSys.chime && AudioSys.chime(2); sayLine('narrator', pickLine('narrator', CLOUD_LINES.goose), 2);
    const e = mesh(G.sphLo, paint(0xf2c14e, { metalness: 0.5, roughness: 0.2, emissive: 0xffb020, emissiveIntensity: 0.45 }), X + gooseAt[0], 0.2, gooseAt[1], g, { cast: false }); e.scale.set(0.15, 0.2, 0.15);
    eggs.push({ e, t: 0, dx: Math.random() - 0.5, dz: 0.6 + Math.random() * 0.4 });
    FX.burst('star', CP(gooseAt[0], 0.6, gooseAt[1]), 14, { color: 0xffe39a });
  });

  // ---- balloons and birds drifting past ----
  const balloons = [];
  for (let i = 0; i < 3; i++) { const bg = new THREE.Group(); g.add(bg); const bb = new Batch(), col = [C.pink, C.mint, C.lilac][i];
    bb.add(G.sph, paint(col, { roughness: 0.6 }), 0, 2.2, 0, 0, 0, 0, 1.2, 1.4, 1.2); bb.add(boxGeo(0.55, 0.42, 0.55), paint(0xc8a06a), 0, 0.2, 0);
    for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) bb.add(cylGeo(0.012, 0.012, 0.9, 3), paint(0x8a6a4a), x, 0.8, z);
    bb.build(bg, { cast: false }); balloons.push({ bg, a: i * 2.1, d: 20 + i * 4, h: 3 + i * 2 }); }
  const birdGeo = new THREE.BufferGeometry(); birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.35, 0.12, -0.08, -0.08, 0, 0.05, 0, 0, 0, 0.08, 0, 0.05, 0.35, 0.12, -0.08], 3)); birdGeo.computeVertexNormals();
  const birdM = new THREE.MeshBasicMaterial({ color: 0x6a7ab8, side: THREE.DoubleSide }), birds = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(birdGeo, birdM); m.scale.setScalar(1.3); g.add(m); birds.push({ m, a: i * 1.25, r: 12 + i, h: 5 + (i % 3), sp: 0.12 + (i % 2) * 0.05 }); }

  b.pop(); b.build(g);

  // ---- in the forest: the beanstalk itself, up out of sight, with a little sign ----
  { const fg = new THREE.Group(); fg.userData.keep = true; PLACES.forest.group.add(fg); const fb = new Batch();
    beanstalk(fb, STALK.x, STALK.z, 16, 0.8, 3);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; fb.add(G.dodec, paint(0x7a5a3a, { flatShading: true }), STALK.x + Math.cos(a) * 1.0, 0.1, STALK.z + Math.sin(a) * 1.0, 0, a, 0, 0.35, 0.2, 0.3); }   // the earth heaved up round its foot
    fb.add(cylGeo(0.06, 0.07, 1.4, 6), paint(0x9a6a3e), STALK.x - 1.6, 0.7, STALK.z + 1.3); fb.add(boxGeo(0.9, 0.32, 0.06), paint(0xfff3dc), STALK.x - 1.6, 1.35, STALK.z + 1.33);
    fb.build(fg);
    PLACES.forest.posts.push([STALK.x, STALK.z, 1.1]);
    const hit = mesh(cylGeo(1.4, 1.4, 6, 8), HIT_MAT, STALK.x, 3, STALK.z, fg, { cast: false, receive: false });
    addProp(hit, 'beanstalk', () => View.go('clouds')); }
  const down = mesh(cylGeo(1.4, 1.4, 4, 8), HIT_MAT, X + TOP.x, 2, TOP.z, g, { cast: false, receive: false });
  addProp(down, 'beanstalkDown', () => View.go('forest'));

  // ---- where friends can go ----
  CLOUDS.hub = CP(0.8, 0, 1.2);
  CLOUDS.wander = [CP(-3, 0, 2.6), CP(3.6, 0, 0.2), CP(-5.6, 0, -0.6), CP(1.4, 0, 5.4), CP(-2.4, 0, 6.0), CP(5.6, 0, -1.4), CP(-6.4, 0, 3.2)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('clouds', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(harpAt[0] + 0.9, harpAt[1] + 0.7, harpAt[0], harpAt[1], ['sing', 'look', 'play']);           // playing the harp
  sp(gooseAt[0] - 0.9, gooseAt[1] + 0.9, gooseAt[0], gooseAt[1], ['look', 'play', 'idle']);         // with the golden goose
  sp(TERR.x + 1.4, TERR.z + 1.6, 3, 4, ['look', 'dance', 'sing']);                                  // up on the castle's terrace
  sp(TERR.x - 1.6, TERR.z + 1.4, -4, 4, ['dance', 'magic', 'look']);
  sp(-0.4, 3.2, 0, 8, ['dance', 'prance', 'play']);                                                  // bouncing on the cloud
  sp(2.6, 3.6, 3, 8, ['prance', 'play', 'nap']);
  sp(TOP.x - 1.6, TOP.z - 1.4, TOP.x, TOP.z, ['look', 'idle']);                                      // by the beanstalk's top
  sp(-7.2, 1.0, -12, 2, ['look', 'stargaze', 'sit']);                                                // at the cloud's edge, looking out

  // ---- every frame ----
  onTick((t, dt) => {
    if (!g.visible) return;
    for (const bl of balloons) { bl.a += dt * 0.02; bl.bg.position.set(X + Math.cos(bl.a) * bl.d, bl.h + Math.sin(t * 0.4 + bl.a) * 0.5, Math.sin(bl.a) * bl.d); }
    for (const q of birds) { q.a += dt * q.sp; q.m.position.set(X + Math.cos(q.a) * q.r, q.h + Math.sin(t + q.a) * 0.4, Math.sin(q.a) * q.r * 0.7); q.m.rotation.y = -q.a; q.m.scale.y = 1.3 * (0.4 + Math.abs(Math.sin(t * 7 + q.a))); }
    for (let i = eggs.length - 1; i >= 0; i--) { const q = eggs[i]; q.t += dt; q.e.position.x += q.dx * dt * 0.6; q.e.position.z += q.dz * dt * 0.6; q.e.rotation.z += dt * 3; if (Math.random() < dt * 6) FX.burst('sparkle', q.e.position.clone(), 1, { color: 0xffe39a }); if (q.t > 2.6) { FX.burst('star', q.e.position.clone(), 10, { color: 0xffe39a }); g.remove(q.e); eggs.splice(i, 1); } }
  });
}

export { CLOUDS, useKit };
