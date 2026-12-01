// The little errands (version 63; asked of you, the player, since version 116). Sam: "I want characters to actually
// request that you come talk to them, then you receive the quest, e.g. the duck, then you go get it and give it to them."
// Now and then a friend has lost something (src/content/quests.js) and wants to talk to you: a 💬 goes up over them (and
// on their face in the bar), and the badge under the gem counter says so. Tap them and they ask for help: the lost thing
// is then somewhere in the world, glinting, and a ❓ hangs over them. Tap it and it goes in your pocket (the badge shows
// it). Tap its owner again and you hand it over: thank you, hearts and a style star, and a present for the wardrobe
// (`reward`) on a card. Help all seven castle friends and the heart locket appears too. One errand at a time; the next a
// little while after. Everything is kept in the one save (src/engine/progress.js, key 'quests': { offer, active,
// pocket, done }), so a thing in your pocket is still there next time.
// main.js calls Quests.init(kit) once the world is built:
//   { PLACES, AGENTS, addProp, onTick, FX, say(agent, text), narrate(text), toScreen(v), viewOf(x, z), View, greet(agent),
//     walkTo(agent, point), play(agent), wear(agent, sparkle key), wardrobe(), face(agent), scene, playing() }
// and asks Quests.hello(agent) first whenever a friend is tapped (true: the errand answered, so no hello), and
// Quests.hitAt(x, y) before anything else when the screen is tapped (the lost thing comes first).
import * as THREE from 'three';
import { QUESTS } from '../content/quests.js';
import { QUEST_LINES } from '../content/lines.js';
import { sourcedProp } from '../engine/assets.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';
import { SPARKLES } from '../content/wardrobe.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const _v = new THREE.Vector3();
const asleep = (a) => a.mode === 'act' && (a.verb === 'sleep' || a.verb === 'nap');
// how a friend is named on the badge and the present card
const label = (a) => (a ? (a.def.tier ? a.def.name.replace(/^The /, 'the ') : a.def.short) : 'a friend');
const Label = (a) => { const t = label(a); return t[0].toUpperCase() + t.slice(1); };
// a friend's own way of saying things in an errand (QUEST_LINES.helper, by id), or the shared ones
const helperLine = (a, key) => pick(((QUEST_LINES.helper[a.id] || {})[key]) || QUEST_LINES.helper.any[key]);

const Quests = {
  items: {}, badge: null, badge2: null, chip: null, offerT: 30, fly: null, gift: null,
  state() { return { offer: null, active: null, pocket: false, done: [], ...Progress.get('quests', {}) }; },
  put(s) { Progress.set('quests', s); this.show(); },
  quest(id) { return QUESTS.find((q) => q.id === id) || null; },
  agent(id) { return K.AGENTS.find((a) => a.id === id) || null; },
  helper() { return this.agent(this.state().helper); },
  roundOf(q) { return q.round || 1; },
  roundDone(n) { const d = this.state().done; return QUESTS.filter((q) => this.roundOf(q) === n).every((q) => d.includes(q.id)); },
  get complete() { return this.roundDone(1); },   // (the first seven: the locket)
  get allDone() { return QUESTS.every((q) => this.state().done.includes(q.id)); },
  init(kit) {
    K = kit;
    for (const q of QUESTS) {
      const pl = K.PLACES[q.place]; if (!pl || !pl.group) continue;
      const g = sourcedProp(q.model, q.height); if (!g) continue;
      const own = q.place !== 'castle' && !pl.joined;
      g.position.set(q.at[0] + (own ? pl.x : 0), q.at[1], q.at[2]); g.rotation.y = q.ry || 0; g.visible = false; g.userData.noAO = true;
      g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.3; g.add(hit);
      pl.group.add(g);
      const rec = { q, g, base: g.position.clone(), home: pl.group, phase: Math.random() * 6 };
      K.addProp(g, 'lost:' + q.id, () => this.find(rec));
      this.items[q.id] = rec;
    }
    this.buildUI();
    const s = this.state();
    if (s.active && !this.items[s.active]) s.active = null;   // (a lost thing whose place is gone)
    this.put(s);
    K.onTick((t, dt) => this.update(t, dt));
  },
  // a friend was tapped
  hello(a) {
    const s = this.state(), act = this.quest(s.active), off = this.quest(s.offer);
    if (off && off.giver === a.id) { this.accept(a, off); return true; }
    if (act && act.giver === a.id) {
      if (s.pocket) { this.handOver(a); return true; }
      K.say(a, pick(QUEST_LINES[act.id].again)); K.greet(a); setTimeout(() => K.narrate(QUEST_LINES[act.id].hint), 900); return true;
    }
    return false;
  },
  // they ask you for help: the lost thing appears, glinting, somewhere in the world
  accept(a, q) {
    const s = this.state(); s.active = q.id; s.offer = null; s.pocket = false; this.put(s);
    K.say(a, pick(QUEST_LINES[q.id].ask)); K.greet(a); AudioSys.chime && AudioSys.chime(2);
    setTimeout(() => { if (this.state().active === q.id) K.narrate(QUEST_LINES[q.id].hint); }, 1200);
    this.pop();
  },
  // the screen was tapped: on the lost thing (a generous circle round it, so a friend or the fountain beside it doesn't
  // take the tap)? Then it is handled like a thing to play with that sends nobody anywhere
  hitAt(x, y) {
    const s = this.state(), rec = s.active && !s.pocket && this.items[s.active];
    if (!rec || !rec.g.visible || K.viewOf(rec.g.position.x, rec.g.position.z) !== K.View.place) return null;
    const [sx, sy, sz] = K.toScreen(rec.g.position.clone().add(_v.set(0, rec.q.height * 0.5, 0)));
    if (sz > 1 || Math.hypot(sx - x, sy - y) > 48) return null;
    return { onClick: () => this.find(rec), noSend: true };
  },
  // the lost thing is tapped: into your pocket it goes
  find(rec) {
    const s = this.state(); if (s.active !== rec.q.id || s.pocket || this.fly) return;
    const p = rec.g.position.clone().add(_v.set(0, 0.5, 0));
    K.FX.burst('star', p, 14, { color: 0xffe39a }); K.FX.burst('sparkle', p, 12); AudioSys.chime && AudioSys.chime(1);
    rec.g.visible = false; s.pocket = true; this.put(s); this.pop();
    K.narrate(QUEST_LINES[rec.q.id].bring || QUEST_LINES.carry);
  },
  near(a, p, d) { return K.viewOf(a.root.position.x, a.root.position.z) === K.viewOf(p.x, p.z) && Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z) < d; },
  // you tap its owner with it in your pocket: it hops out of the air into their hands
  handOver(a) {
    const s = this.state(), rec = this.items[s.active]; if (!rec || this.fly) return;
    const from = a.root.position.clone().add(_v.set(0, a.rig.height * a.root.scale.y + 2.2, 0));
    if (rec.home) rec.home.remove(rec.g); K.scene.add(rec.g); rec.g.position.copy(from); rec.g.visible = true;
    this.fly = { rec, a, from, t: 0, home: true };
  },
  // done: its owner says thank you, and gives you a present
  complete(rec) {
    const s = this.state(); s.active = null; s.pocket = false; s.done = [...new Set([...s.done, rec.q.id])]; this.put(s);
    Progress.update('wish', (w) => ({ ...(w || {}), stars: ((w && w.stars) || 0) + (rec.q.stars || 1) }), {});   // (style stars, shared with the Magic Mirror)
    this.offerT = rnd(40, 75);
    const a = this.agent(rec.q.giver);
    rec.g.visible = false; if (rec.home) { K.scene.remove(rec.g); rec.home.add(rec.g); } rec.g.position.copy(rec.base); rec.g.scale.setScalar(1);
    if (a) { K.FX.burst('heart', a.root.position.clone().add(_v.set(0, a.rig.height * a.root.scale.y + 0.3, 0)), 8); K.greet(a); K.say(a, pick(QUEST_LINES[rec.q.id].thanks)); }
    AudioSys.chime && AudioSys.chime(3);
    this.pop();
    const L = QUEST_LINES[rec.q.id], sp = rec.q.reward && SPARKLES.find((x) => x.key === rec.q.reward);
    const wearer = this.agent('clementine');
    if (sp) setTimeout(() => { if (L.gift) { if (a) K.say(a, L.gift); else K.narrate(L.gift); } this.offerGift(sp, a, wearer); }, 3200);
    const r = this.roundOf(rec.q);
    if (this.roundDone(r)) setTimeout(() => { K.narrate(pick(r === 1 ? QUEST_LINES.all : QUEST_LINES.all2)); this.hearts = 6; }, sp ? 9000 : 4500);
  },
  // the present: a card with the new sparkly thing, to say thank you for, and to put on (or try in the wardrobe)
  offerGift(sp, a, h) {
    const el = this.gift; if (!el) return;
    el.querySelector('.gf-ico').textContent = sp.emoji;
    el.querySelector('.gf-from').textContent = `A present from ${label(a)}!`;
    el.querySelector('.gf-name').textContent = sp.name;
    const wear = el.querySelector('.gf-wear'), canWear = !!(h && h.rig && h.rig.setAccessory);
    wear.textContent = canWear ? '✨ Wear it now' : '👗 Try it on';
    el.classList.add('on'); AudioSys.sparkle && AudioSys.sparkle();
    const done = (put) => {
      el.classList.remove('on'); if (!h) return;
      K.say(h, helperLine(h, 'thankYou')); K.FX.burst('heart', h.root.position.clone().add(_v.set(0, h.rig.height * h.root.scale.y + 0.2, 0)), 6);
      if (put) { if (canWear) K.wear(h, sp.key); else setTimeout(() => K.wardrobe(), 1600); }
    };
    el.querySelector('.gf-thanks').onclick = () => done(false);
    wear.onclick = () => done(true);
  },
  landed(f) { this.fly = null; this.complete(f.rec); },
  // the next friend to ask you: one still to be helped, not the last one who asked
  offer() {
    const s = this.state(); if (s.active || s.offer) return;
    const round = this.complete ? 2 : 1;   // (the folk's errands once the castle seven are all helped)
    const left = QUESTS.filter((q) => this.roundOf(q) === round && !s.done.includes(q.id) && this.items[q.id] && this.agent(q.giver) && q.giver !== this.lastGiver);
    if (!left.length) return;
    const q = pick(left); s.offer = q.id; this.lastGiver = q.giver; this.put(s);
    setTimeout(() => K.narrate(pick(QUEST_LINES.you)), 400);
    this.pop();
  },
  update(t, dt) {
    if (!K.playing()) return;
    const s = this.state();
    if (!s.active && !s.offer && !this.fly && !this.allDone && (this.offerT -= dt) < 0) { this.offerT = rnd(40, 75); this.offer(); }
    // the lost thing glints and bobs where it lies, until it is in your pocket
    const act = s.active && this.items[s.active];
    if (act && !s.pocket && !this.fly) {
      act.g.visible = true; act.g.position.y = act.base.y + Math.abs(Math.sin(t * 2.2 + act.phase)) * 0.06;
      if (Math.random() < dt * 2) K.FX.burst('sparkle', act.g.position.clone().add(_v.set(rnd(-0.3, 0.3), act.q.height + 0.2, rnd(-0.3, 0.3))), 1, { color: 0xffe39a });
    }
    // handed over: it floats down out of the air into its owner's hands
    const f = this.fly;
    if (f) {
      f.t = Math.min(1, f.t + dt / 1.1); const g = f.rec.g, k = f.t;
      const to = f.a.root.position.clone().add(_v.set(0, f.a.rig.height * f.a.root.scale.y + 0.2, 0));
      g.position.lerpVectors(f.from, to, k * k * (3 - 2 * k)); g.rotation.y += dt * 8; g.scale.setScalar(1 - k * 0.4);
      if (Math.random() < dt * 20) K.FX.burst('sparkle', g.position.clone(), 1, { color: 0xffe39a });
      if (f.t >= 1) { this.fly = null; this.complete(f.rec); }
    }
    if (this.hearts > 0) {   // everyone helped: a shower of hearts round the castle
      this.hearts -= dt; this.hT = (this.hT || 0) - dt;
      if (this.hT < 0) { this.hT = 0.3; for (const a of K.AGENTS) if (a.def.tier !== 2 && Math.random() < 0.5) K.FX.burst('heart', a.root.position.clone().add(_v.set(0, 2.2, 0)), 4); }
    }
    this.place(s);
  },
  // the bubbles over their heads: 💬 over the two who should meet, 🎁 over the owner while their thing is carried
  place(s) {
    const off = this.quest(s.offer), act = this.quest(s.active), q = off || act, g = q && this.agent(q.giver);
    this.badge.textContent = off ? '💬' : s.pocket ? '🎁' : '❓';
    this.over(this.badge, g); this.over(this.badge2, null);
  },
  over(el, a) {
    const show = !!a && K.viewOf(a.root.position.x, a.root.position.z) === K.View.place;
    el.classList.toggle('show', show);
    if (!show) return;
    _v.copy(a.root.position); _v.y += (a.pose && a.pose.lie > 0.5 ? 1.0 : a.rig.height * a.root.scale.y) + 0.55;
    const [x, y] = K.toScreen(_v);
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  },
  buildUI() {
    const mk = () => { const b = document.createElement('div'); b.className = 'quest-badge'; b.setAttribute('aria-hidden', 'true'); (document.getElementById('overlay') || document.body).appendChild(b); return b; };
    this.badge = mk(); this.badge2 = mk(); this.badge2.textContent = '💬';
    const c = this.chip = document.createElement('button'); c.id = 'errand'; c.type = 'button'; c.title = 'An errand: tap for what to do next';
    c.innerHTML = '<span class="er-ico"></span><span class="er-t"></span>';
    c.onclick = () => {
      const s = this.state(), q = this.quest(s.active), off = this.quest(s.offer); AudioSys.select && AudioSys.select();
      const g = this.agent((q || off || {}).giver); if (g) K.play(g);   // (the camera goes to them)
      if (off) K.narrate(pick(QUEST_LINES.you)); else if (q) K.narrate(s.pocket ? (QUEST_LINES[q.id].bring || QUEST_LINES.carry) : QUEST_LINES[q.id].hint);
    };
    c.hidden = true; document.body.appendChild(c);
    const gf = this.gift = document.createElement('div'); gf.id = 'gift'; gf.setAttribute('role', 'dialog');
    gf.innerHTML = '<div class="gf-card"><div class="gf-from"></div><div class="gf-ico"></div><div class="gf-name"></div><div class="gf-note">It is in the wardrobe now</div><div class="gf-row"><button type="button" class="gf-thanks">💖 Thank you!</button><button type="button" class="gf-wear">✨ Wear it now</button></div></div>';
    document.body.appendChild(gf);
  },
  // the badge under the gem counter: who wants to talk to whom, then what is being looked for, then where to take it
  show() {
    const c = this.chip; if (!c) return;
    const st = this.state(), q = this.quest(st.active), off = this.quest(st.offer), g = this.agent((q || off || {}).giver);
    for (const a of K.AGENTS) { const b = document.getElementById('friend-' + a.id); if (b) b.classList.toggle('wants-help', !!off && a === g); }   // (the "!" on their face in the bar too)
    c.classList.toggle('on', !!((q || off) && g));
    const face = (a) => { const f = a && K.face && K.face(a); return f ? `<img alt="" src="${f}">` : ''; };   // (no picture rather than a broken one while the faces load: version 137)
    if (off && g) { c.querySelector('.er-ico').innerHTML = `${face(g)}💬`; c.querySelector('.er-t').textContent = `${Label(g)} wants to talk to you`; }
    else if (q && g) { c.querySelector('.er-ico').innerHTML = `${face(g)}${q.emoji}`; c.querySelector('.er-t').textContent = st.pocket ? `Give the ${q.name} to ${label(g)}` : `Find ${label(g)}'s ${q.name}`; }
  },
  pop() { const c = this.chip; if (!c) return; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); },
};

export { Quests };
