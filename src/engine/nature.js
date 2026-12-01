// The nature kit (version 44, Sam: "upgrade the trees, grass, flowers, butterflies"): storybook trees with round,
// clustered canopies and curved trunks, pines with drooping tiers, blossom trees, flowers with real petals (daisies
// and tulips) and leaves, grass tufts that sway in the breeze, and butterflies with two flapping wings. Every shape is
// made once here and shared: the castle's grounds, its far woods and the village all draw from it.
// Shapes are kept light, since a phone draws hundreds of them: a near tree is about 900 triangles, a far one about
// 200, a flower about 60, a grass tuft 5.
import * as THREE from 'three';
import { mergeGeos as mergeFlat, xform } from './geometry.js';
import { MAT, std } from './materials.js';
import { LOOK } from './look.js';

// (mergeGeos expects shapes without an index: give it those, or far-apart points join into long thin triangles)
const mergeGeos = (list) => mergeFlat(list.map((g) => (g.index ? g.toNonIndexed() : g)));

const TAU = Math.PI * 2;
// a small random number source, so the same shapes come out every time
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// a trunk that leans and curves a little: tapered segments stacked along a bend
function trunkGeo(h, r0, r1, bend, seg = 3, sides = 7) {
  const parts = [];
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg, t1 = (i + 1) / seg, y0 = t0 * h, y1 = t1 * h;
    const x0 = Math.sin(t0 * 1.6) * bend, x1 = Math.sin(t1 * 1.6) * bend;
    const g = new THREE.CylinderGeometry(r0 + (r1 - r0) * t1, r0 + (r1 - r0) * t0, Math.hypot(y1 - y0, x1 - x0) + 0.02, sides, 1);
    g.rotateZ(-Math.atan2(x1 - x0, y1 - y0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    parts.push(g);
  }
  return mergeGeos(parts);
}
// a cloud of round clumps: a big one in the middle and smaller ones round it and on top
function canopyGeo(r, n, seed, detail) {
  const R = rng(seed), parts = [];
  const ball = (x, y, z, s) => { const g = new THREE.IcosahedronGeometry(1, detail); g.scale(s, s * 0.88, s); g.translate(x, y, z); parts.push(g); };
  ball(0, 0, 0, r);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.6, d = r * (0.55 + R() * 0.2); ball(Math.cos(a) * d, -r * 0.18 + R() * r * 0.3, Math.sin(a) * d, r * (0.55 + R() * 0.18)); }
  ball(R() * 0.2 * r, r * 0.55, R() * 0.2 * r, r * 0.6);
  return mergeGeos(parts);
}
// a pine: tiers of cones, narrowing to the top
function pineGeo(tiers, sides) {
  const parts = [];
  for (let j = 0; j < tiers; j++) {
    const s = 1.1 - j * (0.75 / tiers), g = new THREE.ConeGeometry(s, 0.95, sides, 1);
    g.translate(0, j * 0.55, 0); parts.push(g);
  }
  return mergeGeos(parts);
}

// The three kinds of tree (0 round, 1 pine, 2 blossom), each as [geometry, material key, y offset] pieces, at
// 'near' detail (the grounds you walk round), 'mid' (the same shapes, less smooth: the orchard, version 48) or 'far'
// (the woods in the haze). Material keys are MAT names.
const TREE_CACHE = {};
function treeKinds(level = 'near') {
  if (TREE_CACHE[level]) return TREE_CACHE[level];
  const near = level === 'near', mid = level === 'mid', d = near ? 1 : 0, n = near || mid ? 5 : 2, seg = near ? 3 : mid ? 2 : 1, sides = near ? 7 : mid ? 6 : 5;
  const kinds = [
    [[trunkGeo(1.25, 0.12, 0.22, 0.12, seg, sides), 'trunk', 0], [canopyGeo(0.95, n, 7, d), 'leaf', 1.85]],
    [[trunkGeo(0.75, 0.1, 0.17, 0, 1, near ? 6 : 5), 'trunk', 0], [pineGeo(near || mid ? 4 : 3, near ? 10 : mid ? 8 : 7), 'leafDark', 1.05]],
    [[trunkGeo(1.1, 0.11, 0.2, -0.15, seg, sides), 'trunk', 0], [canopyGeo(0.85, n, 31, d), 'blossom', 1.65]],
  ];
  // a few pale blossoms dotted over the blossom tree's canopy (near and mid trees)
  if (near || mid) {
    const R = rng(91), dots = [];
    for (let i = 0; i < 12; i++) { const a = R() * TAU, e = R() * 1.1 - 0.2, g = new THREE.IcosahedronGeometry(0.07, 0); g.translate(Math.cos(a) * Math.cos(e) * 0.95, 1.65 + Math.sin(e) * 0.85, Math.sin(a) * Math.cos(e) * 0.95); dots.push(g); }
    kinds[2].push([mergeGeos(dots), 'petal', 0]);
  }
  return (TREE_CACHE[level] = kinds);
}
// fruit for an orchard tree (version 48): round fruit dotted over a round tree's canopy (kind 0), to batch with it
const FRUIT = {};
function fruitGeo(seed = 5, n = 14) {
  if (FRUIT[seed + ':' + n]) return FRUIT[seed + ':' + n];
  const R = rng(seed), dots = [];
  for (let i = 0; i < n; i++) { const a = R() * TAU, e = R() * 1.0 - 0.35, g = new THREE.OctahedronGeometry(0.11, 0); g.translate(Math.cos(a) * Math.cos(e) * 1.0, 1.85 + Math.sin(e) * 0.9, Math.sin(a) * Math.cos(e) * 1.0); dots.push(g); }
  return (FRUIT[seed + ':' + n] = mergeGeos(dots));
}
// a bush: a small cluster of clumps
let BUSH = null;
function bushGeo() { return BUSH || (BUSH = canopyGeo(0.42, 3, 53, 0)); }

// ---------- flowers: a daisy (five petals round a gold middle) and a tulip, each with a stem and two leaves ----------
function petalShape(n, r, w) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 0.5) / n * TAU;
    const p = (ang, rad) => [Math.cos(ang) * rad, Math.sin(ang) * rad];
    const [ax, ay] = p(a - w, r * 0.25), [cx, cy] = p(a, r * 1.25), [bx, by] = p(a + w, r * 0.25);
    if (i === 0) s.moveTo(ax, ay);
    s.quadraticCurveTo(cx - Math.sin(a) * r * 0.5, cy + Math.cos(a) * r * 0.5, ...p(a, r));
    s.quadraticCurveTo(cx + Math.sin(a) * r * 0.5, cy - Math.cos(a) * r * 0.5, bx, by);
    s.lineTo(...p(b - w, r * 0.25));
  }
  return s;
}
let FLOWERS = null;
function flowerGeos() {
  if (FLOWERS) return FLOWERS;
  // daisy head: flat petals facing up, tipped a little towards the camera
  const daisy = new THREE.ShapeGeometry(petalShape(5, 0.1, 0.42), 3); daisy.rotateX(-Math.PI / 2 + 0.35); daisy.translate(0, 0.3, 0);
  const middle = new THREE.CircleGeometry(0.035, 8); middle.rotateX(-Math.PI / 2 + 0.35); middle.translate(0, 0.305, 0.004);
  // tulip: a cup of three rounded petals
  const tulip = new THREE.LatheGeometry([[0, 0], [0.05, 0.01], [0.075, 0.06], [0.07, 0.11], [0.045, 0.135]].map(([x, y]) => new THREE.Vector2(x, y)), 6); tulip.translate(0, 0.27, 0);
  // stem and two leaves
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 0.3, 4); stem.translate(0, 0.15, 0);
  const leafS = new THREE.Shape(); leafS.moveTo(0, 0); leafS.quadraticCurveTo(0.05, 0.05, 0, 0.13); leafS.quadraticCurveTo(-0.05, 0.05, 0, 0);
  const leaves = [-1, 1].map((sx) => { const g = new THREE.ShapeGeometry(leafS, 2); g.rotateZ(sx * 0.7); g.rotateY(sx * 0.4); g.translate(sx * 0.012, 0.04 + (sx > 0 ? 0.04 : 0), 0); return g; });
  return (FLOWERS = { daisy, middle, tulip, green: mergeGeos([stem, ...leaves]) });
}

// ---------- grass: a tuft of five blades, which sway in the breeze ----------
let TUFT = null;
function tuftGeo() {
  if (TUFT) return TUFT;
  const pos = [], R = rng(17);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + R(), r = 0.04 + R() * 0.03, h = 0.16 + R() * 0.12, lean = 0.05 + R() * 0.05;
    const bx = Math.cos(a) * r, bz = Math.sin(a) * r, px = -Math.sin(a) * 0.03, pz = Math.cos(a) * 0.03;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // point every blade's normal up, so the tuft is lit like the ground it grows from
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return (TUFT = g);
}
// make a material sway: the higher a vertex, the more it moves with the breeze (uTime is shared and ticked by the game)
const WIND = { uTime: { value: 0 } };
function swaying(mat, amount = 0.06) {
  if (mat.userData.sway) return mat;   // (once: a shared material may be handed in again)
  mat.userData.sway = amount;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uTime = WIND.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wOrigin = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
      #else
        vec3 wOrigin = vec3(0.0);
      #endif
      float wk = transformed.y * ${amount.toFixed(3)} * 6.0;
      transformed.x += sin(uTime * 1.7 + wOrigin.x * 0.6 + wOrigin.z * 0.3) * wk;
      transformed.z += cos(uTime * 1.3 + wOrigin.z * 0.5) * wk * 0.6;`);
  };
  mat.customProgramCacheKey = () => 'sway' + amount;
  return mat;
}

// ---------- butterflies: two wings hinged at the body, flapping ----------
function butterfly(tex, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.2 });
  const wings = [];
  for (const sx of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(0.22, 0.3);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, sx < 0 ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5);   // each wing its half of the picture
    geo.translate(sx * 0.11, 0, 0); geo.rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(geo, mat); w.userData.sx = sx; g.add(w); wings.push(w);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.12, 2, 4), new THREE.MeshBasicMaterial({ color: 0x3a2a4a })); body.rotation.x = Math.PI / 2; g.add(body);
  g.userData.noAO = true;
  g.userData.flap = (t) => { const a = 0.15 + Math.abs(Math.sin(t)) * 1.1; wings[0].rotation.z = a; wings[1].rotation.z = -a; };
  return g;
}

// ---------- scattering them (moved here from main.js in version 49, so places import them directly) ----------
// the materials trees are drawn with, by the keys treeKinds names
const NATURE_MAT = { trunk: MAT.trunk, leaf: MAT.leaf, leafDark: MAT.leafDark, blossom: MAT.blossom, petal: MAT.plain(0xfff4f0, { roughness: 0.7 }) };
const FLOWER_COLS = LOOK.ink ? [0xf2b8a2, 0xf6d24a, 0xfff6ea, 0xc8a8ff, 0xe8857a, 0x8fc9d8, 0xff9fc4] : [0xff6b8a, 0xffd35c, 0xb28dff, 0xffffff, 0xff9f5a, 0x7ec8ff];
// (version 136) cut an instanced mesh spread over a wide area into square tiles `size` across, each its own instanced
// mesh with its own bounds, so the renderer skips the tiles that are off screen instead of drawing the lot every frame.
// The original is replaced in its parent; returns the tiles.
const _tm = new THREE.Matrix4(), _tc = new THREE.Color(), _tp = new THREE.Vector3();
function tileInstances(im, size = 20) {
  const parent = im.parent, n = im.count; if (!parent || n < 40) return [im];
  const groups = new Map();
  for (let i = 0; i < n; i++) { im.getMatrixAt(i, _tm); _tp.setFromMatrixPosition(_tm); const k = Math.floor(_tp.x / size) + ',' + Math.floor(_tp.z / size); let gl = groups.get(k); if (!gl) groups.set(k, gl = []); gl.push(i); }
  if (groups.size < 2) return [im];
  const tiles = [];
  for (const idx of groups.values()) {
    const t = new THREE.InstancedMesh(im.geometry, im.material, idx.length);
    idx.forEach((i, j) => { im.getMatrixAt(i, _tm); t.setMatrixAt(j, _tm); if (im.instanceColor) { im.getColorAt(i, _tc); t.setColorAt(j, _tc); } });
    t.castShadow = im.castShadow; t.receiveShadow = im.receiveShadow; t.renderOrder = im.renderOrder; Object.assign(t.userData, im.userData);
    t.position.copy(im.position); t.quaternion.copy(im.quaternion); t.scale.copy(im.scale);
    t.computeBoundingSphere(); parent.add(t); tiles.push(t);
  }
  parent.remove(im);
  return tiles;
}
// flowers: fill(add) calls add(x, z, colour, tulip) for each; drawn as four instanced meshes (heads, middles, tulips, greens)
function scatterFlowers(parent, fill) {
  const list = []; fill((x, z, c, tulip) => list.push([x, z, c, tulip]));
  const F = flowerGeos(), petals = swaying(std({ roughness: 0.8, side: THREE.DoubleSide }), 0.05), greenM = swaying(MAT.leafDark.clone(), 0.05);
  const tul = list.filter((f) => f[3]), dai = list.filter((f) => !f[3]);
  const mk = (geo, mat, items, colour) => {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length)); im.count = items.length; im.userData.noAO = true; im.castShadow = false;
    items.forEach(([x, z, c], i) => { const s = 1.15 + ((x * 7.3 + z * 3.1) % 1 + 1) % 1 * 0.45; im.setMatrixAt(i, xform(x, 0, z, 0, (x * 13.7 + z) % TAU, 0, s, s, s)); if (colour) im.setColorAt(i, new THREE.Color(colour(c))); });
    parent.add(im); tileInstances(im); return im;   // (in tiles: version 136)
  };
  mk(F.green, greenM, list);   // every flower has a stem and leaves
  mk(F.daisy, petals, dai, (c) => c);
  mk(F.middle, swaying(MAT.plain(0xf0b030, { roughness: 0.7 }).clone(), 0.05), dai);
  mk(F.tulip, petals, tul, (c) => c);
}
// grass tufts: fill(add) calls add(x, z); one instanced mesh, in a few greens, swaying in the breeze
function scatterGrass(parent, fill) {
  const list = []; fill((x, z) => list.push([x, z]));
  const greens = LOOK.ink ? [0xa6d3a4, 0x94c79a, 0xb4dcae, 0x88bd92] : [0x6fc25a, 0x5aae4a, 0x86d36a];
  const im = new THREE.InstancedMesh(tuftGeo(), swaying(std({ roughness: 0.9, side: THREE.DoubleSide }), 0.07), list.length);
  im.userData.noAO = true; im.castShadow = false;
  list.forEach(([x, z], i) => { const s = 0.8 + ((x * 3.7 + z * 5.3) % 1 + 1) % 1 * 0.7; im.setMatrixAt(i, xform(x, 0, z, 0, (x * 11.1 + z * 7.7) % TAU, 0, s, s * (0.8 + (i % 5) * 0.1), s)); im.setColorAt(i, new THREE.Color(greens[i % greens.length])); });
  parent.add(im); tileInstances(im); return im;   // (in tiles: version 136)
}

export { FLOWER_COLS, NATURE_MAT, scatterFlowers, scatterGrass, tileInstances, WIND, bushGeo, butterfly, flowerGeos, fruitGeo, swaying, treeKinds, tuftGeo };
