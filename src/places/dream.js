// Clementine's Dream Room (version 52, roadmap D in docs/handover.md): Sam asked for "a real magic portal into a room far
// bigger than the tower, all hers: a wardrobe, a vanity, a jewellery station, each an elaborate station that opens its
// own picker". The wardrobe in the Secret Tower is the portal: step into it and you come out of a matching wardrobe in a
// round room of pink and cream marble floating on clouds under a pastel sky, with a crescent moon and stars. Its stations
// open the wardrobe screen on their own page: the wardrobe on the gowns, the vanity on the hair colours, the jewellery
// box on the sparkly things, and the photo wall on her saved looks. A round canopy bed, poufs round a little tea table
// and a star in the middle of the floor for dancing. Going in and out swirls in her colours instead of going dark
// (`veil: 'magic'`). Its parent is the Secret Tower, so friends walk up through the tower and into the wardrobe.
import * as THREE from 'three';
import { definePlace } from '../engine/places.js';
import { DREAM_LINES } from '../content/lines.js';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { AudioSys } from '../engine/audio.js';
import { sourcedProp } from '../engine/assets.js';
import { Looks } from '../ui/atelier.js';
import { NEST } from './nest.js';
import { climbing } from '../engine/climb.js';

let AGENTS, FX, Glow, HIT_MAT, Moments, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ AGENTS, FX, Glow, HIT_MAT, Moments, View, addProp, onTick, pickLine, sayLine, spot } = k); }

// a five-pointed star as a flat shape, outer radius R and inner radius r
const star5 = (R, r) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return sh; };
const DR = { R: 10 };   // the floor's radius; the room is centred on its plot (DREAM.x, 0)
const NWARD = { x: -0.25, z: -3.85 };   // the wardrobe in the Secret Tower (its own coordinates: add NEST.x)

const DREAM = definePlace({
  id: 'dream', name: 'Dream Room', parent: 'nest', floor: 2, key: 'd',
  models: ['props/carousel'],
  veil: 'magic',   // a swirl of her colours on the way in and out, not the dark curtain
  // soft pastel light, the same at any time of day: a pink and lilac sky
  light: { sun: 0xfff2fa, sunI: 1.35, sky: 0xffe6f6, ground: 0xb8a6e0, hemiI: 1.0, amb: 0.3, exposure: 1.0, fog: 0xe6d0ff, env: 0.12,
    top: '#ffb8e2', bot: '#a99cff', lift: [0.0, 0.0, 0.02], gain: [1.03, 0.98, 1.03], sat: 1.16, con: 1.1, vig: 0.3, bl: 0.3, bt: 0.92 },
  button: { icon: 'dress', label: 'Dream Room', go: 'Step through the wardrobe into the Dream Room', back: 'Go back to the Secret Tower' },
  music: { bpm: 84, per: 8, root: 65, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: 'flute', arp: 'harp', dens: 0.5 },
  narration: DREAM_LINES.narrator,
  // in the Secret Tower: the wardrobe
  entrance: (x, z) => Math.hypot(x - (NEST.x + NWARD.x), z - (NWARD.z + 0.2)) < 0.55,   // (the wardrobe itself: the spot in front of it stays in the tower)
  overlay(mat) {
    const c = new THREE.CircleGeometry(1.0, 20); c.rotateX(-Math.PI / 2);
    mesh(c, mat, NEST.x + NWARD.x, 0.05, NWARD.z + 0.9, NEST.group, { cast: false, receive: false }).renderOrder = 3;
    const f = new THREE.CircleGeometry(DR.R - 0.3, 40); f.rotateX(-Math.PI / 2);
    mesh(f, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = DREAM_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildDream(); },
});
DREAM.camera = { home: [DREAM.x, 0.6, 0.5], zoom: 0.72, min: 14, max: 42, bounds: [DREAM.x - 12, DREAM.x + 12, -12, 12] };   // (wider since version 104, to take in the dreamscape)
DREAM.labelAt = [DREAM.x, 5.2, -8.5];
DREAM.doorLabel = [NEST.x + NWARD.x, 3.0, NWARD.z + 0.3];   // in the Secret Tower, over its wardrobe
const DP = (lx, y, lz) => V3(DREAM.x + lx, y, lz);
// (version 122) the cloud stair, walked up now: from the floor's back edge it spirals up round the room to the high
// terrace with the star gazebo (Sam: "the Dream Room's cloud terraces walked on rather than hopped to")
const TERR = { a: -0.9, d: 16.5, y: 7.35, r: 2.5 };
TERR.x = Math.cos(TERR.a) * TERR.d; TERR.z = Math.sin(TERR.a) * TERR.d;
const STAIR = (t) => { const a = -2.25 + t * 1.25, d = 9.3 + t * 5.2; return [Math.cos(a) * d, Math.sin(a) * d, t < 0.08 ? 0 : (t - 0.08) / 0.92 * TERR.y]; };
climbing(DREAM, [{ path: [0, 0.08, 0.25, 0.42, 0.58, 0.75, 0.9, 1].map((t) => { const [x, z, y] = STAIR(t); return DP(x, y, z); }), top: { x: DREAM.x + TERR.x, z: TERR.z, r: TERR.r, y: TERR.y }, width: 1.4 }]);

// the stations: each opens the wardrobe screen for Clementine on its own page
const open = (tab) => Moments.start('wardrobe', { who: 'clementine', tab });

const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.7, ...o })); return m.get(k); }; })();
const C = { cream: 0xfff3f8, pink: 0xffd0e6, rose: 0xee7fa8, lilac: 0xc8b4ff, violet: 0x7a68d0, teal: 0x2f8f8a, gold: 0xf2c14e, white: 0xffffff, mint: 0x9fe0c8, sky: 0xbfe6ff };

function buildDream() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; DREAM.group = g;
  const X = DREAM.x, b = new Batch(), r = mulberry32(5252);
  const gold = MAT.gold, glow = (c, k = 0.8) => MAT.plain(c, { emissive: c, emissiveIntensity: k, roughness: 0.4 });
  b.push(X, 0, 0);

  // ---- the floor: rings of pink and cream marble with a gold star in the middle, on a thick rim over the clouds ----
  const ring = (r0, r1, col, y) => { const geo = new THREE.RingGeometry(r0, r1, 48); geo.rotateX(-Math.PI / 2); b.add(geo, paint(col, { roughness: 0.35 }), 0, y, 0); };
  ring(0, DR.R, C.cream, 0.0); ring(DR.R - 1.0, DR.R - 0.6, C.rose, 0.004); ring(5.6, 6.0, C.pink, 0.004); ring(2.4, 2.7, C.lilac, 0.004);
  const st = new THREE.ShapeGeometry(star5(1.6, 0.7)); st.rotateX(-Math.PI / 2); b.add(st, glow(C.gold, 0.35), 0, 0.008, 0);
  b.add(cylGeo(DR.R + 0.1, DR.R - 0.4, 0.7, 48), paint(C.pink), 0, -0.36, 0);
  { const rim = new THREE.RingGeometry(DR.R - 0.05, DR.R + 0.2, 48); rim.rotateX(-Math.PI / 2); b.add(rim, gold, 0, 0.012, 0); }   // a gold edge
  // clouds under and round the floor
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * TAU + r() * 0.2, d = DR.R - 1 + r() * 3.5, s = 1.4 + r() * 1.8;
    b.add(G.sph, paint(0xfff8fc, { roughness: 1, emissive: 0xffeaf6, emissiveIntensity: 0.12 }), Math.cos(a) * d, -1.2 - r() * 1.2, Math.sin(a) * d, 0, 0, 0, s * 1.4, s * 0.7, s * 1.2);
  }

  // ---- the back of the room: slim white pillars with gold caps, pink drapes between, a moon and stars in the sky ----
  const pillars = [];
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (1.12 + i * 0.095), x = Math.cos(a) * (DR.R - 0.5), z = Math.sin(a) * (DR.R - 0.5);
    if (i === 4) continue;   // (the wardrobe stands there)
    b.add(cylGeo(0.22, 0.26, 4.4, 10), paint(C.white, { roughness: 0.4 }), x, 2.2, z);
    b.add(cylGeo(0.36, 0.3, 0.24, 10), gold, x, 4.5, z); b.add(cylGeo(0.34, 0.38, 0.2, 10), gold, x, 0.1, z);
    b.add(G.sphLo, gold, x, 4.78, z, 0, 0, 0, 0.16, 0.16, 0.16);
    pillars.push([x, z]); DREAM.posts.push([X + x, z, 0.3]);
  }
  for (let i = 0; i < pillars.length - 1; i++) {   // a swag of fabric from one pillar top to the next
    const [x0, z0] = pillars[i], [x1, z1] = pillars[i + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0);
    if (len > 4) continue;
    const sw = new THREE.CylinderGeometry(0.16, 0.16, len, 8, 6, false); const p = sw.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / len + 0.5; p.setX(k, p.getX(k) - Math.sin(t * Math.PI) * 0.7); }
    sw.computeVertexNormals(); sw.rotateZ(Math.PI / 2);
    b.add(sw, paint(i % 2 ? C.rose : C.lilac), mx, 4.35, mz, 0, -Math.atan2(z1 - z0, x1 - x0), 0);
  }
  // the crescent moon and stars, glowing, up in the sky behind
  const moon = new THREE.Shape(); moon.absarc(0, 0, 1.6, 0, TAU, false); const bite = new THREE.Path(); bite.absarc(0.7, 0.35, 1.35, 0, TAU, true); moon.holes.push(bite);
  const mg = new THREE.ExtrudeGeometry(moon, { depth: 0.3, bevelEnabled: false, curveSegments: 24 });
  b.add(mg, glow(0xffe39a, 0.9), -4.5, 8.2, -10.5, 0, 0.35, 0.3);
  for (let i = 0; i < 14; i++) { const s5 = new THREE.ExtrudeGeometry(star5(0.3 + r() * 0.25, 0.13), { depth: 0.08, bevelEnabled: false }); b.add(s5, glow(i % 3 ? 0xfff2b0 : 0xffc8ec, 0.9), -9 + r() * 18, 5.8 + r() * 4.5, -9.5 - r() * 2.5, 0, (r() - 0.5) * 0.6, r()); }

  // ---- the wardrobe: tall, cream and gold, its doors open on a rail of gowns; friends step out of it ----
  const wz = -7.9;
  b.push(0, 0, wz, 0);
  b.add(boxGeo(3.4, 4.2, 1.2), paint(C.cream, { roughness: 0.5 }), 0, 2.1, -0.15);
  b.add(boxGeo(3.6, 0.3, 1.4), gold, 0, 4.35, -0.15); b.add(new THREE.ConeGeometry(0.9, 0.9, 4), paint(C.rose), 0, 4.95, -0.15, 0, Math.PI / 4, 0);
  b.add(G.sphLo, gold, 0, 5.45, -0.15, 0, 0, 0, 0.2, 0.2, 0.2);
  b.add(boxGeo(3.0, 3.7, 0.05), paint(C.violet), 0, 2.15, 0.47);   // the dark inside
  b.add(cylGeo(0.04, 0.04, 2.9, 6), gold, 0, 3.6, 0.7, 0, 0, Math.PI / 2);   // the rail
  [C.rose, C.gold, C.lilac, C.sky, C.mint, 0xe8452e].forEach((c, i) => {   // gowns on the rail
    const x = -1.2 + i * 0.48;
    b.add(new THREE.ConeGeometry(0.28, 1.8, 8), paint(c), x, 2.55, 0.7); b.add(boxGeo(0.22, 0.4, 0.14), paint(c), x, 3.35, 0.7); b.add(cylGeo(0.012, 0.012, 0.2, 4), gold, x, 3.62, 0.7);
  });
  for (const s of [-1, 1]) { b.push(s * 1.7, 0, 0.5, s * -1.1); b.add(boxGeo(1.6, 3.7, 0.1), paint(C.cream, { roughness: 0.5 }), s * -0.8, 2.15, 0); b.add(boxGeo(1.2, 3.0, 0.02), paint(C.pink), s * -0.8, 2.15, 0.06); b.add(G.sphLo, gold, s * -1.45, 2.1, 0.1, 0, 0, 0, 0.07, 0.07, 0.07); b.pop(); }
  b.pop();
  DREAM.posts.push([X, wz - 0.1, 1.9]);
  const wardHit = mesh(boxGeo(3.6, 4.6, 1.6), HIT_MAT, X, 2.3, wz, g, { cast: false, receive: false });
  addProp(wardHit, 'dreamWardrobe', () => { FX.burst('sparkle', DP(0, 2.5, wz + 1), 20, { color: 0xffc8ec }); open('gowns'); });

  // ---- the vanity: a dressing table with a big oval mirror, a stool, brushes and bottles ----
  const vx = -6.2, vz = -5.6, vr = faceTo(vx, vz, 0, 0);
  b.push(vx, 0, vz, vr);
  b.add(boxGeo(2.2, 0.12, 0.9), paint(C.cream, { roughness: 0.5 }), 0, 0.9, 0); b.add(boxGeo(2.0, 0.5, 0.8), paint(C.pink), 0, 0.62, 0);
  for (const s of [-1, 1]) b.add(boxGeo(0.12, 0.85, 0.12), gold, s * 0.95, 0.42, 0);
  const ov = new THREE.TorusGeometry(0.75, 0.08, 8, 28); ov.scale(1, 1.3, 1); b.add(ov, gold, 0, 2.0, -0.35);
  const gl = new THREE.CircleGeometry(0.72, 28); gl.scale(1, 1.3, 1); b.add(gl, paint(0xdff4ff, { roughness: 0.1, metalness: 0.4 }), 0, 2.0, -0.34);
  for (const [dx, c, h] of [[-0.75, C.rose, 0.3], [-0.55, C.lilac, 0.22], [0.6, C.mint, 0.26]]) { b.add(cylGeo(0.07, 0.09, h, 8), paint(c, { roughness: 0.2 }), dx, 0.96 + h / 2, 0.15); b.add(G.sphLo, gold, dx, 1.0 + h, 0.15, 0, 0, 0, 0.05, 0.05, 0.05); }
  b.add(boxGeo(0.12, 0.04, 0.4), paint(C.rose), 0.3, 0.98, 0.2);   // a hairbrush
  b.add(cylGeo(0.36, 0.3, 0.45, 12), paint(C.rose), 0, 0.23, 0.9);   // the stool
  b.add(G.sphLo, paint(C.pink), 0, 0.5, 0.9, 0, 0, 0, 0.38, 0.12, 0.38);
  b.pop();
  DREAM.posts.push([X + vx, vz, 1.2]);
  const vanHit = mesh(boxGeo(2.4, 2.8, 1.2), HIT_MAT, 0, 1.4, 0, g, { cast: false, receive: false }); vanHit.position.set(X + vx, 1.4, vz); vanHit.rotation.y = vr;
  addProp(vanHit, 'vanity', () => { FX.burst('sparkle', DP(vx, 2.0, vz), 16, { color: 0xbfe6ff }); open('hair'); });

  // ---- the jewellery station: a pedestal with an open jewel box, a stand with a tiara and strings of pearls ----
  const jx = 6.2, jz = -5.6, jr = faceTo(jx, jz, 0, 0);
  b.push(jx, 0, jz, jr);
  b.add(cylGeo(0.9, 1.0, 0.9, 16), paint(C.cream, { roughness: 0.5 }), 0, 0.45, 0); b.add(cylGeo(1.0, 1.0, 0.08, 16), gold, 0, 0.92, 0);
  b.add(boxGeo(0.9, 0.35, 0.6), paint(C.violet), -0.15, 1.12, 0); b.add(boxGeo(0.92, 0.06, 0.62), gold, -0.15, 1.3, 0);
  b.add(boxGeo(0.9, 0.06, 0.6), paint(C.violet), -0.15, 1.55, -0.32, -1.1, 0, 0);   // the open lid
  for (let i = 0; i < 7; i++) b.add(new THREE.OctahedronGeometry(0.08, 0), glow([0xe2557a, 0x4fa3e0, 0x58b377, 0xf6d24a, 0xc8b4ff][i % 5], 0.7), -0.45 + (i % 4) * 0.2, 1.36, -0.12 + Math.floor(i / 4) * 0.22);
  b.add(cylGeo(0.05, 0.08, 0.9, 8), gold, 0.55, 1.4, 0.1);   // the tiara stand
  const ti = new THREE.TorusGeometry(0.2, 0.025, 6, 20, Math.PI); b.add(ti, gold, 0.55, 1.88, 0.1);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (i + 0.5) / 5; b.add(new THREE.ConeGeometry(0.035, 0.12 + (i === 2 ? 0.08 : 0), 4), gold, 0.55 + Math.cos(a) * 0.2, 1.92 + Math.sin(a) * 0.2, 0.1); }
  for (let i = 0; i < 9; i++) b.add(G.sphLo, paint(0xfff8f0, { roughness: 0.2 }), 0.25 + Math.cos(i / 8 * Math.PI) * 0.18, 1.0 - Math.sin(i / 8 * Math.PI) * 0.22, 0.55, 0, 0, 0, 0.04, 0.04, 0.04);   // pearls over the edge
  b.pop();
  DREAM.posts.push([X + jx, jz, 1.3]);
  const jewHit = mesh(cylGeo(1.1, 1.1, 2.2, 12), HIT_MAT, X + jx, 1.1, jz, g, { cast: false, receive: false });
  addProp(jewHit, 'jewels', () => { FX.burst('star', DP(jx, 1.8, jz), 16, { color: 0xffe39a }); open('things'); });

  // ---- the photo wall of her looks: a gold-framed board with little pictures ----
  const px = -8.6, pz = 1.6, pr = faceTo(px, pz, 0, 0);
  b.push(px, 0, pz, pr);
  b.add(boxGeo(2.6, 1.9, 0.1), paint(C.pink), 0, 2.0, 0); b.add(boxGeo(2.8, 0.12, 0.14), gold, 0, 3.0, 0); b.add(boxGeo(2.8, 0.12, 0.14), gold, 0, 1.0, 0);
  for (const s of [-1, 1]) { b.add(boxGeo(0.12, 2.1, 0.14), gold, s * 1.36, 2.0, 0); b.add(boxGeo(0.12, 2.0, 0.12), gold, s * 1.1, 0.5, -0.05); }
  [C.rose, C.sky, C.gold, C.mint, C.lilac, 0xe8452e].forEach((c, i) => { const x = -0.8 + (i % 3) * 0.8, y = 2.45 - Math.floor(i / 3) * 0.85; b.add(boxGeo(0.62, 0.72, 0.04), paint(C.white), x, y, 0.07, 0, 0, (i % 2 ? 0.08 : -0.06)); b.add(new THREE.ConeGeometry(0.17, 0.46, 6), paint(c), x, y - 0.06, 0.09, 0, 0, (i % 2 ? 0.08 : -0.06), 1, 1, 0.3); b.add(G.sphLo, paint(0xffd9c2), x, y + 0.22, 0.09, 0, 0, 0, 0.07, 0.07, 0.03); });
  b.pop();
  DREAM.posts.push([X + px, pz, 0.9]);
  // the photos (version 62): her real saved looks from the wardrobe, as polaroids pinned to the board (the drawn ones
  // underneath show until she has saved one); refreshed whenever the room comes into view
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 400;
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
  const pg = new THREE.Group(); pg.position.set(X + px, 0, pz); pg.rotation.y = pr; g.add(pg); pg.userData.keep = true;
  const photo = mesh(new THREE.PlaneGeometry(2.5, 1.86), new THREE.MeshBasicMaterial({ map: ptex, toneMapped: false }), 0, 2.0, 0.15, pg, { cast: false, receive: false });
  photo.visible = false;   // (solid and in the depth pass, so the ink lines of the drawn pictures behind it are hidden too)
  let shown = '';
  DREAM.refreshPhotos = () => {
    const all = Looks.all(), pics = [...(all.clementine || []), ...(all.julia || [])].filter((L) => L.img).slice(0, 6), key = pics.map((L) => L.img.length).join(',');
    if (key === shown) return; shown = key; photo.visible = pics.length > 0; if (!pics.length) return;
    const c = pc.getContext('2d'); c.fillStyle = '#ffd0e6'; c.fillRect(0, 0, 512, 400);   // (the board's pink: the panel stands in front of the drawn pictures and hides them)
    pics.forEach((L, i) => {
      const x = 14 + (i % 3) * 166, y = 8 + Math.floor(i / 3) * 196, im = new Image();
      im.onload = () => { c.save(); c.translate(x + 75, y + 95); c.rotate((i % 2 ? 1 : -1) * 0.05); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 6; c.fillRect(-72, -92, 144, 184); c.shadowBlur = 0; c.drawImage(im, -64, -84, 128, 150); c.fillStyle = '#e2557a'; c.beginPath(); c.arc(0, -86, 6, 0, TAU); c.fill(); c.restore(); ptex.needsUpdate = true; };
      im.src = L.img;
    });
  };
  const picHit = mesh(boxGeo(2.8, 2.4, 0.4), HIT_MAT, 0, 2.0, 0, g, { cast: false, receive: false }); picHit.position.set(X + px, 2.0, pz); picHit.rotation.y = pr;
  addProp(picHit, 'looksWall', () => { FX.burst('heart', DP(px, 2.4, pz), 5); open('looks'); });

  // ---- the round canopy bed, piled with cushions ----
  const bx = 6.8, bz = 3.4;
  b.push(bx, 0, bz, 0);
  b.add(cylGeo(1.6, 1.6, 0.5, 24), paint(C.cream, { roughness: 0.5 }), 0, 0.3, 0); b.add(cylGeo(1.65, 1.65, 0.1, 24), gold, 0, 0.06, 0);
  b.add(cylGeo(1.5, 1.5, 0.25, 24), paint(C.pink), 0, 0.66, 0);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.9 + i * 0.12); b.add(G.sphLo, paint([C.rose, C.lilac, C.white, C.mint, C.gold][i]), Math.cos(a) * 1.0, 0.9, Math.sin(a) * 1.0, 0, a, 0, 0.42, 0.24, 0.28); }
  b.add(cylGeo(0.04, 0.04, 4.0, 6), gold, 0, 2.6, 0); b.add(new THREE.ConeGeometry(1.9, 1.3, 16, 1, true), paint(C.lilac, { side: THREE.DoubleSide }), 0, 4.3, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, dr = new THREE.ConeGeometry(0.4, 3.3, 6, 1, true); b.add(dr, paint(i % 2 ? C.pink : C.cream, { side: THREE.DoubleSide }), Math.cos(a) * 1.7, 2.1, Math.sin(a) * 1.7, 0, 0, Math.cos(a) * 0.12); }
  b.add(G.sphLo, gold, 0, 5.0, 0, 0, 0, 0, 0.14, 0.14, 0.14);
  b.pop();
  DREAM.posts.push([X + bx, bz, 1.9]);

  // ---- poufs round a little tea table, and a heart rug ----
  const tx = -5.4, tz = 4.6;   // (moved aside for the carousel, version 55)
  b.add(cylGeo(0.7, 0.6, 0.5, 16), paint(C.cream, { roughness: 0.4 }), tx, 0.25, tz); b.add(cylGeo(0.75, 0.75, 0.06, 16), gold, tx, 0.52, tz);
  b.add(cylGeo(0.14, 0.11, 0.18, 10), paint(C.white, { roughness: 0.3 }), tx + 0.15, 0.64, tz); b.add(cylGeo(0.08, 0.08, 0.1, 8), paint(C.rose), tx - 0.25, 0.6, tz + 0.15);
  const poufs = [];
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, x = tx + Math.cos(a) * 1.5, z = tz + Math.sin(a) * 1.5; b.add(G.sphLo, paint([C.rose, C.lilac, C.mint, C.sky][i]), x, 0.3, z, 0, 0, 0, 0.5, 0.32, 0.5); poufs.push([x, z]); }
  DREAM.posts.push([X + tx, tz, 0.85]);
  const heart = new THREE.Shape(); heart.moveTo(0, -1.1); heart.bezierCurveTo(-1.6, -0.2, -1.2, 1.0, -0.55, 1.0); heart.bezierCurveTo(-0.2, 1.0, 0, 0.75, 0, 0.5); heart.bezierCurveTo(0, 0.75, 0.2, 1.0, 0.55, 1.0); heart.bezierCurveTo(1.2, 1.0, 1.6, -0.2, 0, -1.1);
  const hg = new THREE.ShapeGeometry(heart, 12); hg.rotateX(-Math.PI / 2); b.add(hg, paint(C.rose, { roughness: 0.9 }), tx, 0.01, tz, 0, 0, 0, 1.6, 1, 1.6);

  b.pop(); b.build(g);

  // a surprise: tap the gold star in the floor and the sky turns to the next colour (pink, lilac, sky blue, sunset,
  // a starry night), with a shower of stars and everyone in the room doing a little dance
  const SKIES = [['#ffb8e2', '#a99cff', 0xe6d0ff], ['#d8c4ff', '#8fb6ff', 0xdcd6ff], ['#bfe8ff', '#9fd8c8', 0xd6f0f0], ['#ffd6a8', '#ff9fb8', 0xffe0cc], ['#3a2a6a', '#120c2e', 0x2a2050]];
  let sky = 0, skyK = 1, skyFrom = null;
  const starHit = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 16), HIT_MAT, X, 0.15, 0, g, { cast: false, receive: false });
  addProp(starHit, 'dreamStar', () => {
    const L = DREAM.light; if (!L.topC) return;
    skyFrom = [L.topC.clone(), L.botC.clone(), new THREE.Color(L.fog)]; sky = (sky + 1) % SKIES.length; skyK = 0;
    FX.burst('star', DP(0, 0.6, 0), 30, { color: 0xffe39a }); FX.burst('rainbow', DP(0, 1.2, 0), 20); AudioSys.twirl && AudioSys.twirl(); AudioSys.chime && AudioSys.chime(3);
    for (const a of AGENTS) if (a.room === 'dream' && a.mode === 'act') a.doGreet();   // (everyone here cheers)
  });
  onTick((t, dt) => {
    if (skyK >= 1 || !skyFrom) return;
    skyK = Math.min(1, skyK + dt * 0.8); const L = DREAM.light, [top, bot, fog] = SKIES[sky], k = skyK * skyK * (3 - 2 * skyK);
    L.topC.copy(skyFrom[0]).lerp(new THREE.Color(top), k); L.botC.copy(skyFrom[1]).lerp(new THREE.Color(bot), k);
    L.fog = skyFrom[2].clone().lerp(new THREE.Color(fog), k).getHex();
  });

  // ---- the unicorn carousel (version 55, made in Meshy): it turns slowly; tapped, it whirls with a music-box tune ----
  const car = sourcedProp('props/carousel', 3.6);
  if (car) {
    const cx = -1.5, cz = 7.0; car.position.set(X + cx, 0, cz); g.add(car); DREAM.posts.push([X + cx, cz, 2.0]);
    let spin = 0.25, whirl = 0;
    const tune = [72, 76, 79, 84, 79, 76, 74, 77, 81, 77, 72];
    addProp(car, 'carousel', () => {
      whirl = 6; FX.burst('star', DP(cx, 3.8, cz), 18, { color: 0xffc8ec }); FX.burst('sparkle', DP(cx, 1.5, cz), 20, { color: 0xffe39a });
      tune.forEach((n, i) => AudioSys.bell && AudioSys.bell(440 * Math.pow(2, (n - 69) / 12), i * 0.22, 0.07, 1.0));
    });
    onTick((t, dt) => { if (!g.visible) return; whirl = Math.max(0, whirl - dt); spin += ((whirl > 0 ? 2.2 : 0.25) - spin) * Math.min(1, dt * 1.5); car.rotation.y += spin * dt; car.position.y = whirl > 0 ? Math.abs(Math.sin(t * 6)) * 0.03 : 0; });
  }

  // fairy lights along the pillar tops and twinkles in the air
  for (let i = 0; i < 18; i++) { const a = Math.PI * (1.1 + i * 0.045), d = DR.R - 0.55; Glow.add(DP(Math.cos(a) * d, 4.2 - Math.abs(Math.sin(i * 1.3)) * 0.3, Math.sin(a) * d), [0xff9fd2, 0xc49bff, 0xffe39a, 0x9fe0c8][i % 4], 0.3, 0.7); }
  let tw = 0;
  let wasVisible = false, photoT = 0;
  // (the photos refresh on coming in, and every few seconds while here, so a look saved here appears)
  onTick((t, dt) => { if (g.visible && (!wasVisible || (photoT -= dt) < 0)) { DREAM.refreshPhotos(); photoT = 3; } wasVisible = g.visible; if (!g.visible) return; tw -= dt; if (tw < 0) { tw = 0.8 + Math.random() * 1.2; const a = Math.random() * TAU, d = Math.random() * 8; FX.burst('sparkle', DP(Math.cos(a) * d, 1 + Math.random() * 3, Math.sin(a) * d), 3, { color: [0xffc8ec, 0xc8b4ff, 0xffe39a][(Math.random() * 3) | 0] }); } });

  // ---- the way in: up through the Secret Tower, into its wardrobe and out of this one ----
  const foot = DP(0, 0, wz + 2.4);
  DREAM.portal = { outside: V3(NEST.x + NWARD.x, 0, NWARD.z + 1.15), castleSide: [V3(NEST.x + NWARD.x, 0, NWARD.z + 0.35)], arrive: DP(0, 0, wz + 0.6), placeSide: [DP(0, 0, wz + 1.5), foot], foot };

  // ---- where friends can go ----
  DREAM.hub = DP(0, 0, 0.5);
  // (version 122) up on the high terrace, under the star gazebo, looking down on the room
  for (const [k, verbs] of [[0, ['look', 'stargaze', 'magic']], [1, ['dance', 'look', 'sing']]]) { const a = Math.atan2(-TERR.z, -TERR.x) + (k ? 0.9 : -0.5), x = TERR.x + Math.cos(a) * 1.0, z = TERR.z + Math.sin(a) * 1.0; spot('dream', X + x, z, { face: faceTo(x, z, 0, 0), verbs, sp: 'hqf' }); }
  DREAM.wander = [DP(-3, 0, -2.5), DP(3, 0, -2.5), DP(-4.5, 0, 1.5), DP(3.6, 0, 0.8), DP(0, 0, 3.0), DP(1.6, 0, 7.8), DP(3.5, 0, 6.5), DP(-6, 0, -1.5)];
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('dream', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o, ...(o.approach ? { approach: [X + o.approach[0], o.approach[1]] } : {}) });   // (in the room's own x: the approach too)
  sp(0.9, wz + 2.0, 0, wz, ['look', 'magic', 'dance', 'idle']);                         // admiring the gowns
  sp(vx + 0.85, vz + 0.95, vx, vz, ['brush', 'look', 'sing'], { owner: 'clementine' });  // at the vanity
  sp(jx - 0.95, jz + 1.05, jx, jz, ['look', 'sparkle', 'magic']);                        // at the jewels
  sp(px + 1.3, pz + 0.3, px, pz, ['look', 'idle']);                                       // looking at the photos
  sp(bx - 1.2, bz + 0.9, bx, bz, ['nap', 'sleep', 'read'], { y: 0.78, approach: [bx - 2.2, bz + 1.6], hop: 0.4, pose: 'bench' });   // on the bed
  for (const [x, z] of poufs.slice(0, 3)) sp(x, z, tx, tz, ['sit', 'tea', 'eat'], { y: 0.45, approach: [x + (x - tx) * 0.5, z + (z - tz) * 0.5], hop: 0.3, pose: 'bench' });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.8, x = Math.cos(a) * 2.0, z = Math.sin(a) * 2.0; sp(x, z, 0, 0, ['dance', 'play', 'prance', 'magic', 'sing']); }   // round the star
  buildDreamscape(g);
}

// ---------- the dreamscape round the room (version 104, Sam: "less like circles and more like actual places") ----------
// The floor's edge scalloped into petals; floating cloud islets drifting at different heights all round (a tiny castle,
// a crescent-moon swing, a blossom tree with a bench, a gazebo with a star, a fountain of light); a cloud stair climbing
// to a high terrace behind the wardrobe; a rainbow road curving off into the sky; a sea of clouds to the horizon with
// hot-air balloons; and lanterns drifting up. Nothing here is walked on: the room itself is unchanged.
function buildDreamscape(g) {
  const X = DREAM.x, r = mulberry32(10404), b = new Batch(), gold = MAT.gold;
  const cloud = paint(0xfff8fc, { roughness: 1, emissive: 0xffeaf6, emissiveIntensity: 0.12 }), cloud2 = paint(0xffeef8, { roughness: 1, emissive: 0xf8dcff, emissiveIntensity: 0.1 }), glow = (c, k = 0.8) => MAT.plain(c, { emissive: c, emissiveIntensity: k, roughness: 0.4 });
  b.push(X, 0, 0);
  // the floor's edge: petals of marble with gold rims
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + 0.11, x = Math.cos(a) * (DR.R + 0.2), z = Math.sin(a) * (DR.R + 0.2);
    const pet = new THREE.CircleGeometry(1.5, 16, 0, Math.PI); pet.rotateX(-Math.PI / 2); pet.rotateY(-a - Math.PI / 2);
    b.add(pet, paint(i % 2 ? C.cream : C.pink, { roughness: 0.35 }), x, -0.02, z);
    const rim = new THREE.TorusGeometry(1.5, 0.05, 4, 16, Math.PI); rim.rotateX(-Math.PI / 2); rim.rotateY(-a - Math.PI / 2); b.add(rim, gold, x, 0.0, z);
    b.add(G.sph, cloud, Math.cos(a) * (DR.R + 1.2), -0.9, Math.sin(a) * (DR.R + 1.2), 0, 0, 0, 1.8, 0.9, 1.6);
  }
  // the sea of clouds below, out to the horizon
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 18 + r() * 30, s = 2.4 + r() * 3.4; b.add(G.sph, r() < 0.5 ? cloud : cloud2, Math.cos(a) * d, -9 - r() * 3, Math.sin(a) * d, 0, 0, 0, s * 1.7, s * 0.55, s * 1.4); }
  // the cloud stair behind the wardrobe, climbing to a high terrace with a little star gazebo
  { const n = 26; for (let i = 1; i <= n; i++) {   // (version 122: a step every little rise, so friends walk up it)
    const t = 0.08 + (i - 0.5) / n * 0.92, [x, z, y] = STAIR(t), [x2, z2] = STAIR(Math.min(1, t + 0.02)), ry = Math.atan2(x2 - x, z2 - z);
    if (i % 2) b.add(G.sph, i % 4 === 1 ? cloud : cloud2, x, y - 0.42, z, 0, ry, 0, 1.15, 0.42, 0.75);
    b.add(boxGeo(1.45 + (i % 2) * 0.03, 0.08, 0.62), paint(i % 2 ? C.cream : C.pink, { roughness: 0.4 }), x, y - 0.04, z, 0, ry, 0);
    if (i % 3 === 0) for (const s of [-1, 1]) b.add(G.sphLo, gold, x + Math.cos(ry) * 0.74 * s, y + 0.05, z - Math.sin(ry) * 0.74 * s, 0, 0, 0, 0.07, 0.07, 0.07);
  } }
  { const tx = TERR.x, tz = TERR.z, ty = 7.2;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add(G.sph, cloud, tx + Math.cos(a) * 2.2, ty - 0.6, tz + Math.sin(a) * 2.2, 0, 0, 0, 2.0, 0.9, 1.8); }
    b.add(cylGeo(2.6, 2.4, 0.3, 24), paint(C.cream, { roughness: 0.35 }), tx, ty, tz);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add(cylGeo(0.09, 0.09, 2.4, 8), paint(C.white, { roughness: 0.4 }), tx + Math.cos(a) * 1.8, ty + 1.35, tz + Math.sin(a) * 1.8); }
    b.add(new THREE.ConeGeometry(2.4, 1.6, 6), paint(C.lilac), tx, ty + 3.3, tz); b.add(G.sphLo, gold, tx, ty + 4.2, tz, 0, 0, 0, 0.2, 0.2, 0.2);
    const st = new THREE.ExtrudeGeometry(star5(0.5, 0.22), { depth: 0.1, bevelEnabled: false }); b.add(st, glow(0xfff2b0, 1.0), tx, ty + 1.4, tz);
  }
  // the rainbow road: six bands curving off from the floor's front edge, up and away into the sky
  { const curve = new THREE.CatmullRomCurve3([V3(7.4, 0.02, 7.4), V3(11, 0.6, 11.5), V3(15, 2.6, 13), V3(20, 5.6, 11), V3(24, 8.6, 6), V3(26, 11, -1)]);
    const cols = [0xff8fa3, 0xffb86b, 0xffe27a, 0x9fe0a0, 0x8fd0ff, 0xc8a8ff];
    cols.forEach((c, i) => { const off = (i - 2.5) * 0.28, pts = curve.getPoints(40).map((p, k, arr) => { const nx = k < arr.length - 1 ? arr[k + 1].clone().sub(p) : p.clone().sub(arr[k - 1]); const side = V3(-nx.z, 0, nx.x).normalize(); return p.clone().addScaledVector(side, off); });
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.14, 4, false), glow(c, 0.45), 0, 0, 0); });
  }
  b.pop(); b.build(g);
  // floating islets, each bobbing on its own: [angle, distance, height, what]
  const islets = [];
  const islet = (a, d, h, make) => {
    const ig = new THREE.Group(); ig.position.set(X + Math.cos(a) * d, h, Math.sin(a) * d); g.add(ig);
    const ib = new Batch();
    ib.add(G.sph, cloud, 0, -0.4, 0, 0, 0, 0, 2.4, 0.9, 2.0); ib.add(G.sph, cloud2, 1.2, -0.5, 0.6, 0, 0, 0, 1.4, 0.7, 1.2); ib.add(G.sph, cloud, -1.1, -0.55, -0.5, 0, 0, 0, 1.3, 0.6, 1.1);
    ib.add(cylGeo(2.0, 1.6, 0.35, 20), paint(0xb8e6a8, { roughness: 0.9 }), 0, 0.05, 0);
    make(ib); ib.build(ig);
    islets.push({ ig, y: h, ph: r() * TAU, sp: 0.4 + r() * 0.3 });
  };
  islet(0.5, 18, 1.5, (ib) => {   // a tiny pink castle
    ib.add(boxGeo(1.6, 1.2, 1.2), paint(C.pink), 0, 0.8, 0);
    for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) { ib.add(cylGeo(0.26, 0.26, 1.7, 10), paint(C.cream), x, 1.05, z); ib.add(new THREE.ConeGeometry(0.36, 0.7, 10), paint(C.rose), x, 2.25, z); }
    ib.add(boxGeo(0.4, 0.6, 0.05), paint(C.violet), 0, 0.55, 0.62);
  });
  islet(1.7, 20, 4.5, (ib) => {   // a blossom tree with a bench
    ib.add(cylGeo(0.14, 0.22, 1.6, 7), NATURE_TRUNK, 0, 0.9, 0); ib.add(G.sphLo, paint(C.pink, { roughness: 0.9 }), 0, 2.1, 0, 0, 0, 0, 1.1, 0.9, 1.1); ib.add(G.sphLo, paint(0xffe0ee, { roughness: 0.9 }), 0.5, 2.4, 0.3, 0, 0, 0, 0.7, 0.6, 0.7);
    ib.add(boxGeo(1.0, 0.08, 0.36), paint(C.cream), 0.9, 0.45, 0.9, 0, 0.6, 0);
  });
  islet(2.6, 19, -0.5, (ib) => {   // a fountain of light
    ib.add(cylGeo(0.9, 1.0, 0.35, 16), paint(C.cream, { roughness: 0.4 }), 0, 0.35, 0); ib.add(cylGeo(0.12, 0.16, 1.2, 8), paint(C.cream), 0, 0.9, 0); ib.add(G.sphLo, glow(0xbfe6ff, 1.1), 0, 1.6, 0, 0, 0, 0, 0.35, 0.35, 0.35);
  });
  islet(3.6, 21, 6, (ib) => {   // a crescent moon to swing on
    const mo = new THREE.Shape(); mo.absarc(0, 0, 1.1, 0, TAU, false); const bt = new THREE.Path(); bt.absarc(0.5, 0.25, 0.95, 0, TAU, true); mo.holes.push(bt);
    ib.add(new THREE.ExtrudeGeometry(mo, { depth: 0.2, bevelEnabled: false, curveSegments: 18 }), glow(0xffe39a, 0.8), -0.3, 2.6, 0);
    for (const s of [-1, 1]) ib.add(cylGeo(0.015, 0.015, 1.2, 4), gold, s * 0.35, 1.5, 0.1); ib.add(boxGeo(0.9, 0.06, 0.3), paint(C.rose), 0, 0.92, 0.1);
  });
  islet(5.2, 17, 2.5, (ib) => {   // a little round gazebo of hearts
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ib.add(cylGeo(0.06, 0.06, 1.4, 6), paint(C.white), Math.cos(a) * 0.9, 0.85, Math.sin(a) * 0.9); }
    ib.add(new THREE.ConeGeometry(1.2, 0.8, 10), paint(C.mint), 0, 1.9, 0); ib.add(G.sphLo, paint(C.rose), 0, 0.5, 0, 0, 0, 0, 0.35, 0.3, 0.35);
  });
  // hot-air balloons drifting far off, and lanterns rising
  const balloons = [];
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group(); g.add(bg); const bb = new Batch(), col = [C.rose, C.mint, C.lilac][i];
    bb.add(G.sph, paint(col, { roughness: 0.6 }), 0, 2.2, 0, 0, 0, 0, 1.3, 1.5, 1.3); bb.add(G.sphLo, paint(C.cream), 0, 1.1, 0, 0, 0, 0, 0.5, 0.4, 0.5); bb.add(boxGeo(0.6, 0.45, 0.6), paint(0xc8a06a), 0, 0.2, 0);
    for (const [x, z] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) bb.add(cylGeo(0.012, 0.012, 0.9, 3), MAT.woodDark || MAT.wood, x, 0.8, z);
    bb.build(bg); balloons.push({ bg, a: i * 2.1 + 0.4, d: 30 + i * 4, h: 6 + i * 2.5 });
  }
  const lanterns = [], lm = glow(0xffd27a, 1.0);
  for (let i = 0; i < 14; i++) { const l = mesh(G.sphLo, lm, 0, 0, 0, g, { cast: false }); l.scale.set(0.16, 0.22, 0.16); lanterns.push({ l, a: r() * TAU, d: 12 + r() * 10, y: r() * 14, sp: 0.4 + r() * 0.4 }); }
  onTick((t, dt) => {
    if (!g.visible) return;
    for (const s of islets) { s.ig.position.y = s.y + Math.sin(t * s.sp + s.ph) * 0.35; s.ig.rotation.y = Math.sin(t * 0.1 + s.ph) * 0.15; }
    for (const bl of balloons) { bl.a += dt * 0.012; bl.bg.position.set(X + Math.cos(bl.a) * bl.d, bl.h + Math.sin(t * 0.3 + bl.a) * 0.6, Math.sin(bl.a) * bl.d); }
    for (const ln of lanterns) { ln.y += dt * ln.sp; if (ln.y > 16) ln.y = -3; ln.l.position.set(X + Math.cos(ln.a + ln.y * 0.03) * ln.d, ln.y, Math.sin(ln.a + ln.y * 0.03) * ln.d); }
  });
}
const NATURE_TRUNK = MAT.plain(0x9a6a5a, { roughness: 0.9 });

export { DREAM, useKit };
