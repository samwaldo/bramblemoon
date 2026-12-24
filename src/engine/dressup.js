// Dressing up (version 47, moved out of main.js): the hair dye, the sparkly things and the driver for a storybook
// character who dresses up (storyDresser). The catalogue (who, which gowns, which colours, which sparkles) is plain
// data in src/content/wardrobe.js; the wardrobe screen is src/ui/atelier.js; what "Wear it!" does in the game stays in
// main.js (wearLook), since it reaches the rest of the game.
import * as THREE from 'three';
import { TAU, V3 } from './util.js';
import { MAT, glowMat } from './materials.js';
import { mesh, boxGeo } from './geometry.js';
import { canvasTex } from './textures.js';
import { meshyOutfits } from './meshy.js';
import { HAIR_GLSL, straightHair } from './straighthair.js';
import { Models, sourcedProp } from './assets.js';
import { DRESSERS, SPARKLES, gownFiles, hairsFor, stylesFor } from '../content/wardrobe.js';

// the fairy wings' picture (Iris's wings use it too)
const WING_TEX = canvasTex(128, 256, (g, w, h) => {
    g.save(); g.beginPath(); g.moveTo(w * 0.1, h * 0.95); g.bezierCurveTo(w * 0.05, h * 0.4, w * 0.5, h * 0.02, w * 0.85, h * 0.12); g.bezierCurveTo(w * 1.02, h * 0.3, w * 0.7, h * 0.8, w * 0.1, h * 0.95); g.closePath(); g.clip();
    const gr = g.createLinearGradient(0, h, w, 0); ['#ff9ad2', '#ffd7a0', '#fff6a8', '#b0ffd8', '#a8d8ff', '#d8b8ff'].forEach((c, i) => gr.addColorStop(i / 5, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.12, h * 0.93); g.quadraticCurveTo(w * (0.3 + i * 0.12), h * 0.5, w * (0.45 + i * 0.13), h * (0.12 + i * 0.1)); g.stroke(); }
    g.restore(); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.1, h * 0.95); g.bezierCurveTo(w * 0.05, h * 0.4, w * 0.5, h * 0.02, w * 0.85, h * 0.12); g.bezierCurveTo(w * 1.02, h * 0.3, w * 0.7, h * 0.8, w * 0.1, h * 0.95); g.stroke();
  }, { repeat: false });
const G_PETAL = (() => { const s = new THREE.Shape(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = (i + 0.5) / 5 * TAU; if (!i) s.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3); s.quadraticCurveTo(Math.cos(a + 0.3) * 1.3, Math.sin(a + 0.3) * 1.3, Math.cos(b) * 0.3, Math.sin(b) * 0.3); } const g = new THREE.ShapeGeometry(s, 3); g.rotateX(-Math.PI / 2); return g; })();
const G_BALL = new THREE.SphereGeometry(1, 8, 6);
const STAR_GEO = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.42 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }); g.center(); return g; })();

// ---------- the sparkly things (version 35, more in 47) ----------
// Small things built here, each hung on a bone of a storybook model (so it moves with her) and shown or hidden. Each
// takes a rig (its bones at rest) and returns the group it hung.
// the head as it is on the model (not the skeleton's idea of it, which differs between models): where the crown of
// the head is and how wide the hair is there, measured once from the mesh at rest
function headOf(r) {
  if (r._head) return r._head;
  const hb = r.at('Head'), m = r.skins[0], pos = m.geometry.attributes.position, v = new THREE.Vector3(), pts = [];
  m.updateWorldMatrix(true, true); m.skeleton.update();   // (the skeleton carries the model's size: a point is placed through it)
  for (let i = 0; i < pos.count; i += 3) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (v.y > hb.y && Math.hypot(v.x - hb.x, v.z - hb.z) < 0.3) pts.push(v.clone()); }
  const top = pts.reduce((t, p) => Math.max(t, p.y), hb.y + 0.2), y = hb.y + (top - hb.y) * 0.78;
  const band = pts.filter((p) => Math.abs(p.y - y) < 0.03).map((p) => Math.hypot(p.x - hb.x, p.z - hb.z)).sort((a, b) => a - b);
  const rad = band.length ? band[Math.floor(band.length * 0.95)] : 0.12;   // (the outer edge of the hair: curls stand out)
  return (r._head = { at: V3(hb.x, y, hb.z), r: rad, y });
}
// (version 140) the shape of her body and gown at rest, height by height, measured once from the mesh like headOf: how far
// it reaches behind her (`back(y)`) and how far out from her middle on the back half (`rad(y)`), for a cape or a train
// to follow whichever gown she is wearing
function bodyOf(r) {
  if (r._body) return r._body;
  const hp = r.at('Hips'), m = r.skins[0], pos = m.geometry.attributes.position, v = new THREE.Vector3(), N = 40, top = r.at('neck').y;
  const backs = new Array(N).fill(0), fronts = new Array(N).fill(0), rads = new Array(N).fill(0), bin = (y) => Math.max(0, Math.min(N - 1, Math.floor(y / top * N)));
  m.updateWorldMatrix(true, true); m.skeleton.update();
  for (let i = 0; i < pos.count; i += 2) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (v.y < 0 || v.y > top) continue;
    const dx = v.x - hp.x, dz = v.z - hp.z, b = bin(v.y); if (dz < 0) { rads[b] = Math.max(rads[b], Math.hypot(dx, dz)); if (Math.abs(dx) < 0.09) backs[b] = Math.max(backs[b], -dz); } else if (Math.abs(dx) < 0.12) fronts[b] = Math.max(fronts[b], dz); }
  const smooth = (a) => a.map((x, i) => Math.max(x, a[i - 1] || 0, a[i + 1] || 0));
  const B = smooth(backs), RR = smooth(rads), at = (a) => (y) => a[bin(y)];
  return (r._body = { cx: hp.x, cz: hp.z, back: at(B), rad: at(RR), front: at(smooth(fronts)) });   // (front: version 147, for the apron)
}
// ---------- the errands' presents (version 96): each friend helped gives Clementine one of these ----------
// a gold chain round the neck, for a pendant to hang on
function chainOn(r) {
  const g = r.attach('Spine', r.at('neck').add(V3(0, -0.035, 0.015)));
  const bead = new THREE.SphereGeometry(0.008, 6, 4);
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; mesh(bead, MAT.gold, Math.sin(a) * 0.072, -Math.max(0, Math.cos(a)) * 0.03, Math.cos(a) * 0.062, g, { cast: false }); }
  return g;
}
const pendantAt = (g, o, s = 1) => { o.position.set(0, -0.066, 0.088); o.scale.multiplyScalar(s * 1.7); g.add(o); return o; };   // (bigger than the locket, so it shows over a gown's collar)
// something either side of her hair (or one side only), facing out
function hairSides(r, make, sides = [-1, 1]) {
  const H = headOf(r), hr = H.r * 0.92;
  const g = r.attach('Head', H.at.clone().add(V3(0, -hr * 0.45, 0)));
  for (const sx of sides) { const o = make(hr, sx); o.position.add(V3(sx * hr * 1.1, 0, hr * 0.25)); o.rotation.y += sx * 1.2; g.add(o); }
  return g;
}
const shine = (c, e = 0.45) => MAT.plain(c, { emissive: c, emissiveIntensity: e, roughness: 0.3 });
const extrude = (sh, depth = 0.35) => { const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 8 }); geo.center(); return geo; };
const HEART_GEO = (() => { const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.2, -0.75, -1, -0.3, -1, 0.25); h.bezierCurveTo(-1, 0.75, -0.4, 1, 0, 0.55); h.bezierCurveTo(0.4, 1, 1, 0.75, 1, 0.25); h.bezierCurveTo(1, -0.3, 0.2, -0.75, 0, -1); return extrude(h); })();
const MOON_GEO = (() => { const sh = new THREE.Shape(), a = 0.863, b = 1.254; sh.absarc(0, 0, 1, a, TAU - a, false); sh.absarc(0.4, 0, 0.8, TAU - b, b, true); return extrude(sh, 0.3); })();   // (a crescent: the outer circle's arc, back along a smaller circle's)
// (version 131) the outings' presents: a little thing from each outing, for Clementine's wardrobe (src/content/outings.js
// `gift`), on a chain or either side of her hair
const pend = (r, make, s = 1.4) => { const g = chainOn(r), o = new THREE.Group(); make(o); o.scale.setScalar(0.03); pendantAt(g, o, s); return g; };
const OUTING_MAKERS = {
  snowflakeClips(r) { return hairSides(r, (hr) => { const d = new THREE.Group(), m = shine(0xdff6ff, 0.6); for (let k = 0; k < 3; k++) mesh(boxGeo(0.16, 1, 0.08), m, 0, 0, 0, d, { cast: false }).rotation.z = k * Math.PI / 3; mesh(G_BALL, m, 0, 0, 0.02, d, { cast: false }).scale.setScalar(0.16); d.scale.setScalar(hr * 0.55); return d; }); },
  hornPendant(r) { return pend(r, (o) => { const h = mesh(new THREE.ConeGeometry(0.35, 1.3, 10), shine(0xf2c14e, 0.5), 0, 0, 0, o, { cast: false }); h.rotation.z = Math.PI; }); },
  cloudClips(r) { return hairSides(r, (hr) => { const d = new THREE.Group(), w = MAT.plain(0xffffff, { roughness: 0.8 }); for (const [x, y, s] of [[0, 0, 0.3], [0.25, -0.05, 0.22], [-0.25, -0.05, 0.22]]) mesh(G_BALL, w, x, y, 0, d, { cast: false }).scale.setScalar(s); d.scale.setScalar(hr * 0.7); return d; }); },
  shootingStar(r) { return pend(r, (o) => { mesh(STAR_GEO, shine(0xffd24a, 0.7), 0, 0, 0, o, { cast: false }).scale.setScalar(0.6); for (let k = 0; k < 3; k++) { const t = mesh(boxGeo(0.9 - k * 0.2, 0.08, 0.05), shine([0xff9fc4, 0xc8a8ff, 0x8fd0ff][k], 0.5), 0.75, 0.2 - k * 0.2, 0, o, { cast: false }); t.rotation.z = 0.35; } }); },
  mushroomClip(r) { return hairSides(r, (hr) => { const d = new THREE.Group(); mesh(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), MAT.plain(0xe2554a, { roughness: 0.5 }), 0, 0, 0, d, { cast: false }).scale.set(0.35, 0.28, 0.35); mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 8), MAT.plain(0xfff3dc), 0, -0.15, 0, d, { cast: false }); for (let k = 0; k < 4; k++) mesh(G_BALL, MAT.plain(0xffffff), Math.cos(k * 1.6) * 0.2, 0.18, Math.sin(k * 1.6) * 0.2, d, { cast: false }).scale.setScalar(0.05); d.scale.setScalar(hr * 0.6); return d; }, [1]); },
  crystalPendant(r) { return pend(r, (o) => { const m = mesh(new THREE.OctahedronGeometry(0.5, 0), shine(0x8fd0ff, 0.7), 0, 0, 0, o, { cast: false }); m.scale.y = 1.6; }); },
  horseshoePendant(r) { return pend(r, (o) => { const m = mesh(new THREE.TorusGeometry(0.45, 0.13, 6, 14, Math.PI * 1.3), MAT.plain(0xdfe6ee, { roughness: 0.3, metalness: 0.6 }), 0, 0, 0, o, { cast: false }); m.rotation.z = Math.PI * 1.35; }); },
  shellPendant(r) { return pend(r, (o) => { const m = mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI), shine(0xffb3cf, 0.25), 0, 0, 0, o, { cast: false }); m.scale.z = 0.35; for (let k = -2; k <= 2; k++) { const l = mesh(boxGeo(0.04, 0.5, 0.04), MAT.plain(0xe88aa8), Math.sin(k * 0.35) * 0.25, Math.cos(k * 0.35) * 0.25, 0.12, o, { cast: false }); l.rotation.z = -k * 0.35; } }); },
  potionPendant(r) { return pend(r, (o) => { mesh(G_BALL, shine(0x9fe0a0, 0.6), 0, -0.1, 0, o, { cast: false }).scale.setScalar(0.42); mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.35, 8), MAT.plain(0xdff4ff, { transparent: true, opacity: 0.7 }), 0, 0.42, 0, o, { cast: false }); mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.12, 8), MAT.plain(0x9a6a4a), 0, 0.62, 0, o, { cast: false }); }); },
  ballBow(r) {   // a big blue bow for the ball
    const g = r.attach('Head', r.at('Head').add(V3(0, 0.2, -0.16))), blue = MAT.plain(0x4f8fe0, { roughness: 0.5 });
    for (const sx of [1, -1]) { const loop = mesh(new THREE.ConeGeometry(0.075, 0.16, 10), blue, sx * 0.08, 0, 0, g); loop.rotation.z = sx * Math.PI / 2; loop.scale.z = 0.5; }
    mesh(new THREE.SphereGeometry(0.035, 10, 8), shine(0xffd24a, 0.5), 0, 0, 0.005, g);
    return g;
  },
  bellPendant(r) { return pend(r, (o) => { mesh(new THREE.ConeGeometry(0.42, 0.6, 12), shine(0xf2c14e, 0.4), 0, 0, 0, o, { cast: false }); mesh(G_BALL, MAT.plain(0xb8860b), 0, -0.32, 0, o, { cast: false }).scale.setScalar(0.12); }); },
  boatClip(r) { return hairSides(r, (hr) => { const d = new THREE.Group(); mesh(boxGeo(0.7, 0.18, 0.25), MAT.plain(0xd43d2c), 0, 0, 0, d, { cast: false }); const s = mesh(new THREE.ConeGeometry(0.2, 0.5, 3), MAT.plain(0xffffff), 0, 0.32, 0, d, { cast: false }); s.rotation.y = 0.3; d.scale.setScalar(hr * 0.5); return d; }, [1]); },
  goldenEgg(r) { return pend(r, (o) => { mesh(G_BALL, shine(0xf2c14e, 0.55), 0, 0, 0, o, { cast: false }).scale.set(0.38, 0.5, 0.38); }); },
  lighthousePendant(r) { return pend(r, (o) => { for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.2 - k * 0.02, 0.22 - k * 0.02, 0.25, 10), MAT.plain(k % 2 ? 0xe2554a : 0xffffff), 0, -0.4 + k * 0.25, 0, o, { cast: false }); mesh(new THREE.ConeGeometry(0.22, 0.25, 10), MAT.plain(0xe2554a), 0, 0.68, 0, o, { cast: false }); mesh(G_BALL, shine(0xffe39a, 0.8), 0, 0.5, 0, o, { cast: false }).scale.setScalar(0.12); }); },
  // ---- Clementine's adventures' prizes (version 140) ----
  moonCape(r) {   // from Moth: a cape of midnight velvet with silver stars, lined in lilac, a crescent clasp at her throat
    const n = r.at('neck'), P = bodyOf(r), g = r.attach('Spine', n.clone());
    const top = n.y - 0.015, bot = 0.1, rows = 14, T0 = Math.PI * 0.46, T1 = Math.PI * 1.54, cols = 26;
    // (version 140) the cape follows the gown she is wearing, a little outside it, measured from the model (bodyOf), and
    // only ever widens on the way down, so it drapes over the skirt rather than through it
    const pos = [], idx = [], ring = []; let R = 0.085;
    const hipY = r.at('Hips').y, waist = P.back(hipY);
    for (let j = 0; j <= rows; j++) { const y = top - (top - bot) * j / rows, k = Math.min(1, (top - y) / (top - hipY));
      const body = y > hipY ? 0.1 + (waist - 0.1) * k : P.back(y);   // (above the waist her hair hangs behind her: the cape goes under it, close to her back)
      R = Math.max(R, body + 0.035); ring.push([y, R]); }
    for (let j = 0; j <= rows; j++) { const [y, Rj] = ring[j], k = j / rows; for (let i = 0; i <= cols; i++) { const t = T0 + (T1 - T0) * i / cols; pos.push(P.cx + Math.sin(t) * Math.max(Rj, 0.16 + 0.06 * k) - n.x, y - n.y, P.cz + Math.cos(t) * Rj - n.z - k * k * 0.05); } }   // (never narrower than her shoulders)
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    mesh(geo, MAT.plain(0x33265e, { roughness: 0.75 }), 0, 0, 0, g, { cast: false });
    mesh(geo, MAT.plain(0xb9a2f0, { roughness: 0.8, side: THREE.BackSide }), 0, 0, 0, g, { cast: false });
    const silver = shine(0xe6ecff, 0.7); let sd = 7; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let s2 = 0; s2 < 26; s2++) { const j = 2 + Math.floor(rr() * (rows - 2)), i = 3 + Math.floor(rr() * (cols - 6)), q = (j * (cols + 1) + i) * 3, t = T0 + (T1 - T0) * i / cols;
      const st = mesh(STAR_GEO, silver, pos[q] + Math.sin(t) * 0.006, pos[q + 1], pos[q + 2] + Math.cos(t) * 0.006, g, { cast: false }); st.scale.setScalar(0.012 + rr() * 0.012); st.lookAt(g.localToWorld(V3(pos[q] + Math.sin(t), pos[q + 1], pos[q + 2] + Math.cos(t)))); }
    const hem = []; for (let i = 0; i <= cols; i++) { const q = (rows * (cols + 1) + i) * 3; hem.push(V3(pos[q], pos[q + 1] + 0.004, pos[q + 2])); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hem), 40, 0.007, 4, false), shine(0xd8def5, 0.4), 0, 0, 0, g, { cast: false });
    const clasp = mesh(MOON_GEO, shine(0xf2f4ff, 0.7), P.cx - n.x, -0.035, P.cz - n.z + 0.075, g, { cast: false }); clasp.scale.setScalar(0.022);
    return g;
  },
  rainbowTrain(r) {   // from Queen Julia: a big rainbow bow at the back of her waist, its ribbons trailing down over her gown to the floor and behind her
    const hp = r.at('Hips'), P = bodyOf(r), wy = hp.y + 0.08, bz = -P.back(wy) - 0.03;
    const g = r.attach('Hips', V3(P.cx, wy, P.cz + bz));
    const loopM = MAT.plain(0xee7fa8, { roughness: 0.5 });
    for (const sx of [1, -1]) { const loop = mesh(new THREE.ConeGeometry(0.075, 0.16, 10), loopM, sx * 0.08, 0, -0.01, g, { cast: false }); loop.rotation.z = sx * Math.PI / 2; loop.scale.z = 0.5; }
    mesh(new THREE.SphereGeometry(0.032, 10, 8), shine(0xf2c14e, 0.4), 0, 0, -0.01, g, { cast: false });
    // (each ribbon runs down just outside the back of the gown, measured at each height, then out along the floor)
    [0xe8452e, 0xf2a93a, 0xf6d24a, 0x58b377, 0x4f8fe0, 0x7a68d0].forEach((c, i) => {
      const k = i - 2.5, pts = [V3(k * 0.012, -0.02, -0.02)];
      for (let j = 1; j <= 8; j++) { const y = wy - (wy - 0.02) * j / 8; pts.push(V3(k * (0.012 + 0.006 * j), y - wy, -P.back(y) - 0.04 - bz - j * 0.006)); }
      const last = pts[pts.length - 1]; pts.push(V3(k * 0.07, last.y + 0.005, last.z - 0.2), V3(k * 0.08, last.y + 0.005, last.z - 0.36));
      const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.011, 4, false), MAT.plain(c, { roughness: 0.45 }), 0, 0, 0, g, { cast: false });
      m.scale.x = 1.6;
    });
    return g;
  },
  blossomCrown(r) {   // from Mochi: a ring of white clementine blossoms with two little clementines at the front, like Mochi's own hat
    const H = headOf(r), hr = H.r * 0.92, g = r.attach('Head', H.at.clone().add(V3(0, -hr * 0.02, -hr * 0.04)));
    const white = MAT.plain(0xfffaf2, { roughness: 0.6 }), heart = shine(0xf2a93a, 0.3), leaf = MAT.plain(0x4f9a6a, { roughness: 0.7 });
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * TAU, x = Math.sin(a) * hr, z = Math.cos(a) * hr, d = new THREE.Group(); d.position.set(x, Math.cos(a) * hr * 0.12, z); d.lookAt(x * 3, hr * 0.8, z * 3); g.add(d);
      for (let p = 0; p < 5; p++) { const b = p / 5 * TAU; mesh(G_BALL, white, Math.cos(b) * hr * 0.1, Math.sin(b) * hr * 0.1, 0, d, { cast: false }).scale.set(hr * 0.085, hr * 0.085, hr * 0.04); }
      mesh(G_BALL, heart, 0, 0, hr * 0.03, d, { cast: false }).scale.setScalar(hr * 0.045);
      const lf = mesh(G_BALL, leaf, Math.sin(a + 0.28) * hr * 1.0 - x, 0, Math.cos(a + 0.28) * hr * 1.0 - z, d, { cast: false }); lf.scale.set(hr * 0.1, hr * 0.04, hr * 0.05); lf.position.set(hr * 0.16, -hr * 0.06, -hr * 0.02);
    }
    for (const sx of [-1, 1]) { const a = sx * 0.32, o = new THREE.Group(); o.position.set(Math.sin(a) * hr * 1.02, hr * 0.2, Math.cos(a) * hr * 1.02); g.add(o);
      mesh(G_BALL, MAT.plain(0xf28a24, { roughness: 0.55 }), 0, 0, 0, o, { cast: false }).scale.setScalar(hr * 0.15);
      mesh(G_BALL, leaf, 0, hr * 0.14, 0, o, { cast: false }).scale.set(hr * 0.09, hr * 0.03, hr * 0.05); }
    return g;
  },
  // ---- (version 147) the next three adventures' prizes ----
  bakingApron(r) {   // from Mum: a white apron edged in lace, dotted with little strawberries, tied with a pink bow at the back
    const hp = r.at('Hips'), P = bodyOf(r), top = hp.y + 0.06, bot = Math.max(0.12, hp.y * 0.42), rows = 10, cols = 16, half = 0.85;
    const g = r.attach('Hips', V3(P.cx, 0, P.cz)), pos = [], idx = [];
    for (let j = 0; j <= rows; j++) { const y = top - (top - bot) * j / rows, k = j / rows, R = P.front(y) + 0.02 + k * 0.02, w = half * (0.75 + 0.25 * k);
      for (let i = 0; i <= cols; i++) { const t = -w + 2 * w * i / cols; pos.push(Math.sin(t) * R, y, Math.cos(t) * R); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    mesh(geo, MAT.plain(0xfffaf2, { roughness: 0.8, side: THREE.DoubleSide }), 0, 0, 0, g, { cast: false });
    const hem = []; for (let i = 0; i <= cols; i++) { const q = (rows * (cols + 1) + i) * 3; hem.push(V3(pos[q], pos[q + 1], pos[q + 2])); }
    const lace = MAT.plain(0xffd6e6, { roughness: 0.7 });
    for (let i = 0; i < hem.length - 1; i++) { const m = hem[i].clone().lerp(hem[i + 1], 0.5); mesh(G_BALL, lace, m.x, m.y - 0.006, m.z + 0.004, g, { cast: false }).scale.set(0.018, 0.014, 0.006); }   // (scallops)
    const red = MAT.plain(0xe23a4a, { roughness: 0.5 }), leaf = MAT.plain(0x58b377, { roughness: 0.7 });
    for (const [u, v] of [[0.3, 0.35], [0.65, 0.3], [0.45, 0.62], [0.2, 0.75], [0.78, 0.7]]) { const j = Math.round(v * rows), i = Math.round(u * cols), q = (j * (cols + 1) + i) * 3;
      const x = pos[q] * 1.04, y = pos[q + 1], z = pos[q + 2] * 1.04 + 0.004; mesh(G_BALL, red, x, y, z, g, { cast: false }).scale.set(0.013, 0.016, 0.008); mesh(G_BALL, leaf, x, y + 0.014, z, g, { cast: false }).scale.set(0.01, 0.005, 0.005); }
    const pink = MAT.plain(0xee7fa8, { roughness: 0.5 }), bz = -P.back(top) - 0.03;
    for (const sx of [1, -1]) { const loop = mesh(new THREE.ConeGeometry(0.04, 0.09, 8), pink, sx * 0.045, top, bz, g, { cast: false }); loop.rotation.z = sx * Math.PI / 2; loop.scale.z = 0.5; }
    return g;
  },
  friendBracelets(r) {   // from the village girl: a bracelet of shells and rainbow beads on each wrist, one for her and one to match
    const cols = [0xe8452e, 0xf2a93a, 0xf6d24a, 0x58b377, 0x4f8fe0, 0x7a68d0, 0xee7fa8], bead = new THREE.SphereGeometry(1, 8, 6), shell = MAT.plain(0xffe0ea, { roughness: 0.5 });
    const [wl, wr] = ['LeftHand', 'RightHand'].map((side) => {
      const w = r.attach(side, r.at(side).add(V3(0, 0.035, 0)));
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, m = i % 4 === 0 ? shell : MAT.plain(cols[i % cols.length], { roughness: 0.35 }); mesh(bead, m, Math.cos(a) * 0.034, 0, Math.sin(a) * 0.034, w, { cast: false }).scale.setScalar(i % 4 === 0 ? 0.011 : 0.0085); }
      return w;
    });
    // (one thing on two wrists: showing or hiding the left one does both)
    let vis = true; Object.defineProperty(wl, 'visible', { get: () => vis, set: (v) => { vis = v; wr.visible = v; }, configurable: true });
    return wl;
  },
  ponyRosette(r) {   // from the stable boy: a blue prize rosette with a gold middle and two ribbon tails, on one side of her hair
    return hairSides(r, (hr) => {
      const d = new THREE.Group(), blue = MAT.plain(0x3f6fd0, { roughness: 0.55 }), white = MAT.plain(0xfffaf2, { roughness: 0.6 });
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; mesh(G_BALL, blue, Math.cos(a) * hr * 0.16, Math.sin(a) * hr * 0.16, 0, d, { cast: false }).scale.set(hr * 0.09, hr * 0.09, hr * 0.03); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; mesh(G_BALL, white, Math.cos(a) * hr * 0.09, Math.sin(a) * hr * 0.09, hr * 0.015, d, { cast: false }).scale.set(hr * 0.06, hr * 0.06, hr * 0.02); }
      mesh(G_BALL, shine(0xf2c14e, 0.45), 0, 0, hr * 0.03, d, { cast: false }).scale.set(hr * 0.07, hr * 0.07, hr * 0.03);
      for (const sx of [-1, 1]) { const tail = mesh(boxGeo(hr * 0.09, hr * 0.32, hr * 0.012), blue, sx * hr * 0.06, -hr * 0.3, -hr * 0.01, d, { cast: false }); tail.rotation.z = sx * 0.25; }
      d.scale.setScalar(1.9); d.rotation.y -= 0.6;   // (big enough to see, and turned to face the front a little)
      return d;
    }, [1]);
  },
};
const GIFT_MAKERS = {
  ...OUTING_MAKERS,
  heartClips(r) { return hairSides(r, (hr) => { const m = new THREE.Mesh(HEART_GEO, shine(0xff6b9a)); m.scale.setScalar(hr * 0.3); return m; }); },   // from Mr. Buttons (Clementine's teddy)
  moonPendant(r) { const g = chainOn(r); const m = new THREE.Mesh(MOON_GEO, shine(0xc8a8ff, 0.6)); m.scale.setScalar(0.03); pendantAt(g, m); return g; },   // from Nocturna
  duckClip(r) {   // from Mochi: a little yellow duck on one side of her hair
    return hairSides(r, (hr) => {
      const d = new THREE.Group(), y = MAT.plain(0xffd84a, { roughness: 0.5 });
      mesh(G_BALL, y, 0, 0, 0, d, { cast: false }).scale.set(hr * 0.22, hr * 0.16, hr * 0.26);
      mesh(G_BALL, y, 0, hr * 0.2, hr * 0.14, d, { cast: false }).scale.setScalar(hr * 0.13);
      const beak = mesh(new THREE.ConeGeometry(1, 2, 6), MAT.plain(0xff8a2a), 0, hr * 0.18, hr * 0.3, d, { cast: false }); beak.scale.setScalar(hr * 0.05); beak.rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) mesh(G_BALL, MAT.plain(0x2a2150), sx * hr * 0.06, hr * 0.24, hr * 0.24, d, { cast: false }).scale.setScalar(hr * 0.025);
      d.rotation.y = -1.2; return d;
    }, [1]);
  },
  unicornBand(r) {   // from Stardust: a pink headband over the top of her head, with a golden horn and two little ears
    const H = headOf(r), hr = H.r * 0.95;
    const g = r.attach('Head', H.at.clone().add(V3(0, -hr * 0.55, -hr * 0.12)));
    mesh(new THREE.TorusGeometry(hr * 1.08, hr * 0.06, 6, 28, Math.PI), MAT.plain(0xff9fc4, { roughness: 0.5 }), 0, 0, 0, g, { cast: false });   // (the arc runs ear to ear over the top)
    const horn = mesh(new THREE.ConeGeometry(1, 3, 10), shine(0xf2c14e, 0.5), 0, hr * 1.38, hr * 0.12, g, { cast: false }); horn.scale.setScalar(hr * 0.13); horn.rotation.x = 0.25;
    for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(1, 0.22, 5, 10), MAT.plain(0xfff1c0), 0, hr * (1.22 + i * 0.11), hr * (0.08 + i * 0.03), g, { cast: false }); t.scale.setScalar(hr * (0.12 - i * 0.028)); t.rotation.x = Math.PI / 2 + 0.25; }
    for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(1, 2, 4), MAT.plain(0xfff6fa), sx * hr * 0.62, hr * 0.92, 0, g, { cast: false }); ear.scale.setScalar(hr * 0.13); ear.rotation.z = -sx * 0.55; }
    return g;
  },
  rainbowClips(r) {   // from Iris: two flowers each side, in rainbow colours
    const cols = [0xff6b8a, 0xffd35c, 0x8fd0ff, 0x9fe0a0];
    return hairSides(r, (hr, sx) => {
      const d = new THREE.Group();
      for (let i = 0; i < 2; i++) { const f = mesh(G_PETAL, MAT.plain(cols[(sx > 0 ? 0 : 2) + i], { roughness: 0.5, side: THREE.DoubleSide }), 0, -i * hr * 0.32, i * hr * 0.05, d, { cast: false }); f.scale.setScalar(hr * (0.32 - i * 0.07)); f.rotation.x = Math.PI / 2; mesh(G_BALL, MAT.plain(0xfff1a0), 0, -i * hr * 0.32, i * hr * 0.05 + hr * 0.04, d, { cast: false }).scale.setScalar(hr * 0.06); }
      return d;
    });
  },
  notePendant(r) {   // from Queen Julia: a golden music note
    const g = chainOn(r), n = new THREE.Group(), gold = shine(0xe2557a, 0.35);   // (rose red, so it shows on a gold gown)
    mesh(G_BALL, gold, 0, -0.012, 0, n, { cast: false }).scale.set(0.014, 0.011, 0.008);
    mesh(boxGeo(0.004, 0.034, 0.004), gold, 0.012, 0.006, 0, n, { cast: false });
    mesh(boxGeo(0.014, 0.006, 0.004), gold, 0.018, 0.021, 0, n, { cast: false }).rotation.z = -0.5;
    pendantAt(g, n, 1.2); return g;
  },
  snowTiara(r) {   // from Princess Tindra: a silver band with a big glowing snowflake at the front
    const H = headOf(r), hr = H.r * 0.9;
    const g = r.attach('Head', H.at.clone().add(V3(0, -hr * 0.05, -hr * 0.05)));
    const band = mesh(new THREE.TorusGeometry(hr, hr * 0.06, 6, 28, Math.PI * 1.15), MAT.plain(0xdfe8f2, { roughness: 0.25, metalness: 0.6 }), 0, 0, 0, g, { cast: false }); band.rotation.set(Math.PI / 2, 0, -Math.PI * 0.075);
    const flake = new THREE.Group(); flake.position.set(0, hr * 0.62, hr * 0.96); flake.scale.setScalar(1.7); g.add(flake); const ice = shine(0xbfe6ff, 0.7);
    for (let i = 0; i < 3; i++) { const arm = mesh(boxGeo(hr * 0.05, hr * 0.6, hr * 0.03), ice, 0, 0, 0, flake, { cast: false }); arm.rotation.z = i * Math.PI / 3; }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; mesh(G_BALL, ice, Math.sin(a) * hr * 0.3, Math.cos(a) * hr * 0.3, 0, flake, { cast: false }).scale.setScalar(hr * 0.05); }
    for (const sx of [-1, 1]) mesh(new THREE.OctahedronGeometry(1, 0), ice, Math.cos(Math.PI / 2 + sx * 0.5) * hr, hr * 0.15, Math.sin(Math.PI / 2 + sx * 0.5) * hr, g, { cast: false }).scale.set(hr * 0.06, hr * 0.12, hr * 0.06);
    return g;
  },
  rosePin(r) {   // from Mum: a red rose with a leaf, on one side of her hair
    return hairSides(r, (hr) => {
      const d = new THREE.Group(), red = MAT.plain(0xd8304a, { roughness: 0.6 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(G_BALL, red, Math.cos(a) * hr * 0.09, Math.sin(a) * hr * 0.09, 0, d, { cast: false }).scale.set(hr * 0.12, hr * 0.12, hr * 0.08); }
      mesh(G_BALL, MAT.plain(0xa81e36, { roughness: 0.6 }), 0, 0, hr * 0.04, d, { cast: false }).scale.setScalar(hr * 0.09);
      mesh(G_BALL, MAT.leaf, hr * 0.16, -hr * 0.16, -hr * 0.03, d, { cast: false }).scale.set(hr * 0.14, hr * 0.06, hr * 0.04);
      return d;
    }, [-1]);
  },
  starPendant(r) { const g = chainOn(r); const m = new THREE.Mesh(STAR_GEO, shine(0xff8fb8, 0.55)); m.scale.setScalar(0.032); pendantAt(g, m); return g; },   // from the village girl
  cloverPendant(r) {   // from the stable boy: a lucky four-leaf clover
    const g = chainOn(r), c = new THREE.Group(), green = shine(0x58b377, 0.3);
    for (let i = 0; i < 4; i++) { const m = mesh(HEART_GEO, green, 0, 0, 0, c, { cast: false }); m.scale.setScalar(0.012); const a = i * Math.PI / 2; m.position.set(Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0); m.rotation.z = -a + Math.PI; }
    pendantAt(g, c); return g;
  },
  witchHat(r) {   // from Moth: a little purple witch's hat, tipped to one side, with a gold buckle and a star
    const H = headOf(r), hr = H.r * 0.9;
    const g = r.attach('Head', H.at.clone().add(V3(hr * 0.12, hr * 0.12, -hr * 0.08)));
    const purple = MAT.plain(0x5a3a9a, { roughness: 0.7 });
    mesh(new THREE.CylinderGeometry(hr * 0.95, hr * 0.95, hr * 0.06, 20), purple, 0, 0, 0, g, { cast: false });
    const cone = mesh(new THREE.ConeGeometry(hr * 0.6, hr * 1.4, 16), purple, 0, hr * 0.7, 0, g, { cast: false }); cone.rotation.z = -0.25;
    mesh(new THREE.CylinderGeometry(hr * 0.62, hr * 0.64, hr * 0.14, 16), shine(0xf2c14e, 0.25), 0, hr * 0.1, 0, g, { cast: false });
    const st = mesh(STAR_GEO, shine(0xffd24a, 0.6), hr * 0.1, hr * 0.6, hr * 0.5, g, { cast: false }); st.scale.setScalar(hr * 0.15);
    g.rotation.z = -0.18; return g;
  },
};

const SPARKLE_MAKERS = {
  ...GIFT_MAKERS,
  wand(r) {
    const g = r.attach('RightHand', r.at('RightHand').add(V3(0, -0.03, 0.03)));
    const stick = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), MAT.gold, 0, -0.02, 0.13, g, { cast: false }); stick.rotation.x = Math.PI / 2 + 0.5;
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.026 : 0.06; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    const star = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: false }), MAT.plain(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.6, roughness: 0.3 }), 0, -0.1, 0.27, g, { cast: false });
    star.rotation.x = 0.5;
    const glow = new THREE.Sprite(glowMat(0xfff2a0, 0.8)); glow.scale.setScalar(0.22); glow.position.set(0, -0.1, 0.28); g.add(glow);
    return g;
  },
  wings(r) {
    const g = r.attach('Spine', r.at('Spine').add(V3(0, 0.02, -0.2)));
    const mat = new THREE.MeshBasicMaterial({ map: WING_TEX, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, opacity: 0.9 });
    for (const sx of [1, -1]) for (const up of [1, 0]) {
      const pv = new THREE.Group(); pv.userData.sx = sx; g.add(pv);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(up ? 0.42 : 0.32, up ? 0.62 : 0.46), mat);
      w.position.set(sx * (up ? 0.2 : 0.15), up ? 0.22 : -0.1, 0); w.scale.x = -sx; w.rotation.z = sx * (up ? -0.35 : 0.9); pv.add(w);
    }
    return g;
  },
  pearls(r) {
    const g = r.attach('Spine', r.at('neck').add(V3(0, -0.035, 0.015)));
    const pearl = MAT.plain(0xfff6ee, { roughness: 0.25 }), geo = new THREE.SphereGeometry(0.013, 8, 6);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; mesh(geo, pearl, Math.sin(a) * 0.072, -Math.max(0, Math.cos(a)) * 0.03, Math.cos(a) * 0.062, g, { cast: false }); }
    mesh(new THREE.SphereGeometry(0.02, 10, 8), MAT.plain(0xffb3cf, { roughness: 0.25 }), 0, -0.05, 0.068, g, { cast: false });
    return g;
  },
  bow(r) {
    const g = r.attach('Head', r.at('Head').add(V3(0, 0.2, -0.16)));
    const pink = MAT.plain(0xf28ab2, { roughness: 0.6 });
    for (const sx of [1, -1]) { const loop = mesh(new THREE.ConeGeometry(0.075, 0.16, 10), pink, sx * 0.08, 0, 0, g); loop.rotation.z = sx * Math.PI / 2; loop.scale.z = 0.5; }
    for (const sx of [1, -1]) { const tail = mesh(boxGeo(0.04, 0.13, 0.012), pink, sx * 0.035, -0.08, 0, g); tail.rotation.z = sx * 0.3; }
    mesh(new THREE.SphereGeometry(0.035, 10, 8), MAT.plain(0xe0588e, { roughness: 0.6 }), 0, 0, 0.005, g);
    return g;
  },
  purse(r) {
    const g = r.attach('LeftHand', r.at('LeftHand'));
    const sh = new THREE.Shape(); sh.moveTo(0, -0.06); sh.bezierCurveTo(-0.075, -0.015, -0.07, 0.045, -0.035, 0.045); sh.bezierCurveTo(-0.012, 0.045, 0, 0.03, 0, 0.018);
    sh.bezierCurveTo(0, 0.03, 0.012, 0.045, 0.035, 0.045); sh.bezierCurveTo(0.07, 0.045, 0.075, -0.015, 0, -0.06);
    const heart = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), MAT.plain(0xe8452e, { roughness: 0.45 }), 0, -0.13, -0.015, g);
    heart.rotation.y = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.04, 0.005, 5, 14, Math.PI), MAT.gold, 0, -0.085, 0, g, { cast: false }).rotation.y = Math.PI / 2;
    return g;
  },
  // version 47: a flower crown, star clips at the sides of her hair, and a heart balloon on a string
  flowers(r) {
    const H = headOf(r), hr = H.r * 0.92;
    const g = r.attach('Head', H.at.clone().add(V3(0, 0, -hr * 0.1)));
    const cols = [0xfff6ea, 0xf6d24a, 0xf2b8a2, 0xc8a8ff, 0xff9fc4];
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * TAU, x = Math.cos(a) * hr * 1.05, z = Math.sin(a) * hr * 0.95;
      const fl = mesh(G_PETAL, MAT.plain(cols[i % cols.length], { roughness: 0.6, side: THREE.DoubleSide }), x, 0, z, g, { cast: false }); fl.scale.setScalar(hr * 0.5);
      fl.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(Math.cos(a), 0.9, Math.sin(a)).normalize());   // facing out and up, as a crown of flowers does
      mesh(G_BALL, MAT.plain(0xf0b030, { roughness: 0.5 }), x, hr * 0.06, z, g, { cast: false }).scale.setScalar(hr * 0.14);
      if (i % 2) mesh(G_BALL, MAT.leaf, Math.cos(a + 0.28) * hr * 1.08, -hr * 0.05, Math.sin(a + 0.28) * hr * 0.98, g, { cast: false }).scale.set(hr * 0.16, hr * 0.07, hr * 0.1);
    }
    return g;
  },
  tiara(r) {   // a gold band with five stars standing up from it, the middle one tallest (version 49: a style-star reward)
    const H = headOf(r), hr = H.r * 0.9;
    const g = r.attach('Head', H.at.clone().add(V3(0, -hr * 0.05, -hr * 0.05)));
    const gold = MAT.plain(0xf2c14e, { roughness: 0.3, metalness: 0.4 }), shine = MAT.plain(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.55, roughness: 0.3 });
    const band = mesh(new THREE.TorusGeometry(hr * 1.0, hr * 0.07, 6, 28, Math.PI * 1.15), gold, 0, 0, 0, g, { cast: false });
    band.rotation.set(Math.PI / 2, 0, -Math.PI * 0.075);   // (the arc centred on her front, +z)
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i - 2) * 0.42, s = i === 2 ? 0.5 : i % 2 ? 0.36 : 0.3;
      const st = mesh(STAR_GEO, shine, Math.cos(a) * hr * 1.0, hr * (0.18 + s * 0.45), Math.sin(a) * hr * 1.0, g, { cast: false });
      st.scale.setScalar(hr * s); st.rotation.y = -a + Math.PI / 2;
    }
    mesh(G_BALL, MAT.plain(0xe2557a, { roughness: 0.3 }), 0, hr * 0.05, hr * 1.05, g, { cast: false }).scale.setScalar(hr * 0.11);
    return g;
  },
  crystalCrown(r) {   // a silver band with seven glowing crystals in every colour, the middle one tallest (version 82: all eighteen gems)
    const H = headOf(r), hr = H.r * 0.9;
    const g = r.attach('Head', H.at.clone().add(V3(0, hr * 0.02, -hr * 0.14)));   // (just behind a gown's own tiara, its crystals rising above it)
    const band = mesh(new THREE.TorusGeometry(hr * 1.0, hr * 0.08, 6, 28, Math.PI * 1.2), MAT.plain(0xdfe6ee, { roughness: 0.25, metalness: 0.6 }), 0, 0, 0, g, { cast: false });
    band.rotation.set(Math.PI / 2, 0, -Math.PI * 0.1);
    const crystal = new THREE.OctahedronGeometry(1, 0); crystal.scale(0.5, 1.4, 0.5);
    [0xff8fb8, 0xffd27a, 0x9fe0a0, 0xc8a8ff, 0x8fd0ff, 0xffb86b, 0xff9fc4].forEach((c, i) => {
      const a = Math.PI / 2 + (i - 3) * 0.33, s = i === 3 ? 0.62 : 0.38 + (3 - Math.abs(i - 3)) * 0.06;
      const m = mesh(crystal, MAT.plain(c, { emissive: c, emissiveIntensity: 0.55, roughness: 0.2, transparent: true, opacity: 0.92 }), Math.cos(a) * hr, hr * (0.12 + s * 0.6), Math.sin(a) * hr, g, { cast: false });
      m.scale.setScalar(hr * s);
    });
    return g;
  },
  gemNecklace(r) {   // a gold chain with a gem of every colour at the front, the middle one biggest (version 57: the treasure hunt's reward)
    const g = r.attach('Spine', r.at('neck').add(V3(0, -0.035, 0.015)));
    const bead = new THREE.SphereGeometry(0.008, 6, 4), gem = new THREE.OctahedronGeometry(1, 0);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; mesh(bead, MAT.gold, Math.sin(a) * 0.072, -Math.max(0, Math.cos(a)) * 0.03, Math.cos(a) * 0.062, g, { cast: false }); }
    [0xe2557a, 0xf2a93a, 0xf6d24a, 0x58b377, 0x4fa3e0, 0x7a68d0, 0xff9fc4].forEach((c, i) => {
      const a = (i - 3) * 0.32, s = i === 3 ? 0.022 : 0.014;
      const m = mesh(gem, MAT.plain(c, { emissive: c, emissiveIntensity: 0.45, roughness: 0.2 }), Math.sin(a) * 0.074, -Math.cos(a) * 0.032 - (i === 3 ? 0.012 : 0), Math.cos(a) * 0.066, g, { cast: false });
      m.scale.set(s, s * 1.3, s);
    });
    return g;
  },
  locket(r) {   // a gold chain with a rose-gold heart at the front (version 63: the reward for helping every friend)
    const g = r.attach('Spine', r.at('neck').add(V3(0, -0.035, 0.015)));
    const bead = new THREE.SphereGeometry(0.008, 6, 4);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; mesh(bead, MAT.gold, Math.sin(a) * 0.072, -Math.max(0, Math.cos(a)) * 0.03, Math.cos(a) * 0.062, g, { cast: false }); }
    const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.2, -0.75, -1, -0.3, -1, 0.25); h.bezierCurveTo(-1, 0.75, -0.4, 1, 0, 0.55); h.bezierCurveTo(0.4, 1, 1, 0.75, 1, 0.25); h.bezierCurveTo(1, -0.3, 0.2, -0.75, 0, -1);
    const geo = new THREE.ExtrudeGeometry(h, { depth: 0.35, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2, curveSegments: 8 }); geo.center();
    const m = mesh(geo, MAT.plain(0xff6b9a, { emissive: 0xff6b9a, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.3 }), 0, -0.058, 0.072, g, { cast: false });
    m.scale.setScalar(0.032);
    return g;
  },
  compass(r) {   // a gold chain with a little golden compass, a red-and-white star for its needle (version 69: the explorer's reward)
    const g = r.attach('Spine', r.at('neck').add(V3(0, -0.035, 0.015)));
    const bead = new THREE.SphereGeometry(0.008, 6, 4);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; mesh(bead, MAT.gold, Math.sin(a) * 0.072, -Math.max(0, Math.cos(a)) * 0.03, Math.cos(a) * 0.062, g, { cast: false }); }
    const c = new THREE.Group(); c.position.set(0, -0.042, 0.082); c.rotation.x = -0.25; c.scale.setScalar(1.15); g.add(c);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), MAT.gold, 0, 0, 0, c, { cast: false }).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.013, 16), MAT.plain(0xfff6e0, { roughness: 0.4 }), 0, 0, 0.001, c, { cast: false }).rotation.x = Math.PI / 2;
    const needle = new THREE.ConeGeometry(0.006, 0.02, 4);
    mesh(needle, MAT.plain(0xd8473a, { roughness: 0.4 }), 0, 0.01, 0.009, c, { cast: false });
    mesh(needle, MAT.plain(0x4f8fd8, { roughness: 0.4 }), 0, -0.01, 0.009, c, { cast: false }).rotation.z = Math.PI;
    mesh(new THREE.SphereGeometry(0.005, 6, 4), MAT.gold, 0, 0.033, 0, c, { cast: false });
    return g;
  },
  clips(r) {
    const H = headOf(r), hr = H.r * 0.92;
    const g = r.attach('Head', H.at.clone().add(V3(0, -hr * 0.45, 0)));
    for (const sx of [-1, 1]) for (const [dy, s] of [[0, 1], [-hr * 0.35, 0.75]]) {
      const st = mesh(STAR_GEO, MAT.plain(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.45, roughness: 0.3 }), sx * hr * 1.12, dy, hr * 0.25, g, { cast: false });
      st.scale.setScalar(hr * 0.5 * s); st.rotation.y = sx * 1.2;
    }
    return g;
  },
  balloon(r) {
    const g = r.attach('LeftHand', r.at('LeftHand'));
    const string = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.62, 4), MAT.plain(0xffffff), 0, 0.31, 0, g, { cast: false });
    const sh = new THREE.Shape(); sh.moveTo(0, -0.06); sh.bezierCurveTo(-0.075, -0.015, -0.07, 0.045, -0.035, 0.045); sh.bezierCurveTo(-0.012, 0.045, 0, 0.03, 0, 0.018);
    sh.bezierCurveTo(0, 0.03, 0.012, 0.045, 0.035, 0.045); sh.bezierCurveTo(0.07, 0.045, 0.075, -0.015, 0, -0.06);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); geo.center();
    const ball = mesh(geo, MAT.plain(0xff5a8a, { roughness: 0.25, emissive: 0x401020, emissiveIntensity: 0.2 }), 0, 0.7, 0, g, { cast: false }); ball.scale.setScalar(2.3);
    g.userData.bob = (t) => { ball.position.x = Math.sin(t * 1.3) * 0.04; ball.rotation.z = Math.sin(t * 1.3) * 0.12; string.rotation.z = Math.sin(t * 1.3) * 0.04; };
    return g;
  },
};

// ---------- hair colour (version 34; black hair in 41) ----------
// A material that can dye the hair: the mask says where the hair is; the dye keeps each strand's own light and shade
// (the original brightness scales the new colour), and the rainbow runs in bands from the crown down. `lift` is the
// hair's usual brightness and how far the shade may go below and above it: black hair (Julia) is far darker than
// brown, so a dye needs a lower reference to come out as bright.
function hairDye(skin, maskUrl, lift = [0.03, 0.3, 1.8], base = '#5a3b22') {
  const mat = skin.material, tex = new THREE.TextureLoader().load(maskUrl); tex.flipY = false;   // the glTF texture's way up
  skin.geometry.computeBoundingBox(); const bb = skin.geometry.boundingBox;
  const U = { hairMask: { value: tex }, hairTint: { value: new THREE.Color() }, hairOn: { value: 0 }, hairRainbow: { value: 0 }, hairSpan: { value: new THREE.Vector2(bb.min.y, bb.max.y) },
    hairLift: { value: new THREE.Vector3(...lift) },
    // (version 142) straight hair: on or off, her own colour, and the head's middle and size (src/engine/straighthair.js)
    hairStraight: { value: 0 }, hairBase: { value: new THREE.Color(base) }, hairC: { value: new THREE.Vector3() }, hairR: { value: 0.15 } };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying float vHairY; varying vec3 vBindPos; attribute vec2 aStraight; varying vec2 vStraight; attribute vec4 aFabric; varying vec4 vFabric;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHairY = position.y; vBindPos = position; vStraight = aStraight; vFabric = aFabric;');
    sh.fragmentShader = 'uniform sampler2D hairMask; uniform float hairStraight; varying float vHairY; varying vec3 vBindPos; varying vec2 vStraight; varying vec4 vFabric;\n' + HAIR_GLSL +
      sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float fab = clamp(vFabric.a, 0.0, 1.0) * hairStraight, sw = vStraight.x * hairStraight * (1.0 - fab);
        if (sw > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, strandColour(vBindPos, 1.0 - vStraight.y), sw);
        float m = texture2D(hairMask, vMapUv).r * hairOn * (1.0 - fab);
        if (m > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, dyeHair(diffuseColor.rgb, vHairY), m);
        if (fab > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, vFabric.rgb, fab); }`);
  };
  mat.customProgramCacheKey = () => 'hair-dye';
  mat.needsUpdate = true;
  return U;
}
function setDye(U, key, list) {
  const [, c] = list.find((h) => h[0] === key) || list[0];
  U.hairOn.value = c ? 1 : 0; U.hairRainbow.value = c === 'rainbow' ? 1 : 0; if (typeof c === 'number') U.hairTint.value.setHex(c);
}

// ---------- a storybook character who dresses up ----------
// Every gown is its own model (loaded when first worn), each with a hair mask beside it for the dye
// (tools/models/hair_mask.py) and the sparkly things hung on its bones. Hair and things carry over when the gown
// changes. `material` makes the character's material from a texture; `onGown(rig)` runs when a gown arrives late.
function storyDresser(id, { material, onGown = null } = {}) {
  const D = DRESSERS[id], files = gownFiles(id), hairs = hairsFor(id), lift = D.lift || undefined, styles = stylesFor(id);
  const st = { hair: hairs[0][0], style: styles[0][0], wear: new Set() }, dyes = [], rigs = [], straights = [];
  const ensureAcc = (r, key) => {
    if (!r._acc) r._acc = {};
    if (!r._acc[key] && SPARKLE_MAKERS[key]) r._acc[key] = SPARKLE_MAKERS[key](r);
    return r._acc[key] || null;
  };
  const R = meshyOutfits(files, { height: D.height, armHang: D.armHang, stride: D.stride, material }, (r, k) => {
    const U = hairDye(r.skins[0], `assets/models/${files[k]}-hair.webp`, lift, D.hair[1]); dyes.push(U); setDye(U, st.hair, hairs);
    r._acc = {}; rigs.push(r);
    for (const key of st.wear) { const g = ensureAcc(r, key); if (g) g.visible = true; }
    if (styles.length > 1) { const S = straightHair(r, U, `assets/models/${files[k]}-hair.webp`, material || ((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.62 }))); straights.push(S); S.set(st.style === 'straight'); }
  });
  R.hair = R.hairHome = hairs[0][0]; R.hairs = hairs; R.wear = st.wear; R.files = files; R.dresser = id;
  R.setHair = (key) => { st.hair = R.hair = key; for (const U of dyes) setDye(U, key, hairs); };
  // (version 142) how her hair is done, whatever its colour: her own curls, or straight (src/engine/straighthair.js)
  R.style = R.styleHome = styles[0][0]; R.styles = styles;
  R.setStyle = (key) => { if (!styles.some((s) => s[0] === key)) key = styles[0][0]; st.style = R.style = key; for (const S of straights) S.set(key === 'straight'); };
  R.setAccessory = (key, on) => {
    if (on) st.wear.add(key); else st.wear.delete(key);
    for (const r of rigs) { const g = on ? ensureAcc(r, key) : (r._acc && r._acc[key]); if (g) g.visible = !!on; }
  };
  // put a gown on, fetching it first if nobody has worn it yet (until it arrives the old one stays on)
  R.wearGown = (k) => { R.setOutfit(k); if (!Models.has(files[k])) Models.load([files[k]]).then(() => { R.refresh(); if (onGown) onGown(R); }); };
  // the fairy wings flutter and the balloon bobs
  const pose = R.meshyPose;
  R.meshyPose = (agent, v, dt) => {
    pose(agent, v, dt);
    if (!st.wear.size) return;
    const t = performance.now() / 1000;
    const r = R.outfits[R.shown]; if (!r || !r._acc) return;
    if (st.wear.has('wings') && r._acc.wings) { const f = v === 'walk' || v === 'dance' ? 14 : 4; for (const w of r._acc.wings.children) w.rotation.y = w.userData.sx * (0.35 + Math.sin(t * f) * 0.3); }
    if (st.wear.has('balloon') && r._acc.balloon && r._acc.balloon.userData.bob) r._acc.balloon.userData.bob(t);
  };
  return R;
}
// two things for the same place are not worn together (the purse and the balloon both go in the left hand)
// things to hold, made in Meshy (version 61): every SPARKLES entry with a `model` and `hold` gets a maker that hangs a
// copy of the model on that hand (and `hold.glow` puts a glowing light inside it, version 70)
for (const sp of SPARKLES) if (sp.model && sp.hold && !SPARKLE_MAKERS[sp.key]) SPARKLE_MAKERS[sp.key] = (r) => {
  const h = sp.hold, g = r.attach(h.bone, r.at(h.bone)), p = sourcedProp(sp.model, h.height);
  if (p) { p.position.set(...h.at); p.rotation.set(...h.rot); p.traverse((o) => { if (o.isMesh) o.castShadow = false; }); g.add(p); }
  if (p && h.glow) {   // (version 70) a light inside it, as the lantern's candle: [x, y, z] from where it is held, colour, size
    const [x, y, z, c, s] = h.glow, m = mesh(new THREE.SphereGeometry(1, 10, 8), MAT.plain(c, { emissive: c, emissiveIntensity: 2.2, roughness: 0.4 }), h.at[0] + x, h.at[1] + y, h.at[2] + z, g, { cast: false }); m.scale.setScalar(s); m.userData.noAO = true;
  }
  return g;
};
const sparkleClash = (key) => { const w = SPARKLES.find((s) => s.key === key); return w ? SPARKLES.filter((s) => s.where === w.where && s.key !== key).map((s) => s.key) : []; };

export { SPARKLE_MAKERS, WING_TEX, hairDye, setDye, sparkleClash, storyDresser };
