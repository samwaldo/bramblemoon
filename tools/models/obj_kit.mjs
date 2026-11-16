// Packs a folder of .obj models from a free library (Quaternius, Kenney) into one small .glb the game can load.
// Each model becomes a node named after its file, with one mesh part per material, named after the material
// (Plaster, RoofTiles, Wood ...). The game gives every part its own colour from the style guide's palette by that
// name, so the library's own colours and .mtl files are not needed. Positions and normals are stored compactly.
// Setup: `npm install` in tools/ once. Usage:
//   node tools/models/obj_kit.mjs <folder of .obj files> <out.glb> [--only Inn,House_1]
import fs from 'fs';
import path from 'path';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, weld } from '@gltf-transform/functions';

const argv = process.argv.slice(2);
const [dir, out] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null;
if (!dir || !out) { console.error('usage: node obj_kit.mjs <folder> <out.glb> [--only A,B]'); process.exit(1); }

function parseObj(text) {
  const v = [], vn = [], groups = {}; let cur = null;
  for (const line of text.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') v.push([+p[1], +p[2], +p[3]]);
    else if (p[0] === 'vn') vn.push([+p[1], +p[2], +p[3]]);
    else if (p[0] === 'usemtl') cur = groups[p[1]] || (groups[p[1]] = { pos: [], nor: [] });
    else if (p[0] === 'f') {
      if (!cur) cur = groups.Default || (groups.Default = { pos: [], nor: [] });
      const idx = p.slice(1).map((s) => s.split('/').map((n) => parseInt(n, 10)));
      for (let i = 1; i + 1 < idx.length; i++) {
        const tri = [idx[0], idx[i], idx[i + 1]];
        let fn = null;
        if (!tri[0][2]) {   // no normals in the file: use the face's own
          const [a, b, c] = tri.map((t) => v[t[0] - 1]);
          const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          fn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
          const l = Math.hypot(...fn) || 1; fn = fn.map((x) => x / l);
        }
        for (const c of tri) { cur.pos.push(...v[c[0] - 1]); cur.nor.push(...(fn || vn[c[2] - 1])); }
      }
    }
  }
  return groups;
}

const doc = new Document(); doc.createBuffer();
const scene = doc.createScene('kit');
const mats = {};
let total = 0; const rows = [];
for (const f of fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.obj')).sort()) {
  const name = path.basename(f, path.extname(f));
  if (only && !only.includes(name)) continue;
  const groups = parseObj(fs.readFileSync(path.join(dir, f), 'utf8'));
  const mesh = doc.createMesh(name);
  let tris = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [mat, g] of Object.entries(groups)) {
    if (!g.pos.length) continue;
    for (let i = 0; i < g.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.pos[i]); hi[i % 3] = Math.max(hi[i % 3], g.pos[i]); }
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.pos)))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.nor)))
      .setMaterial(mats[mat] || (mats[mat] = doc.createMaterial(mat)));
    mesh.addPrimitive(prim); tris += g.pos.length / 9;
  }
  // stand each model on the ground, centred on its own middle, so the game can place it by its footprint
  const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2;
  scene.addChild(doc.createNode(name).setMesh(mesh).setTranslation([-cx, -lo[1], -cz])
    .setExtras({ size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].map((x) => +x.toFixed(3)) }));
  total += tris; rows.push(`${name.padEnd(16)} ${String(tris).padStart(6)} triangles  ${Object.keys(groups).join(' ')}`);
}
doc.createExtension(KHRMeshQuantization).setRequired(true);
await doc.transform(weld(), quantize({ quantizePosition: 14, quantizeNormal: 8 }));
await new NodeIO().registerExtensions([KHRMeshQuantization]).write(out, doc);
console.log(rows.join('\n'));
console.log(`${out}: ${rows.length} models, ${total} triangles, ${(fs.statSync(out).size / 1e6).toFixed(2)} MB; materials: ${Object.keys(mats).sort().join(', ')}`);
