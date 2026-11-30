// Geometry helpers, and Batch, which merges static scenery into a few draw calls.
import * as THREE from 'three';
import { TAU, lerp } from './util.js';

// ---------- geometry helpers ----------
// box whose UVs are scaled to world units (uvs = size * uvScale), so tiled textures stay consistent
function boxGeo(w, h, d, uvScale = 0.5) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] * uvScale, uv.getY(k) * dims[f][1] * uvScale);
  }
  return g;
}
function cylGeo(rt, rb, h, seg = 16, uvScale = 0.5, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const uv = g.attributes.uv; const circ = TAU * Math.max(rt, rb), side = (seg + 1) * 2;
  for (let i = 0; i < side; i++) uv.setXY(i, uv.getX(i) * circ * uvScale, uv.getY(i) * h * uvScale);
  for (let i = side; i < uv.count; i++) { const r = rt > 0 && rb > 0 ? (i < side + (uv.count - side) / 2 ? rt : rb) : rt || rb; uv.setXY(i, uv.getX(i) * 2 * r * uvScale, uv.getY(i) * 2 * r * uvScale); }   // round caps keep the texture square
  return g;
}
// flat shape defined by world (x,z) points, lying on y=0, extruded upward by depth
function shapeFromXZ(pts, holes = []) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  return s;
}
function extrudeXZ(shape, depth, uvScale = 0.5) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvScale, uv.getY(i) * uvScale);
  return g;
}
function roundedRectPts(x0, z0, x1, z1, r, seg = 8) {
  const pts = [];
  const corner = (cx, cz, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
  // walk counter-clockwise in (x, -z) space => clockwise in x/z; order doesn't matter for ShapeGeometry
  corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI); corner(x1 - r, z0 + r, Math.PI * 1.5);
  return pts;
}
function arcPts(cx, cz, r, a0, a1, n) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; }
// an arched portal frame in the XY plane, centred on x=0, standing on y=0, extruded along z (centred)
function portalGeo(openW, springH, archH, border, depth, extraTop = 0) {
  const W = openW / 2 + border, H = springH + archH + border + extraTop;
  const s = new THREE.Shape();
  s.moveTo(-W, 0); s.lineTo(-openW / 2, 0); s.lineTo(-openW / 2, springH);
  const n = 14; for (let i = 0; i <= n; i++) { const a = Math.PI - i / n * Math.PI; s.lineTo(Math.cos(a) * openW / 2, springH + Math.sin(a) * archH); }
  s.lineTo(openW / 2, 0); s.lineTo(W, 0); s.lineTo(W, H); s.lineTo(-W, H); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
  return g;
}
function archWindowShape(w, h) { // pane shape (rect with round top), bottom at y=0
  const s = new THREE.Shape(); const r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return s;
}
// tapered tube along a curve (for horns, tails)
function taperTube(curve, segs, radial, r0, r1) {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), N = frames.normals[i], B = frames.binormals[i];
    const r = lerp(r0, r1, t);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * TAU, c = Math.cos(a), s = Math.sin(a);
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z;
      pos.push(p.x + r * nx, p.y + r * ny, p.z + r * nz); nor.push(nx, ny, nz); uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------- static batching (merge by material to keep draw calls low) ----------
function mergeGeos(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const hasCol = list.every((g) => g.attributes.color);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = hasCol ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    if (col) col.set(g.attributes.color.array, o * 3);
    o += c; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
// plain-coloured opaque materials with the same finish can share one vertex-coloured material
const BAKED = new Map();
function bakeKey(m) {
  if (!(m.isMeshStandardMaterial || m.isMeshToonMaterial) || m.map || m.emissiveMap || m.transparent || m.vertexColors || m.alphaTest || m.userData.noBake) return null;
  return [m.type, m.roughness, m.metalness, m.emissive.getHexString(), m.emissiveIntensity, m.flatShading, m.side, m.gradientMap ? 'g' : ''].join('|');
}
function bakedMat(key, base) {
  if (!BAKED.has(key)) { const m = base.clone(); m.color.set(0xffffff); m.vertexColors = true; BAKED.set(key, m); }
  return BAKED.get(key);
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function xform(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
}
// the first line of game code (outside this file) on the call stack, for tools that trace where geometry came from
function traceSrc() { return new Error().stack.split('\n').slice(2).filter((x) => /\/src\//.test(x) && !x.includes('geometry.js')).slice(0, 2).map((l) => (l.match(/\/src\/(.*?):(\d+):\d+/) || [, '?', 0]).slice(1, 3).join(':')).join('<'); }
if (globalThis.__TRACE) { const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...o) { for (const x of o) if (x && x.userData && !x.userData.src) x.userData.src = traceSrc(); return add.apply(this, o); }; }
class Batch {
  constructor() { this.buckets = new Map(); this.base = new THREE.Matrix4(); this.stack = []; }
  push(x, y, z, ry = 0, s = 1) { this.stack.push(this.base.clone()); this.base.multiply(xform(x, y, z, 0, ry, 0, s, s, s)); return this; }
  pop() { this.base.copy(this.stack.pop()); return this; }
  at(x, y, z, ry, fn) { this.push(x, y, z, ry); fn(); this.pop(); }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = xform(x, y, z, rx, ry, rz, sx, sy, sz).premultiply(this.base);
    geo = lighter(geo, m);   // (a small ball, post or cone is drawn with fewer sides: version 51)
    let b = this.buckets.get(mat); if (!b) this.buckets.set(mat, b = []);
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); b.push(g);
    if (globalThis.__TRACE) g.userData.src = traceSrc();   // (tools/zfight.mjs: which line of code made each piece)
    return this;
  }
  build(parent, { cast = true, receive = true } = {}) {
    const out = [];
    for (const [mat, list] of this.buckets) {
      const srcs = globalThis.__TRACE ? list.map((g) => [g.attributes.position.count, g.userData.src]) : null;
      const mesh = new THREE.Mesh(mergeGeos(list), mat); if (srcs) mesh.userData.srcs = srcs; mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      parent.add(mesh); out.push(mesh);
    }
    this.buckets.clear(); return out;
  }
}
// shared primitive geometries (used through batches; cloned on add)
const G = {
  box1: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(1, 20, 14),
  sphLo: new THREE.SphereGeometry(1, 10, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 18),
  coneLo: new THREE.ConeGeometry(1, 1, 7),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dodec: new THREE.DodecahedronGeometry(1, 0),
};
// The shared round shapes have a light version (fewer sides). Anything drawn small on screen looks the same with it,
// and a castle full of cushions, cups and knobs drew hundreds of thousands of triangles more without (version 51).
// `lighter(geo, matrix)` gives the light version when the shape's largest size under that matrix is under 0.4.
const LIGHTER = new Map();
function lighter(geo, mx) {
  if (!LIGHTER.size) { LIGHTER.set(G.sph, G.sphLo); LIGHTER.set(G.cyl, G.cylLo); LIGHTER.set(G.cone, G.coneLo); }
  const lo = LIGHTER.get(geo); if (!lo) return geo;
  const e = mx.elements, size = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
  return size < 0.4 ? lo : geo;
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive;
  if (parent) parent.add(m); return m;
}

export { Batch, G, lighter, arcPts, archWindowShape, bakeKey, bakedMat, boxGeo, cylGeo, extrudeXZ, mergeGeos, mesh, portalGeo, roundedRectPts, shapeFromXZ, taperTube, xform };
