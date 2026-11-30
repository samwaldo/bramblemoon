// The Places sheet (version 93): every place you can visit as a picture card, grouped as on the world map (at the castle,
// in the village, further away), with the faces of the friends who are there; tap one to go. It replaced a column of a
// dozen place buttons by the camera with one Places button. (Version 93 had a Friends sheet here too; version 94 put
// every friend in the bar at the bottom instead.)
// main.js calls Pickers.init(kit): { AGENTS, face(agent), places() -> [{ id, label, icon, group }], here() -> place id,
// go(id), whereIs(agent) -> place id, sound(name), started(), send(id) -> true when picked friends were sent there
// (version 124), wants(id) -> the friend who wants an outing there }.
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
  openId: null, els: {},
  init(kit) {
    K = kit;
    this.els.places = sheet('pk-places', 'Where shall we go?');
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.openId) { e.stopPropagation(); this.close(); } }, true);
  },
  get open() { return !!this.openId; },
  toggle(id) { if (this.openId === id) this.close(); else this.show(id); },
  show(id) {
    if (!K.started()) return;
    if (this.openId) this.els[this.openId].classList.remove('on');
    this.openId = id; const el = this.els[id];
    // (built the first time it opens, once every friend is there)
    if (!this.placeCards) this.buildPlaces(); this.refreshPlaces();
    el.classList.add('on'); K.sound('whoosh');
    document.getElementById('placesBtn')?.setAttribute('aria-expanded', 'true');
  },
  close() {
    if (!this.openId) return;
    const id = this.openId; this.els[id].classList.remove('on'); this.openId = null; K.sound('select');
    document.getElementById('placesBtn')?.setAttribute('aria-expanded', 'false');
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
        b.innerHTML = `<span class="pk-icon">${p.icon}</span><span class="pk-nm">${p.label}</span><span class="pk-here">You are here</span><span class="pk-faces"></span><span class="pk-want"></span>`;
        b.onclick = () => { this.close(); if (K.send && K.send(p.id)) return; if (K.here() !== p.id) K.go(p.id); };   // (version 124: with friends picked, they go there too)
        sec.querySelector('.pk-grid').appendChild(b); this.placeCards.set(p.id, b);
      }
    }
  },
  refreshPlaces() {
    const here = K.here(), by = new Map();
    for (const a of K.AGENTS) { const id = K.whereIs(a); if (!by.has(id)) by.set(id, []); by.get(id).push(a); }
    for (const [id, b] of this.placeCards) {
      b.classList.toggle('here', id === here);
      const w = K.wants && K.wants(id); b.classList.toggle('wanted', !!w); b.querySelector('.pk-want').innerHTML = w ? `<img alt="" src="${K.face(w)}">🗺️` : '';   // (version 124: someone wants an outing there)
      const box = b.querySelector('.pk-faces'), who = by.get(id) || [];
      box.innerHTML = who.slice(0, 6).map((a) => `<img alt="" title="${a.def.name}" src="${K.face(a)}" style="--c1:${a.def.color}">`).join('') + (who.length > 6 ? `<span>+${who.length - 6}</span>` : '');
    }
  },
};

export { Pickers };
