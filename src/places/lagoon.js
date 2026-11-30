// Mermaid Lagoon (version 88): under the sea by Unicorn Island. On the island's east beach a ring of rocks circles a
// swirl of bubbles; step in and you come down onto the sandy sea floor, where (this being Bramblemoon) everyone can
// breathe. Sunbeams ripple down through the water, seaweed sways, bubbles rise. Coral gardens in every colour, a little
// sunken pirate ship with a glowing treasure chest (tap it: gold and gems float up), a giant clam that opens to show its
// glowing pearl, schools of bright fish circling, a sea turtle gliding by and seahorses bobbing in the coral (Meshy).
// Indoors on its own plot with its own blue-green light (the same at any time of day); its parent is Unicorn Island.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { LAGOON_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { sourcedProp } from '../engine/assets.js';
import { ISLAND } from './island.js';
import { floorDisc, sandFloor } from '../engine/floors.js';

let FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const DIVE = [12.0, -3.6];   // the bubbling pool on the island's east beach (the island's own coordinates: add ISLAND.x)
const LAGOON = definePlace({
  id: 'lagoon', name: 'Mermaid Lagoon', parent: 'island', floor: -1, key: 'x',
  models: ['props/coral', 'props/shipwreck', 'props/clam'],
  veil: 'magic',
  light: { sun: 0xbff4ff, sunI: 1.15, sky: 0x8fe0f0, ground: 0x2f6f8a, hemiI: 1.0, amb: 0.26, exposure: 1.1, fog: 0x3f9fb8, env: 0.1,
    top: '#6fd8e8', bot: '#1f6a8f', lift: [0.0, 0.03, 0.06], gain: [0.95, 1.02, 1.05], sat: 1.12, con: 1.05, vig: 0.45, bl: 0.7, bt: 0.8 },
  music: { bpm: 70, per: 8, root: 62, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: 'flute', arp: 'harp', dens: 0.4 },
  button: { icon: 'shell', label: 'Lagoon', go: 'Dive down to Mermaid Lagoon', back: 'Go back up to Unicorn Island' },   // (for the Places sheet: version 93)
  narration: LAGOON_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - (ISLAND.x + DIVE[0]), z - DIVE[1]) < 1.0,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.1, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, ISLAND.x + DIVE[0], 0.06, DIVE[1], ISLAND.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(9.5, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = LAGOON_LINES.arrive[a.id] || LAGOON_LINES.arrive.any; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildLagoon(); },
});
LAGOON.camera = { home: [LAGOON.x, 0.5, 0.5], zoom: 0.62, min: 14, max: 34, bounds: [LAGOON.x - 10, LAGOON.x + 10, -10, 10] };
LAGOON.labelAt = [LAGOON.x, 6, -9];
LAGOON.doorLabel = [ISLAND.x + DIVE[0], 3.6, DIVE[1]];
const LP = (lx, y, lz) => V3(LAGOON.x + lx, y, lz);
const IP = (lx, y, lz) => V3(ISLAND.x + lx, y, lz);
// the way in: across the island's meadow to the beach by the conch and along the sand to the bubbles
LAGOON.portal = { outside: IP(8.2, 0, 4.2), castleSide: [IP(11.6, 0, 0.4), IP(DIVE[0], 0, DIVE[1])], arrive: LP(6.6, 0, 7.2), placeSide: [LP(4.6, 0, 5.0)], foot: LP(4.6, 0, 5.0) };

const C = { sand: 0xf0d79a, sand2: 0xd8bc80, rock: 0x6f8f9f, rock2: 0x8aa8b4, weed: 0x3fae8a, weed2: 0x6fcf9a, gold: 0xf2c14e };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.85, ...o })); return m.get(k); }; })();
const pick = (a) => a[(Math.random() * a.length) | 0];

function buildLagoon() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; LAGOON.group = g;
  const X = LAGOON.x, b = new Batch(), r = mulberry32(8888), posts = LAGOON.posts, R = 11;
  b.push(X, 0, 0);

  // ---- the sea floor: rippled sand, rocks round the edge, rising higher at the back ----
  b.add(cylGeo(R + 2, R + 2, 0.4, 48), paint(C.sand), 0, -0.2, 0);
  { const d = floorDisc(sandFloor(), R + 2, 0.003); d.position.x = X; g.add(d); }   // (version 123: painted sand, ripples, pebbles and shells)
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 2 + r() * 8, s = 0.6 + r() * 1.2; const rip = new THREE.TorusGeometry(s, 0.03, 3, 20, Math.PI * 0.7); rip.rotateX(-Math.PI / 2); b.add(rip, paint(C.sand2), Math.cos(a) * d, 0.01, Math.sin(a) * d, 0, r() * 6, 0); }
  // (version 107: the reef wall wobbles, and two gaps open on the deep blue beyond, where the seabed drops away)
  const GAPS = [Math.PI * 1.08, Math.PI * 1.58], inGap = (a) => GAPS.some((ga) => { let d = Math.abs(((a - ga) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); return d < 0.2; });
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * TAU + r() * 0.08, front = Math.cos(a) + Math.sin(a) > 0.6, d = R + 0.8 * Math.sin(a * 4 + 1) + r() * 1.5, h = front ? 0.35 + r() * 0.4 : 2 + r() * 3.4, w = front ? 0.7 + r() * 0.5 : 1.4 + r() * 1.2;
    if (Math.hypot(Math.cos(a) * d - 7.4, Math.sin(a) * d - 8.0) < 2.6) continue;   // (the way in)
    if (!front && inGap(a)) continue;
    b.add(G.sphLo, paint([C.rock, C.rock2][i % 2]), Math.cos(a) * d, h * 0.4, Math.sin(a) * d, 0, r() * 6, 0, w, h, w * 0.9);
  }

  // the drop-off beyond the gaps: the seabed sloping away into deep blue, with a sunken arch standing in one gap and
  // the broken columns of an old sea palace beyond the other
  { const deep = new THREE.CylinderGeometry(R + 2, 34, 6, 48, 1, true); b.add(deep, paint(0x2f6f8f, { side: THREE.DoubleSide, roughness: 1 }), 0, -3.2, 0);
    const abyss = new THREE.CircleGeometry(36, 40); abyss.rotateX(-Math.PI / 2); b.add(abyss, paint(0x1a4a6a, { roughness: 1 }), 0, -6.1, 0);
    const stone = paint(0xa8b8b0, { roughness: 0.9 }), moss = paint(0x5fa87a, { roughness: 0.9 });
    { const ga = GAPS[0], ax = Math.cos(ga) * (R + 0.6), az = Math.sin(ga) * (R + 0.6); b.push(ax, 0, az, -ga);
      for (const sd of [-1, 1]) { b.add(cylGeo(0.36, 0.42, 3.4, 10), stone, 0, 1.7, sd * 1.6); b.add(boxGeo(0.9, 0.24, 0.9), stone, 0, 0.12, sd * 1.6); b.add(G.sphLo, moss, 0.1, 2.2, sd * 1.6, 0, 0, 0, 0.42, 0.3, 0.42); }
      const arch = new THREE.TorusGeometry(1.6, 0.3, 6, 16, Math.PI); arch.rotateY(Math.PI / 2); b.add(arch, stone, 0, 3.4, 0);
      b.pop(); }
    { const ga = GAPS[1]; for (let k = 0; k < 6; k++) { const d = R + 3 + k * 1.8, a = ga + (r() - 0.5) * 0.5, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.2 + r() * 2.6, y = -0.5 - (d - R) * 0.35;
      if (k % 3 === 2) b.add(cylGeo(0.4, 0.4, 2.6, 10), stone, x, y + 0.4, z, Math.PI / 2, r() * 6, 0); else { b.add(cylGeo(0.4, 0.46, h, 10), stone, x, y + h / 2, z); b.add(G.sphLo, moss, x, y + h, z, 0, 0, 0, 0.48, 0.2, 0.48); } } }
    // a kelp forest out in the deep beyond the back wall: tall dark fronds
    for (let k = 0; k < 40; k++) { const a = Math.PI * (0.95 + r() * 0.9), d = R + 3 + r() * 10, h = 5 + r() * 6, y = -1 - (d - R) * 0.3; b.add(cylGeo(0.08, 0.16, h, 5), paint(0x2f7f5f, { roughness: 0.9 }), Math.cos(a) * d, y + h / 2, Math.sin(a) * d, (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2); for (let j = 0; j < 3; j++) b.add(G.sphLo, paint(0x3f9f6f, { roughness: 0.9 }), Math.cos(a) * d + (r() - 0.5) * 0.4, y + h * (0.4 + j * 0.25), Math.sin(a) * d, 0, r() * 6, 0, 0.5, 0.9, 0.12); }
  }

  // ---- seaweed: tall green ribbons that sway (one swaying material) ----
  const weedM = MAT.plain(C.weed, { roughness: 0.7, side: THREE.DoubleSide });
  weedM.onBeforeCompile = (sh) => {
    sh.uniforms.uT = { value: 0 }; weedM.userData.sh = sh;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  float k = max(position.y, 0.0); transformed.x += sin(uT * 1.6 + position.y * 1.8 + modelMatrix[3][0] * 0.7) * 0.12 * k; transformed.z += cos(uT * 1.3 + position.y * 1.5 + modelMatrix[3][2] * 0.7) * 0.08 * k;');
  };
  const weeds = new THREE.Group(); g.add(weeds); weeds.userData.keep = true;
  const blade = new THREE.PlaneGeometry(0.34, 1, 1, 6); blade.translate(0, 0.5, 0);
  for (let i = 0; i < 120; i++) {
    const a = r() * TAU, d = 5.5 + r() * 5, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.cos(a) + Math.sin(a) > 0.9 && d < 9) continue;
    const m = new THREE.Mesh(blade, i % 3 ? weedM : weedM); m.position.set(X + x, 0, z); m.rotation.y = r() * TAU; m.scale.set(1, 1.2 + r() * 2.2, 1); m.castShadow = false; m.userData.noAO = true; weeds.add(m);
  }

  // ---- coral gardens (made in Meshy), with seahorses among them ----
  const corals = [[-6.8, -3.2, 2.4, 0.4], [-3.6, -7.0, 2.6, -0.6], [3.0, -7.4, 2.2, 1.1], [7.2, -2.2, 2.0, 2.0], [-7.6, 2.8, 1.9, 2.6], [6.6, 5.2, 1.6, 0.9], [-3.0, 6.6, 1.5, 1.7]];
  for (const [x, z, h, ry] of corals) {
    const cr = sourcedProp('props/coral', h); const cg = new THREE.Group(); cg.position.set(X + x, 0, z); cg.rotation.y = ry; cg.userData.keep = true; g.add(cg);
    if (cr) cg.add(cr); else for (let k = 0; k < 5; k++) mesh(new THREE.ConeGeometry(0.15, 0.8, 6), paint([0xff8fb8, 0xffd27a, 0xc8a8ff][k % 3]), (k - 2) * 0.2, 0.4, 0, cg);
    posts.push([X + x, z, h * 0.6]);
    addProp(cg, 'coral', () => { AudioSys.chime && AudioSys.chime(1); FX.burst('sparkle', cg.position.clone().add(V3(0, h, 0)), 10, { color: pick([0xff8fb8, 0xffd27a, 0x9fe0a0]) }); });
  }

  // ---- the sunken ship at the back (made in Meshy): tap it and gold and gems float up from its chest ----
  const sh = [-1.2, -7.8];
  const ship = sourcedProp('props/shipwreck', 4.2);
  const shipG = new THREE.Group(); shipG.position.set(X + sh[0], 0, sh[1]); shipG.rotation.y = 0.35; shipG.userData.keep = true; g.add(shipG);
  if (ship) shipG.add(ship); else mesh(boxGeo(4, 2, 1.6), paint(0x7a5232), 0, 1, 0, shipG);
  posts.push([X + sh[0], sh[1], 2.6]);
  addProp(shipG, 'shipwreck', () => { AudioSys.sparkle && AudioSys.sparkle(); for (const c of [0xf2c14e, 0xff8fb8, 0x8fd0ff, 0x9fe0a0]) FX.burst('star', LP(sh[0] + 0.6, 1.2, sh[1] + 1.2), 6, { color: c, spread: 1 }); sayLine('narrator', pick(LAGOON_LINES.ship), 2); });

  // ---- the giant clam (made in Meshy): tap it and it shuts, then opens again with its pearl glowing ----
  const cl = [5.0, 1.8];
  const clam = sourcedProp('props/clam', 1.1);
  const clamG = new THREE.Group(); clamG.position.set(X + cl[0], 0, cl[1]); clamG.rotation.y = -2.2; clamG.userData.keep = true; g.add(clamG);
  if (clam) clamG.add(clam); else mesh(G.sph, paint(0xffb8d8), 0, 0.4, 0, clamG).scale.set(0.9, 0.4, 0.7);
  const pearl = mesh(new THREE.SphereGeometry(0.16, 14, 10), MAT.plain(0xfff8f0, { emissive: 0xfff0ff, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.2 }), X + cl[0], 0.42, cl[1], g, { cast: false });
  pearl.userData.noAO = true;
  posts.push([X + cl[0], cl[1], 0.9]);
  let clap = 0;
  addProp(clamG, 'giantClam', () => { if (clap > 0) return; clap = 1.6; AudioSys.pop && AudioSys.pop(); sayLine('narrator', pick(LAGOON_LINES.clam), 2); });

  // ---- a few big shells and starfish on the sand ----
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU, d = 2.5 + r() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (posts.some(([px, pz, pr]) => Math.hypot(px - X - x, pz - z) < pr + 0.6)) continue;
    if (i % 2) { const st = new THREE.ShapeGeometry(star5(0.24, 0.1)); st.rotateX(-Math.PI / 2); b.add(st, paint([0xff9f7a, 0xffd27a, 0xff8fb8][i % 3]), x, 0.02, z, 0, r() * 6, 0); }
    else b.add(G.sphLo, paint([0xffe8f0, 0xfff0d8][i % 2], { roughness: 0.4 }), x, 0.05, z, 0, r() * 6, 0, 0.22, 0.1, 0.3);
  }
  b.build(g);

  // ---- sunbeams rippling down, bubbles rising, fish circling ----
  const beamM = new THREE.MeshBasicMaterial({ color: 0xdffcff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  const beams = [];
  for (const [x, z, w] of [[-3, -1, 1.4], [2.4, 2.2, 1.1], [-0.6, 5.4, 0.9], [5.4, -3.6, 1.0], [-6.2, 4.4, 0.8], [1.6, -4.6, 1.2]]) {
    const geo = new THREE.CylinderGeometry(w * 0.45, w, 14, 12, 1, true); geo.translate(0, 7, 0);
    const m = mesh(geo, beamM, X + x, 0, z, g, { cast: false, receive: false }); m.rotation.set(0.2, 0.6, -0.15); m.userData.noAO = true; m.renderOrder = 4; beams.push(m);
  }
  const BN = 90, bpos = new Float32Array(BN * 3), bseed = [];
  for (let i = 0; i < BN; i++) bseed.push([(r() - 0.5) * 20, r() * 9, (r() - 0.5) * 18, r() * TAU, 0.4 + r() * 0.7]);
  const bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bubbles = new THREE.Points(bgeo, new THREE.PointsMaterial({ color: 0xeaffff, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.75, depthWrite: false }));
  bubbles.position.x = X; bubbles.frustumCulled = false; bubbles.userData.noAO = true; g.add(bubbles);
  const fishGeo = new THREE.SphereGeometry(0.2, 8, 5); fishGeo.scale(1.8, 0.8, 0.6);
  const finGeo = new THREE.ConeGeometry(0.13, 0.22, 4); finGeo.rotateZ(Math.PI / 2); finGeo.translate(-0.42, 0, 0);
  const schools = [[0xffa86a, 7, 3.6, 2.2, 0.35], [0x8fe0ff, 9, 5.4, 3.4, -0.25], [0xffd27a, 6, 2.6, 4.6, 0.45], [0xff8fb8, 8, 6.6, 1.6, -0.3]].map(([col, n, rad, y, sp], k) => {
    const m = MAT.plain(col, { roughness: 0.4, emissive: col, emissiveIntensity: 0.25 });
    const list = []; for (let i = 0; i < n; i++) { const fg = new THREE.Group(); const body = new THREE.Mesh(fishGeo, m), fin = new THREE.Mesh(finGeo, m); fg.add(body, fin); fg.userData.noAO = true; g.add(fg); list.push({ fg, ph: i / n * TAU * 0.35 + r() * 0.2, off: (r() - 0.5) * 0.6, yo: (r() - 0.5) * 0.5 }); }
    return { list, rad, y, sp, k };
  });

  // ---- the bubbling pool on the island's beach: a ring of rocks with bubbles rising (the way in) ----
  const pool = new THREE.Group(); pool.position.set(ISLAND.x + DIVE[0], 0, DIVE[1]); pool.userData.keep = true; ISLAND.group.add(pool);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; mesh(G.sphLo, paint(C.rock2), Math.cos(a) * 1.1, 0.1, Math.sin(a) * 1.1, pool).scale.set(0.38, 0.28, 0.32); }
  const swirl = new THREE.CircleGeometry(0.95, 24); swirl.rotateX(-Math.PI / 2);
  const swirlM = MAT.plain(0x5fd0e0, { emissive: 0x7fe8f8, emissiveIntensity: 0.4, roughness: 0.1 }); mesh(swirl, swirlM, 0, 0.04, 0, pool, { cast: false });
  addProp(pool, 'bubblePool', () => View.go('lagoon'));
  const out = mesh(boxGeo(3, 3, 3), HIT_MAT, X + 6.6, 1.5, 7.2, g, { cast: false, receive: false });
  addProp(out, 'lagoonOut', () => View.go('island'));

  // ---- where friends can go ----
  LAGOON.hub = LP(0.8, 0, 1.0);
  LAGOON.wander = [LP(-3.0, 0, 2.6), LP(2.8, 0, -2.6), LP(-1.8, 0, -3.6), LP(4.6, 0, 5.0), LP(-4.4, 0, -0.4), LP(1.8, 0, 4.4)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('lagoon', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(sh[0] + 1.6, sh[1] + 2.6, sh[0], sh[1], ['look', 'play', 'magic']);          // exploring the shipwreck
  sp(cl[0] - 1.2, cl[1] + 1.0, cl[0], cl[1], ['look', 'sing', 'magic']);           // admiring the pearl
  sp(-5.0, -2.0, -6.8, -3.2, ['look', 'splash', 'bathe']);                         // in the coral garden
  sp(2.0, -5.6, 3.0, -7.4, ['look', 'sparkle', 'play']);
  sp(-0.6, 1.6, 0, 0, ['dance', 'prance', 'splash']);                              // swimming in circles on the sand
  sp(-5.6, 2.2, -7.6, 2.8, ['stargaze', 'look', 'nap']);                           // watching the sunbeams
  sp(3.4, 4.0, 5, 1.8, ['play', 'dance', 'idle']);

  // a whale gliding slowly round, far out in the blue
  const whale = new THREE.Group(); g.add(whale); { const wm = MAT.plain(0x3f6f9f, { roughness: 0.6 }), belly = MAT.plain(0xbfd8e8, { roughness: 0.6 });
    mesh(G.sph, wm, 0, 0, 0, whale, { cast: false }).scale.set(1.3, 1.1, 3.6); mesh(G.sph, belly, 0, -0.45, 0.4, whale, { cast: false }).scale.set(1.0, 0.6, 2.8);
    const tail = new THREE.Group(); tail.position.set(0, 0.1, -3.6); whale.add(tail); for (const sd of [-1, 1]) { const f = mesh(G.sphLo, wm, sd * 0.9, 0, -0.4, tail, { cast: false }); f.scale.set(1.0, 0.12, 0.5); f.rotation.y = sd * 0.5; }
    for (const sd of [-1, 1]) { const fin = mesh(G.sphLo, wm, sd * 1.3, -0.4, 1.0, whale, { cast: false }); fin.scale.set(0.7, 0.1, 0.35); fin.rotation.z = sd * 0.4; }
    for (const sd of [-1, 1]) mesh(G.sphLo, MAT.plain(0x10202a), sd * 0.95, 0.2, 2.6, whale, { cast: false }).scale.setScalar(0.1);
    whale.userData.tail = tail; whale.traverse((o) => { o.userData.noAO = true; }); }
  onTick((t) => { if (!g.visible) return; const a = t * 0.04; whale.position.set(X + Math.cos(a) * 24, 5.5 + Math.sin(t * 0.3) * 0.6, Math.sin(a) * 24); whale.rotation.y = -a; whale.userData.tail.rotation.x = Math.sin(t * 1.2) * 0.25; });
  onTick((t, dt) => {
    if (weedM.userData.sh) weedM.userData.sh.uniforms.uT.value = t;
    if (!g.visible) { swirlM.emissiveIntensity = 0.35 + Math.sin(t * 2.4) * 0.15; if (ISLAND.group.visible && Math.random() < dt * 4) FX.burst('sparkle', IP(DIVE[0] + (Math.random() - 0.5), 0.3, DIVE[1] + (Math.random() - 0.5)), 1, { color: 0xdffcff }); return; }
    beamM.opacity = 0.08 + Math.sin(t * 0.7) * 0.03;
    for (const [i, m] of beams.entries()) m.rotation.z = -0.15 + Math.sin(t * 0.4 + i) * 0.05;
    for (let i = 0; i < BN; i++) { const s = bseed[i]; s[1] += dt * s[4]; if (s[1] > 9) s[1] = 0; bpos[i * 3] = s[0] + Math.sin(t * 2 + s[3]) * 0.15; bpos[i * 3 + 1] = s[1]; bpos[i * 3 + 2] = s[2]; }
    bgeo.attributes.position.needsUpdate = true;
    for (const sc of schools) for (const f of sc.list) {
      const a = t * sc.sp + f.ph, x = X + Math.cos(a) * (sc.rad + f.off), z = Math.sin(a) * (sc.rad + f.off) * 0.8, y = sc.y + f.yo + Math.sin(t * 1.5 + f.ph * 3) * 0.2;
      f.fg.position.set(x, y, z); f.fg.rotation.y = -a - (sc.sp > 0 ? 0 : Math.PI);
    }
    if (clap > 0) { clap -= dt; const k = clap > 0.8 ? (1.6 - clap) / 0.8 : clap / 0.8; clamG.scale.y = 1 - k * 0.55; pearl.visible = k < 0.5; if (clap <= 0) { clamG.scale.y = 1; pearl.visible = true; FX.burst('sparkle', pearl.position.clone().add(V3(0, 0.3, 0)), 14, { color: 0xfff0ff }); AudioSys.chime && AudioSys.chime(2); } }
    pearl.material.emissiveIntensity = 0.35 + Math.sin(t * 2) * 0.15;
  });
}
function star5(R, r) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return sh; }

export { LAGOON, useKit };
