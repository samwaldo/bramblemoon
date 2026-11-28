// Bedtime stories (version 71): the book button in the top bar opens a shelf of picture books (src/content/stories.js).
// Pick one and it opens on its painted picture with the first page beneath; the storyteller reads each page aloud and
// turns to the next by itself (or turn the pages with the arrows, or tap the picture to pause). After "The end" the shelf
// comes back. Stories read are remembered in the one save ('stories'), and get a little star on the shelf.
// This module never imports main.js; what it needs comes through init(kit):
//   { read(text, onEnd) (the storyteller reads a line, calling onEnd when done), hush() (stop reading), sound(name),
//     started() }
import { STORIES } from '../content/stories.js';
import { Progress } from '../engine/progress.js';

let K = null;
const Storybook = {
  el: null, open: false, story: null, page: 0, reading: false, token: 0,
  init(kit) {
    K = kit;
    const el = this.el = document.createElement('div'); el.id = 'storybook'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Bedtime stories');
    el.innerHTML = `<div class="sb-book"><button type="button" class="sb-x" aria-label="Close the book">✕</button>
      <div class="sb-shelf"><h2>Bedtime stories</h2><div class="sb-covers"></div></div>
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
  show() { if (!K.started()) return; this.open = true; this.shelf(); this.el.classList.add('on'); document.body.classList.add('story-on'); K.sound('select'); },
  close() { if (!this.open) return; this.open = false; this.token++; this.reading = false; K.hush(); this.el.classList.remove('on'); document.body.classList.remove('story-on'); },
  toggle() { if (this.open) this.close(); else this.show(); },
  shelf() {
    this.story = null; this.token++; K.hush();
    const read = new Set(Progress.get('stories', []));
    for (const b of this.el.querySelectorAll('.sb-cover')) b.classList.toggle('read', read.has(b.dataset.id));
    this.el.querySelector('.sb-shelf').hidden = false; this.el.querySelector('.sb-read').hidden = true;
  },
  start(st) {
    this.story = st; this.page = 0; this.reading = true; this.el.classList.remove('paused');
    this.el.querySelector('.sb-shelf').hidden = true; this.el.querySelector('.sb-read').hidden = false;
    this.el.querySelector('.sb-pic img').src = `assets/stories/${st.id}.webp`;
    this.el.querySelector('.sb-title').textContent = st.title;
    this.el.querySelector('.sb-dots').innerHTML = st.pages.map(() => '<i></i>').join('');
    K.sound('whoosh'); this.render(); this.say();
  },
  render() {
    const st = this.story; if (!st) return;
    const t = this.el.querySelector('.sb-text'); t.classList.remove('in'); void t.offsetWidth; t.textContent = st.pages[this.page]; t.classList.add('in');
    this.el.querySelectorAll('.sb-dots i').forEach((d, i) => d.classList.toggle('on', i === this.page));
    this.el.querySelector('.sb-prev').disabled = this.page === 0;
  },
  // read the page aloud; when it is done, turn to the next by itself
  say() {
    const st = this.story; if (!st || !this.reading) return;
    const my = ++this.token, page = this.page;
    K.read(st.pages[page], () => { if (my !== this.token || !this.open) return; setTimeout(() => { if (my === this.token && this.reading) this.turn(1, true); }, 900); });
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
