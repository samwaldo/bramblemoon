// Pictures of any .glb model on its own, before it goes in the game: whole figure from the front, three-quarter and
// back, and a close-up of the head, on one sheet. The top row shows the model's own colours with no lighting (what
// the painted texture really is); the bottom row is lit plainly so the shape can be judged.
// Setup: serve the repo (python3 -m http.server 8768 in the repo root), for the game's copy of three.js.
// Usage: node tools/shoot_glb.mjs <model.glb> <out.png> [--head 0.78] [--clip Walking --at 0.3] [--base http://localhost:8768]
//   --head  how far up the figure the head close-up is centred, as a fraction of its height (default 0.78)
//   --pose  turn bones by name, e.g. --pose leg_0:x:0.6,leg_1:x:-0.6,head:x:0.4 (a four-legged rig, which has no clips)
//   --clip  pose a rigged model part-way through one of its animation clips (--at 0..1, default 0.3) and show it from
//           the side instead of the back: the way to check that skirts, sleeves and hair follow the skeleton
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const [model, out] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
const BASE = opt('base', 'http://localhost:8768'), HEAD = +opt('head', 0.78), CLIP = opt('clip', ''), AT = +opt('at', 0.3), POSE = opt('pose', '');
const CHROME = '/opt/pw-browsers/chromium';

const PAGE = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#f4e2cc}</style>
<script type="importmap">{ "imports": { "three": "/vendor/three/build/three.module.min.js", "three/addons/": "/vendor/three/addons/" } }</script>
<canvas id="c" width="1600" height="1000"></canvas>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const W = 400, H = 500, HEAD = ${HEAD};
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setScissorTest(true); renderer.outputColorSpace = THREE.SRGBColorSpace;
const gltf = await new GLTFLoader().loadAsync('/__model.glb');
const root = gltf.scene; root.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
let tris = 0; const lit = [], flat = [];
root.traverse((o) => { if (o.isMesh) { tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  lit.push([o, new THREE.MeshLambertMaterial({ map: o.material.map || null, color: o.material.map ? 0xffffff : o.material.color, vertexColors: !!o.geometry.attributes.color })]);
  flat.push([o, new THREE.MeshBasicMaterial({ map: o.material.map || null, color: o.material.map ? 0xffffff : o.material.color, vertexColors: !!o.geometry.attributes.color })]); } });
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4e2cc); scene.add(root);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(2, 3, 4); scene.add(sun);
// --pose leg_0:x:0.6,head:x:0.5: turn named bones or nodes (a four-legged rig has no clips; see rig_quad_meshy.py)
for (const it of ${JSON.stringify(POSE)}.split(',').filter(Boolean)) { const [n, ax, v] = it.split(':'); const o = root.getObjectByName(n); if (o) o.rotation[ax] = +v; }
root.updateMatrixWorld(true);
const CLIP = ${JSON.stringify(CLIP)};
if (CLIP) {
  const clip = gltf.animations.find((c) => c.name === CLIP); if (!clip) throw new Error('no clip called ' + CLIP);
  const mixer = new THREE.AnimationMixer(root); mixer.clipAction(clip).play(); mixer.setTime(clip.duration * ${AT});
  root.traverse((o) => { o.frustumCulled = false; }); root.updateMatrixWorld(true);
}
const views = [[0, 0, 1], [35, 0, 1], [CLIP ? 90 : 180, 0, 1], [0, 1, 0], ];
for (let row = 0; row < 2; row++) {
  for (const [o, m] of (row ? lit : flat)) o.material = m;
  views.forEach(([az, head], i) => {
    const h = head ? size.y * 0.3 : size.y * 1.08, cy = head ? box.min.y + size.y * HEAD : mid.y;
    const cam = new THREE.OrthographicCamera(-h * W / H / 2, h * W / H / 2, h / 2, -h / 2, 0.01, 100);
    const a = az * Math.PI / 180, d = 10;
    cam.position.set(mid.x + Math.sin(a) * d, cy + (head ? 0 : 0), mid.z + Math.cos(a) * d); cam.lookAt(mid.x, cy, mid.z);
    renderer.setViewport(i * W, (1 - row) * H, W, H); renderer.setScissor(i * W, (1 - row) * H, W, H); renderer.render(scene, cam);
  });
}
window.__done = { tris: Math.round(tris), size: size.toArray().map((v) => +v.toFixed(3)), bones: (() => { let n = 0; root.traverse((o) => { if (o.isBone) n++; }); return n; })(), clips: gltf.animations.map((c) => c.name) };
</script>`;

const browser = await pw.chromium.launch({ ...(fs.existsSync(CHROME) ? { executablePath: CHROME } : {}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('requestfailed', (r) => errors.push('failed ' + r.url()));
await page.route('**/__glb_view.html', (r) => r.fulfill({ body: PAGE, contentType: 'text/html' }));
await page.route('**/__model.glb', (r) => r.fulfill({ body: fs.readFileSync(model), contentType: 'model/gltf-binary' }));
await page.goto(BASE + '/__glb_view.html');
try { await page.waitForFunction(() => window.__done, null, { timeout: +opt('timeout', 60) * 1000 }); } catch (e) { console.error('did not finish', errors); await browser.close(); process.exit(1); }
await page.locator('#c').screenshot({ path: out });
console.log(out, JSON.stringify(await page.evaluate(() => window.__done)), errors.length ? errors : '');
await browser.close();
