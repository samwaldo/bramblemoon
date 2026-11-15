// A picture of every place other than the castle (the dungeon, the Secret Tower, and any place added later), with
// a few friends sent there, for checking changes to places, their lighting and their camera.
// Setup is the same as shoot.mjs (npm install in tools/, serve the repo), then
//   node tools/shoot_places.mjs http://localhost:8768/index.html <prefix>
// OUT=dir sets the output folder (default ./shots); ONLY=dungeon limits which places are drawn.
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, file, prefix = 'place'] = process.argv;
const OUT = process.env.OUT || 'shots';
const { browser: b, page: p, errors: errs } = await openGame(file, { width: 1200, height: 800 });
fs.mkdirSync(OUT, { recursive: true });
const places = await p.evaluate(() => {
  const c = window.__castle; c.Post.shed = () => false;
  document.getElementById('gateBtn').click(); c.UI.setPlaying(false); c.UI.setOutside(false); document.getElementById('start').hidden = true;
  c.Moments.cool = 1e9; c.Day.t = 1.5; c.sim(4, 1 / 10, true);
  return c.PLACES ? Object.keys(c.PLACES).filter((id) => id !== 'castle') : ['dungeon', 'nest'];
});
const only = (process.env.ONLY || '').split(',').filter(Boolean);
for (const id of places) {
  if (only.length && !only.includes(id)) continue;
  await p.evaluate((id) => {
    const c = window.__castle;
    // the same three friends walk in each time, so the picture also checks the way in (not Clementine or Julia:
    // the wardrobe in the Secret Tower opens its picture cards for them)
    for (const who of ['isla', 'mochi', 'iris']) c.commandTo(c.AGENTS.find((a) => a.id === who), id, { quiet: true });
    for (let t = 0; t < 120 && !c.AGENTS.filter((a) => ['isla', 'mochi', 'iris'].includes(a.id)).every((a) => a.mode === 'act'); t += 2) c.sim(2, 1 / 10, true);
    c.View.set(id); c.DEBUG.speed = 0; c.sim(1.5, 1 / 10);
  }, id);
  await p.screenshot({ path: `${OUT}/${prefix}-${id}.png` });
  await p.evaluate(() => { window.__castle.DEBUG.speed = 1; });
}
console.log(prefix, 'places:', places.join(', '), 'errors:', errs.filter((e) => !e.includes('GPU stall')).slice(0, 8));
await b.close();
