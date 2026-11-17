// The height to ask Meshy's rigging for, so that a new outfit of a character comes out the same size as the one
// already in hand. Why: Meshy scales every model it builds to the same total height, so a gown with horns (Clementine's
// dark-fairy gown) or a tall crown makes the body smaller, and a rig at the usual height would shrink her. This measures
// from the feet to the tip of the nose, which no outfit changes, and scales each new model to match.
// Setup: `npm install` in tools/ once. Usage:
//   node tools/models/rig_height.mjs <rigged reference.glb> <new clean model.glb> [more.glb ...] [--band 0.62:0.84]
//     the reference is a rigged model of the same character already at game size (assets/models/storybook/...)
//     each new model is the clean, unrigged file that will be sent to rigging
//     --band  where to look for the nose, as fractions of the height: the default suits a child (about 3.5 heads
//             tall); for a grown-up (about 6 heads) use 0.8:0.95, or the chest is found instead
// Prints the --height-meters for each new model.
import { NodeIO } from '@gltf-transform/core';

const io = new NodeIO();
const argv = process.argv.slice(2), bi = argv.indexOf('--band');
const [B0, B1] = (bi < 0 ? '0.62:0.84' : argv[bi + 1]).split(':').map(Number);
async function measure(file) {
  const prim = (await io.read(file)).getRoot().listMeshes()[0].listPrimitives()[0], a = prim.getAttribute('POSITION').getArray(), n = a.length / 3;
  let lo = Infinity, hi = -Infinity, cx = 0;
  for (let i = 0; i < n; i++) { lo = Math.min(lo, a[i * 3 + 1]); hi = Math.max(hi, a[i * 3 + 1]); cx += a[i * 3]; }
  cx /= n;
  // the nose tip: the front-most point near the middle, within the band (below any crown or tiara)
  const h = hi - lo; let front = -Infinity, nose = 0;
  for (let i = 0; i < n; i++) {
    const f = (a[i * 3 + 1] - lo) / h;
    if (f > B0 && f < B1 && Math.abs(a[i * 3] - cx) < 0.012 * h && a[i * 3 + 2] > front) { front = a[i * 3 + 2]; nose = a[i * 3 + 1] - lo; }
  }
  return { h, nose };
}
const [ref, ...files] = argv.filter((a, i) => bi < 0 || (i !== bi && i !== bi + 1));
if (!files.length) { console.error('usage: node rig_height.mjs <rigged reference.glb> <new clean model.glb> [...]'); process.exit(1); }
const r = await measure(ref);
console.log(`${ref}: ${r.h.toFixed(3)} tall, nose at ${r.nose.toFixed(3)} (${(r.nose / r.h * 100).toFixed(1)}% of the height)`);
for (const f of files) {
  const m = await measure(f);
  console.log(`${f}: nose at ${(m.nose / m.h * 100).toFixed(1)}% of the height -> --height-meters ${(m.h * r.nose / m.nose).toFixed(3)}`);
}
