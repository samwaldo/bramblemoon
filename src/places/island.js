// Unicorn Island (version 66, a "coming soon" place on the world map, Stardust's): a green island (a real coastline since version 103) in a turquoise
// sea, on its own plot under the castle's sky and time of day. A rainbow stands on the lake's far shore: walk onto it and
// you come down another rainbow onto the island's pink sand beach (the curtain is a swirl of colour, `veil: 'magic'`).
// On the island: a waterfall falling in rainbow stripes into a round pool, a grove of glowing crystals, six singing
// crystals in a row (tap them: each sings a note; play all six up the scale and the island bursts into rainbows),
// candyfloss trees, flowers in every colour, big seashells on the beach (tap the pink one: it sings of the sea), and a
// herd of unicorns, two grown-ups and two foals, grazing and trotting about (src/content/critters.js).
// Its parent is the lake, so friends walk out of the castle, round the lake and up the rainbow.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { ISLAND_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { NATURE_MAT, bushGeo, scatterFlowers, scatterGrass, treeKinds } from '../engine/nature.js';
import { sourcedProp } from '../engine/assets.js';
import { islandR, storyWater } from '../engine/water.js';
import { climbing } from '../engine/climb.js';

let FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const BOW = { x: 71.4, z: 6.6 };   // the rainbow on the lake's far shore (the lake's own ground)
const RAINBOW = [0xff8fa3, 0xffb86b, 0xffe27a, 0x9fe0a0, 0x8fd0ff, 0xc8a8ff];
const ISLAND = definePlace({
  id: 'island', name: 'Unicorn Island', parent: 'lake', floor: 0, key: 'u',
  models: ['props/waterfall', 'props/crystals'],
  veil: 'magic',
  button: { icon: 'rainbow', label: 'Unicorn Island', go: 'Walk up the rainbow to Unicorn Island', back: 'Go back to the lake' },
  music: { bpm: 92, per: 8, root: 67, prog: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]], lead: 'flute', arp: 'harp', dens: 0.55 },
  narration: ISLAND_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - BOW.x, z - BOW.z) < 1.4,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.5, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, BOW.x, 0.07, BOW.z, PLACES.lake.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(11.5, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = ISLAND_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildIsland(); },
});
ISLAND.camera = { home: [ISLAND.x, 0, 1.0], zoom: 0.8, min: 16, max: 44, bounds: [ISLAND.x - 13, ISLAND.x + 13, -12, 13] };
ISLAND.labelAt = [ISLAND.x, 6.0, -10];
ISLAND.doorLabel = [BOW.x, 5.0, BOW.z];
const IP = (lx, y, lz) => V3(ISLAND.x + lx, y, lz);
// (version 122) the lookout: a rocky knoll beside the waterfall, west of it, that friends climb by stone steps up its
// side to a grassy top with a bench and a flag, looking out over the waterfall and the sea
const LOOK = { x: -5.4, z: -11.0, r: 2.3, y: 3.0 };
const LOOKUP = [[-9.8, -5.8, 0], [-10.6, -7.7, 0.95], [-9.9, -9.6, 1.9], [-8.4, -10.7, 2.75], [-7.5, -10.95, 3.0]];
climbing(ISLAND, [{ path: LOOKUP.map(([x, z, y]) => IP(x, y, z)), top: { x: ISLAND.x + LOOK.x, z: LOOK.z, r: LOOK.r, y: LOOK.y }, width: 1.3 }]);
// the way in: from the lake's north path, east along the shore to the rainbow; down onto the island's south-east beach
ISLAND.portal = { outside: V3(53.2, 0, 10.4), castleSide: [V3(62, 0, 11.8), V3(BOW.x, 0, BOW.z)], arrive: IP(8.6, 0, 8.6), placeSide: [IP(6.2, 0, 6.2)], foot: IP(6.2, 0, 6.2) };

// the island's coast (version 103): radius 14.4 plus bulges outwards (src/engine/water.js, islandR), never in, so the
// walkable middle stays as it was
const COAST = { r: 14.4, waves: [[2.2, 2, 0.7], [1.5, 3, 2.1], [0.9, 5, 4.0], [0.6, 7, 1.2]] };
const C = { sand: 0xffd6c8, sea: 0x5fc8d8, seaDeep: 0x3fa8c8, rock: 0xb9a8c8, shell: 0xffb8c8, shell2: 0xfff0e0, gold: 0xf2c14e, white: 0xffffff };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.75, ...o })); return m.get(k); }; })();
const pick = (a) => a[(Math.random() * a.length) | 0];
// a rainbow arch: six coloured bands, `r` its radius, standing at the origin across x
function rainbowArch(r, w, parent) {
  const g = new THREE.Group(); parent.add(g);
  RAINBOW.forEach((c, i) => {
    const m = mesh(new THREE.TorusGeometry(r - i * w, w * 0.55, 6, 40, Math.PI), MAT.plain(c, { emissive: c, emissiveIntensity: 0.35, roughness: 0.5, transparent: true, opacity: 0.9 }), 0, 0, 0, g, { cast: false, receive: false });
    m.userData.noAO = true;
  });
  return g;
}

function buildIsland() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; ISLAND.group = g;
  const X = ISLAND.x, b = new Batch(), r = mulberry32(6666), posts = ISLAND.posts;
  b.push(X, 0, 0);

  // ---- the sea all round, a pink sand beach, and the grass on top ----
  // (version 103: not a circle any more. The coast bulges out into headlands and bays (COAST, the same shape the sea's
  // shader finds its shore by), a sandbar trails off to the south, rocks stand in the surf, and a cliff rises behind the
  // waterfall; out at sea a little islet with a lighthouse, sea stacks and far islands on the horizon)
  const sea = new THREE.CircleGeometry(70, 48); sea.rotateX(-Math.PI / 2);
  const seaM = storyWater({ deep: 0x1f7fa8, shallow: 0x8fe0d8, blob: { x: X, z: 0, r: COAST.r + 0.6, waves: COAST.waves }, bank: 0.6, fade: 9, wobble: 0.45, flow: [0.06, 0.1] });   // (storybook water, version 102)
  const seaMesh = mesh(sea, seaM, X, -0.3, 0, g, { cast: false }); seaMesh.userData.noAO = true; seaMesh.userData.keep = true;
  const blobShape = (inset, n = 96) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = islandR(COAST, a) - inset; pts.push(new THREE.Vector2(Math.cos(a) * rr, -Math.sin(a) * rr)); } return new THREE.Shape(pts); };
  { const sand = new THREE.ExtrudeGeometry(blobShape(-0.9), { depth: 0.66, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.9, bevelSegments: 2, curveSegments: 4 }); sand.rotateX(-Math.PI / 2); sand.translate(0, -0.87, 0);   // (its top, bevel and all, just under the grass)
    const sm = mesh(sand, paint(C.sand, { roughness: 0.95 }), X, 0, 0, g, { cast: false }); sm.receiveShadow = true; }
  const grass = new THREE.ShapeGeometry(blobShape(2.2), 4); grass.rotateX(-Math.PI / 2);
  { const uv = grass.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.4); }
  const gm = mesh(grass, MAT.grass, X, 0.015, 0, g, { cast: false }); gm.receiveShadow = true;
  // the sandbar, trailing off to the south into the shallows, with a few shells
  { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, w = 1.3 * Math.sin(t * Math.PI) + 0.25; pts.push([-2 + t * 3 - w * 0.6, 13 + t * 9]); } for (let i = 24; i >= 0; i--) { const t = i / 24, w = 1.3 * Math.sin(t * Math.PI) + 0.25; pts.push([-2 + t * 3 + w * 0.6, 13 + t * 9]); }
    const bar = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), 2); bar.rotateX(-Math.PI / 2);
    b.add(bar, paint(C.sand, { roughness: 0.95 }), 0, -0.12, 0);
    for (let k = 0; k < 4; k++) b.add(G.sphLo, paint(k % 2 ? C.shell : C.shell2), -1.4 + k * 0.8, -0.08, 15 + k * 1.6, 0, k, 0, 0.18, 0.1, 0.24); }
  // the cliff behind the waterfall: tumbled rock with grassy tops, the island's high ground
  { const rockA = paint(C.rock, { roughness: 0.9, flatShading: true }), rockB = paint(0xa898c0, { roughness: 0.9, flatShading: true }), top = paint(0x9fd18a, { roughness: 0.9 });
    for (const [x, z, sx, sy, sz, ry] of [[-2.6, -13.8, 2.0, 2.6, 1.7, 0.3], [0.4, -14.2, 2.6, 3.4, 2.0, 1.1], [4.4, -13.0, 2.2, 2.8, 1.8, 2.0], [7.6, -11.4, 1.7, 1.9, 1.5, 0.6], [2.2, -16.2, 2.2, 2.4, 1.7, 0.2]]) {
      b.add(G.dodec, r() < 0.5 ? rockA : rockB, x, sy * 0.45, z, 0, ry, 0, sx, sy, sz);
      b.add(G.sphLo, top, x, sy * 1.12, z, 0, ry, 0, sx * 0.62, sy * 0.22, sz * 0.58);
      posts.push([X + x, z, Math.max(sx, sz) * 0.8]);
    }
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (r() - 0.5) * 1.6, d = 14 + r() * 3; b.add(G.dodec, r() < 0.5 ? rockA : rockB, Math.cos(a) * d, 0.1, Math.sin(a) * d, r(), r() * 6, 0, 0.8 + r(), 0.6 + r() * 0.8, 0.8 + r()); }   // rocks in the surf below the cliff
  }
  // (version 122) the lookout knoll: faceted rock in the cliff's lilacs, a grassy top, stone steps up its west side
  { const rockA = paint(C.rock, { roughness: 0.9, flatShading: true }), rockB = paint(0xa898c0, { roughness: 0.9, flatShading: true }), top = paint(0x9fd18a, { roughness: 0.9 }), step = paint(0xe8dcef, { roughness: 0.8 });
    const { x: kx, z: kz, r: kr, y: ky } = LOOK;
    b.add(cylGeo(kr + 0.15, kr + 0.9, ky, 9), rockA, kx, ky / 2 - 0.02, kz, 0, 0.3, 0);
    b.add(cylGeo(kr + 0.5, kr + 1.1, ky * 0.55, 7), rockB, kx + 0.3, ky * 0.27, kz - 0.4, 0, 1.1, 0);
    b.add(cylGeo(kr + 0.05, kr + 0.1, 0.22, 20), top, kx, ky - 0.08, kz);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.4; b.add(G.dodec, k % 2 ? rockA : rockB, kx + Math.cos(a) * (kr + 0.7), 0.5 + (k % 3) * 0.3, kz + Math.sin(a) * (kr + 0.7), r(), r() * 6, 0, 0.7 + r() * 0.5, 0.8 + r() * 0.6, 0.7 + r() * 0.4); }
    // the steps: a slab every little rise, each on a block of rock down to the sand
    const pts = LOOKUP; let run = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0, y0] = pts[i], [x1, z1, y1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round((y1 - y0) / 0.24)), ry = Math.atan2(x1 - x0, z1 - z0);
      for (let s = 0; s < n; s++) { const t = (s + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t;
        b.add(boxGeo(1.25, 0.14, len / n + 0.06), step, x, y - 0.03 + (run++ % 2) * 0.004, z, 0, ry, 0);
        if (y > 0.2) b.add(G.dodec, (s + i) % 2 ? rockA : rockB, x, y / 2 - 0.12, z, 0, ry + s, 0, 0.75, y / 2 + 0.05, 0.62); }
    }
    // on top: a bench looking out, a little flag, flowers
    b.push(kx + 0.9, ky, kz + 0.2, 1.9);
    b.add(boxGeo(1.3, 0.08, 0.4), MAT.wood, 0, 0.42, 0); b.add(boxGeo(1.3, 0.36, 0.06), MAT.wood, 0, 0.66, -0.2);
    for (const s of [-1, 1]) b.add(boxGeo(0.08, 0.42, 0.36), MAT.woodDark || MAT.wood, s * 0.55, 0.2, 0);
    b.pop();
    b.add(cylGeo(0.04, 0.04, 2.2, 6), MAT.woodDark || MAT.wood, kx - 1.3, ky + 1.1, kz - 1.0);
    const pen = new THREE.BufferGeometry(); pen.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.5, 0, 0.9, -0.25, 0], 3)); pen.computeVertexNormals();
    b.add(pen, paint(0xff8fa3, { side: THREE.DoubleSide }), kx - 1.28, ky + 2.15, kz - 1.0);
    for (let k = 0; k < 10; k++) { const a = r() * TAU, d = r() * (kr - 0.5); b.add(G.sphLo, paint([0xffd0e6, 0xfff2b0, 0xffffff][k % 3]), kx + Math.cos(a) * d, ky + 0.06, kz + Math.sin(a) * d, 0, 0, 0, 0.09, 0.06, 0.09); }
    posts.push([X + kx, kz, kr + 0.9]);
  }
  // the little jetty on the east shore, with a rowing boat
  { const jx = islandR(COAST, 0.1) - 1.4; b.push(jx, 0, 1.2, 0);
    for (let k = 0; k < 9; k++) b.add(boxGeo(0.6, 0.08, 1.4), MAT.wood, k * 0.62, 0.12, 0);
    for (let k = 2; k <= 4; k++) for (const s of [-1, 1]) b.add(cylGeo(0.07, 0.07, 1.1, 6), MAT.woodDark || MAT.wood, k * 1.3, -0.25, s * 0.66);
    b.push(4.6, -0.18, 1.5, 0.3); b.add(G.sphLo, paint(0xffffff), 0, 0, 0, 0, 0, 0, 1.0, 0.3, 0.42); b.add(G.sphLo, paint(0xff9fb8), 0, 0.12, 0, 0, 0, 0, 0.95, 0.16, 0.38); b.pop();
    b.pop(); }
  // tide pools on the beach, with starfish
  for (const [a, rr] of [[2.4, 13.4], [3.6, 13.0], [-2.2, 13.6]]) { const x = Math.cos(a) * rr, z = Math.sin(a) * rr; const tp = new THREE.CircleGeometry(0.55 + r() * 0.3, 14); tp.rotateX(-Math.PI / 2); b.add(tp, paint(0x7fd8d8, { roughness: 0.15, emissive: 0x2fa8b0, emissiveIntensity: 0.2 }), x, 0.025, z); const st = new THREE.ShapeGeometry(star5(0.16, 0.07)); st.rotateX(-Math.PI / 2); b.add(st, paint(0xff9f7a), x + 0.15, 0.035, z + 0.1, 0, r() * 6, 0); }
  // dressing the wider beaches: dune grass, shells, driftwood and a few trees out on the headlands
  { const dune = paint(0xa8d08a, { roughness: 0.9 }), drift = paint(0xc8b49a, { roughness: 1 });
    for (let k = 0, n = 0; k < 400 && n < 46; k++) {
      const a = r() * TAU, outer = islandR(COAST, a), inner = outer - 2.2, wide = outer - 14.4; if (wide < 0.8) continue;
      const d = inner + 0.5 + r() * (outer - inner - 0.9), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - 8.6, z - 8.6) < 3.5 || (z < -9 && Math.abs(x) < 9)) continue;
      const pick3 = r();
      if (pick3 < 0.55) b.add(bushGeo(), dune, x, 0.12, z, 0, r() * 6, 0, 0.5, 0.7, 0.5);
      else if (pick3 < 0.8) b.add(G.sphLo, paint([C.shell, C.shell2, 0xffd27a][n % 3]), x, 0.04, z, 0, r() * 6, 0, 0.16, 0.09, 0.22);
      else if (pick3 < 0.9) b.add(G.cylLo, drift, x, 0.08, z, 0, r() * 6, Math.PI / 2, 0.09, 1.1, 0.09);
      else if (wide > 1.6) { const s = 0.9 + r() * 0.4; for (const [geo, key, y] of TK0()[2]) b.add(geo, key === 'leaf' ? paint([0xffd0e6, 0xd8c8ff][n % 2], { roughness: 0.9 }) : NATURE_MAT[key], x, y * s, z, 0, r() * 6, 0, s, s, s); posts.push([X + x, z, 0.5]); }
      n++;
    }
  }
  // out at sea: an islet with a lighthouse, sea stacks, and far islands on the horizon
  { const ix = -24, iz = 9; const isl = new THREE.CylinderGeometry(2.4, 3.2, 0.9, 14); b.add(isl, paint(C.sand, { roughness: 0.95 }), ix, -0.3, iz); b.add(G.sphLo, paint(0x9fd18a), ix, 0.15, iz, 0, 0, 0, 2.0, 0.35, 2.0);
    for (let k = 0; k < 5; k++) b.add(cylGeo(0.62 - k * 0.06, 0.68 - k * 0.06, 0.8, 12), paint(k % 2 ? 0xffffff : 0xff8fa3), ix + 0.4, 0.55 + k * 0.8, iz - 0.3);
    b.add(cylGeo(0.5, 0.5, 0.5, 12), paint(0xfff2b0, { emissive: 0xffd36b, emissiveIntensity: 0.8 }), ix + 0.4, 4.6, iz - 0.3); b.add(G.cone, paint(0x7a68d0), ix + 0.4, 5.25, iz - 0.3, 0, 0, 0, 0.62, 0.8, 0.62);
    ISLAND.lamp = V3(X + ix + 0.4, 4.6, iz - 0.3);
    for (const [x, z, s] of [[20, -10, 1.6], [22, -7, 1.0], [-18, -16, 1.4], [16, 19, 1.2], [-20, 18, 1.0]]) b.add(G.dodec, paint(C.rock, { flatShading: true }), x, 0.2 * s, z, 0, x, 0, s, s * 2.2, s);
    for (const [x, z, sx, sy] of [[-52, -30, 16, 4], [-36, -48, 12, 3], [44, -44, 18, 5], [56, 22, 12, 3]]) b.add(G.sphLo, paint(0x9fc8c8, { roughness: 1 }), x, -0.6, z, 0, 0, 0, sx, sy, sx * 0.6);
  }
  // ---- the waterfall and its pool at the north end (made in Meshy) ----
  const wf = [0.4, -8.4];
  const fall = sourcedProp('props/waterfall', 4.6);
  const wfG = new THREE.Group(); wfG.position.set(X + wf[0], 0, wf[1]); wfG.userData.keep = true; g.add(wfG);
  if (fall) wfG.add(fall); else { mesh(G.sph, paint(C.rock), 0, 1.4, 0, wfG).scale.set(3, 2.2, 2.4); }
  posts.push([X + wf[0], wf[1], 2.8]);

  // ---- the crystal grove on the west side (made in Meshy), and the six singing crystals in an arc ----
  const cg = [-8.2, -2.6];
  const cry = sourcedProp('props/crystals', 2.8);
  const cryG = new THREE.Group(); cryG.position.set(X + cg[0], 0, cg[1]); cryG.rotation.y = 0.9; cryG.userData.keep = true; g.add(cryG);
  if (cry) cryG.add(cry);
  posts.push([X + cg[0], cg[1], 1.6]);
  const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0];   // C D E F G A
  const sing = [], crystalGeo = new THREE.CylinderGeometry(0.01, 0.26, 0.6, 6); crystalGeo.translate(0, 0.3, 0);
  const body = new THREE.CylinderGeometry(0.26, 0.26, 1, 6); body.translate(0, 0.5, 0);
  let tune = 0;   // how many of the scale have been played in order
  RAINBOW.forEach((c, i) => {
    const a = -0.95 + i * 0.38, x = -5.4 + Math.cos(a) * 3.0 + 3.0, z = 3.2 + Math.sin(a) * 3.0, h = 0.95 + i * 0.16;
    const m = MAT.plain(c, { emissive: c, emissiveIntensity: 0.3, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 });
    const cr = new THREE.Group(); cr.position.set(X + x, 0, z); cr.userData.keep = true; g.add(cr);
    posts.push([X + x, z, 0.3]);   // (version 142: walk round the crystals, not through them)
    mesh(body, m, 0, 0, 0, cr, { cast: false }).scale.set(1, h, 1);
    mesh(crystalGeo, m, 0, h, 0, cr, { cast: false });
    mesh(G.sphLo, paint(C.rock), 0, 0.05, 0, cr).scale.set(0.38, 0.14, 0.38);
    const rec = { cr, m, h, glow: 0 }; sing.push(rec);
    addProp(cr, 'crystal' + i, () => {
      rec.glow = 1; AudioSys.tone && AudioSys.tone({ f: NOTES[i], dur: 1.2, gain: 0.12, type: 'sine', rev: 0.5 }); AudioSys.tone && AudioSys.tone({ f: NOTES[i] * 2, dur: 0.8, gain: 0.04, type: 'triangle', rev: 0.5 });
      FX.burst('sparkle', cr.position.clone().add(V3(0, h + 0.4, 0)), 6, { color: c });
      tune = i === tune ? tune + 1 : i === 0 ? 1 : 0;
      if (tune === 6) { tune = 0; ISLAND.celebrate = 3.5; sayLine('narrator', pick(ISLAND_LINES.tune), 2); setTimeout(() => AudioSys.chime && AudioSys.chime(2), 300); }
    });
  });

  // ---- candyfloss trees round the edge, flowers in every colour, shells on the beach ----
  const TK = treeKinds('near');
  const trees = [];
  for (let i = 0, n = 0; i < 400 && n < 22; i++) {
    const a = r() * TAU, d = 9 + r() * 2.8, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if ((x + z) > 4 && d < 12.5 && r() < 0.8) continue;           // open on the camera's side
    if (Math.hypot(x - 8.6, z - 8.6) < 4.5 || Math.hypot(x - wf[0], z - wf[1]) < 3.8 || Math.hypot(x - cg[0], z - cg[1]) < 2.8) continue;
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2.2)) continue;
    const s = 1.0 + r() * 0.6, ry = r() * TAU, kind = r() < 0.6 ? 2 : 0;
    for (const [geo, key, y] of TK[kind]) b.add(geo, key === 'leaf' ? paint([0xc8e8a8, 0xffd0e6, 0xd8c8ff][n % 3], { roughness: 0.9 }) : NATURE_MAT[key], x, y * s, z, 0, ry, 0, s, s, s);
    trees.push([x, z]); posts.push([X + x, z, 0.6]); n++;
  }
  for (let i = 0; i < 14; i++) { const a = r() * TAU, d = 10.5 + r() * 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - 8.6, z - 8.6) < 4) continue; const s = 0.7 + r() * 0.5; b.add(bushGeo(), paint([0xb8e0b0, 0xffc8dc, 0xd0c0ff][i % 3], { roughness: 0.9 }), x, 0.25 * s, z, 0, r() * 6, 0, s, s * 0.75, s); }
  // shells and starfish on the sand
  const shellAt = [];
  for (let i = 0; i < 12; i++) {
    const a = r() * TAU, d = 12.8 + r() * 1.6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (i % 3 === 0) { const st = new THREE.ShapeGeometry(star5(0.28, 0.12)); st.rotateX(-Math.PI / 2); b.add(st, paint([0xff9f7a, 0xffd27a][i % 2]), x, 0.03, z, 0, r() * 6, 0); }
    else { b.add(G.sphLo, paint(i % 2 ? C.shell : C.shell2), x, 0.04, z, 0, r() * 6, 0, 0.22, 0.12, 0.3); }
    shellAt.push([x, z]);
  }
  // the singing conch: a big pink shell on the beach by the landing
  const conch = new THREE.Group(); conch.position.set(X + 11.2, 0.05, 3.4); conch.rotation.y = -0.8; conch.userData.keep = true; g.add(conch);
  mesh(new THREE.ConeGeometry(0.42, 1.3, 10, 1, true), paint(C.shell, { side: THREE.DoubleSide }), 0, 0.35, 0, conch).rotation.z = Math.PI / 2;
  mesh(G.sph, paint(C.shell2), -0.55, 0.35, 0, conch).scale.set(0.3, 0.36, 0.36);
  for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.42 - k * 0.07, 0.03, 4, 14), paint(0xff9fb8), 0.1 + k * 0.16, 0.35, 0, conch).rotation.y = Math.PI / 2;
  addProp(conch, 'conch', () => {
    [0, 0.25, 0.5].forEach((at, k) => AudioSys.tone && AudioSys.tone({ f: [392, 523.25, 659.25][k], f2: [440, 587.33, 698.46][k], at, dur: 1.4, gain: 0.07, type: 'sine', rev: 0.7, vib: 5 }));
    AudioSys.splash && AudioSys.splash(); FX.burst('splash', IP(13.5, 0, 4.4), 16); FX.burst('sparkle', conch.position.clone().add(V3(0, 0.9, 0)), 10, { color: 0xffc8ec });
  });
  b.build(g);
  const cols = [0xff9fc4, 0xf6d24a, 0xc8a8ff, 0x8fc9d8, 0xfff6ea, 0xf2b8a2];
  const busy = (x, z, m = 0.5) => posts.some(([px, pz, pr]) => Math.hypot(px - X - x, pz - z) < pr + m);
  scatterFlowers(g, (add) => { for (let i = 0, n = 0; i < 500 && n < 120; i++) { const a = r() * TAU, d = 2 + r() * 9.8, x = Math.cos(a) * d, z = Math.sin(a) * d; if (busy(x, z) || Math.hypot(x - 6.2, z - 6.2) < 1.6) continue; add(X + x, z, cols[n % cols.length], r() < 0.3); n++; } });
  scatterGrass(g, (add) => { for (let i = 0; i < 520; i++) { const a = r() * TAU, d = 1 + r() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d; if (busy(x, z, 0.2)) continue; add(X + x, z); } });

  // ---- the rainbow over the landing, and its twin on the lake's far shore (the way in) ----
  const land = rainbowArch(3.0, 0.22, g); land.position.set(X + 9.4, 0, 9.4); land.rotation.y = Math.PI / 4;
  const shore = new THREE.Group(); shore.userData.keep = true; PLACES.lake.group.add(shore);
  const bow = rainbowArch(3.0, 0.22, shore); bow.position.set(BOW.x, 0, BOW.z); bow.rotation.y = 0.5;
  for (const s of [-1, 1]) { const p = V3(BOW.x + Math.cos(0.5) * 2.0 * s, 0.12, BOW.z - Math.sin(0.5) * 2.0 * s); const puff = mesh(G.sphLo, MAT.plain(C.white, { roughness: 1 }), p.x, p.y, p.z, shore, { cast: false }); puff.scale.set(0.8, 0.35, 0.8); }
  const bowHit = mesh(boxGeo(5, 3.4, 1.4), HIT_MAT, BOW.x, 1.7, BOW.z, shore, { cast: false, receive: false }); bowHit.rotation.y = 0.5;
  addProp(bowHit, 'rainbowBridge', () => View.go('island'));
  const back = mesh(boxGeo(3, 3, 3), HIT_MAT, X + 9.4, 1.5, 9.4, g, { cast: false, receive: false });
  addProp(back, 'rainbowHome', () => View.go('lake'));

  // ---- where friends can go ----
  ISLAND.hub = IP(0.8, 0, 1.2);
  ISLAND.wander = [IP(-3, 0, -3.4), IP(4, 0, -3), IP(-3.6, 0, 4.8), IP(6.2, 0, 6.2), IP(5.4, 0, 0.4), IP(-6.4, 0, 1.0), IP(1.2, 0, 6.6), IP(-1.6, 0, -6.0)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('island', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(-1.6, -5.4, wf[0], wf[1], ['bathe', 'splash', 'drink', 'look']);   // at the waterfall's pool
  sp(2.4, -5.6, wf[0], wf[1], ['splash', 'look', 'sing']);
  sp(-3.4, 2.4, -5.2, 4.0, ['sing', 'magic', 'look']);                 // at the singing crystals
  sp(-5.8, -1.2, cg[0], cg[1], ['magic', 'look', 'sparkle']);           // in the crystal grove
  sp(3.4, 2.6, 0, 0, ['prance', 'eat', 'play', 'rainbow']);             // the meadow, for grazing and prancing
  sp(-0.8, 0.6, 3, 3, ['dance', 'prance', 'play']);
  sp(10.6, 1.0, 14, 2, ['look', 'stargaze', 'idle']);                   // on the beach, looking out to sea
  sp(5.2, -7.0, 8, -9, ['sit', 'nap', 'look']);                         // under the candyfloss trees
  sp(8.2, 4.2, 9.4, 9.4, ['look', 'rainbow', 'idle']);                  // by the rainbow
  spot('island', X + LOOK.x + 0.9, LOOK.z + 0.2, { face: 1.9, y: 0.42, verbs: ['sit', 'nap', 'look'], sp: 'h', approach: [X + LOOK.x + 0.9 + Math.sin(1.9) * 0.7, LOOK.z + 0.2 + Math.cos(1.9) * 0.7], hop: 0.25, pose: 'bench' });   // (version 122) up on the lookout: on the bench
  sp(LOOK.x + 1.4, LOOK.z - 1.1, wf[0] + 3, wf[1] - 6, ['look', 'stargaze', 'sing']);                          // at the lookout's edge, looking out to sea

  let k = 0;
  onTick((t, dt) => {
    if (!g.visible) return;
    for (const s of sing) { s.glow = Math.max(0, s.glow - dt * 1.2); s.m.emissiveIntensity = 0.3 + s.glow * 1.4; s.cr.scale.y = 1 + s.glow * 0.08; }
    if ((k -= dt) < 0) { k = 0.6 + Math.random(); const a = Math.random() * TAU, d = 15 + Math.random() * 10; FX.burst('sparkle', IP(Math.cos(a) * d, -0.1, Math.sin(a) * d), 2, { color: 0xffffff }); }
    if (ISLAND.celebrate > 0) {   // the tune played: rainbows burst over the island
      ISLAND.celebrate -= dt;
      if (Math.random() < dt * 6) { const p = IP(-8 + Math.random() * 16, 5 + Math.random() * 4, -8 + Math.random() * 14); FX.burst('star', p, 30, { color: pick(RAINBOW), scale: 3, spread: 3 }); AudioSys.pop && AudioSys.pop(); }
    }
  });
}
// a five-pointed star as a flat shape (a starfish)
const TK0 = () => treeKinds('near');
function star5(R, r) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return sh; }

export { ISLAND, useKit };
