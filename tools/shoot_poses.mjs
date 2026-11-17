// Close-ups of friends doing things, for checking a model's poses: each [friend, room, verb] is stood at a spot in that
// room that allows the verb, the camera zooms in, and the picture is taken mid-action.
// Setup as shoot.mjs, then: node tools/shoot_poses.mjs <url> <folder> julia:throne:sit julia:court:sing clementine:meadow:dance ...
// Each job is friend:room:verb[:zoom[:outfit]] (zoom: the camera's view size, default 4; outfit: a key for setOutfit).
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, file, out = 'shots', ...jobs] = process.argv;
fs.mkdirSync(out, { recursive: true });
const { browser: b, page: p, errors: errs } = await openGame(file, { width: 900, height: 700 });
await p.evaluate(() => {
  const c = window.__castle; c.Post.shed = () => false; c.Moments.cool = 1e9;
  document.getElementById('gateBtn').click(); c.UI.setPlaying(false); c.UI.setOutside(false);
  for (const id of ['start', 'topbar', 'camctl', 'tray', 'jar', 'banner', 'portrait']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
  c.Day.t = 1.5; c.sim(3, 1 / 10, true);
});
await p.waitForFunction(() => { const c = window.__castle; return !c.LOOK.ink || ['storybook/clementine-fairy', 'storybook/julia-sea'].every((n) => c.Models.has(n)); }, null, { timeout: 120000 }).catch(() => {});
for (const job of jobs) {
  const [id, room, verb, view = '4', outfit = ''] = job.split(':');
  const r = await p.evaluate(([id, room, verb, view, outfit]) => {
    const c = window.__castle, a = c.AGENTS.find((x) => x.id === id);
    if (outfit !== '' && a.rig.setOutfit) { a.rig.setOutfit(+outfit); a.outfitHold = true; }
    const spot = c.SPOTS.find((s) => s.room === room && s.verbs.includes(verb) && (!s.occupant || s.occupant === a) && s.sp.includes(a.species)) || c.SPOTS.find((s) => s.room === room && s.verbs.includes(verb));
    if (!spot) return 'no spot';
    if (spot.occupant && spot.occupant !== a) spot.occupant.placeAt(c.SPOTS.find((s) => !s.occupant && s.room === 'kitchen'), 'idle');
    a.placeAt(spot, verb); a.manualHold = 9; c.DEBUG.speed = 1;
    if (c.View.place !== c.PLACES[room]?.id && c.PLACES[room]) c.View.set(room); else if (!c.PLACES[room] && c.View.place !== 'castle') c.View.set('castle');
    c.sim(2.2, 1 / 10, true);
    const pos = a.root.getWorldPosition(new c.THREE.Vector3()); pos.y += 0.9;
    c.Cam.follow = null; c.Cam.goal.copy(pos); c.Cam.target.copy(pos); c.Cam.viewGoal = c.Cam.view = +view;
    c.DEBUG.speed = 0; c.sim(0.4, 1 / 10);
    return a.verb;
  }, [id, room, verb, view, outfit]);
  await p.screenshot({ path: `${out}/${id}-${room}-${verb}${outfit !== '' ? '-' + outfit : ''}.png` });
  console.log(job, '->', r);
}
console.log('errors:', errs.filter((e) => !e.includes('GPU stall')).slice(0, 8));
await b.close();
