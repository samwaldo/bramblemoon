// A player's tour (version 143), on a tablet by default: start from an old save, look at every menu, play as Clementine,
// travel to the village and back, pause and unpause, do a whole adventure (the letter, the visit, the things to find,
// the prize), reload and check everything was remembered. The clock is run fast with __castle.sim. Fails with a list.
//   node tools/tour.mjs http://localhost:8768/index.html [tablet|desktop]      OUT=dir saves a picture of each step
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, url, device = 'tablet'] = process.argv;
const tablet = device === 'tablet', OUT = process.env.OUT || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const fails = [], ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) fails.push(what); };
const size = tablet ? { width: 1024, height: 768 } : { width: 1280, height: 800 };
const shot = async (p, name) => { if (!OUT || (process.env.KEEP && fs.existsSync(`${OUT}/${device}-${name}.png`))) return;   // (KEEP=1: only the pictures not taken yet)
  await p.evaluate(() => window.__castle.sim(0.05, 0.05)); await p.screenshot({ path: `${OUT}/${device}-${name}.png`, timeout: 240000 }); };
const press = async (p, sel) => {
  const found = await p.evaluate(([sel, touch]) => {
    const el = [...document.querySelectorAll(sel)].find((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed'); if (!el) return false;
    const r = el.getBoundingClientRect(), at = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerType: touch ? 'touch' : 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', at)); el.dispatchEvent(new PointerEvent('pointerup', at)); el.click(); return true;
  }, [sel, tablet]);
  if (!found) throw new Error('nothing to press: ' + sel);
};
const boot = async (init) => {
  const g = await openGame(url, { ...size, init, touch: tablet });
  await g.page.evaluate(() => { const c = window.__castle; c.Post.shed = () => false; document.getElementById('gateBtn').click(); c.sim(2.5, 1 / 10, true); });
  return g;
};
// run the clock until a test inside the page passes (or give up), a few game seconds at a time
const until = (p, fn, arg, max = 240) => p.evaluate(async ([src, arg, max]) => { const f = new Function('c', 'arg', 'return (' + src + ')(c, arg)'), c = window.__castle; for (let t = 0; t < max; t += 2) { if (f(c, arg)) return t; c.sim(2, 1 / 15, true); await new Promise((r) => setTimeout(r, 0)); } return -1; }, [fn.toString(), arg, max]);

// ---- 1. an old save (from before the straight style and before adventures) ----
const old = JSON.stringify({ v: 1, world: { t: 0.3, playing: true, looks: { clementine: { gown: 1, hair: 'pink', wear: ['bow'] } } } });
let { browser, page: p, errors } = await boot(`if (!sessionStorage.getItem('seeded')) { localStorage.setItem('bramblemoon.save', ${JSON.stringify(old)}); sessionStorage.setItem('seeded', 1); }`);
await p.evaluate(() => window.__castle.sim(2, 1 / 10, true));   // (her gown's model comes in its own time)
let st = await p.evaluate(() => { const r = window.__castle.AGENTS.find((a) => a.id === 'clementine').rig; return { gown: r.outfit, hair: r.hair, style: r.style, wear: [...r.wear] }; });
ok(st.gown === 1 && st.hair === 'pink' && st.style === 'curls' && st.wear.includes('bow'), `the old save's look comes back, with her curls (${JSON.stringify(st)})`);
await p.evaluate(() => { const l = document.querySelector('#adv-letter.on .lt-later'); if (l) l.click(); });
await shot(p, '01-start');

// ---- 2. every menu opens, pauses the world, and closes again ----
for (const [name, open, close] of [
  ['help', '#helpBtn', '#helpBtn'], ['todo', '#todoBtn', '#todoBtn'], ['map', '#mapBtn', null], ['wardrobe', '#wardBtn', null], ['places', '#placesBtn', null],
]) {
  const had = await p.evaluate((sel) => !!document.querySelector(sel), open); if (!had) { ok(false, `the ${name} button is there`); continue; }
  await press(p, open); await p.evaluate(() => window.__castle.sim(1.2, 1 / 10, true));
  const t0 = await p.evaluate(() => window.__castle.T); await new Promise((r) => setTimeout(r, 1500)); const t1 = await p.evaluate(() => window.__castle.T);
  const paused = await p.evaluate(() => window.__castle.Pause.on);
  ok(paused && t1 === t0, `the ${name} menu pauses the world (paused ${paused}, clock moved ${(t1 - t0).toFixed(2)} s)`);
  await shot(p, '02-' + name);
  if (close) await press(p, close); else await p.evaluate(() => { const c = window.__castle; if (c.Atelier.open) c.Atelier.close(); if (c.WorldMap.open) c.WorldMap.close(); if (c.Pickers.open) c.Pickers.close(); });
  await p.evaluate(() => window.__castle.sim(1, 1 / 10, true));
  const t2 = await p.evaluate(() => window.__castle.T); await new Promise((r) => setTimeout(r, 1500)); const t3 = await p.evaluate(() => window.__castle.T);
  ok(!(await p.evaluate(() => window.__castle.Pause.on)) && t3 > t2, `closing the ${name} menu lets the world go on`);
}

// ---- 3. play as Clementine, travel to the village and home again ----
await p.evaluate(() => { const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'); c.UI.play(a); });
let took = await until(p, (c) => { const a = c.AGENTS.find((x) => x.id === 'clementine'); return c.Cam.follow === a; }, null, 10);
ok(took >= 0, 'tapping to play as her makes the camera follow her');
await p.evaluate(() => { const c = window.__castle; c.commandTo(c.AGENTS.find((x) => x.id === 'clementine'), 'village'); });
took = await until(p, (c) => { const a = c.AGENTS.find((x) => x.id === 'clementine'); return a.room === 'village' && a.mode === 'act'; }, null, 300);
ok(took >= 0, `she walks to the village (${took} game seconds)`);
await shot(p, '03-village');
await p.evaluate(() => { const c = window.__castle; c.commandTo(c.AGENTS.find((x) => x.id === 'clementine'), 'nest'); });
took = await until(p, (c) => { const a = c.AGENTS.find((x) => x.id === 'clementine'); return a.room === 'nest' && a.mode === 'act'; }, null, 400);
ok(took >= 0, `and on to the Secret Tower, through the castle (${took} game seconds)`);
ok(await p.waitForFunction(() => { window.__castle.sim(0.2, 0.1, true); return window.__castle.View.place === 'nest'; }, null, { timeout: 60000, polling: 1000 }).then(() => true, () => false), 'the camera went with her into the tower');   // (the view changes behind a curtain, in real time)
await shot(p, '04-tower');

// ---- 4. a whole adventure: the letter, each step, the prize ----
await p.evaluate(() => { const c = window.__castle; c.Progress.set('adventuresDone', []); c.Progress.set('adventure', null); c.Adventures.offer(); });
await p.evaluate(() => window.__castle.sim(1, 1 / 10, true));
const letter = await p.evaluate(() => !!document.querySelector('#adv-letter.on'));
ok(letter, 'a letter for Clementine arrives');
await shot(p, '05-letter');
if (letter) await press(p, '#adv-letter .lt-go');
const ad = await p.evaluate(() => { const c = window.__castle, a = c.Adventures.cur(); return a && { id: a.id, steps: a.steps.map((s) => ({ kind: s.kind, room: s.room, item: s.item, tod: s.tod })) }; });
ok(!!ad, `the adventure starts (${ad && ad.id})`);
for (const [i, s] of (ad ? ad.steps : []).entries()) {
  await p.evaluate(([room, tod]) => { const c = window.__castle; c.Day.playing = false; if (tod && !tod.includes(c.Day.slot)) { c.Day.t = tod[0] + 0.05; c.sim(0.2, 0.1, true); } c.commandTo(c.AGENTS.find((x) => x.id === 'clementine'), room); }, [s.room, s.tod]);
  if (s.kind === 'find') {
    took = await until(p, (c, a) => { const x = c.AGENTS.find((q) => q.id === 'clementine'); return x.room === a.room && x.mode === 'act' && c.Adventures.items[a.id + ':' + a.item].g.visible; }, { ...s, id: ad.id }, 300);
    ok(took >= 0, `step ${i + 1}: she gets to the ${s.room} and the ${s.item} glints`);
    if (i === 1) await shot(p, '06-find');
    await p.evaluate((k) => { const c = window.__castle; c.Adventures.tapItem(c.Adventures.items[k]); }, ad.id + ':' + s.item);
  }
  took = await until(p, (c, n) => { const st = c.Adventures.state(); return !st || st.step > n; }, i, 300);
  if (took < 0) console.log('     where she is: ' + JSON.stringify(await p.evaluate(() => { const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'); return { room: a.room, mode: a.mode, target: a.target, pos: [a.root.position.x.toFixed(1), a.root.position.z.toFixed(1)], state: c.Adventures.state(), busy: c.Adventures.busyStep, paused: c.Pause.on }; })));
  ok(took >= 0, `step ${i + 1} (${s.kind} ${s.room}${s.item ? ' ' + s.item : ''}) is done`);
}
await p.evaluate(() => window.__castle.sim(6, 1 / 10, true));
const done = await p.evaluate(() => ({ done: window.__castle.Adventures.done(), wear: [...window.__castle.AGENTS.find((a) => a.id === 'clementine').rig.wear] }));
ok(ad && done.done.includes(ad.id), `the adventure is finished and remembered (${JSON.stringify(done)})`);
await shot(p, '07-prize');

// ---- 5. reload: the save keeps the adventure, the place and her look ----
const store = await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]))));
const errs1 = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e));
await browser.close();
({ browser, page: p, errors } = await boot(`(() => { const s = ${store}; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); })()`));
await p.evaluate(() => window.__castle.sim(2, 1 / 10, true));
st = await p.evaluate(() => { const c = window.__castle, r = c.AGENTS.find((a) => a.id === 'clementine').rig; return { done: c.Adventures.done(), gown: r.outfit, hair: r.hair, style: r.style }; });
ok(ad && st.done.includes(ad.id) && st.hair === 'pink' && st.style === 'curls', `after a reload it is all still there (${JSON.stringify(st)})`);
await shot(p, '08-reload');
const errs = [...errs1, ...errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e))];
ok(!errs.length, `no errors (${errs.slice(0, 3).join(' | ')})`);
await browser.close();
console.log(fails.length ? `${fails.length} FAILED` : 'all passed');
process.exit(fails.length ? 1 : 0);
