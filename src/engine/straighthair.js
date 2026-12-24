// Straight hair (version 142, Sam: a choice of straight hair for Clementine, whatever its colour). Her hair is part of
// each gown's Meshy model, painted with curls, so the straight style is made from the model she is wearing, once per
// gown, while the game runs, and never changes her face:
//   - the hair on her head (found with the gown's hair mask, the one the dye uses) is smoothed into a sleek crown: each
//     hair point moves out or in to a smooth shell measured from the curls themselves, fuller on top, close over the
//     ears; the hair under it, below the jaw, is tucked flat against her neck and back;
//   - long locks are added: a curtain of overlapping locks round the back that falls from under the crown past her
//     shoulders and ends in soft rounded tips, and two locks each side framing her face; each lock is a flat, lens-shaped
//     ribbon, and they rest on her shoulders and back, measured from the gown so they never go inside it;
//   - the locks are skinned to her own skeleton (the head at the top, her back and shoulders lower down), so they move
//     with her in every pose, and the hair is shaded with straight strands and a glossy band round the crown in place
//     of the painted curls (in the dye's shader, src/engine/dressup.js hairDye, so every colour works the same).
// The curls come back untouched: the model's own geometry is put back.
//   straightHair(rig, U, maskUrl, make) -> { set(on) }: rig from meshyRig, U the dye's uniforms (hairDye), maskUrl its
//   mask, make(map) the character's material.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LIMB = /Arm|Hand|Leg|Foot|Toe/;   // bones that move on their own: arms and legs are not part of the shape hair rests on

// a picture's pixels (the gown's hair mask, or its own painted texture), read once and dropped after the hair is built
function pixels(src) {
  return new Promise((res) => {
    const go = (im) => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      c.width = c.height = 1;   // (let the browser have the memory back at once: iPad, version 139)
      res({ w: im.width, h: im.height, d });
    };
    if (src && typeof src !== 'string') {
      if (src.complete !== false && src.width) go(src);
      else if (src.addEventListener) { src.addEventListener('load', () => go(src), { once: true }); src.addEventListener('error', () => res(null), { once: true }); }
      else res(null);
      return;
    }
    const im = new Image(); im.onload = () => go(im); im.onerror = () => res(null); im.src = src;
  });
}

// One build per gown model, shared by every copy of it (the game's Clementine and the wardrobe's preview clone the same
// geometry): the straightened geometry of the model, the locks, and the head's centre and size for the shading.
const BUILT = new WeakMap();
function built(skin, maskUrl, geo = skin.geometry) {
  const map = skin.material.map && skin.material.map.image;
  if (!BUILT.has(geo)) BUILT.set(geo, Promise.all([pixels(maskUrl), map ? pixels(map) : null]).then(([mask, tex]) => {
    const b = mask ? build(geo, skin.skeleton, mask, tex) : null;
    if (!b) BUILT.delete(geo);
    return b;
  }).catch((e) => { console.warn('Straight hair unavailable', e); BUILT.delete(geo); return null; }));
  return BUILT.get(geo);
}

function build(geo, skel, mask, tex) {
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  const n = P.count, V = THREE.Vector3;
  const boneIdx = (name) => skel.bones.findIndex((b) => b.name.replace(/^mixamorig:?/, '') === name);
  // where a bone is in the model's own space at rest (the skeleton's bind pose)
  const bone = (name, fallback = null) => { const i = boneIdx(name); return i < 0 ? fallback : new V().setFromMatrixPosition(skel.boneInverses[i].clone().invert()); };
  const H = bone('Head'), E = bone('head_end', H.clone().add(new V(0, 0.21, 0))), NK = bone('neck', H.clone().add(new V(0, -0.04, 0))), S2 = bone('Spine02', NK.clone().add(new V(0, -0.15, 0)));
  const headI = boneIdx('Head'), limb = skel.bones.map((b) => LIMB.test(b.name));

  // ---- how much of each point is hair: the mask where it is painted, the same for every copy of a point (seams) ----
  const hw = new Float32Array(n), uv = new THREE.Vector2();
  const at = (x, y) => mask.d[(clamp(y, 0, mask.h - 1) * mask.w + clamp(x, 0, mask.w - 1)) * 4];
  for (let i = 0; i < n; i++) {
    uv.fromBufferAttribute(UV, i); const fx = uv.x * mask.w - 0.5, fy = uv.y * mask.h - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const m = (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
    hw[i] = sstep(70, 180, m);
  }
  const weld = new Map(), key = (i) => `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`;
  for (let i = 0; i < n; i++) { const k = key(i); weld.set(k, Math.max(weld.get(k) || 0, hw[i])); }
  for (let i = 0; i < n; i++) hw[i] = weld.get(key(i));
  const hw0 = hw.slice();   // (the mask's own say, before the skirt is told apart: how far the curls reached)
  // the bone each point leans on most
  const main = new Uint16Array(n);
  for (let i = 0; i < n; i++) { let b = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; b = SI.getComponent(i, k); } } main[i] = b; }
  // What moves with her legs is mostly her skirt: the mask (made for the dye) takes in dark folds of some skirts, and
  // moving those would turn bits of skirt inside out. Meshy hung the ends of some curls on her legs too, so there a
  // point is only hair if it is painted the colour of hair (a warm brown, not black, red or a shadow).
  const leg = skel.bones.map((b) => /UpLeg|Leg|Foot|Toe/.test(b.name)), hsv = {};
  const hairy = (i, dark) => {
    if (!tex) return false;
    const x = clamp(Math.floor(UV.getX(i) * tex.w), 0, tex.w - 1), y = clamp(Math.floor(UV.getY(i) * tex.h), 0, tex.h - 1), o = (y * tex.w + x) * 4;
    new THREE.Color(tex.d[o] / 255, tex.d[o + 1] / 255, tex.d[o + 2] / 255).getHSL(hsv);
    return hsv.h > 0.03 && hsv.h < 0.13 && hsv.s > 0.2 && hsv.l > dark && hsv.l < 0.45;
  };
  // (and the same for anything round her hips, whichever bone it moves with)
  const hipsY = bone('Hips', new V(0, 0.45, 0)).y + 0.05;
  for (let i = 0; i < n; i++) if ((leg[main[i]] || P.getY(i) < hipsY) && hw[i] > 0 && !hairy(i, 0.06)) hw[i] = 0;
  // (below her jaw, where hair is tucked away, a dark gown's black or a deep red is not taken for hair either)
  for (let i = 0; i < n; i++) if (P.getY(i) < H.y - 0.005 && hw[i] > 0 && !hairy(i, 0.035)) hw[i] = 0;

  // ---- the head: its middle and the hair on it ----
  const p = new V();
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = -1e9, low = 1e9;
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i);
    if (p.y > H.y + 0.06 && p.y < H.y + 0.14 && Math.hypot(p.x - H.x, p.z - H.z) < 0.25) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    if (hw[i] > 0.5) { if (Math.hypot(p.x - H.x, p.z - H.z) < 0.3) top = Math.max(top, p.y); low = Math.min(low, p.y); }
  }
  const C = new V((x0 + x1) / 2, H.y + 0.43 * (Math.max(top, E.y) - H.y), (z0 + z1) / 2 - 0.01);
  const yCut = H.y - 0.005;   // above: the crown; below: tucked away under the locks

  // ---- the body hair rests on: how far out from her middle it reaches, all the way round, height by height ----
  const TB = 48, DY = 0.01, YB = Math.ceil((C.y + 0.3) / DY);
  const prof = Array.from({ length: YB }, () => new Float32Array(TB).fill(-1));
  const thOf = (x, z) => Math.atan2(x - C.x, -(z - C.z));   // 0 straight behind her, +/- round to her front
  const tb = (th) => ((Math.round((th / TAU) * TB) % TB) + TB) % TB;
  // (above her neck only her cheeks and jaw count, for the locks that frame her face: the crown sees to the rest, and
  // a tiara or her face must not count as something behind her head)
  const neckTop = NK.y + 0.03, shoulders = ['LeftArm', 'RightArm'].map((b) => bone(b)).filter(Boolean);
  const shoulderY = Math.max(...shoulders.map((b) => b.y), NK.y - 0.06) - 0.02;
  const nearShoulder = (q) => shoulders.some((b) => q.y > b.y - 0.01 && b.distanceTo(q) < 0.06);   // (the top of a puff sleeve: hair falls over it, not through it)
  for (let i = 0; i < n; i++) {
    if (hw[i] > 0.15) continue;
    p.fromBufferAttribute(P, i); if (limb[main[i]] && !nearShoulder(p)) continue; const yb = Math.floor(p.y / DY); if (yb < 0 || yb >= YB) continue;
    const th = thOf(p.x, p.z); if (p.y > neckTop && (p.y > C.y || Math.abs(th) < 1.75)) continue;
    const r = Math.hypot(p.x - C.x, p.z - C.z), b = tb(th); if (r > prof[yb][b]) prof[yb][b] = r;
  }
  for (let y = 0; y < YB; y++) {   // where nothing was found (under the hair the model has no neck or back): as slim as the slimmest part found at that height
    const row = prof[y], known = row.filter((v) => v >= 0), fill = y * DY > neckTop ? 0 : known.length ? Math.min(...known) : 0.05;
    for (let b = 0; b < TB; b++) if (row[b] < 0) row[b] = fill;
  }
  // smoothed into one easy shape: the most of each neighbourhood (a little round and up and down), then softened up and
  // down, never inside what was measured (lace, a bow and a seam change from one height to the next; hair doesn't)
  const dil = prof.map((row, y) => row.map((v, b) => { let m = v; for (let dy = -3; dy <= 3; dy++) { const r2 = prof[clamp(y + dy, 0, YB - 1)]; m = Math.max(m, r2[b], r2[(b + 1) % TB], r2[(b + TB - 1) % TB]); } return m; }));
  const profS = dil.map((row, y) => row.map((v, b) => { let t = 0; for (let dy = -3; dy <= 3; dy++) t += dil[clamp(y + dy, 0, YB - 1)][b]; return Math.max(prof[y][b], t / 7); }));
  const body = (th, y) => {   // the body's reach at azimuth th and height y, between bins
    const yf = clamp(y / DY - 0.5, 0, YB - 1.001), y0 = Math.floor(yf), ty = yf - y0, bf = ((th / TAU) * TB % TB + TB) % TB, b0 = Math.floor(bf) % TB, b1 = (b0 + 1) % TB, tx = bf - Math.floor(bf);
    const r0 = profS[y0][b0] * (1 - tx) + profS[y0][b1] * tx, r1 = profS[y0 + 1][b0] * (1 - tx) + profS[y0 + 1][b1] * tx;
    return r0 * (1 - ty) + r1 * ty;
  };

  // ---- the crown: a smooth shell through the curls, by direction from the head's middle ----
  const AT = 36, AP = 18, bins = Array.from({ length: AT * AP }, () => []);
  const dirBin = (d) => { const th = Math.atan2(d.x, -d.z), ph = Math.asin(clamp(d.y, -1, 1)); return [((th / TAU) * AT % AT + AT) % AT, clamp((ph / Math.PI + 0.5) * AP - 0.5, 0, AP - 1)]; };
  const d = new V();
  for (let i = 0; i < n; i++) {
    if (hw[i] < 0.5) continue; p.fromBufferAttribute(P, i); if (p.y < yCut) continue;
    d.subVectors(p, C); const r = d.length(); d.divideScalar(r); const [a, b] = dirBin(d);
    bins[Math.round(b) * AT + (Math.round(a) % AT)].push(r);
  }
  // a low share of each direction's curls on the sides (sleek over the ears), more on top (volume at the crown)
  const shell = new Float32Array(AT * AP).fill(-1);
  for (let b = 0; b < AP; b++) {
    const sinp = Math.sin(((b + 0.5) / AP - 0.5) * Math.PI), q = 0.3 + 0.38 * sstep(0.1, 0.9, sinp);
    for (let a = 0; a < AT; a++) { const L = bins[b * AT + a]; if (L.length < 3) continue; L.sort((u, v) => u - v); shell[b * AT + a] = L[Math.floor(q * (L.length - 1))]; }
  }
  const known = shell.map((v) => v > 0);
  if (!known.some(Boolean)) return null;
  for (let it = 0; it < 200; it++) {   // the face has no hair: fill its directions smoothly from around it
    let left = 0;
    for (let b = 0; b < AP; b++) for (let a = 0; a < AT; a++) {
      const i = b * AT + a; if (known[i]) continue;
      let s = 0, c = 0; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const bb = b + db; if (bb < 0 || bb >= AP) continue; const v = shell[bb * AT + ((a + da + AT) % AT)]; if (v > 0) { s += v; c++; } }
      if (c) shell[i] = s / c; else left++;
    }
    if (!left) break;
  }
  for (let pass = 0; pass < 3; pass++) {   // and smooth it, so the crown is one soft shape
    const prev = shell.slice();
    for (let b = 0; b < AP; b++) for (let a = 0; a < AT; a++) {
      let s = 0, c = 0; for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) { const bb = clamp(b + db, 0, AP - 1); s += prev[bb * AT + ((a + da + AT) % AT)]; c++; }
      shell[b * AT + a] = s / c;
    }
  }
  const crown = (dn) => {   // the shell's distance from the middle in direction dn (unit)
    const [af, bf] = dirBin(dn), a0 = Math.floor(af) % AT, a1 = (a0 + 1) % AT, ta = af - Math.floor(af), b0 = Math.floor(bf), b1 = Math.min(AP - 1, b0 + 1), tb2 = bf - b0;
    return (shell[b0 * AT + a0] * (1 - ta) + shell[b0 * AT + a1] * ta) * (1 - tb2) + (shell[b1 * AT + a0] * (1 - ta) + shell[b1 * AT + a1] * ta) * tb2;
  };
  const R0 = crown(new V(0, 1, 0));
  // the crown's reach out from the middle line at azimuth th and height y (where the locks start falling from)
  const crownAt = (th, y) => {
    let ph = Math.asin(clamp((y - C.y) / R0, -1, 1)), R = R0;
    for (let k = 0; k < 4; k++) { const dn = new V(Math.sin(th) * Math.cos(ph), Math.sin(ph), -Math.cos(th) * Math.cos(ph)); R = crown(dn); ph = Math.asin(clamp((y - C.y) / R, -1, 1)); }
    return Math.abs(y - C.y) < R ? R * Math.cos(ph) : 0;
  };

  // ---- the body points hair rests on (not arms or legs), in a grid, for the nearest one's skin weights ----
  const CELL = 0.03, grid = new Map(), ck = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
  for (let i = 0; i < n; i += 2) { if (hw[i] >= 0.15 || limb[main[i]]) continue; const k = ck(P.getX(i), P.getY(i), P.getZ(i)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  const nearestBody = (x, y, z) => {
    let best = -1, bd = 1e9;
    for (let ring = 1; ring <= 6 && best < 0; ring++) {
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
      for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (let c = -ring; c <= ring; c++) {
        const L = grid.get(`${cx + a},${cy + b},${cz + c}`); if (!L) continue;
        for (const i of L) { const dx = P.getX(i) - x, dy = P.getY(i) - y, dz = P.getZ(i) - z, dd = dx * dx + dy * dy + dz * dz; if (dd < bd) { bd = dd; best = i; } }
      }
    }
    return best;
  };
  // the k nearest points of her gown that are surely not hair
  const nearestBodyK = (x, y, z, k) => {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL), found = [];
    for (let ring = 1; ring <= 4 && found.length < k; ring++) {
      found.length = 0;
      for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (let c = -ring; c <= ring; c++) {
        const L = grid.get(`${cx + a},${cy + b},${cz + c}`); if (!L) continue;
        for (const i of L) if (hw[i] < 0.02) { const dx = P.getX(i) - x, dy = P.getY(i) - y, dz = P.getZ(i) - z; found.push([dx * dx + dy * dy + dz * dz, i]); }
      }
    }
    return found.sort((u, v) => u[0] - v[0]).slice(0, k).map((e) => e[1]);
  };
  // mix skin weights: [[bone, weight], ...] from several sources, each with a share; the four strongest, adding to one
  const mixWeights = (parts) => {
    const out = new Map(); for (const [i, share] of parts) for (let k = 0; k < 4; k++) { const j = SI.getComponent(i, k), w = SW.getComponent(i, k) * share; if (w > 0) out.set(j, (out.get(j) || 0) + w); }
    return out;
  };
  const top4 = (m) => { const t = [...m.entries()].sort((u, v) => v[1] - u[1]).slice(0, 4), s = t.reduce((a, e) => a + e[1], 0) || 1; while (t.length < 4) t.push([0, 0]); return [t.map((e) => e[0]), t.map((e) => e[1] / s)]; };

  // ---- the straightened model ----
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), sh = new Float32Array(n * 2), si2 = new Uint16Array(n * 4), sw2 = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { si2[i * 4 + k] = SI.getComponent(i, k); sw2[i * 4 + k] = SW.getComponent(i, k); }
  const uv2 = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv2[i * 2] = UV.getX(i); uv2[i * 2 + 1] = UV.getY(i); }   // (the model's own attributes may be interleaved: count, not array length)
  const o = new V(), on = new V(), t1 = new V(), t2 = new V();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i); on.fromBufferAttribute(N, i); const w = hw[i];
    if (w > 0) {
      d.subVectors(p, C).normalize();
      const k = sstep(yCut - 0.035, yCut, p.y);
      // on the crown: onto the shell (a hair fuller at the top and back)
      const vol = 0.004 * sstep(0.0, 0.7, d.y) + 0.003 * sstep(0, 1, -d.z);
      t1.copy(C).addScaledVector(d, crown(d) + vol);
      // below it: flat against her neck and back
      const th = thOf(p.x, p.z), rb = Math.min(body(th, p.y) + 0.004, Math.hypot(p.x - C.x, p.z - C.z));   // (only ever tucked in, never out)
      t2.set(C.x + Math.sin(th) * rb, p.y, C.z - Math.cos(th) * rb);
      o.lerpVectors(t2, t1, k); p.lerp(o, w);
      const nn = new V(Math.sin(th), 0, -Math.cos(th)).lerp(d, k).normalize(); on.lerp(nn, w).normalize();
      sh[i * 2] = w; sh[i * 2 + 1] = k;
      // tucked against her, it moves with what it rests on (Meshy hung many curls on her arms: tucked in, they would swing
      // out with them)
      const tk = w * (1 - k);
      if (tk > 0.01) { const j = nearestBody(p.x, p.y, p.z); if (j >= 0) { const [ji, jw] = top4(mixWeights([[i, 1 - tk], [j, tk]])); for (let c = 0; c < 4; c++) { si2[i * 4 + c] = ji[c]; sw2[i * 4 + c] = jw[c]; } } }
    }
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; nor[i * 3] = on.x; nor[i * 3 + 1] = on.y; nor[i * 3 + 2] = on.z;
  }
  const g2 = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) g2.setAttribute(name, attr);
  g2.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g2.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g2.setAttribute('aStraight', new THREE.BufferAttribute(sh, 2));
  // Below her shoulders the tucked hair lies on her gown, where the curls were longer or wider than the locks: it takes
  // the gown's own colour there (the nearest point of the gown's picture), so no brown patch or hole shows past the locks
  const fab = new Float32Array(n * 4);
  if (tex) {
    const col = new THREE.Color(), cache = new Map();
    const texAt = (j) => { if (cache.has(j)) return cache.get(j); const x = clamp(Math.floor(UV.getX(j) * tex.w), 0, tex.w - 1), y = clamp(Math.floor(UV.getY(j) * tex.h), 0, tex.h - 1), o = (y * tex.w + x) * 4; col.setRGB(tex.d[o] / 255, tex.d[o + 1] / 255, tex.d[o + 2] / 255, THREE.SRGBColorSpace); const v = [col.r, col.g, col.b]; cache.set(j, v); return v; };
    for (let i = 0; i < n; i++) {
      const w = hw[i], y = P.getY(i), f = w * sstep(shoulderY + 0.01, shoulderY - 0.04, y);
      if (f < 0.01) continue;
      // (the middle colour of the gown's points nearby that are surely not hair, so a stray dark texel at the hair's edge
      // or a seam doesn't decide it)
      const near = nearestBodyK(P.getX(i), y, P.getZ(i), 7); if (!near.length) continue;
      const cs = near.map(texAt).sort((u, v) => (u[0] + u[1] + u[2]) - (v[0] + v[1] + v[2])), [r, g, b] = cs[Math.floor(cs.length / 2)];
      fab[i * 4] = r; fab[i * 4 + 1] = g; fab[i * 4 + 2] = b; fab[i * 4 + 3] = f;
    }
  }
  g2.setAttribute('aFabric', new THREE.BufferAttribute(fab, 4));
  g2.setAttribute('skinIndex', new THREE.BufferAttribute(si2, 4)); g2.setAttribute('skinWeight', new THREE.BufferAttribute(sw2, 4));
  // where tucked hair met her sleeve (Meshy hung many curls on her arms), the joining triangles are left out: tucked in,
  // the hair moves with her body and would stretch out to her arm whenever it moved
  const tucked = (i) => hw[i] > 0.5 && P.getY(i) < yCut, arm = (i) => hw[i] < 0.5 && limb[main[i]], I = geo.index, keep = [];
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!(v.some(tucked) && v.some(arm))) keep.push(...v); }
  g2.setIndex(keep); g2.boundingSphere = geo.boundingSphere; g2.boundingBox = geo.boundingBox;

  // ---- the locks ----
  // the hair's length: as long as her curls reach on most gowns, never longer than her waist (she sits down), and
  // for a gown with her hair tied up (the pop-star ponytail, the riding plait) as long as the others
  const waist = bone('Hips', new V(0, 0.45, 0)).y;
  const tipY = clamp(low, waist + 0.03, S2.y - 0.08);
  // and at the back at least as long as the curls were just there (Meshy did not model her gown under her hair, so the
  // locks cover what the curls covered), down to below her waist at most
  const curlEnd = (th) => { let m = 1e9; for (let i = 0; i < n; i += 2) { if (hw0[i] < 0.5) continue; const x = P.getX(i), z = P.getZ(i); if (Math.hypot(x - C.x, z - C.z) < 0.03) continue; let dt = Math.abs(thOf(x, z) - th); dt = Math.min(dt, TAU - dt); if (dt < 0.3) m = Math.min(m, P.getY(i)); } return m; };
  const LOCKS = [];
  const NB = 9, span = 112 / 180 * Math.PI;
  for (let i = 0; i < NB; i++) {
    const f = i / (NB - 1) * 2 - 1, th = f * span, mid = 1 - Math.abs(f), layer = i % 2 ? 0.0035 : 0, t = 0.016;
    const end = Math.min(tipY, Math.max(curlEnd(th) - 0.015, waist - 0.09));
    LOCKS.push({ th, y0: C.y + 0.07, y1: end - 0.03 * Math.pow(mid, 1.4) + (i % 2 ? 0.004 : 0), w: 0.1 - 0.014 * Math.abs(f), t, layer, tuck: 0.002 });
  }
  for (const sx of [-1, 1]) {   // framing her face: from her temples, down past her cheeks onto her chest
    LOCKS.push({ th: sx * 2.05, y0: C.y + 0.06, y1: S2.y - 0.005, w: 0.066, t: 0.015, layer: 0.001, tuck: 0.002, face: true });
    LOCKS.push({ th: sx * 2.3, y0: C.y + 0.06, y1: S2.y + 0.03, w: 0.046, t: 0.013, layer: 0.004, tuck: 0.0, face: true });
  }
  const lp = [], li = [], lsi = [], lsw = [], M = 10, SEG = 22;
  // the locks' skin weights: the head's at the top, then what each part rests on
  const weightsAt = (q) => {
    const b = sstep(NK.y + 0.035, NK.y - 0.045, q.y), out = new Map();
    if (b < 1) out.set(headI, 1 - b);
    if (b > 0) { const j = nearestBody(q.x, q.y, q.z); if (j >= 0) for (const [bi, w] of mixWeights([[j, b]])) out.set(bi, (out.get(bi) || 0) + w); else out.set(headI, 1); }
    const [ji, jw] = top4(out); lsi.push(...ji); lsw.push(...jw);
  };
  const cen = new V(), prevC = new V(), dir = new V(), out = new V(), side = new V(), q = new V();
  for (const L of LOCKS) {
    const base = lp.length / 3, rad = new V(Math.sin(L.th), 0, -Math.cos(L.th)), tan = new V(Math.cos(L.th), 0, Math.sin(L.th));
    // how far out the lock hangs, height by height: as far out as the crown or the body there (never inside them), never
    // coming in faster than hair falls, and smoothed so it falls in one easy line rather than over every bump of the gown
    const env = [], reach = [];
    for (let s = 0; s <= SEG; s++) { const y = L.y0 + (L.y1 - L.y0) * s / SEG; env.push(Math.max(y > yCut - 0.03 ? crownAt(L.th, y) : 0, body(L.th, y) + 0.012)); }
    // (above her shoulders it may come in gently, under the crown; below them it hangs straight down)
    for (let s = 0; s <= SEG; s++) { const y = L.y0 + (L.y1 - L.y0) * s / SEG; reach.push(s ? Math.max(env[s], reach[s - 1] - (y > shoulderY ? 0.4 * Math.abs(L.y1 - L.y0) / SEG : 0)) : env[s]); }
    for (let pass = 0; pass < 8; pass++) { const r0 = reach.slice(); for (let s = 1; s < SEG; s++) if (L.y0 + (L.y1 - L.y0) * s / SEG < C.y) reach[s] = Math.max(env[s], (r0[s - 1] + 2 * r0[s] + r0[s + 1]) / 4); reach[SEG] = Math.max(env[SEG], (r0[SEG - 1] + r0[SEG]) / 2); }
    const ring = [];
    for (let s = 0; s <= SEG; s++) {
      const u = s / SEG, y = L.y0 + (L.y1 - L.y0) * u;
      // the top of a lock starts thin and flush with the crown's surface, and thickens as it falls away from it
      const thk0 = L.t * (0.25 + 0.75 * sstep(0.0, 0.35, u)), tuck = L.tuck + (L.face ? 0.006 : 0.014) * sstep(C.y - 0.015, C.y + 0.05, y);   // (inside the crown above its widest point: the lock comes out from under it there)
      ring.push([y, reach[s] + thk0 * 0.5 + L.layer * sstep(0.05, 0.4, u) - tuck, u, thk0]);
    }
    for (let s = 0; s <= SEG; s++) {
      const [y, r, u, thk0] = ring[s];
      cen.set(C.x + rad.x * r, y, C.z + rad.z * r);
      const nb = ring[Math.min(SEG, s + 1)], pb = ring[Math.max(0, s - 1)];
      dir.set(rad.x * (nb[1] - pb[1]), nb[0] - pb[0], rad.z * (nb[1] - pb[1])).normalize();
      out.copy(rad).addScaledVector(dir, -rad.dot(dir)).normalize(); side.copy(tan);
      // wide at the top, the fullest a third of the way down, and narrowing to a rounded tip
      const taper = 1 - 0.62 * sstep(0.72, 1, u),   // (version 143: the tips narrow to a soft, rounded end, so the hem falls in an even curve, not a zigzag)
            wid = L.w * (0.92 + 0.12 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5)) * taper, thk = thk0 * (0.4 + 0.6 * taper);
      for (let k = 0; k < M; k++) {
        const a = k / M * TAU, cu = Math.cos(a), sv = Math.sin(a);
        q.copy(cen).addScaledVector(side, cu * wid * 0.5).addScaledVector(out, sv * thk * 0.5 * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - cu * cu))));
        q.addScaledVector(out, -0.004 * cu * cu);   // (each lock's edges lie a touch closer in: a soft, rounded lock, not a flat strip)
        lp.push(q.x, q.y, q.z); weightsAt(q);
      }
    }
    for (let s = 0; s < SEG; s++) for (let k = 0; k < M; k++) { const a = base + s * M + k, b = base + s * M + (k + 1) % M, c = a + M, e = b + M; li.push(a, c, b, b, c, e); }
    const tip = lp.length / 3, last = ring[SEG];   // close the point
    lp.push(C.x + rad.x * last[1], last[0] - 0.006, C.z + rad.z * last[1]); weightsAt(q.set(lp[lp.length - 3], lp[lp.length - 2], lp[lp.length - 1]));
    for (let k = 0; k < M; k++) li.push(base + SEG * M + k, tip, base + SEG * M + (k + 1) % M);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(lsi, 4)); lg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(lsw, 4));
  lg.setIndex(li); lg.computeVertexNormals();
  return { geo: g2, locks: lg, C, R: R0 };
}

// the locks' own material: the character's material (cel shading in the ink look) with no picture, coloured by the
// dye's shader as hair everywhere
function locksMaterial(make, U) {
  const m = make(null), prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vBindPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBindPos = position;');
    sh.fragmentShader = 'varying vec3 vBindPos;\n' + HAIR_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = strandColour(vBindPos, 0.0);
      if (hairOn > 0.5) diffuseColor.rgb = dyeHair(diffuseColor.rgb, vBindPos.y);`);
  };
  m.customProgramCacheKey = () => key + 'hair-locks';
  return m;
}
// shared by the model's own shader (hairDye) and the locks': the colour of straight hair at a point of the model at
// rest (strands running down from the crown, the shine of a glossy band round it, darker where it is tucked under)
const HAIR_GLSL = `uniform vec3 hairBase; uniform vec3 hairC; uniform float hairR;
uniform vec3 hairTint; uniform float hairOn; uniform float hairRainbow; uniform vec2 hairSpan; uniform vec3 hairLift;
vec3 strandColour(vec3 p, float under) {
  vec3 d = p - hairC; float th = atan(d.x, -d.z);
  float s = 0.5 + 0.22 * sin(th * 37.0 + sin(d.y * 23.0) * 0.8) + 0.16 * sin(th * 83.0 + 1.3 + d.y * 9.0) + 0.12 * sin(th * 151.0 + 4.1);
  float topk = smoothstep(0.6, 0.97, d.y / hairR);   // (the strands fade out on the very top, where they would meet in a whorl)
  float l = mix(0.86 + 0.26 * s, 1.0, topk);
  float ry = d.y / hairR - 0.42; l += exp(-ry * ry * 60.0) * (0.3 + 0.5 * s) * (1.0 - topk);   // the shine round the crown
  return hairBase * 0.62 * l * mix(1.0, 0.6, under);
}
vec3 dyeHair(vec3 c, float y) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); vec3 tint = hairTint;
  if (hairRainbow > 0.5) { float h = fract((hairSpan.y - y) / (hairSpan.y - hairSpan.x) * 1.8); tint = pow(clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0) * 0.8 + 0.15, vec3(2.2)); }
  return tint * clamp(l / hairLift.x, hairLift.y, hairLift.z);
}
`;

// One gown's straight hair on one copy of the model. set(true) builds it the first time (a moment's work, in the
// background: until then the curls stay), then swaps the straightened geometry in and shows the locks. `make(map)`
// makes the character's material (the locks get one with no picture).
function straightHair(r, U, maskUrl, make) {
  const skin = r.skins[0], curly = skin.geometry;
  let want = false, made = null, locks = null, asked = false;
  const apply = () => {
    if (!made) return;
    skin.geometry = want ? made.geo : curly; locks.visible = want; U.hairStraight.value = want ? 1 : 0;
  };
  // (the build is asked for once, from the model as it came: by the time anyone waits on it, the straightened geometry is on)
  let jobP = null; const job = () => jobP || (jobP = built(skin, maskUrl, curly));
  return {
    set(on) {
      want = !!on; apply();
      if (want && !made && !asked) {
        asked = true;
        job().then((b) => {
          if (!b) { asked = false; jobP = null; return; }
          made = b; U.hairC.value.copy(b.C); U.hairR.value = b.R;
          locks = new THREE.SkinnedMesh(b.locks, locksMaterial(make, U));
          locks.name = 'straight-locks'; locks.frustumCulled = false; locks.castShadow = true; locks.receiveShadow = false;
          locks.position.copy(skin.position); locks.quaternion.copy(skin.quaternion); locks.scale.copy(skin.scale);
          skin.parent.add(locks); locks.bind(skin.skeleton, skin.bindMatrix);
          apply();
        });
      }
    },
    get on() { return want; },
    ready: () => !!made,
    whenReady: () => job().then(() => new Promise((r) => setTimeout(r, 0))),
  };
}

export { HAIR_GLSL, straightHair };
