// Backdrops for the rooms that floated in empty colour (version 135; docs/roadmap.md, "an honest look", item 4: "Indoor
// places sit in a black or flat void. A painted backdrop beyond the windows and edges (the castle far off, mountains,
// the sea, the stars) makes each feel part of one world"). Simple, cheap pieces a place's build code puts round itself:
// a field of stars, a moon, the castle seen far off, a cluster of rooftops, clumps of trees, a patch of ground. Each adds
// into a Batch (or a group, for the points and sprites) and takes its colours from the storybook palette. Far things sit
// low and out past the camera's target, so the castle's fog softens them into the distance.
import * as THREE from 'three';
import { G, boxGeo, cylGeo } from './geometry.js';
import { MAT } from './materials.js';
import { TEX } from './textures.js';
import { TAU, mulberry32 } from './util.js';

const paint = (() => { const m = new Map(); return (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!m.has(k)) m.set(k, MAT.plain(hex, { roughness: 0.85, ...o })); return m.get(k); }; })();

// a dome of stars over (cx, cz): points that keep their size however far off they are
function starField(group, cx, cz, { n = 260, r = 60, y0 = 6, y1 = 40, seed = 5 } = {}) {
  const rr = mulberry32(seed), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = rr() * TAU, d = r * (0.4 + rr() * 0.6); pos[i * 3] = cx + Math.cos(a) * d; pos[i * 3 + 1] = y0 + rr() * (y1 - y0); pos[i * 3 + 2] = cz + Math.sin(a) * d - r * 0.3; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff6dc, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  pts.frustumCulled = false; pts.userData.noAO = true; group.add(pts); return pts;
}
// a big soft moon
function moon(group, x, y, z, r = 3) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: 0xfff2c8, fog: false, toneMapped: false }));
  m.position.set(x, y, z); m.lookAt(x + 1, y + 0.4, z + 1); m.userData.noAO = true; group.add(m);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xfff0c0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.set(x, y, z); glow.scale.setScalar(r * 5); group.add(glow);
  return m;
}
// the castle seen far off: cream walls, round towers with blue and pink cone roofs, gold finials; `s` scales it
function farCastle(b, x, y, z, s = 1) {
  const wall = paint(0xf4ead8), roofB = paint(0x4d63c9, { roughness: 0.6 }), roofP = paint(0xd65a8a, { roughness: 0.6 }), gold = paint(0xf2c14e, { metalness: 0.4, roughness: 0.4 });
  b.add(boxGeo(9 * s, 3.4 * s, 7 * s), wall, x, y + 1.7 * s, z);
  b.add(boxGeo(4 * s, 5.5 * s, 3.4 * s), wall, x, y + 2.75 * s, z - 0.6 * s);
  for (const [dx, dz, h, r, pink] of [[-4.5, -3.5, 5, 0.9, 0], [4.5, -3.5, 5, 0.9, 1], [-4.5, 3.5, 4.2, 0.8, 1], [4.5, 3.5, 4.2, 0.8, 0], [0, -0.6, 8, 1.1, 0], [-1.6, 1.6, 6.4, 0.7, 1]]) {
    const tx = x + dx * s, tz = z + dz * s;
    b.add(cylGeo(r * s, r * s, h * s, 10), wall, tx, y + h * s / 2, tz);
    b.add(new THREE.ConeGeometry((r + 0.3) * s, 2.4 * s, 10), pink ? roofP : roofB, tx, y + (h + 1.2) * s, tz);
    b.add(G.sphLo, gold, tx, y + (h + 2.5) * s, tz, 0, 0, 0, 0.18 * s, 0.18 * s, 0.18 * s);
  }
  b.add(new THREE.CircleGeometry(8 * s, 24).rotateX(-Math.PI / 2), paint(0x8fc8c8, { roughness: 0.4 }), x, y + 0.02, z);   // the moat round it
}
// a cluster of village houses: plaster walls, steep roofs in every colour, chimneys
function rooftops(b, cx, cz, y, { n = 10, r0 = 10, r1 = 20, seed = 9, skip = null } = {}) {
  const rr = mulberry32(seed), roofs = [0xe2554a, 0x2f9aa8, 0xf2a93a, 0x7a68d0, 0xee7fa8, 0x58b377], plaster = [0xfff3d6, 0xf4e2c8, 0xe8f0e4];
  for (let i = 0; i < n; i++) {
    const a = rr() * TAU, d = r0 + rr() * (r1 - r0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (skip && skip(x, z)) continue;
    const w = 2.6 + rr() * 1.6, dpt = 2.2 + rr() * 1.2, h = 2.4 + rr() * 1.4, ry = rr() * TAU;
    b.add(boxGeo(w, h, dpt), paint(plaster[i % 3]), x, y + h / 2, z, 0, ry, 0);
    const roof = new THREE.ConeGeometry(Math.hypot(w, dpt) * 0.62, 1.8, 4); b.add(roof, paint(roofs[i % roofs.length], { roughness: 0.6 }), x, y + h + 0.9, z, 0, ry + Math.PI / 4, 0);
    b.add(boxGeo(0.4, 1.2, 0.4), paint(0xb07a52), x + Math.cos(ry) * w * 0.25, y + h + 1.1, z - Math.sin(ry) * w * 0.25);
  }
}
// clumps of round trees
function treeClumps(b, cx, cz, y, { n = 10, r0 = 8, r1 = 18, seed = 3, skip = null } = {}) {
  const rr = mulberry32(seed), leaves = [0x4f9a6a, 0x6fae7a, 0x3f8a5e];
  for (let i = 0; i < n; i++) {
    const a = rr() * TAU, d = r0 + rr() * (r1 - r0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (skip && skip(x, z)) continue;
    const s = 1 + rr() * 0.8;
    b.add(cylGeo(0.18 * s, 0.25 * s, 1.4 * s, 6), paint(0x8a5a3a), x, y + 0.7 * s, z);
    b.add(G.sph, paint(leaves[i % 3], { roughness: 1 }), x, y + 1.9 * s, z, 0, 0, 0, 1.2 * s, 1.1 * s, 1.2 * s);
  }
}
// a round patch of ground, `col` its colour
function groundDisc(b, x, y, z, r, col = 0x8fc87a) { const g = new THREE.CircleGeometry(r, 40); g.rotateX(-Math.PI / 2); b.add(g, paint(col, { roughness: 1 }), x, y, z); }

export { farCastle, groundDisc, moon, rooftops, starField, treeClumps };
