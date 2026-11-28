// The little errands (version 63): now and then one of the castle seven has lost something (src/content/quests.js), and
// a bouncing "!" appears over their head. Tap them and they ask for help; their lost thing is then somewhere in the world,
// glinting, and a badge under the gem counter says what to look for (tap it for a hint). Tap the lost thing and it flies
// back to its owner, who says thank you, with hearts and a style star (the Magic Mirror's stars, so helping friends
// brings the star tiara nearer too). Help all seven and the heart locket appears among the wardrobe's sparkly things.
// One errand at a time; the next friend asks a little while after. What has been done is kept in the one save
// (src/engine/progress.js, key 'quests': { offer, active, done }), so errands carry on from one visit to the next.
// main.js calls Quests.init(kit) once the world is built:
//   { PLACES, AGENTS, addProp, onTick, FX, say(agent, text), narrate(text), toScreen(v), viewOf(x, z), View, greet(agent) }
// and asks Quests.hello(agent) first whenever a friend is tapped (true: the errand answered, so no hello).
import * as THREE from 'three';
import { QUESTS } from '../content/quests.js';
import { QUEST_LINES } from '../content/lines.js';
import { sourcedProp } from '../engine/assets.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const _v = new THREE.Vector3();

const Quests = {
  items: {}, badge: null, chip: null, offerT: 40, fly: null,
  state() { return { offer: null, active: null, done: [], ...Progress.get('quests', {}) }; },
  put(s) { Progress.set('quests', s); this.show(); },
  quest(id) { return QUESTS.find((q) => q.id === id) || null; },
  agent(id) { return K.AGENTS.find((a) => a.id === id) || null; },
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
      const rec = { q, g, base: g.position.clone(), phase: Math.random() * 6 };
      K.addProp(g, 'lost:' + q.id, () => this.find(rec));
      this.items[q.id] = rec;
    }
    this.buildUI();
    const s = this.state(); if (s.active && !this.items[s.active]) { s.active = null; this.put(s); }   // (a lost thing whose place is gone)
    this.show();
    K.onTick((t, dt) => this.update(t, dt));
  },
  // a friend was tapped: ask for help, or remind
  hello(a) {
    const s = this.state();
    const act = this.quest(s.active);
    if (act && act.giver === a.id) { K.say(a, pick(QUEST_LINES[act.id].again)); K.greet(a); return true; }
    const off = this.quest(s.offer);
    if (off && off.giver === a.id && !s.active) {
      s.active = off.id; s.offer = null; this.put(s);
      K.say(a, pick(QUEST_LINES[off.id].ask)); K.greet(a); AudioSys.chime && AudioSys.chime(2);
      this.pop(); return true;
    }
    return false;
  },
  // the lost thing is tapped: it flies home to its owner
  find(rec) {
    const s = this.state(); if (s.active !== rec.q.id || this.fly) return;
    s.active = null; s.done = [...new Set([...s.done, rec.q.id])]; this.put(s);
    Progress.update('wish', (w) => ({ ...(w || {}), stars: ((w && w.stars) || 0) + (rec.q.stars || 1) }), {});   // (style stars, shared with the Magic Mirror)
    const a = this.agent(rec.q.giver), from = rec.g.position.clone();
    K.FX.burst('sparkle', from.clone().add(_v.set(0, 0.5, 0)), 16); AudioSys.sparkle && AudioSys.sparkle();
    this.fly = { rec, a, from, t: 0, home: !!a && K.viewOf(a.root.position.x, a.root.position.z) === K.View.place };
    this.offerT = rnd(50, 90);
  },
  landed(f) {
    const { rec, a } = f; rec.g.visible = false; rec.g.position.copy(rec.base); rec.g.scale.setScalar(1); this.fly = null;
    if (a) {
      K.FX.burst('heart', a.root.position.clone().add(_v.set(0, a.rig.height * a.root.scale.y + 0.3, 0)), 8);
      K.greet(a); K.say(a, pick(QUEST_LINES[rec.q.id].thanks));
    }
    AudioSys.chime && AudioSys.chime(3);
    this.pop();
    const r = this.roundOf(rec.q);
    if (this.roundDone(r)) setTimeout(() => { K.narrate(pick(r === 1 ? QUEST_LINES.all : QUEST_LINES.all2)); this.hearts = 6; }, 4500);
  },
  // the next friend to ask: one still to be helped, not the last to ask
  offer() {
    const s = this.state(); if (s.active || s.offer) return;
    const round = this.complete ? 2 : 1;   // (the folk's errands once the castle seven are all helped)
    const left = QUESTS.filter((q) => this.roundOf(q) === round && !s.done.includes(q.id) && this.items[q.id] && this.agent(q.giver));
    if (!left.length) return;
    s.offer = pick(left).id; this.put(s);
  },
  update(t, dt) {
    if (!K.playing()) return;
    const s = this.state();
    if (!s.active && !s.offer && !this.fly && !this.allDone && (this.offerT -= dt) < 0) { this.offerT = rnd(50, 90); this.offer(); }
    // the lost thing glints and bobs where it lies
    const act = s.active && this.items[s.active];
    if (act && !this.fly) {
      act.g.visible = true; act.g.position.y = act.base.y + Math.abs(Math.sin(t * 2.2 + act.phase)) * 0.06;
      if (Math.random() < dt * 1.4) K.FX.burst('sparkle', act.g.position.clone().add(_v.set(rnd(-0.3, 0.3), act.q.height + 0.2, rnd(-0.3, 0.3))), 1, { color: 0xffe39a });
    }
    // on its way home: up in an arc, to the owner if they are in view, else up and away
    const f = this.fly;
    if (f) {
      f.t = Math.min(1, f.t + dt / 1.4); const g = f.rec.g, k = f.t;
      const to = f.home ? f.a.root.position.clone().add(_v.set(0, f.a.rig.height * f.a.root.scale.y + 0.2, 0)) : f.from.clone().add(_v.set(0, 6, 0));
      g.position.lerpVectors(f.from, to, k * k * (3 - 2 * k)); g.position.y += Math.sin(k * Math.PI) * 2.2; g.rotation.y += dt * 8;
      g.scale.setScalar(1 - k * 0.6);
      if (Math.random() < dt * 20) K.FX.burst('sparkle', g.position.clone(), 1, { color: 0xffe39a });
      if (f.t >= 1) this.landed(f);
    }
    if (this.hearts > 0) {   // everyone helped: a shower of hearts round the castle
      this.hearts -= dt; this.hT = (this.hT || 0) - dt;
      if (this.hT < 0) { this.hT = 0.3; for (const a of K.AGENTS) if (a.def.tier !== 2 && Math.random() < 0.5) K.FX.burst('heart', a.root.position.clone().add(_v.set(0, 2.2, 0)), 4); }
    }
    this.place(s);
  },
  // the "!" over the head of the friend who wants help
  place(s) {
    const off = this.quest(s.offer), a = off && this.agent(off.giver), el = this.badge;
    const show = !!a && K.viewOf(a.root.position.x, a.root.position.z) === K.View.place;
    el.classList.toggle('show', show);
    if (!show) return;
    _v.copy(a.root.position); _v.y += (a.pose && a.pose.lie > 0.5 ? 1.0 : a.rig.height * a.root.scale.y) + 0.55;
    const [x, y] = K.toScreen(_v);
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  },
  buildUI() {
    const b = this.badge = document.createElement('div'); b.className = 'quest-badge'; b.textContent = '!'; b.setAttribute('aria-hidden', 'true');
    (document.getElementById('overlay') || document.body).appendChild(b);
    const c = this.chip = document.createElement('button'); c.id = 'errand'; c.type = 'button'; c.title = 'Helping a friend: tap for a hint';
    c.innerHTML = '<span class="er-ico"></span><span class="er-t"></span>';
    c.onclick = () => { const q = this.quest(this.state().active); AudioSys.select && AudioSys.select(); if (q) K.narrate(QUEST_LINES[q.id].hint); };
    c.hidden = true; document.body.appendChild(c);
  },
  // the badge under the gem counter: what is being looked for, and whose it is
  show() {
    const c = this.chip; if (!c) return;
    const st = this.state(), q = this.quest(st.active), a = q && this.agent(q.giver), off = this.quest(st.offer);
    for (const x of QUESTS) { const b = document.getElementById('friend-' + x.giver); if (b) b.classList.toggle('wants-help', !!off && off.giver === x.giver); }   // (the "!" on their face in the tray too)
    c.classList.toggle('on', !!q);
    if (q) { c.querySelector('.er-ico').textContent = q.emoji; c.querySelector('.er-t').textContent = `${a ? a.def.short : 'A friend'}'s ${q.name}`; }
  },
  pop() { const c = this.chip; if (!c) return; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); },
};

export { Quests };
