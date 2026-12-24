// The wardrobe (the tailoring screen, version 43; deeper in 47): a full panel for dressing up. On the left a live,
// full-body 3D preview of the character in what is being tried on (drag to turn her; she twirls for a new gown, and
// the camera comes close for her hair); on the right tabs of gowns (cards with a picture of her in each), hair
// colours, sparkly things to wear and her saved looks; "Surprise me!" picks a look at random and "Wear it!" puts the lot
// on her in the game, wherever she is. Everyone who dresses up can wear every gown (Clementine and Julia so far).
// It is opened from the top bar or the wardrobe in the Secret Tower. The catalogue is src/content/wardrobe.js and the
// dressing-up machinery src/engine/dressup.js; what it needs from the game comes through init(kit), so this module
// never imports main.js:
//   kit.current(id) -> { gown, hair, wear: Set }, kit.apply(id, draft), kit.sound(name), kit.face(id) -> picture url,
//   kit.scale(id) -> the game rig's scale, kit.material(map) -> the characters' material, kit.toneMapping,
//   kit.say(text) -> the Magic Mirror speaks (her wishes, version 49)
// Card pictures are pre-rendered (assets/wardrobe/<id>-<gown>.webp, made by tools/shoot_wardrobe.mjs from snapshot()).
// Saved looks are kept in this browser (localStorage), up to MAX_LOOKS per character.
import { OUTINGS } from '../content/outings.js';
import { ADVENTURES } from '../content/adventures.js';
import * as THREE from 'three';
import { Models } from '../engine/assets.js';
import { meshyRig } from '../engine/meshy.js';
import { SPARKLE_MAKERS, hairDye, setDye, sparkleClash } from '../engine/dressup.js';
import { straightHair } from '../engine/straighthair.js';
import { DRESSERS, GOWNS, SPARKLES, WISHES, gownFiles, hairsFor, stylesFor, wishMet } from '../content/wardrobe.js';
import { WISH_LINES } from '../content/lines.js';
import { TREASURES } from '../content/treasures.js';
import { QUESTS } from '../content/quests.js';
import { DEFS } from '../content/cast.js';
import { WORLD_MAP } from '../content/worldmap.js';
import { Progress } from '../engine/progress.js';

let K = null;
const $ = (s, el = document) => el.querySelector(s);
const LOOKS_KEY = 'bramblemoon.looks', MAX_LOOKS = 8;
const gownOf = (k) => GOWNS.find((g) => g.key === k);
// Saved snapshots are transparent. Keep the scene out of the save so older looks get it too.
const backdrop = (k) => `url(assets/portraits/scenes/${gownOf(k)?.scene || 'throne'}.webp) center / cover`;
const hairName = (id, key) => (hairsFor(id).find((h) => h[0] === key) || [])[3] || key;
// (version 142) a little picture for a hair style's card: a round face with her hair done that way, in the colour chosen
const styleIcon = (style, css) => {
  const gid = 'at-rainbow-' + (++styleIcon.n), fill = /gradient/.test(css) ? `url(#${gid})` : css;
  const hair = style === 'straight'
    ? 'M8 40 C7 22 9 8 20 7 C31 8 33 22 32 40 L28 40 L28 22 C26 15 14 15 12 22 L12 40 Z'
    : 'M7 38 C3 34 8 31 5 27 C2 23 7 20 6 16 C5 10 12 6 16 7 C19 4 25 5 26 8 C31 8 35 13 34 17 C37 21 32 24 35 28 C38 32 33 34 34 38 C30 41 29 36 28 33 L28 22 C26 15 14 15 12 22 L12 33 C11 37 9 41 7 38 Z';
  return `<svg class="at-style-ico" viewBox="0 0 40 42" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8452e"/><stop offset=".35" stop-color="#f6d24a"/><stop offset=".65" stop-color="#58b377"/><stop offset="1" stop-color="#7a68d0"/></linearGradient></defs><circle cx="20" cy="23" r="9" fill="#f6d9c4"/><path d="${hair}" fill="${fill}" stroke="rgba(40,30,30,.55)" stroke-width="1"/></svg>`;
};
styleIcon.n = 0;
const Looks = {
  all() { try { return JSON.parse(localStorage.getItem(LOOKS_KEY) || '{}'); } catch (e) { return {}; } },
  of(id) { return this.all()[id] || []; },
  save(id, look) { const a = this.all(); a[id] = [look, ...(a[id] || [])].slice(0, MAX_LOOKS); try { localStorage.setItem(LOOKS_KEY, JSON.stringify(a)); } catch (e) { /* no storage */ } },
  forget(id, i) { const a = this.all(); (a[id] || []).splice(i, 1); try { localStorage.setItem(LOOKS_KEY, JSON.stringify(a)); } catch (e) { /* no storage */ } },
};

// The Magic Mirror's wish (version 49): one at a time, kept in this browser with the style stars earned. A new wish
// comes after each one is met, never one already met until all have been.
const Wishes = {   // (kept in the one save since version 57, src/engine/progress.js)
  get() {
    const raw = Progress.get('wish', {});
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {}; for (const [k, v] of Object.entries(raw)) if (!/^\d+$/.test(k)) out[k] = v;
    return out;
  },
  put(v) { Progress.set('wish', v); },
  now() { const s = this.get(); return WISHES.find((w) => w.key === s.key) || this.next(s); },
  next(s) {
    let pool = WISHES.filter((w) => w.key !== s.key && !(s.done || []).includes(w.key));
    if (!pool.length) { s.done = []; pool = WISHES.filter((w) => w.key !== s.key); }
    const w = pool[(Math.random() * pool.length) | 0]; s.key = w.key; s.said = false; this.put(s); return w;
  },
  stars() { return this.get().stars || 0; },
  win() { const s = this.get(); s.stars = (s.stars || 0) + 1; s.done = [...(s.done || []), s.key]; Progress.update('wishesMet', (m) => [...new Set([...(m || []), s.key])], []); this.next(s); return s.stars; },   // ('wishesMet' never resets: the sticker book, version 77)
  said() { const s = this.get(); const was = !!s.said; s.said = true; this.put(s); return was; },
};
// a sparkly thing can be a reward: `stars` (that many style stars) or `unlock: 'gems'` (every treasure gem found, version 57)
const locked = (sp) => (sp.stars && Wishes.stars() < sp.stars) || (sp.unlock === 'gems' && !TREASURES.filter((t) => !t.round).every((t) => Progress.get('gems', []).includes(t.id)))
  || (sp.unlock === 'gems2' && Progress.get('gems', []).length < TREASURES.length)
  || (sp.unlock === 'quests' && !QUESTS.filter((q) => !q.round || q.round === 1).every((q) => (Progress.get('quests', {}).done || []).includes(q.id)))
  || (sp.unlock === 'explore' && Progress.get('explored', []).length < WORLD_MAP.spots.filter((x) => !x.soon).length)
  || (/^errand:/.test(sp.unlock || '') && !(Progress.get('quests', {}).done || []).includes(sp.unlock.slice(7)))
  || (/^adventure:/.test(sp.unlock || '') && !Progress.get('adventuresDone', []).includes(sp.unlock.slice(10)))   // (an adventure's prize, version 140)
  || (/^outing:/.test(sp.unlock || '') && !Progress.get('outingsDone', []).includes(sp.unlock.slice(7)));   // (an outing's present, version 131)   // (an errand's present, version 96)   // (every place on the map, version 69)   // (or `unlock: 'quests'`: every friend helped, version 63)
const lockText = (sp) => sp.stars ? [`${sp.name}: ${sp.stars} ⭐`, `Earn ${sp.stars} style stars from the Magic Mirror's wishes or by helping friends`]
  : sp.unlock === 'quests' ? [`${sp.name}: help every friend`, 'Help every friend find what they have lost']
  : sp.unlock === 'explore' ? [`${sp.name}: explore everywhere`, 'Visit every place on the map of Bramblemoon']
  : /^errand:/.test(sp.unlock || '') ? (() => { const q = QUESTS.find((x) => x.id === sp.unlock.slice(7)), who = q ? (DEFS.find((d) => d.id === q.giver) || {}).name || 'a friend' : 'a friend'; return [`${sp.name}: a present`, `Help ${who} find their ${q ? q.name : 'lost thing'}`]; })()
  : /^outing:/.test(sp.unlock || '') ? (() => { const o = OUTINGS.find((x) => x.id === sp.unlock.slice(7)), who = o ? (DEFS.find((d) => d.id === o.who) || {}).name || 'a friend' : 'a friend'; return [`${sp.name}: a present`, `Take ${who} on their outing`]; })()   // (version 131)
  : /^adventure:/.test(sp.unlock || '') ? (() => { const a = ADVENTURES.find((x) => x.id === sp.unlock.slice(10)), who = a ? (DEFS.find((d) => d.id === a.giver) || {}).name || 'a friend' : 'a friend'; return [`${sp.name}: an adventure`, `${who} will make it for Clementine: look out for a letter!`]; })()   // (version 140)
  : sp.unlock === 'gems2' ? [`${sp.name}: every gem`, `Find all ${TREASURES.length} treasure gems, in the new places too`]
  : [`${sp.name}: find all the gems`, 'Find all the treasure gems hidden round the world'];

const Atelier = {
  open: false, who: null, draft: null, tab: 'gowns', resolve: null, _raf: 0, _saveToken: 0,
  init(kit) { K = kit; this.kit = kit; },
  // open the wardrobe, for one character or with the choice of who; resolves with the draft worn, or null if closed
  show(who = null, { tab = null } = {}) {
    if (this.open) return Promise.resolve(null);
    this.build(); if (tab) this.tab = tab;
    this.open = true; this.el.hidden = false; document.body.classList.add('atelier-on');
    this.faces();
    this.pick(who || this.who || Object.keys(DRESSERS)[0]);
    this.whoRow.hidden = !!who;
    const w = Wishes.now(); if (!Wishes.said() && K.say) setTimeout(() => this.open && K.say(WISH_LINES.ask[w.key]), 600);   // (each wish is spoken once; tap the wish to hear it again)
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this.loop());
    return new Promise((res) => { this.resolve = res; });
  },
  // the round faces for choosing who: the paintings load after the game starts, so try again until they are there
  faces() {
    let ok = true;
    for (const b of this.whoRow.children) { const img = $('img', b), f = K.face(b.dataset.who); if (f && img.getAttribute('src') !== f) img.src = f; if (!f) ok = false; }
    if (!ok && this.open) setTimeout(() => this.faces(), 700);
  },
  close(result = null) {
    if (!this.open) return;
    this.open = false; this._saveToken++;
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
    this.el.hidden = true; document.body.classList.remove('atelier-on');
    const r = this.resolve; this.resolve = null; if (r) r(result);
    setTimeout(() => { if (!this.open) this.release(); }, 0);
  },
  // (version 139) everything the preview put on the graphics card goes when the wardrobe closes: its own copies of every
  // gown tried, their hair-dye pictures and its whole drawing context. On an iPad they stayed for good beside the
  // game's own, until the card ran out of room and the characters' pictures failed to load (they went black)
  release() {
    if (!this.renderer) return;
    this.rigs.clear(); this.cur = null; if (this.stage) this.stage.clear();
    const r = this.renderer; this.renderer = null;
    try { r.dispose(); r.forceContextLoss(); } catch (e) { /* already gone */ }
    const nc = document.createElement('canvas'); this.canvas.replaceWith(nc); this.canvas = nc;   // (a lost context can't be had again from the same canvas)
  },
  // choose whose turn it is: the draft starts as what she is wearing now
  pick(who) {
    this.who = who; const c = K.current(who);
    this.draft = { gown: c.gown, hair: c.hair, style: c.style || stylesFor(who)[0][0], wear: new Set(c.wear) };
    for (const b of this.whoRow.children) b.classList.toggle('on', b.dataset.who === who);
    this.name.textContent = DRESSERS[who].name;
    this.fill(); this.refreshPreview();
  },
  // ---------- the panel ----------
  build() {
    if (this.el) return;
    const el = this.el = document.getElementById('atelier');
    el.innerHTML = `
      <div class="at-stage"><canvas></canvas><p class="at-name"></p><p class="at-wait" hidden>Fetching the gown…</p><div class="at-sparks"></div>
        <div class="at-turn"><button type="button" data-turn="-1" aria-label="Turn her left">⟲</button><button type="button" data-turn="1" aria-label="Turn her right">⟳</button></div></div>
      <div class="at-side">
        <div class="at-head"><h2>The Wardrobe</h2><div class="at-who"></div><button type="button" class="at-x" aria-label="Close the wardrobe">✕</button></div>
        <div class="at-tabs" role="tablist"><button type="button" data-tab="gowns" role="tab">Gowns</button><button type="button" data-tab="hair" role="tab">Hair</button><button type="button" data-tab="things" role="tab">Sparkles</button><button type="button" data-tab="looks" role="tab">Looks</button></div>
        <button type="button" class="at-wish" title="The Magic Mirror's wish: tap to hear it"><span class="at-wish-e"></span><span class="at-wish-t"></span><span class="at-wish-ok" aria-hidden="true">✓</span><span class="at-stars"></span></button>
        <div class="at-grid"></div>
        <div class="at-actions"><button type="button" class="at-surprise">🎲 Surprise me!</button><button type="button" class="at-reset">As she was</button><button type="button" class="at-wear">Wear it!</button></div>
      </div>`;
    this.canvas = $('canvas', el); this.name = $('.at-name', el); this.wait = $('.at-wait', el); this.grid = $('.at-grid', el); this.whoRow = $('.at-who', el); this.sparks = $('.at-sparks', el);
    for (const [id, d] of Object.entries(DRESSERS)) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.who = id; b.title = d.name;
      b.innerHTML = `<img alt="${d.name}">`; b.onclick = () => { K.sound('select'); this.pick(id); };
      this.whoRow.appendChild(b);
    }
    for (const t of el.querySelectorAll('.at-tabs button')) t.onclick = () => { K.sound('select'); this.tab = t.dataset.tab; this.fill(); };
    this.wishEl = $('.at-wish', el); this.wishEl.onclick = () => { K.sound('chime'); if (K.say) K.say(WISH_LINES.ask[Wishes.now().key]); };
    $('.at-x', el).onclick = () => { K.sound('select'); this.close(null); };
    $('.at-reset', el).onclick = () => { K.sound('select'); this.pick(this.who); };
    $('.at-surprise', el).onclick = () => { K.sound('sparkle'); this.surprise(); };
    $('.at-wear', el).onclick = () => {
      const d = this.draft, w = Wishes.now(), met = wishMet(w, d), stars = met ? Wishes.win() : Wishes.stars();
      this.close({ who: this.who, gown: d.gown, hair: d.hair, style: d.style, wear: new Set(d.wear), wish: met ? w.key : null, stars, tiara: met && stars === 3 }); K.apply(this.who, d);
    };
    for (const b of el.querySelectorAll('.at-turn button')) b.onclick = () => { this.spinTo += +b.dataset.turn * Math.PI / 2; };
    // drag the preview to turn her
    let drag = null;
    // (on the stage rather than the canvas, which is replaced each time the wardrobe closes: version 139)
    const stageEl = this.canvas.parentElement;
    stageEl.addEventListener('pointerdown', (e) => { if (e.target !== this.canvas) return; drag = e.clientX; this.canvas.setPointerCapture(e.pointerId); });
    stageEl.addEventListener('pointermove', (e) => { if (drag == null) return; this.spinTo += (e.clientX - drag) * 0.012; drag = e.clientX; });
    stageEl.addEventListener('pointerup', () => { drag = null; });
    addEventListener('keydown', (e) => { if (this.open && e.key === 'Escape') this.close(null); });
  },
  fill() {
    this.showWish();
    const d = this.draft, files = gownFiles(this.who), g = this.grid; g.innerHTML = ''; g.dataset.tab = this.tab;
    for (const t of this.el.querySelectorAll('.at-tabs button')) t.setAttribute('aria-selected', String(t.dataset.tab === this.tab));
    const card = (on, html, title, click, cls = '') => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'at-card' + (on ? ' on' : '') + (cls ? ' ' + cls : ''); b.title = title;
      b.innerHTML = html; b.onclick = () => { K.sound('select'); click(); this.fill(); this.refreshPreview(); }; g.appendChild(b); return b;
    };
    const pic = (k) => `<img alt="" style="background:${backdrop(k)}" loading="lazy" src="assets/wardrobe/${this.who}-${k}.webp">`;
    const noPic = (b, emoji) => { const img = $('img', b); if (img) img.onerror = () => img.replaceWith(Object.assign(document.createElement('span'), { className: 'at-emoji', textContent: emoji })); };
    if (this.tab === 'gowns') {
      for (const gw of GOWNS) {
        if (!(gw.key in files)) continue;
        noPic(card(d.gown === gw.key, `${pic(gw.key)}<span>${gw.name}</span>`, gw.name, () => { if (d.gown !== gw.key) this.twirl(); d.gown = gw.key; }), gw.emoji);
      }
    } else if (this.tab === 'hair') {
      // (version 142) how it is done first, her curls or straight, whatever its colour; then the colours
      const styles = stylesFor(this.who), css = (hairsFor(this.who).find((h) => h[0] === d.hair) || hairsFor(this.who)[0])[2];
      if (styles.length > 1) for (const [key, name] of styles) card(d.style === key, `${styleIcon(key, css)}<span>${name}</span>`, name, () => { if (d.style !== key) this.burst(key === 'straight' ? '💫' : '🌀'); d.style = key; }, 'at-style');
      for (const [key, , css, name] of hairsFor(this.who)) card(d.hair === key, `<span class="at-swatch" style="background:${css}"></span><span>${name}</span>`, name, () => { if (d.hair !== key) this.burst('✨'); d.hair = key; });
    } else if (this.tab === 'things') {
      for (const s of SPARKLES) {
        if (locked(s)) { const [txt, tip] = lockText(s); card(false, `<span class="at-emoji">🔒</span><span>${txt}</span>`, tip, () => this.burst(s.stars ? '⭐' : /^errand:/.test(s.unlock || '') ? '🎁' : s.unlock === 'quests' ? '💖' : s.unlock === 'explore' ? '🧭' : s.unlock === 'gems2' ? '👑' : '💎'), 'at-locked'); continue; }
        card(d.wear.has(s.key), `<span class="at-emoji">${s.emoji}</span><span>${s.name}</span>`, s.name, () => {
          if (d.wear.has(s.key)) d.wear.delete(s.key); else { for (const k of sparkleClash(s.key)) d.wear.delete(k); d.wear.add(s.key); this.burst(s.emoji); }
        });
      }
    } else {
      // saved looks: the first card keeps the one being tried on; the others put a saved one back on (✕ forgets it)
      card(false, '<span class="at-emoji">＋</span><span>Save this look</span>', 'Save this look', () => this.saveLook(), 'at-save');
      Looks.of(this.who).forEach((L, i) => {
        const b = card(false, `${L.img ? `<img alt="" style="background:${backdrop(L.gown)}" src="${L.img}">` : `<span class="at-emoji">${gownOf(L.gown)?.emoji || '👗'}</span>`}<span>${L.name}</span>`, L.name, () => {
          if (d.gown !== L.gown) this.twirl(); d.gown = L.gown; d.hair = L.hair; d.style = L.style || stylesFor(this.who)[0][0]; d.wear = new Set(L.wear); this.tab = 'gowns';
        });
        const x = document.createElement('span'); x.className = 'at-forget'; x.textContent = '✕'; x.title = 'Forget this look';
        x.onclick = (e) => { e.stopPropagation(); K.sound('select'); Looks.forget(this.who, i); this.fill(); }; b.appendChild(x);
      });
      if (!Looks.of(this.who).length) { const p = document.createElement('p'); p.className = 'at-hint'; p.textContent = 'Dress her up, then save the look here to put it back on any time.'; g.appendChild(p); }
    }
  },
  // the Mirror's wish, lit up (with a little cheer) as soon as the outfit being tried on fits it
  showWish() {
    const w = Wishes.now(), met = wishMet(w, this.draft), el = this.wishEl;
    $('.at-wish-e', el).textContent = w.emoji; $('.at-wish-t', el).textContent = WISH_LINES.ask[w.key];
    $('.at-stars', el).textContent = '⭐ ' + Wishes.stars();
    if (met && !el.classList.contains('met') && this.wasShown === w.key) { this.burst('⭐'); K.sound('chime'); }
    el.classList.toggle('met', met); this.wasShown = w.key;
  },
  // a name for a look, from its gown, hair and first sparkle ("Pink-haired Pop-star dress with Fairy wings", "Pink
  // straight-haired Rose gown")
  lookName(d, who = this.who) {
    const g = gownOf(d.gown), own = hairsFor(who)[0][0], s = SPARKLES.find((x) => d.wear.has(x.key)), straight = d.style === 'straight';
    const colour = d.hair !== own ? hairName(who, d.hair).split(' ').pop() : '', hair = straight ? `${colour ? colour + ' s' : 'S'}traight-haired ` : colour ? colour + '-haired ' : '';
    return `${hair}${g ? (hair ? g.name.toLowerCase() : g.name) : 'Look'}${s ? ' with ' + s.name.toLowerCase() : ''}`.replace(/^./, (c) => c.toUpperCase());
  },
  async saveLook() {
    const tok = ++this._saveToken, who = this.who, d = { gown: this.draft.gown, hair: this.draft.hair, style: this.draft.style, wear: new Set(this.draft.wear) };   // (a copy: the picture takes a moment)
    const img = await this.snapshot(who, d.gown, 120, 180, d, () => !this.open || this._saveToken !== tok).catch(() => null);
    Looks.save(who, { gown: d.gown, hair: d.hair, style: d.style, wear: [...d.wear], name: this.lookName(d, who), img });
    if (!this.open || this._saveToken !== tok) return;
    this.burst('💾'); this.refreshPreview(); this.fill();
  },
  // a look at random: any gown, her own hair half the time, and up to two sparkly things that do not clash
  surprise() {
    const d = this.draft, files = gownFiles(this.who), keys = GOWNS.map((g) => g.key).filter((k) => k in files && k !== d.gown), hairs = hairsFor(this.who);
    d.gown = keys[(Math.random() * keys.length) | 0];
    d.hair = Math.random() < 0.5 ? hairs[0][0] : hairs[1 + ((Math.random() * (hairs.length - 1)) | 0)][0];
    const styles = stylesFor(this.who); d.style = styles[Math.random() < 0.5 ? 0 : styles.length - 1][0];
    d.wear = new Set();
    for (let i = 0, n = (Math.random() * 3) | 0; i < n; i++) { const open = SPARKLES.filter((x) => !locked(x)), s = open[(Math.random() * open.length) | 0]; for (const k of sparkleClash(s.key)) d.wear.delete(k); d.wear.add(s.key); }
    this.twirl(); this.burst('🎲'); this.fill(); this.refreshPreview();
  },
  // a little celebration over the preview: floating sparkles
  burst(emoji = '✨') {
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span'); s.textContent = i % 2 ? '✨' : emoji; s.style.left = (20 + Math.random() * 60) + '%'; s.style.top = (30 + Math.random() * 40) + '%';
      s.style.animationDelay = (i * 0.06) + 's'; this.sparks.appendChild(s); setTimeout(() => s.remove(), 1400);
    }
  },
  twirl() { this.spinTo += Math.PI * 2; this.burst('💫'); K.sound('twirl'); },
  // ---------- the live preview ----------
  spin: 0.35, spinTo: 0.35, rigs: new Map(), close_: 0,
  setup() {
    if (this.renderer) return;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = K.toneMapping; r.toneMappingExposure = 1.05;
    const s = this.scene = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xfff4e2, 0x6f8f8a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(2, 4, 3); s.add(sun);
    const back = new THREE.DirectionalLight(0xffc8e8, 1.1); back.position.set(-3, 2, -2); s.add(back);   // (a rose rim light, to lift her off the dark velvet)
    this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    this.stage = new THREE.Group(); s.add(this.stage);
    // a round gold-rimmed rug of rose velvet under her feet, glowing softly in the dark room (version 97)
    const floor = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ color: 0x8a2a5e, transparent: true, opacity: 0.55 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; s.add(floor);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.8, 48), new THREE.MeshBasicMaterial({ color: 0xe9c46e, transparent: true, opacity: 0.8 }));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.003; s.add(rim);
  },
  // a preview copy of one character in one gown: its own clone of the model, hair dye and sparkles, kept for reuse
  rigFor(who, k) {
    const id = who + ':' + k; if (this.rigs.has(id)) return this.rigs.get(id);
    const D = DRESSERS[who], file = gownFiles(who)[k]; if (!Models.has(file)) return null;
    const sc = K.scale(who), r = meshyRig(Models.gltf[file], { armHang: D.armHang, material: K.material, height: 1.6, scale: sc ? sc * 1.6 / D.height : null });
    const U = hairDye(r.skins[0], `assets/models/${file}-hair.webp`, D.lift || undefined, D.hair[1]);
    const S = stylesFor(who).length > 1 ? straightHair(r, U, `assets/models/${file}-hair.webp`, K.material) : null;   // (version 142)
    const e = { r, U, acc: {}, S }; this.rigs.set(id, e); return e;
  },
  dress(e, d) {
    setDye(e.U, d.hair, hairsFor(this.who));
    if (e.S) e.S.set(d.style === 'straight');
    for (const key of d.wear) if (!e.acc[key] && SPARKLE_MAKERS[key]) e.acc[key] = SPARKLE_MAKERS[key](e.r);
    for (const [key, g] of Object.entries(e.acc)) g.visible = d.wear.has(key);
  },
  refreshPreview() {
    const d = this.draft, who = this.who, file = gownFiles(who)[d.gown];
    this.canvas.parentElement.style.background = backdrop(d.gown);
    if (!Models.has(file)) {   // a gown nobody has worn yet is fetched now
      this.wait.textContent = 'Fetching the gown…'; this.wait.hidden = false; const want = [who, d.gown];
      Models.load([file]).then(() => {
        if (!this.open || this.who !== want[0] || this.draft.gown !== want[1]) return;
        if (Models.has(file)) this.refreshPreview();
        else this.wait.textContent = 'Could not fetch this gown';
      });
      return;
    }
    this.wait.hidden = true; this.setup();
    const e = this.rigFor(who, d.gown); if (!e) return;
    this.stage.clear(); this.stage.add(e.r.root); this.cur = e;
    this.dress(e, d);
  },
  // the camera: the whole of her, or close on her head and shoulders on the hair tab
  frame(h, k) {
    const w = this.canvas.clientWidth || 300, ht = this.canvas.clientHeight || 450;
    if (this.canvas.width !== Math.round(w * this.renderer.getPixelRatio()) || this.canvas.height !== Math.round(ht * this.renderer.getPixelRatio())) this.renderer.setSize(w, ht, false);
    this.cam.aspect = w / ht;
    // (room over her head for her name, kept on the Hair tab too so her name never sits across her tiara: version 144)
    const f = Math.min(0.26, (ht < 320 ? 48 : 64) / ht) * (1 - 0.35 * k), base = h * (1.18 - 0.78 * k);
    const span = base / (1 - f), dist = span / (2 * Math.tan(this.cam.fov * Math.PI / 360)) / Math.min(1, this.cam.aspect * 1.4), y = h * (0.5 + 0.34 * k) - base / 2 + span / 2;
    this.cam.position.set(0, y + h * 0.06, dist); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix();
  },
  stub: { pose: {}, def: { speed: 1 }, mode: 'idle' },
  loop() {
    this._raf = 0;
    if (!this.open) return;
    this._raf = requestAnimationFrame(() => this.loop());
    const e = this.cur; if (!e || !this.renderer) return;
    const t = performance.now() / 1000;
    this.spin += (this.spinTo - this.spin) * 0.09;
    this.close_ += ((this.tab === 'hair' ? 1 : 0) - this.close_) * 0.1;
    e.r.root.rotation.y = this.spin;
    e.r.head.rotation.set(Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.45) * 0.25, 0);
    e.r.meshyPose(this.stub, 'idle', 1 / 60);
    // the fairy wings flutter and the balloon bobs here too
    if (e.acc.wings && e.acc.wings.visible) for (const w of e.acc.wings.children) w.rotation.y = w.userData.sx * (0.35 + Math.sin(t * 4) * 0.3);
    if (e.acc.balloon && e.acc.balloon.visible && e.acc.balloon.userData.bob) e.acc.balloon.userData.bob(t);
    this.frame(e.r.height, this.close_);
    this.renderer.render(this.scene, this.cam);
  },
  // a picture of one character in one gown (and, given a draft, its hair and sparkles), facing a little to the side:
  // the gown cards (tools/shoot_wardrobe.mjs) and saved looks
  async snapshot(who, k, w = 240, h = 360, look = null, abort = null) {
    this.build();
    await Models.load([gownFiles(who)[k]]);
    if (abort && abort()) return null;
    this.setup();
    const prevWho = this.who; this.who = who;
    const e = this.rigFor(who, k); if (!e) { this.who = prevWho; return null; }
    this.stage.clear(); this.stage.add(e.r.root);
    this.dress(e, look || { hair: hairsFor(who)[0][0], style: 'curls', wear: new Set() });
    if (e.S && look && look.style === 'straight') await e.S.whenReady();   // (the straight style is made the first time it is worn: wait for it)
    if ((abort && abort()) || !this.renderer) { this.who = prevWho; return null; }
    const rot = e.r.root.rotation.y; e.r.root.rotation.y = 0.35; e.r.head.rotation.set(0, 0, 0); e.r.meshyPose(this.stub, 'idle', 1 / 60);
    const c = this.canvas, was = [c.style.width, c.style.height]; c.style.width = w + 'px'; c.style.height = h + 'px';
    const pr = this.renderer.getPixelRatio(); this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.cam.aspect = w / h;
    const H = e.r.height, dist = (H * 1.12) / (2 * Math.tan(this.cam.fov * Math.PI / 360));
    this.cam.position.set(0, H * 0.52, dist); this.cam.lookAt(0, H * 0.5, 0); this.cam.updateProjectionMatrix();
    this.renderer.render(this.scene, this.cam);
    const url = c.toDataURL('image/webp', look ? 0.7 : 0.86);
    [c.style.width, c.style.height] = was; this.renderer.setPixelRatio(pr); e.r.root.rotation.y = rot; this.who = prevWho;
    return url;
  },
  // every [character, gown, model file] there is a card for (tools/shoot_wardrobe.mjs)
  jobs() { const out = []; for (const id of Object.keys(DRESSERS)) for (const [k, f] of Object.entries(gownFiles(id))) out.push([id, +k, f]); return out; },
};

export { Atelier, Looks };
