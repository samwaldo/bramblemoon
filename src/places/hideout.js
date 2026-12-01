// Moth's hideout (version 40): the loft of the old sawmill on the west side of the village square, where Moth, the
// young witch, lives with her black cat. Not scary: a cosy, ramshackle den patched together from whatever came to hand,
// in the spirit of a storybook street kid's rooftop hideaway (Sam's brief: "like Aladdin's little hideout"). Outside,
// a little balcony over the mill's door with a patched canopy, a ladder, a crescent-moon sign, a washing line and the
// cat on a crate by the door. Inside, weathered planks, draped fabrics, rugs and floor cushions, a nest of a bed under a cloth
// canopy, books and jars of fireflies, a small cauldron, a telescope, and a big broken window that looks out at the
// castle: by day under a pale teal sky, at dusk in amber, at night under the moon. Built in code from the palette.
import * as THREE from 'three';
import { TAU, V3, faceTo, mulberry32 } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { HIDEOUT_LINES } from '../content/lines.js';
import { Batch, G, boxGeo, cylGeo, mesh, taperTube } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX, canvasTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { VILLAGE } from './village.js';
import { groundDisc, rooftops, starField, treeClumps } from '../engine/backdrops.js';

// What this file takes from the rest of the game until those parts are modules of their own (see ballroom.js).
let FX, Glow, HIT_MAT, LIGHTS, View, addProp, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, Glow, HIT_MAT, LIGHTS, View, addProp, onTick, pickLine, sayLine, spot } = k); }

// The loft is HO.W wide (x) and HO.D deep (z), floor at y = 0, centred on its plot. The big window is in the back
// (north) wall; friends come up through a hatch in the floor near the front.
const HO = { W: 12, D: 9, H: 3.0 };
const WIN = { x: 0.4, w: 4.2, y0: 0.6, y1: 2.75 };   // the window opening in the north wall
const HATCH = { x: 3.6, z: 3.0 };

const HIDEOUT = definePlace({
  id: 'hideout', name: "Moth's Hideout", parent: 'village', floor: 0, key: 'n',
  // lamplight and the light from the big window: soft cream with cool teal shadows, the same at any time of day
  light: { sun: 0xfff0d8, sunI: 1.0, sky: 0xd2ecea, ground: 0x4a3a34, hemiI: 0.92, amb: 0.26, exposure: 1.08, fog: 0x2a4a5a, env: 0.1,
    top: '#2f5a6a', bot: '#c8865a', lift: [0.0, 0.02, 0.03], gain: [1.03, 1.0, 0.98], sat: 1.08, con: 1.04, vig: 0.4, bl: 0.5, bt: 0.95 },
  button: { icon: 'moon', label: 'Hideout', go: "Go up to Moth's hideout", back: 'Go back down to the village' },
  // a slow, dreamy tune: a music box over a soft pad, in a minor key
  music: { bpm: 84, per: 8, root: 57, prog: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 10, 14]], lead: 'harp', arp: 'box', dens: 0.32 },
  narration: HIDEOUT_LINES.narrator,
  // in the village: the step in front of the old sawmill's door
  entrance: (x, z) => {
    const m = VILLAGE.sawmill; if (!m) return false;
    const [lx, lz] = m.local(x, z); return Math.abs(lx - m.door) < 1.3 && lz > m.front - 0.3 && lz < m.front + 1.7;
  },
  overlay(mat) {
    const m = VILLAGE.sawmill;
    if (m) {
      const step = new THREE.PlaneGeometry(2.4, 1.8); step.rotateX(-Math.PI / 2);
      const s = mesh(step, mat, 0, 0.08, 0, VILLAGE.group, { cast: false, receive: false }); s.position.copy(m.at(m.door, 0.08, m.front + 0.7)); s.rotation.y = m.ry; s.renderOrder = 3;
    }
    const fl = new THREE.PlaneGeometry(HO.W, HO.D); fl.rotateX(-Math.PI / 2);
    mesh(fl, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = HIDEOUT_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildHideout(); dressMill(); },
});
HIDEOUT.camera = { home: [HIDEOUT.x, 0.4, 0.3], zoom: 0.55, min: 13, max: 34, bounds: [HIDEOUT.x - 7, HIDEOUT.x + 7, -5.5, 5.5] };
HIDEOUT.labelAt = [HIDEOUT.x, 4.2, -4.4];
const HP = (lx, y, lz) => V3(HIDEOUT.x + lx, y, lz);

// ---------- the palette, and a few things built twice (inside and out) ----------
const COL = { teal: 0x2f8f8f, deep: 0x1f3a5c, amber: 0xf2a93a, cream: 0xfff3d6, violet: 0x7a68d0, rose: 0xee7fa8, red: 0xc8402e, moon: 0xffe39a };
const cloth = (c) => MAT.cloth(c);
const glowMat = (c, k = 0.9) => MAT.plain(c, { emissive: c, emissiveIntensity: k, roughness: 0.6 });
// cloth with patches sewn on and a few stars: the canopy outside and the drapes inside
const patchTex = (base, patches) => canvasTex(256, 256, (c, w) => {
  c.fillStyle = base; c.fillRect(0, 0, w, w); const r = mulberry32(base.length * 977 + patches.length);
  for (let i = 0; i < 7; i++) {
    const x = r() * w * 0.8, y = r() * w * 0.8, s = 30 + r() * 50; c.fillStyle = patches[i % patches.length]; c.fillRect(x, y, s, s * (0.7 + r() * 0.5));
    c.strokeStyle = 'rgba(255,243,214,0.75)'; c.setLineDash([5, 5]); c.lineWidth = 2; c.strokeRect(x + 3, y + 3, s - 6, s * (0.7 + r() * 0.5) - 6); c.setLineDash([]);
  }
  c.fillStyle = '#ffe39a'; for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * w; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr = k % 2 ? 3 : 7; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); }
}, { repeat: false });

// Moth's black cat, sitting up, facing +z, about 0.7 tall. Returns the group, with its head and tail to move.
function blackCat() {
  const g = new THREE.Group(), fur = MAT.plain(0x1e1b26, { roughness: 0.75 }), eye = new THREE.MeshBasicMaterial({ color: 0xffb030 });
  const part = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const o = mesh(geo, m, x, y, z, parent); o.scale.set(sx, sy, sz); return o; };
  part(G.sph, fur, 0, 0.2, -0.05, 0.2, 0.22, 0.27);            // body
  part(G.sph, fur, 0, 0.3, 0.08, 0.15, 0.2, 0.15);             // chest
  for (const sx of [-1, 1]) part(G.sphLo, fur, sx * 0.07, 0.035, 0.17, 0.05, 0.035, 0.07);   // front paws
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.1); g.add(head);
  part(G.sph, fur, 0, 0, 0, 0.14, 0.125, 0.13, head);
  for (const sx of [-1, 1]) { const ear = part(new THREE.ConeGeometry(0.055, 0.12, 4), fur, sx * 0.075, 0.12, -0.01, 1, 1, 1, head); ear.rotation.z = -sx * 0.25; }
  for (const sx of [-1, 1]) part(G.sphLo, eye, sx * 0.05, 0.015, 0.115, 0.026, 0.03, 0.012, head);
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.26); g.add(tail);
  const curve = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(0.12, 0.0, -0.08), V3(0.26, 0.02, 0.04), V3(0.24, 0.05, 0.2)]);
  mesh(taperTube(curve, 16, 6, 0.04, 0.025), fur, 0, 0, 0, tail);
  g.userData.head = head; g.userData.tail = tail;
  return g;
}

// a band of cloth hanging in a swag between two points (w tall), for drapes along the walls
function swag(p0, p1, sag, w, mat, parent) {
  const geo = new THREE.PlaneGeometry(1, w, 16, 1), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) + 0.5, y = pos.getY(i), dip = Math.sin(t * Math.PI) * sag * (y > 0 ? 1 : 1.2);
    pos.setXYZ(i, p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t + y - w / 2 - dip, p0.z + (p1.z - p0.z) * t);
  }
  geo.computeVertexNormals();
  return mesh(geo, mat, 0, 0, 0, parent, { cast: false });
}

// ---------- the window's view: the castle across the fields, painted, for day, dusk and night ----------
function viewTex(kind) {
  return canvasTex(1024, 640, (c, w, h) => {
    const night = kind === 'night', dusk = kind === 'dusk';
    const sky = c.createLinearGradient(0, 0, 0, h);
    if (night) { sky.addColorStop(0, '#163c48'); sky.addColorStop(1, '#2f6870'); }
    else if (dusk) { sky.addColorStop(0, '#5b6aa8'); sky.addColorStop(0.55, '#ee9a6a'); sky.addColorStop(1, '#f6cf8a'); }
    else { sky.addColorStop(0, '#8fd0d6'); sky.addColorStop(1, '#e8f4e6'); }
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const r = mulberry32(42);
    if (night) {
      c.fillStyle = '#fff6d8'; for (let i = 0; i < 90; i++) { c.globalAlpha = 0.4 + r() * 0.6; c.fillRect(r() * w, r() * h * 0.6, 2 + r() * 2, 2 + r() * 2); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,240,200,0.18)'; c.beginPath(); c.arc(w * 0.78, h * 0.24, 96, 0, TAU); c.fill();
      c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(w * 0.78, h * 0.24, 62, 0, TAU); c.fill();
    } else {
      c.fillStyle = dusk ? '#ffd08a' : '#fff6d0'; c.beginPath(); c.arc(w * 0.8, h * (dusk ? 0.6 : 0.2), dusk ? 50 : 40, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y, s] of [[0.15, 0.18, 1], [0.42, 0.1, 0.8], [0.6, 0.26, 0.7]]) { for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(w * x + k * 34 * s, h * y + (k % 2) * -14 * s, 30 * s, 0, TAU); c.fill(); } }
    }
    // far hills, then the castle on its hill
    c.fillStyle = night ? '#1f4a52' : dusk ? '#8a6f8f' : '#9cc8b8';
    c.beginPath(); c.moveTo(0, h * 0.72); for (let x = 0; x <= w; x += 32) c.lineTo(x, h * 0.66 + Math.sin(x * 0.008) * 26 + Math.sin(x * 0.023) * 10); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    const wall = night ? '#2a5a64' : dusk ? '#b68a8a' : '#efe3cc', roof = night ? '#7a5a8a' : dusk ? '#c66a7a' : '#ee7fa8', roof2 = night ? '#2d5e78' : '#4f8fe0';
    const cx = w * 0.42, base = h * 0.66;
    const tower = (x, tw, th, rc) => {
      c.fillStyle = wall; c.fillRect(x - tw / 2, base - th, tw, th);
      c.fillStyle = rc; c.beginPath(); c.moveTo(x - tw / 2 - 8, base - th); c.lineTo(x, base - th - tw * 1.5); c.lineTo(x + tw / 2 + 8, base - th); c.fill();
      c.strokeStyle = night ? '#0b221c' : '#042020'; c.lineWidth = 3; c.strokeRect(x - tw / 2, base - th, tw, th);
      c.fillStyle = night ? '#ffc46b' : '#3a5a60'; c.fillRect(x - 5, base - th * 0.7, 10, 16);
    };
    c.fillStyle = wall; c.fillRect(cx - 170, base - 90, 340, 90); c.strokeStyle = '#042020'; c.lineWidth = 3; c.strokeRect(cx - 170, base - 90, 340, 90);
    for (let x = cx - 170; x < cx + 170; x += 26) { c.fillStyle = wall; c.fillRect(x, base - 104, 16, 16); }
    tower(cx - 170, 54, 150, roof2); tower(cx + 170, 54, 150, roof2); tower(cx - 70, 46, 190, roof); tower(cx + 70, 46, 190, roof); tower(cx, 70, 250, roof);
    c.fillStyle = night ? '#ffc46b' : '#3a5a60'; for (const x of [-120, -30, 30, 120]) c.fillRect(cx + x - 6, base - 60, 12, 20);
    c.fillStyle = '#e8452e'; c.beginPath(); c.moveTo(cx, base - 355); c.lineTo(cx + 34, base - 345); c.lineTo(cx, base - 335); c.fill();
    // the village roofs below the window, with lit windows at night
    c.fillStyle = night ? '#173a40' : dusk ? '#7a5468' : '#5a8f86';
    for (let x = -20; x < w; x += 150) { const rh = 40 + r() * 40, rw = 120 + r() * 40; c.beginPath(); c.moveTo(x, h); c.lineTo(x, h - rh); c.lineTo(x + rw / 2, h - rh - 50); c.lineTo(x + rw, h - rh); c.lineTo(x + rw, h); c.fill(); if (night) { c.fillStyle = '#ffb050'; c.fillRect(x + rw * 0.4, h - rh + 14, 14, 16); c.fillStyle = '#173a40'; } }
  }, { repeat: false });
}

function buildHideout() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; HIDEOUT.group = g;
  const X = HIDEOUT.x, hw = HO.W / 2, hd = HO.D / 2, H = HO.H, r = mulberry32(4040);
  const b = new Batch(); b.push(X, 0, 0);
  const plaster = std({ color: 0xf1e2c4, roughness: 0.95 }), boards = std({ map: TEX.planks, color: 0xe8d4b6, roughness: 0.95 }), beam = std({ color: 0x6a5546, roughness: 0.9 });
  const lath = std({ color: 0xb08a62, roughness: 1 });
  const teal = cloth(COL.teal), deep = cloth(COL.deep), amber = cloth(COL.amber), cream = cloth(COL.cream), violet = cloth(COL.violet), rose = cloth(COL.rose);

  // ---- (version 135) outside: the hideout is up in the old sawmill's loft, so below it the mill's weathered walls drop to
  // the village green, and round it the village's rooftops, chimneys and trees, under a deep evening sky with stars ----
  { const yG = -4.2, plank = MAT.plain(0x8a6a52, { roughness: 0.95 });
    b.add(boxGeo(HO.W + 0.9, 3.4, HO.D + 0.9), plank, 0, yG + 1.7 - 0.2, 0);
    for (let k = -3; k <= 3; k++) b.add(boxGeo(0.3, 3.4, HO.D + 1.0), MAT.woodDark || MAT.wood, k * 1.9, yG + 1.5, 0);
    groundDisc(b, 0, yG, 0, 34, 0x7fae86);
    for (let k = 0; k < 9; k++) b.add(boxGeo(1.3, 0.06, 0.9), MAT.cobble || MAT.stone, 1.2 + (k % 2) * 0.3, yG + 0.03 + (k % 3) * 0.003, HO.D / 2 + 1.4 + k * 1.05);
    const clear = (x, z) => Math.abs(x) < HO.W / 2 + 3 && Math.abs(z) < HO.D / 2 + 3;
    rooftops(b, 0, 0, yG, { n: 14, r0: 10, r1: 22, seed: 40, skip: clear });
    treeClumps(b, 0, 0, yG, { n: 16, r0: 9, r1: 24, seed: 41, skip: clear });
    starField(g, X, 0, { n: 160, r: 50, y0: 5, y1: 30, seed: 42 }); }

  // ---- the floor: old boards, a few gaps between them, two rugs ----
  b.add(boxGeo(HO.W, 0.1, HO.D), MAT.planks, 0, -0.05, 0);
  b.add(boxGeo(HO.W + 1.0, 0.8, HO.D + 1.0), beam, 0, -0.5, 0);
  for (let i = 0; i < 9; i++) b.add(boxGeo(0.04, 0.012, 1 + r() * 2.5), MAT.soot, -hw + 0.8 + r() * (HO.W - 1.6), 0.002, -hd + 1 + r() * (HO.D - 3));
  const rugTex = canvasTex(256, 256, (c, w) => {
    const m = w / 2; for (const [rr, col] of [[1, '#1f3a5c'], [0.88, '#f2a93a'], [0.78, '#2f8f8f'], [0.56, '#fff3d6'], [0.46, '#7a68d0'], [0.22, '#f2a93a']]) { c.fillStyle = col; c.beginPath(); c.arc(m, m, m * rr, 0, TAU); c.fill(); }
    c.fillStyle = '#ffe39a'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; c.beginPath(); c.arc(m + Math.cos(a) * m * 0.67, m + Math.sin(a) * m * 0.67, 7, 0, TAU); c.fill(); }
  }, { repeat: false });
  const stripeTex = canvasTex(256, 128, (c, w, h) => { const cols = ['#c8402e', '#fff3d6', '#2f8f8f', '#f2a93a', '#1f3a5c', '#fff3d6', '#ee7fa8']; for (let i = 0; i < 14; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(i * w / 14, 0, w / 14 + 1, h); } }, { repeat: false });
  const rug1 = mesh(new THREE.CircleGeometry(1.9, 40), std({ map: rugTex, roughness: 1 }), X - 0.6, 0.014, 0.7, g, { cast: false }); rug1.rotation.x = -Math.PI / 2;
  const rug2 = mesh(new THREE.PlaneGeometry(3.6, 2.0), std({ map: stripeTex, roughness: 1 }), X - 3.4, 0.011, -0.6, g, { cast: false }); rug2.rotation.set(-Math.PI / 2, 0, 0.25);

  // ---- the walls: worn cream plaster between old timbers, boards along the bottom, the plaster fallen off here and there
  // to show the laths, and a few boards patched in other colours; each sinks when it is between the camera and the room ----
  const wall = (n, x, z, len, ry, win = null) => {
    const grp = new THREE.Group(); grp.position.set(X + x, 0, z); g.add(grp);
    const wb = new Batch(); wb.push(0, 0, 0, ry);
    const seg = (a0, a1, y0 = 0, y1 = H) => {
      const L = a1 - a0; if (L < 0.01 || y1 <= y0) return;
      wb.add(boxGeo(L, y1 - y0, 0.3), plaster, (a0 + a1) / 2, (y0 + y1) / 2, 0);
      if (y0 < 0.9) wb.add(boxGeo(L + 0.02, Math.min(0.9, y1 + 0.01) - y0, 0.36), boards, (a0 + a1) / 2, (y0 + Math.min(0.9, y1 + 0.01)) / 2, 0);
    };
    if (win) { seg(-len / 2, win.x - win.w / 2); seg(win.x + win.w / 2, len / 2); seg(win.x - win.w / 2, win.x + win.w / 2, 0, win.y0); seg(win.x - win.w / 2, win.x + win.w / 2, win.y1, H); }
    else seg(-len / 2, len / 2);
    for (let t = -len / 2; t <= len / 2 + 1e-6; t += len / Math.round(len / 2.4)) wb.add(boxGeo(0.26, H + 0.1, 0.38), beam, Math.max(-len / 2 + 0.12, Math.min(len / 2 - 0.12, t)), H / 2, 0);
    wb.add(boxGeo(len + 0.03, 0.22, 0.4), beam, 0, H - 0.05, 0);
    for (let i = 0; i < 2; i++) {   // where the plaster has fallen off
      const px = -len / 2 + 1.2 + r() * (len - 2.4), py = 1.4 + r() * 1.0; if (win && Math.abs(px - win.x) < win.w / 2 + 0.8) continue;
      wb.add(boxGeo(0.7, 0.45, 0.04), lath, px, py, 0.15); for (let k = 0; k < 4; k++) wb.add(boxGeo(0.66, 0.04, 0.03), beam, px, py - 0.16 + k * 0.11, 0.17);
    }
    for (let i = 0; i < 2; i++) { const px = -len / 2 + 1 + r() * (len - 2), py = 0.25 + r() * 0.4; if (win && Math.abs(px - win.x) < win.w / 2 + 0.6) continue; wb.add(boxGeo(0.9 + r() * 0.5, 0.2, 0.06), [cloth(COL.teal), cloth(COL.amber), cloth(COL.rose)][i % 3], px, py, 0.17 + i * 0.008, 0, 0, (r() - 0.5) * 0.3); }
    wb.pop(); wb.build(grp);
    const w = { group: grp, n, k: 1, deco: [] }; HIDEOUT.walls.push(w); return w;
  };
  const wN = wall(V3(0, 0, -1), 0, -hd - 0.15, HO.W + 0.6, 0, WIN), wS = wall(V3(0, 0, 1), 0, hd + 0.15, HO.W + 0.6, 0);
  const wW = wall(V3(-1, 0, 0), -hw - 0.15, 0, HO.D, Math.PI / 2), wE = wall(V3(1, 0, 0), hw + 0.15, 0, HO.D, Math.PI / 2);
  g.updateMatrixWorld(true);
  const hang = (w, o) => { w.group.add(o); o.position.x -= w.group.position.x; o.position.z -= w.group.position.z; w.deco.push(o); return o; };

  // ---- the big window: an opening with a broken frame, one shutter hanging askew, curtains tied back, and the view ----
  const vg = new THREE.Group(); g.add(vg);
  const views = { day: viewTex('day'), dusk: viewTex('dusk'), night: viewTex('night') };
  const viewMat = new THREE.MeshBasicMaterial({ map: views.day }); viewMat.userData.noAO = true;
  const view = mesh(new THREE.PlaneGeometry(WIN.w + 0.8, (WIN.y1 - WIN.y0) + 0.5), viewMat, X + WIN.x, (WIN.y0 + WIN.y1) / 2 + 0.1, -hd - 0.42, vg, { cast: false, receive: false });
  view.userData.noAO = true; hang(wN, view);
  const fr = new Batch(); fr.push(X + WIN.x, 0, -hd + 0.02);
  fr.add(boxGeo(WIN.w + 0.4, 0.16, 0.4), beam, 0, WIN.y0 - 0.02, 0.05); fr.add(boxGeo(WIN.w + 0.3, 0.18, 0.34), beam, 0, WIN.y1 + 0.04, 0);
  for (const sx of [-1, 1]) fr.add(boxGeo(0.16, WIN.y1 - WIN.y0 + 0.2, 0.34), beam, sx * (WIN.w / 2 + 0.05), (WIN.y0 + WIN.y1) / 2, 0);
  fr.add(boxGeo(0.08, WIN.y1 - WIN.y0, 0.1), beam, -0.4, (WIN.y0 + WIN.y1) / 2, -0.05, 0, 0, 0.06);   // the one bar of the window left standing
  fr.add(boxGeo(1.4, 1.6, 0.06), std({ color: 0x6f8794, roughness: 0.9 }), WIN.w / 2 + 0.5, 1.55, 0.3, 0, -0.9, 0.12);   // the shutter, off one hinge
  for (const [sx, m] of [[-1, teal], [1, amber]]) { fr.add(boxGeo(0.5, 2.5, 0.08), m, sx * (WIN.w / 2 - 0.05), 1.55, 0.25, 0, 0, sx * 0.08); fr.add(G.sphLo, m, sx * (WIN.w / 2 - 0.12), 1.3, 0.28, 0, 0, 0, 0.28, 0.12, 0.12); }
  fr.add(G.cylLo, MAT.iron, 0, WIN.y1 + 0.3, 0.25, 0, 0, Math.PI / 2, 0.025, WIN.w + 1.2, 0.025);   // the curtain rail
  fr.pop();
  { const frg = new THREE.Group(); g.add(frg); fr.build(frg); hang(wN, frg); }
  // the window seat, piled with cushions
  b.add(boxGeo(WIN.w + 0.2, 0.45, 0.8), MAT.wood, WIN.x, 0.225, -hd + 0.55);
  b.add(boxGeo(WIN.w, 0.12, 0.72), cream, WIN.x, 0.5, -hd + 0.55);
  [[teal, -1.2], [rose, -0.5], [violet, 0.9], [amber, 1.4]].forEach(([m, dx], i) => b.add(boxGeo(0.5, 0.36, 0.18), m, WIN.x + dx, 0.72, -hd + 0.28, -0.2, (i - 1.5) * 0.15, 0));
  for (const dx of [-1.85, 1.85]) { b.add(cylGeo(0.16, 0.12, 0.26, 10), MAT.plain(0xc8703c), WIN.x + dx, WIN.y0 + 0.13, -hd + 0.15); for (let k = 0; k < 5; k++) b.add(G.sphLo, MAT.leaf, WIN.x + dx + (r() - 0.5) * 0.2, WIN.y0 + 0.36 + r() * 0.2, -hd + 0.15 + (r() - 0.5) * 0.2, 0, 0, 0, 0.12, 0.1, 0.12); }
  HIDEOUT.posts.push([X + WIN.x - 1.0, -hd + 0.55, 0.75], [X + WIN.x + 1.0, -hd + 0.55, 0.75]);

  // ---- drapes along the back walls, and a string of little lights under them ----
  const drapeA = std({ map: patchTex('#2f8f8f', ['#f2a93a', '#1f3a5c', '#ee7fa8']), roughness: 1, side: THREE.DoubleSide });
  const drapeB = std({ map: patchTex('#7a68d0', ['#f2a93a', '#2f8f8f', '#fff3d6']), roughness: 1, side: THREE.DoubleSide });
  const drapeC = std({ map: patchTex('#c8402e', ['#f2a93a', '#fff3d6', '#1f3a5c']), roughness: 1, side: THREE.DoubleSide });
  [[-hw, -2.2, drapeA], [-2.2, WIN.x - WIN.w / 2 - 0.2, drapeB], [WIN.x + WIN.w / 2 + 0.2, hw, drapeC]].forEach(([x0, x1, m]) => hang(wN, swag(HP(x0 + 0.1, H - 0.05, -hd + 0.2), HP(x1 - 0.1, H - 0.05, -hd + 0.2), 0.45, 0.55, m, g)));
  [[-hd, -1.0, drapeC], [-1.0, hd, drapeA]].forEach(([z0, z1, m]) => hang(wW, swag(HP(-hw + 0.2, H - 0.05, z0 + 0.1), HP(-hw + 0.2, H - 0.05, z1 - 0.1), 0.4, 0.55, m, g)));
  const bulbs = [0xffe39a, 0xf2a93a, 0xee7fa8, 0x9fe6ff];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22, x = -hw + 0.3 + t * (HO.W - 0.6), y = H - 0.75 - Math.sin((t * 3 % 1) * Math.PI) * 0.3;
    if (x > WIN.x - WIN.w / 2 - 0.1 && x < WIN.x + WIN.w / 2 + 0.1) continue;
    hang(wN, mesh(G.sphLo, glowMat(bulbs[i % 4], 1.2), X + x, y, -hd + 0.24, g, { cast: false })).scale.setScalar(0.05);
  }
  for (const x of [-4.2, 3.6]) Glow.add(HP(x, H - 0.85, -hd + 0.3), 0xffd08a, 1.2, 0.35);

  // ---- Moth's bed in the west corner: a mattress on old pallets, a heap of cushions, a patchwork quilt, under a
  // canopy of cloth hung from the wall ----
  const bedX = -hw + 1.15, bedZ = -2.7;
  b.push(bedX, 0, bedZ);
  b.add(boxGeo(2.0, 0.24, 1.25), MAT.wood, 0, 0.12, 0); for (const dz of [-0.4, 0, 0.4]) b.add(boxGeo(1.98, 0.04, 0.12), MAT.soot, 0, 0.1, dz + 0.2);
  b.add(boxGeo(1.95, 0.22, 1.2), cream, 0, 0.35, 0);
  b.add(boxGeo(1.4, 0.07, 1.24), std({ map: patchTex('#1f3a5c', ['#2f8f8f', '#f2a93a', '#7a68d0']), roughness: 1 }), 0.25, 0.49, 0);
  [[teal, -0.72, -0.3], [amber, -0.75, 0.25], [rose, -0.55, 0.0], [violet, -0.8, -0.05]].forEach(([m, dx, dz], i) => b.add(boxGeo(0.42, 0.3, 0.4), m, dx, 0.6 + (i > 1 ? 0.1 : 0), dz, 0.2, i * 0.4, 0.1));
  b.pop();
  // the canopy: two cloth panels sloping from the wall to a pole, and a pole at each end
  const canM = std({ map: patchTex('#2f8f8f', ['#7a68d0', '#f2a93a', '#fff3d6']), roughness: 1, side: THREE.DoubleSide });
  b.add(boxGeo(1.5, 0.03, 2.6), canM, bedX - 0.05, 2.15, bedZ, 0, 0, -0.55);
  for (const dz of [-1.25, 1.25]) b.add(G.cylLo, MAT.woodDark, bedX + 0.6, 0.9, bedZ + dz, 0, 0, 0, 0.035, 1.8, 0.035);
  hang(wW, swag(HP(bedX + 0.62, 1.8, bedZ - 1.25), HP(bedX + 0.62, 1.8, bedZ + 1.25), 0.25, 0.4, drapeB, g));
  HIDEOUT.posts.push([X + bedX, bedZ, 1.2]);
  // her paper lantern, and a basket with the cat curled up in it at the bed's foot
  const lantern = (x, y, z, col) => { b.add(G.sph, glowMat(col, 0.8), x, y, z, 0, 0, 0, 0.22, 0.28, 0.22); b.add(G.cylLo, MAT.iron, x, y + 0.5, z, 0, 0, 0, 0.012, 0.75, 0.012); Glow.add(HP(x, y, z), 0xffc070, 1.1, 0.5); };
  lantern(bedX + 1.5, 2.25, bedZ + 1.4, COL.amber);
  const basketX = -hw + 1.0, basketZ = -0.4;
  b.add(cylGeo(0.42, 0.34, 0.26, 14), MAT.plain(0xc89a5a, { roughness: 1 }), basketX, 0.13, basketZ); b.add(cylGeo(0.36, 0.36, 0.06, 14), rose, basketX, 0.24, basketZ);
  const cat = blackCat(); cat.position.set(X + basketX, 0.22, basketZ); cat.rotation.y = 0.9; g.add(cat);
  HIDEOUT.posts.push([X + basketX, basketZ, 0.5]);

  // ---- the low table (an old crate) on the round rug, with a candle in a jar, a teacup and a book; floor cushions ----
  const tx = -0.6, tz = 0.7;
  b.add(boxGeo(1.1, 0.42, 0.8), MAT.woodPale, tx, 0.21, tz); for (const dy of [0.1, 0.32]) b.add(boxGeo(1.12, 0.03, 0.82), beam, tx, dy, tz);
  b.add(cylGeo(0.08, 0.08, 0.16, 10), glowMat(0xffd08a, 1.0), tx + 0.25, 0.5, tz - 0.1); Glow.add(HP(tx + 0.25, 0.58, tz - 0.1), 0xffc070, 0.7, 0.55);
  b.add(cylGeo(0.07, 0.055, 0.08, 10), cream, tx - 0.2, 0.46, tz + 0.15); b.add(boxGeo(0.36, 0.06, 0.26), deep, tx - 0.15, 0.45, tz - 0.12, 0, 0.3, 0);
  const CUSH = [[tx - 1.05, tz + 0.1, teal], [tx + 1.05, tz + 0.2, amber], [tx, tz + 1.05, violet]];
  for (const [cx, cz, m] of CUSH) b.add(cylGeo(0.4, 0.42, 0.2, 12), m, cx, 0.1, cz);
  HIDEOUT.posts.push([X + tx, tz, 0.7]);

  // ---- the east wall: shelves of planks on bricks, books, jars of fireflies; a small cauldron in the corner ----
  const sx = hw - 0.45;
  for (const y of [0.5, 1.1, 1.7]) { b.add(boxGeo(0.5, 0.06, 3.2), MAT.woodPale, sx, y, -0.4); for (const dz of [-1.5, 0.7]) b.add(boxGeo(0.4, 0.5, 0.24), MAT.brick, sx, y - 0.28, -0.4 + dz); }
  const jarHits = [];
  for (const [y, z0] of [[0.53, -1.8], [1.13, -1.8], [1.73, -1.8]]) {
    let z = z0;
    while (z < 1.0) {
      if (r() < 0.55) { const h = 0.28 + r() * 0.12, t = 0.06 + r() * 0.06; b.add(boxGeo(0.3, h, t), [deep, cloth(COL.red), teal, amber, violet, cream][Math.floor(r() * 6)], sx, y + h / 2, z + t / 2, 0, 0, (r() - 0.5) * 0.2); z += t + 0.02; }
      else { const c = [0xc8ff6a, 0x9fe6ff, 0xffd08a, 0xee7fa8][Math.floor(r() * 4)]; b.add(cylGeo(0.09, 0.1, 0.24, 10), glowMat(c, 0.7), sx, y + 0.12, z + 0.1); jarHits.push(HP(sx, y + 0.15, z + 0.1)); z += 0.24; }
    }
  }
  Glow.add(HP(sx - 0.1, 1.3, -0.6), 0xc8ff6a, 1.0, 0.3);
  for (let i = 0; i < 4; i++) b.add(boxGeo(0.34, 0.07, 0.26), [deep, teal, amber, violet][i], hw - 1.2, 0.035 + i * 0.07, 2.2, 0, r() * 0.6, 0);   // a stack of books on the floor
  for (let z = -1.8; z <= 1.0; z += 0.9) HIDEOUT.posts.push([X + sx, z, 0.45]);
  // the cauldron: three stones, a little fire, a pot of something that bubbles
  const kx = hw - 1.2, kz = -hd + 1.1;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.add(G.sphLo, MAT.stone, kx + Math.cos(a) * 0.36, 0.1, kz + Math.sin(a) * 0.36, 0, 0, 0, 0.16, 0.12, 0.16); }
  b.add(G.sph, MAT.iron, kx, 0.42, kz, 0, 0, 0, 0.36, 0.3, 0.36); b.add(cylGeo(0.27, 0.27, 0.02, 14), glowMat(0x7ac74f, 0.7), kx, 0.62, kz);
  b.add(cylGeo(0.3, 0.3, 0.06, 14), MAT.iron, kx, 0.66, kz);
  HIDEOUT.posts.push([X + kx, kz, 0.55]);
  const brew = new THREE.Group(); brew.position.set(X + kx, 0.12, kz); g.add(brew);
  const flames = [];
  for (const [dx, s] of [[-0.08, 0.5], [0.08, 0.6], [0, 0.75]]) { const f = mesh(new THREE.ConeGeometry(0.1 * s, 0.32 * s, 8), MAT.fire, dx, 0.12 * s, 0, brew, { cast: false }); f.userData.base = s; flames.push(f); }
  Glow.add(HP(kx, 0.7, kz), 0x9fff7a, 0.9, 0.45);
  // a broom, and herbs hung to dry from a rafter
  b.add(G.cylLo, MAT.wood, hw - 0.4, 1.0, -hd + 0.4, 0.15, 0, 0.15, 0.03, 2.0, 0.03); b.add(new THREE.ConeGeometry(0.18, 0.5, 8), MAT.hay, hw - 0.27, 0.22, -hd + 0.55, 0.15, 0, 0.15);
  for (let i = 0; i < 4; i++) { const x = 2.4 + i * 0.35; b.add(G.cylLo, MAT.iron, x, H - 0.35, -hd + 0.5, 0, 0, 0, 0.008, 0.5, 0.008); b.add(new THREE.ConeGeometry(0.1, 0.32, 6), MAT.leafDark, x, H - 0.72, -hd + 0.5, Math.PI, 0, 0); }

  // ---- the telescope on its tripod by the window ----
  const tel = new THREE.Group(); tel.position.set(X + 2.9, 0, -hd + 1.0); g.add(tel);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const leg = mesh(G.cylLo, MAT.woodDark, Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25, tel); leg.scale.set(0.025, 1.15, 0.025); leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); }
  const tube = mesh(G.cyl, MAT.gold, 0, 1.3, 0, tel); tube.scale.set(0.13, 1.35, 0.13); tube.rotation.x = -1.0;
  { const cap = mesh(G.cyl, MAT.copper, 0, 1.3 + Math.cos(1.0) * 0.62, -Math.sin(1.0) * 0.62, tel); cap.scale.set(0.17, 0.1, 0.17); cap.rotation.x = -1.0; }
  HIDEOUT.posts.push([X + 2.9, -hd + 1.0, 0.4]);

  // ---- the hatch in the floor, where the ladder comes up from the mill below ----
  b.add(boxGeo(1.1, 0.02, 1.1), MAT.soot, HATCH.x, 0.006, HATCH.z);
  for (const sx of [-1, 1]) b.add(boxGeo(1.25, 0.08, 0.1), beam, HATCH.x, 0.04, HATCH.z + sx * 0.6);
  for (const sx of [-0.35, 0.35]) b.add(boxGeo(0.07, 0.75, 0.07), MAT.wood, HATCH.x + sx, 0.3, HATCH.z + 0.48);
  b.add(boxGeo(0.8, 0.05, 0.05), MAT.wood, HATCH.x, 0.5, HATCH.z + 0.48);
  b.add(boxGeo(1.05, 0.06, 1.05), MAT.woodPale, HATCH.x + 0.75, 0.42, HATCH.z, 0, 0, 1.2);   // its lid, propped open
  b.build(g);

  // the lamplight, flickering a little
  const light = new THREE.PointLight(0xffc27a, 0, 10, 1.5); light.position.set(X - 1.0, 2.0, 0.2); g.add(light);
  LIGHTS.push({ l: light, base: 4.5, day: 1, flicker: true, phase: 0.7 });

  // ---- what moves: the cat's tail, the cauldron's fire, the view through the window, a shooting star ----
  const star = mesh(new THREE.PlaneGeometry(0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0, depthWrite: false }), X, 2, -hd - 0.38, g, { cast: false, receive: false });
  star.userData.noAO = true; let shoot = 0, purr = 0;
  onTick((t, dt) => {
    if (!g.visible) return;
    const slot = AudioSys.daySlot(), want = slot === 3 ? views.night : slot === 2 ? views.dusk : views.day;
    const vm = view.material;   // (the wall it hangs on may have given it a copy of its material, to fade it as the wall sinks)
    if (vm.map !== want) { vm.map = want; vm.needsUpdate = true; }
    cat.userData.tail.rotation.y = Math.sin(t * (purr > 0 ? 4 : 1.3)) * 0.35; cat.userData.head.rotation.y = Math.sin(t * 0.4) * 0.3 + (purr > 0 ? Math.sin(t * 6) * 0.1 : 0);
    purr = Math.max(0, purr - dt);
    flames.forEach((f, i) => { const k = 1 + Math.sin(t * (8 + i) + i) * 0.15; f.scale.set(1, k, 1); });
    if (shoot > 0) { shoot = Math.max(0, shoot - dt); const k = 1 - shoot / 1.2; star.position.set(X + WIN.x - 1.7 + k * 3.2, 2.5 - k * 0.8, -hd - 0.38); star.rotation.z = -0.25; star.material.opacity = Math.sin(k * Math.PI); }
    else star.material.opacity = 0;
  });

  // ---- things to click ----
  const telHit = mesh(boxGeo(0.9, 1.9, 1.1), HIT_MAT, X + 2.9, 0.95, -hd + 0.9, g, { cast: false, receive: false });
  addProp(telHit, 'hideoutTelescope', () => { shoot = 1.2; FX.burst('star', HP(2.9, 1.7, -hd + 0.6), 8, { color: 0xffe39a }); AudioSys.chime(2); });
  const catHit = mesh(boxGeo(0.9, 0.9, 0.9), HIT_MAT, X + basketX, 0.45, basketZ, g, { cast: false, receive: false });
  addProp(catHit, 'hideoutCat', () => { purr = 2.5; FX.burst('heart', HP(basketX, 0.95, basketZ), 6); AudioSys.meow(); });
  const jarHit = mesh(boxGeo(0.7, 1.7, 3.2), HIT_MAT, X + sx, 1.0, -0.4, g, { cast: false, receive: false });
  addProp(jarHit, 'hideoutJars', () => { for (const p of jarHits) if (Math.random() < 0.5) FX.burst('firefly', p, 3); FX.burst('sparkle', HP(sx - 0.2, 1.2, -0.4), 10, { color: 0xc8ff6a }); AudioSys.sparkle(); });
  const potHit = mesh(boxGeo(1.0, 1.0, 1.0), HIT_MAT, X + kx, 0.5, kz, g, { cast: false, receive: false });
  const brewCols = [0x7ac74f, 0xc49bff, 0xee7fa8, 0x9fe6ff]; let brewIdx = 0;
  addProp(potHit, 'hideoutPot', () => { brewIdx = (brewIdx + 1) % brewCols.length; FX.burst('puff', HP(kx, 0.9, kz), 18, { color: brewCols[brewIdx] }); FX.burst('sparkle', HP(kx, 1.0, kz), 12, { color: brewCols[brewIdx] }); AudioSys.bubble(); });
  const hatchHit = mesh(boxGeo(1.3, 0.8, 1.3), HIT_MAT, X + HATCH.x, 0.3, HATCH.z, g, { cast: false, receive: false });
  addProp(hatchHit, 'hideoutOut', () => View.go('village'));

  // ---- the way in: across the square to the mill's door, up the ladder inside, out of the hatch ----
  const m = VILLAGE.sawmill;
  HIDEOUT.portal = { outside: m.at(m.door, 0, m.front + 2.4), castleSide: [m.at(m.door, 0, m.front + 0.4)], arrive: HP(HATCH.x, 0, HATCH.z), placeSide: [HP(HATCH.x - 0.6, 0, HATCH.z - 0.7)], foot: HP(HATCH.x - 1.1, 0, HATCH.z - 1.4) };

  // ---- where friends can go ----
  HIDEOUT.hub = HP(0.6, 0, 1.0);
  HIDEOUT.wander = [HP(-1.8, 0, -1.6), HP(1.6, 0, -1.2), HP(2.0, 0, 1.6), HP(-3.0, 0, 1.8), HP(0.4, 0, 3.0), HP(-2.8, 0, -0.4)];
  spot('hideout', X + bedX, bedZ, { y: 0.48, face: Math.PI / 2, verbs: ['sleep', 'nap'], sp: 'hf', owner: 'moth', approach: [X + bedX + 1.5, bedZ], hop: 0.4, pose: 'bed' });
  // the window seat (the left end is Moth's reading place)
  for (const dx of [-1.0, 1.0]) spot('hideout', X + WIN.x + dx, -hd + 0.6, { y: 0.55, face: 0, verbs: ['sit', 'read', 'nap'], sp: 'hf', owner: dx < 0 ? 'moth' : null, approach: [X + WIN.x + dx, -hd + 1.6], hop: 0.35, pose: 'bench' });
  spot('hideout', X + 2.9, -hd + 1.75, { face: Math.PI, verbs: ['stargaze', 'look'], sp: 'hf', owner: 'moth' });
  spot('hideout', X + WIN.x - 0.4, -hd + 1.55, { face: Math.PI, verbs: ['look', 'stargaze', 'sing', 'magic'], sp: 'hf' });
  for (const [cx, cz] of CUSH) spot('hideout', X + cx, cz, { y: 0.2, face: faceTo(cx, cz, tx, tz), verbs: ['eat', 'sit', 'read'], sp: 'hf', hop: 0.2, pose: 'stool' });
  spot('hideout', X + kx - 0.3, kz + 0.85, { face: faceTo(kx - 0.3, kz + 0.85, kx, kz), verbs: ['brew', 'stir', 'magic'], sp: 'h', owner: 'moth' });
  spot('hideout', X - 2.8, 2.4, { face: 0.5, verbs: ['sleep', 'idle', 'eat', 'play'], sp: 'q' });   // on the boards by the rugs, for the four-legged
  spot('hideout', X - 0.6, 2.6, { face: 0, verbs: ['dance', 'play', 'magic', 'idle'], sp: 'hqf' });
}

// ---------- outside, on the old sawmill in the village: her balcony over the door, and the rest ----------
function dressMill() {
  const m = VILLAGE.sawmill; if (!m) return;
  const d = new THREE.Group(); m.group.add(d); d.rotation.y = m.ry;   // in the mill's own frame (x along its front, z out of it)
  const b = new Batch(), F = m.front, D = m.door, beam = std({ color: 0x6a5546, roughness: 0.9 });
  const BY = 2.5, BW = 3.2, BD = 1.4;   // the balcony's floor height, width and depth
  // the balcony: a floor of boards on two posts, railings, a patched canopy on poles, a lantern
  b.add(boxGeo(BW, 0.14, BD), MAT.woodPale, D, BY, F + BD / 2);
  for (const sx of [-1, 1]) { b.add(boxGeo(0.14, BY + 1.0, 0.14), beam, D + sx * (BW / 2 - 0.1), (BY + 1.0) / 2, F + BD - 0.08); b.add(boxGeo(0.12, 0.9, 0.12), beam, D + sx * (BW / 2 - 0.1), BY + 0.45, F + 0.1); }
  for (const y of [BY + 0.42, BY + 0.85]) { b.add(boxGeo(BW, 0.07, 0.07), beam, D, y, F + BD - 0.08); for (const sx of [-1, 1]) b.add(boxGeo(0.07, 0.07, BD), beam, D + sx * (BW / 2 - 0.1), y, F + BD / 2); }
  for (let i = 0; i < 7; i++) b.add(boxGeo(0.05, 0.42, 0.05), beam, D - BW / 2 + 0.35 + i * 0.42, BY + 0.62, F + BD - 0.08);
  const canTex = patchTex('#1f3a5c', ['#2f8f8f', '#f2a93a', '#c8402e', '#fff3d6']);
  const can = new THREE.Mesh(boxGeo(BW + 0.5, 0.04, BD + 0.6), std({ map: canTex, roughness: 1, side: THREE.DoubleSide }));
  can.position.set(D, BY + 1.95, F + BD / 2 + 0.05); can.rotation.x = 0.42; d.add(can);
  for (const sx of [-1, 1]) b.add(G.cylLo, MAT.woodDark, D + sx * (BW / 2 + 0.1), BY + 1.25, F + BD + 0.1, 0, 0, 0, 0.04, 1.6, 0.04);
  for (let i = 0; i < 9; i++) b.add(new THREE.ConeGeometry(0.16, 0.3, 3), cloth([COL.amber, COL.teal, COL.rose][i % 3]), D - BW / 2 - 0.1 + i * (BW + 0.2) / 8, BY + 1.58, F + BD + 0.3, Math.PI, 0, 0);   // a scalloped edge
  b.add(G.sph, glowMat(COL.amber, 0.8), D + BW / 2 - 0.5, BY + 1.25, F + BD + 0.15, 0, 0, 0, 0.17, 0.21, 0.17);
  Glow.add(m.at(D + BW / 2 - 0.5, BY + 1.25, F + BD + 0.15), 0xffc070, 1.0, 0.5);
  // on the balcony: a cushion, a pot of flowers, a pile of books
  b.add(boxGeo(0.7, 0.18, 0.6), cloth(COL.violet), D - 0.7, BY + 0.16, F + 0.6); b.add(cylGeo(0.18, 0.14, 0.3, 10), MAT.plain(0xc8703c), D + 0.9, BY + 0.22, F + 0.4);
  for (let k = 0; k < 5; k++) b.add(G.sphLo, cloth([COL.rose, COL.amber, COL.cream][k % 3]), D + 0.9 + Math.cos(k) * 0.12, BY + 0.47, F + 0.4 + Math.sin(k) * 0.12, 0, 0, 0, 0.09, 0.09, 0.09);
  // a ladder up the side
  for (const sx of [-0.28, 0.28]) b.add(boxGeo(0.08, BY + 1.2, 0.08), MAT.wood, D - BW / 2 - 0.55 + sx, (BY + 1.2) / 2, F + 0.9, -0.12, 0, 0);
  for (let y = 0.35; y < BY + 1.0; y += 0.42) b.add(boxGeo(0.6, 0.06, 0.06), MAT.wood, D - BW / 2 - 0.55, y, F + 0.9 + (y - (BY + 1.2) / 2) * 0.12);
  // the crescent-moon sign hanging under the balcony, by the door
  const moon = new THREE.Shape(); moon.absarc(0, 0, 0.32, 0.6, TAU - 0.6, false); moon.absarc(0.16, 0, 0.24, TAU - 0.9, 0.9, true);
  b.add(new THREE.ExtrudeGeometry(moon, { depth: 0.05, bevelEnabled: false }), MAT.plain(COL.moon, { emissive: COL.moon, emissiveIntensity: 0.25, roughness: 0.5 }), D + 1.05, BY - 0.55, F + BD - 0.1, 0, 0, -0.4);
  for (const dx of [-0.12, 0.12]) b.add(G.cylLo, MAT.iron, D + 1.05 + dx, BY - 0.2, F + BD - 0.08, 0, 0, 0, 0.01, 0.35, 0.01);
  // a washing line from the balcony to a pole, with her things pegged out
  const p0 = V3(D + BW / 2 - 0.1, BY + 1.0, F + BD - 0.08), p1 = V3(D + 4.4, 2.9, F + 2.8);
  b.add(G.cylLo, MAT.woodDark, p1.x, 1.5, p1.z, 0, 0, 0, 0.05, 3.0, 0.05);
  const L = p0.distanceTo(p1), ang = Math.atan2(p1.x - p0.x, p1.z - p0.z);
  b.add(boxGeo(0.02, 0.02, L), MAT.cloth(COL.cream), (p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - 0.1, (p0.z + p1.z) / 2, Math.atan2(p0.y - p1.y, Math.hypot(p1.x - p0.x, p1.z - p0.z)), ang, 0);
  [[0.22, 0.7, 0.55, std({ map: patchTex('#1f3a5c', ['#1f3a5c']), roughness: 1 })], [0.5, 0.25, 0.9, cloth(COL.amber)], [0.72, 0.2, 0.42, std({ map: patchTex('#c8402e', ['#fff3d6']), roughness: 1 })]].forEach(([t, w, h, mat]) => {
    const p = p0.clone().lerp(p1, t); p.y -= 0.12 + Math.sin(t * Math.PI) * 0.18;
    b.add(boxGeo(w, h, 0.04), mat, p.x, p.y - h / 2, p.z, 0, ang + Math.PI / 2, 0);
  });
  // ivy up the corner, pots and a crate by the door, a broom, an old cart wheel against the wall
  for (let k = 0; k < 14; k++) b.add(G.sphLo, k % 4 ? MAT.leaf : MAT.leafDark, -m.size[0] / 2 + 0.2 + Math.sin(k * 1.7) * 0.25, 0.3 + k * 0.28, F + 0.1, 0, 0, 0, 0.26, 0.22, 0.14);
  for (const [dx, col] of [[-1.25, COL.rose], [0.75, COL.amber]]) { b.add(cylGeo(0.2, 0.16, 0.32, 10), MAT.plain(0xc8703c), D + dx, 0.16, F + 0.5); for (let k = 0; k < 5; k++) b.add(G.sphLo, k % 2 ? MAT.leaf : cloth(col), D + dx + Math.cos(k * 1.3) * 0.13, 0.42, F + 0.5 + Math.sin(k * 1.3) * 0.13, 0, 0, 0, 0.1, 0.1, 0.1); }
  b.add(boxGeo(0.6, 0.5, 0.5), MAT.woodPale, D - 1.9, 0.25, F + 0.6, 0, 0.3, 0);
  b.add(G.cylLo, MAT.wood, D + 1.4, 0.9, F + 0.15, -0.2, 0, 0.1, 0.03, 1.8, 0.03); b.add(new THREE.ConeGeometry(0.18, 0.45, 8), MAT.hay, D + 1.32, 0.18, F + 0.33, -0.2, 0, 0.1);
  b.add(new THREE.TorusGeometry(0.55, 0.06, 6, 16), MAT.woodDark, D + 2.4, 0.6, F + 0.15, 0.15, 0, 0);
  b.build(d);
  // the cat, sitting on the crate by the door, watching the square
  const cat = blackCat(); cat.position.set(D - 1.9, 0.5, F + 0.6); cat.rotation.y = 0.3; cat.scale.setScalar(0.9); d.add(cat);
  onTick((t) => { if (!VILLAGE.group.visible) return; cat.userData.tail.rotation.y = Math.sin(t * 1.1) * 0.4; cat.userData.head.rotation.y = Math.sin(t * 0.35) * 0.5; });
  // clicking the mill's door goes up into the hideout
  const inHit = mesh(boxGeo(1.8, 2.4, 1.2), HIT_MAT, 0, 0, 0, VILLAGE.group, { cast: false, receive: false });
  inHit.position.copy(m.at(D, 1.2, F + 0.3)); inHit.rotation.y = m.ry;
  addProp(inHit, 'hideoutDoorIn', () => View.go('hideout'));
  HIDEOUT.doorLabel = (() => { const p = m.at(D, BY + 2.9, F + 0.8); return [p.x, p.y, p.z]; })();
}

export { HIDEOUT, useKit };
