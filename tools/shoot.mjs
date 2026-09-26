// Screenshot the game at each time of day plus a close-up, in headless Chromium.
// Setup (outside the repo): npm i playwright three@0.169.0, then copy this file next to that node_modules.
// Usage: node shoot.mjs <http URL or absolute path to index.html> <prefix> [width height dpr]
//   Blender models and recorded voices only load over http: run `python3 -m http.server 8768` in the repo and
//   pass http://localhost:8768/index.html. A file path shows the built-in fallback shapes.
//   ONLY=midday,midnight  limits the time-of-day shots; AO_ONLY=1 shows the ambient-occlusion buffer instead;
//   OUT=dir sets the output folder (default ./shots); THREE_DIR overrides where three is served from.
// The page's CDN requests (three and its addons) are served from the local copy.
// Software rendering is slow (well under 1 fps with post effects), so a full run takes a few minutes.
import { chromium } from 'playwright';
import fs from 'fs';
const [,, file, prefix, W = 1440, H = 900, DPR = 1] = process.argv;
const ROOT = (process.env.THREE_DIR || new URL('./node_modules/three/', import.meta.url).pathname).replace(/\/?$/, '/');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +DPR });
await p.route('**/npm/three@0.169.0/**', (r) => {
  const rel = r.request().url().split('three@0.169.0/')[1];
  r.fulfill({ body: fs.readFileSync(ROOT + rel), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
});
await p.route('**fonts.g*/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
const errs = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
fs.mkdirSync(process.env.OUT || 'shots', { recursive: true });
await p.goto(/^https?:/.test(file) ? file : 'file://' + file); await p.waitForFunction(() => window.__castle, null, { timeout: 180000 });
await p.evaluate(() => { if (window.__castle.Post) window.__castle.Post.shed = () => false; document.getElementById('gateBtn').click(); }); await p.waitForTimeout(1500);
await p.evaluate(() => { const c = window.__castle; c.UI.setPlaying(false); document.getElementById('start').hidden = true; });
const ALL = [['morning', 0.45], ['midday', 1.5], ['evening', 2.5], ['midnight', 3.5]];
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const shots = only.length ? ALL.filter(([n]) => only.includes(n)) : ALL;
if (process.env.AO_ONLY) await p.evaluate(() => { window.__castle.Post.ao.output = 5; window.__castle.Post.bloom.enabled = false; });
for (const [name, t] of shots) {
  await p.evaluate((t) => { const c = window.__castle; c.Day.t = t; c.sim(0.6, 1 / 10); }, t);
  await p.screenshot({ path: `${process.env.OUT || 'shots'}/${prefix}-${name}.png` });
}
// close-up of the throne room and courtyard
await p.evaluate(() => { const c = window.__castle; c.Day.t = 1.5; c.Cam.goal.set(2, 0, -2); c.Cam.viewGoal = 13; c.sim(1.2, 1 / 10); });
await p.screenshot({ path: `${process.env.OUT || 'shots'}/${prefix}-closeup.png` });
const info = await p.evaluate(() => { const r = window.__castle.renderer.info.render; return { calls: r.calls, tris: r.triangles }; });
console.log(prefix, JSON.stringify(info), 'errors:', errs.slice(0, 8));
await b.close();
