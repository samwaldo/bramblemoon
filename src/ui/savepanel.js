// Saving (version 116, Sam: "what is the save system, can it be more of a system? I'm just closing the browser, is stuff
// saved?"). Everything the game remembers is kept in this browser's own storage on this device, saved the moment it
// happens (src/engine/progress.js, and a few keys of their own: saved looks, photos, the kindness jar, the to-do list).
// Closing the browser or the app loses nothing. Since version 116 the time of day and what everyone is wearing are kept
// too (main.js saves them every little while and when the page is closed), the browser is asked to keep the save for
// good (navigator.storage.persist, so it is not cleared to make room), a little "Saved" tick shows when something new is
// saved, and the help panel has a "Your save" section: what is saved so far, a button to download the save as a file
// (to keep it safe, or carry it to another device), one to load a save file, and one to start a new kingdom.
import { Progress } from '../engine/progress.js';

const MINE = /^(bramblemoon|starbramble)\./;
const SavePanel = {
  init(kit) {
    this.K = kit;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* not offered */ }
    // the tick
    const t = this.tick = document.createElement('div'); t.id = 'saved'; t.textContent = '✓ Saved'; t.setAttribute('aria-live', 'polite'); document.body.appendChild(t);
    Progress.onSave = () => this.flash();
    // the section in the help panel
    const help = document.getElementById('help'); if (!help) return;
    const sec = document.createElement('section'); sec.className = 'sv';
    sec.innerHTML = `<h2>Your save</h2><p>Everything you find and do is saved by itself, the moment it happens, on this device. Closing the browser or the app is fine: it will all be here next time, even the time of day and what everyone is wearing.</p>
      <p class="sv-sum"></p>
      <div class="sv-row"><button type="button" class="sv-dl">💾 Download my save</button><button type="button" class="sv-ld">📂 Load a save</button><button type="button" class="sv-new">🌱 Start a new kingdom</button></div>
      <input type="file" accept=".json,application/json" hidden>`;
    help.insertBefore(sec, help.querySelector('dl'));   // (at the top, where it is easy to find)
    sec.querySelector('.sv-dl').onclick = () => this.download();
    const file = sec.querySelector('input'); sec.querySelector('.sv-ld').onclick = () => file.click();
    file.onchange = () => { const f = file.files[0]; if (f) f.text().then((txt) => this.load(txt)); file.value = ''; };
    sec.querySelector('.sv-new').onclick = () => this.fresh();
    this.sec = sec;
    new MutationObserver(() => { if (!help.hidden) this.summary(); }).observe(help, { attributes: true, attributeFilter: ['hidden'] });
    this.summary();
  },
  flash() {
    const t = this.tick; if (!t) return; const now = performance.now(); if (now - (this.last || 0) < 3000) return; this.last = now;
    t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  },
  summary() {
    const el = this.sec && this.sec.querySelector('.sv-sum'); if (!el) return;
    const n = (k) => (Progress.get(k, []) || []).length, q = Progress.get('quests', {}) || {};
    const at = Progress.get('savedAt', null) || (Progress.load().savedAt);
    const pl = (k, one, many) => `${k} ${k === 1 ? one : many}`;   // ("1 place", not "1 places": version 137)
    const bits = [`💎 ${pl(n('gems'), 'gem', 'gems')}`, `🗺️ ${pl(n('explored'), 'place', 'places')} explored`, `🤝 ${pl((q.done || []).length, 'errand', 'errands')} done`, `🧪 ${pl(n('potions'), 'potion', 'potions')}`, `🌟 ${pl(n('wishGranted'), 'wish', 'wishes')} come true`, `📖 ${pl(n('stories'), 'story', 'stories')} read`];
    el.textContent = bits.join(' · ') + (at ? ` · last saved ${new Date(at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : '');
  },
  keys() { const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (MINE.test(k)) out[k] = localStorage.getItem(k); } return out; },
  download() {
    try {
      const blob = new Blob([JSON.stringify({ game: 'Bramblemoon Castle', saved: new Date().toISOString(), keys: this.keys() })], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bramblemoon-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    } catch (e) { alert('Sorry, the save could not be downloaded here.'); }
  },
  load(txt) {
    let d; try { d = JSON.parse(txt); } catch (e) { alert('That file is not a Bramblemoon save.'); return; }
    if (!d || !d.keys) { alert('That file is not a Bramblemoon save.'); return; }
    if (!confirm('Load this save? The kingdom on this device will be swapped for the one in the file.')) return;
    for (const k of Object.keys(this.keys())) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(d.keys)) if (MINE.test(k)) localStorage.setItem(k, v);
    location.reload();
  },
  fresh() {
    if (!confirm('Start a new kingdom? Everything found and done on this device will be forgotten. (Download your save first to keep a copy.)')) return;
    if (!confirm('Really start again from the beginning?')) return;
    for (const k of Object.keys(this.keys())) localStorage.removeItem(k);
    location.reload();
  },
};

export { SavePanel };
