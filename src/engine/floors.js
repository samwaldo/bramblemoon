// Painted floors for the plainest round floors (version 123, Sam: "look at what looks plain or ugly, the oldest and least
// refined textures, and try to improve"): the sea floor of Mermaid Lagoon, the polished ice of the Ice Palace's hall and
// a pattern of darker setts laid into the village's cobbled square. Each is painted once on a canvas at 1024 pixels (the
// budget) in the storybook palette and laid over its floor as a round decal (UVs 0..1 across the circle).
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { TAU, mulberry32 } from './util.js';

const rgba = (hex, a) => `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},${a})`;
const cache = {};
// a soft blot of colour
function blot(g, x, y, r, hex, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(hex, a)); gr.addColorStop(1, rgba(hex, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

// warm sand with soft mottling, rippled bands drawn like ink strokes, pebbles and tiny shells
function sandFloor() {
  return cache.sand || (cache.sand = canvasTex(1024, 1024, (g, w) => {
    const r = mulberry32(4242), m = w / 2;
    g.fillStyle = '#f0d79a'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 90; i++) blot(g, r() * w, r() * w, 40 + r() * 120, r() < 0.5 ? 0xe2c486 : 0xfae6b4, 0.35);
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {   // ripples: short wavy strokes in bands, all running the same way like the tide left them
      const y0 = r() * w, x0 = r() * w, len = 60 + r() * 140, amp = 3 + r() * 4;
      for (const [hex, a, lw, dy] of [[0xc9a866, 0.55, 3.2, 0], [0xfff2cc, 0.6, 2, -4]]) {
        g.strokeStyle = rgba(hex, a); g.lineWidth = lw; g.beginPath();
        for (let t = 0; t <= 1.001; t += 0.05) { const x = x0 + (t - 0.5) * len, y = y0 + dy + Math.sin(t * TAU * 1.5 + x0) * amp; t ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
    }
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * w, s = 1.5 + r() * 4; g.fillStyle = rgba([0xb89a6a, 0xd8bfa0, 0x9f8fa8, 0xfff0e0][(r() * 4) | 0], 0.75); g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 26; i++) {   // little shells: a fan of ridges
      const x = r() * w, y = r() * w, s = 7 + r() * 6, rot = r() * TAU; g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = rgba([0xffc8d8, 0xfff4ea, 0xffd8a8][i % 3], 0.95); g.beginPath(); g.moveTo(0, s * 0.4); g.arc(0, 0, s, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill();
      g.strokeStyle = rgba(0xc88a8a, 0.7); g.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(0, s * 0.4); g.lineTo(Math.sin(k * 0.3) * s, -Math.cos(k * 0.3) * s); g.stroke(); }
      g.restore();
    }
    // a darker, damper ring round the edge where the rocks are
    const gr = g.createRadialGradient(m, m, m * 0.7, m, m, m); gr.addColorStop(0, rgba(0xc9a866, 0)); gr.addColorStop(1, rgba(0xa88a5a, 0.45)); g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }, { repeat: false }));
}

// polished ice: pale in the middle, deeper blue to the edge, a faint mosaic of six-sided tiles, frost swirling out from
// the middle and glints
function iceFloor() {
  return cache.ice || (cache.ice = canvasTex(1024, 1024, (g, w) => {
    const r = mulberry32(5151), m = w / 2;
    const base = g.createRadialGradient(m, m, 0, m, m, m); base.addColorStop(0, '#f2fbff'); base.addColorStop(0.6, '#d4effc'); base.addColorStop(1, '#a8d4ee'); g.fillStyle = base; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 40; i++) blot(g, r() * w, r() * w, 50 + r() * 110, r() < 0.5 ? 0xc0e4f8 : 0xffffff, 0.3);
    // the tiles
    const s = 46, hh = s * Math.sqrt(3) / 2; g.strokeStyle = 'rgba(120,170,210,0.35)'; g.lineWidth = 2;
    for (let row = -1; row * hh < w + hh; row++) for (let col = -1; col * s * 1.5 < w + s; col++) {
      const cx = col * s * 1.5, cy = row * hh * 2 + (col % 2 ? hh : 0); g.beginPath();
      for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU; const x = cx + Math.cos(a) * s * 0.98, y = cy + Math.sin(a) * s * 0.98; k ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke(); if (r() < 0.35) { g.fillStyle = rgba(r() < 0.5 ? 0xffffff : 0xb8e0f6, 0.25); g.fill(); }
    }
    // frost swirls from the middle, like ferns on a window
    g.lineCap = 'round';
    for (let k = 0; k < 18; k++) {
      let a = k / 18 * TAU + r() * 0.2, rad = 120 + r() * 40; const turn = (r() < 0.5 ? 1 : -1) * (0.004 + r() * 0.003);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(m + Math.cos(a) * rad, m + Math.sin(a) * rad);
      for (let i = 0; i < 60 && rad < m * 0.95; i++) { a += turn * 6; rad += 5.5; const x = m + Math.cos(a) * rad, y = m + Math.sin(a) * rad; g.lineTo(x, y);
        if (i % 6 === 3) { g.stroke(); g.lineWidth = 2; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + sd * 0.9) * 16, y + Math.sin(a + sd * 0.9) * 16); g.stroke(); } g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); } }
      g.stroke();
    }
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * w, s2 = 3 + r() * 5; g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rr = k % 2 ? s2 * 0.3 : s2; k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + rr, y); } g.fill(); }
    // a silver ring near the edge
    g.strokeStyle = 'rgba(190,215,235,0.9)'; g.lineWidth = 10; g.beginPath(); g.arc(m, m, m * 0.93, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(m, m, m * 0.9, 0, TAU); g.stroke();
  }, { repeat: false }));
}

// a pattern laid into the village's cobbles: rings and spokes of darker setts, and a rose of them round the well
function squareRose() {
  return cache.rose || (cache.rose = canvasTex(1024, 1024, (g, w) => {
    const r = mulberry32(777), m = w / 2;
    const sett = (x, y, rot, sw, sh, hex) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = rgba(hex, 0.92); g.beginPath(); g.roundRect(-sw / 2, -sh / 2, sw, sh, 4); g.fill(); g.strokeStyle = 'rgba(70,52,60,0.55)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-sw / 2 + 2, -sh / 2 + 2, sw - 4, 3); g.restore(); };
    const ring = (rad, sw, sh, cols) => { const n = Math.round(TAU * rad / (sw + 4)); for (let i = 0; i < n; i++) { const a = i / n * TAU; sett(m + Math.cos(a) * rad, m + Math.sin(a) * rad, a + Math.PI / 2, sw, sh, cols[i % cols.length]); } };
    ring(m * 0.955, 30, 20, [0x9a7f8a, 0xa88f86]); ring(m * 0.92, 26, 16, [0xc8a87a]);
    ring(m * 0.58, 24, 16, [0x9a7f8a, 0x7a8f9a]); ring(m * 0.25, 20, 14, [0xc8a87a, 0x9a7f8a]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + TAU / 16; for (let d = m * 0.29; d < m * 0.55; d += 24) sett(m + Math.cos(a) * d, m + Math.sin(a) * d, a, 20, 14, k % 2 ? 0x7a8f9a : 0x9a7f8a); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; for (let d = m * 0.62; d < m * 0.9; d += 26) if ((d / 26 + k) % 3 < 1) sett(m + Math.cos(a) * d, m + Math.sin(a) * d, a + r() * 0.2, 18, 13, 0xb59a84); }
  }, { repeat: false }));
}

// a round decal of one of these, lying on a floor at height y
function floorDisc(tex, radius, y, { opacity = 1, roughness = 0.9, metalness = 0 } = {}) {
  const geo = new THREE.CircleGeometry(radius, 64); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness, metalness, transparent: opacity < 1 || tex === cache.rose, opacity, depthWrite: !(tex === cache.rose) });   // (no polygon offset: on a floor seen at a slant it lifts the decal over things a little above it; the decal sits a hair above its floor instead)
  const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; return m;
}

export { floorDisc, iceFloor, sandFloor, squareRose };
