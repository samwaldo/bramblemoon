// Rocks from Poly Haven (CC0), thinned for a phone (version 117). Poly Haven's rocks and cliffs are photo-scanned and far
// too detailed (tens of thousands to millions of triangles) and textured with photographs, which don't suit the
// storybook look; their shapes are lovely, though. This downloads an asset's glTF at the smallest size without any of
// its pictures, joins it into one mesh, welds and thins it to about the number of triangles asked for, stands it on
// y = 0 centred on x and z, and writes it to assets/models/rocks/<id>.glb with one material called `rock`, which the
// game swaps for a palette colour (the ink lines then draw its edges).
//   node tools/models/rock_kit.mjs <scratch folder> moon_rock_02:1200 boulder_01:1500 ...
// Record each asset in assets/CREDITS.md (Poly Haven, CC0).
import fs from 'fs';
import path from 'path';
import { NodeIO } from '@gltf-transform/core';
import { flatten, join, weld, simplify, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const [, , scratch, ...specs] = process.argv;
const OUT = new URL('../../assets/models/rocks/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(scratch, { recursive: true });
const get = async (url, file) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); };
await MeshoptSimplifier.ready;
const io = new NodeIO();
for (const spec of specs) {
  const [id, tris] = spec.split(':'); const want = +(tris || 1500);
  const dir = path.join(scratch, id); fs.mkdirSync(dir, { recursive: true });
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
  const g = files.gltf['1k'].gltf, gltfFile = path.join(dir, `${id}.gltf`);
  await get(g.url, gltfFile);
  for (const [rel, inc] of Object.entries(g.include || {})) if (rel.endsWith('.bin')) { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); await get(inc.url, path.join(dir, rel)); }
  // no pictures: strip them from the glTF before reading it
  const J = JSON.parse(fs.readFileSync(gltfFile, 'utf8'));
  delete J.images; delete J.textures; delete J.samplers;
  for (const m of J.materials || []) { const pbr = m.pbrMetallicRoughness || {}; delete pbr.baseColorTexture; delete pbr.metallicRoughnessTexture; delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; m.pbrMetallicRoughness = pbr; }
  fs.writeFileSync(gltfFile, JSON.stringify(J));
  const doc = await io.read(gltfFile);
  await doc.transform(flatten(), join({ keepNamed: false }), weld({ tolerance: 0.0005 }), dedup(), prune());
  const root = doc.getRoot(), prims = root.listMeshes().flatMap((m) => m.listPrimitives());
  let before = 0; for (const p of prims) before += (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3;
  const ratio = Math.min(1, want / Math.max(1, before));
  await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: 1, lockBorder: false }), prune());
  // one material named `rock`, no texture coordinates; stand it on the ground, centred
  const mat = root.listMaterials()[0] || doc.createMaterial(); mat.setName('rock');
  for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) { p.setMaterial(mat); for (const s of p.listSemantics()) if (s.startsWith('TEXCOORD') || s === 'TANGENT') p.setAttribute(s, null); }
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  const nodes = root.listNodes().filter((n) => n.getMesh());
  for (const n of nodes) { const pos = n.getMesh().listPrimitives()[0].getAttribute('POSITION'), M = n.getWorldMatrix(), v = [0, 0, 0];
    for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, v); const x = M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], y = M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], z = M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]; mn = [Math.min(mn[0], x), Math.min(mn[1], y), Math.min(mn[2], z)]; mx = [Math.max(mx[0], x), Math.max(mx[1], y), Math.max(mx[2], z)]; } }
  const scene = root.listScenes()[0], wrap = doc.createNode(id).setTranslation([-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2]);
  for (const n of scene.listChildren()) { scene.removeChild(n); wrap.addChild(n); } scene.addChild(wrap);
  let after = 0; for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) after += p.getIndices().getCount() / 3;
  await io.write(path.join(OUT, `${id}.glb`), doc);
  console.log(id, Math.round(before), '->', Math.round(after), 'triangles; size', (mx[0] - mn[0]).toFixed(1), (mx[1] - mn[1]).toFixed(1), (mx[2] - mn[2]).toFixed(1), 'm');
}
