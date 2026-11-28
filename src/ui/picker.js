// The pickers (version 93): two big picture sheets that keep the screen tidy.
//  - Friends: every friend as a card (face, name, what they are doing and where, a pin if they are staying put), the
//    castle seven first and then the village folk, with Everyone and Everyone home underneath. Tap a card to pick that
//    friend (the camera goes to them and their card shows, with Home, Tidy up and Wardrobe).
//  - Places: every place you can visit as a card, grouped as on the world map (at the castle, in the village, further
//    away), with the faces of the friends who are there. Tap one to go.
// The bottom tray keeps just the castle seven's faces and a Friends button; the long column of place buttons became one
// Places button.
// main.js calls Pickers.init(kit): { AGENTS, FRIENDS(), face(agent), status(agent) -> { icon, text }, stay(agent),
// pick(agent), pickAll(), everyoneHome(), places() -> [{ id, label, icon, group }], here() -> place id, go(id),
// whereIs(agent) -> place id, sound(name), started(), onTick(fn) }.
let K = null;

const sheet = (id, title) => {
  const el = document.createElement('div'); el.id = id; el.className = 'pk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="pk-sheet"><h2 class="pk-title">${title}</h2><button class="pk-x" type="button" aria-label="Close">✕</button><div class="pk-body"></div><div class="pk-foot"></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el) Pickers.close(); });
  el.querySelector('.pk-x').onclick = () => Pickers.close();
  return el;
};

const Pickers = {
  openId: null, els: {}, statusT: 0,
  init(kit) {
    K = kit;
    this.els.friends = sheet('pk-friends', 'Who shall we play with?'); this.els.places = sheet('pk-places', 'Where shall we go?');
    K.onTick((t, dt) => {
      if (this.openId !== 'friends') return;
      this.statusT -= dt; if (this.statusT <= 0) { this.statusT = 0.5; this.refreshFriends(); }
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.openId) { e.stopPropagation(); this.close(); } }, true);
  },
  get open() { return !!this.openId; },
  toggle(id) { if (this.openId === id) this.close(); else this.show(id); },
  show(id) {
    if (!K.started()) return;
    if (this.openId) this.els[this.openId].classList.remove('on');
    this.openId = id; const el = this.els[id];
    // (built the first time each opens: the friends are not all there yet when the game starts)
    if (id === 'friends') { if (!this.cards) this.buildFriends(); this.refreshFriends(); } else { if (!this.placeCards) this.buildPlaces(); this.refreshPlaces(); }
    el.classList.add('on'); K.sound('whoosh');
    document.getElementById(id === 'friends' ? 'friend-pick' : 'placesBtn')?.setAttribute('aria-expanded', 'true');
  },
  close() {
    if (!this.openId) return;
    const id = this.openId; this.els[id].classList.remove('on'); this.openId = null; K.sound('select');
    document.getElementById(id === 'friends' ? 'friend-pick' : 'placesBtn')?.setAttribute('aria-expanded', 'false');
  },

  // ---- friends ----
  buildFriends() {
    const el = this.els.friends, body = el.querySelector('.pk-body');
    const groups = [['Castle friends', K.FRIENDS()], ['Village friends', K.AGENTS.filter((a) => a.def.tier)]];
    this.cards = new Map();
    for (const [title, who] of groups) {
      if (!who.length) continue;
      const sec = document.createElement('section'); sec.innerHTML = `<h3>${title}</h3><div class="pk-grid"></div>`; body.appendChild(sec);
      for (const a of who) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pk-card pk-friend';
        b.style.setProperty('--c1', a.def.color); b.style.setProperty('--c2', a.def.c2);
        b.setAttribute('aria-label', a.def.name);
        b.innerHTML = `<span class="pk-medal"><img alt=""></span><span class="pk-nm">${a.def.name.replace(/^The /, '')}</span><span class="pk-doing"></span><span class="pk-pin" title="Staying here until you send them home">📌</span>`;
        b.onclick = () => { this.close(); K.pick(a); };
        sec.querySelector('.pk-grid').appendChild(b); this.cards.set(a, b);
      }
    }
    const foot = el.querySelector('.pk-foot');
    const btn = (cls, html, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pk-big ' + cls; b.innerHTML = html; b.onclick = fn; foot.appendChild(b); };
    btn('pk-all', '✨ Everyone', () => { this.close(); K.pickAll(); });
    btn('pk-home', '🏠 Everyone home', () => { this.close(); K.everyoneHome(); });
  },
  refreshFriends() {
    for (const [a, b] of this.cards) {
      const img = b.querySelector('img'), f = K.face(a); if (f && img.getAttribute('src') !== f) img.src = f;
      const s = K.status(a), html = `${s.icon || ''}<span>${s.text}</span>`, d = b.querySelector('.pk-doing');
      if (d.dataset.h !== html) { d.dataset.h = html; d.innerHTML = html; }
      b.classList.toggle('stay', !!K.stay(a));
      b.classList.toggle('sel', !!a.selected);
    }
  },

  // ---- places ----
  buildPlaces() {
    const el = this.els.places;
    this.placeCards = new Map();
    const body = el.querySelector('.pk-body'), list = K.places(), groups = [];
    for (const p of list) { let g = groups.find((x) => x.title === p.group); if (!g) groups.push(g = { title: p.group, items: [] }); g.items.push(p); }
    for (const g of groups) {
      const sec = document.createElement('section'); sec.innerHTML = `<h3>${g.title}</h3><div class="pk-grid"></div>`; body.appendChild(sec);
      for (const p of g.items) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pk-card pk-place';
        b.setAttribute('aria-label', 'Go to ' + p.label);
        b.innerHTML = `<span class="pk-icon">${p.icon}</span><span class="pk-nm">${p.label}</span><span class="pk-here">You are here</span><span class="pk-faces"></span>`;
        b.onclick = () => { this.close(); if (K.here() !== p.id) K.go(p.id); };
        sec.querySelector('.pk-grid').appendChild(b); this.placeCards.set(p.id, b);
      }
    }
  },
  refreshPlaces() {
    const here = K.here(), by = new Map();
    for (const a of K.AGENTS) { const id = K.whereIs(a); if (!by.has(id)) by.set(id, []); by.get(id).push(a); }
    for (const [id, b] of this.placeCards) {
      b.classList.toggle('here', id === here);
      const box = b.querySelector('.pk-faces'), who = by.get(id) || [];
      box.innerHTML = who.slice(0, 6).map((a) => `<img alt="" title="${a.def.name}" src="${K.face(a)}" style="--c1:${a.def.color}">`).join('') + (who.length > 6 ? `<span>+${who.length - 6}</span>` : '');
    }
  },
};

export { Pickers };
