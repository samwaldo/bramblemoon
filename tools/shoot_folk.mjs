// Pictures of the village's people (version 32): the whole village, then a close-up of each one just after being
// tapped, so the speech bubble, the turn to the camera and the pose can be checked. They load in the background, so
// this waits for them. Setup as shoot.mjs (npm install in tools/, serve the repo), then
//   node tools/shoot_folk.mjs http://localhost:8768/index.html <folder> [?look=classic]
import { openGame } from './browser.mjs';
import fs from 'fs';
const [,, file, out = 'shots', look = ''] = process.argv;
fs.mkdirSync(out, { recursive: true });
const { browser: b, page: p, errors: errs } = await openGame(file + look, { width: 1200, height: 800 });
await p.evaluate(() => {
  const c = window.__castle; c.Post.shed = () => false;
  document.getElementById('gateBtn').click(); c.UI.setPlaying(false); c.UI.setOutside(false); document.getElementById('start').hidden = true;
  c.Moments.cool = 1e9; c.Day.t = 1.3; c.sim(2, 1 / 10, true);
});
await p.waitForFunction(() => window.__castle.PLACES.village.folk.length === 3, null, { timeout: 120000 });
const shot = async (name, fn, arg) => { await p.evaluate(fn, arg); await p.screenshot({ path: `${out}/${name}.png` }); };
await shot('wide', () => { const c = window.__castle; c.View.set('village'); c.sim(3, 1 / 10, true); c.DEBUG.speed = 0; c.sim(0.5, 1 / 10); });
for (const [id, z] of [['mum', 9], ['girl', 7], ['stableboy', 7]]) {
  await shot('near-' + id, ([id, z]) => { const c = window.__castle; c.DEBUG.speed = 1; const r = c.PROPS.find((q) => q.name === id); const pos = r.root.getWorldPosition(new c.THREE.Vector3()); c.Cam.goal.copy(pos); c.Cam.target.copy(pos); c.Cam.viewGoal = c.Cam.view = z; r.onClick(); c.sim(1.6, 1 / 10, true); c.DEBUG.speed = 0; c.sim(0.3, 1 / 10); }, [id, z]);
}
console.log('errors:', errs.filter((e) => !e.includes('GPU stall')).slice(0, 8));
await b.close();
