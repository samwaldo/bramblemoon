// Screenshot the game at each time of day plus a close-up, in headless Chromium.
// Setup: run `npm install` in tools/ once (see tools/package.json), and serve the repo with `npm run serve`
// (python3 -m http.server 8768 in the repo root). Blender models and recorded voices only load over http.
// Usage: node tools/shoot.mjs http://localhost:8768/index.html <prefix> [width height dpr]
//   ONLY=midday,midnight  limits the time-of-day shots; AO_ONLY=1 shows the ambient-occlusion buffer instead;
//   OUT=dir sets the output folder (default ./shots); THREE_DIR overrides where three is served from.
// Software rendering is slow (well under 1 fps with post effects), so a full run takes a few minutes.
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, file, prefix, W = 1440, H = 900, DPR = 1] = process.argv;
const { browser: b, page: p, errors: errs } = await openGame(file, { width: W, height: H, dpr: DPR });
fs.mkdirSync(process.env.OUT || 'shots', { recursive: true });
await p.evaluate(() => { if (window.__castle.Post) window.__castle.Post.shed = () => false; document.getElementById('gateBtn').click(); }); await p.waitForTimeout(1500);
// stop the clock, lift the castle top off and let it finish, so the first picture isn't caught mid-lift
await p.evaluate(() => { const c = window.__castle; c.UI.setPlaying(false); document.getElementById('start').hidden = true; c.UI.setOutside(false); c.sim(4, 1 / 10, true); });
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
