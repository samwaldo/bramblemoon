// Stops a Meshy character's clothes and hair being dragged about by the arms. Why: Meshy's automatic rigging lets
// thousands of vertices of the bodice, the hair down the back and the top of the skirt lean partly on the arm bones,
// so when an arm is raised (magic, a wave, a sip of tea) the cloth comes up with it (Sam, 17 November 2026). This
// keeps arm weights only on the arms themselves: each vertex's distance from the bones of the arm (shoulder to elbow,
// elbow to wrist, wrist to fingertips) is measured in the bind pose, and a vertex outside the arm's thickness gives
// its arm weight back to the body bones it already leans on (or to the nearest spine bone), fading over a short band
// so nothing tears. The skeleton, the clips and every other weight are untouched.
// Setup: `npm install` in tools/ once. Usage:
//   node tools/models/arm_weights.mjs in.glb out.glb [--upper 0.075] [--fore 0.05] [--hand 0.045]
//     --upper, --fore, --hand  the arm's thickness round each bone, as a fraction of the figure's height (a puffed
//                               sleeve needs more round the upper arm)
import { NodeIO } from '@gltf-transform/core';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : +argv[i + 1]; };
const [src, dst] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
if (!dst) { console.error('usage: node arm_weights.mjs in.glb out.glb'); process.exit(1); }
const io = new NodeIO(), doc = await io.read(src), root = doc.getRoot();
const skin = root.listSkins()[0], joints = skin.listJoints(), names = joints.map((j) => j.getName().replace(/^mixamorig:?/, ''));
const ibm = skin.getInverseBindMatrices().getArray();

// where each joint sits in the mesh's own space at bind time: the translation of its inverse bind matrix's inverse
function invert(m) {
  const a = Array.from(m), inv = new Array(16);
  inv[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
  inv[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
  inv[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
  inv[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
  inv[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
  inv[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
  inv[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
  inv[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
  inv[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
  inv[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
  inv[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
  inv[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
  inv[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
  inv[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
  inv[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
  inv[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
  const det = a[0] * inv[0] + a[1] * inv[4] + a[2] * inv[8] + a[3] * inv[12];
  return inv.map((v) => v / det);
}
const jp = {};
names.forEach((n, i) => { const m = invert(ibm.slice(i * 16, i * 16 + 16)); jp[n] = [m[12], m[13], m[14]]; });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const segDist = (p, a, b) => { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab))); const q = add(a, mul(ab, t)), d = sub(p, q); return Math.sqrt(dot(d, d)); };

const prim = root.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION').getArray(), J = prim.getAttribute('JOINTS_0').getArray(), W = prim.getAttribute('WEIGHTS_0').getArray();
let lo = Infinity, hi = -Infinity; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
const h = hi - lo, R = { upper: opt('upper', 0.075) * h, fore: opt('fore', 0.05) * h, hand: opt('hand', 0.045) * h };
// each side's arm as three pieces; the fingertips are the wrist carried on as far again as half the forearm
const arm = {};
for (const side of ['Left', 'Right']) {
  const s = jp[side + 'Arm'], e = jp[side + 'ForeArm'], w = jp[side + 'Hand'], tip = add(w, mul(sub(w, e), 0.55));
  arm[side] = [[s, e, R.upper], [e, w, R.fore], [w, tip, R.hand]];
}
const armBone = (i) => /^(Left|Right)(Arm|ForeArm|Hand)/.test(names[i]), sideOf = (i) => (names[i].startsWith('Left') ? 'Left' : 'Right');
const spines = ['Spine02', 'Spine01', 'Spine', 'neck'].filter((n) => jp[n]).map((n) => [names.indexOf(n), jp[n][1]]);
let moved = 0, total = 0;
for (let v = 0; v < P.length / 3; v++) {
  const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
  let freed = 0;
  for (let k = 0; k < 4; k++) {
    const j = J[v * 4 + k], w = W[v * 4 + k]; if (w <= 0 || !armBone(j)) continue;
    // how far outside the arm this vertex is, against the piece of the arm it is nearest
    let out = Infinity; for (const [a, b, r] of arm[sideOf(j)]) out = Math.min(out, (segDist(p, a, b) - r) / r);
    const keep = 1 - Math.max(0, Math.min(1, out / 0.4));   // full weight inside, none 40% of a thickness outside
    if (keep < 1) { freed += w * (1 - keep); W[v * 4 + k] = w * keep; }
  }
  if (freed <= 1e-4) continue;
  total += freed; moved++;
  // hand it to the body bones this vertex already leans on, or to the spine bone nearest its height
  let body = 0; for (let k = 0; k < 4; k++) if (!armBone(J[v * 4 + k])) body += W[v * 4 + k];
  if (body > 0.05) { for (let k = 0; k < 4; k++) if (!armBone(J[v * 4 + k])) W[v * 4 + k] += freed * W[v * 4 + k] / body; }
  else {
    const [sp] = spines.reduce((best, s) => (Math.abs(s[1] - p[1]) < Math.abs(best[1] - p[1]) ? s : best));
    let slot = -1, least = Infinity; for (let k = 0; k < 4; k++) { if (J[v * 4 + k] === sp) { slot = k; break; } if (W[v * 4 + k] < least) { least = W[v * 4 + k]; slot = k; } }
    if (J[v * 4 + slot] !== sp) { freed += W[v * 4 + slot]; J[v * 4 + slot] = sp; W[v * 4 + slot] = 0; }
    W[v * 4 + slot] += freed;
  }
  let s = 0; for (let k = 0; k < 4; k++) s += W[v * 4 + k]; for (let k = 0; k < 4; k++) W[v * 4 + k] /= s;
}
prim.getAttribute('JOINTS_0').setArray(J); prim.getAttribute('WEIGHTS_0').setArray(W);
await io.write(dst, doc);
console.log(`${src.split('/').pop()}: ${moved} vertices let go of the arms (${total.toFixed(0)} vertices' worth of weight back on the body) -> ${dst}`);
