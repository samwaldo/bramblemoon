// The ice palace's throne room (version 78): through the door of the palace in the Ice Kingdom, Princess Tindra's hall.
// A round floor of polished ice with a snowflake in it, a ring of glassy ice pillars, tall frosted windows glowing at the
// back, an icicle chandelier, a frozen fountain in the middle (tap it and it thaws into a sparkling spray, then freezes
// again), a big magic snow globe on a stand (tap it and the snow swirls), and Tindra's ice throne with its snowflake back
// (made in Meshy). Indoors on its own plot, its own cool light; its parent is the Ice Kingdom, so friends walk up to the
// palace door and in. The palace door, the Places sheet, the map and the way out at the front take you in and out.
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { ICEHALL_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { sourcedProp } from '../engine/assets.js';
import { ICE } from './ice.js';
import { floorDisc, iceFloor } from '../engine/floors.js';
import { TEX } from '../engine/textures.js';
import { climbing } from '../engine/climb.js';

let FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const DOOR = [-3.7, -4.7];   // before the palace's door, in the Ice Kingdom's own coordinates (add ICE.x); moved with the bigger palace (version 130)
const HALL = definePlace({
  id: 'icehall', name: 'The Ice Palace', parent: 'ice', floor: 1,
  models: ['props/icethrone', 'props/snowglobe'],
  veil: 'magic',
  light: { sun: 0xe8f6ff, sunI: 1.25, sky: 0xd8f0ff, ground: 0x8fb8d8, hemiI: 1.0, amb: 0.3, exposure: 1.05, fog: 0xc8e4f4, env: 0.15,
    top: '#bfe6ff', bot: '#7fb0d8', lift: [0.0, 0.01, 0.03], gain: [0.98, 1.0, 1.05], sat: 1.05, con: 1.06, vig: 0.3, bl: 0.45, bt: 0.85 },
  music: { bpm: 66, per: 8, root: 64, prog: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]], lead: 'flute', arp: 'harp', dens: 0.36 },
  button: { icon: 'snowflake', label: 'Ice Palace', go: 'Go inside the ice palace', back: 'Go back out to the Ice Kingdom' },   // (for the Places sheet: version 93)
  narration: ICEHALL_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - (ICE.x + DOOR[0]), z - DOOR[1]) < 0.8,
  overlay(mat) {
    const c = new THREE.CircleGeometry(0.9, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, ICE.x + DOOR[0], ICE.ground(ICE.x + DOOR[0], DOOR[1]) + 0.06, DOOR[1], ICE.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(11.5, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = ICEHALL_LINES.arrive[a.id] || ICEHALL_LINES.arrive.any; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildHall(); },
});
HALL.camera = { home: [HALL.x, 0.5, 0.5], zoom: 0.75, min: 16, max: 42, bounds: [HALL.x - 12, HALL.x + 12, -12, 12] };   // (bigger since version 130)
HALL.labelAt = [HALL.x, 6.5, -8.5];
HALL.doorLabel = [ICE.x + DOOR[0], 8.6, DOOR[1]];   // (the palace is up on a rise since version 119)
const HP = (lx, y, lz) => V3(HALL.x + lx, y, lz);
// the way in: from the courtyard to the palace door; in at the front of the hall
HALL.portal = { outside: V3(ICE.x - 1.6, 0, -2.4), castleSide: [V3(ICE.x + DOOR[0], 0, DOOR[1])], arrive: HP(7.6, 0, 7.6), placeSide: [HP(5.8, 0, 5.8)], foot: HP(5.8, 0, 5.8) };
// (version 130, Sam: "make the ice palace much bigger and you can go inside") the hall is wider, and an ice staircase
// sweeps up round its back to a gallery under the windows, where friends look down on the throne and the fountain
const GAL = { a: Math.PI * 1.2, d: 9.2, r: 2.1, y: 2.8 };
GAL.x = Math.cos(GAL.a) * GAL.d; GAL.z = Math.sin(GAL.a) * GAL.d;
const STAIR = (t) => { const a = Math.PI * (0.93 + t * 0.19), d = 7.7 + t * 0.9; return [Math.cos(a) * d, Math.sin(a) * d, t * GAL.y]; };
climbing(HALL, [{ path: [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => { const [x, z, y] = STAIR(t); return HP(x, y, z); }), top: { x: HALL.x + GAL.x, z: GAL.z, r: GAL.r, y: GAL.y }, width: 1.3 }]);

const C = { ice: 0xcfeefc, ice2: 0xa8daf2, snow: 0xf6faff, silver: 0xd8e2ec, deep: 0x7fbfe0, gold: 0xf2c14e };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.35, ...o })); return m.get(k); }; })();
const glass = (c, k = 0.25) => MAT.plain(c, { roughness: 0.1, metalness: 0.1, emissive: c, emissiveIntensity: k, transparent: true, opacity: 0.82 });
const pick = (a) => a[(Math.random() * a.length) | 0];

function buildHall() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; HALL.group = g;
  const X = HALL.x, b = new Batch(), r = mulberry32(7878), posts = HALL.posts, R = 12;   // (9 until version 130)
  b.push(X, 0, 0);

  // ---- the floor: polished ice with a big snowflake inlaid in silver, a snowy rim ----
  b.add(cylGeo(R + 0.4, R + 0.4, 0.4, 48), paint(C.ice, { roughness: 0.08, metalness: 0.15 }), 0, -0.2, 0);
  { const d = floorDisc(iceFloor(), R + 0.4, 0.002, { roughness: 0.12, metalness: 0.1 }); d.position.x = X; g.add(d); }   // (version 123: polished ice tiles with frost)
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU, arm = new THREE.PlaneGeometry(0.16, 6.4); arm.rotateX(-Math.PI / 2);
    b.add(arm, paint(C.silver, { metalness: 0.4 }), Math.sin(a) * 3.2, 0.006, Math.cos(a) * 3.2, 0, a, 0);
    for (const t of [0.45, 0.75]) for (const sd of [-1, 1]) { const br = new THREE.PlaneGeometry(0.1, 1.1); br.rotateX(-Math.PI / 2); b.add(br, paint(C.silver, { metalness: 0.4 }), Math.sin(a) * 6.4 * t + Math.sin(a + sd * 0.6) * 0.45, 0.007, Math.cos(a) * 6.4 * t + Math.cos(a + sd * 0.6) * 0.45, 0, a + sd * 0.6, 0); }
  }
  { const rim = new THREE.TorusGeometry(R + 0.3, 0.3, 5, 48); rim.rotateX(-Math.PI / 2); b.add(rim, paint(C.snow, { roughness: 1 }), 0, 0.05, 0); }

  // ---- the back wall: tall frosted windows between ice buttresses; low walls of snow at the front ----
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.78 + i * 0.118), x = Math.cos(a) * (R + 0.2), z = Math.sin(a) * (R + 0.2), ry = faceTo(x, z, 0, 0);
    b.push(x, 0, z, ry);
    b.add(boxGeo(1.9, 6.5, 0.4), paint(C.ice2, { roughness: 0.2 }), 0, 3.25, -0.1);
    if (i % 2 === 0) { b.add(boxGeo(1.1, 3.6, 0.1), glass(0xe8f8ff, 0.7), 0, 3.3, 0.12); b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 16, 1, false, 0, Math.PI), glass(0xe8f8ff, 0.7), 0, 5.1, 0.12, Math.PI / 2, 0, Math.PI / 2); }
    b.add(new THREE.ConeGeometry(0.4, 1.4, 6), paint(C.ice, { roughness: 0.2 }), 0, 7.2, -0.1);
    b.pop();
  }
  for (let i = 0; i < 18; i++) { const a = Math.PI * (0.05 + i * 0.05) - Math.PI * 0.25, d = R + 0.3, s = 0.6 + r() * 0.4; b.add(G.sphLo, paint(C.snow, { roughness: 1 }), Math.cos(a) * d, 0.15, Math.sin(a) * d, 0, r() * 6, 0, s * 1.4, s * 0.5, s); }

  // ---- the ring of ice pillars ----
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + TAU / 16, x = Math.cos(a) * 7.0, z = Math.sin(a) * 7.0;
    if (Math.cos(a) + Math.sin(a) > 0.3) continue;   // (none on the camera's side of the hall)
    b.add(cylGeo(0.32, 0.38, 4.8, 8), glass(C.ice2, 0.18), x, 2.4, z);
    b.add(cylGeo(0.55, 0.55, 0.25, 8), paint(C.silver, { metalness: 0.4 }), x, 0.12, z); b.add(new THREE.ConeGeometry(0.5, 0.6, 8), paint(C.ice, { roughness: 0.2 }), x, 5.1, z);
    posts.push([X + x, z, 0.5]);
  }

  // ---- the icicle chandelier, high over the middle ----
  const chand = new THREE.Group(); chand.position.set(X, 6.6, 0); chand.userData.keep = true; g.add(chand);
  mesh(new THREE.TorusGeometry(1.4, 0.07, 6, 24), paint(C.silver, { metalness: 0.5 }), 0, 0, 0, chand, { cast: false }).rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, h = 0.4 + (i % 3) * 0.25; const ic = mesh(new THREE.ConeGeometry(0.06, h, 5), glass(0xffffff, 0.9), Math.cos(a) * 1.4, -h / 2, Math.sin(a) * 1.4, chand, { cast: false }); ic.rotation.x = Math.PI; ic.userData.noAO = true; }

  // ---- the frozen fountain in the middle: tiers of ice with frozen spray; tap it and it thaws into a sparkling jet ----
  const ft = new THREE.Group(); ft.position.set(X, 0, 0.4); ft.userData.keep = true; g.add(ft);
  mesh(cylGeo(1.2, 1.35, 0.5, 20), paint(C.ice2, { roughness: 0.15 }), 0, 0.25, 0, ft);
  mesh(cylGeo(0.95, 0.95, 0.05, 20), glass(0xbfefff, 0.4), 0, 0.5, 0, ft, { cast: false });
  mesh(cylGeo(0.18, 0.25, 1.2, 10), paint(C.ice, { roughness: 0.15 }), 0, 1.1, 0, ft);
  mesh(cylGeo(0.6, 0.45, 0.2, 16), paint(C.ice2, { roughness: 0.15 }), 0, 1.7, 0, ft);
  const frozen = new THREE.Group(); ft.add(frozen);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, ic = mesh(new THREE.ConeGeometry(0.06, 0.55, 5), glass(0xffffff, 0.6), Math.cos(a) * 0.5, 1.5, Math.sin(a) * 0.5, frozen, { cast: false }); ic.rotation.x = Math.PI; ic.userData.noAO = true; }
  mesh(new THREE.ConeGeometry(0.16, 0.8, 6), glass(0xffffff, 0.6), 0, 2.2, 0, frozen, { cast: false }).userData.noAO = true;
  posts.push([X, 0.4, 1.5]);
  let thaw = 0;
  addProp(ft, 'iceFountain', () => { thaw = 3.2; AudioSys.splash && AudioSys.splash(); sayLine('narrator', pick(ICEHALL_LINES.fountain), 2); });

  // ---- Tindra's ice throne (made in Meshy) at the back, on its dais ----
  const th = [0, -6.2];
  const throne = sourcedProp('props/icethrone', 3.4);
  const thG = new THREE.Group(); thG.position.set(X + th[0], 0, th[1]); thG.userData.keep = true; g.add(thG);
  if (throne) thG.add(throne); else { mesh(boxGeo(1.4, 0.6, 1.2), paint(C.ice2), 0, 0.3, 0, thG); mesh(boxGeo(1.4, 2.4, 0.3), paint(C.ice), 0, 1.5, -0.5, thG); }
  posts.push([X + th[0], th[1], 1.3]);
  addProp(thG, 'iceThrone', () => { [1318.5, 1568, 1975.5].forEach((f, i) => AudioSys.tone && AudioSys.tone({ f, at: i * 0.12, dur: 0.9, gain: 0.05, type: 'sine', rev: 0.6 })); FX.burst('star', HP(th[0], 3.2, th[1]), 14, { color: 0xbfefff }); });

  // ---- the magic snow globe on its stand: tap it and the snow swirls ----
  const sg = [-5.0, -1.6];
  const globe = sourcedProp('props/snowglobe', 1.5);
  const sgG = new THREE.Group(); sgG.position.set(X + sg[0], 0, sg[1]); sgG.rotation.y = 0.8; sgG.userData.keep = true; g.add(sgG);
  mesh(cylGeo(0.42, 0.5, 0.9, 12), paint(C.silver, { metalness: 0.4 }), 0, 0.45, 0, sgG);
  if (globe) { globe.position.y = 0.9; sgG.add(globe); } else mesh(G.sph, glass(0xffffff, 0.2), 0, 1.5, 0, sgG).scale.setScalar(0.6);
  const FN = 70, fpos = new Float32Array(FN * 3), seeds = [];
  for (let i = 0; i < FN; i++) seeds.push([Math.random() * TAU, Math.random() * 0.42, Math.random(), 0.5 + Math.random()]);
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  const flakes = new THREE.Points(fgeo, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
  flakes.position.set(X + sg[0], 1.85, sg[1]); flakes.frustumCulled = false; flakes.userData.noAO = true; g.add(flakes);
  posts.push([X + sg[0], sg[1], 0.7]);
  let swirl = 0;
  addProp(sgG, 'snowGlobe', () => { swirl = 6; AudioSys.sparkle && AudioSys.sparkle(); sayLine('narrator', pick(ICEHALL_LINES.globe), 2); });

  // ---- benches of ice along the sides, a rug of white fur before the throne ----
  for (const [x, z, ry] of [[-4.6, 5.2, 0.7], [3.4, -5.0, -0.5]]) { b.push(x, 0, z, ry); b.add(boxGeo(1.8, 0.42, 0.6), paint(C.ice2, { roughness: 0.2 }), 0, 0.21, 0); b.add(boxGeo(1.7, 0.08, 0.5), paint(C.snow, { roughness: 1 }), 0, 0.46, 0); b.pop(); }
  { const rug = new THREE.CircleGeometry(1.6, 24); rug.rotateX(-Math.PI / 2); rug.scale(1.3, 1, 0.8); b.add(rug, paint(C.snow, { roughness: 1 }), th[0], 0.012, th[1] + 2.3); }
  // ---- (version 108) the palace round the hall: the throne raised on a stepped dais under an arch of ice, a carpet of
  // midnight blue edged in silver from the door to the throne, snowflake banners on the buttresses, ice statues in
  // niches, the palace's spires rising beyond the back wall, and an archway of ice over the way in ----
  { const silver = paint(C.silver, { metalness: 0.4 }), blue = paint(0x2f4f8f, { roughness: 0.8 });
    for (let k = 0; k < 3; k++) b.add(cylGeo(2.6 - k * 0.45, 2.7 - k * 0.45, 0.14, 24), paint(k % 2 ? C.ice : C.ice2, { roughness: 0.12 }), th[0], 0.08 + k * 0.14 - 0.14, th[1] - 0.4);   // (its lowest tier a hair above the floor: version 130)
    const arch = new THREE.TorusGeometry(2.0, 0.22, 6, 20, Math.PI); b.add(arch, glass(C.ice2, 0.3), th[0], 3.6, th[1] - 1.4);
    for (const sd of [-1, 1]) { b.add(cylGeo(0.22, 0.26, 3.6, 8), glass(C.ice2, 0.25), th[0] + sd * 2.0, 1.8, th[1] - 1.4); b.add(new THREE.ConeGeometry(0.3, 0.8, 6), paint(C.ice, { roughness: 0.2 }), th[0] + sd * 2.0, 3.9, th[1] - 1.4); }
    b.add(new THREE.OctahedronGeometry(0.45, 0), glass(0xffffff, 0.9), th[0], 5.9, th[1] - 1.4);
    // the carpet runner, from the way in to the throne
    const run = new THREE.CatmullRomCurve3([V3(7.0, 0, 7.0), V3(4.4, 0, 4.6), V3(2.6, 0, 2.8), V3(1.0, 0, 0.2), V3(0.2, 0, -2.4), V3(0, 0, -3.6)]), rp = run.getSpacedPoints(30);
    for (let k = 0; k < rp.length - 1; k++) { const p0 = rp[k], p1 = rp[k + 1], ry = Math.atan2(p1.x - p0.x, p1.z - p0.z), L = p0.distanceTo(p1) + 0.04; const c = new THREE.PlaneGeometry(1.3, L); c.rotateX(-Math.PI / 2); b.add(c, blue, (p0.x + p1.x) / 2, 0.016, (p0.z + p1.z) / 2, 0, ry, 0); for (const sd of [-1, 1]) { const e = new THREE.PlaneGeometry(0.08, L); e.rotateX(-Math.PI / 2); b.add(e, silver, (p0.x + p1.x) / 2 + Math.cos(ry) * 0.66 * sd, 0.02, (p0.z + p1.z) / 2 - Math.sin(ry) * 0.66 * sd, 0, ry, 0); } }
    // banners on the buttresses, and ice statues in niches either side
    for (let i = 1; i < 9; i += 2) { const a = Math.PI * (0.78 + i * 0.118), x = Math.cos(a) * (R - 0.15), z = Math.sin(a) * (R - 0.15), ry = faceTo(x, z, 0, 0);
      b.push(x, 0, z, ry); b.add(boxGeo(0.9, 2.2, 0.04), blue, 0, 4.0, 0.15); b.add(new THREE.ConeGeometry(0.45, 0.4, 3), blue, 0, 2.75, 0.15, Math.PI, 0, 0); b.add(boxGeo(1.0, 0.06, 0.08), silver, 0, 5.12, 0.15);
      for (let k = 0; k < 3; k++) { const fl = new THREE.PlaneGeometry(0.06, 0.6); b.add(fl, silver, 0, 4.1, 0.18, 0, 0, k * Math.PI / 3); }
      b.pop(); }
    for (const [x, z] of [[-3.4, -8.6], [3.6, -7.2]]) { b.add(cylGeo(0.5, 0.55, 0.5, 10), silver, x, 0.25, z); b.add(G.sphLo, glass(C.ice, 0.3), x, 1.1, z, 0, 0, 0, 0.45, 0.6, 0.35); b.add(G.sphLo, glass(C.ice, 0.3), x, 1.75, z + 0.15, 0, 0, 0, 0.26, 0.3, 0.26); b.add(new THREE.ConeGeometry(0.06, 0.4, 5), glass(0xffffff, 0.6), x, 2.1, z + 0.18, -0.5, 0, 0); posts.push([X + x, z, 0.7]); }
    // the palace's spires beyond the back wall
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.8 + i * 0.11), d = R + 3 + (i % 3) * 2.2, h = 8 + ((i * 7) % 5) * 1.6, x = Math.cos(a) * d, z = Math.sin(a) * d;
      b.add(cylGeo(0.7 + (i % 2) * 0.3, 0.9 + (i % 2) * 0.3, h, 8), paint(i % 2 ? C.ice : C.ice2, { roughness: 0.2 }), x, h / 2 - 1, z); b.add(new THREE.ConeGeometry(1.1 + (i % 2) * 0.3, 2.6, 8), paint(C.deep, { roughness: 0.3 }), x, h + 0.2, z); b.add(G.sphLo, glass(0xffffff, 0.9), x, h + 1.7, z, 0, 0, 0, 0.15, 0.15, 0.15); }
    // the archway over the way in
    { const ax = 7.6, az = 7.6, ry = Math.PI / 4; b.push(ax, 0, az, ry); for (const sd of [-1, 1]) b.add(cylGeo(0.26, 0.3, 3.2, 8), glass(C.ice2, 0.25), sd * 1.6, 1.6, 0); const aa = new THREE.TorusGeometry(1.6, 0.2, 6, 16, Math.PI); b.add(aa, glass(C.ice2, 0.3), 0, 3.2, 0); b.pop(); }
  }
  // ---- (version 130) the gallery and its staircase: slabs of ice with glowing edges on blocks of ice, a balustrade of
  // crystal posts, and a crystal tree on the gallery ----
  { const slab = glass(0xe8f8ff, 0.35), block = paint(C.ice2, { roughness: 0.15 }), post = glass(0xffffff, 0.6), n = 14;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, z, y] = STAIR(t), [x2, z2] = STAIR(Math.min(1, t + 0.02)), ry = Math.atan2(x2 - x, z2 - z);
      b.add(boxGeo(1.3 + (i % 2) * 0.03, 0.12, 0.55), slab, x, y + 0.06 - 0.02, z, 0, ry, 0); b.add(boxGeo(1.2 + (i % 2) * 0.03, Math.max(0.05, y), 0.5), block, x, y / 2, z, 0, ry, 0);
      if (i % 2) b.add(cylGeo(0.05, 0.05, 0.85, 6), post, x + Math.cos(ry) * 0.7, y + 0.45, z - Math.sin(ry) * 0.7); }
    b.add(cylGeo(GAL.r, GAL.r - 0.15, 0.25, 24), slab, GAL.x, GAL.y - 0.12, GAL.z); b.add(cylGeo(0.9, 1.2, GAL.y - 0.25, 10), block, GAL.x, (GAL.y - 0.25) / 2, GAL.z);
    const toStair = Math.atan2(STAIR(1)[1] - GAL.z, STAIR(1)[0] - GAL.x);
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; if (Math.abs(((a - toStair) + 3 * Math.PI) % TAU - Math.PI) < 0.55) continue; b.add(cylGeo(0.05, 0.05, 0.8, 6), post, GAL.x + Math.cos(a) * (GAL.r - 0.12), GAL.y + 0.4, GAL.z + Math.sin(a) * (GAL.r - 0.12)); }
    const away = Math.atan2(GAL.z, GAL.x);
    b.add(cylGeo(0.08, 0.12, 1.4, 6), glass(0xbfefff, 0.5), GAL.x + Math.cos(away) * 1.2, GAL.y + 0.7, GAL.z + Math.sin(away) * 1.2);
    for (let k = 0; k < 7; k++) b.add(new THREE.OctahedronGeometry(0.22, 0), glass([0xbfefff, 0xffffff, 0xd8c8ff][k % 3], 0.8), GAL.x + Math.cos(away) * 1.2 + Math.cos(k) * 0.35, GAL.y + 1.3 + (k % 3) * 0.25, GAL.z + Math.sin(away) * 1.2 + Math.sin(k) * 0.35);
    posts.push([X + GAL.x, GAL.z, GAL.r + 0.2]); }
  b.build(g);
  // ---- (version 130) the palace's grand door in the Ice Kingdom: an arch of glowing ice over a door of light, with ice
  // pillars and steps, so it is plain that you can go in ----
  { const gg = new THREE.Group(), gb = new Batch(), gy = ICE.ground(ICE.x + DOOR[0], DOOR[1]); gg.position.set(ICE.x + DOOR[0] + 0.75, gy, DOOR[1] + 0.75); gg.rotation.y = Math.PI / 4; gg.userData.keep = true; ICE.group.add(gg);
    for (const sd of [-1, 1]) { gb.add(cylGeo(0.28, 0.34, 3.6, 8), glass(C.ice2, 0.3), sd * 1.5, 1.8, 0); gb.add(new THREE.ConeGeometry(0.4, 0.9, 8), paint(C.ice, { roughness: 0.2 }), sd * 1.5, 4.05, 0); }
    for (const sd of [-1, 1]) gb.add(new THREE.OctahedronGeometry(0.3, 0), glass(0xffffff, 1.0), sd * 1.5, 4.8, 0);   // (the palace's own snowflake door shows between them)
    for (let k = 0; k < 3; k++) gb.add(boxGeo(3.4 - k * 0.3, 0.12, 0.5), paint(0xf6faff, { roughness: 0.6 }), 0, 0.09 - k * 0.04 + 0.003 * k, 0.45 + k * 0.45);
    gb.build(gg, { cast: false });
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xbfe8ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 1.9, -0.6); glow.scale.set(4.2, 4.8, 1); gg.add(glow); }
  const out = mesh(boxGeo(3, 3, 2), HIT_MAT, X + 7.6, 1.5, 7.6, g, { cast: false, receive: false });
  addProp(out, 'iceHallOut', () => View.go('ice'));
  const door = mesh(boxGeo(2.2, 3.4, 1.2), HIT_MAT, ICE.x + DOOR[0] - 0.5, 3.5, DOOR[1] - 0.5, ICE.group, { cast: false, receive: false }); door.rotation.y = Math.PI / 4;
  addProp(door, 'icePalaceDoor', () => View.go('icehall'));

  // ---- where friends can go ----
  HALL.hub = HP(1.8, 0, 2.2);
  HALL.wander = [HP(-2.6, 0, 3.4), HP(3.8, 0, 0.4), HP(-3.2, 0, -3.2), HP(2.6, 0, -3.6), HP(0.2, 0, 5.2), HP(4.0, 0, 4.6), HP(-6.4, 0, 0.6), HP(6.4, 0, -2.4), HP(1.2, 0, 8.4)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('icehall', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o, approach: o.approach && [X + o.approach[0], o.approach[1]] });
  sp(th[0], th[1] + 0.35, th[0], th[1] + 6, ['sit', 'sing', 'magic'], { y: 0.62, pose: 'bench', hop: 0.4, approach: [th[0], th[1] + 1.8], owner: 'isla' });   // on the throne (Tindra's)
  sp(th[0] - 1.4, th[1] + 2.4, th[0], th[1], ['look', 'dance', 'idle']);   // on the fur rug before the throne
  sp(th[0] + 1.4, th[1] + 2.4, th[0], th[1], ['dance', 'prance', 'look']);
  sp(-1.8, 1.8, 0, 0.4, ['look', 'splash', 'magic']);                        // by the fountain
  sp(1.8, 2.0, 0, 0.4, ['look', 'sing', 'drink']);
  sp(-4.0, -0.6, sg[0], sg[1], ['look', 'magic', 'play']);                   // at the snow globe
  sp(-4.6, 5.2, 0, 0, ['sit', 'look', 'nap'], { y: 0.46, pose: 'bench', hop: 0.3, approach: [-3.9, 4.5] });   // on an ice bench
  for (const [k, verbs] of [[-0.5, ['look', 'sing', 'magic']], [0.55, ['dance', 'look', 'stargaze']]]) { const a = Math.atan2(-GAL.z, -GAL.x) + k, x = GAL.x + Math.cos(a) * 1.1, z = GAL.z + Math.sin(a) * 1.1; sp(x, z, 0, 0, verbs); }   // (version 130) up on the gallery, looking down on the hall
  sp(2.8, 4.4, 0, 0, ['dance', 'prance', 'play']);                           // a twirl on the snowflake

  onTick((t, dt) => {
    if (!g.visible) return;
    chand.rotation.y += dt * 0.15;
    if (thaw > 0) {   // the fountain thaws: the frozen spray hides and a jet of sparkles leaps, then it freezes again
      thaw -= dt; frozen.visible = thaw < 0.4;
      if (Math.random() < dt * 30) FX.burst('sparkle', HP(0, 2.0 + Math.random() * 1.6, 0.4), 2, { color: pick([0xbfefff, 0xffffff, 0xd8c8ff]) });
      if (Math.random() < dt * 6) FX.burst('splash', HP(Math.random() - 0.5, 0.55, 0.4 + Math.random() - 0.5), 4);
      if (thaw <= 0) { frozen.visible = true; AudioSys.chime && AudioSys.chime(1); }
    }
    swirl = Math.max(0, swirl - dt);
    flakes.material.opacity = Math.min(1, swirl) * 0.95;
    if (swirl > 0) {
      for (let i = 0; i < FN; i++) { const s = seeds[i], a = s[0] + t * s[3] * (0.5 + swirl * 0.4), y = ((s[2] - t * 0.08 * s[3]) % 1 + 1) % 1; fpos[i * 3] = Math.cos(a) * s[1]; fpos[i * 3 + 1] = (y - 0.5) * 0.7; fpos[i * 3 + 2] = Math.sin(a) * s[1]; }
      fgeo.attributes.position.needsUpdate = true;
    }
  });
}

export { HALL, useKit };
