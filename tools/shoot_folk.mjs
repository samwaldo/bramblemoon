// Pictures of the second tier (version 38): Mum, the village girl, the stable boy and Moth, the friends picked from the
// Friends sheet (the Friends button at the start of the tray, version 93). Takes the open sheet, then a close-up of each one picked (portrait card, speech
// bubble and pose), and prints where each of them is at morning, midday and evening. Their models load in the
// background, so this waits for them, and it says if any of them is not drawn. Setup as shoot.mjs (npm install in tools/, serve the repo), then
//   node tools/shoot_folk.mjs http://localhost:8768/index.html <folder> [?look=classic]
import { openGame } from './browser.mjs';
import fs from 'fs';
const [,, file, out = 'shots', look = ''] = process.argv;
fs.mkdirSync(out, { recursive: true });
const { browser: b, page: p, errors: errs } = await openGame(file + look, { width: 1200, height: 800 });
await p.evaluate(() => {
  const c = window.__castle; c.Post.shed = () => false;
  document.getElementById('gateBtn').click(); c.UI.setPlaying(false); c.UI.setOutside(false); document.getElementById('start').hidden = true;
  c.Moments.cool = 1e9; c.Day.t = 0.5; c.sim(2, 1 / 10, true);
});
const tier = await p.evaluate(() => window.__castle.AGENTS.filter((a) => a.def.tier).map((a) => a.id));
await new Promise((r) => setTimeout(r, 20000));   // their models arrive in the background, in real time
await p.waitForFunction(() => window.__castle.AGENTS.filter((a) => a.def.tier).every((a) => a.rig.height > 0 && a.rig.root.visible !== false), null, { timeout: 120000 }).catch(() => {});
await p.evaluate(() => { const c = window.__castle; c.sim(1, 1 / 10, true); document.getElementById('friend-pick').click(); c.sim(0.6, 1 / 10); });
await p.screenshot({ path: `${out}/panel.png` });
for (const id of tier) {
  await p.evaluate((id) => {
    const c = window.__castle; c.DEBUG.speed = 1; const a = c.AGENTS.find((x) => x.id === id);
    c.Pickers.close(); c.UI.select(a); c.sim(0.2, 1 / 10);
    const pos = a.root.getWorldPosition(new c.THREE.Vector3()); const pl = Object.values(c.PLACES).find((q) => q.id !== 'castle' && Math.abs(pos.x - q.x) < 50); c.View.set(pl ? pl.id : 'castle');
    c.Cam.goal.copy(pos); c.Cam.target.copy(pos); c.Cam.viewGoal = c.Cam.view = 8; c.sim(1.2, 1 / 10, true); c.DEBUG.speed = 0; c.sim(0.3, 1 / 10);
  }, id);
  await p.screenshot({ path: `${out}/near-${id}.png` });
}
for (const [name, t] of [['morning', 0.05], ['midday', 1.05], ['evening', 2.05], ['midnight', 3.05]]) {
  const where = await p.evaluate((t) => {
    const c = window.__castle; c.DEBUG.speed = 1; c.UI.deselect(); c.Day.t = t; c.sim(70, 1 / 10, true);
    // each must have its model on (version 40: they used to vanish from midday on, dressed in outfits they lack)
    const drawn = (a) => { let n = 0; a.rig.root.traverse((o) => { if (o.isSkinnedMesh && o.visible) n++; }); return n > 0; };
    return c.AGENTS.filter((a) => a.def.tier).map((a) => `${a.id}: ${a.room} ${a.mode === 'act' ? a.verb : a.mode}${drawn(a) ? '' : ' (NOT DRAWN)'}`).join(' | ');
  }, t);
  console.log(name.padEnd(8), where);
}
console.log('errors:', errs.filter((e) => !e.includes('GPU stall')).slice(0, 8));
await b.close();
