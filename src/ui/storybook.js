// Bedtime stories (version 71): the book button in the top bar opens a shelf of picture books (src/content/stories.js).
// Pick one and it opens on its painted picture with the first page beneath; the storyteller reads each page aloud and
// turns to the next by itself (or turn the pages with the arrows, or tap the picture to pause). After "The end" the shelf
// comes back. Stories read are remembered in the one save ('stories'), and get a little star on the shelf.
// Its second tab (version 77) is the sticker book: every place explored, animal met, errand done, gem found, wish
// granted and story read, as stickers.
// Since version 99 every page has its own picture (assets/stories/<id>-<page>.webp; the shelf shows the small cover
// <id>.webp), and the friends in a story say their own words in their own recorded voices: a page is read as a run of
// lines, the storyteller's and the friends', one after another.
// This module never imports main.js; what it needs comes through init(kit):
//   { read(who, text, onEnd) (the storyteller, or the friend with that id, says a line, calling onEnd when done),
//     hush() (stop reading), sound(name), started() }
import { OUTINGS } from '../content/outings.js';
import { FAVOURITES } from '../content/favourites.js';
import { STORIES } from '../content/stories.js';
import { DEFS } from '../content/cast.js';
import { WORLD_MAP } from '../content/worldmap.js';
import { TREASURES } from '../content/treasures.js';
import { QUESTS } from '../content/quests.js';
import { CRITTER_KINDS } from '../content/critters.js';
import { WISHES } from '../content/wardrobe.js';
import { INGREDIENTS, POTIONS, WISHES as FRIEND_WISHES } from '../content/potions.js';
import { Progress } from '../engine/progress.js';
import { Photos } from './photos.js';

let K = null;
const INK = Object.fromEntries(DEFS.map((d) => [d.id, d.c2]));   // a friend's words are printed in their deeper colour
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// the painting for page i (from 0): its own, or while a page is still unpainted the nearest painted page of the book
// (earlier first), from assets/stories/index.json; the cover if that list is missing
let PAINTED = {};
const pagePic = (st, i) => {
  const got = PAINTED[st.id] || [];
  if (!got.length) return `assets/stories/${st.id}.webp`;
  const n = got.reduce((best, p) => { const d = Math.abs(p - (i + 1)) + (p > i + 1 ? 0.5 : 0); return d < best[0] ? [d, p] : best; }, [1e9, got[0]])[1];
  return `assets/stories/${st.id}-${n}.webp`;
};
const PLACE_EMOJI = { castle: '🏰', orchard: '🍎', garden: '🥕', paddock: '🐴', crag: '🧙', village: '🏘️', lake: '🦢', forest: '🌲', ice: '❄️', caves: '💎', unicorn: '🌈', cliffs: '🗼' };
const Storybook = {
  el: null, open: false, story: null, page: 0, reading: false, token: 0,
  init(kit) {
    K = kit;
    fetch('assets/stories/index.json').then((r) => (r.ok ? r.json() : {})).then((m) => { PAINTED = m || {}; }).catch(() => { /* opened from disk: covers only */ });
    const el = this.el = document.createElement('div'); el.id = 'storybook'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Bedtime stories');
    el.innerHTML = `<div class="sb-book"><button type="button" class="sb-x" aria-label="Close the book">✕</button>
      <div class="sb-tabs" role="tablist"><button type="button" data-tab="stories" class="on">📖 Bedtime stories</button><button type="button" data-tab="stickers">📔 Kingdom Journal</button><button type="button" data-tab="photos">📷 My photos</button></div>
      <div class="sb-shelf"><div class="sb-covers"></div></div>
      <div class="sb-stickers" hidden></div>
      <div class="sb-photos" hidden></div>
      <div class="sb-read" hidden><div class="sb-pic"><img alt=""><div class="sb-title"></div></div>
        <div class="sb-page"><button type="button" class="sb-prev" aria-label="Previous page">◀</button><p class="sb-text"></p><button type="button" class="sb-next" aria-label="Next page">▶</button></div>
        <div class="sb-dots"></div></div></div>`;
    document.body.appendChild(el);
    const covers = el.querySelector('.sb-covers');
    for (const st of STORIES) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sb-cover'; b.dataset.id = st.id;
      b.innerHTML = `<img alt="" loading="lazy" src="assets/stories/${st.id}.webp"><span>${st.title}</span><i class="sb-star" aria-hidden="true">★</i>`;
      b.onclick = () => this.start(st);
      covers.appendChild(b);
    }
    el.querySelector('.sb-x').onclick = () => this.close();
    for (const t of el.querySelectorAll('.sb-tabs button')) t.onclick = () => { K.sound('select'); const w = t.dataset.tab; if (w === 'stickers') this.stickers(); else if (w === 'photos') this.photos(); else this.shelf(); };
    el.querySelector('.sb-prev').onclick = () => this.turn(-1);
    el.querySelector('.sb-next').onclick = () => this.turn(1);
    el.querySelector('.sb-pic').onclick = () => { if (this.reading) { this.reading = false; this.token++; K.hush(); this.el.classList.add('paused'); } else { this.el.classList.remove('paused'); this.reading = true; this.say(); } };
    el.addEventListener('pointerdown', (e) => { if (e.target === el) this.close(); });
    addEventListener('keydown', (e) => {
      if (!this.open) return;
      if (e.key === 'Escape') { e.stopPropagation(); this.close(); }
      else if (this.story && e.key === 'ArrowRight') { e.stopPropagation(); this.turn(1); }
      else if (this.story && e.key === 'ArrowLeft') { e.stopPropagation(); this.turn(-1); }
    }, true);
  },
  show() { if (!K.started()) return; this.open = true; this.shelf(); this.el.classList.add('on'); document.body.classList.add('story-on'); K.sound('select'); if (K.quiet) K.quiet(true); /* (the music and the world's sounds hush while the storybook is open: version 116) */ },
  close() { if (!this.open) return; this.open = false; this.token++; this.reading = false; K.hush(); if (K.quiet) K.quiet(false); this.el.classList.remove('on'); document.body.classList.remove('story-on'); },
  toggle() { if (this.open) this.close(); else this.show(); },
  shelf() {
    this.story = null; this.token++; K.hush();
    const read = new Set(Progress.get('stories', []));
    for (const b of this.el.querySelectorAll('.sb-cover')) b.classList.toggle('read', read.has(b.dataset.id));
    this.el.querySelector('.sb-shelf').hidden = false; this.el.querySelector('.sb-read').hidden = true; this.el.querySelector('.sb-stickers').hidden = true; this.el.querySelector('.sb-photos').hidden = true;
    this.el.querySelector('.sb-tabs').hidden = false; this.tab('stories');
  },
  tab(name) { for (const t of this.el.querySelectorAll('.sb-tabs button')) t.classList.toggle('on', t.dataset.tab === name); },
  // the photo album (version 80): the snapshot camera's last twelve, as polaroids; tap one to see it large
  photos() {
    this.story = null; this.token++; K.hush(); this.tab('photos');
    for (const k of ['.sb-shelf', '.sb-read', '.sb-stickers']) this.el.querySelector(k).hidden = true;
    const box = this.el.querySelector('.sb-photos'), list = Photos.all();
    box.innerHTML = list.length ? `<div class="sb-pols">${list.map((p, i) => `<button type="button" class="sb-pol" data-i="${i}" style="--r:${((i * 53) % 9) - 4}deg"><img alt="" src="${p.img}"><span>${p.where} · ${p.when}</span></button>`).join('')}</div><div class="sb-big" hidden><img alt=""><span></span></div>`
      : '<p class="sb-empty">No photos yet. Tap the camera button (📷 by the zoom buttons) to take one!</p>';
    const big = box.querySelector('.sb-big');
    for (const b of box.querySelectorAll('.sb-pol')) b.onclick = () => { const p = list[+b.dataset.i]; big.querySelector('img').src = p.img; big.querySelector('span').textContent = `${p.where} · ${p.when}`; big.hidden = false; K.sound('select'); };
    if (big) big.onclick = () => { big.hidden = true; };
    box.hidden = false;
  },
  // the sticker book (version 77): everything found, done and met, as stickers; grey question marks for the rest
  stickers() {
    this.story = null; this.token++; K.hush(); this.tab('stickers');
    this.el.querySelector('.sb-shelf').hidden = true; this.el.querySelector('.sb-read').hidden = true; this.el.querySelector('.sb-photos').hidden = true;
    const P = (k, f = []) => Progress.get(k, f), has = (list) => new Set(list);
    const explored = has(P('explored')), gems = has(P('gems')), done = has((P('quests', {}) || {}).done || []), met = has(P('met')), read = has(P('stories')), wished = has(P('wishesMet'));
    const sections = [
      ['Places explored', WORLD_MAP.spots.filter((x) => !x.soon).map((x) => [x.name, PLACE_EMOJI[x.id] || '📍', explored.has(x.id)])],
      ['Animal friends met', Object.entries(CRITTER_KINDS).map(([m, [n, e]]) => [n, e, met.has(m)])],
      ['Errands done', QUESTS.map((q) => [q.name, q.emoji, done.has(q.id)])],
      ['Treasure gems', TREASURES.map((t) => [t.id, '💎', gems.has(t.id), t.color])],
      ['Magic Mirror wishes', WISHES.map((w) => [w.key, w.emoji, wished.has(w.key)])],
      ['Stories read', STORIES.map((st) => [st.title, '📖', read.has(st.id)])],
      // (version 113) Moth's potions: ingredients found, potions brewed, and friends' wishes come true
      ['Potion ingredients found', INGREDIENTS.map((i) => [i.name, i.icon, has(P('ingFound')).has(i.id)])],
      ['Potions brewed', POTIONS.map((p) => [p.name, '🧪', has(P('potions')).has(p.id), p.color])],
      ['Wishes come true', FRIEND_WISHES.map((w) => [w.who, w.icon, has(P('wishGranted')).has(w.who)])],
      ['Outings', OUTINGS.map((o) => [o.id, o.icon, has(P('outingsDone')).has(o.id)])],   // (version 124)
      ['Favourite things', Object.entries(FAVOURITES).flatMap(([who, l]) => l.map(([v, e, n]) => [n, e, has(P('favourites')).has(who + ':' + v)]))],   // (version 125: tap a friend doing one)
    ];
    const all = sections.flatMap(([, l]) => l), got = all.filter((x) => x[2]).length;
    const box = this.el.querySelector('.sb-stickers');
    box.innerHTML = `<p class="sb-total">${got} of ${all.length} stickers${got === all.length ? ' — every single one! ★' : ''}</p>` + sections.map(([title, list]) =>
      `<section><h3>${title} <i>${list.filter((x) => x[2]).length} / ${list.length}</i></h3><div class="sb-stks">${list.map(([n, e, ok, col], i) =>
        `<span class="sb-stk${ok ? ' got' : ''}" title="${ok ? n : 'Not found yet'}" style="--r:${((i * 37) % 11) - 5}deg${col ? `;--g:#${col.toString(16).padStart(6, '0')}` : ''}"><b>${ok ? e : '?'}</b></span>`).join('')}</div></section>`).join('');
    box.hidden = false;
  },
  start(st) {
    this.story = st; this.page = 0; this.reading = true; this.el.classList.remove('paused');
    this.el.querySelector('.sb-shelf').hidden = true; this.el.querySelector('.sb-read').hidden = false;
    this.el.querySelector('.sb-title').textContent = st.title;
    this.el.querySelector('.sb-dots').innerHTML = st.pages.map(() => '<i></i>').join('');
    K.sound('whoosh'); this.render(); this.say();
  },
  render() {
    const st = this.story; if (!st) return;
    const page = st.pages[this.page];
    const t = this.el.querySelector('.sb-text'); t.classList.remove('in'); void t.offsetWidth;
    t.innerHTML = page.say.map((s) => (typeof s === 'string' ? esc(s) : `<q style="--q:${INK[s[0]] || '#2f6e66'}">${esc(s[1])}</q>`)).join(' ');
    t.classList.add('in');
    const img = this.el.querySelector('.sb-pic img'), src = pagePic(st, this.page);
    if (!img.src.endsWith(src)) { img.classList.remove('in'); void img.offsetWidth; img.src = src; img.classList.add('in'); }
    if (this.page + 1 < st.pages.length) new Image().src = pagePic(st, this.page + 1);   // the next picture, ready for the turn
    this.el.querySelectorAll('.sb-dots i').forEach((d, i) => d.classList.toggle('on', i === this.page));
    this.el.querySelector('.sb-prev').disabled = this.page === 0;
  },
  // read the page aloud, line by line (the storyteller's and the friends'); when it is done, turn to the next by itself
  say() {
    const st = this.story; if (!st || !this.reading) return;
    const my = ++this.token, lines = st.pages[this.page].say;
    const line = (i) => {
      if (my !== this.token || !this.open) return;
      if (i >= lines.length) { setTimeout(() => { if (my === this.token && this.reading) this.turn(1, true); }, 900); return; }
      const [who, text] = typeof lines[i] === 'string' ? ['narrator', lines[i]] : lines[i];
      K.read(who, text, () => setTimeout(() => line(i + 1), 120));
    };
    line(0);
  },
  turn(d, auto = false) {
    const st = this.story; if (!st) return;
    const n = this.page + d;
    if (n < 0) return;
    if (n >= st.pages.length) {   // the end: remember it, back to the shelf
      Progress.update('stories', (a) => [...new Set([...(a || []), st.id])], []);
      K.sound('chime'); this.shelf(); return;
    }
    if (!auto) { this.token++; K.hush(); }
    this.page = n; K.sound('select'); this.render(); this.say();
  },
};

export { Storybook };
