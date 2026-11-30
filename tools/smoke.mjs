// Smoke test: boots the game and walks every friend from every room to every other room, without drawing.
// It fails (exit code 1) if anything logs an error, a model falls back to the built-in shapes, a friend can't find
// a route, or a friend doesn't end up in the room they were sent to. Run it before merging into main.
// Setup is the same as shoot.mjs (npm install in tools/, serve the repo), then
//   node tools/smoke.mjs http://localhost:8768/index.html        (takes about a minute)
// SHARD=k/n walks only every n-th starting room from the k-th (0-based), so a long run can be split into parts that each
// fit in a time limit: SHARD=0/4, 1/4, 2/4 and 3/4 together cover everything.
import { openGame } from './browser.mjs';
const [,, file = 'http://localhost:8768/index.html'] = process.argv;
const { browser, page, errors } = await openGame(file, { width: 800, height: 600 });
const SHARD = (process.env.SHARD || '0/1').split('/').map(Number);
const result = await page.evaluate(async (SHARD) => {
  const c = window.__castle;
  c.Post.shed = () => false;
  document.getElementById('gateBtn').click();
  c.UI.setPlaying(false); c.UI.setOutside(false);
  c.Moments.cool = 1e9;   // no kindness Moments while the test is walking everyone about
  const rooms = Object.keys(c.UI.labels || {}).length ? Object.keys(c.UI.labels) : ['tower', 'throne', 'kitchen', 'gallery', 'bedroom', 'court', 'stable', 'meadow', 'dungeon', 'nest'];
  const fails = [];
  let legs = 0;
  // remember what each order returned and where it was headed, so a failure explains itself
  const ret = {}, at = (v) => `(${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)})`;
  for (const a of c.AGENTS) { const go = a.goTo.bind(a); a.goTo = (room, o) => { const res = go(room, o); ret[a.id] = { room, res, to: a.dest ? `${a.dest.room} ${at(a.dest.pos)}` : null, steps: a.path.length }; return res; }; }
  const settle = (max = 240) => { for (let t = 0; t < max; t += 2) { c.sim(2, 1 / 10, true); if (c.AGENTS.every((a) => a.mode === 'act' && !a.pending)) return true; } return false; };
  const send = (room, from) => {
    for (const a of c.AGENTS) c.commandTo(a, room, { quiet: true });
    const ok = settle();
    for (const a of c.AGENTS) {
      legs++;
      if (a.room !== room) fails.push(`${a.id}: sent to ${room}${from ? ' from ' + from : ''}, ended in ${a.room} (${a.mode}) at ${at(a.pos)}; order returned ${JSON.stringify(ret[a.id])}; spot ${a.spot ? `${a.spot.room}${a.spot.temp ? ' (wander)' : ' #' + a.spot.id} at ${at(a.spot.pos)}` : 'none'}`);
    }
    if (!ok) fails.push(`not everyone arrived in ${room}${from ? ' from ' + from : ''} within four minutes`);
  };
  c.sim(3, 1 / 10, true);
  rooms.forEach((from, i) => { if (i % SHARD[1] !== SHARD[0]) return; for (const to of rooms) { if (from === to) continue; send(from); send(to, from); } });
  // a full day on the schedule, to catch anything that only happens at a change of time
  c.UI.setPlaying(true); c.sim(260, 1 / 10, true); c.UI.setPlaying(false);
  const models = Object.keys(c.Models.gltf);
  // one drawn frame, so a broken shader or material shows up as an error; count everything it draws (all passes)
  const info = c.renderer.info; info.autoReset = false; info.reset();
  c.sim(0.2, 1 / 10);
  const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
  return { rooms, legs, fails, models, calls, tris };
}, SHARD);
await browser.close();
const bad = errors.filter((e) => !/GPU stall|GL_CLOSE_PATH_NV|speechSynthesis|AudioContext/.test(e));
const fallbacks = bad.filter((e) => /built-in shapes/.test(e));
console.log(`smoke: ${result.legs} walks between ${result.rooms.length} rooms, ${result.models.length} models loaded, one frame = ${result.calls} draw calls and ${result.tris} triangles`);
for (const f of result.fails.slice(0, 20)) console.log('  FAIL', f);
for (const e of bad.slice(0, 20)) console.log('  LOG ', e.slice(0, 300));
const ok = !result.fails.length && !bad.length;
console.log(ok ? 'smoke: PASS' : `smoke: FAIL (${result.fails.length} walk failures, ${bad.length} errors or warnings, ${fallbacks.length} model fallbacks)`);
process.exit(ok ? 0 : 1);
