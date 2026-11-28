// The little errands (version 63; Clementine does them herself since version 96). Now and then a friend has lost
// something (src/content/quests.js), and a bouncing "!" appears over their head. Tap them and they ask for help; their
// lost thing is then somewhere in the world, glinting, and a badge under the gem counter says what to look for (tap it
// for a hint). Tap the lost thing and Clementine walks over (the camera follows her) and picks it up; she carries it
// above her head. Tap its owner (or the badge) and she takes it to them: they say thank you, hearts and a style star,
// and they give her a present, a new sparkly thing for the wardrobe (`reward`), shown on a card where she can say thank
// you or put it on straight away. Help all seven castle friends and the heart locket appears too. One errand at a time;
// the next friend asks a little while after. What has been done is kept in the one save (src/engine/progress.js, key
// 'quests': { offer, active, done }); a thing being carried goes back where it was if the game is closed.
// main.js calls Quests.init(kit) once the world is built:
//   { PLACES, AGENTS, addProp, onTick, FX, say(agent, text), narrate(text), toScreen(v), viewOf(x, z), View, greet(agent),
//     walkTo(agent, point) (sends a friend to stand by a point, anywhere), play(agent) (picks them, the camera following),
//     wear(agent, sparkle key), scene }
// and asks Quests.hello(agent) first whenever a friend is tapped (true: the errand answered, so no hello), and
// Quests.hitAt(x, y) before anything else when the screen is tapped (the lost thing comes first, even by a friend or
// the fountain).
import * as THREE from 'three';
import { QUESTS } from '../content/quests.js';
import { QUEST_LINES } from '../content/lines.js';
import { sourcedProp } from '../engine/assets.js';
import { Progress } from '../engine/progress.js';
import { SPARKLES } from '../content/wardrobe.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const _v = new THREE.Vector3();

const Quests = {
  items: {}, badge: null, chip: null, offerT: 40, fly: null, going: null, carry: null, giving: null, gift: null,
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
      const rec = { q, g, base: g.position.clone(), home: pl.group, phase: Math.random() * 6 };
      K.addProp(g, 'lost:' + q.id, () => this.find(rec));
      this.items[q.id] = rec;
    }
    this.buildUI();
    const s = this.state(); if (s.active && !this.items[s.active]) { s.active = null; this.put(s); }   // (a lost thing whose place is gone)
    this.show();
    K.onTick((t, dt) => this.update(t, dt));
  },
  // a friend was tapped: ask for help, remind, or (while Clementine carries their thing) she takes it to them
  hello(a) {
    const s = this.state();
    const act = this.quest(s.active);
    if (act && act.giver === a.id && this.carry) { this.bringBack(); return true; }
    if (act && act.giver === a.id) { K.say(a, pick(QUEST_LINES[act.id].again)); K.greet(a); return true; }
    const off = this.quest(s.offer);
    if (off && off.giver === a.id && !s.active) {
      s.active = off.id; s.offer = null; this.put(s);
      K.say(a, pick(QUEST_LINES[off.id].ask)); K.greet(a); AudioSys.chime && AudioSys.chime(2);
      setTimeout(() => K.narrate(pick(QUEST_LINES.go)), 600);
      this.pop(); return true;
    }
    return false;
  },
  clem() { return this.agent('clementine'); },
  // the screen was tapped: on the lost thing (a generous circle round it, so a friend or the fountain beside it doesn't
  // take the tap)? Then it is handled like a thing to play with that sends nobody anywhere
  hitAt(x, y) {
    const s = this.state(), rec = s.active && !this.carry && this.items[s.active];
    if (!rec || !rec.g.visible || K.viewOf(rec.g.position.x, rec.g.position.z) !== K.View.place) return null;
    const [sx, sy, sz] = K.toScreen(rec.g.position.clone().add(_v.set(0, rec.q.height * 0.5, 0)));
    if (sz > 1 || Math.hypot(sx - x, sy - y) > 44) return null;
    return { onClick: () => this.find(rec), noSend: true };
  },
  // the lost thing is tapped: Clementine goes to get it (or picks it up, if she is already there)
  find(rec) {
    const s = this.state(); if (s.active !== rec.q.id || this.fly || this.carry) return;
    const c = this.clem(); if (!c) return;
    K.FX.burst('sparkle', rec.g.position.clone().add(_v.set(0, 0.5, 0)), 10); AudioSys.sparkle && AudioSys.sparkle();
    if (this.near(c, rec.g.position, 1.6)) { this.pickUp(rec); return; }
    K.play(c); K.walkTo(c, rec.g.position); this.going = { rec, t: 0, spot: c.dest || c.pending || null };
  },
  near(a, p, d) { return K.viewOf(a.root.position.x, a.root.position.z) === K.viewOf(p.x, p.z) && Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z) < d; },
  // she has it: it rides above her head, and its owner gets the "!" (or, if it was her own, she is simply happy)
  pickUp(rec) {
    this.going = null; const c = this.clem();
    K.FX.burst('star', rec.g.position.clone().add(_v.set(0, 0.6, 0)), 8, { color: 0xffe39a }); AudioSys.chime && AudioSys.chime(1);
    if (rec.q.giver === 'clementine') { this.complete(rec, true); return; }
    this.carry = rec; K.scene.attach(rec.g);
    K.say(c, pick(QUEST_LINES.found)); K.greet(c);
    setTimeout(() => { if (this.carry === rec) K.narrate(QUEST_LINES[rec.q.id].bring || QUEST_LINES.carry); }, 1800);
    this.show();
  },
  // tap the owner (or the badge) while she carries it: she walks over and hands it back
  bringBack() {
    const rec = this.carry, c = this.clem(), a = rec && this.agent(rec.q.giver); if (!rec || !c || !a) return;
    if (this.near(c, a.root.position, 1.9)) { this.handOver(); return; }
    K.play(c); this.giving = { t: 0 }; this.sendTo(c, a);
  },
  sendTo(c, a) { const p = a.root.position, d = _v.set(c.root.position.x - p.x, 0, c.root.position.z - p.z); const k = d.length() > 0.01 ? 1.1 / d.length() : 0; K.walkTo(c, new THREE.Vector3(p.x + d.x * k, 0, p.z + d.z * k)); },
  handOver() {
    const rec = this.carry, c = this.clem(), a = this.agent(rec.q.giver); if (!rec) return;
    this.carry = null; this.giving = null;
    K.say(c, pick(QUEST_LINES.giveBack));
    const from = rec.g.position.clone();
    this.fly = { rec, a, from, t: 0, home: !!a };
  },
  // done: its owner (or Clementine, for her own) says thank you, and there is a present
  complete(rec, own = false) {
    const s = this.state(); s.active = null; s.done = [...new Set([...s.done, rec.q.id])]; this.put(s);
    Progress.update('wish', (w) => ({ ...(w || {}), stars: ((w && w.stars) || 0) + (rec.q.stars || 1) }), {});   // (style stars, shared with the Magic Mirror)
    this.offerT = rnd(50, 90);
    const a = this.agent(rec.q.giver);
    rec.g.visible = false; if (rec.home) rec.home.attach(rec.g); rec.g.position.copy(rec.base); rec.g.scale.setScalar(1);
    if (a) { K.FX.burst('heart', a.root.position.clone().add(_v.set(0, a.rig.height * a.root.scale.y + 0.3, 0)), 8); K.greet(a); K.say(a, pick(QUEST_LINES[rec.q.id].thanks)); }
    AudioSys.chime && AudioSys.chime(3);
    this.pop(); this.show();
    const L = QUEST_LINES[rec.q.id], sp = rec.q.reward && SPARKLES.find((x) => x.key === rec.q.reward);
    if (sp) setTimeout(() => { if (L.gift) { if (own || !a) K.narrate(L.gift); else K.say(a, L.gift); } this.offerGift(sp, a, own); }, 3200);
    const r = this.roundOf(rec.q);
    if (this.roundDone(r)) setTimeout(() => { K.narrate(pick(r === 1 ? QUEST_LINES.all : QUEST_LINES.all2)); this.hearts = 6; }, sp ? 9000 : 4500);
  },
  // the present: a card with the new sparkly thing, to say thank you for, or to put on straight away
  offerGift(sp, a, own) {
    const el = this.gift; if (!el) return;
    el.querySelector('.gf-ico').textContent = sp.emoji;
    el.querySelector('.gf-from').textContent = own ? 'A present from Mr. Buttons!' : `A present from ${a ? a.def.short.replace(/^(little one|stable boy)$/, (m) => (m === 'little one' ? 'the village girl' : 'the stable boy')) : 'a friend'}!`;
    el.querySelector('.gf-name').textContent = sp.name;
    el.classList.add('on'); AudioSys.sparkle && AudioSys.sparkle();
    const done = (wear) => {
      el.classList.remove('on'); const c = this.clem(); if (!c) return;
      K.say(c, pick(QUEST_LINES.thankYou)); K.FX.burst('heart', c.root.position.clone().add(_v.set(0, 1.6, 0)), 6);
      if (wear) K.wear(c, sp.key);
    };
    el.querySelector('.gf-thanks').onclick = () => done(false);
    el.querySelector('.gf-wear').onclick = () => done(true);
  },
  landed(f) { this.fly = null; this.complete(f.rec); },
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
    if (act && !this.fly && !this.carry) {
      act.g.visible = true; act.g.position.y = act.base.y + Math.abs(Math.sin(t * 2.2 + act.phase)) * 0.06;
      if (Math.random() < dt * 1.4) K.FX.burst('sparkle', act.g.position.clone().add(_v.set(rnd(-0.3, 0.3), act.q.height + 0.2, rnd(-0.3, 0.3))), 1, { color: 0xffe39a });
    }
    const c = this.clem();
    // on her way to it: picked up when she gets there (or stands close enough)
    if (this.going && c) {
      const g = this.going; g.t += dt;
      if (this.near(c, g.rec.g.position, 1.6) || (g.t > 1 && c.mode === 'act' && this.near(c, g.rec.g.position, 2.6))) this.pickUp(g.rec);
      else if (g.spot && c.dest !== g.spot && c.pending !== g.spot && c.spot !== g.spot) this.going = null;   // (she was sent somewhere else instead)
    }
    // carried above her head, bobbing
    if (this.carry && c) {
      const g = this.carry.g, h = c.rig.height * c.root.scale.y;
      g.visible = true; g.position.set(c.root.position.x, c.root.position.y + h + 0.25 + Math.sin(t * 3) * 0.05, c.root.position.z); g.rotation.y += dt * 1.2;
      if (Math.random() < dt * 2) K.FX.burst('sparkle', g.position.clone(), 1, { color: 0xffe39a });
      const a = this.agent(this.carry.q.giver);
      if (a && this.near(c, a.root.position, 1.9)) this.handOver();   // (she has walked up to its owner, however she got there)
      else if (a && this.giving && (this.giving.t += dt) > 2.5 && c.mode === 'act') { this.giving.t = 0; this.sendTo(c, a); }   // (they moved: after them)
    }
    // handed over: up in an arc from her to its owner
    const f = this.fly;
    if (f) {
      f.t = Math.min(1, f.t + dt / 0.9); const g = f.rec.g, k = f.t;
      const to = f.home ? f.a.root.position.clone().add(_v.set(0, f.a.rig.height * f.a.root.scale.y + 0.2, 0)) : f.from.clone().add(_v.set(0, 6, 0));
      g.position.lerpVectors(f.from, to, k * k * (3 - 2 * k)); g.position.y += Math.sin(k * Math.PI) * 0.8; g.rotation.y += dt * 8;
      g.scale.setScalar(1 - k * 0.4);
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
    const off = this.quest(this.carry ? s.active : s.offer), a = off && this.agent(off.giver), el = this.badge;
    el.textContent = this.carry ? '🎁' : '!';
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
    c.onclick = () => { const q = this.quest(this.state().active); AudioSys.select && AudioSys.select(); if (this.carry) this.bringBack(); else if (q) K.narrate(QUEST_LINES[q.id].hint); };
    c.hidden = true; document.body.appendChild(c);
    const gf = this.gift = document.createElement('div'); gf.id = 'gift'; gf.setAttribute('role', 'dialog');
    gf.innerHTML = '<div class="gf-card"><div class="gf-from"></div><div class="gf-ico"></div><div class="gf-name"></div><div class="gf-note">It is in the wardrobe now</div><div class="gf-row"><button type="button" class="gf-thanks">💖 Thank you!</button><button type="button" class="gf-wear">✨ Wear it now</button></div></div>';
    document.body.appendChild(gf);
  },
  // the badge under the gem counter: what is being looked for, and whose it is
  show() {
    const c = this.chip; if (!c) return;
    const st = this.state(), q = this.quest(st.active), a = q && this.agent(q.giver), off = this.quest(st.offer);
    for (const x of QUESTS) { const b = document.getElementById('friend-' + x.giver); if (b) b.classList.toggle('wants-help', !!off && off.giver === x.giver); }   // (the "!" on their face in the tray too)
    c.classList.toggle('on', !!q);
    if (q) { c.querySelector('.er-ico').textContent = q.emoji; c.querySelector('.er-t').textContent = this.carry ? `Take it to ${a ? a.def.short : 'its owner'}` : `${a ? a.def.short : 'A friend'}'s ${q.name}`; }
  },
  pop() { const c = this.chip; if (!c) return; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); },
};

export { Quests };
