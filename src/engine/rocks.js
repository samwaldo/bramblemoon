// Scanned rocks from Poly Haven (CC0; thinned and stripped of their photo textures by tools/models/rock_kit.mjs, kept in
// assets/models/rocks/), turned into plain triangles painted from a palette by which way each face looks: the top
// colours on faces looking up (moss, frost), the rock colours on the sides, a dark one underneath (version 117: the
// witch's crag; version 118: the caves). Merge the results with mergeGeos into one mesh with a vertex-coloured,
// flat-shaded material (rockMat), so a whole wall of rocks is one draw.
import * as THREE from 'three';
import { V3, mulberry32 } from './util.js';
import { Models } from './assets.js';
import { std } from './materials.js';

// pal: { top: [colours for faces looking up], side: [rock colours], under: colour }
function rockGeo(name, x, y, z, s, ry, { tilt = 0, seed = 1, pal, sy = 1 } = {}) {
  const root = Models.has(name) && Models.clone(name); if (!root) return null;
  let src = null; root.traverse((o) => { if (o.isMesh && !src) src = o; });
  const g = src.geometry.clone().toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const R = mulberry32(seed), m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * (R() - 0.5), ry, tilt * (R() - 0.5))), V3(s, s * sy, s));
  g.applyMatrix4(m); g.computeVertexNormals();
  const pos = g.attributes.position, n = g.attributes.normal, col = [], c = new THREE.Color(), tint = pal.side[(R() * pal.side.length) | 0];
  for (let i = 0; i < pos.count; i += 3) {
    const ny = (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3, h = R();
    c.set(ny > 0.72 ? pal.top[(h * pal.top.length) | 0] : ny > 0.5 && h < 0.4 ? pal.top[0] : tint);
    if (ny < -0.2) c.set(pal.under);
    c.multiplyScalar(0.9 + h * 0.18);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const rockMat = () => std({ vertexColors: true, flatShading: true, roughness: 0.95 });

export { rockGeo, rockMat };
