// The little errands (version 63; done by one friend for another since version 97). Now and then a friend has lost
// something (src/content/quests.js) and wants to talk to someone in particular: "Mochi wants to talk to Moth". A 💬 goes
// up over both of them, and the badge under the gem counter shows the two faces. Bring them together (tap either of
// them, or the badge, and the one being asked for walks over; or send them there yourself) and the owner asks for help:
// the lost thing is then somewhere in the world, glinting. Tap it and the helper walks over (picked, the camera
// following them) and picks it up; they carry it above their head, and its owner gets a 🎁. Tap the owner (or the badge)
// and the helper takes it back: thank you, hearts and a style star, and a present for the wardrobe (`reward`), shown on
// a card the helper can say thank you for (and wear straight away, if they dress up). Help all seven castle friends and
// the heart locket appears too. One errand at a time; the next a little while after. What has been done is kept in the
// one save (src/engine/progress.js, key 'quests': { offer, helper, active, done }); a thing being carried goes back
// where it was if the game is closed.
// main.js calls Quests.init(kit) once the world is built:
//   { PLACES, AGENTS, addProp, onTick, FX, say(agent, text), narrate(text), toScreen(v), viewOf(x, z), View, greet(agent),
//     walkTo(agent, point) (sends a friend to stand by a point, anywhere), play(agent) (picks them, the camera following),
//     wear(agent, sparkle key) (true if they could put it on), wardrobe() (opens it), face(agent), scene, playing() }
// and asks Quests.hello(agent) first whenever a friend is tapped (true: the errand answered, so no hello), and
// Quests.hitAt(x, y) before anything else when the screen is tapped (the lost thing comes first, even by a friend or
// the fountain).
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
  items: {}, badge: null, badge2: null, chip: null, offerT: 40, fly: null, going: null, carry: null, giving: null, gift: null, calling: null,
  state() { return { offer: null, helper: null, active: null, done: [], ...Progress.get('quests', {}) }; },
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
    if ((s.offer || s.active) && !this.agent(s.helper)) s.helper = this.chooseHelper(this.quest(s.offer || s.active));   // (a save from before version 97)
    this.put(s);
    K.onTick((t, dt) => this.update(t, dt));
  },
  // who is asked for: anyone but the owner, awake, and not the last one asked
  chooseHelper(q) {
    if (!q) return null;
    const all = K.AGENTS.filter((a) => a.id !== q.giver), awake = all.filter((a) => !asleep(a) && a.id !== this.lastHelper);
    const h = pick(awake.length ? awake : all); this.lastHelper = h && h.id; return h ? h.id : null;
  },
  // a friend was tapped
  hello(a) {
    const s = this.state(), act = this.quest(s.active), off = this.quest(s.offer), h = this.helper();
    if (act) {
      if (act.giver === a.id && this.carry) { this.bringBack(); return true; }
      if (act.giver === a.id) { K.say(a, pick(QUEST_LINES[act.id].again)); K.greet(a); return true; }
      return false;
    }
    if (off && !s.active && h) {
      const g = this.agent(off.giver);
      if (a === g) { K.say(g, pick(QUEST_LINES.call[g.id] || QUEST_LINES.call.any).replace('{name}', h.def.short)); K.greet(g); this.callOver(false); return true; }
      if (a === h) { K.say(h, helperLine(h, 'coming')); K.greet(h); this.callOver(true); return true; }
    }
    return false;
  },
  // the friend being asked for walks over to the one who wants them (picked, the camera following, if `play`)
  callOver(play) {
    const s = this.state(), off = this.quest(s.offer), h = this.helper(), g = off && this.agent(off.giver); if (!h || !g) return;
    if (this.near(h, g.root.position, 2.2)) { this.meet(); return; }
    if (play) K.play(h);
    this.calling = { t: 0 }; this.sendTo(h, g);
  },
  // they have met: the owner asks for help, the helper says yes, and the lost thing appears
  meet() {
    const s = this.state(), off = this.quest(s.offer), h = this.helper(), g = off && this.agent(off.giver); if (!off || !h) return;
    this.calling = null; s.active = off.id; s.offer = null; this.put(s);
    if (g) { K.say(g, pick(QUEST_LINES[off.id].ask)); K.greet(g); }
    K.greet(h); AudioSys.chime && AudioSys.chime(2);
    setTimeout(() => { if (this.state().active === off.id) K.say(h, helperLine(h, 'accept')); }, 600);
    setTimeout(() => { if (this.state().active === off.id && !this.carry) K.narrate(pick(QUEST_LINES.go)); }, 1400);
    this.pop();
  },
  // the screen was tapped: on the lost thing (a generous circle round it, so a friend or the fountain beside it doesn't
  // take the tap)? Then it is handled like a thing to play with that sends nobody anywhere
  hitAt(x, y) {
    const s = this.state(), rec = s.active && !this.carry && this.items[s.active];
    if (!rec || !rec.g.visible || K.viewOf(rec.g.position.x, rec.g.position.z) !== K.View.place) return null;
    const [sx, sy, sz] = K.toScreen(rec.g.position.clone().add(_v.set(0, rec.q.height * 0.5, 0)));
    if (sz > 1 || Math.hypot(sx - x, sy - y) > 44) return null;
    return { onClick: () => this.find(rec), noSend: true };
  },
  // the lost thing is tapped: the helper goes to get it (or picks it up, if they are already there)
  find(rec) {
    const s = this.state(); if (s.active !== rec.q.id || this.fly || this.carry) return;
    const h = this.helper(); if (!h) return;
    K.FX.burst('sparkle', rec.g.position.clone().add(_v.set(0, 0.5, 0)), 10); AudioSys.sparkle && AudioSys.sparkle();
    if (this.near(h, rec.g.position, 1.6)) { this.pickUp(rec); return; }
    K.play(h); K.walkTo(h, rec.g.position); this.going = { rec, spot: h.dest || h.pending || null };
  },
  near(a, p, d) { return K.viewOf(a.root.position.x, a.root.position.z) === K.viewOf(p.x, p.z) && Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z) < d; },
  // they have it: it rides above their head, and its owner gets a 🎁
  pickUp(rec) {
    this.going = null; const h = this.helper(); if (!h) return;
    K.FX.burst('star', rec.g.position.clone().add(_v.set(0, 0.6, 0)), 8, { color: 0xffe39a }); AudioSys.chime && AudioSys.chime(1);
    this.carry = rec; K.scene.attach(rec.g);
    K.say(h, helperLine(h, 'found')); K.greet(h);
    setTimeout(() => { if (this.carry === rec) K.narrate(QUEST_LINES[rec.q.id].bring || QUEST_LINES.carry); }, 1800);
    this.show();
  },
  // tap the owner (or the badge) while it is carried: the helper walks over and hands it back
  bringBack() {
    const rec = this.carry, h = this.helper(), a = rec && this.agent(rec.q.giver); if (!rec || !h || !a) return;
    if (this.near(h, a.root.position, 1.9)) { this.handOver(); return; }
    K.play(h); this.giving = { t: 0 }; this.sendTo(h, a);
  },
  // walk up to a friend: where they are, or where they are going if they are on their way somewhere
  sendTo(c, a) { const p = a.mode === 'walk' && a.dest ? a.dest.pos : a.root.position, d = _v.set(c.root.position.x - p.x, 0, c.root.position.z - p.z); const k = d.length() > 0.01 ? 1.1 / d.length() : 0; K.walkTo(c, new THREE.Vector3(p.x + d.x * k, 0, p.z + d.z * k)); },
  handOver() {
    const rec = this.carry, h = this.helper(), a = this.agent(rec.q.giver); if (!rec) return;
    this.carry = null; this.giving = null;
    if (h) K.say(h, helperLine(h, 'giveBack'));
    this.fly = { rec, a, from: rec.g.position.clone(), t: 0, home: !!a };
  },
  // done: its owner says thank you, and gives the helper a present
  complete(rec) {
    const s = this.state(), h = this.helper(); s.active = null; s.helper = null; s.done = [...new Set([...s.done, rec.q.id])]; this.put(s);
    Progress.update('wish', (w) => ({ ...(w || {}), stars: ((w && w.stars) || 0) + (rec.q.stars || 1) }), {});   // (style stars, shared with the Magic Mirror)
    this.offerT = rnd(50, 90);
    const a = this.agent(rec.q.giver);
    rec.g.visible = false; if (rec.home) rec.home.attach(rec.g); rec.g.position.copy(rec.base); rec.g.scale.setScalar(1);
    if (a) { K.FX.burst('heart', a.root.position.clone().add(_v.set(0, a.rig.height * a.root.scale.y + 0.3, 0)), 8); K.greet(a); K.say(a, pick(QUEST_LINES[rec.q.id].thanks)); }
    AudioSys.chime && AudioSys.chime(3);
    this.pop();
    const L = QUEST_LINES[rec.q.id], sp = rec.q.reward && SPARKLES.find((x) => x.key === rec.q.reward);
    if (sp) setTimeout(() => { if (L.gift) { if (a) K.say(a, L.gift); else K.narrate(L.gift); } this.offerGift(sp, a, h); }, 3200);
    const r = this.roundOf(rec.q);
    if (this.roundDone(r)) setTimeout(() => { K.narrate(pick(r === 1 ? QUEST_LINES.all : QUEST_LINES.all2)); this.hearts = 6; }, sp ? 9000 : 4500);
  },
  // the present: a card with the new sparkly thing, to say thank you for, and to put on (or try in the wardrobe)
  offerGift(sp, a, h) {
    const el = this.gift; if (!el) return;
    el.querySelector('.gf-ico').textContent = sp.emoji;
    el.querySelector('.gf-from').textContent = `A present from ${label(a)}${h ? ` for ${label(h)}` : ''}!`;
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
  // the next friend to ask, and who they ask for: one still to be helped, not the last to ask
  offer() {
    const s = this.state(); if (s.active || s.offer) return;
    const round = this.complete ? 2 : 1;   // (the folk's errands once the castle seven are all helped)
    const left = QUESTS.filter((q) => this.roundOf(q) === round && !s.done.includes(q.id) && this.items[q.id] && this.agent(q.giver));
    if (!left.length) return;
    const q = pick(left); s.offer = q.id; s.helper = this.chooseHelper(q); this.put(s);
    const g = this.agent(q.giver), h = this.helper();
    if (g && h) setTimeout(() => K.narrate(pick(QUEST_LINES.wants)), 400);
    this.pop();
  },
  update(t, dt) {
    if (!K.playing()) return;
    const s = this.state(), h = this.helper();
    if (!s.active && !s.offer && !this.fly && !this.allDone && (this.offerT -= dt) < 0) { this.offerT = rnd(50, 90); this.offer(); }
    // the one asked for, on their way over: they meet when they are close (however they got there)
    if (s.offer && h) {
      const g = this.agent(this.quest(s.offer).giver);
      if (g && this.near(h, g.root.position, 2.2)) this.meet();
      else if (g && this.calling && (this.calling.t += dt) > 2.5 && h.mode === 'act') { this.calling.t = 0; this.sendTo(h, g); }   // (the owner moved: after them)
    }
    // the lost thing glints and bobs where it lies
    const act = s.active && this.items[s.active];
    if (act && !this.fly && !this.carry) {
      act.g.visible = true; act.g.position.y = act.base.y + Math.abs(Math.sin(t * 2.2 + act.phase)) * 0.06;
      if (Math.random() < dt * 1.4) K.FX.burst('sparkle', act.g.position.clone().add(_v.set(rnd(-0.3, 0.3), act.q.height + 0.2, rnd(-0.3, 0.3))), 1, { color: 0xffe39a });
    }
    // on their way to it: picked up when they get there (or stand close enough)
    if (this.going && h) {
      const g = this.going;
      if (this.near(h, g.rec.g.position, 1.6) || (h.mode === 'act' && this.near(h, g.rec.g.position, 2.6))) this.pickUp(g.rec);
      else if (g.spot && h.dest !== g.spot && h.pending !== g.spot && h.spot !== g.spot) this.going = null;   // (sent somewhere else instead)
    }
    // carried above their head, bobbing
    if (this.carry && h) {
      const g = this.carry.g, ht = h.rig.height * h.root.scale.y;
      g.visible = true; g.position.set(h.root.position.x, h.root.position.y + ht + 0.25 + Math.sin(t * 3) * 0.05, h.root.position.z); g.rotation.y += dt * 1.2;
      if (Math.random() < dt * 2) K.FX.burst('sparkle', g.position.clone(), 1, { color: 0xffe39a });
      const a = this.agent(this.carry.q.giver);
      if (a && this.near(h, a.root.position, 1.9)) this.handOver();   // (they have walked up to its owner, however they got there)
      else if (a && this.giving && (this.giving.t += dt) > 2.5 && h.mode === 'act') { this.giving.t = 0; this.sendTo(h, a); }   // (they moved: after them)
    }
    // handed over: a little hop from the helper to its owner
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
  // the bubbles over their heads: 💬 over the two who should meet, 🎁 over the owner while their thing is carried
  place(s) {
    const off = this.quest(s.offer), act = this.quest(s.active);
    const one = off ? this.agent(off.giver) : act && this.carry ? this.agent(act.giver) : null, two = off ? this.helper() : null;
    this.badge.textContent = off ? '💬' : '🎁';
    this.over(this.badge, one); this.over(this.badge2, two);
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
      const s = this.state(), q = this.quest(s.active); AudioSys.select && AudioSys.select();
      if (s.offer) this.callOver(true); else if (this.carry) this.bringBack(); else if (q) K.narrate(QUEST_LINES[q.id].hint);
    };
    c.hidden = true; document.body.appendChild(c);
    const gf = this.gift = document.createElement('div'); gf.id = 'gift'; gf.setAttribute('role', 'dialog');
    gf.innerHTML = '<div class="gf-card"><div class="gf-from"></div><div class="gf-ico"></div><div class="gf-name"></div><div class="gf-note">It is in the wardrobe now</div><div class="gf-row"><button type="button" class="gf-thanks">💖 Thank you!</button><button type="button" class="gf-wear">✨ Wear it now</button></div></div>';
    document.body.appendChild(gf);
  },
  // the badge under the gem counter: who wants to talk to whom, then what is being looked for, then where to take it
  show() {
    const c = this.chip; if (!c) return;
    const st = this.state(), q = this.quest(st.active), off = this.quest(st.offer), h = this.agent(st.helper), g = this.agent((q || off || {}).giver);
    for (const a of K.AGENTS) { const b = document.getElementById('friend-' + a.id); if (b) b.classList.toggle('wants-help', !!off && (a === g || a === h)); }   // (the "!" on their faces in the bar too)
    c.classList.toggle('on', !!(q || (off && h)));
    const face = (a) => (a && K.face ? `<img alt="" src="${K.face(a)}">` : '');
    if (off && h) { c.querySelector('.er-ico').innerHTML = `${face(g)}💬${face(h)}`; c.querySelector('.er-t').textContent = `${Label(g)} wants to talk to ${label(h)}`; }
    else if (q) { c.querySelector('.er-ico').innerHTML = q.emoji; c.querySelector('.er-t').textContent = this.carry ? `${Label(h)}: take it to ${label(g)}` : `${Label(h)} is finding ${label(g)}'s ${q.name}`; }
  },
  pop() { const c = this.chip; if (!c) return; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); },
};

export { Quests };
