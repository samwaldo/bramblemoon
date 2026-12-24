// Moth's potions (version 109, Moth's since version 111: Sam's own cast leads new work; docs/roadmap.md, "the loop that ties the map together"). Ingredients sparkle in places
// all over the kingdom (src/content/potions.js): a glowing mushroom in the forest, a frost crystal in the Ice Kingdom, a
// pearl in Mermaid Lagoon, a rainbow drop on Unicorn Island, honey in the kitchen garden, a golden apple in the orchard
// and star dust in the Dream Room. Tap one and it flies into your satchel (the little counter under the gems); it grows
// back a while later. In the Witch's Tower, tap the cauldron: drop in two ingredients and it brews a potion that does
// something to the world (snow, rainbows, falling stars, flowers, bubbles, sparkling friends, Mochi as a dragon) and
// goes in Moth's spell book. Moth has a word for it if she is in the tower. A mix that isn't a recipe makes a funny puff of smoke. Nothing is ever lost.
// main.js calls Potions.init(kit) once the world is built:
//   { PLACES, addProp, onTick, FX, narrate(text), say(friendId, text), AGENTS, setRainbow(key, secs), Weather, View, Cam,
//     toScreen(v), viewOf(x, z), kind(agent) }
// Wishes (version 112): one of Sam's own cast at a time wishes for something a potion does (WISHES in
// src/content/potions.js). A thought bubble with the potion's picture floats over them; tap them and they say their wish
// and the storyteller says what the potion needs (main.js asks Potions.hello(agent) when a friend is tapped). Brew that
// potion and the wish comes true: they thank you in their own voice and a heart goes in the kindness jar. A new wish comes
// along a little later, someone else's.
import * as THREE from 'three';
import { INGREDIENTS, POTIONS, WISHES, recipeFor } from '../content/potions.js';
import { POTION_LINES } from '../content/lines.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GROW_BACK = 150;   // seconds before a picked ingredient sparkles again
const MAX_EACH = 3;

const Potions = {
  spots: [], el: null, panel: null, slots: [], effects: { snow: 0, starfall: 0, bloom: 0, bubbles: 0, glow: 0, dragon: 0 },
  satchel() { return Progress.get('satchel', {}); },
  book() { return new Set(Progress.get('potions', [])); },
  count() { const s = this.satchel(); return Object.values(s).reduce((a, b) => a + b, 0); },
  dragonOn() { return this.effects.dragon > 0; },
  // ---- wishes (version 112; own save key since v144 so it never collides with the Magic Mirror's 'wish') ----
  wish() {
    let w = Progress.get('potionWish', null);
    if (!w) {
      const legacy = Progress.get('wish', null);
      if (typeof legacy === 'string' && WISHES.some((x) => x.who === legacy)) { w = legacy; Progress.set('potionWish', w, { quiet: true }); Progress.set('wish', {}, { quiet: true }); }
    }
    return (w && WISHES.find((x) => x.who === w)) || null;
  },
  newWish() {
    const last = Progress.get('potionWish', null), ready = WISHES.filter((w) => w.who !== last && K.AGENTS.some((a) => a.id === w.who));
    if (ready.length) Progress.set('potionWish', pick(ready).who, { quiet: true });
  },
  hello(a) {
    const w = this.wish(); if (!w || a.id !== w.who) return false;
    const L = POTION_LINES.wish[w.who]; K.say(w.who, pick(L.ask)); K.narrate(POTION_LINES.recipe[w.potion]);
    return true;
  },
  grant(potId) {
    const w = this.wish(); if (!w || w.potion !== potId) return;
    Progress.set('potionWish', null); this.wishWait = 75;
    Progress.update('wishGranted', (o) => [...new Set([...(o || []), w.who])], []);   // (for the sticker book: version 113)
    const a = K.AGENTS.find((x) => x.id === w.who);
    setTimeout(() => { K.narrate(POTION_LINES.granted[0]); K.say(w.who, pick(POTION_LINES.wish[w.who].thanks)); if (a) { K.FX.burst('heart', a.root.position.clone().add(V3(0, 1.6, 0)), 8); if (K.kind) K.kind(a); } }, 4200);
  },
  init(kit) {
    K = kit;
    const shard = new THREE.IcosahedronGeometry(0.26, 0), beamGeo = new THREE.CylinderGeometry(0.12, 0.5, 3.2, 14, 1, true); beamGeo.translate(0, 1.6, 0);
    for (const ing of INGREDIENTS) {
      const pl = K.PLACES[ing.place]; if (!pl || !pl.group) continue;
      const own = ing.place !== 'castle' && !pl.joined, x = ing.at[0] + (own ? pl.x : 0);
      const g = new THREE.Group(); g.position.set(x, ing.at[1], ing.at[2]); g.userData.keep = true; g.userData.noAO = true; pl.group.add(g);
      const mat = new THREE.MeshStandardMaterial({ color: ing.color, emissive: ing.color, emissiveIntensity: 0.7, roughness: 0.3, flatShading: true });
      const core = new THREE.Mesh(shard, mat); core.position.y = 0.55; g.add(core);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 4, 20), new THREE.MeshBasicMaterial({ color: ing.color, transparent: true, opacity: 0.7, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: ing.color, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); g.add(beam);   // (a soft beam of light, so it can be spotted from afar)
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.45; g.add(hit);
      const rec = { ing, g, core, ring, beam, wait: 0, ph: Math.random() * 6 };
      K.addProp(g, 'ingredient:' + ing.id, () => this.collect(rec));
      this.spots.push(rec);
    }
    K.onTick((t, dt) => this.tick(t, dt));
    this.buildChip(); this.buildPanel();
    this.bubble = document.createElement('div'); this.bubble.className = 'quest-badge wish-badge'; this.bubble.setAttribute('aria-hidden', 'true'); (document.getElementById('overlay') || document.body).appendChild(this.bubble);
    if (!this.wish()) this.newWish();
  },
  tick(t, dt) {
    for (const r of this.spots) {
      if (r.wait > 0) { r.wait -= dt; if (r.wait <= 0) r.g.visible = true; continue; }
      r.core.rotation.y += dt * 1.4; r.core.position.y = 0.55 + Math.sin(t * 2.2 + r.ph) * 0.1; r.beam.material.opacity = 0.2 + Math.sin(t * 1.6 + r.ph) * 0.08; r.ring.scale.setScalar(1 + Math.sin(t * 3 + r.ph) * 0.12);
      if (Math.random() < dt * 3) K.FX.burst('sparkle', r.g.position.clone().add(V3(0, 0.7, 0)), 2, { color: r.ing.color });
    }
    // the wish bubble over whoever is wishing, and a new wish a while after one comes true
    if (this.wishWait > 0) { this.wishWait -= dt; if (this.wishWait <= 0) this.newWish(); }
    else if ((this.wishCheck = (this.wishCheck || 0) - dt) < 0) { this.wishCheck = 5; if (!this.wish()) this.wishWait = 20; }   // (no wish yet, as on a first visit: one comes along shortly)
    { const w = this.wish(), a = w && K.AGENTS.find((x) => x.id === w.who), el = this.bubble;
      const show = !!a && K.viewOf(a.root.position.x, a.root.position.z) === K.View.place; el.classList.toggle('show', show);
      if (show) { el.textContent = w.icon; const p = a.root.position.clone(); p.y += (a.pose && a.pose.lie > 0.5 ? 1.0 : a.rig.height * a.root.scale.y) + 0.55; const [x, y] = K.toScreen(p); el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`; } }
    // the potions' effects, while they last (out where the camera looks)
    const E = this.effects, c = K.Cam.goal;
    for (const k in E) if (E[k] > 0) E[k] = Math.max(0, E[k] - dt);
    if (E.starfall > 0 && Math.random() < dt * 2.6) K.FX.shootingStar(V3(c.x + (Math.random() - 0.5) * 20, 0, c.z + (Math.random() - 0.5) * 16));
    if (E.bloom > 0 && Math.random() < dt * 9) { const p = V3(c.x + (Math.random() - 0.5) * 22, 0.3, c.z + (Math.random() - 0.5) * 16); K.FX.burst('heart', p, 2, { color: pick([0xff9fc4, 0xffe27a, 0xc8a8ff, 0xffffff]) }); K.FX.burst('sparkle', p, 4, { color: pick([0xff9fc4, 0xffe27a]) }); }
    if (E.bubbles > 0 && Math.random() < dt * 14) K.FX.emit('bubble', V3(c.x + (Math.random() - 0.5) * 22, 0.2, c.z + (Math.random() - 0.5) * 16), { color: pick([0x9fe8ff, 0xffc8ec, 0xfff2b0]) });
    if (E.glow > 0 && Math.random() < dt * 6) { const a = pick(K.AGENTS); if (a && a.root.visible) K.FX.burst('sparkle', a.root.position.clone().add(V3(0, 1.0, 0)), 3, { color: a.def ? new THREE.Color(a.def.color).getHex() : 0xffffff }); }
  },
  collect(r) {
    if (!r.g.visible || r.wait > 0) return;
    const s = this.satchel(); if ((s[r.ing.id] || 0) >= MAX_EACH) { K.narrate(POTION_LINES.found[r.ing.id]); return; }
    const first = this.count() === 0 && this.book().size === 0;
    Progress.update('satchel', (o) => ({ ...(o || {}), [r.ing.id]: Math.min(MAX_EACH, ((o || {})[r.ing.id] || 0) + 1) }), {});
    r.g.visible = false; r.wait = GROW_BACK;
    Progress.update('ingFound', (o) => [...new Set([...(o || []), r.ing.id])], []);   // (for the sticker book: version 113)
    const p = r.g.position.clone().add(V3(0, 0.6, 0));
    K.FX.burst('star', p, 18, { color: r.ing.color }); K.FX.burst('sparkle', p, 14); AudioSys.chime && AudioSys.chime(2);
    K.narrate(POTION_LINES.found[r.ing.id]); if (first) K.narrate(POTION_LINES.first[0]);   // (each line on its own, so each plays its recording)
    this.showCount(true);
  },
  // the satchel: a little counter under the gems; tapped, the storyteller says where something can be found
  buildChip() {
    const el = this.el = document.createElement('button'); el.id = 'satchel'; el.type = 'button'; el.title = 'Potion ingredients: tap for a hint';
    el.innerHTML = '<span class="sat-ico">🧪</span><span class="sat-n"></span>';
    el.onclick = () => { AudioSys.select && AudioSys.select(); const s = this.satchel(), want = INGREDIENTS.filter((i) => !s[i.id]); const i = pick(want.length ? want : INGREDIENTS); K.narrate(POTION_LINES.where[i.id]); };
    el.hidden = true; document.body.appendChild(el); this.showCount();
  },
  showCount(pop = false) {
    if (!this.el) return;
    this.el.querySelector('.sat-n').textContent = `${this.count()} · ${this.book().size}/${POTIONS.length}`;
    if (pop) { this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop'); }
  },
  // the cauldron: drop in two ingredients and it brews
  buildPanel() {
    const p = this.panel = document.createElement('div'); p.id = 'cauldron'; p.hidden = true;
    p.innerHTML = `<div class="cd-card" role="dialog" aria-label="Moth's cauldron"><button class="cd-x" type="button" aria-label="Close">✕</button>
      <h2>Moth's Cauldron</h2><p class="cd-say">Drop in two ingredients!</p>
      <div class="cd-pot"><span class="cd-slot"></span><span class="cd-plus">+</span><span class="cd-slot"></span></div>
      <div class="cd-shelf"></div><h3>Moth's spell book</h3><div class="cd-book"></div></div>`;
    p.querySelector('.cd-x').onclick = () => this.close();
    p.addEventListener('pointerdown', (e) => { if (e.target === p) this.close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !p.hidden) { e.stopPropagation(); this.close(); } }, true);
    document.body.appendChild(p);
  },
  open() {
    if (this.count() === 0) { K.narrate(pick(POTION_LINES.empty)); return false; }
    this.slots = []; this.render(); this.panel.hidden = false; AudioSys.select && AudioSys.select(); return true;
  },
  close() { this.panel.hidden = true; this.slots = []; },
  render() {
    const s = this.satchel(), P = this.panel, used = (id) => this.slots.filter((x) => x === id).length;
    P.querySelectorAll('.cd-slot').forEach((el, i) => { const id = this.slots[i], ing = INGREDIENTS.find((x) => x.id === id); el.textContent = ing ? ing.icon : ''; el.classList.toggle('full', !!ing); el.onclick = () => { if (id) { this.slots.splice(i, 1); this.render(); } }; });
    const shelf = P.querySelector('.cd-shelf'); shelf.innerHTML = '';
    for (const ing of INGREDIENTS) {
      const n = (s[ing.id] || 0) - used(ing.id), b = document.createElement('button'); b.type = 'button'; b.className = 'cd-ing'; b.disabled = n <= 0;
      b.innerHTML = `<span class="cd-i">${ing.icon}</span><span class="cd-n">${Math.max(0, n)}</span>`; b.title = ing.name;
      b.onclick = () => { if (n <= 0 || this.slots.length >= 2) return; this.slots.push(ing.id); AudioSys.pop && AudioSys.pop(); this.render(); if (this.slots.length === 2) setTimeout(() => this.brew(), 700); };
      shelf.appendChild(b);
    }
    const book = P.querySelector('.cd-book'), known = this.book(); book.innerHTML = '';
    for (const pot of POTIONS) {
      const d = document.createElement('div'), k = known.has(pot.id), a = INGREDIENTS.find((x) => x.id === pot.needs[0]), b2 = INGREDIENTS.find((x) => x.id === pot.needs[1]);
      d.className = 'cd-rec' + (k ? ' known' : ''); d.style.setProperty('--c', '#' + new THREE.Color(pot.color).getHexString());
      d.innerHTML = k ? `<b>${pot.name}</b><span>${a.icon} + ${b2.icon}</span>` : `<b>?</b><span>${a.icon} + ?</span>`;
      book.appendChild(d);
    }
  },
  brew() {
    if (this.slots.length < 2) return;
    const [a, b] = this.slots, pot = a !== b ? recipeFor(a, b) : null;
    Progress.update('satchel', (o) => { const n = { ...(o || {}) }; for (const id of [a, b]) n[id] = Math.max(0, (n[id] || 0) - 1); return n; }, {});
    this.close(); this.showCount(true);
    const tw = K.PLACES.tower, at = V3((tw && tw.x || 0) + 0.3, 1.3, 0);
    if (!pot) { K.FX.burst('puff', at, 30, { color: pick([0x9fe08a, 0xc8a8ff, 0xffb86b]) }); AudioSys.poof && AudioSys.poof(); K.narrate(pick(POTION_LINES.fizzle)); const m = K.AGENTS.find((x) => x.id === 'moth'); if (m && m.room === 'tower') setTimeout(() => K.say('moth', pick(POTION_LINES.mothFizzle)), 2600); return; }
    const isNew = !this.book().has(pot.id);
    this.grant(pot.id);
    Progress.update('potions', (o) => [...new Set([...(o || []), pot.id])], []);
    K.FX.burst('puff', at, 30, { color: pot.color }); K.FX.burst('star', at.clone().add(V3(0, 0.5, 0)), 30, { color: pot.color }); K.FX.burst('sparkle', at, 30, { color: pot.color });
    AudioSys.magic && AudioSys.magic(); AudioSys.chime && AudioSys.chime(3);
    K.narrate(POTION_LINES.made[pot.id]); if (isNew) K.narrate(POTION_LINES.book[0]);
    const moth = K.AGENTS.find((x) => x.id === 'moth'); if (moth && moth.room === 'tower') setTimeout(() => K.say('moth', pick(POTION_LINES.moth)), 2600);
    this.showCount(true);
    // the potion works on the world: back down to the castle to see it
    const E = this.effects;
    if (pot.effect === 'snow') K.Weather.potionSnow = 120;
    if (pot.effect === 'rainbow') { K.setRainbow('meadow', 90); K.setRainbow('throne', 30); }
    if (pot.effect in E) E[pot.effect] = { starfall: 35, bloom: 25, bubbles: 45, glow: 60, dragon: 70 }[pot.effect] || 0;
    setTimeout(() => { if (K.View.place === 'tower') K.View.go('castle'); }, 3200);
  },
};

export { Potions };
