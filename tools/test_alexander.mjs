// Play the visiting prince in Chromium. Pass the game URL and an optional evidence directory.
import assert from 'node:assert/strict';
import { openGame } from './browser.mjs';
const [, , url, out] = process.argv;
const { browser, page, errors } = await openGame(url, {
  width: 1024, height: 768, touch: true, init: () => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => window.__castle && (cb.name === 'frame' || String(cb).includes('last = t; frame(t)')) ? 0 : raf(cb);
    localStorage.setItem('bramblemoon.save', JSON.stringify({ v: 1, world: { t: 0.2, playing: false, looks: { clementine: { gown: 2, hair: 'blue', wear: [] } } } }));
  },
});
const shot = async name => {
  if (out) await page.screenshot({ path: out + '/' + name + '.png', animations: 'disabled', timeout: 90000 });
};
const clearSpeech = () => page.evaluate(() => {
  const s = window.__castle.Speech;
  s.queue.length = 0; s.stopCurrent(); s.holdUntil = 0;
});
try {
  await page.waitForFunction(() => window.__castle.Portrait.faces.alexander && window.__castle.Portrait.painted.alexander, null, { timeout: 120000 });
  assert.equal(await page.evaluate(async () => (await import('./src/features/birthday.js')).Birthday.who), null);
  const info = await page.evaluate(() => {
    const c = window.__castle;
    document.getElementById('gateBtn').click();
    const a = c.AGENTS.find(a => a.id === 'alexander'), bed = a.spot?.owner;
    c.UI.setOutside(false); c.Moments.cool = 1e9; c.sim(.1, .05, true); c.UI.setPlaying(false);
    c.sim(55, .1, true);
    const rig = a.rig;
    return { bed, room: a.room, height: rig.height, skinned: rig.skins.length === 1 && rig.skins[0].isSkinnedMesh, wardrobe: !!rig.setOutfit,
      tea: !!c.TEA.seats.alexander, model: c.Models.has(a.id), look: c.LOOK.ink ? 'ink' : 'classic',
      cast: c.AGENTS.length, saved: c.Progress.get('world').looks.clementine.gown };
  });
  console.log('Boot and morning', info);
  assert.equal(info.bed, 'alexander');
  assert.equal(info.room, 'court');
  assert.equal(info.height, 1.5);
  assert.ok(info.model && info.tea && !info.wardrobe && info.skinned && info.saved === 2);
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('#adv-letter.on .lt-later')?.click());
  await page.evaluate(() => window.__castle.Pause.check());
  const recorded = await page.evaluate(async () => {
    const { AGENTS, AudioSys, Speech, Voices } = window.__castle;
    const who = AGENTS.find(a => a.id === 'clementine');
    const line = "Let's go on an adventure!";
    const url = Voices.url(who.id, line);
    const buf = await AudioSys.loadClip(url);
    // Delayed narration can start while the recording is being fetched.
    Speech.queue.length = 0; Speech.stopCurrent(); Speech.holdUntil = 0;
    Speech.say(who, line, 3);
    await Promise.resolve();
    return { url, duration: buf.duration, playing: Speech.cur?.src?.buffer === buf && AudioSys.ctx.state === 'running' };
  });
  console.log('Existing recording', recorded);
  assert.ok(recorded.playing && recorded.duration > 0);
  const prince = page.locator('#friend-alexander');
  const greetings = new Set();
  for (let i = 0; i < 5; i++) {
    await clearSpeech();
    await prince.tap({ timeout: 60000 });
    await page.waitForFunction(() => window.__castle.Speech.cur?.who.id === 'alexander', null, { timeout: 12000 });
    const caption = await page.evaluate(() => {
      const { UI, Speech, Portrait } = window.__castle, a = UI.selected;
      const b = UI.bubbles.get('alexander');
      return { id: a?.id, caption: b?.text, portrait: Portrait.cur?.id, visible: b?.el.classList.contains('show'),
        voiced: !!(Speech.cur?.u || Speech.cur?.src), outfitButton: !!document.querySelector('#portrait .pw') };
    });
    console.log('Tap', caption);
    assert.ok(caption.id === 'alexander' && caption.portrait === 'alexander' && caption.visible && !caption.outfitButton);
    assert.equal(caption.voiced, false);
    greetings.add(caption.caption);
  }
  assert.equal(greetings.size, 5);
  const route = await page.evaluate(() => {
    const c = window.__castle, a = c.UI.selected;
    c.sim(2, .1, true); c.UI.send('meadow');
    let steps = 0, stride = 0;
    for (let i = 0; i < 1800; i++) {
      c.sim(.05, .05, true);
      if (a.mode === 'walk') {
        steps++;
        stride = Math.max(stride, a.rig.bones.LeftUpLeg.quaternion.angleTo(a.rig.bones.RightUpLeg.quaternion));
      }
      if (a.room === 'meadow' && a.mode === 'act') break;
    }
    return { steps, stride, room: a.room, mode: a.mode };
  });
  console.log('Player movement', route);
  assert.ok(route.steps > 0 && route.stride > .3 && route.room === 'meadow' && route.mode === 'act');
  for (const [w,h] of [[1024,768],[390,844],[844,390],[768,1024]]) {
    await page.setViewportSize({ width:w, height:h });
    await page.waitForTimeout(240);
    const layout = await page.evaluate(() => {
      const tray = document.querySelector('#tray'), card = document.querySelector('#portrait');
      const tr = tray.getBoundingClientRect(), r = card.getBoundingClientRect();
      const rows = new Set([...tray.querySelectorAll('.faces .friend')].map(b => b.offsetTop));
      return { rows: rows.size, scroll: tray.querySelector('.faces').scrollWidth - tray.querySelector('.faces').clientWidth, name: card.querySelector('.pn').textContent, clear: r.bottom <= tr.top && r.top >= 0,
        clipped: [...tray.querySelectorAll('.nm')].filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.textContent) };
    });
    console.log(w, h, layout);
    assert.equal(layout.name, 'Prince Alexander');
    assert.ok(layout.scroll <= 1 && layout.clear && !layout.clipped.length && layout.rows <= (w > h ? 1 : 2));
    if (w === 768) continue;
    await clearSpeech();
    await page.evaluate(async () => {
      const c = window.__castle, a = c.UI.selected;
      c.Cam.follow = a; c.Cam.view = c.Cam.viewGoal = 8;
      c.sim(1, .1);
      await document.querySelector('#portrait img').decode();
    });
    await clearSpeech();
    await prince.tap({ timeout: 60000 });
    await page.waitForTimeout(250);
    const visible = await page.evaluate(() => {
      const b = window.__castle.UI.bubbles.get('alexander').el, r = b.getBoundingClientRect();
      const card = document.getElementById('portrait').getBoundingClientRect();
      return b.classList.contains('show') && getComputedStyle(b).visibility === 'visible' &&
        r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= document.getElementById('tray').getBoundingClientRect().top &&
        (r.left >= card.right || r.bottom <= card.top || r.top >= card.bottom);
    });
    assert.ok(visible, 'Caption clear of the card and tray at ' + w);
    await shot(info.look + '-' + w);
  }
  const rest = await page.evaluate(() => {
    const c = window.__castle, a = c.UI.selected, stops = [];
    for (const room of ['throne','inn','court']) {
      c.commandTo(a,room,{quiet:true});
      c.sim(90,.1,true);
      stops.push([a.room,a.mode,a.verb]);
    }
    c.Tea.start(['clementine','alexander']); c.sim(55,.1,true);
    const tea = a.spot === c.TEA.seats.alexander && a.rig.cup.visible && a.pose.sink > 0.2;
    c.UI.selectAll();
    return { stops, tea, included: c.UI.group.includes(a) };
  });
  console.log('Travel, tea and Everyone', rest);
  assert.deepEqual(rest.stops.map(s => s[0]), ['throne','inn','court']);
  assert.ok(rest.included && rest.tea);
  if (out) {
    await page.evaluate(() => {
      const c = window.__castle, a = c.AGENTS.find(a => a.id === 'alexander');
      c.Cam.focusOn(a); c.Cam.follow = a; c.Cam.target.copy(c.Cam.goal);
      c.Cam.view = c.Cam.viewGoal = 7; c.sim(1, .05);
    });
    await shot(info.look + '-tea');
  }
  const fallback = await page.evaluate(() => {
    const c = window.__castle, a = c.AGENTS.find(a => a.id === 'alexander');
    const s = c.Speech;
    s.queue.length = 0; s.stopCurrent(); s.holdUntil = 0;
    c.Voices.loaded = false;
    s.assign();
    s.say(a, 'Clementine! Race you to the drawbridge!', 3);
    return { caption: s.cur?.text, browserVoice: !!s.assigned.alexander || !!s.cur?.u };
  });
  assert.ok(fallback.caption && !fallback.browserVoice);
  assert.deepEqual(errors.filter(e => !/GPU stall|GL_CLOSE_PATH_NV|AudioContext/.test(e)), []);
  console.log('PASS captions with and without the recording index, no browser voice substitution');
} finally { await browser.close(); }
