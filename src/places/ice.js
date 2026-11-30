// The Ice Kingdom (version 67, a "coming soon" place on the world map, Princess Tindra's): a snowy courtyard high in the
// mountains before a little palace of ice, on its own plot under the castle's sky and time of day. A frozen pond for
// skating, snowy pines, three snowmen (tap one and its hat hops), an ice-swan sculpture, a palace that chimes when tapped,
// snow always falling, and at night the northern lights ripple across the sky. Baby penguins in scarves waddle round the
// pond and an arctic fox peeks out of the pines (src/content/critters.js). The way in (version 100, where the world map
// has it): out through the ballroom's balcony doors and the postern in the north wall, along the path past the witch's
// crag to the snow line below the mountains, where a frosty arch stands in a pass between two rocky spurs
// (src/places/wilds.js has the mountains, the snowfield and the palace glittering on its ledge).
import * as THREE from 'three';
import { definePlace, PLACES } from '../engine/places.js';
import { ICE_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32, smoothstep } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mergeGeos, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { textTex } from '../engine/textures.js';
import { AudioSys } from '../engine/audio.js';
import { NATURE_MAT, treeKinds } from '../engine/nature.js';
import { sourcedProp } from '../engine/assets.js';
import { NORTH } from './wilds.js';

let Day, FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ Day, FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot } = k); }

const GATE = NORTH.iceGate;   // the frosty arch in the pass at the snow line (the castle's ground, version 100)
// the palace stands up on a snowy rise (version 119, Sam: "more verticality"): level round the palace, falling away in a
// slope that the packed-snow path climbs in steps; friends walk up it (ICE.ground)
// (version 130, Sam: "make the ice palace much bigger") the palace is nearly twice as tall and a third wider, set a little
// further back on a wider rise, with spires and walls of ice round it
const PAL = [-6.4, -7.4], RISE = 1.8, PSCALE = [1.35, 1.8];
const iceG = (lx, z) => RISE * (1 - smoothstep(6.4, 9.8, Math.hypot(lx - PAL[0], z - PAL[1]) * (1 + 0.08 * Math.sin(Math.atan2(z - PAL[1], lx - PAL[0]) * 3 + 1))));
const ICE = definePlace({
  id: 'ice', name: 'The Ice Kingdom', floor: 0, key: 'j',
  models: ['props/icepalace', 'props/iceswan'],
  ground: (x, z) => iceG(x - ICE.x, z),
  button: { icon: 'crown', label: 'Ice Kingdom', go: 'Go up into the Ice Kingdom', back: 'Go back to the castle' },
  music: { bpm: 70, per: 8, root: 64, prog: [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 10, 14]], lead: 'flute', arp: 'harp', dens: 0.4 },
  narration: ICE_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - GATE.x, z - GATE.z) < 1.5,
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.6, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, GATE.x, 0.07, GATE.z, PLACES.castle.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(10, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = ICE_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildIce(); },
});
ICE.camera = { home: [ICE.x - 2.6, 2.5, -3.0], zoom: 0.8, min: 14, max: 48, bounds: [ICE.x - 13, ICE.x + 13, -13, 13] };   // (further back and higher since version 130, for the bigger palace)
ICE.labelAt = [ICE.x, 8.0, -11];
ICE.doorLabel = [GATE.x, 7.5, GATE.z];
const KP = (lx, y, lz) => V3(ICE.x + lx, y, lz);
// the way in: through the ballroom's balcony doors, out of the postern and along the path north-west to the arch
ICE.portal = {
  outside: NORTH.door.clone(), castleSide: NORTH.iceWay(),
  arrive: KP(8.6, 0, 9.4), placeSide: [KP(6.0, 0, 6.6)], foot: KP(6.0, 0, 6.6),
};

const C = { snow: 0xf4f8ff, snow2: 0xe4eef8, ice: 0xbfe6f6, iceDeep: 0x8fcfe8, frost: 0xdcefee, pine: 0x2f6e66, carrot: 0xf2843a, coal: 0x2a2a34, wood: 0x7a5232, red: 0xd8473a, blue: 0x4f8fd8, gold: 0xf2c14e };
const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.85, ...o })); return m.get(k); }; })();
const pick = (a) => a[(Math.random() * a.length) | 0];
const CHIME = [1318.5, 1174.7, 987.8, 880, 784, 659.3];   // a little falling scale, like icicles ringing

function buildIce() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; ICE.group = g;
  const X = ICE.x, b = new Batch(), r = mulberry32(6767), posts = ICE.posts;
  b.push(X, 0, 0);

  // ---- the snow: a wide white ground with soft drifts, mountains far behind ----
  const ground = new THREE.CircleGeometry(48, 48); ground.rotateX(-Math.PI / 2);
  const gm = mesh(ground, paint(C.snow, { roughness: 1 }), X, 0, 0, g, { cast: false }); gm.receiveShadow = true;
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 12 + r() * 20, s = 1 + r() * 2.5; b.add(G.sphLo, paint(i % 3 ? C.snow : C.snow2, { roughness: 1 }), Math.cos(a) * d, -0.2, Math.sin(a) * d, 0, r() * 6, 0, s * 1.6, s * 0.45, s * 1.2); }
  for (let i = 0; i < 9; i++) {   // the mountains: big snowy cones round the back
    const a = Math.PI * (1.08 + i * 0.105), d = 30 + r() * 6, h = 12 + r() * 10, w = 7 + r() * 4;
    b.add(new THREE.ConeGeometry(w, h, 7), paint(0xb8c8d8, { roughness: 1 }), Math.cos(a) * d, h / 2 - 0.5, Math.sin(a) * d, 0, r() * 6, 0);
    b.add(new THREE.ConeGeometry(w * 0.45, h * 0.45, 7), paint(C.snow, { roughness: 1 }), Math.cos(a) * d, h - h * 0.225 - 0.45, Math.sin(a) * d, 0, r() * 6, 0);
  }

  // ---- the ice palace at the north end (made in Meshy), with an ice-swan sculpture before it ----
  const pal = PAL;
  { // the rise: a mound of snow, faceted, with a bluer edge where it drops
    const NA = 64, NR = 14, verts = [], cols = [], cc = new THREE.Color(), row = (j) => { const out = []; for (let i = 0; i < NA; i++) { const a = i / NA * TAU, rr = 11.0 * j / NR, x = pal[0] + Math.cos(a) * rr, z = pal[1] + Math.sin(a) * rr; out.push([x, iceG(x, z) + (j === NR ? -0.05 : 0.01), z]); } return out; };
    const G2 = []; for (let j = 0; j <= NR; j++) G2.push(row(j));
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const p = G2[j][i], q = G2[j][(i + 1) % NA], u = G2[j + 1][(i + 1) % NA], w = G2[j + 1][i]; for (const tri of j === 0 ? [[p, u, w]] : [[p, u, w], [p, q, u]]) { const steep = Math.abs(tri[0][1] - tri[2][1]) + Math.abs(tri[1][1] - tri[2][1]); cc.set(steep > 0.25 ? C.snow2 : C.snow).multiplyScalar(0.97 + r() * 0.04); for (const v of tri) { verts.push(...v); cols.push(cc.r, cc.g, cc.b); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    b.add(geo, MAT.plain(0xffffff, { vertexColors: true, flatShading: true, roughness: 1 }));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r() * 0.3, rr = 7.4 + r() * 1.2, x = pal[0] + Math.cos(a) * rr, z = pal[1] + Math.sin(a) * rr; if (Math.hypot(x + 2.4, z + 3.4) < 3.4) continue; const h = 0.6 + r() * 0.9; b.add(new THREE.ConeGeometry(0.16 + h * 0.1, h, 6), paint(0xcfefff, { roughness: 0.15, emissive: 0x8fd8ff, emissiveIntensity: 0.3 }), x, iceG(x, z) + h * 0.4, z, (r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); }   // (icicle crystals round its edge)
  }
  const palace = sourcedProp('props/icepalace', 8.4 * PSCALE[1]);
  const palG = new THREE.Group(); palG.position.set(X + pal[0], RISE - 0.05, pal[1]); palG.rotation.y = Math.PI / 4; palG.scale.set(PSCALE[0] / PSCALE[1], 1, PSCALE[0] / PSCALE[1]); palG.userData.keep = true; g.add(palG);
  if (palace) palG.add(palace);
  else { mesh(boxGeo(6, 3, 3), paint(C.ice, { roughness: 0.2 }), 0, 1.5, 0, palG); mesh(new THREE.ConeGeometry(1, 4, 6), paint(C.ice), 0, 5, 0, palG); }
  posts.push([X + pal[0], pal[1], 4.2 * PSCALE[0]]);
  // (version 130) spires and walls of ice behind and beside the palace, so it reads as a whole castle of ice
  { const spireM = paint(0xd8f2ff, { roughness: 0.15, emissive: 0x8fd8ff, emissiveIntensity: 0.12 }), spire2 = paint(C.ice2 || 0xa8daf2, { roughness: 0.2 }), capM = paint(0xffffff, { roughness: 0.4 });
    const ring = [-1.15, -0.6, 0, 0.6, 1.15].map((k, i) => { const a = Math.PI * 1.25 + k, d = 7.2 + (i % 2) * 0.8; return [pal[0] + Math.cos(a) * d, pal[1] + Math.sin(a) * d, 10 + ((i * 3) % 5) * 1.6, 1.0 + (i % 2) * 0.35]; });
    ring.forEach(([x, z, h, rr], i) => { const y0 = iceG(x, z) - 0.3;
      b.add(cylGeo(rr * 0.85, rr, h, 10), i % 2 ? spireM : spire2, x, y0 + h / 2, z);
      b.add(cylGeo(rr + 0.25, rr + 0.25, 0.4, 10), capM, x, y0 + h, z);
      b.add(new THREE.ConeGeometry(rr + 0.3, h * 0.38, 10), spireM, x, y0 + h + h * 0.19 + 0.2, z);
      b.add(G.sphLo, capM, x, y0 + h + h * 0.38 + 0.3, z, 0, 0, 0, 0.18, 0.18, 0.18);
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + i; b.add(boxGeo(0.35, 0.6, 0.06), paint(0xfff6c8, { emissive: 0xffe6a0, emissiveIntensity: 0.6 }), x + Math.cos(a) * (rr * 0.9), y0 + h * (0.55 + k * 0.1), z + Math.sin(a) * (rr * 0.9), 0, -a + Math.PI / 2, 0); }
      posts.push([X + x, z, rr + 0.4]);
      if (i) { const [px, pz] = ring[i - 1], mx = (x + px) / 2, mz = (z + pz) / 2, len = Math.hypot(x - px, z - pz), ry = Math.atan2(x - px, z - pz), wy = iceG(mx, mz) - 0.3;
        b.add(boxGeo(0.9, 5.2, len), spire2, mx, wy + 2.6, mz, 0, ry, 0);
        for (let k = 0; k < Math.floor(len / 0.9); k++) { const t = (k + 0.5) / Math.floor(len / 0.9) - 0.5; b.add(boxGeo(0.95, 0.5, 0.5), capM, mx + Math.sin(ry) * t * len, wy + 5.45, mz + Math.cos(ry) * t * len, 0, ry, 0); } }
    }); }
  const swanAt = [4.6, -4.4];
  const swan = sourcedProp('props/iceswan', 2.2);
  const swG = new THREE.Group(); swG.position.set(X + swanAt[0], 0, swanAt[1]); swG.rotation.y = -0.7; swG.userData.keep = true; g.add(swG);
  if (swan) { swG.add(swan); swan.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.9; } }); }
  posts.push([X + swanAt[0], swanAt[1], 1.0]);

  // ---- the frozen pond for skating, with a snowy rim ----
  const pond = [1.2, 1.8], PR = 3.6;
  const pondGeo = new THREE.CircleGeometry(PR, 40); pondGeo.rotateX(-Math.PI / 2);
  const pondM = MAT.plain(C.ice, { roughness: 0.08, metalness: 0.15, emissive: 0x8fd8ff, emissiveIntensity: 0.12 });
  mesh(pondGeo, pondM, X + pond[0], 0.03, pond[1], g, { cast: false }).receiveShadow = true;
  { const rim = new THREE.TorusGeometry(PR + 0.1, 0.22, 5, 40); rim.rotateX(-Math.PI / 2); b.add(rim, paint(C.snow, { roughness: 1 }), pond[0], 0.05, pond[1]); }
  for (let i = 0; i < 5; i++) { const a = r() * TAU, d = r() * PR * 0.7, line = new THREE.PlaneGeometry(0.03, 0.9 + r()); line.rotateX(-Math.PI / 2); b.add(line, paint(0xffffff, { roughness: 0.3 }), pond[0] + Math.cos(a) * d, 0.035, pond[1] + Math.sin(a) * d, 0, r() * 6, 0); }   // skate marks

  // ---- relief (version 105, Sam: "less like circles, more like actual places"): ice cliffs behind the palace, a frozen
  // waterfall, snow banks round the courtyard, a packed-snow path with footprints and ice lanterns up to the palace door,
  // sled tracks, and snow that twinkles ----
  const rockM = MAT.plain(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.9 }), iceGlow = paint(0xcfefff, { roughness: 0.15, emissive: 0x8fd8ff, emissiveIntensity: 0.35 });
  for (const [a, d, rr, h, seed] of [[3.6, 15, 3.4, 9, 71], [3.9, 14, 2.6, 7, 72], [4.15, 16, 3.8, 11, 73], [4.5, 15.5, 3.0, 8, 74], [4.85, 16.5, 3.6, 10, 75], [5.2, 15, 2.8, 7.5, 76], [5.6, 14.5, 2.4, 6, 77], [3.25, 16, 2.6, 6.5, 78]]) {
    b.add(spurGeo(rr, h, seed), rockM, Math.cos(a) * d, -0.1, Math.sin(a) * d, 0, a, 0);
  }
  { // the frozen waterfall: icicle columns pouring down an ice cliff into a frozen pool, on the back right
    const fx = 9.4, fz = -9.2;
    b.add(spurGeo(3.2, 7.5, 79), rockM, fx + 1.2, -0.1, fz - 1.6, 0, 0.6, 0);
    for (let k = 0; k < 9; k++) { const t = k / 8, h = 3.5 + Math.sin(t * Math.PI) * 2.2; b.add(cylGeo(0.12 + r() * 0.12, 0.3 + r() * 0.15, h, 6), iceGlow, fx - 1.2 + t * 2.4 - 0.6, h / 2, fz + 0.2 - t * 0.6); }
    const fp = new THREE.CircleGeometry(1.9, 24); fp.rotateX(-Math.PI / 2); b.add(fp, iceGlow, fx - 0.6, 0.035, fz + 1.4);
    posts.push([X + fx - 0.6, fz + 1.4, 2.0]); posts.push([X + fx + 1.2, fz - 1.6, 3.0]);
  }
  // snow banks ringing the courtyard into a bowl (open on the camera's side and the way in)
  for (let i = 0; i < 22; i++) { const a = Math.PI * 0.55 + i / 21 * Math.PI * 1.4, d = 12.5 + r() * 2.5, s = 2.2 + r() * 1.8; b.add(G.sph, paint(i % 3 ? C.snow : C.snow2, { roughness: 1 }), Math.cos(a) * d, -0.3, Math.sin(a) * d, 0, r() * 6, 0, s * 1.5, s * 0.55, s); }
  // the path of packed snow from the way in to the palace door, with footprints and ice lanterns along it
  { const path = new THREE.CatmullRomCurve3([V3(8.4, 0, 9.2), V3(6.2, 0, 5.8), V3(6.0, 0, 1.6), V3(4.0, 0, -1.8), V3(0.6, 0, -2.8), V3(-2.4, 0, -3.4)]);
    const pts = path.getSpacedPoints(60);
    for (let k = 0; k < pts.length - 1; k++) { const p0 = pts[k], p1 = pts[k + 1], mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2, ry = Math.atan2(p1.x - p0.x, p1.z - p0.z); const seg = new THREE.PlaneGeometry(1.5, p0.distanceTo(p1) + 0.05); seg.rotateX(-Math.PI / 2); const gy = iceG(mx, mz); if (gy > 0.03) b.add(boxGeo(1.5, 0.14, p0.distanceTo(p1) + 0.05), paint(0xcfdced, { roughness: 1 }), mx, gy - 0.05, mz, 0, ry, 0); /* (steps up the rise: version 119) */ else b.add(seg, paint(0xcfdced, { roughness: 1 }), mx, 0.012, mz, 0, ry, 0); }
    const step = paint(0xa9b9d0, { roughness: 1 });
    for (let k = 1; k < pts.length - 1; k += 2) { const p0 = pts[k], p1 = pts[k + 1], ry = Math.atan2(p1.x - p0.x, p1.z - p0.z), side = k % 4 === 1 ? 1 : -1, ox = Math.cos(ry) * 0.18 * side, oz = -Math.sin(ry) * 0.18 * side; b.add(G.sphLo, step, p0.x + ox, iceG(p0.x, p0.z) + 0.03, p0.z + oz, 0, ry, 0, 0.09, 0.01, 0.15); }
    for (let k = 6; k < pts.length - 4; k += 12) { const p = pts[k], q = pts[k + 1], ry = Math.atan2(q.x - p.x, q.z - p.z); for (const sd of [-1, 1]) { const lx = p.x + Math.cos(ry) * 1.3 * sd, lz = p.z - Math.sin(ry) * 1.3 * sd; const ly = iceG(lx, lz); b.add(cylGeo(0.07, 0.1, 1.0, 6), paint(C.iceDeep, { roughness: 0.3 }), lx, ly + 0.5, lz); b.add(G.sphLo, iceGlow, lx, ly + 1.12, lz, 0, 0, 0, 0.18, 0.22, 0.18); } }
  }
  // sled tracks curving round the pond, and twinkles in the snow
  for (const off of [-0.25, 0.25]) for (let k = 0; k < 40; k++) { const a = 0.6 + k / 40 * 2.4, rr = PR + 2.2 + off, x = pond[0] + Math.cos(a) * rr, z = pond[1] + Math.sin(a) * rr; const tl = new THREE.PlaneGeometry(0.05, 0.42); tl.rotateX(-Math.PI / 2); b.add(tl, paint(0xc8d4e2, { roughness: 1 }), x, 0.015, z, 0, -a, 0); }
  const twinkle = paint(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 });
  for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 1 + r() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - pond[0], z - pond[1]) < PR + 0.3) continue; b.add(G.sphLo, twinkle, x, iceG(x, z) + 0.02, z, 0, 0, 0, 0.03, 0.03, 0.03); }

  // ---- snowy pines all round: dark ones and frosted ones, open on the camera's side ----
  const PINE = treeKinds('near')[1], PINEF = treeKinds('far')[1], woods = [0, 1].map(() => { const w = new Batch(); w.push(X, 0, 0); return w; });
  const frosted = paint(C.frost, { roughness: 0.9 }), snowCap = paint(C.snow, { roughness: 1 });
  for (let i = 0, n = 0; i < 2500 && n < 120; i++) {
    const a = r() * TAU, d = 10.5 + Math.pow(r(), 0.9) * 22, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if ((x + z) > 0 && d < 17 && r() < 0.85) continue;
    if (Math.abs(x - z) < 3.5 && x > 4) continue;                       // the way in from the south-east
    if (Math.hypot(x - pal[0], z - pal[1]) < 6) continue;
    const s = 1.2 + r() * 1.0, ry = r() * TAU, w = woods[d < 17 ? 0 : 1], kit = d < 17 ? PINE : PINEF, fr = r() < 0.5;
    for (const [geo, key, y] of kit) w.add(geo, key === 'leafDark' ? (fr ? frosted : NATURE_MAT.leafDark) : NATURE_MAT[key], x, y * s + iceG(x, z), z, 0, ry, 0, s, s, s);
    if (d < 17) { w.add(G.sphLo, snowCap, x, 0.12, z, 0, 0, 0, s * 0.55, s * 0.12, s * 0.55); if (d < 13) posts.push([X + x, z, 0.6]); }
    n++;
  }

  // ---- three snowmen, each a little different ----
  const snowmen = [];
  [[6.0, 3.6, 1.25, C.red], [-6.6, 1.4, 1.05, C.blue], [-1.0, -3.4, 0.9, 0xee7fa8]].forEach(([x, z, s, scarf], i) => {
    const sm = new THREE.Group(); sm.position.set(X + x, iceG(x, z), z); sm.rotation.y = faceTo(x, z, 6, 9); sm.userData.keep = true; g.add(sm);
    const ball = paint(C.snow, { roughness: 1 });
    mesh(G.sph, ball, 0, 0.5 * s, 0, sm).scale.setScalar(0.6 * s);
    mesh(G.sph, ball, 0, 1.2 * s, 0, sm).scale.setScalar(0.43 * s);
    mesh(G.sph, ball, 0, 1.75 * s, 0, sm).scale.setScalar(0.32 * s);
    mesh(new THREE.ConeGeometry(0.06 * s, 0.34 * s, 8), paint(C.carrot), 0, 1.74 * s, 0.42 * s, sm).rotation.x = Math.PI / 2;
    for (const ex of [-0.1, 0.1]) mesh(G.sphLo, paint(C.coal), ex * s, 1.86 * s, 0.27 * s, sm).scale.setScalar(0.035 * s);
    for (let k = 0; k < 3; k++) mesh(G.sphLo, paint(C.coal), 0, (1.32 - k * 0.15) * s, 0.42 * s - k * 0.01, sm).scale.setScalar(0.04 * s);
    mesh(new THREE.TorusGeometry(0.3 * s, 0.07 * s, 6, 16), paint(scarf), 0, 1.5 * s, 0, sm).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) { const arm = mesh(cylGeo(0.025, 0.02, 0.7 * s, 5), paint(C.wood), sx * 0.55 * s, 1.35 * s, 0, sm); arm.rotation.z = -sx * 1.0; }
    const hat = new THREE.Group(); hat.position.y = 2.0 * s; sm.add(hat);
    if (i === 0) { mesh(cylGeo(0.26 * s, 0.26 * s, 0.04, 14), paint(C.coal), 0, 0, 0, hat); mesh(cylGeo(0.17 * s, 0.17 * s, 0.32 * s, 14), paint(C.coal), 0, 0.17 * s, 0, hat); }
    else if (i === 1) { mesh(new THREE.ConeGeometry(0.22 * s, 0.4 * s, 10), paint(C.blue), 0, 0.12 * s, 0, hat); mesh(G.sphLo, paint(C.snow), 0, 0.34 * s, 0, hat).scale.setScalar(0.08 * s); }
    else { mesh(new THREE.ConeGeometry(0.2 * s, 0.3 * s, 5), paint(C.gold, { metalness: 0.4, roughness: 0.3 }), 0, 0.08 * s, 0, hat); }
    posts.push([X + x, z, 0.75 * s]);
    const rec = { sm, hat, base: hat.position.y, hop: 0 }; snowmen.push(rec);
    addProp(sm, 'snowman' + i, () => { rec.hop = 1; AudioSys.boing && AudioSys.boing(); FX.burst('sparkle', sm.position.clone().add(V3(0, 2.2 * s, 0)), 10, { color: 0xffffff }); if (Math.random() < 0.5) sayLine('narrator', pick(ICE_LINES.snowman), 2); });
  });

  // ---- benches of snow by the pond, and a little sled ----
  b.add(boxGeo(1.8, 0.4, 0.6), paint(C.snow, { roughness: 1 }), -3.6, 0.2, 5.2, 0, 0.6, 0);
  b.push(-0.2, 0, 7.2, 0.4);
  b.add(boxGeo(1.1, 0.08, 0.5), paint(C.red), 0, 0.28, 0);
  for (const sz of [-0.22, 0.22]) { b.add(boxGeo(1.2, 0.04, 0.05), paint(C.gold, { metalness: 0.4 }), 0, 0.08, sz); for (const sx of [-0.35, 0.35]) b.add(boxGeo(0.04, 0.22, 0.04), paint(C.gold, { metalness: 0.4 }), sx, 0.18, sz); }
  b.pop();
  b.build(g);
  for (const w of woods) w.build(g);

  // ---- the palace chimes when tapped ----
  addProp(palG, 'icePalace', () => {
    CHIME.forEach((f, i) => AudioSys.tone && AudioSys.tone({ f, at: i * 0.09, dur: 0.9, gain: 0.06, type: 'sine', rev: 0.6 }));
    FX.burst('sparkle', KP(pal[0], 4 + RISE, pal[1] + 2), 24, { color: 0xbfefff }); FX.burst('star', KP(pal[0], 6.5 + RISE, pal[1]), 10, { color: 0xffffff });
  });
  addProp(swG, 'iceSwan', () => { AudioSys.chime && AudioSys.chime(1); FX.burst('sparkle', swG.position.clone().add(V3(0, 2.2, 0)), 14, { color: 0xbfefff }); });

  // ---- falling snow (always), and the northern lights at night ----
  const SN = 260, spos = new Float32Array(SN * 3), sseed = [];
  for (let i = 0; i < SN; i++) sseed.push([(r() - 0.5) * 34, r() * 14, (r() - 0.5) * 30, r() * TAU, 0.5 + r() * 0.6]);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  const smat = new THREE.PointsMaterial({ color: 0xffffff, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false });
  const snow = new THREE.Points(sgeo, smat); snow.frustumCulled = false; snow.userData.noAO = true; snow.position.x = X; g.add(snow);
  const aurora = [];
  [[-16, 0.0, 0x6fffc8, 0x8f6fff], [-19, 0.6, 0x7fe0ff, 0xff8fd8], [-14, -0.5, 0x9fff9f, 0x6fb8ff]].forEach(([z, rot, c1, c2], i) => {
    const geo = new THREE.PlaneGeometry(16, 4.5, 40, 1), col = [], pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) { const top = pos.getY(k) > 0, c = new THREE.Color(top ? c2 : c1); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false });
    // (high over the courtyard: with the camera looking down, the top of the view is sky)
    const at = [[-10.4, 9.2, 7.4], [6.4, 9.2, -9.4], [-2.6, 10, -1.6]][i]; const a = new THREE.Mesh(geo, m); a.position.set(X + at[0], at[1], at[2]); a.rotation.y = Math.PI / 4 + rot * 0.15; a.userData.noAO = true; a.renderOrder = 2; g.add(a);
    aurora.push({ a, m, base: Float32Array.from(pos.array), ph: i * 1.7 });
  });

  // ---- the way in on the castle's side: a frosty arch with icicles, on a patch of snow ----
  buildGate();
  const back = mesh(boxGeo(4, 0.5, 5), HIT_MAT, X + 9.6, 0.25, 10.4, g, { cast: false, receive: false });
  addProp(back, 'iceHome', () => View.go('castle'));

  // ---- where friends can go ----
  ICE.hub = KP(-2.0, 0, 1.6);
  ICE.wander = [KP(-4.4, 0, -1.2), KP(2.6, 0, -2.2), KP(-1.6, 0, 6.6), KP(6.0, 0, 6.6), KP(-6.6, 0, 4.6), KP(5.6, 0, 0.6), KP(-0.6, 0, -6.6)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('ice', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.3; sp(pond[0] + Math.cos(a) * 2.0, pond[1] + Math.sin(a) * 2.0, pond[0] + Math.cos(a + 1.6) * 3, pond[1] + Math.sin(a + 1.6) * 3, ['dance', 'prance', 'play']); }   // skating on the pond
  sp(4.6, 5.2, 6.0, 3.6, ['play', 'look', 'idle']);                   // building the snowman
  sp(-2.2, -3.0, pal[0], pal[1], ['look', 'sing', 'magic']);          // before the palace door
  sp(4.4, -2.4, swanAt[0], swanAt[1], ['look', 'magic', 'idle']);     // admiring the ice swan
  sp(-3.4, 5.9, 1.2, 1.8, ['sit', 'look', 'stargaze']);              // on the snow bench, watching the skaters
  sp(0.9, 6.4, -0.2, 7.2, ['play', 'idle', 'prance']);                // by the sled

  onTick((t, dt) => {
    if (!g.visible) return;
    const night = Day.night || 0;
    for (let i = 0; i < SN; i++) { const s = sseed[i]; s[1] -= dt * s[4]; if (s[1] < 0) s[1] += 14; spos[i * 3] = s[0] + Math.sin(t * 0.6 + s[3]) * 0.6; spos[i * 3 + 1] = s[1]; spos[i * 3 + 2] = s[2]; }
    sgeo.attributes.position.needsUpdate = true;
    for (const au of aurora) {
      au.m.opacity = night * 0.95 * (0.75 + Math.sin(t * 0.5 + au.ph) * 0.25);
      au.a.visible = night > 0.05;
      if (au.a.visible) { const p = au.a.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const x = au.base[k * 3]; p.setZ(k, Math.sin(x * 0.25 + t * 0.7 + au.ph) * 1.6); p.setY(k, au.base[k * 3 + 1] + Math.sin(x * 0.4 + t * 0.9 + au.ph) * 0.5); } p.needsUpdate = true; }
    }
    pondM.emissiveIntensity = 0.12 + night * 0.25;
    for (const s of snowmen) { if (s.hop > 0) { s.hop = Math.max(0, s.hop - dt * 1.8); s.hat.position.y = s.base + Math.sin((1 - s.hop) * Math.PI) * 0.6; s.hat.rotation.y += dt * 9 * s.hop; } }
  });
}

// the way in on the castle's side (version 100): a frosty arch of ice crystals in a pass at the snow line, between two
// rocky spurs capped with snow, with drifts, frosted pines, two blue lanterns and a sign; the path runs on up behind it
const ARCH_RY = 0.94;   // across the path, which comes up from the south-east
function crystalGeo(seed) {   // a cluster of hexagonal ice crystals, pointing up and out
  const R = mulberry32(seed), geos = [];
  for (let i = 0; i < 5; i++) {
    const h = 0.6 + R() * 1.0, c = new THREE.CylinderGeometry(0, 0.16 + R() * 0.1, h * 0.35, 6); c.translate(0, h * 0.5 + h * 0.175, 0);
    const b = new THREE.CylinderGeometry(0.16 + R() * 0.1, 0.18 + R() * 0.1, h, 6); b.translate(0, h / 2, 0);
    for (const q of [b, c]) { q.rotateZ((R() - 0.5) * 0.9); q.rotateX((R() - 0.5) * 0.9); q.translate((R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3); geos.push(q.toNonIndexed()); }
  }
  return mergeGeos(geos);
}
function spurGeo(r, h, seed) {   // a jagged rock spur, snow on its top
  const R = mulberry32(seed), geo = new THREE.ConeGeometry(1, 1, 7, 4).toNonIndexed(), p = geo.attributes.position, j = new Map(), col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`; if (!j.has(k)) j.set(k, 0.7 + R() * 0.6); const s = y > 0.49 ? 1 : j.get(k); p.setXYZ(i, x * r * s, (y + 0.5) * h, z * r * s); }
  const snow = new THREE.Color(0xf4f8ff), rock = [new THREE.Color(0x6f8199), new THREE.Color(0x857fa8)];
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h, c = y > 0.62 - R() * 0.15 ? snow : rock[(R() * 2) | 0]; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
}
function buildGate() {
  const g = PLACES.castle.group, b = new Batch(), r = mulberry32(9191);
  const ice = paint(C.ice, { roughness: 0.2, emissive: 0x8fd8ff, emissiveIntensity: 0.25 }), snow = paint(C.snow, { roughness: 1 }), frost = paint(C.frost, { roughness: 0.8 });
  b.push(GATE.x, 0, GATE.z, ARCH_RY);
  // the snow on the ground round the arch, and drifts
  const patch = new THREE.CircleGeometry(5.5, 28); patch.rotateX(-Math.PI / 2); b.add(patch, snow, 0, 0.03, -1);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r(), d = 3.6 + r() * 2.2, s = 0.45 + r() * 0.5; b.add(G.sphLo, snow, Math.cos(a) * d, 0.04, Math.sin(a) * d - 1, 0, r() * 6, 0, s * 1.6, s * 0.5, s); }
  // the two rocky spurs either side of the pass
  const rockM = MAT.plain(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.9 });
  b.add(spurGeo(3.4, 11.5, 41), rockM, -6.2, -0.1, -1.6, 0, 0.3, 0);
  b.add(spurGeo(3.0, 9.5, 42), rockM, 6.0, -0.1, -2.0, 0, 1.1, 0);
  // the arch: posts of clustered crystals, an icy hoop with snow along its top, icicles and crystals crowning it
  for (const s of [-1, 1]) { b.add(cylGeo(0.26, 0.34, 4.0, 6), ice, s * 2.0, 2.0, 0); b.add(crystalGeo(50 + s), ice, s * 2.0, 0, 0, 0, s, 0, 1.3, 1.3, 1.3); b.add(G.sphLo, snow, s * 2.0, 4.05, 0, 0, 0, 0, 0.42, 0.2, 0.42); }
  b.add(new THREE.TorusGeometry(2.0, 0.22, 6, 20, Math.PI), ice, 0, 4.0, 0);
  for (let i = 0; i <= 10; i++) {
    const a = i / 10 * Math.PI, x = Math.cos(a) * 2.0, y = 4.0 + Math.sin(a) * 2.0;
    b.add(G.sphLo, snow, x, y + 0.18, 0, 0, 0, 0, 0.3, 0.14, 0.3);
    if (i % 2) b.add(new THREE.ConeGeometry(0.07, 0.5, 5), ice, x * 0.9, y - 0.42, 0, Math.PI, 0, 0);
  }
  b.add(crystalGeo(60), ice, 0, 5.9, 0, 0, 0, 0, 1.1, 1.4, 1.1);
  // frosted pines either side, and lantern posts with blue lights
  const pine = treeKinds('mid')[1];
  for (const [x, z, s] of [[-9.4, -1.6, 1.8], [9.0, -3.4, 1.6], [-4.6, -5.8, 2.0], [3.8, -6.6, 1.9], [-8.0, 2.4, 1.2]]) for (const [geo, key, y] of pine) b.add(geo, key === 'trunk' ? NATURE_MAT.trunk : frost, x, y * s, z, 0, r() * 6, 0, s, s, s);
  for (const s of [-1, 1]) b.add(cylGeo(0.06, 0.08, 1.8, 6), MAT.woodDark, s * 3.0, 0.9, 1.4);
  b.pop(); for (const m of b.build(g)) if (m.material === rockM) m.userData.keep = true;   // (kept out of the castle's merge, which drops colours by the corner)
  const lampM = MAT.plain(0xcfefff, { emissive: 0x7fd0ff, emissiveIntensity: 0.4, roughness: 0.3 });
  const cs = Math.cos(ARCH_RY), sn = Math.sin(ARCH_RY), W = (lx, lz) => [GATE.x + lx * cs + lz * sn, GATE.z - lx * sn + lz * cs];
  for (const s of [-1, 1]) { const [x, z] = W(s * 3.0, 1.4); mesh(G.sphLo, lampM, x, 1.95, z, g, { cast: false }).scale.set(0.22, 0.26, 0.22); }
  onTick(() => { lampM.emissiveIntensity = 0.4 + (Day.night || 0) * 2.0; });
  const [sx, sz] = W(-2.6, 2.2);
  const sign = mesh(new THREE.BoxGeometry(2.0, 0.42, 0.06), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('The Ice Kingdom', { w: 512, h: 112, size: 50 }), roughness: 0.8 }), MAT.wood], sx, 1.5, sz, g);
  sign.rotation.y = ARCH_RY + 0.3; sign.castShadow = false;
  mesh(cylGeo(0.06, 0.07, 1.4, 6), MAT.woodDark, sx, 0.7, sz, g);
  const hit = mesh(boxGeo(6, 7, 2), HIT_MAT, 0, 3.5, 0, g, { cast: false, receive: false });
  hit.position.set(GATE.x, 3.5, GATE.z); hit.rotation.y = ARCH_RY;
  addProp(hit, 'iceGate', () => View.go('ice'));
}

export { ICE, useKit };
