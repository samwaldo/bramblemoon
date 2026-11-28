// The world map (version 64, roadmap F): the map button in the top bar (or the M key) unrolls a painted picture-book map
// of the kingdom of Bramblemoon (src/content/worldmap.js). Every place has its name on it; tap one and the map rolls up
// and the camera goes there. The friends' faces sit by the place each of them is in (tap a face to go to that friend), a
// gold ring pulses where the camera is now, and the places not built yet (the forest, the ice kingdom, the caves, Unicorn
// Island) say "coming soon" and the storyteller tells you a little about them. The picture downloads the first time the
// map opens. This module never imports main.js; what it needs comes through init(kit):
//   { AGENTS, FRIENDS() (the castle seven), placeOf(x, z), hiding(agent) (true while they hide: no face on the map), View, Cam, visit(agent), face(agent) -> picture url,
//     narrate(text), sound(name), started(), onTick(fn) }
import { WORLD_MAP } from '../content/worldmap.js';
import { MAP_LINES } from '../content/lines.js';
import { Progress } from '../engine/progress.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];

const WorldMap = {
  el: null, open: false,
  init(kit) {
    K = kit;
    const el = this.el = document.createElement('div'); el.id = 'worldmap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'The map of Bramblemoon');
    el.innerHTML = `<div class="wm-sheet"><div class="wm-pic"><img alt="" draggable="false"><div class="wm-here"></div></div>
      <div class="wm-title">The Kingdom of Bramblemoon <span class="wm-count"></span></div><button type="button" class="wm-x" aria-label="Close the map">✕</button></div>`;
    document.body.appendChild(el);
    const pic = el.querySelector('.wm-pic');
    for (const s of WORLD_MAP.spots) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wm-spot' + (s.soon ? ' soon' : ''); b.dataset.id = s.id;
      b.style.left = s.at[0] + '%'; b.style.top = s.at[1] + '%';
      b.innerHTML = `<span class="wm-stamp" aria-hidden="true">★</span><span class="wm-name">${s.name}</span>${s.soon ? '<span class="wm-soon">coming soon</span>' : ''}<span class="wm-faces"></span>`;
      b.onclick = (e) => { e.stopPropagation(); this.tap(s, b); };
      pic.appendChild(b);
    }
    el.querySelector('.wm-x').onclick = () => this.close();
    el.addEventListener('pointerdown', (e) => { if (e.target === el) this.close(); });
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'Escape' && this.open) { e.stopPropagation(); this.close(); }
      else if ((e.key === 'k' || e.key === 'K') && !e.metaKey && !e.ctrlKey && K.started()) this.toggle();
    });
    const toast = this.toast = document.createElement('div'); toast.id = 'explored'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
    let t = 0; K.onTick((tt, dt) => { if ((t -= dt) > 0 || !K.started()) return; t = 1; this.watch(); });
  },
  // the explorer's stamps (version 69): each place the camera has been to gets a gold star on the map, kept in the one
  // save ('explored'); a new one pops a little note, and all of them together unlock the compass in the wardrobe
  explored() { return new Set(Progress.get('explored', [])); },
  spotHere() {
    const g = K.Cam.goal;
    if (K.View.place === 'castle') { const near = WORLD_MAP.spots.find((s) => s.look && Math.hypot(g.x - s.look[0], g.z - s.look[1]) < 7); if (near) return near; }
    return this.spotOf(K.placeOf(g.x, g.z));
  },
  watch() {
    const s = this.spotHere(), seen = this.explored(); if (!s || s.soon || seen.has(s.id)) return;
    seen.add(s.id); Progress.set('explored', [...seen]);
    const all = WORLD_MAP.spots.filter((x) => !x.soon).length;
    this.toast.innerHTML = `<b>★</b> ${s.name} explored <i>${seen.size} / ${all}</i>`; this.toast.classList.remove('on'); void this.toast.offsetWidth; this.toast.classList.add('on');
    K.sound('chime');
    if (seen.size >= all) setTimeout(() => K.narrate(pick(MAP_LINES.explorer)), 2500);
  },
  toggle() { if (this.open) this.close(); else this.show(); },
  show() {
    const img = this.el.querySelector('img'); if (!img.src) img.src = WORLD_MAP.picture;
    this.place(); this.open = true; this.el.classList.add('on'); K.sound('whoosh');
  },
  close() { if (!this.open) return; this.open = false; this.el.classList.remove('on'); K.sound('select'); },
  spots() { return WORLD_MAP.spots; },
  // the spot a place belongs to (the inn is in the village, the Secret Tower in the castle)
  spotOf(placeId) { return WORLD_MAP.spots.find((s) => (s.holds || []).includes(placeId)) || WORLD_MAP.spots.find((s) => s.place === 'castle'); },
  // faces by the place each friend is in, and the ring where the camera is
  place() {
    const by = new Map();
    for (const a of K.FRIENDS()) { if (K.hiding && K.hiding(a)) continue; const s = this.spotOf(K.placeOf(a.pos.x, a.pos.z)); if (!by.has(s.id)) by.set(s.id, []); by.get(s.id).push(a); }
    for (const b of this.el.querySelectorAll('.wm-spot')) {
      const box = b.querySelector('.wm-faces'); box.innerHTML = '';
      for (const a of by.get(b.dataset.id) || []) {
        const f = document.createElement('button'); f.type = 'button'; f.className = 'wm-face'; f.title = a.def.name; f.setAttribute('aria-label', 'Go to ' + a.def.name);
        f.style.setProperty('--c1', a.def.color); f.innerHTML = `<img alt="" src="${K.face(a)}">`;
        f.onclick = (e) => { e.stopPropagation(); this.close(); K.visit(a); };
        box.appendChild(f);
      }
    }
    const seen = this.explored(), all = WORLD_MAP.spots.filter((x) => !x.soon).length;
    for (const b of this.el.querySelectorAll('.wm-spot')) b.classList.toggle('seen', seen.has(b.dataset.id));
    this.el.querySelector('.wm-count').textContent = `· ${seen.size} of ${all} explored`;
    const here = this.spotHere() || this.spotOf('castle'), ring = this.el.querySelector('.wm-here');
    ring.style.left = here.at[0] + '%'; ring.style.top = here.at[1] + '%';
  },
  tap(s, b) {
    if (s.soon) {
      b.classList.remove('wobble'); void b.offsetWidth; b.classList.add('wobble'); K.sound('select');
      K.narrate(pick(MAP_LINES.soon[s.id] || MAP_LINES.soon.forest)); return;
    }
    this.close(); K.sound('go');
    if (s.place) { K.View.go(s.place); return; }
    // a corner of the castle's own ground: be in the castle's view, then glide over
    const glide = () => { K.Cam.follow = null; K.Cam.goal.set(s.look[0], 0, s.look[1]); K.Cam.viewGoal = s.view || 20; };
    if (K.View.place !== 'castle') { K.View.go('castle'); setTimeout(glide, 450); } else glide();
  },
};

export { WorldMap };
