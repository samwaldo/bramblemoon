// Unicorn Island (version 66, a "coming soon" place on the world map, Stardust's): a round green island in a turquoise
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
import { storyWater } from '../engine/water.js';

let FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const BOW = { x: 71.4, z: 6.6 };   // the rainbow on the lake's far shore (the lake's own ground)
const RAINBOW = [0xff8fa3, 0xffb86b, 0xffe27a, 0x9fe0a0, 0x8fd0ff, 0xc8a8ff];
const ISLAND = definePlace({
  id: 'island', name: 'Unicorn Island', parent: 'lake', floor: 0, key: 'u',
  models: ['props/waterfall', 'props/crystals'],
  veil: 'magic',
  button: { icon: 'horseshoe', label: 'Unicorn Island', go: 'Walk up the rainbow to Unicorn Island', back: 'Go back to the lake' },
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
// the way in: from the lake's north path, east along the shore to the rainbow; down onto the island's south-east beach
ISLAND.portal = { outside: V3(53.2, 0, 10.4), castleSide: [V3(62, 0, 11.8), V3(BOW.x, 0, BOW.z)], arrive: IP(8.6, 0, 8.6), placeSide: [IP(6.2, 0, 6.2)], foot: IP(6.2, 0, 6.2) };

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
  const sea = new THREE.CircleGeometry(60, 48); sea.rotateX(-Math.PI / 2);
  const seaM = storyWater({ deep: 0x1f7fa8, shallow: 0x8fe0d8, circles: [[X, 0, 15.2]], inside: false, bank: 0.5, fade: 9, wobble: 0.5, flow: [0.06, 0.1] });   // (storybook water, version 102)
  const seaMesh = mesh(sea, seaM, X, -0.3, 0, g, { cast: false }); seaMesh.userData.noAO = true; seaMesh.userData.keep = true;
  b.add(cylGeo(13.6, 15.6, 0.7, 48), paint(C.sand, { roughness: 0.95 }), 0, -0.34, 0);
  const grass = new THREE.CircleGeometry(12.2, 48); grass.rotateX(-Math.PI / 2);
  { const uv = grass.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5); }
  const gm = mesh(grass, MAT.grass, X, 0.015, 0, g, { cast: false }); gm.receiveShadow = true;
  // little waves round the beach: a ring of white foam
  { const foam = new THREE.RingGeometry(14.5, 15.1, 64); foam.rotateX(-Math.PI / 2); const fm = mesh(foam, MAT.plain(C.white, { emissive: 0xffffff, emissiveIntensity: 0.2, transparent: true, opacity: 0.7 }), X, -0.32, 0, g, { cast: false, receive: false }); fm.userData.noAO = true; ISLAND.foam = fm; }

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

  let k = 0;
  onTick((t, dt) => {
    if (!g.visible) return;
    seaM.emissiveIntensity = 0.16 + Math.sin(t * 0.8) * 0.04;
    if (ISLAND.foam) ISLAND.foam.scale.setScalar(1 + Math.sin(t * 1.1) * 0.012);
    for (const s of sing) { s.glow = Math.max(0, s.glow - dt * 1.2); s.m.emissiveIntensity = 0.3 + s.glow * 1.4; s.cr.scale.y = 1 + s.glow * 0.08; }
    if ((k -= dt) < 0) { k = 0.6 + Math.random(); const a = Math.random() * TAU, d = 15 + Math.random() * 10; FX.burst('sparkle', IP(Math.cos(a) * d, -0.1, Math.sin(a) * d), 2, { color: 0xffffff }); }
    if (ISLAND.celebrate > 0) {   // the tune played: rainbows burst over the island
      ISLAND.celebrate -= dt;
      if (Math.random() < dt * 6) { const p = IP(-8 + Math.random() * 16, 5 + Math.random() * 4, -8 + Math.random() * 14); FX.burst('star', p, 30, { color: pick(RAINBOW), scale: 3, spread: 3 }); AudioSys.pop && AudioSys.pop(); }
    }
  });
}
// a five-pointed star as a flat shape (a starfish)
function star5(R, r) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return sh; }

export { ISLAND, useKit };
