// Run with the same server and Chromium as smoke.mjs. Optional second argument is a screenshot directory.
import assert from 'node:assert/strict';
import { openGame } from './browser.mjs';
const [, , url, out] = process.argv;
const { browser, page, errors } = await openGame(url, { width: 1024, height: 768, touch: true, init: () => {
  const look = { gown: 8, hair: 'blue', wear: ['pearls'] };
  localStorage.setItem('bramblemoon.save', JSON.stringify({ v: 1, world: { t: 1.2, playing: false, looks: { julia: look, clementine: look } } }));
  localStorage.setItem('bramblemoon.looks', JSON.stringify({ julia: [{ ...look, name: 'Old stars', img: 'assets/wardrobe/julia-8.webp' }] }));
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => window.__castle && cb.name === 'frame' ? 0 : raf(cb);
} });
try {
  await page.waitForFunction(() => window.__castle.Portrait.faces.julia && window.__castle.Portrait.painted.julia);
  await page.evaluate(() => {
    document.getElementById('gateBtn').click();
    const c = window.__castle;
    c.UI.setOutside(false);
    c.sim(1, 0.1, true);
  });
  for (const id of ['julia', 'clementine']) {
    const outfit = await page.evaluate(async id => {
      const c = window.__castle, a = c.AGENTS.find(a => a.id === id);
      c.UI.select(a);
      await document.querySelector('#portrait img').decode();
      return [a.rig.outfit, a.rig.hair, document.querySelector('#portrait img').getAttribute('src')];
    }, id);
    assert.deepEqual(outfit, [8, 'blue', 'assets/portraits/' + id + '-8.webp?v=146']);
    if (out) await page.locator('#portrait').screenshot({ path: out + '/' + id + '-stars.png', animations: 'disabled' });
  }
  const result = await page.evaluate(async () => {
    const { AGENTS, Portrait, Atelier } = window.__castle;
    const { GOWNS } = await import('./src/content/wardrobe.js');
    const pair = ['julia', 'clementine'].map(id => AGENTS.find(a => a.id === id));
    const pixels = async src => {
      const im = new Image(); im.src = src; await im.decode();
      const canvas = document.createElement('canvas'); canvas.width = im.width; canvas.height = im.height;
      const g = canvas.getContext('2d'); g.drawImage(im, 0, 0);
      return g.getImageData(0, 0, im.width, im.height).data;
    };
    const counts = [];
    for (const { key, scene = 'throne' } of GOWNS) {
      const [j, c] = await Promise.all(pair.map(async a => {
        a.rig.setOutfit(key); Portrait.trayFace(a); Portrait.show(a);
        const face = Portrait.face(a), art = document.querySelector('#portrait img').getAttribute('src');
        if (face !== Portrait.faces[a.id + '-' + key] || art !== Portrait.painted[a.id + '-' + key] ||
            document.querySelector('#friend-' + a.id + ' img').getAttribute('src') !== face) throw Error(a.id + '-' + key);
        return Promise.all([pixels(art), pixels(face)]);
      }));
      const bg = await pixels('assets/portraits/scenes/' + scene + '.webp');
      const common = j.map((data, i) => {
        let n = 0;
        for (let p = 0; p < data.length; p += 4) {
          if ([0, 1, 2].every(k => data[p+k] === c[i][p+k] && (i || data[p+k] === bg[p+k]))) n++;
        }
        return n;
      });
      if (common[0] < 15000 || common[1] < 100 || common[1] === 65536) throw Error(key + ' matching pixels ' + common);
      counts.push(common);
    }
    Atelier.show('julia', { tab: 'looks' });
    const old = document.querySelector('.at-card[title="Old stars"]');
    const scene = old.querySelector('img').style.backgroundImage;
    old.click();
    const loaded = [Atelier.draft.gown, Atelier.draft.hair, ...Atelier.draft.wear];
    Atelier.close();
    return { counts, scene, loaded };
  });
  assert.match(result.scene, /stars\.webp/);
  assert.deepEqual(result.loaded, [8, 'blue', 'pearls']);
  assert.deepEqual(errors.filter(s => !s.startsWith('warning:')), []);
  console.log('PASS restored world, saved look, matching full and tray portrait pixels per outfit', JSON.stringify(result));
} finally { await browser.close(); }
