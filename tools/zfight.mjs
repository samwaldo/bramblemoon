// Finds surfaces lying on top of each other (z-fighting: the flicker where two textures fight to be in front).
//   node tools/zfight.mjs http://localhost:8768/index.html [eps]
// It looks at every triangle in the built world (every place, not just the one on screen), finds pairs that face the
// same way, lie within `eps` (default 0.004) of the same plane and overlap, and lists them grouped by the two meshes
// with a sample position. Characters (skinned meshes), lines, points and sprites are skipped.
import { openGame } from './browser.mjs';
const [,, url, epsArg] = process.argv;
const { browser, page, errors } = await openGame(url, { width: 900, height: 600, init: () => { globalThis.__TRACE = true; } });
const out = await page.evaluate(async (EPS) => {
  const c = window.__castle; document.getElementById('gateBtn').click(); c.DEBUG.speed = 0; c.sim(0.5, 1 / 10, true);
  const placeGroups = new Set(Object.values(c.PLACES).map((p) => p.group).filter(Boolean));
  const THREE = c.THREE; c.scene.updateMatrixWorld(true);
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible && !placeGroups.has(q)) return false; return true; };
  const groupPlace = new Map(Object.entries(c.PLACES).filter(([, p]) => p.group).map(([id, p]) => [p.group, id]));
  const label = (o) => { const parts = []; let place = '?'; for (let q = o; q; q = q.parent) { if (q.name && parts.length < 3) parts.push(q.name); if (groupPlace.has(q)) { place = groupPlace.get(q); break; } } const m = Array.isArray(o.material) ? o.material[0] : o.material; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, sz = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map((x) => +x.toFixed(1)).join('x'); return place + ' ' + (parts.join('<') || o.type) + (o.isInstancedMesh ? ' inst' + o.count : '') + ' [' + (m && m.color ? '#' + m.color.getHexString() : '') + (m && m.map ? ' tex' + (m.map.image ? m.map.image.width : '') : '') + (m && m.vertexColors ? ' vcol' : '') + (m && m.transparent ? ' transp' : '') + '] ' + sz + ' v' + o.geometry.attributes.position.count + (o.parent && !o.parent.parent ? ' top' : '') + ' @' + [o.position.x, o.position.y, o.position.z].map((x) => x.toFixed(1)).join(','); };
  const tris = [], triSrc = [];   // flat: ax ay az bx by bz cx cy cz nx ny nz d mesh
  const meshes = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4();
  c.scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.depthTest === false || m.colorWrite === false || m.visible === false || !shown(o)) return;
    if (m.transparent && m.opacity < 0.05) return;
    const g = o.geometry, pos = g.attributes.position, idx = g.index;
    const count = idx ? idx.count : pos.count, inst = o.isInstancedMesh ? o.count : 1;
    if (count / 3 * inst > 400000) return;
    const srcs = o.userData.srcs; let srcAt = null; if (srcs) { srcAt = []; for (const [cnt, src] of srcs) for (let k = 0; k < cnt / 3; k++) srcAt.push(src); }
    const mi = meshes.length; meshes.push({ mat: m.uuid, plain: !m.map && !m.vertexColors && !m.isShaderMaterial, label: label(o), poff: m.polygonOffset ? m.polygonOffsetFactor + '/' + m.polygonOffsetUnits : '', transp: !!m.transparent, dw: m.depthWrite });
    for (let k = 0; k < inst; k++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { const im = new THREE.Matrix4(); o.getMatrixAt(k, im); M.multiply(im); }
      for (let t = 0; t < count; t += 3) {
        for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, idx ? idx.getX(t + j) : t + j).applyMatrix4(M);
        e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); n.crossVectors(e1, e2); const a2 = n.length();
        if (a2 < 0.004) continue;   // tiny bits don't show a flicker
        n.multiplyScalar(1 / a2);
        if (0.588 * n.y + 0.809 * Math.hypot(n.x, n.z) < 0.05) continue;   // faces the camera never sees (it looks down at 36 degrees)
        tris.push(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z, v[2].x, v[2].y, v[2].z, n.x, n.y, n.z, n.dot(v[0]), mi); triSrc.push(srcAt && !idx ? srcAt[t / 3] : (o.userData.src || ''));
      }
    }
  });
  const S = 14, N = tris.length / S, CELL = 1.5, grid = new Map();
  for (let i = 0; i < N; i++) {
    const b = i * S; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity;
    for (let j = 0; j < 3; j++) { x0 = Math.min(x0, tris[b + j * 3]); x1 = Math.max(x1, tris[b + j * 3]); z0 = Math.min(z0, tris[b + j * 3 + 2]); z1 = Math.max(z1, tris[b + j * 3 + 2]); y0 = Math.min(y0, tris[b + j * 3 + 1]); }
    const cy = Math.floor(y0 / 3);
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++) for (let gz = Math.floor(z0 / CELL); gz <= Math.floor(z1 / CELL); gz++) {
      const key = gx + ',' + gz + ',' + cy; let a = grid.get(key); if (!a) grid.set(key, a = []); a.push(i);
      if ((x1 - x0) / CELL * (z1 - z0) / CELL > 400) break;
    }
  }
  // 2D overlap of two triangles in plane coordinates (shrunk a little so neighbours that share an edge don't count)
  const proj = (b, ux, uy, uz, wx, wy, wz) => { const p = []; let cx = 0, cy = 0; for (let j = 0; j < 3; j++) { const X = tris[b + j * 3], Y = tris[b + j * 3 + 1], Z = tris[b + j * 3 + 2]; p.push([X * ux + Y * uy + Z * uz, X * wx + Y * wy + Z * wz]); cx += p[j][0] / 3; cy += p[j][1] / 3; } return p.map(([x, y]) => [cx + (x - cx) * 0.94, cy + (y - cy) * 0.94]); };
  const sep = (P, Q) => { for (const T of [P, Q]) for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3]; const nx = b[1] - a[1], ny = a[0] - b[0]; let mn1 = Infinity, mx1 = -Infinity, mn2 = Infinity, mx2 = -Infinity; for (const p of P) { const d = p[0] * nx + p[1] * ny; mn1 = Math.min(mn1, d); mx1 = Math.max(mx1, d); } for (const p of Q) { const d = p[0] * nx + p[1] * ny; mn2 = Math.min(mn2, d); mx2 = Math.max(mx2, d); } if (mx1 <= mn2 || mx2 <= mn1) return true; } return false; };
  const seen = new Set(), hits = new Map();
  for (const list of grid.values()) {
    if (list.length > 3000) continue;
    for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
      const i = list[p], j = list[q], a = i * S, b = j * S;
      const dot = tris[a + 9] * tris[b + 9] + tris[a + 10] * tris[b + 10] + tris[a + 11] * tris[b + 11];
      if (dot < 0.996) continue;
      let far = false; for (let k = 0; k < 3; k++) { const dd = tris[a + 9] * tris[b + k * 3] + tris[a + 10] * tris[b + k * 3 + 1] + tris[a + 11] * tris[b + k * 3 + 2] - tris[a + 12]; if (Math.abs(dd) > EPS) { far = true; break; } }
      if (far) continue;
      const pk = i < j ? i * 1e7 + j : j * 1e7 + i; if (seen.has(pk)) continue; seen.add(pk);
      const nx = tris[a + 9], ny = tris[a + 10], nz = tris[a + 11];
      let ux = -nz, uy = 0, uz = nx; if (Math.abs(ny) > 0.9) { ux = 1; uy = 0; uz = 0; } const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
      const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux;
      if (sep(proj(a, ux, uy, uz, wx, wy, wz), proj(b, ux, uy, uz, wx, wy, wz))) continue;
      const ma = tris[a + 13], mb = tris[b + 13];
      if (Math.abs(tris[a]) < 4 && Math.abs(tris[a + 2]) < 4 && Math.abs(tris[a + 1] - 1.5) < 3 && meshes[ma].label.indexOf('castle') !== 0) continue;   // things parked at the world's middle while their place is hidden
      if (meshes[ma].mat === meshes[mb].mat && meshes[ma].plain) continue;   // the same plain colour on both: no flicker to see
      const key = Math.min(ma, mb) + '|' + Math.max(ma, mb);
      const skey = key + '|' + triSrc[i] + '|' + triSrc[j];
      let h = hits.get(skey); if (!h) hits.set(skey, h = { n: 0, at: [], gap: 0, src: [triSrc[i], triSrc[j]], nrm: [nx, ny, nz].map((x) => +x.toFixed(2)) });
      h.n++; if (h.at.length < 4) h.at.push([tris[a], tris[a + 1], tris[a + 2]].map((x) => +x.toFixed(2)));
      if (!h.pts) h.pts = []; if (h.pts.length < 6 && (h.n % 3 === 1)) h.pts.push([(tris[a] + tris[a + 3] + tris[a + 6]) / 3, (tris[a + 1] + tris[a + 4] + tris[a + 7]) / 3, (tris[a + 2] + tris[a + 5] + tris[a + 8]) / 3, nx, ny, nz, ma, mb]);
      const gap = Math.abs(nx * tris[b] + ny * tris[b + 1] + nz * tris[b + 2] - tris[a + 12]); h.gap = Math.max(h.gap, gap);
    }
  }
  // keep only overlaps that can be seen: a ray from the spot towards the camera (four turns of the view) that nothing blocks
  const all = []; c.scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && shown(o)) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && !m.transparent && m.visible !== false) all.push(o); } });
  const rc = new THREE.Raycaster(); rc.far = 80;
  const seenFrom = (p) => { const o = new THREE.Vector3(p[0] + p[3] * 0.02, p[1] + p[4] * 0.02, p[2] + p[5] * 0.02); for (const az of [45, 135, 225, 315]) { const r = az * Math.PI / 180, d = new THREE.Vector3(Math.cos(0.628) * Math.sin(r), Math.sin(0.628), Math.cos(0.628) * Math.cos(r)); if (d.x * p[3] + d.y * p[4] + d.z * p[5] <= 0.02) continue; rc.set(o, d); if (!rc.intersectObjects(all, false).length) return true; } return false; };
  const sides = new Map(); for (const o of all) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!sides.has(m)) { sides.set(m, m.side); m.side = THREE.DoubleSide; } }   // (a spot sealed inside a box is hidden too)
  for (const [k, h] of hits) if (!(h.pts || []).some(seenFrom)) hits.delete(k);
  for (const [m, sd] of sides) m.side = sd;
  const res = [...hits.entries()].map(([k, h]) => { const [ma, mb] = k.split('|').map(Number); return { src: h.src.join(' vs ') + ' n' + h.nrm, n: h.n, gap: +h.gap.toFixed(4), a: meshes[ma], b: ma === mb ? '(same mesh)' : meshes[mb], at: h.at }; }).sort((x, y) => y.n - x.n);
  return { tris: N, meshes: meshes.length, res };
}, +(epsArg || 0.004));
console.log('triangles', out.tris, 'meshes', out.meshes, 'fighting pairs', out.res.length);
for (const r of out.res.slice(0, +(process.env.TOP || 80))) console.log(r.n, 'gap', r.gap, r.src, '|', r.a.label, r.a.poff ? 'poff' + r.a.poff : '', '||', r.b.label || r.b, r.b.poff ? 'poff' + r.b.poff : '', '|', JSON.stringify(r.at.slice(0, 2)));
console.log('errors', errors.filter((e) => !e.includes('GPU stall')).slice(0, 5));
await browser.close();
