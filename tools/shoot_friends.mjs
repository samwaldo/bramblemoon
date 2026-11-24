// Close-up pictures of every friend (and every gown Clementine and Julia have, and Mochi's dragon), for checking
// model changes.
// Setup is the same as shoot.mjs (npm install in tools/, serve the repo), then
//   node tools/shoot_friends.mjs http://localhost:8768/index.html <prefix>
// OUT=dir sets the output folder (default ./shots); ONLY=clementine,julia limits who is drawn; VIEW=3.4 sets the zoom;
// HAIR=pink dyes the hair of everyone who can be dyed (Clementine and Julia).
// Friends are stood in a row in the meadow at midday so the same run always gives the same picture.
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, file, prefix = 'friends'] = process.argv;
const OUT = process.env.OUT || 'shots', VIEW = +(process.env.VIEW || 3.4);
const { browser: b, page: p, errors: errs } = await openGame(file, { width: 760, height: 760 });
fs.mkdirSync(OUT, { recursive: true });
await p.evaluate(() => {
  const c = window.__castle; c.Post.shed = () => false;
  document.getElementById('gateBtn').click(); c.UI.setPlaying(false); c.UI.setOutside(false);
  for (const id of ['start', 'topbar', 'camctl', 'tray', 'jar', 'banner', 'portrait', 'overlay']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
  c.Day.t = 1.5; c.sim(4, 1 / 10, true);
  // stand everyone in a row in the meadow, facing the camera, doing nothing
  c.AGENTS.forEach((a, i) => {
    const spot = { room: 'meadow', pos: new c.THREE.Vector3(-9 + i * 3, 0, 20.5), face: Math.PI / 4, verbs: ['idle'], sp: 'hqf', level: 0, hop: 0, temp: true };
    spot.approach = spot.pos.clone(); a.placeAt(spot, 'idle'); a.manualHold = 9;
  });
  c.sim(1.5, 1 / 10, true);
  c.DEBUG.speed = 0;   // freeze the game's own clock: only sim() moves time from here, so every picture is repeatable
});
// the storybook gowns not worn at the start arrive in the background (version 33): wait for them
// (since version 43 a gown loads when first worn: fetch every gown of everyone who dresses up; missing ones are skipped)
await p.evaluate(() => { const c = window.__castle; return Promise.all(c.AGENTS.filter((a) => a.rig.files).map((a) => c.Models.load(Object.values(a.rig.files)))); }).catch(() => console.log('storybook gowns did not arrive'));
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const ids = await p.evaluate(() => window.__castle.AGENTS.map((a) => a.id));
const shots = [];
for (const id of ids) {
  if (only.length && !only.includes(id)) continue;
  const outfits = await p.evaluate((id) => { const a = window.__castle.AGENTS.find((x) => x.id === id); return a.rig.files ? Object.keys(a.rig.files).map(Number).filter((k) => a.rig.ready(k)) : a.rig.setOutfit && id === 'clementine' ? [0, 1, 2, 3] : [null]; }, id);
  for (const k of outfits) shots.push([id, k, false]);
  if (id === 'mochi') shots.push([id, null, true]);
}
for (const [id, k, dragon] of shots) {
  await p.evaluate(([id, k, dragon, view, hair]) => {
    const c = window.__castle, a = c.AGENTS.find((x) => x.id === id);
    if (k != null) a.rig.setOutfit(k);
    if (hair && a.rig.setHair) a.rig.setHair(hair);
    if (dragon) a.setDragon(true);
    const h = a.rig.height * a.root.scale.y;
    c.Cam.follow = null; c.Cam.goal.set(a.pos.x, h * 0.55, a.pos.z); c.Cam.target.copy(c.Cam.goal); c.Cam.view = c.Cam.viewGoal = Math.max(view * 0.6, h * view / 1.4);
    c.sim(dragon ? 0.05 : 0.3, 1 / 10);   // the dragon turns back after 0.2 s away from Queen Julia, so draw him straight away
  }, [id, k, dragon, VIEW, process.env.HAIR || '']);
  await p.screenshot({ path: `${OUT}/${prefix}-${id}${k != null ? '-' + k : ''}${dragon ? '-dragon' : ''}.png` });
}
const tris = await p.evaluate(() => window.__castle.AGENTS.map((a) => { let t = 0; a.root.traverse((o) => { if (o.isMesh && o.geometry) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return [a.id, Math.round(t)]; }));
console.log(prefix, 'triangles per friend:', JSON.stringify(tris), 'errors:', errs.filter((e) => e.startsWith('error') || !e.includes('GPU stall')).slice(0, 8));
await b.close();
