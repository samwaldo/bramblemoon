// The lands beyond the north wall (version 100), laid out as the world map has them. Out through the golden balcony
// doors of the ballroom in the Royal Wing, across the north lawn between the orchard trees and out of a little postern
// gate in the outer wall, a path forks: north to the edge of Bramblemoon Forest, a deep wood of big old trees that
// fills the whole north of the map; north-west past the witch's crag and up to the snow line, where the Ice Kingdom's
// pass opens between rocky spurs below a range of snowy mountains, with the palace glittering high on a ledge and the
// stream running down from the snows. The two gates themselves belong to their places (src/places/forest.js and
// src/places/ice.js); this file holds the ways to them and the land round them.
// Not a place: it is the castle's own ground (built into the castle's world group), drawn far off with the haze.
import * as THREE from 'three';
import { TAU, V3, mulberry32, smoothstep } from '../engine/util.js';
import { mergeGeos } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX } from '../engine/textures.js';
import { NATURE_MAT, bushGeo, treeKinds } from '../engine/nature.js';
import { sourcedProp } from '../engine/assets.js';

let hazeMat, onTick, ribbon, world, Day;
function useKit(k) { ({ hazeMat, onTick, ribbon, world, Day } = k); }

// ---------- the ways north ----------
// a step through the ballroom's balcony doors is a hop (src/engine/places.js), not a walk through the wall
const hop = (v) => { v.hop = true; return v; };
const NORTH = {
  door: V3(0, 0, -37.4),                 // inside the ballroom, before its balcony doors (on the castle's floor grid)
  forestGate: { x: 1.6, z: -67.5 },      // the giant trees over the forest path
  iceGate: { x: -50.5, z: -54 },         // the frosty arch in the pass, at the snow line
  palace: [-72, -77],                    // the Ice Palace, far up on its snowy ledge
};
const toFork = () => [hop(V3(0, 0, -39.8)), V3(0.5, 0, -45), V3(0, 0, -50), V3(0, 0, -55.4), V3(-0.4, 0, -57.6)];
NORTH.forestWay = () => [...toFork(), V3(1.0, 0, -62), V3(NORTH.forestGate.x, 0, NORTH.forestGate.z)];
// to the Witch's Tower (version 101): along the north lawn between the orchard rows, then down the inside of the outer
// wall to the little door at the foot of the corner tower whose bridge reaches the crag (the door itself: grounds.js)
NORTH.witchWay = () => [hop(V3(0, 0, -39.8)), V3(0.5, 0, -45), V3(-9, 0, -45.2), V3(-16.5, 0, -44.6), V3(-19.8, 0, -40), V3(-22, 0, -33), V3(-23.4, 0, -27.6)];
NORTH.iceWay = () => [...toFork(), V3(-9, 0, -59.4), V3(-19, 0, -57.6), V3(-29, 0, -52), V3(-37.5, 0, -48), V3(-44.5, 0, -49.6), V3(NORTH.iceGate.x, 0, NORTH.iceGate.z)];
// the paths drawn on the ground (the forest's goes on into the trees)
const PATHS = [
  [[0, -38.9], [0.5, -45], [0, -50], [0, -55.4], [-0.4, -57.6], [1.0, -62], [1.6, -67.5], [2.4, -74], [3.4, -82]],
  [[0.5, -45], [-9, -45.2], [-16.5, -44.6], [-19.8, -40], [-22, -33], [-23.4, -27.6], [-24.6, -26.1]],
  [[-0.4, -57.6], [-9, -59.4], [-19, -57.6], [-29, -52], [-37.5, -48], [-44.5, -49.6], [-50.5, -54], [-54.5, -58.5]],
];
const CURVES = PATHS.map((pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z))));
const CURVE_PTS = CURVES.flatMap((c) => c.getSpacedPoints(90));
const nearPath = (x, z) => CURVE_PTS.reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), 1e9);

// ---------- the forest's edge, the snow and the mountains ----------
const edgeZ = (x) => -63.5 + 2.6 * Math.sin(x * 0.21) + 1.6 * Math.sin(x * 0.53 + 1);   // the forest starts north of this
const inForest = (x, z) => x > -36 && x < 48 && z < edgeZ(x);
const SNOW = { x: -94, z: -90, r: 50 };   // the snowfield's middle: the snow line runs past the Ice Kingdom's gate
const snowAt = (x, z) => 1 - smoothstep(SNOW.r - 6, SNOW.r + 10, Math.hypot(x - SNOW.x, z - SNOW.z));   // 1 deep in the snow, 0 out on the grass
// [x, z, radius, height]: big peaks behind, foothills nearer the pass
const PEAKS = [
  [-84, -92, 24, 34], [-62, -104, 20, 27], [-110, -72, 24, 32], [-108, -110, 30, 42], [-82, -128, 26, 31], [-134, -94, 28, 34], [-46, -118, 18, 22],
  [-66, -70, 11, 10], [-80, -64, 12, 12], [-96, -46, 13, 12], [-54, -80, 9, 8],
];
// the far woods (main.js, buildBeyond) keep out of everything here
const inWilds = (x, z) => inForest(x, z) || snowAt(x, z) > 0.3 || nearPath(x, z) < 3.5 || PEAKS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 2);

const C = { rock: 0x6f8199, rock2: 0x857fa8, snow: 0xf4f8ff, moss: 0x5f8f5a, frost: 0xcfe6e4 };

// a mountain: a jagged cone, rock below and snow above, with a ragged snow line (vertex colours)
function mountainGeo(r, h, seed) {
  const R = mulberry32(seed), geo = new THREE.ConeGeometry(1, 1, 9, 5).toNonIndexed(), pos = geo.attributes.position, col = [];
  const jit = new Map(), rock = new THREE.Color(C.rock), rock2 = new THREE.Color(C.rock2), snow = new THREE.Color(C.snow), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    if (!jit.has(k)) jit.set(k, [0.78 + R() * 0.44, (R() - 0.5) * 0.06]);
    const [s, dy] = jit.get(k), top = y > 0.49, base = y < -0.49;
    pos.setXYZ(i, x * r * (top ? 1 : s), (y + 0.5 + (top || base ? 0 : dy)) * h, z * r * (top ? 1 : s));
  }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), SUN = V3(0.45, 0.75, 0.5).normalize();
  for (let i = 0; i < pos.count; i += 3) {   // one colour a face, from its middle's height, shaded by which way it faces
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3 / h, line = 0.52 + (R() - 0.5) * 0.22;
    c.copy(y > line ? snow : (R() < 0.5 ? rock : rock2)); if (y > line - 0.08 && y <= line && R() < 0.5) c.copy(snow);
    A.fromBufferAttribute(pos, i + 1).sub(N.fromBufferAttribute(pos, i)); B.fromBufferAttribute(pos, i + 2).sub(N); N.crossVectors(A, B).normalize();
    c.multiplyScalar(0.62 + 0.38 * Math.max(0, N.dot(SUN)));   // (the ridges read from above: the shady sides painted darker)
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}
// a flat blob of ground (snow, moss) with a soft wobbly edge, at height y
function blobGeo(cx, cz, r, y, seed, wob = 0.12) {
  const R = mulberry32(seed), n = 40, pts = [], ph = [R() * TAU, R() * TAU];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (1 + wob * Math.sin(a * 3 + ph[0]) + wob * 0.6 * Math.sin(a * 7 + ph[1])); pts.push(new THREE.Vector2(cx + Math.cos(a) * rr, -(cz + Math.sin(a) * rr))); }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts)).toNonIndexed(); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g;   // (mergeGeos takes plain triangles)
}

function buildWilds() {
  const r = mulberry32(9999), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V3(0, 1, 0);
  const g = new THREE.Group(); g.userData.keep = true; world.add(g);
  const flat = (hex, o = {}) => hazeMat(MAT.plain(hex, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...o }));

  // ---- the paths ----
  const roadM = hazeMat(TEX.road ? std({ map: TEX.road, roughness: 1 }) : MAT.plain(0xd8b47a, { roughness: 1 }));
  CURVES.forEach((c, i) => g.add(ribbon(c, [2.1, 1.5, 1.9][i], 0.019, roadM, 90)));

  // ---- the snowfield: deep snow round the mountains, drifts and patches thinning out towards the grass ----
  const snowM = flat(C.snow), snowGeos = [blobGeo(SNOW.x, SNOW.z, SNOW.r, 0.006, 31, 0.1)];
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = SNOW.r - 4 + r() * 18, x = SNOW.x + Math.cos(a) * d, z = SNOW.z + Math.sin(a) * d;
    if (inForest(x, z) || nearPath(x, z) < 1.4) continue;
    snowGeos.push(blobGeo(x, z, (1.2 + r() * 3.2) * (0.4 + snowAt(x, z)), 0.007, 100 + i, 0.25));
  }
  { const m = new THREE.Mesh(mergeGeos(snowGeos), snowM); m.receiveShadow = true; m.userData.noAO = true; g.add(m); }

  // ---- the forest floor: darker moss under the trees, so the wood reads as one deep mass ----
  {
    const pts = []; for (let x = -36; x <= 48; x += 2) pts.push(new THREE.Vector2(x, -(edgeZ(x) + 1.2)));
    pts.push(new THREE.Vector2(48, 150), new THREE.Vector2(-36, 150));
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts)); geo.rotateX(-Math.PI / 2); geo.translate(0, 0.005, 0);
    const m = new THREE.Mesh(geo, flat(C.moss)); m.receiveShadow = true; m.userData.noAO = true; g.add(m);
  }

  // ---- the mountains ----
  {
    const geos = PEAKS.map(([x, z, rr, h], i) => { const geo = mountainGeo(rr, h, 700 + i); geo.rotateY(r() * TAU); geo.translate(x, -0.2, z); return geo; });
    const m = new THREE.Mesh(mergeGeos(geos), hazeMat(MAT.plain(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.9 })));
    m.userData.noAO = true; m.castShadow = false; m.receiveShadow = false; g.add(m);
  }
  // the Ice Palace, far up on a snowy ledge between the peaks (the same model as in the Ice Kingdom, small with distance)
  {
    const [px, pz] = NORTH.palace, ledge = new THREE.CylinderGeometry(8, 10.5, 7, 12); ledge.translate(px, 3.3, pz);
    const top = new THREE.CylinderGeometry(8.2, 8.2, 0.3, 12); top.translate(px, 6.9, pz);
    g.add(Object.assign(new THREE.Mesh(ledge, hazeMat(MAT.plain(C.rock, { roughness: 1, flatShading: true }))), { userData: { noAO: true } }));
    g.add(Object.assign(new THREE.Mesh(top, snowM), { userData: { noAO: true } }));
    const pal = sourcedProp('props/icepalace', 9);
    if (pal) { pal.position.set(px, 7, pz); pal.rotation.y = 0.75; pal.traverse((o) => { o.userData.noAO = true; if (o.isMesh) o.castShadow = false; }); g.add(pal); }
  }

  // ---- trees: the forest's edge and deep woods, and frosted pines up on the snow line ----
  const plant = { leaf: [], leafDark: [], frost: [], front: [], bush: [] };
  for (let x = -35; x < 47; x += 2.5) for (let z = edgeZ(x) - 0.6; z > -142; z -= (z > -92 ? 2.5 : 3.6)) {
    const px = x + (r() - 0.5) * 1.6, pz = z + (r() - 0.5) * 1.6;
    if (!inForest(px, pz) || nearPath(px, pz) < 3.2 || snowAt(px, pz) > 0.2) continue;
    if (Math.hypot(px - NORTH.forestGate.x, pz - NORTH.forestGate.z) < 7.5 && pz > NORTH.forestGate.z - 2.5) continue;   // (a little clearing before the giant trees)
    const front = pz > edgeZ(px) - 6, s = (front ? 2.2 : 2.6) + r() * 1.1 + Math.min(1.4, -(pz + 64) * 0.015);
    const item = [px, pz, s, r() * TAU];
    (front && r() < 0.55 ? plant.front : r() < 0.55 ? plant.leaf : plant.leafDark).push(item);
  }
  for (let x = -34; x < 46; x += 1.8) { const z = edgeZ(x) + 0.6 + r() * 1.2; if (nearPath(x, z) > 3.4) plant.bush.push([x + r(), z, 1.4 + r() * 1.2, r() * TAU]); }   // undergrowth along the edge
  for (let i = 0; i < 260; i++) {   // frosted pines in the snow
    const a = r() * TAU, d = Math.sqrt(r()) * (SNOW.r + 8), x = SNOW.x + Math.cos(a) * d, z = SNOW.z + Math.sin(a) * d;
    if (snowAt(x, z) < 0.35 || inForest(x, z) || nearPath(x, z) < 3 || PEAKS.some(([px, pz, rr]) => Math.hypot(x - px, z - pz) < rr * 0.85)) continue;
    if (Math.hypot(x - NORTH.palace[0], z - NORTH.palace[1]) < 11 || Math.hypot(x - NORTH.iceGate.x, z - NORTH.iceGate.z) < 7) continue;
    plant.frost.push([x, z, 1.5 + r() * 1.3, r() * TAU]);
  }
  const far = treeKinds('far'), mid = treeKinds('mid'), frostM = hazeMat(MAT.plain(C.frost, { roughness: 0.8 }));
  const inst = (geo, mat, list, y) => {
    // cut into strips across x so the ones off screen are not drawn
    const strips = new Map(); for (const it of list) { const k = Math.floor(it[0] / 24); if (!strips.has(k)) strips.set(k, []); strips.get(k).push(it); }
    for (const items of strips.values()) {
      const im = new THREE.InstancedMesh(geo.index ? geo.toNonIndexed() : geo, mat, items.length);
      items.forEach(([x, z, s, ry], i) => im.setMatrixAt(i, M.compose(V3(x, y * s, z), Q.setFromAxisAngle(UP, ry), V3(s, s, s))));
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false; im.userData.noAO = true; g.add(im);
    }
  };
  for (const [geo, key, y] of far[0]) inst(geo, hazeMat(NATURE_MAT[key]), plant.leaf, y);
  for (const [geo, key, y] of far[1]) inst(geo, hazeMat(NATURE_MAT[key]), plant.leafDark, y);
  for (const [geo, key, y] of mid[0]) inst(geo, hazeMat(NATURE_MAT[key]), plant.front, y);
  for (const [geo, key, y] of far[1]) inst(geo, key === 'trunk' ? hazeMat(NATURE_MAT.trunk) : frostM, plant.frost, y);
  inst(bushGeo(), hazeMat(MAT.leafDark || MAT.leaf), plant.bush, 0.2);
  void Day; void onTick;
}

export { NORTH, buildWilds, inWilds, useKit };
