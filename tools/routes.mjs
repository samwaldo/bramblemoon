// Walks every friend's routes through the real world, looking for stretches that pass through something solid (version
// 142). For every room, it plans the routes a friend would take from that room's middle to every spot in every room
// (and, with ALL=1, from every spot), then sweeps a body-sized slice (knee to chest, a friend's width) along each
// walking stretch against the actual triangles of the built world: walls, furniture, trees, rocks, buildings. Steps
// through doors and portals, and the last little hop onto a seat or a bed, are left out (those go into things on
// purpose). Floor taps (sending a picked friend to a point) are checked too, from a grid of taps over each place.
//   node tools/routes.mjs http://localhost:8768/index.html [out.json]
// Prints each solid that a route goes through, with how many routes and one example. Version 142 fixed the worst (the
// festival tree, the ballroom's rose pots, the Great Hall's benches, the inn's stools, the village's tubs,
// the Dream Room's pillars, the island's crystals; open-floor places now keep a body's width off their posts and can
// go round by several open points); the places still brushed are listed in tools/routes_known.json, and the test
// fails on a route through anything solid somewhere new, or a spot nobody can reach. KNOWN=write rewrites that list.
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, url, outFile] = process.argv;
const { browser, page, errors } = await openGame(url, { width: 800, height: 600, init: () => {
  globalThis.__TRACE = true;   // (__TRACE: batches remember the code line that made each part)
  let t = 1234567; Math.random = () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };   // (the same dice every run: gems, presents and wandering friends land in the same places, so two runs compare)
} });
page.setDefaultTimeout(0);
const res = await page.evaluate(async (OPT) => {
  const ALL = OPT.all;
  const c = window.__castle, THREE = c.THREE; document.getElementById('gateBtn').click(); c.DEBUG.speed = 0; c.sim(0.5, 1 / 10, true);
  c.UI.setOutside(false); c.sim(0.2, 1 / 10, true);   // (the showpiece castle seen from outside lifts off: friends walk inside it)
  c.scene.updateMatrixWorld(true);
  const placeGroups = new Set(Object.values(c.PLACES).map((p) => p.group).filter(Boolean));
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible && !placeGroups.has(q)) return false; return true; };
  const groupPlace = new Map(Object.entries(c.PLACES).filter(([, p]) => p.group).map(([id, p]) => [p.group, id]));
  const label = (o) => { const parts = []; let place = 'castle'; for (let q = o; q; q = q.parent) { if (q.name && parts.length < 3) parts.push(q.name); if (groupPlace.has(q)) { place = groupPlace.get(q); break; } } return place + ' ' + (parts.join('<') || o.type) + (o.userData.src ? ' ' + o.userData.src : ''); };
  // ---- the world's upright triangles, in a 2D grid of 0.5 cells ----
  const CELL = 0.5, cells = new Map(), T = [], src = [], names = [];
  const key = (i, j) => i * 100000 + j;
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), im = new THREE.Matrix4();
  // left out: the friends themselves, and the drawbridge and portcullis (friends wait for them to open before crossing)
  const agentRoots = new Set([...c.AGENTS.map((a) => a.root), c.BRIDGE.hinge, c.BRIDGE.port3d].filter(Boolean));
  const isAgent = (o) => { for (let q = o; q; q = q.parent) if (agentRoots.has(q)) return true; return false; };
  c.scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position || isAgent(o)) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.visible === false || !shown(o) || m.depthWrite === false || (m.transparent && m.opacity < 0.6) || o.userData.walkThrough) return;
    if (o.isInstancedMesh && o.userData.noAO && !o.castShadow) return;   // (flowers and grass: friends wade through them)
    const g = o.geometry, pos = g.attributes.position, idx = g.index, count = idx ? idx.count : pos.count, inst = o.isInstancedMesh ? o.count : 1;
    const mi = names.length; names.push(label(o));
    const srcs = o.userData.srcs; let srcAt = null; if (srcs) { srcAt = []; for (const [cnt, s] of srcs) for (let k = 0; k < cnt / 3; k++) srcAt.push(s); }
    for (let k = 0; k < inst; k++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, im); M.multiply(im); }
      for (let t = 0; t < count; t += 3) {
        for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, idx ? idx.getX(t + j) : t + j).applyMatrix4(M);
        const y0 = Math.min(v[0].y, v[1].y, v[2].y), y1 = Math.max(v[0].y, v[1].y, v[2].y);
        if (y1 - y0 < 0.12) continue;   // (flat things: floors, rugs, table tops; their upright edges are separate faces)
        e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); n.crossVectors(e1, e2); const a2 = n.length(); if (a2 < 1e-6) continue;
        if (Math.abs(n.y / a2) > 0.8) continue;
        const ti = T.length / 9; T.push(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z, v[2].x, v[2].y, v[2].z); src.push(mi * 1 + (srcAt && !idx ? 0 : 0)); if (srcAt && !idx) src[ti] = [mi, srcAt[t / 3]];
        const xa = Math.floor(Math.min(v[0].x, v[1].x, v[2].x) / CELL), xb = Math.floor(Math.max(v[0].x, v[1].x, v[2].x) / CELL);
        const za = Math.floor(Math.min(v[0].z, v[1].z, v[2].z) / CELL), zb = Math.floor(Math.max(v[0].z, v[1].z, v[2].z) / CELL);
        if ((xb - xa + 1) * (zb - za + 1) > 4000) continue;   // (the sky and the far hills)
        for (let i = xa; i <= xb; i++) for (let j = za; j <= zb; j++) { const kk = key(i, j); let L = cells.get(kk); if (!L) cells.set(kk, L = []); L.push(ti); }
      }
    }
  });
  // does the segment p->q cross triangle ti? (Moller-Trumbore, segment form)
  const hit = (px, py, pz, qx, qy, qz, ti) => {
    const o = ti * 9, ax = T[o], ay = T[o + 1], az = T[o + 2];
    const e1x = T[o + 3] - ax, e1y = T[o + 4] - ay, e1z = T[o + 5] - az, e2x = T[o + 6] - ax, e2y = T[o + 7] - ay, e2z = T[o + 8] - az;
    const dx = qx - px, dy = qy - py, dz = qz - pz;
    const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-9) return false;
    const f = 1 / det, sx = px - ax, sy = py - ay, sz = pz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return false;
    const qx2 = sy * e1z - sz * e1y, qy2 = sz * e1x - sx * e1z, qz2 = sx * e1y - sy * e1x, w = f * (dx * qx2 + dy * qy2 + dz * qz2); if (w < 0 || u + w > 1) return false;
    const t = f * (e2x * qx2 + e2y * qy2 + e2z * qz2); return t >= 0 && t <= 1;
  };
  // sweep a friend's body along a to b (heights above the ground there; two sides 0.16 apart)
  const HEIGHTS = [0.35, 0.8], SIDE = OPT.side;   // (a friend's middle: brushing a wall with a sleeve is not walking through it)
  const sweep = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); if (len < 0.05) return null;
    const sx = -dz / len * SIDE, sz = dx / len * SIDE, steps = Math.ceil(len / 0.15);
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps;
      const x0 = a.x + dx * t0, z0 = a.z + dz * t0, x1 = a.x + dx * t1, z1 = a.z + dz * t1;
      const g0 = a.y + (b.y - a.y) * t0 + c.groundAt(x0, z0), g1 = a.y + (b.y - a.y) * t1 + c.groundAt(x1, z1);
      const L = new Set(); for (const [x, z] of [[x0, z0], [x1, z1]]) for (const ox of [-1, 0, 1]) for (const oz of [-1, 0, 1]) { const C = cells.get(key(Math.floor(x / CELL) + ox, Math.floor(z / CELL) + oz)); if (C) for (const ti of C) L.add(ti); }
      for (const ti of L) for (const h of HEIGHTS) for (const side of [-1, 1]) {
        if (hit(x0 + sx * side, g0 + h, z0 + sz * side, x1 + sx * side, g1 + h, z1 + sz * side, ti)) return { ti, at: [+x0.toFixed(2), +z0.toFixed(2)], h: +(g0 + h).toFixed(2), ty: [Math.min(T[ti * 9 + 1], T[ti * 9 + 4], T[ti * 9 + 7]), Math.max(T[ti * 9 + 1], T[ti * 9 + 4], T[ti * 9 + 7])].map((y) => +y.toFixed(2)) };
        // and across the body, so a thin post between the two sides is found too
        if (side === 1 && hit(x0 - sx, g0 + h, z0 - sz, x0 + sx, g0 + h, z0 + sz, ti)) return { ti, at: [+x0.toFixed(2), +z0.toFixed(2)], h: +(g0 + h).toFixed(2), ty: [Math.min(T[ti * 9 + 1], T[ti * 9 + 4], T[ti * 9 + 7]), Math.max(T[ti * 9 + 1], T[ti * 9 + 4], T[ti * 9 + 7])].map((y) => +y.toFixed(2)) };
      }
    }
    return null;
  };
  // things a friend may brush through on purpose: reeds, and the whale far out in the lagoon (it swims round, so where
  // the test finds it is not where it is)
  const ALLOW = [/places\/lake\.js:79\b/, /places\/lagoon\.js:180\b/];
  // ---- the routes ----
  const a = c.AGENTS.find((x) => x.id === 'julia'), save = { pos: a.pos.clone(), spot: a.spot, mode: a.mode, path: a.path, pi: a.pi, level: a.level, dest: a.dest };
  const rooms = [...new Set(c.SPOTS.map((s) => s.room))];
  const byRoom = new Map(rooms.map((r) => [r, c.SPOTS.filter((s) => s.room === r)]));
  const starts = []; for (const r of rooms) { const S = byRoom.get(r); if (ALL) starts.push(...S); else starts.push(S[Math.floor(S.length / 2)]); }
  const found = new Map(), noWay = new Map(); let routes = 0, segs = 0, noRoute = 0;
  const check = (path, from, what) => {
    let prev = from.clone();
    for (let i = 0; i < path.length; i++) {
      const w = path[i], next = path[i + 1];
      const skip = w.hop || w.warp || w.transit || (next && next.warp);
      if (!skip && prev.distanceTo(w.p) < 60) {
        segs++; const h = sweep(prev, w.p);
        if (h) { const s = src[h.ti], k0 = Array.isArray(s) ? names[s[0]] + ' (' + s[1] + ')' : names[s]; if (ALLOW.some((r) => r.test(k0))) { prev = w.p.clone(); continue; } const k = Array.isArray(s) ? names[s[0]] + ' (' + s[1] + ')' : names[s]; const f = found.get(k) || { n: 0, at: {} }; f.n++; const L = `${Math.round(h.at[0] * 2) / 2},${Math.round(h.at[1] * 2) / 2}`; if (!f.at[L]) f.at[L] = { n: 0, ex: `${what}, y ${h.h} (solid ${h.ty}) on ${[prev.x, prev.z].map((x) => x.toFixed(2))}>${[w.p.x, w.p.z].map((x) => x.toFixed(2))}`, path: OPT.paths ? [from, ...path.map((q) => q.p)].map((q) => `${q.x.toFixed(1)},${q.z.toFixed(1)}`).join(' ') : undefined }; f.at[L].n++; found.set(k, f); }
      }
      prev = w.p.clone();
    }
  };
  for (const s0 of starts) {
    for (const s1 of c.SPOTS) {
      if (s1 === s0 || s1.temp) continue;
      a.mode = 'act'; a.spot = s0; a.path = []; a.pi = 0; a.pos.copy(s0.approach); a.level = s0.level || 0;
      const ok = a.startRoute(s1); routes++;
      if (!ok) { noRoute++; const k = `${s0.room} > ${s1.room} (${s1.approach.x.toFixed(1)},${s1.approach.z.toFixed(1)})`; noWay.set(k, (noWay.get(k) || 0) + 1); continue; }
      check(a.path, s0.approach, `${s0.room}>${s1.room}`);
    }
  }
  // ---- floor taps: a grid of taps over each place, from the place's middle ----
  let taps = 0;
  for (const pl of Object.values(c.PLACES)) {
    if (!pl.camera) continue;
    const [x0, x1, z0, z1] = pl.camera.bounds, hub = pl.hub || new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
    for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) {
      const sp = c.standPoint(x, z); if (!sp) continue; const p = new THREE.Vector3(sp[0], 0, sp[1]);
      const s0 = byRoom.get(pl.id === 'castle' ? 'court' : pl.id)?.[0]; if (!s0) continue;
      a.mode = 'act'; a.spot = s0; a.path = []; a.pi = 0; a.pos.copy(s0.approach); a.level = s0.level || 0;
      const spot = { room: sp[2], pos: p.clone(), face: 0, verbs: ['idle'], sp: 'hqf', level: 0, hop: 0, approach: p.clone(), temp: true };
      if (a.startRoute(spot)) { taps++; check(a.path, s0.approach, `tap ${pl.id} ${x.toFixed(0)},${z.toFixed(0)}`); }
    }
  }
  Object.assign(a, save); a.path = save.path;
  return { noWay: [...noWay.entries()].slice(0, 30), routes, segs, noRoute, taps, tris: T.length / 9, found: [...found.entries()].sort((p, q) => q[1].n - p[1].n) };
}, { all: !!process.env.ALL, side: +(process.env.SIDE || 0.1), paths: !!process.env.PATHS });
console.log(`${res.routes} routes (${res.noRoute} with no way), ${res.taps} floor taps, ${res.segs} walking stretches, against ${res.tris} upright triangles`);
if (res.noWay.length) console.log('NO WAY: ' + res.noWay.map(([k, n]) => `${k} x${n}`).join('\n        '));
for (const [k, f] of res.found) { const at = Object.entries(f.at).sort((p, q) => q[1].n - p[1].n); console.log(`${String(f.n).padStart(5)}  ${k}: ${at.length} places\n       ${at.slice(0, 6).map(([l, e]) => `${l} x${e.n} (${e.ex})${e.path ? '\n         route ' + e.path : ''}`).join('\n       ')}`); }
if (outFile) fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
const errs = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404|no route/.test(e));
if (errs.length) console.log('errors:', errs.slice(0, 5).join(' | '));
await browser.close();
// the places where routes still brush something, as known: anything else is new
// (counted per place and thing, so more crossings at a known place, or a new thing crossed there, show up too)
const here = new URL('./routes_known.json', import.meta.url), spots = {};
for (const [k, f] of res.found) { const [pl, , ...rest] = k.split(' '), what = rest.join(' ').replace(/:\d+/g, ''); for (const [l, v] of Object.entries(f.at)) { const key = `${pl} ${l} ${what}`; spots[key] = (spots[key] || 0) + v.n; } }
const total = res.found.reduce((s, [, f]) => s + f.n, 0);
if (process.env.KNOWN === 'write') fs.writeFileSync(here, JSON.stringify({ total, spots: Object.fromEntries(Object.entries(spots).sort()) }, null, 0).replace(/,"/g, ',\n"') + '\n');
const known = fs.existsSync(here) ? JSON.parse(fs.readFileSync(here, 'utf8')) : { total: 0, spots: {} }, was = known.spots;
const fresh = Object.keys(spots).filter((x) => !(x in was)), worse = Object.keys(spots).filter((x) => x in was && spots[x] > Math.max(was[x] * 1.5, was[x] + 5));
const tooMany = total > known.total * 1.02;
console.log(`${total} walking stretches touch something solid, at ${Object.keys(spots).length} places (${known.total} at ${Object.keys(was).length} known)`);
if (fresh.length) console.log(`NEW (${fresh.length}): ` + fresh.slice(0, 20).join(' | '));
if (worse.length) console.log(`MORE (${worse.length}): ` + worse.slice(0, 20).map((x) => `${x} ${was[x]}>${spots[x]}`).join(' | '));
if (tooMany) console.log(`more than 2% over the known total`);
if (res.noRoute) console.log(`${res.noRoute} routes have no way`);
const bad = fresh.length || worse.length || tooMany || res.noRoute || errs.length;
console.log(bad ? 'FAILED' : 'passed');
process.exit(bad ? 1 : 0);
