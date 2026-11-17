// Moves a skeleton onto a cleaner copy of the same model.
// Why: Meshy's rigging sometimes hands a character back changed: colours dulled (the texture moved to a glow slot),
// the surface faceted and a few triangles dropped, though the skeleton, the skin weights and the clips are fine
// (Clementine, November 2026). This keeps the rigged file's bones and animations and swaps its mesh for the clean
// one that was sent to be rigged, giving every clean vertex the bone weights of the nearest rigged vertices.
// Setup: `npm install` in tools/ once. Usage:
//   node tools/models/reskin_glb.mjs rigged.glb clean.glb out.glb
//     rigged.glb  the rigged model, with its clips already joined (meshy_join.mjs)
//     clean.glb   the same model as it was before rigging (from rebake_glb.py): one mesh, one texture
//     --frame sent.glb   when clean.glb is not the file that was rigged but another thinning of the same original
//                 (Clementine's re-thinned face, 17 November 2026), line it up by the file that was rigged: the two
//                 can differ in size by a lost tiara tip, which would shrink the whole figure against its bones
import { NodeIO } from '@gltf-transform/core';
import { prune, unpartition } from '@gltf-transform/functions';

const argv = process.argv.slice(2), fi = argv.indexOf('--frame'), framePath = fi < 0 ? null : argv[fi + 1];
const [rigPath, cleanPath, outPath] = argv.filter((a, i) => fi < 0 || (i !== fi && i !== fi + 1));
if (!outPath) { console.error('usage: node reskin_glb.mjs rigged.glb clean.glb out.glb [--frame sent.glb]'); process.exit(1); }
const io = new NodeIO();
const rig = await io.read(rigPath), clean = await io.read(cleanPath);
const rPrim = rig.getRoot().listMeshes()[0].listPrimitives()[0], cPrim = clean.getRoot().listMeshes()[0].listPrimitives()[0];
const rPos = rPrim.getAttribute('POSITION').getArray(), rJ = rPrim.getAttribute('JOINTS_0').getArray(), rW = rPrim.getAttribute('WEIGHTS_0').getArray();
const cPos = cPrim.getAttribute('POSITION').getArray(), nR = rPos.length / 3, nC = cPos.length / 3;

// Meshy stands the figure on the ground, centres it and scales it to the height asked for: find that same move
const box = (a) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i++) { lo[i % 3] = Math.min(lo[i % 3], a[i]); hi[i % 3] = Math.max(hi[i % 3], a[i]); } return { lo, hi }; };
const fPos = framePath ? (await io.read(framePath)).getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION').getArray() : cPos;
const rb = box(rPos), cb = box(fPos), s = (rb.hi[1] - rb.lo[1]) / (cb.hi[1] - cb.lo[1]);
const off = [0, 1, 2].map((k) => k === 1 ? rb.lo[1] - cb.lo[1] * s : (rb.lo[k] + rb.hi[k]) / 2 - (cb.lo[k] + cb.hi[k]) / 2 * s);
const pos = new Float32Array(cPos.length);
for (let i = 0; i < cPos.length; i++) pos[i] = cPos[i] * s + off[i % 3];

// a grid over the rigged vertices, so each clean vertex only looks at its neighbours
const cell = (rb.hi[1] - rb.lo[1]) / 40, grid = new Map(), key = (x, y, z) => `${x},${y},${z}`;
for (let i = 0; i < nR; i++) { const k = key(Math.floor(rPos[i * 3] / cell), Math.floor(rPos[i * 3 + 1] / cell), Math.floor(rPos[i * 3 + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
const joints = new Uint16Array(nC * 4), weights = new Float32Array(nC * 4);
let worst = 0;
for (let v = 0; v < nC; v++) {
  const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
  let best = [];                                           // the three nearest rigged vertices
  for (let ring = 1; ring <= 6 && best.length < 3; ring++) {
    best = [];
    for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (let c = -ring; c <= ring; c++) {
      const list = grid.get(key(gx + a, gy + b, gz + c)); if (!list) continue;
      for (const i of list) { const d = Math.hypot(rPos[i * 3] - x, rPos[i * 3 + 1] - y, rPos[i * 3 + 2] - z); best.push([d, i]); }
    }
    best.sort((p, q) => p[0] - q[0]); best.length = Math.min(best.length, 3);
  }
  worst = Math.max(worst, best[0][0]);
  const mix = new Map();
  for (const [d, i] of best) { const w = 1 / (d + cell * 0.02); for (let k = 0; k < 4; k++) if (rW[i * 4 + k] > 0) mix.set(rJ[i * 4 + k], (mix.get(rJ[i * 4 + k]) || 0) + rW[i * 4 + k] * w); }
  const top = [...mix].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((t, e) => t + e[1], 0);
  top.forEach(([j, w], k) => { joints[v * 4 + k] = j; weights[v * 4 + k] = w / sum; });
}

const buffer = rig.getRoot().listBuffers()[0];
const acc = (type, array) => rig.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const idx = cPrim.getIndices().getArray();
rPrim.setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', new Float32Array(cPrim.getAttribute('NORMAL').getArray())))
  .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(cPrim.getAttribute('TEXCOORD_0').getArray())))
  .setAttribute('JOINTS_0', acc('VEC4', joints)).setAttribute('WEIGHTS_0', acc('VEC4', weights))
  .setIndices(acc('SCALAR', nC > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)));
const cTex = cPrim.getMaterial().getBaseColorTexture();
const tex = rig.createTexture('body').setImage(cTex.getImage()).setMimeType(cTex.getMimeType());
rPrim.setMaterial(rig.createMaterial('body').setBaseColorTexture(tex).setRoughnessFactor(0.8).setMetallicFactor(0).setDoubleSided(true));
await rig.transform(prune(), unpartition());
for (const e of rig.getRoot().listExtensionsUsed()) if (!e.listProperties().length) e.dispose();
await io.write(outPath, rig);
console.log(`${outPath}: ${idx.length / 3} triangles, ${nC} vertices on ${rig.getRoot().listSkins()[0].listJoints().length} bones; farthest match ${(worst / (rb.hi[1] - rb.lo[1]) * 100).toFixed(2)}% of the height; clips ${rig.getRoot().listAnimations().map((a) => a.getName()).join(', ')}`);
