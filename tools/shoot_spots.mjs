// Pictures of chosen spots on the castle's ground, for checking scenery out in the world (entrances, landmarks).
//   node tools/shoot_spots.mjs http://localhost:8768/index.html <prefix> "name:x,z,view[,az]" ...
// OUT=dir sets the output folder (default ./shots); TOD=0..3 picks the time of day (default 1, midday); PLACE=id looks
// inside that place instead, with x measured from the place's own middle.
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, file, prefix = 'spot', ...specs] = process.argv;
const OUT = process.env.OUT || 'shots';
const { browser: b, page: p, errors: errs } = await openGame(file, { width: 1200, height: 800 });
fs.mkdirSync(OUT, { recursive: true });
await p.evaluate((tod) => {
  const c = window.__castle; c.Post.shed = () => false;
  document.getElementById('gateBtn').click(); c.UI.setPlaying(false); c.UI.setOutside(false); document.getElementById('start').hidden = true;
  c.Moments.cool = 1e9; c.Day.t = tod + 0.5; c.sim(3, 1 / 10, true); c.DEBUG.speed = 0;
}, +(process.env.TOD ?? 1));
for (const s of specs) {
  const [name, rest] = s.split(':'); const [x, z, view, az] = rest.split(',').map(Number);
  await p.evaluate(([x, z, view, az, place]) => {
    const c = window.__castle, C = c.Cam;
    if (place) { c.View.set(place); x += c.PLACES[place].x || 0; C.clampGoal = () => {}; }
    C.follow = null; C.goal.set(x, 0, z); C.target.set(x, 0, z); C.viewGoal = C.view = view;
    if (Number.isFinite(az)) C.az = C.azT = az * Math.PI / 180;
    c.sim(1.2, 1 / 10);
  }, [x, z, view, az, process.env.PLACE || '']);
  await p.screenshot({ path: `${OUT}/${prefix}-${name}.png` });
}
console.log(prefix, 'errors:', errs.filter((e) => !e.includes('GPU stall')).slice(0, 8));
await b.close();
