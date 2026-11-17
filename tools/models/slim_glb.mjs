// Slims a character model for the game: fewer triangles, same shape, same painted colours, same node names.
// The Blender build scripts subdivide heavily (Clementine came out at 200,000 triangles); the game's budget is about
// 20,000 per friend so it runs on a phone. Run this on every model a build script writes, before it goes in assets/models.
//
// Setup: `npm install` in tools/ once. Usage:
//   node tools/models/slim_glb.mjs in.glb out.glb [--ratio 0.2] [--error 0.01] [--min 500] [--color 2] [--normal 0.5]
//     --ratio   fraction of each mesh's triangles to keep (default 0.2)
//     --error   how far the surface may move, as a fraction of the mesh's size (default 0.01)
//     --min     meshes with fewer triangles than this are left alone (eyes, mouths, little trims)
//     --color   how strongly painted vertex colours are protected (patterns on gowns keep their edges)
//     --uv      how strongly a texture's layout is protected, for models with a painted texture such as Meshy's
//               (default 1.5; without it thinned triangles stretch across the gaps in the texture and show streaks)
//     --keep    comma-separated mesh name beginnings to leave alone (default: eyedecal, the painted eyes)
//     --set     per-mesh ratios, e.g. --set hair=0.12,gown_0=0.3 (a name matches meshes that start with it)
//     --force   slim a file that is already slimmed, or lighter than --skip-under (default 12000 triangles)
//     --focus   keep more detail high on the figure, e.g. --focus 0.68:2.5 (from 68% of the height up, the simplifier
//               sees the model 2.5 times larger, so the head and the hair round the face keep several times the
//               triangles and the skirt gives them up). Only the simplifier's view is enlarged: every vertex kept stays
//               exactly where it was. Made for Clementine's face (17 November 2026), thinned evenly it went angular.
//     --lens    a rounder focus on the face itself, e.g. --lens 0.8:0.09:3 (a ball centred at 80% of the height on the
//               front of the figure, its radius 9% of the height, seen 3 times larger). Faces are smooth, so the
//               simplifier spends little on them; hair, lace and creases take the triangles instead. Several lenses are
//               separated by commas: --lens 0.79:0.08:3,0.03:0.08:2 also keeps the shoes (where nothing is in the
//               middle, as between the feet, the ball sits at the figure's middle depth).
// The simplifier (meshoptimizer) is told about the painted colours and normals, so it thins flat-coloured areas hard
// and keeps triangles where a pattern or a crease is. Bones, skin weights, textures and node extras are untouched.
import { NodeIO } from '@gltf-transform/core';
import { weldPrimitive, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';

const argv = process.argv.slice(2), files = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const [src, dst] = files;
if (!src || !dst) { console.error('usage: node slim_glb.mjs in.glb out.glb [--ratio 0.2]'); process.exit(1); }
const RATIO = +opt('ratio', 0.2), ERROR = +opt('error', 0.01), MIN = +opt('min', 500), WC = +opt('color', 2), WN = +opt('normal', 0.5), WU = +opt('uv', 1.5);
const KEEP = String(opt('keep', 'eyedecal')).split(',').filter(Boolean);
const SET = Object.fromEntries(String(opt('set', '')).split(',').filter(Boolean).map((s) => { const [k, v] = s.split('='); return [k, +v]; }));
const [FOCUS_FROM, FOCUS] = String(opt('focus', '0:1')).split(':').map(Number);
const LENSES = String(opt('lens', '')).split(',').filter(Boolean).map((l) => l.split(':').map(Number)).filter((l) => l[2] > 1);

// The simplifier's view of the positions, with the parts that matter most enlarged. Only the simplifier sees this;
// the triangles it keeps are drawn from the real positions. Both warps only ever grow distances, smoothly, so nothing
// folds over in the enlarged view.
//  - focus: the top of the figure enlarged FOCUS times, ramping up over a tenth of the height. Sideways it scales about
//    the figure's middle; upwards it stretches by the same factor (the height is the integral of the scale).
//  - lens: a magnifying glass on the face (or the shoes). Inside the ball everything is enlarged; outside, the distance
//    from its centre is mapped by a rising function, easing back towards life size.
function simplifierView(positions) {
  if (!(FOCUS > 1) && !LENSES.length) return { view: positions, gain: null };
  const n = positions.length / 3;
  let lo = Infinity, hi = -Infinity, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { const y = positions[i * 3 + 1]; lo = Math.min(lo, y); hi = Math.max(hi, y); cx += positions[i * 3]; cz += positions[i * 3 + 2]; }
  cx /= n; cz /= n;
  const h = hi - lo, F = FOCUS > 1 ? FOCUS : 1, y0 = lo + h * FOCUS_FROM, band = h * 0.1, k = (F - 1) / band;
  const scale = (y) => y <= y0 ? 1 : y >= y0 + band ? F : 1 + (y - y0) * k;
  const lift = (y) => y <= y0 ? y : y >= y0 + band ? y0 + band * (1 + F) / 2 + (y - y0 - band) * F : y + k * (y - y0) ** 2 / 2;
  const focus = (x, y, z) => { const s = scale(y); return [cx + (x - cx) * s, lift(y), cz + (z - cz) * s]; };
  // each lens is placed on the real figure: at its share of the height, on the front near the middle (the nose, or
  // hair falling in front of the face), centred a little behind the surface so the ball takes in the whole face
  const lenses = [];
  const warp = (p) => {   // focus, then each lens in turn; returns the position and how much it was enlarged
    let g = scale(p[1]); p = focus(p[0], p[1], p[2]);
    for (const { c, R, mag } of lenses) {
      const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], r = Math.hypot(dx, dy, dz);
      const s = r > 1e-12 ? (r < R ? mag : (mag * R + (r - R)) / r) : mag;
      p = [c[0] + dx * s, c[1] + dy * s, c[2] + dz * s]; g *= s;
    }
    return [p, g];
  };
  for (const [at, rad, mag] of LENSES) {
    const ly = lo + h * at, R = h * rad; let front = -Infinity;
    for (let i = 0; i < n; i++) if (Math.abs(positions[i * 3 + 1] - ly) < h * 0.02 && Math.abs(positions[i * 3] - cx) < h * 0.02) front = Math.max(front, positions[i * 3 + 2]);
    const [c, g] = warp([cx, ly, front > -Infinity ? front - R * 0.6 : cz]);   // placed in the view the earlier warps made
    lenses.push({ c, R: R * g, mag });
  }
  // each vertex's enlargement, so the simplifier's other measures (how the surface turns, painted colours) are
  // enlarged with it; otherwise a smooth face still loses out to the creases of the skirt
  const out = new Float32Array(positions.length), gain = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [p, g] = warp([positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]);
    out[i * 3] = p[0]; out[i * 3 + 1] = p[1]; out[i * 3 + 2] = p[2]; gain[i] = g;
  }
  return { view: out, gain };
}

await MeshoptSimplifier.ready;
const io = new NodeIO();
const doc = await io.read(src);
const root = doc.getRoot();
const nodeNames = () => root.listNodes().map((n) => n.getName()).sort().join('|');
const namesBefore = nodeNames();
// a file is only slimmed once (running this twice would thin it twice), and light files are left alone
const slimmed = !!(root.getExtras() || {}).slimmed;
const total = root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((t, p) => t + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
if (!argv.includes('--force') && (slimmed || total < +opt('skip-under', 12000))) {
  console.log(`${src}: ${Math.round(total)} triangles, ${slimmed ? 'already slimmed' : 'light enough'}; left as it is (--force to slim anyway)`);
  if (src !== dst) fs.copyFileSync(src, dst);
  process.exit(0);
}
root.setExtras({ ...(root.getExtras() || {}), slimmed: true });
const sizeBefore = fs.statSync(src).size;
let before = 0, after = 0;
const rows = [];
for (const mesh of root.listMeshes()) {
  // a mesh is named after the node that holds it when it has no name of its own
  const name = mesh.getName() || (mesh.listParents().find((p) => p.propertyType === 'Node') || { getName: () => '' }).getName();
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMode() !== 4) continue;   // triangles only
    weldPrimitive(prim);
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const indices = new Uint32Array(idx.getArray()), tris = indices.length / 3;
    before += tris;
    const setKey = Object.keys(SET).find((k) => name.startsWith(k));
    const ratio = setKey ? SET[setKey] : RATIO;
    if (tris < MIN || KEEP.some((k) => name.startsWith(k)) || ratio >= 1) { after += tris; rows.push([name, tris, tris]); continue; }
    const n = pos.getCount(), positions = new Float32Array(n * 3), el = [];
    for (let i = 0; i < n; i++) { pos.getElement(i, el); positions[i * 3] = el[0]; positions[i * 3 + 1] = el[1]; positions[i * 3 + 2] = el[2]; }
    // attributes the simplifier should respect: normals (creases) and painted colours (patterns)
    const nor = prim.getAttribute('NORMAL'), col = prim.getAttribute('COLOR_0'), uv = WU > 0 ? prim.getAttribute('TEXCOORD_0') : null;
    const stride = (nor ? 3 : 0) + (col ? 3 : 0) + (uv ? 2 : 0), attrs = new Float32Array(n * Math.max(stride, 1)), weights = [];
    if (nor) weights.push(WN, WN, WN); if (col) weights.push(WC, WC, WC); if (uv) weights.push(WU, WU);
    const target = Math.max(3, Math.floor(tris * ratio) * 3), { view, gain } = simplifierView(positions);
    for (let i = 0; i < n; i++) {
      let o = i * stride;
      if (nor) { nor.getElement(i, el); attrs[o++] = el[0]; attrs[o++] = el[1]; attrs[o++] = el[2]; }
      if (col) { col.getElement(i, el); attrs[o++] = el[0]; attrs[o++] = el[1]; attrs[o++] = el[2]; }
      if (uv) { uv.getElement(i, el); attrs[o++] = el[0]; attrs[o++] = el[1]; }
      if (gain) for (let j = i * stride; j < o; j++) attrs[j] *= gain[i];
    }
    const [out] = stride
      ? MeshoptSimplifier.simplifyWithAttributes(indices, view, 3, attrs, stride, weights, null, target, ERROR, [])
      : MeshoptSimplifier.simplify(indices, view, 3, target, ERROR, []);
    idx.setArray(new Uint32Array(out));
    compactPrimitive(prim);
    const left = prim.getIndices().getCount() / 3;
    after += left; rows.push([name, tris, left]);
  }
}
// unused accessors left behind by welding and compacting
for (const a of root.listAccessors()) if (a.listParents().length <= 1) a.dispose();
if (nodeNames() !== namesBefore) { console.error('node names changed; not writing'); process.exit(1); }
await io.write(dst, doc);
rows.sort((a, b) => b[1] - a[1]);
for (const [name, a, b] of rows.slice(0, 14)) console.log(`  ${String(a).padStart(7)} -> ${String(b).padStart(6)}  ${name}`);
console.log(`${src}: ${before} -> ${after} triangles, ${(sizeBefore / 1e6).toFixed(2)} MB -> ${(fs.statSync(dst).size / 1e6).toFixed(2)} MB`);
