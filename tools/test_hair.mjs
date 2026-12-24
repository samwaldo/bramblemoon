// Clementine's straight hair (version 142), played the way a child would: open the wardrobe, choose Straight and a
// colour, wear it, change gown and sparkles, check it stays through a save and a reload, that an old save (from before
// the straight style) brings her curls back, and that "Tidy up" does too. Also checks that the hair never tears or
// stretches in her poses (walking, sitting, arms up, looking round). Fails with a list of what went wrong.
// Setup as shoot.mjs (npm install in tools/, serve the repo), then:
//   node tools/test_hair.mjs http://localhost:8768/index.html [tablet]
// "tablet" plays it as an iPad would (a touch screen: taps, the lighter picture). OUT=dir saves pictures of each step.
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, url, device = 'desktop'] = process.argv;
const tablet = device === 'tablet', OUT = process.env.OUT || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const fails = [], ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) fails.push(what); };
const size = tablet ? { width: 1024, height: 768 } : { width: 1280, height: 800 };
const shot = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/${device}-${name}.png`, timeout: 240000 }); };

async function boot(init = null) {
  const g = await openGame(url, { ...size, init, touch: tablet });
  await g.page.evaluate(() => { const c = window.__castle; c.Post.shed = () => false; document.getElementById('gateBtn').click(); c.sim(2.5, 1 / 10, true); });
  return g;
}
// tap (tablet) or click (desktop) an element of the page, found by a CSS selector and, optionally, its title or text.
// Pressed from inside the page with the pointer events a finger or a mouse makes (the software renderer of the test
// machine keeps the page too busy for Playwright's own clicks: see CLAUDE.md)
async function press(p, sel, title = null) {
  const found = await p.evaluate(([sel, title, touch]) => {
    const el = [...document.querySelectorAll(sel)].find((e) => (!title || e.title === title || e.textContent.trim() === title) && e.offsetParent !== null);
    if (!el) return false;
    const r = el.getBoundingClientRect(), at = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerType: touch ? 'touch' : 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', at)); el.dispatchEvent(new PointerEvent('pointerup', at)); el.click();
    return true;
  }, [sel, title, tablet]);
  if (!found) throw new Error(`nothing to press: ${sel} ${title || ''}`);
}
const rigState = (p) => p.evaluate(() => {
  const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'), r = a.rig, o = r.outfits[r.shown];
  let locks = false; o.root.traverse((m) => { if (m.name === 'straight-locks' && m.visible) locks = true; });
  return { style: r.style, hair: r.hair, gown: r.outfit, shown: r.shown, wear: [...r.wear], locks, straightGeo: !!o.skins[0].geometry.attributes.aStraight };
});
const waitStraight = (p, on) => p.waitForFunction((on) => { const a = window.__castle.AGENTS.find((x) => x.id === 'clementine'), r = a.rig, o = r.outfits[r.shown]; return o && r.shown === r.outfit && !!o.skins[0].geometry.attributes.aStraight === on; }, on, { timeout: 240000 }).catch(() => console.log('     (still not ready after four minutes)'));   // (building straight hair for a gown that has just arrived can take a minute on a busy test machine)

// ---- 1. the wardrobe: Straight, independently of colour ----
let { browser, page: p, errors } = await boot();
await press(p, '#wardBtn');   // (the wardrobe button in the top bar, as a child would open it)
await p.waitForSelector('#atelier .at-card', { timeout: 60000 });
await press(p, '#atelier .at-who button[data-who="clementine"]');
await press(p, '#atelier .at-tabs button', 'Hair');
const cards = await p.evaluate(() => [...document.querySelectorAll('#atelier .at-card.at-style')].map((b) => b.title));
ok(cards.length === 2 && cards.includes('Straight') && cards.includes('Her own curls'), `the Hair tab offers her own curls and Straight (${cards.join(', ')})`);
await press(p, '#atelier .at-card.at-style', 'Straight');
await press(p, '#atelier .at-card', 'Glossy black');
const draft = await p.evaluate(() => ({ ...window.__castle.Atelier.draft, wear: [...window.__castle.Atelier.draft.wear] }));
ok(draft.style === 'straight' && draft.hair === 'black', `straight and glossy black chosen together (${draft.style}, ${draft.hair})`);
await press(p, '#atelier .at-card.at-style', 'Her own curls');
ok(await p.evaluate(() => window.__castle.Atelier.draft.hair === 'black' && window.__castle.Atelier.draft.style === 'curls'), 'back to curls keeps the colour');
await press(p, '#atelier .at-card.at-style', 'Straight');
await p.waitForTimeout(2500); await shot(p, '1-wardrobe-hair');
// the preview in the wardrobe has the straight hair on
const prev = await p.evaluate(() => { const e = window.__castle.Atelier.cur; return e && e.S && e.S.on && !!e.r.skins[0].geometry.attributes.aStraight; });
ok(prev, 'the wardrobe preview shows her hair straight');
// Julia's hair is already straight: no style choice for her
await press(p, '#atelier .at-who button[data-who="julia"]');
ok(await p.evaluate(() => document.querySelectorAll('#atelier .at-card.at-style').length === 0), 'Julia has no style choice (her hair is straight already)');
await press(p, '#atelier .at-who button[data-who="clementine"]');
await press(p, '#atelier .at-tabs button', 'Hair'); await press(p, '#atelier .at-card.at-style', 'Straight'); await press(p, '#atelier .at-card', 'Glossy black');
await press(p, '#atelier .at-wear');
await waitStraight(p, true);
let st = await rigState(p);
ok(st.style === 'straight' && st.hair === 'black' && st.locks && st.straightGeo, `Wear it! puts straight black hair on her in the game (${JSON.stringify(st)})`);

// ---- 2. gowns and sparkles keep the style ----
await p.evaluate(() => { const c = window.__castle; c.Atelier.close(null); });
await p.evaluate(() => { const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'); c.Atelier.kit.apply('clementine', { gown: 5, hair: 'black', style: 'straight', wear: new Set(['flowers', 'pearls']) }); });
{ const t0 = Date.now(); await waitStraight(p, true); console.log(`     (the new gown's straight hair was ready after ${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
st = await rigState(p);
ok(st.gown === 5 && st.shown === 5 && st.style === 'straight' && st.locks && st.wear.includes('flowers'), `a new gown and sparkles keep it straight (${JSON.stringify(st)})`);
// ---- 3. her poses: the hair never tears or stretches ----
const stretch = await p.evaluate(() => {
  const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'), r = a.rig, o = r.outfits[r.shown], THREE = c.THREE;
  const meshes = [o.skins[0]]; o.root.traverse((m) => { if (m.name === 'straight-locks') meshes.push(m); });
  const edgesOf = (m) => { const g = m.geometry, I = g.index, S = g.attributes.aStraight, out = []; for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (S && v.every((i) => S.getX(i) < 0.3)) continue; out.push([v[0], v[1]], [v[1], v[2]], [v[2], v[0]]); } return out; };
  const pos = (m) => { m.updateMatrixWorld(true); m.skeleton.update(); const n = m.geometry.attributes.position.count, P = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; } return P; };
  const len = (P, [i, j]) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]);
  const stub = { pose: {}, def: { speed: 1 } };
  const poses = {
    rest: () => { r.head.rotation.set(0, 0, 0); r.armL.rotation.set(0, 0, 0); r.armR.rotation.set(0, 0, 0); stub.pose = {}; r.meshyPose(stub, 'idle', 0.016); },
    walk1: () => { r.meshyPose(stub, 'walk', 0.3); }, walk2: () => { r.meshyPose(stub, 'walk', 0.45); },
    sit: () => { r.meshyPose(stub, 'idle', 0.016); stub.pose = { sink: 0.3 }; r.meshyPose(stub, 'idle', 0.016); },
    armsUp: () => { stub.pose = {}; r.armL.rotation.set(-2.7, 0, 0.3); r.armR.rotation.set(-2.7, 0, -0.3); r.meshyPose(stub, 'idle', 0.016); },
    lookRound: () => { r.armL.rotation.set(0, 0, 0); r.armR.rotation.set(0, 0, 0); r.head.rotation.set(0.25, 0.45, 0.1); r.meshyPose(stub, 'idle', 0.016); },
  };
  poses.rest(); const base = meshes.map((m) => [m, edgesOf(m), pos(m)]), worst = {};
  for (const [k, fn] of Object.entries(poses)) { fn(); for (const [m, E, P0] of base) { const P = pos(m); let w = 0; for (const e of E) { const l0 = len(P0, e); if (l0 > 0.004) w = Math.max(w, len(P, e) / l0); } worst[k + (m.name ? ':locks' : ':model')] = +w.toFixed(2); } }
  poses.rest(); r.head.rotation.set(0, 0, 0);
  return worst;
});
const worstAll = Math.max(...Object.values(stretch));
ok(worstAll < 3, `no hair triangle stretches more than three times in any pose (worst ${worstAll}: ${JSON.stringify(stretch)})`);
// pictures of her in the game: front, side, back, other side, from the game's own camera
if (OUT) {
  await p.evaluate(() => { const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine');
    for (const id of ['start', 'topbar', 'camctl', 'tray', 'jar', 'banner', 'portrait', 'overlay']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const spot = { room: 'meadow', pos: new c.THREE.Vector3(-3, 0, 20.5), face: Math.PI / 4, verbs: ['idle'], sp: 'hqf', level: 0, hop: 0, temp: true }; spot.approach = spot.pos.clone(); a.placeAt(spot, 'idle'); a.manualHold = 9; c.DEBUG.speed = 0; });
  for (const [i, az] of [0, 1, 2, 3].entries()) {
    await p.evaluate((az) => { const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'); a.root.rotation.y = 0; c.Cam.azT = c.Cam.az = Math.PI / 4 + az * Math.PI / 2; c.Cam.follow = null; c.Cam.goal.set(a.pos.x, 1.0, a.pos.z); c.Cam.target.copy(c.Cam.goal); c.Cam.view = c.Cam.viewGoal = 2.6; c.sim(0.2, 1 / 10); }, az);
    await shot(p, `2-game-${['front', 'side', 'back', 'side2'][i]}`);
  }
}
// ---- 4. saved, and back after a reload ----
await p.evaluate(() => { window.__castle.Progress.set('world', { ...window.__castle.Progress.get('world', {}) }, { quiet: true }); window.dispatchEvent(new Event('pagehide')); });
const saved = await p.evaluate(() => window.__castle.Progress.get('world', {}).looks?.clementine);
ok(saved && saved.style === 'straight' && saved.hair === 'black' && saved.gown === 5, `the save remembers it (${JSON.stringify(saved)})`);
const store = await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]))));
const errs1 = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e));
await browser.close();
({ browser, page: p, errors } = await boot(`(() => { const s = ${store}; if (!sessionStorage.getItem('seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('seeded', 1); } })()`));
await p.evaluate(() => window.__castle.sim(2, 1 / 10, true));
await waitStraight(p, true);
st = await rigState(p);
ok(st.style === 'straight' && st.hair === 'black' && st.gown === 5 && st.locks, `after a reload she is still straight-haired (${JSON.stringify(st)})`);
// ---- 5. "Tidy up" brings her curls back ----
await p.evaluate(() => { const c = window.__castle; c.Atelier.kit.apply('clementine', { gown: 0, hair: 'brown', style: 'curls', wear: new Set() }); });
await waitStraight(p, false);
st = await rigState(p);
ok(st.style === 'curls' && !st.locks && !st.straightGeo, `back to her own curls (${JSON.stringify(st)})`);
const errs2 = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e));
await browser.close();
// ---- 6. a save from before the straight style: her curls ----
const old = JSON.stringify({ v: 1, world: { t: 0.5, playing: true, looks: { clementine: { gown: 2, hair: 'pink', wear: ['bow'] } } } });
({ browser, page: p, errors } = await boot(`localStorage.setItem('bramblemoon.save', ${JSON.stringify(old)});`));
await p.evaluate(() => window.__castle.sim(2, 1 / 10, true));
await p.waitForFunction(() => window.__castle.AGENTS.find((x) => x.id === 'clementine').rig.shown === 2, null, { timeout: 60000 }).catch(() => null);
st = await rigState(p);
ok(st.style === 'curls' && st.hair === 'pink' && st.gown === 2 && st.wear.includes('bow') && !st.locks, `an old save brings back her look with her curls (${JSON.stringify(st)})`);
const errs3 = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e));
await browser.close();
const allErrs = [...errs1, ...errs2, ...errs3];
ok(!allErrs.length, `no errors (${allErrs.slice(0, 4).join(' | ')})`);
console.log(fails.length ? `${fails.length} FAILED` : 'all passed');
process.exit(fails.length ? 1 : 0);
