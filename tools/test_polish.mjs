// Polish & bug-fix regression suite (version 144): tests every issue found in the fresh Clementine audit across
// tablet/phone orientations, saves, rapid dressing, tap feedback, map/veil travel, pause, adventures, and routes.
//   node tools/test_polish.mjs http://localhost:8768/index.html
import fs from 'fs';
import { openGame } from './browser.mjs';

const url = process.argv[2] || 'http://127.0.0.1:8771/index.html';
const fails = [];
const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) fails.push(what); };

const SANS_REG = '/home/t3code/.t3/runtime/versions/0.1.16/client/assets/LiberationSans-Regular-cbskN6YR.ttf';
const SANS_BOLD = '/home/t3code/.t3/runtime/versions/0.1.16/client/assets/LiberationSans-Bold-BPt4bU5Z.ttf';
const b64 = (p) => (fs.existsSync(p) ? fs.readFileSync(p).toString('base64') : '');
const FONT_CSS = fs.existsSync(SANS_REG)
  ? `@font-face{font-family:'Andika';font-weight:400;src:url(data:font/ttf;base64,${b64(SANS_REG)}) format('truetype')}@font-face{font-family:'Andika';font-weight:700;src:url(data:font/ttf;base64,${b64(SANS_BOLD)}) format('truetype')}`
  : '';

const seed = JSON.stringify({
  v: 1,
  wish: { key: 'pink', stars: 2, done: ['sea', 'rainbow'], said: true },
  world: { t: 0.55, playing: true, looks: { clementine: { gown: 1, hair: 'pink', wear: ['bow'] } } },
});

const { browser, page: p, errors } = await openGame(url, {
  width: 1024,
  height: 768,
  touch: true,
  init: `(() => {
    if (!sessionStorage.getItem('pseed')) {
      localStorage.setItem('bramblemoon.save', ${JSON.stringify(seed)});
      localStorage.setItem('bramblemoon.looks', JSON.stringify({ clementine: [{ gown: 2, hair: 'blue', wear: ['pearls'], name: 'Old saved look' }] }));
      sessionStorage.setItem('pseed', '1');
    }
    const realRaf = window.requestAnimationFrame.bind(window);
    window.__holdRaf = false;
    window.requestAnimationFrame = (cb) => (window.__holdRaf && cb.name === 'frame' ? 0 : realRaf(cb));
  })()`,
});

if (FONT_CSS) {
  await p.evaluate(() => { window.__holdRaf = true; });
  await p.addStyleTag({ content: FONT_CSS });
  await p.evaluate(() => document.fonts.ready);
}

try {
  // 1. Potions.init & Potions.newWish must NOT overwrite Magic Mirror 'wish' stars; Potions has its own wish too
  const wishCheck = await p.evaluate(() => {
    const c = window.__castle;
    window.__holdRaf = true;
    c.Post.shed = () => false;
    c.Potions.newWish();
    const mirrorWish = c.Progress.get('wish');
    const potionWish = c.Potions.wish();
    return { mirrorWish, potionWish: potionWish ? potionWish.who : null };
  });
  ok(
    wishCheck.mirrorWish && typeof wishCheck.mirrorWish === 'object' && wishCheck.mirrorWish.stars === 2 && !!wishCheck.potionWish,
    `Magic Mirror style stars survive boot alongside Moth's potion wish (${JSON.stringify(wishCheck)})`
  );

  // 2. First entry: clicking Open the gates restores saved look immediately (not gown 3 overwritten 1.5s later)
  const entryCheck = await p.evaluate(async () => {
    const c = window.__castle, cl = c.AGENTS.find((a) => a.id === 'clementine');
    document.getElementById('gateBtn').click();
    const immediateGown = cl.rig.outfit;
    const immediateHair = cl.rig.hair;
    const immediateStyle = cl.rig.style;
    // Open wardrobe right away and change gown to 2; wait 1800ms to ensure no stale boot timer overwrites it
    c.Atelier.show('clementine');
    c.Atelier.draft.gown = 2;
    await new Promise((r) => setTimeout(r, 1700));
    const afterWaitDraft = c.Atelier.draft.gown;
    c.Atelier.close();
    c.Day.playing = false; c.Day.t = 0.65;
    c.UI.setOutside(false);
    c.sim(1.2, 1 / 10, true);
    const l = document.querySelector('#adv-letter.on .lt-later'); if (l) l.click();
    c.Pause.check();
    return { immediateGown, immediateHair, immediateStyle, afterWaitDraft, rigGown: cl.rig.outfit };
  });
  ok(
    entryCheck.immediateGown === 1 && entryCheck.immediateHair === 'pink' && entryCheck.immediateStyle === 'curls' && entryCheck.afterWaitDraft === 2,
    `first entry restores saved look immediately without delayed overwrite (${JSON.stringify(entryCheck)})`
  );

  // 3. Cauldron pauses the world and closes on Escape
  const cauldronCheck = await p.evaluate(() => {
    const c = window.__castle;
    c.Progress.set('satchel', { mushroom: 2, frost: 2 }, { quiet: true });
    const opened = c.Potions.open();
    const paused = c.Pause.check();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const closed = c.Potions.panel.hidden;
    const unpaused = !c.Pause.check();
    return { opened, paused, closed, unpaused };
  });
  ok(cauldronCheck.opened && cauldronCheck.paused && cauldronCheck.closed && cauldronCheck.unpaused, `Moth's cauldron pauses the world and closes on Escape (${JSON.stringify(cauldronCheck)})`);

  // 4. Rapid touch taps on buttons are NOT suppressed by double-tap zoom guard
  const tapCheck = await p.evaluate(() => {
    const b = document.getElementById('rotL');
    let prevented = 0;
    for (let i = 0; i < 3; i++) {
      const ev = new Event('touchend', { bubbles: true, cancelable: true });
      Object.defineProperty(ev, 'touches', { value: [] });
      b.dispatchEvent(ev);
      if (ev.defaultPrevented) prevented++;
    }
    return { prevented };
  });
  ok(tapCheck.prevented === 0, `rapid touch taps on buttons are not dropped (${JSON.stringify(tapCheck)})`);

  // 5. Ground tap feedback emits a proper sparkle burst (>= 8 particles)
  const fxCheck = await p.evaluate(() => {
    const c = window.__castle, cl = c.AGENTS.find((a) => a.id === 'clementine');
    c.View.set('castle'); c.UI.setOutside(false); c.Cam.home(); c.sim(0.3, 1 / 10, true);
    c.UI.select(cl);
    const origEmit = c.FX.emit, origBurst = c.FX.burst;
    let totalSparkles = 0;
    c.FX.emit = (...a) => { if (a[0] === 'sparkle') totalSparkles++; return origEmit(...a); };
    c.FX.burst = (...a) => { if (a[0] === 'sparkle') totalSparkles += (a[2] ?? 10); return origBurst(...a); };
    const v = new c.THREE.Vector3(0, 0, 5.5).project(c.Cam.cam);
    const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
    c.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: x, clientY: y }));
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, clientX: x, clientY: y }));
    c.FX.emit = origEmit; c.FX.burst = origBurst;
    return { totalSparkles };
  });
  ok(fxCheck.totalSparkles >= 8, `tapping the ground emits a visible sparkle burst (${fxCheck.totalSparkles} sparkles)`);

  // 6. Rapid dressing, old saved looks, immediate saveWorld, immediate Wardrobe reopen, and bubble hiding
  const dressCheck = await p.evaluate(async () => {
    const c = window.__castle;
    document.getElementById('wardBtn').click();
    await new Promise((r) => setTimeout(r, 100));
    c.Pause.check();
    // Magic Mirror speech bubble must not peek behind topbar while Atelier is open
    c.UI.showBubble('narrator', 'Test mirror line');
    const bubbleVisInAtelier = getComputedStyle(document.querySelector('#overlay .bubble.show')).visibility;
    c.UI.hideBubble('narrator');
    // Old saved look (no style property) applies cleanly with curls
    document.querySelector('#atelier .at-tabs button[data-tab="looks"]').click();
    [...document.querySelectorAll('#atelier .at-card')].find((b) => b.title === 'Old saved look')?.click();
    const oldDraft = { gown: c.Atelier.draft.gown, hair: c.Atelier.draft.hair, style: c.Atelier.draft.style };
    // Rapidly switch Straight -> Curls -> Straight + colours
    document.querySelector('#atelier .at-tabs button[data-tab="hair"]').click();
    const clickTitle = (t) => [...document.querySelectorAll('#atelier .at-card')].find((b) => b.title === t)?.click();
    clickTitle('Straight'); clickTitle('Bubblegum pink'); clickTitle('Her own curls'); clickTitle('Glossy black'); clickTitle('Straight');
    // Click Wear it!
    document.querySelector('#atelier .at-wear').click();
    const savedLook = c.Progress.get('world', {}).looks?.clementine || null;
    // Immediately tap wardBtn again: must reopen right away!
    document.getElementById('wardBtn').click();
    const reopened = c.Atelier.open;
    if (c.Atelier.open) c.Atelier.close();
    c.Speech.stopCurrent(); c.Speech.queue = [];
    c.Pause.check();
    return { bubbleVisInAtelier, oldDraft, savedLook, reopened };
  });
  ok(dressCheck.bubbleVisInAtelier === 'hidden', `world speech bubbles are hidden while Wardrobe is open (${dressCheck.bubbleVisInAtelier})`);
  ok(dressCheck.oldDraft.gown === 2 && dressCheck.oldDraft.hair === 'blue' && dressCheck.oldDraft.style === 'curls', `old bramblemoon.looks entry restores with curls (${JSON.stringify(dressCheck.oldDraft)})`);
  ok(dressCheck.savedLook && dressCheck.savedLook.style === 'straight' && dressCheck.savedLook.hair === 'black' && dressCheck.savedLook.gown === 2, `Wear it! saves Clementine's look immediately (${JSON.stringify(dressCheck.savedLook)})`);
  ok(dressCheck.reopened === true, `Wardrobe button works immediately after pressing Wear it! (reopened=${dressCheck.reopened})`);

  // 7. Brand-new speech bubble positioned immediately on showBubble (never left at 0,0)
  const bubblePosCheck = await p.evaluate(() => {
    const c = window.__castle, cl = c.AGENTS.find((a) => a.id === 'clementine');
    c.UI.bubbles.clear();
    for (const el of document.querySelectorAll('#overlay .bubble')) el.remove();
    c.UI.showBubble(cl, 'Immediate position check');
    const b = document.querySelector('#overlay .bubble.show');
    const r = b ? b.getBoundingClientRect() : null;
    c.UI.hideBubble(cl);
    return r ? { left: Math.round(r.left), top: Math.round(r.top), tf: b.style.transform } : null;
  });
  ok(bubblePosCheck && !!bubblePosCheck.tf && bubblePosCheck.left > 0 && bubblePosCheck.top >= 60, `fresh speech bubble is positioned immediately on show (${JSON.stringify(bubblePosCheck)})`);

  // 8. Dream Room -> Village travel (620ms magic veil must not cancel glide to village!)
  const travelCheck = await p.evaluate(async () => {
    const c = window.__castle;
    c.View.set('dream'); c.sim(0.1, 1 / 10, true);
    c.View.go('village');
    await new Promise((r) => setTimeout(r, 950));
    c.sim(0.5, 1 / 10, true);
    const dist = Math.hypot(c.Cam.goal.x - c.PLACES.village.camera.home[0], c.Cam.goal.z - c.PLACES.village.camera.home[2]);
    return { place: c.View.place, goal: [+c.Cam.goal.x.toFixed(1), +c.Cam.goal.z.toFixed(1)], dist: +dist.toFixed(1) };
  });
  ok(travelCheck.place === 'castle' && travelCheck.dist < 5, `travelling from Dream Room to Village lands on Village, not castle center (${JSON.stringify(travelCheck)})`);

  // 9. Adventure collect persists immediately before 3.2s timer (safe on immediate reload)
  const advCheck = await p.evaluate(() => {
    const c = window.__castle;
    c.Progress.set('adventuresDone', [], { quiet: true });
    c.Progress.set('adventure', { id: 'moonCape', step: 1, got: [] }, { quiet: true });
    const rec = c.Adventures.items['moonCape:cobweb'];
    rec.g.visible = true;
    c.Adventures.collect(rec);
    const stAfter = c.Adventures.state();
    // Simulate reload: item must NOT reappear if update() runs with saved state
    c.Adventures.update(1, 0.016);
    const visibleAfterReload = rec.g.visible;
    c.Progress.set('adventure', null, { quiet: true });
    return { stAfter, visibleAfterReload };
  });
  ok(advCheck.stAfter && advCheck.stAfter.step >= 2 && !advCheck.visibleAfterReload, `collecting an adventure item advances state cleanly for immediate reload (${JSON.stringify(advCheck)})`);

  // 10. Responsive UI layout & readability across all 4 viewports (tablet & phone, both orientations)
  await p.evaluate(() => {
    const c = window.__castle, cl = c.AGENTS.find((a) => a.id === 'clementine');
    c.View.set('castle'); c.UI.setOutside(false); c.UI.play(cl); c.sim(0.6, 1 / 10, true);
  });
  for (const [name, w, h] of [['tablet-land', 1024, 768], ['tablet-port', 768, 1024], ['phone-port', 390, 844], ['phone-land', 844, 390]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(200);
    const ui = await p.evaluate(() => {
      const tray = document.getElementById('tray');
      const items = [...tray.querySelectorAll('.friend')];
      const clipped = items.filter((el) => {
        const nm = el.querySelector('.nm'); if (!nm) return false;
        if (nm.scrollWidth > nm.clientWidth + 0.5) return true;
        // Check actual rendered text width for every single-word label (so narrow portrait never silently trims "Clementine")
        const txt = (nm.textContent || '').trim();
        if (txt && !txt.includes(' ')) {
          const rg = document.createRange(); rg.selectNodeContents(nm);
          if (rg.getBoundingClientRect().width > nm.getBoundingClientRect().width + 0.5) return true;
        }
        return false;
      }).map((el) => el.querySelector('.nm').textContent);
      const minTarget = Math.min(...items.map((el) => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height); }));
      const pEl = document.getElementById('portrait'), pr = pEl.getBoundingClientRect();
      const jr = document.getElementById('jar').getBoundingClientRect();
      const tr = tray.getBoundingClientRect();
      const cr = document.getElementById('chips').getBoundingClientRect();
      const camR = document.getElementById('camctl').getBoundingClientRect();
      const topR = document.getElementById('topbar').getBoundingClientRect();
      const clkR = document.getElementById('clock').getBoundingClientRect();
      const phaseR = document.getElementById('phaseBtn').getBoundingClientRect();
      const playR = document.getElementById('playBtn').getBoundingClientRect();
      const playW = Math.round(playR.width);
      const btnOverflow = [...pEl.querySelectorAll('.ptools button')].some((b) => b.getBoundingClientRect().right > pr.right + 1);
      const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
      return {
        clipped, minTarget: Math.round(minTarget), playW, btnOverflow,
        clkW: Math.round(clkR.width), clkH: Math.round(clkR.height), clkArea: Math.round(clkR.width * clkR.height),
        phaseTarget: Math.round(Math.min(phaseR.width, phaseR.height)),
        playTarget: Math.round(Math.min(playR.width, playR.height)),
        popHidden: document.getElementById('clockPop').hidden,
        ovJar: overlap(pr, jr), ovTray: overlap(pr, tr), ovChips: overlap(pr, cr), ovTop: pr.top < topR.bottom - 2, ovCam: overlap(tr, camR),
      };
    });
    ok(ui.clipped.length === 0, `${name}: no truncated friend names in tray (${JSON.stringify(ui.clipped)})`);
    ok(ui.minTarget >= 44, `${name}: all friend tap targets >= 44px (min ${ui.minTarget}px)`);
    ok(!ui.btnOverflow, `${name}: portrait tool buttons fit inside portrait card`);
    ok(!ui.ovJar && !ui.ovTray && !ui.ovChips && !ui.ovTop, `${name}: portrait card clear of jar/topbar/chips/tray (${JSON.stringify({ ovJar: ui.ovJar, ovTray: ui.ovTray, ovChips: ui.ovChips, ovTop: ui.ovTop })})`);
    ok(!ui.ovCam, `${name}: friends tray clear of camera controls`);
    ok(ui.popHidden && ui.clkArea <= 7200, `${name}: compact clock rests <= 7200 px2 (${ui.clkW}x${ui.clkH}=${ui.clkArea} px2)`);
    ok(ui.phaseTarget >= 44 && ui.playTarget >= 44, `${name}: clock phase & play/pause targets >= 44px (phase=${ui.phaseTarget}px, play=${ui.playTarget}px)`);
  }

  // 11. Compact storybook clock interactions on narrow 390px phone portrait: one-tap play/pause, open 4-icon scrubber inside viewport, scrub/keyboard phase change, outside & Escape dismiss
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(150);
  const clockCheck = await p.evaluate(() => {
    const c = window.__castle;
    const phaseBtn = document.getElementById('phaseBtn');
    const playBtn = document.getElementById('playBtn');
    const pop = document.getElementById('clockPop');
    const rib = document.getElementById('ribbon');
    // One-tap play/pause toggles Day.playing without opening scrubber
    const beforePlay = c.Day.playing;
    playBtn.click();
    const toggledPlay = c.Day.playing !== beforePlay && pop.hidden;
    playBtn.click();
    // Open via phase button (also verify popover stays inside viewport on narrow 390px phone portrait!)
    phaseBtn.click();
    const opened = !pop.hidden && phaseBtn.getAttribute('aria-expanded') === 'true' && document.querySelectorAll('#clockPop .seg').length === 4;
    const popRect = pop.getBoundingClientRect();
    const inView = popRect.left >= 4 && popRect.right <= innerWidth - 4 && popRect.width >= 280;
    // Keyboard ArrowRight switches phase & updates phase button class + icon
    const slot0 = c.Day.slot;
    rib.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const slotAfterArrow = c.Day.slot;
    const phaseClassMatches = phaseBtn.classList.contains('s' + slotAfterArrow);
    // Escape dismisses popover
    rib.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const closedByEsc = pop.hidden && phaseBtn.getAttribute('aria-expanded') === 'false';
    // Reopen and dismiss via outside pointerdown
    phaseBtn.click();
    const reopened = !pop.hidden;
    document.getElementById('crest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    const closedOutside = pop.hidden && phaseBtn.getAttribute('aria-expanded') === 'false';
    // Reopen and verify modal pause closes it cleanly
    phaseBtn.click();
    c.WorldMap.toggle();
    c.Pause.check();
    const closedOnModal = pop.hidden;
    c.WorldMap.close();
    c.Pause.check();
    // Restore Morning
    c.Day.t = 0.65; c.Day.slot = 0; c.UI.syncPhase(true);
    return { toggledPlay, opened, inView, slot0, slotAfterArrow, phaseClassMatches, closedByEsc, reopened, closedOutside, closedOnModal };
  });
  ok(
    clockCheck.toggledPlay && clockCheck.opened && clockCheck.inView && clockCheck.slotAfterArrow === (clockCheck.slot0 + 1) % 4 &&
    clockCheck.phaseClassMatches && clockCheck.closedByEsc && clockCheck.reopened && clockCheck.closedOutside && clockCheck.closedOnModal,
    `compact storybook clock: one-tap play/pause, 4-icon scrubber, keyboard, outside & Escape dismiss (${JSON.stringify(clockCheck)})`
  );

  // 12. WorldMap hides redundant Paused badge
  const wmPaused = await p.evaluate(() => {
    const c = window.__castle;
    c.WorldMap.toggle();
    c.Pause.check();
    const vis = getComputedStyle(document.body, '::after').visibility;
    c.WorldMap.close();
    c.Pause.check();
    return vis;
  });
  ok(wmPaused === 'hidden', `redundant Paused badge hidden while WorldMap is open (${wmPaused})`);

  const badErrs = errors.filter((e) => /^error|Error/.test(e) && !/GPU stall|favicon|404/.test(e));
  ok(!badErrs.length, `no console/page errors (${badErrs.slice(0, 3).join(' | ')})`);
} finally {
  await browser.close();
}

console.log(fails.length ? `${fails.length} FAILED` : 'all passed');
process.exit(fails.length ? 1 : 0);
