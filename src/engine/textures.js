// Textures painted in code at load: the hand-painted texture kit (paintBlock, paintCourses, fbm, mottle) and the TEX table
// of every surface texture. Sam's texture packs replace some of these by name (see TexPack in assets.js).
import * as THREE from 'three';
import { MAX_ANISO } from './renderer.js';
import { TAU, clamp, mulberry32, pick } from './util.js';

// ---------- canvas texture helpers ----------
function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = MAX_ANISO;
  return t;
}
function rrect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function speckle(g, w, h, n, r, dark = 'rgba(40,30,60,0.10)', light = 'rgba(255,255,255,0.08)') {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? dark : light; const s = 1 + r() * 2; g.fillRect(r() * w, r() * h, s, s); }
}
function shade(g, x, y, w, h, top = 0.16, bot = 0.2) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, `rgba(255,250,240,${top})`); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(40,20,70,${bot})`);
  g.fillStyle = gr; g.fill();
}
// blocks laid in rows that tile seamlessly in x
function brickRows(g, w, h, rows, perRow, seed, colorFn, radius, mortar) {
  const r = mulberry32(seed); const rh = h / rows;
  g.fillStyle = mortar; g.fillRect(0, 0, w, h);
  for (let row = 0; row < rows; row++) {
    const ws = []; let sum = 0;
    for (let i = 0; i < perRow; i++) { const v = 0.75 + r() * 0.5; ws.push(v); sum += v; }
    let x = -r() * (ws[0] / sum * w) * 0.9;
    for (let i = 0; i < perRow; i++) {
      const bw = ws[i] / sum * w, y = row * rh, fill = colorFn(r);
      const draw = (xx) => { rrect(g, xx + 3, y + 3, bw - 6, rh - 6, radius); g.fillStyle = fill; g.fill(); shade(g, xx, y, bw, rh); };
      draw(x); if (x < 0) draw(x + w); if (x + bw > w) draw(x - w);
      x += bw;
    }
  }
}
const TEX = {};
// ---------- hand-painted texture kit ----------
// Surfaces are painted the way stylized MMO textures are: chunky shapes, light baked onto their top edges,
// dark gaps between them, brush strokes and soft colour mottling. Everything tiles seamlessly.
function hash2(x, y, seed) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// tileable value noise in 0..1 with `period` cells across the square tile
function tileNoise(size, period, seed) {
  const out = new Float32Array(size * size), cell = size / period;
  for (let y = 0; y < size; y++) {
    const fy = y / cell, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y0 = iy % period, y1 = (iy + 1) % period;
    for (let x = 0; x < size; x++) {
      const fx = x / cell, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x0 = ix % period, x1 = (ix + 1) % period;
      const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed), c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
      const top = a + (b - a) * sx; out[y * size + x] = top + (c + (d - c) * sx - top) * sy;
    }
  }
  return out;
}
function fbm(size, period, octaves, seed) {
  const out = new Float32Array(size * size); let amp = 0.5, tot = 0;
  for (let o = 0; o < octaves; o++) { const n = tileNoise(size, period << o, seed + o * 101); for (let i = 0; i < n.length; i++) out[i] += n[i] * amp; tot += amp; amp *= 0.5; }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
// soft colour variation over the whole tile: lighter and warmer where the noise is high, darker and cooler where low
function mottle(g, size, noise, amt = 0.14, warm = [10, 5, -8]) {
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const k = (noise[p] - 0.5) * 2, m = 1 + k * amt;
    d[i] = clamp(d[i] * m + k * warm[0], 0, 255); d[i + 1] = clamp(d[i + 1] * m + k * warm[1], 0, 255); d[i + 2] = clamp(d[i + 2] * m + k * warm[2], 0, 255);
  }
  g.putImageData(img, 0, 0);
}
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const shadeC = (c, k) => (k >= 0 ? c.map((v) => v + (255 - v) * k) : c.map((v) => v * (1 + k)));
const jitterC = (c, r, amt) => c.map((v) => clamp(v + (r() - 0.5) * amt, 0, 255));
// draw fn at (x, y) plus its wrapped copies so shapes crossing an edge continue on the other side
function wrapDraw(w, h, x, y, rx, ry, fn) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx + rx > 0 && x + dx - rx < w && y + dy + ry > 0 && y + dy - ry < h) fn(x + dx, y + dy);
}
// a chunky painted block: light top edge, shaded bottom, brush strokes, chips and a dark outline
function paintBlock(g, x, y, bw, bh, rad, col, r, { bevel = 0.18, hi = 0.7, lo = 0.55, strokes = 10, outline = 0.6, chips = 1, moss = 0 } = {}) {
  g.save(); rrect(g, x, y, bw, bh, rad); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + bh);
  gr.addColorStop(0, css(shadeC(col, 0.12))); gr.addColorStop(0.5, css(col)); gr.addColorStop(1, css(shadeC(col, -0.18)));
  g.fillStyle = gr; g.fillRect(x, y, bw, bh);
  g.lineCap = 'round';
  for (let i = 0; i < strokes; i++) {
    const sx = x + r() * bw, sy = y + r() * bh, len = (0.15 + r() * 0.3) * bw;
    g.strokeStyle = r() < 0.5 ? css(shadeC(col, 0.25), 0.22) : css(shadeC(col, -0.25), 0.2); g.lineWidth = 2 + r() * bh * 0.08;
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + len * 0.5, sy + (r() - 0.5) * bh * 0.15, sx + len, sy + (r() - 0.5) * bh * 0.2); g.stroke();
  }
  if (moss) {   // moss creeping up from the bottom of the block
    for (let i = 0; i < 6 * moss; i++) { g.fillStyle = css(jitterC([96, 138, 64], r, 30), 0.55); g.beginPath(); g.ellipse(x + r() * bw, y + bh - r() * bh * 0.25, bw * (0.06 + r() * 0.08), bh * (0.06 + r() * 0.07), 0, 0, TAU); g.fill(); }
  }
  const t = Math.max(3, bh * bevel);
  let lg = g.createLinearGradient(0, y, 0, y + t); lg.addColorStop(0, css([255, 248, 232], hi)); lg.addColorStop(1, css([255, 248, 232], 0)); g.fillStyle = lg; g.fillRect(x, y, bw, t);
  lg = g.createLinearGradient(x, 0, x + t * 0.8, 0); lg.addColorStop(0, css([255, 248, 232], hi * 0.45)); lg.addColorStop(1, css([255, 248, 232], 0)); g.fillStyle = lg; g.fillRect(x, y, t * 0.8, bh);
  lg = g.createLinearGradient(0, y + bh - t, 0, y + bh); lg.addColorStop(0, css([35, 20, 45], 0)); lg.addColorStop(1, css([35, 20, 45], lo)); g.fillStyle = lg; g.fillRect(x, y + bh - t, bw, t);
  lg = g.createLinearGradient(x + bw - t * 0.8, 0, x + bw, 0); lg.addColorStop(0, css([35, 20, 45], 0)); lg.addColorStop(1, css([35, 20, 45], lo * 0.6)); g.fillStyle = lg; g.fillRect(x + bw - t * 0.8, y, t * 0.8, bh);
  for (let i = 0; i < chips; i++) {   // a chipped corner and a hairline crack
    if (r() < 0.6) { const cx = r() < 0.5 ? x : x + bw, cy = r() < 0.5 ? y : y + bh, s = 5 + r() * bh * 0.18; g.fillStyle = css(shadeC(col, -0.45), 0.8); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx === x ? s : -s), cy); g.lineTo(cx, cy + (cy === y ? s * 0.8 : -s * 0.8)); g.fill(); }
    if (r() < 0.35) { let px = x + bw * (0.2 + r() * 0.6), py = y + 2; g.strokeStyle = css(shadeC(col, -0.5), 0.7); g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * bw * 0.15; py += bh * (0.1 + r() * 0.12); g.lineTo(px, py); } g.stroke(); }
  }
  g.restore();
  if (outline) { g.strokeStyle = css([34, 22, 40], outline); g.lineWidth = 2.2; rrect(g, x + 1, y + 1, bw - 2, bh - 2, rad); g.stroke(); }
}
// rows of blocks (stone wall, bricks, tiles) that tile in both directions
function paintCourses(g, w, h, rows, perRow, seed, palette, mortar, o = {}) {
  const r = mulberry32(seed), gap = o.gap ?? 7, rad = o.rad ?? 10;
  g.fillStyle = css(mortar); g.fillRect(0, 0, w, h);
  let hs = Array.from({ length: rows }, () => 0.85 + r() * 0.3); const hsum = hs.reduce((a, b) => a + b, 0); hs = hs.map((v) => v / hsum * h);
  let y = 0;
  for (let row = 0; row < rows; row++) {
    const rh = o.even ? h / rows : hs[row], n = perRow + (o.vary ? (r() * 2 | 0) - (r() < 0.5 ? 1 : 0) : 0);
    const ws = []; let sum = 0; for (let i = 0; i < n; i++) { const v = o.even ? 1 : 0.7 + r() * 0.6; ws.push(v); sum += v; }
    let x = o.even ? (row % 2) * (w / n) * (o.stagger ?? 0) : -r() * (ws[0] / sum * w) * 0.8;
    for (let i = 0; i < n; i++) {
      const bw = ws[i] / sum * w, col = jitterC(palette[(r() * palette.length) | 0], r, o.jitter ?? 18);
      const moss = o.moss && r() < o.moss ? 1 : 0, seedB = (r() * 1e9) | 0;
      for (const dx of [0, -w, w]) { const bx = x + dx; if (bx + bw < 0 || bx > w) continue; paintBlock(g, bx + gap / 2, y + gap / 2, bw - gap, rh - gap, rad, col, mulberry32(seedB), { ...o.block, moss }); }
      x += bw;
    }
    y += rh;
  }
}

// castle wall stone: 1024px = 2 world units
TEX.stone = canvasTex(1024, 1024, (g, w, h) => {
  paintCourses(g, w, h, 4, 3, 7, [[198, 190, 180], [188, 182, 178], [206, 198, 186], [178, 176, 184], [194, 186, 174], [172, 172, 186]], [86, 74, 86], { gap: 12, rad: 20, vary: true, moss: 0.1, block: { strokes: 16, chips: 2 } });
  mottle(g, w, fbm(w, 4, 4, 11), 0.12, [5, 2, -3]);
});
// pale flagstone floor: 512px = 2 units
function flagTex(seed, base, spread, mortar) {
  return canvasTex(512, 512, (g, w, h) => {
    const pal = [base, base.map((v, i) => v + [8, 4, -4][i]), base.map((v, i) => v - [6, 4, 0][i])];
    paintCourses(g, w, h, 2, 2, seed, pal, mortar, { gap: 8, rad: 16, even: true, stagger: 0.5, jitter: spread, block: { bevel: 0.09, hi: 0.4, lo: 0.3, strokes: 14, outline: 0.35, chips: 1 } });
    mottle(g, w, fbm(w, 4, 4, seed + 3), 0.08);
  });
}
TEX.flag = flagTex(3, [210, 199, 186], 22, [150, 136, 146]);
TEX.icetile = canvasTex(256, 256, (g, w, h) => {
  const r = mulberry32(21);
  g.fillStyle = '#94a9cf'; g.fillRect(0, 0, w, h);
  const s = w / 2;
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const k = (r() - 0.5) * 16; rrect(g, x * s + 3, y * s + 3, s - 6, s - 6, 12);
    g.fillStyle = `rgb(${206 + k | 0},${222 + k | 0},${245 + k | 0})`; g.fill(); shade(g, x * s, y * s, s, s, 0.2, 0.1);
    // little snowflake
    g.save(); g.translate(x * s + s / 2, y * s + s / 2); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.moveTo(0, 13); g.lineTo(6, 19); g.moveTo(0, 13); g.lineTo(-6, 19); g.stroke(); }
    g.restore();
  }
});
TEX.marble = canvasTex(256, 256, (g, w, h) => {
  const r = mulberry32(5); const s = w / 2;
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    g.fillStyle = (x + y) % 2 ? '#e7cfe0' : '#fbf5ee'; g.fillRect(x * s, y * s, s, s);
  }
  g.strokeStyle = 'rgba(150,120,160,0.22)'; g.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(120,90,130,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
});
TEX.planks = canvasTex(512, 512, (g, w, h) => {
  const r = mulberry32(9), rows = 6, rh = h / rows, pal = [[188, 132, 84], [172, 118, 74], [198, 142, 92], [160, 108, 70], [182, 124, 80]];
  g.fillStyle = '#4a2c1e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 2, cuts = [0, 0.38 + r() * 0.24, 1], off = r() * w;
    for (let c = 0; c < n; c++) {
      const col = jitterC(pal[(r() * pal.length) | 0], r, 18), x0 = off + cuts[c] * w, bw = (cuts[c + 1] - cuts[c]) * w, sb = (r() * 1e9) | 0;
      for (const dx of [0, -w, w]) {
        const bx = x0 + dx; if (bx + bw < 0 || bx > w) continue;
        const rr = mulberry32(sb);
        paintBlock(g, bx + 2, i * rh + 3, bw - 4, rh - 6, 6, col, rr, { bevel: 0.2, hi: 0.5, lo: 0.5, strokes: 0, outline: 0.55, chips: 0 });
        g.save(); rrect(g, bx + 2, i * rh + 3, bw - 4, rh - 6, 6); g.clip(); g.lineCap = 'round';
        for (let l = 0; l < 9; l++) {   // painted grain
          const yy = i * rh + 8 + rr() * (rh - 16), amp = 2 + rr() * 5;
          g.strokeStyle = rr() < 0.7 ? css(shadeC(col, -0.3), 0.45) : css(shadeC(col, 0.25), 0.35); g.lineWidth = 1.2 + rr() * 1.8;
          g.beginPath(); g.moveTo(bx, yy); g.bezierCurveTo(bx + bw * 0.3, yy + amp, bx + bw * 0.6, yy - amp, bx + bw, yy + (rr() - 0.5) * 3); g.stroke();
        }
        if (rr() < 0.5) { const kx = bx + bw * (0.2 + rr() * 0.6), ky = i * rh + rh * 0.5; for (let k = 3; k > 0; k--) { g.strokeStyle = css(shadeC(col, -0.25 - k * 0.08), 0.6); g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky, 4 + k * 5, 2 + k * 2.5, 0, 0, TAU); g.stroke(); } }
        g.restore();
        g.fillStyle = '#3a2a24'; for (const ex of [bx + 10, bx + bw - 10]) for (const ey of [i * rh + rh * 0.3, i * rh + rh * 0.7]) { g.beginPath(); g.arc(ex, ey, 2.6, 0, TAU); g.fill(); }
      }
    }
  }
  mottle(g, w, fbm(w, 4, 3, 19), 0.08);
});
TEX.tiles = canvasTex(512, 512, (g, w, h) => {
  paintCourses(g, w, h, 4, 4, 12, [[206, 118, 80], [222, 156, 100], [196, 104, 74], [214, 140, 92]], [234, 216, 194], { gap: 8, rad: 8, even: true, jitter: 16, block: { bevel: 0.14, hi: 0.5, lo: 0.35, strokes: 6, outline: 0.35, chips: 1 } });
  mottle(g, w, fbm(w, 4, 3, 13), 0.07);
});
// round cobbles, each lit from the top: 512px = 2 units
TEX.cobble = canvasTex(512, 512, (g, w, h) => {
  const r = mulberry32(14), n = 6, cell = w / n, pal = [[198, 192, 188], [188, 186, 198], [208, 198, 182], [180, 176, 186], [202, 194, 186]];
  g.fillStyle = '#6a6272'; g.fillRect(0, 0, w, h);
  const stones = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) stones.push({ x: (i + 0.5 + (r() - 0.5) * 0.45 + (j % 2) * 0.5) * cell, y: (j + 0.5 + (r() - 0.5) * 0.35) * cell, rx: cell * (0.45 + r() * 0.07), ry: cell * (0.39 + r() * 0.07), a: (r() - 0.5) * 0.9, col: jitterC(pal[(r() * pal.length) | 0], r, 20) });
  for (const s of stones) wrapDraw(w, h, s.x, s.y, s.rx + 4, s.rx + 4, (x, y) => {
    g.save(); g.translate(x, y); g.rotate(s.a);
    const gr = g.createRadialGradient(-s.rx * 0.3, -s.ry * 0.4, s.rx * 0.1, 0, 0, s.rx * 1.05);
    gr.addColorStop(0, css(shadeC(s.col, 0.3))); gr.addColorStop(0.6, css(s.col)); gr.addColorStop(1, css(shadeC(s.col, -0.3)));
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, s.rx, s.ry, 0, 0, TAU); g.fill();
    g.strokeStyle = css([255, 248, 232], 0.45); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, s.rx - 3, s.ry - 3, 0, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
    g.strokeStyle = css([34, 26, 40], 0.6); g.lineWidth = 2.2; g.beginPath(); g.ellipse(0, 0, s.rx, s.ry, 0, 0, TAU); g.stroke();
    g.restore();
  });
  mottle(g, w, fbm(w, 4, 4, 15), 0.1);
});
// grass: soft painted patches and blade strokes; 1024px spread over 8 world units (see repeat below)
TEX.grass = canvasTex(1024, 1024, (g, w, h) => {
  const big = fbm(w, 3, 4, 2), img = g.createImageData(w, h), d = img.data;
  const lo = [72, 128, 58], mid = [112, 172, 74], hiC = [160, 202, 88];
  for (let p = 0; p < w * h; p++) { const k = big[p], c = k < 0.5 ? lo.map((v, i) => v + (mid[i] - v) * (k / 0.5)) : mid.map((v, i) => v + (hiC[i] - v) * ((k - 0.5) / 0.5)); d[p * 4] = c[0]; d[p * 4 + 1] = c[1]; d[p * 4 + 2] = c[2]; d[p * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const r = mulberry32(5); g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const x = r() * w, y = r() * h, k = big[((y | 0) * w + (x | 0))], len = 7 + r() * 12, lean = (r() - 0.5) * 6;
    g.strokeStyle = r() < 0.5 ? css(shadeC(k > 0.5 ? hiC : mid, 0.2), 0.5) : css(shadeC(lo, -0.15), 0.45); g.lineWidth = 2 + r() * 2.5;
    wrapDraw(w, h, x, y, 12, 20, (bx, by) => { g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + lean * 0.3, by - len * 0.6, bx + lean, by - len); g.stroke(); });
  }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; g.fillStyle = css([240, 250, 190], 0.06); wrapDraw(w, h, x, y, 90, 90, (bx, by) => { g.beginPath(); g.arc(bx, by, 40 + r() * 50, 0, TAU); g.fill(); }); }
});
TEX.grass.repeat.set(0.25, 0.25);
// the island's earth cliff: wavy strata with rocks in them
TEX.earth = canvasTex(512, 512, (g, w, h) => {
  const r = mulberry32(4), bands = [[138, 90, 60], [122, 76, 52], [148, 100, 70], [108, 66, 48], [128, 82, 56], [98, 60, 46]];
  const nb = 7, bh = h / nb, ph = Array.from({ length: nb }, () => r() * TAU);
  for (let b = 0; b <= nb; b++) {
    const col = bands[b % bands.length], y0 = b * bh;
    g.fillStyle = css(col); g.beginPath(); g.moveTo(0, h + 10); g.lineTo(0, y0);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x / w * TAU * 2 + ph[b % nb]) * 6 + Math.sin(x / w * TAU * 5 + b) * 3);
    g.lineTo(w, h + 10); g.closePath(); g.fill();
    g.strokeStyle = css(shadeC(col, 0.25), 0.5); g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 8) { const yy = y0 + Math.sin(x / w * TAU * 2 + ph[b % nb]) * 6 + Math.sin(x / w * TAU * 5 + b) * 3 + 3; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
  }
  for (let i = 0; i < 20; i++) {
    const x = r() * w, y = r() * h, rx = 9 + r() * 16, ry = rx * (0.6 + r() * 0.3), col = jitterC([132, 108, 98], r, 26);
    wrapDraw(w, h, x, y, rx + 3, ry + 3, (bx, by) => {
      const gr = g.createRadialGradient(bx - rx * 0.3, by - ry * 0.4, 1, bx, by, rx); gr.addColorStop(0, css(shadeC(col, 0.3))); gr.addColorStop(1, css(shadeC(col, -0.25)));
      g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, rx, ry, 0, 0, TAU); g.fill(); g.strokeStyle = css([40, 24, 26], 0.6); g.lineWidth = 2; g.stroke();
    });
  }
  mottle(g, w, fbm(w, 4, 4, 6), 0.12);
});
// roof shingles: scalloped tiles; lower rows first so each row overlaps the one below it
function shingleTex(c1, c2) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = mulberry32(31), base = new THREE.Color(c1), dark = new THREE.Color(c2);
    const B = [base.r * 255, base.g * 255, base.b * 255], D = [dark.r * 255, dark.g * 255, dark.b * 255];
    g.fillStyle = css(D); g.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows, per = 8, s = w / per;
    for (let y = rows - 1; y >= 0; y--) for (let x = -1; x <= per; x++) {
      const ox = (y % 2) * s / 2, x0 = x * s + ox, y0 = y * rh, col = jitterC(B, r, 26);
      const path = () => { g.beginPath(); g.moveTo(x0 + 1, y0); g.lineTo(x0 + s - 1, y0); g.lineTo(x0 + s - 1, y0 + rh * 0.75); g.quadraticCurveTo(x0 + s / 2, y0 + rh * 1.35, x0 + 1, y0 + rh * 0.75); g.closePath(); };
      g.save(); path(); g.clip();
      const gr = g.createLinearGradient(0, y0, 0, y0 + rh * 1.2); gr.addColorStop(0, css(shadeC(col, -0.22))); gr.addColorStop(0.55, css(col)); gr.addColorStop(1, css(shadeC(col, 0.2)));
      g.fillStyle = gr; g.fillRect(x0, y0, s, rh * 1.3);
      g.strokeStyle = css(shadeC(col, 0.3), 0.25); g.lineWidth = 2; for (let k = 0; k < 3; k++) { const sx = x0 + s * (0.25 + r() * 0.5); g.beginPath(); g.moveTo(sx, y0 + rh * 0.2); g.lineTo(sx + (r() - 0.5) * 4, y0 + rh * 0.9); g.stroke(); }
      g.restore();
      g.strokeStyle = css([255, 250, 240], 0.35); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0 + s * 0.12, y0 + rh * 0.95); g.quadraticCurveTo(x0 + s / 2, y0 + rh * 1.28, x0 + s * 0.88, y0 + rh * 0.95); g.stroke();
      g.strokeStyle = css([20, 14, 36], 0.55); g.lineWidth = 2; path(); g.stroke();
    }
    mottle(g, w, fbm(w, 4, 3, 33), 0.09, [4, 2, 6]);
  });
}
TEX.shingleBlue = shingleTex('#4d63c9', '#26306e');
TEX.shingleViolet = shingleTex('#7a4bb0', '#321b52');
TEX.shingleRed = shingleTex('#c24f63', '#5a1e33');
TEX.wood = canvasTex(512, 512, (g, w, h) => {
  const r = mulberry32(17); g.fillStyle = '#b07a52'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const y = r() * h, amp = 3 + r() * 8, dark = r() < 0.7;
    g.strokeStyle = dark ? css([96 + r() * 30, 58 + r() * 16, 34], 0.25 + r() * 0.25) : css([230, 180, 130], 0.2); g.lineWidth = 1.5 + r() * 3;
    wrapDraw(w, h, w / 2, y, w, 12, (bx, by) => { g.beginPath(); g.moveTo(bx - w / 2, by); g.bezierCurveTo(bx - w / 4, by + amp, bx + w / 4, by - amp, bx + w / 2, by); g.stroke(); });
  }
  mottle(g, w, fbm(w, 4, 3, 21), 0.1);
});
TEX.brick = canvasTex(512, 512, (g, w, h) => {
  paintCourses(g, w, h, 8, 3, 23, [[190, 94, 70], [176, 84, 64], [202, 108, 78], [168, 90, 72]], [220, 204, 184], { gap: 8, rad: 6, even: true, stagger: 0.5, jitter: 20, block: { bevel: 0.22, hi: 0.45, lo: 0.45, strokes: 5, outline: 0.4, chips: 1 } });
  mottle(g, w, fbm(w, 4, 3, 24), 0.1);
});
TEX.hay = canvasTex(256, 256, (g, w, h) => {
  const r = mulberry32(19); g.fillStyle = '#e2b95a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.strokeStyle = pick(['rgba(250,220,120,0.8)', 'rgba(190,140,50,0.6)', 'rgba(255,240,170,0.7)']); g.lineWidth = 1.4; g.beginPath(); const x = r() * w, y = r() * h, a = r() * TAU, l = 6 + r() * 14; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
});
TEX.carpet = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#a3213f'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8b54a'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h);
  g.fillStyle = '#6e1330'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  for (let y = 0; y < h; y += 64) {
    g.save(); g.translate(w / 2, y + 32); g.rotate(Math.PI / 4); g.fillStyle = '#e8b54a'; g.fillRect(-16, -16, 32, 32); g.fillStyle = '#c93a5c'; g.fillRect(-9, -9, 18, 18); g.restore();
  }
  speckle(g, w, h, 500, mulberry32(3), 'rgba(0,0,0,0.08)', 'rgba(255,255,255,0.05)');
});
TEX.rugIce = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9ac4ef'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
  const rings = ['#dcecff', '#7fa8e0', '#ffffff', '#b3d2f7'];
  rings.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112 - i * 22, 0, TAU); g.stroke(); });
  g.save(); g.translate(128, 128); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 36); g.moveTo(0, 22); g.lineTo(10, 32); g.moveTo(0, 22); g.lineTo(-10, 32); g.stroke(); }
  g.restore();
}, { repeat: false });
TEX.rugMoon = canvasTex(256, 256, (g) => {
  g.fillStyle = '#4b2a78'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
  g.strokeStyle = '#d8a8ff'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.stroke();
  g.fillStyle = '#ffe39a';
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; star5(g, 128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, 10, 4.5); }
  g.beginPath(); g.arc(128, 128, 34, 0, TAU); g.fill(); g.fillStyle = '#4b2a78'; g.beginPath(); g.arc(142, 120, 30, 0, TAU); g.fill();
}, { repeat: false });
function star5(g, x, y, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
TEX.stained = canvasTex(256, 256, (g) => {
  g.fillStyle = '#1b1030'; g.beginPath(); g.arc(128, 128, 127, 0, TAU); g.fill();
  const cols = ['#ff5a7a', '#ffb347', '#ffe066', '#6fdc8c', '#58b6ff', '#8f7bff', '#d86bff', '#ff7ac8'];
  for (let i = 0; i < 16; i++) { const a0 = i / 16 * TAU, a1 = (i + 1) / 16 * TAU; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 112, a0 + 0.03, a1 - 0.03); g.closePath(); g.fillStyle = cols[i % 8]; g.fill(); }
  g.fillStyle = '#1b1030'; g.beginPath(); g.arc(128, 128, 60, 0, TAU); g.fill();
  for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 54, a0 + 0.05, a0 + TAU / 8 - 0.05); g.closePath(); g.fillStyle = cols[(i + 3) % 8]; g.fill(); }
  g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(128, 128, 18, 0, TAU); g.fill();
}, { repeat: false });
function bannerTex(bg, trim, emblem) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = trim; g.fillRect(0, 0, w, 14); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
    g.fillStyle = trim; g.save(); g.translate(w / 2, h * 0.42);
    if (emblem === 'star') star5(g, 0, 0, 36, 15);
    else if (emblem === 'flake') { g.strokeStyle = trim; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 38); g.moveTo(0, 22); g.lineTo(12, 34); g.moveTo(0, 22); g.lineTo(-12, 34); g.stroke(); } }
    else if (emblem === 'moon') { g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(14, -8, 30, 0, TAU); g.fill(); }
    else if (emblem === 'shoe') { g.lineWidth = 12; g.strokeStyle = trim; g.beginPath(); g.arc(0, 4, 28, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); }
    else if (emblem === 'crown') { g.beginPath(); g.moveTo(-34, 20); g.lineTo(-34, -14); g.lineTo(-17, 4); g.lineTo(0, -24); g.lineTo(17, 4); g.lineTo(34, -14); g.lineTo(34, 20); g.closePath(); g.fill(); }
    g.restore();
  }, { repeat: false });
}
function textTex(text, { w = 512, h = 128, bg = '#6b4428', fg = '#ffe8b0', font = 'Uncial Antiqua', size = 58, border = '#3a2210' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = border; rrect(g, 0, 0, w, h, 22); g.fill();
    g.fillStyle = bg; rrect(g, 8, 8, w - 16, h - 16, 16); g.fill();
    g.fillStyle = fg; g.font = `${size}px "${font}", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  }, { repeat: false });
}
// soft round glow (sprites, halos) and the rainbow arc
TEX.glow = canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
}, { repeat: false });
TEX.rainbow = canvasTex(256, 256, (g) => {
  const cols = ['#ff5a6e', '#ff9b4a', '#ffe15a', '#6ee07a', '#5ab8ff', '#8e7bff'];
  for (let i = 0; i < cols.length; i++) { g.strokeStyle = cols[i]; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 122 - i * 13, 0, TAU); g.stroke(); }
}, { repeat: false });

export { TEX, bannerTex, canvasTex, rrect, star5, textTex };
