// Shaking in motion (version 142): measures, frame by frame, the things that make the picture shake while friends walk
// and the camera moves, and fails if any is back.
//   1. the friend the camera follows stays steady on the screen, however unevenly the frames come (an iPad drops some)
//   2. the castle moves across the screen in whole pixels as the camera glides, so its ink lines and textures don't crawl
//   3. the shadow map moves in whole texels as the camera follows someone, so shadows don't swim or jump
//   4. shadows are redrawn at least 30 times a second at every pace (they lagged behind walking friends at 15)
//   5. a walking friend keeps an even pace past each corner of their route (no hitch at every waypoint)
//   6. friends standing at a spot don't tremble
// The numbers come from the game's own clock and camera, not from pictures, so the test is quick and exact.
// FRAMES=dir also saves a short run of real frames as the camera follows Clementine across the courtyard.
// Setup as shoot.mjs (npm install in tools/, serve the repo), then:
//   node tools/test_motion.mjs http://localhost:8768/index.html [tablet]
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, url, device = 'desktop'] = process.argv;
const tablet = device === 'tablet', FRAMES = process.env.FRAMES || '';
const fails = [], ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) fails.push(what); };
// hold the game's own frame loop so the test can call it with the times a 60 Hz screen would give
const init = () => {
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { if (cb.name === 'frame' && window.__holdFrame) { window.__frameCb = cb; return 0; } return raf(cb); };
};
const { browser, page: p, errors } = await openGame(url, { width: tablet ? 1024 : 1280, height: tablet ? 768 : 800, init, touch: tablet });
await p.evaluate(() => { const c = window.__castle; c.Post.shed = () => false; document.getElementById('gateBtn').click(); c.sim(3, 1 / 10, true); });
await p.waitForTimeout(1500);

// ---- 1-3, 5: Clementine walks a long way and the camera follows her ----
const walk = await p.evaluate(() => {
  const c = window.__castle, THREE = c.THREE, a = c.AGENTS.find((x) => x.id === 'clementine');
  c.Day.playing = false;   // (the sun turning through the day moves shadows anyway: hold it, to see only what the camera does)
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const far = ['library', 'kitchen', 'garden', 'stable', 'ballroom', 'throne', 'court', 'gallery'].filter((r) => r !== a.room);
  const v = new THREE.Vector3(), H = c.renderer.domElement.height, W = c.renderer.domElement.width, sun = c.scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  const scr = (p) => { v.copy(p).project(c.Cam.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const res = { aim: [], follow: [], phase: [], texel: [], texJump: 0, pace: [], hitches: 0, waypoints: 0, frames: 0 };
  for (const room of far) {
    a.goTo(room); if (a.mode !== 'walk') continue;
    c.Cam.follow = a; c.Cam.goal.copy(a.root.position);
    let n = 0, lastTex = null;
    while (a.mode === 'walk' && n < 240) {
      const dt = 1 / 60 + rnd() * (1 / 30 - 1 / 60);   // uneven frames, as on a busy tablet
      const wp = a.path[a.pi], pi = a.pi, p0 = a.pos.clone(), sp = a.def.speed * (a.hurry || 1);
      c.sim(dt, dt, true); n++;
      if (n < 40 || c.View.busy || a.mode !== 'walk') continue;   // (after the camera has caught up with her)
      c.Cam.cam.updateMatrixWorld();
      res.follow.push(scr(a.root.position));
      // and against where the camera aims, before it is nudged onto the pixel grid (the follow itself, without the grid)
      const X = new THREE.Vector3().setFromMatrixColumn(c.Cam.cam.matrixWorld, 0), Y = new THREE.Vector3().setFromMatrixColumn(c.Cam.cam.matrixWorld, 1), rel = a.root.position.clone().sub(c.Cam.target), ppu = H / c.Cam.view;
      res.aim.push([rel.dot(X) * ppu, -rel.dot(Y) * ppu, `${room}, ${c.View.place}, y ${a.root.position.y.toFixed(2)}, ${a.verb}/${a.mode}, waypoint ${Object.keys(a.path[a.pi] || {}).join('+')}, frame ${n}`]);
      // a fixed point of the castle: where it falls inside its pixel
      const o = scr(new THREE.Vector3(0, 0, 0)); res.phase.push([o[0] % 1, o[1] % 1]);
      // the shadow map: where the same point falls inside its texel, and how far the map moved
      sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); v.set(0, 0, 0).applyMatrix4(sun.shadow.matrix);
      const ts = sun.shadow.mapSize.x, tx = [v.x * ts, v.y * ts];
      res.texel.push([((tx[0] % 1) + 1) % 1, ((tx[1] % 1) + 1) % 1]);
      if (lastTex && Math.hypot(tx[0] - lastTex[0], tx[1] - lastTex[1]) > 20) res.texJump++;
      lastTex = tx;
      // her pace: how far along her route she went this frame, against how far she should have
      if (wp && !wp.hop && !wp.warp && !wp.stair && !wp.transit && !wp.hop && a.path[a.pi] && !a.path[a.pi].hop && !a.path[a.pi].stair && !a.path[a.pi].transit && Math.abs(a.pos.y - p0.y) < 1e-6) {
        const went = a.pi !== pi ? p0.distanceTo(wp.p) + wp.p.distanceTo(a.pos) : p0.distanceTo(a.pos), k = went / (sp * dt);
        if (a.pi !== pi && a.pi === pi + 1) { res.waypoints++; if (k < 0.9) res.hitches++; }
        res.pace.push(k);
      }
      res.frames++;
    }
  }
  c.Cam.follow = null; c.Day.playing = true;
  return res;
});
// 1. how much she shakes on screen: how far each frame strays from the line through its neighbours, in pixels. On the
// screen itself she can't do better than the pixel grid (half a pixel either way); against the camera's own aim (before
// the grid) she should hardly move at all, but for a hop or a step up (the camera rises after her a little behind).
const shake = (S) => S.slice(1, -1).map((q, i) => Math.hypot(q[0] - (S[i][0] + S[i + 2][0]) / 2, q[1] - (S[i][1] + S[i + 2][1]) / 2));
const rms = (xs) => Math.sqrt(xs.reduce((s, x) => s + x * x, 0) / Math.max(1, xs.length));
const jit = shake(walk.follow), aim = shake(walk.aim);
ok(walk.frames > 200, `she walked for long enough to measure (${walk.frames} frames)`);
const worstAim = aim.indexOf(Math.max(...aim)); console.log(`     (her least steady moment: ${walk.aim[worstAim + 1] && walk.aim[worstAim + 1][2]})`);
ok(Math.max(0, ...jit) < 1.05 + Math.max(0, ...aim) && rms(aim) < 0.1 && Math.max(0, ...aim) < 1.5, `the friend the camera follows stays steady (on screen ${rms(jit).toFixed(2)} px on average, ${Math.max(0, ...jit).toFixed(2)} px at worst; against the camera's aim ${rms(aim).toFixed(2)} px, ${Math.max(0, ...aim).toFixed(2)} px at worst)`);
// 2-3. spread of a phase within its pixel or texel (0 when everything moves in whole steps)
const spread = (ph) => { const s = [0, 1].map((k) => { let cx = 0, sy = 0; for (const q of ph) { cx += Math.cos(q[k] * 2 * Math.PI); sy += Math.sin(q[k] * 2 * Math.PI); } return 1 - Math.hypot(cx, sy) / Math.max(1, ph.length); }); return Math.max(...s); };
const pxSpread = spread(walk.phase), txSpread = spread(walk.texel);
ok(pxSpread < 0.02, `the castle slides by whole pixels as the camera follows (spread ${pxSpread.toFixed(3)})`);
ok(txSpread < 0.02 && walk.texJump === 0, `the shadow map slides by whole texels and never jumps (spread ${txSpread.toFixed(3)}, ${walk.texJump} jumps)`);
// 5. her pace past the corners of her route
const minPace = Math.min(...walk.pace);
ok(walk.waypoints > 5 && walk.hitches === 0, `an even pace past every corner (${walk.hitches} hitches at ${walk.waypoints} corners; slowest frame ${(minPace * 100).toFixed(0)}% of her speed)`);

// ---- 4. how often shadows are redrawn, at each pace (the game's own frame loop, on a 60 Hz screen) ----
const shadowHz = await p.evaluate(async () => {
  const c = window.__castle; window.__holdFrame = true;
  const later = document.querySelector('#adv-letter.on .lt-later'); if (later) later.click();   // (a letter for Clementine holds the world still until it is read)
  await new Promise((r) => setTimeout(r, 1500));   // (the running loop comes round and is held)
  const cb = () => window.__frameCb, render = c.Post.render, out = {};
  let drawn = 0, shadows = 0; c.Post.render = () => { drawn++; if (c.renderer.shadowMap.needsUpdate) shadows++; c.renderer.shadowMap.needsUpdate = false; };
  let now = performance.now();
  const clem = c.AGENTS.find((a) => a.id === 'clementine'), was = c.Cam.follow;
  for (const [pace, ago, fol] of [['busy', 0.5, 1], ['calm', 5, 1], ['calm, nobody followed,', 5, 0], ['idle', 30, 1]]) {
    drawn = shadows = 0; c.Cam.follow = fol ? clem : null;
    for (let k = 0; k < 120; k++) { now += 1000 / 60; c.Pace.touched = now - ago * 1000; cb()(now); }
    out[pace] = { fps: drawn / 2, shadowsPerSecond: shadows / 2 };
  }
  c.Cam.follow = was; c.Post.render = render; window.__holdFrame = false; requestAnimationFrame(window.__frameCb);
  out.why = { paused: c.Pause.on, menus: [...document.querySelectorAll('.on, [hidden]')].filter((e) => ['help', 'todo', 'moment', 'gift', 'adv-letter'].includes(e.id) && (e.classList.contains('on') || !e.hidden)).map((e) => e.id), held: !!window.__frameCb };
  return out;
});
console.log(JSON.stringify(shadowHz.why)); delete shadowHz.why;
for (const [pace, r] of Object.entries(shadowHz)) if (/nobody/.test(pace)) ok(r.shadowsPerSecond <= r.fps / 2 + 1, `shadows cost no more than before when nobody is followed (${r.shadowsPerSecond} a second at ${r.fps} frames a second)`); else ok(r.shadowsPerSecond >= Math.min(30, r.fps), `shadows keep up with friends at the ${pace} pace (${r.shadowsPerSecond} a second at ${r.fps} frames a second)`);

// ---- 6. friends standing at their spots don't tremble ----
const tremble = await p.evaluate(() => {
  const c = window.__castle, out = {}, still = new Set(['idle', 'sit', 'read', 'sleep', 'nap', 'look', 'eat', 'stargaze', 'sing', 'tea', 'brush', 'stir', 'brew', 'bake', 'magic']);
  const last = new Map();
  for (let k = 0; k < 300; k++) {
    c.sim(1 / 30, 1 / 30, true);
    for (const a of c.AGENTS) {
      if (a.mode !== 'act' || !still.has(a.verb) || a.greetT > 0 || a.ride) { last.delete(a); continue; }
      const p = a.root.position, q = last.get(a);
      if (q) { const d = Math.hypot(p.x - q[0], p.z - q[1]); if (d > 0.002) out[a.id] = Math.max(out[a.id] || 0, d); }
      last.set(a, [p.x, p.z]);
    }
  }
  return out;
});
ok(!Object.keys(tremble).length, `friends standing at their spots keep still (${JSON.stringify(tremble)})`);

// ---- a few real frames, following her across the courtyard ----
if (FRAMES) {
  fs.mkdirSync(FRAMES, { recursive: true });
  await p.evaluate(() => { const c = window.__castle, a = c.AGENTS.find((x) => x.id === 'clementine'); c.Day.playing = false; for (const id of ['topbar', 'camctl', 'tray', 'jar', 'banner', 'portrait']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    a.goTo('library'); c.Cam.follow = a; c.Cam.viewGoal = c.Cam.view = 14; c.sim(1.5, 1 / 30, true); });
  for (let k = 0; k < 12; k++) {
    await p.evaluate(() => { const c = window.__castle; c.sim(1 / 30, 1 / 30); });
    await p.screenshot({ path: `${FRAMES}/${device}-frame${String(k).padStart(2, '0')}.png`, timeout: 240000 });
  }
}
const errs = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e));
ok(!errs.length, `no errors (${errs.slice(0, 4).join(' | ')})`);
await browser.close();
console.log(fails.length ? `${fails.length} FAILED` : 'all passed');
process.exit(fails.length ? 1 : 0);
