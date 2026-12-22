// Clementine's adventures (version 140; Sam: "opening quests that draw Clementine in by offering things to her and about
// her character. Like an adventure to get a new dress"). A letter comes for Princess Clementine: a friend wants to make
// her something special (a Moonlight Cape from Moth, a rainbow ribbon train from her mother, a blossom crown from Mochi).
// The letter shows the prize and is read aloud; "Let's go!" starts the adventure, "Later" keeps the letter in the column
// of counters on the left. Each step says where to take her (the counter shows it, the Places sheet marks the place, and
// tapping Clementine says it again): go and see the friend, find the things they need (they glint where they are; tap
// one and Clementine walks over and picks it up; only she can), and take them back. The friend makes the prize, gives it
// to her on a present card, and it is hers in the wardrobe. Then, a while later, the next letter.
// Data: src/content/adventures.js; lines: ADVENTURE_LINES in lines.js. Kept in the save (src/engine/progress.js):
// 'adventure' { id, step (-1 while the letter waits), got: [items] } and 'adventuresDone'.
// main.js calls Adventures.init(kit) once the world is built:
//   { PLACES, AGENTS, addProp, onTick, FX, View, viewOf, Day, now(), say(agent, text), narrate(text), letterSay(text),
//     greet(agent), kind(agent), play(agent), send(agent, room), walkTo(agent, point, opts), face(agent), name(room),
//     giftCard(sparkle, agent), playing(), busy() }
// and asks Adventures.hello(agent) when a friend is tapped (true: answered), and Adventures.wants(room) for the Places
// sheet (Clementine, if her adventure goes there next).
import * as THREE from 'three';
import { ADVENTURES } from '../content/adventures.js';
import { ADVENTURE_LINES as L } from '../content/lines.js';
import { SPARKLES } from '../content/wardrobe.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';
import { TEX } from '../engine/textures.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const _v = new THREE.Vector3();

// a glinting thing to find: its emoji on a little card of light, bobbing over the ground
function emojiSprite(emoji) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(0.75); return s;
}

const Adventures = {
  items: {}, chip: null, card: null, offerT: 22, checkT: 0, hintT: -99, saidTime: -99, busyStep: false,
  state() { return Progress.get('adventure', null); },
  done() { return Progress.get('adventuresDone', []); },
  cur() { const s = this.state(); return (s && ADVENTURES.find((a) => a.id === s.id)) || null; },
  agent(id) { return K.AGENTS.find((a) => a.id === id) || null; },
  clem() { return this.agent('clementine'); },
  init(kit) {
    K = kit;
    for (const ad of ADVENTURES) ad.steps.forEach((st, i) => {
      if (st.kind !== 'find') return;
      const pl = K.PLACES[st.room]; if (!pl || !pl.group) return;
      const own = st.room !== 'castle' && !pl.joined, x = st.at[0] + (own ? pl.x : 0), z = st.at[2], y = (pl.ground ? pl.ground(x, z) : 0) + st.at[1];
      const g = new THREE.Group(); g.position.set(x, y, z); g.visible = false; g.userData.noAO = true;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xfff2b0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.5); glow.position.y = 0.7; g.add(glow);
      const em = emojiSprite(st.emoji); em.position.y = 0.8; em.scale.setScalar(0.95); g.add(em);
      // (a soft pillar of light over it, seen from across the place)
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 2.6, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));   // (gold rather than added light: on bright grass added light vanishes)
      beam.position.y = 1.3; beam.userData.noAO = true; g.add(beam);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 32), new THREE.MeshBasicMaterial({ color: 0xf2a93a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.userData.noAO = true; g.add(ring);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.6; g.add(hit);
      pl.group.add(g);
      const rec = { ad, st, i, g, em, glow, beam, ring, base: y, phase: Math.random() * 6, spark: 0 };
      const prop = K.addProp(g, 'adventure:' + st.item, () => this.tapItem(rec)); prop.noSend = true;
      this.items[ad.id + ':' + st.item] = rec;
    });
    this.buildUI();
    const s = this.state(); if (s && !this.cur()) Progress.set('adventure', null);
    K.onTick((t, dt) => this.update(t, dt));
    this.show();
  },
  // the Places sheet: Clementine, if her adventure takes her there next
  wants(room) { const s = this.state(), ad = this.cur(); return ad && s.step >= 0 && ad.steps[s.step] && ad.steps[s.step].room === room ? this.clem() : null; },
  hello(a) {
    const s = this.state(), ad = this.cur(); if (!ad) return false;
    if (s.step < 0) { if (a.id === 'clementine') { this.openCard(); return true; } return false; }   // (her letter is waiting)
    if (a.id === ad.giver && ad.steps[s.step].kind === 'find') { K.say(a, pick(L[ad.id].remind)); K.greet(a); return true; }
    if (a.id === 'clementine' && K.now() - this.hintT > 15) { this.hintT = K.now(); K.narrate(L[ad.id].hint[s.step]); return false; }
    return false;
  },
  // the next letter: the first adventure not done yet
  offer() {
    const done = new Set(this.done()), ad = ADVENTURES.find((a) => !done.has(a.id) && this.agent(a.giver)); if (!ad || !this.clem()) return;
    Progress.set('adventure', { id: ad.id, step: -1, got: [] });
    this.show(); this.pop();
    if (!K.busy()) this.openCard();
  },
  // the letter: who it is from, the prize, the letter itself (read aloud), and Let's go! or Later
  openCard() {
    const ad = this.cur(), s = this.state(); if (!ad || s.step >= 0) return;
    const giver = this.agent(ad.giver), sp = SPARKLES.find((x) => x.key === ad.gift), c = this.card;
    const f = giver && K.face(giver); c.querySelector('.lt-face').innerHTML = f ? `<img alt="" src="${f}">` : '✉️';
    c.querySelector('.lt-ico').textContent = sp ? sp.emoji : ad.icon;
    c.querySelector('.lt-title').textContent = ad.title;
    c.querySelector('.lt-text').textContent = L[ad.id].letter;
    c.classList.add('on'); AudioSys.sparkle && AudioSys.sparkle();
    setTimeout(() => { if (c.classList.contains('on')) K.letterSay(L[ad.id].letter); }, 500);
  },
  closeCard() { this.card.classList.remove('on'); },
  accept() {
    const s = this.state(), ad = this.cur(); if (!ad) return;
    this.closeCard(); AudioSys.chime && AudioSys.chime(2);
    s.step = 0; Progress.set('adventure', s);
    const c = this.clem(); if (c) { K.play(c); K.greet(c); }
    this.startStep();
  },
  later() { this.closeCard(); setTimeout(() => K.narrate(pick(L.later)), 300); this.show(); },
  // a step begins: the friend goes to wait where she is to come, the thing to find starts to glint, the storyteller says
  startStep() {
    const s = this.state(), ad = this.cur(); if (!ad) return; const st = ad.steps[s.step];
    if (st.kind !== 'find') { const g = this.agent(ad.giver); if (g) K.send(g, st.room); }   // (asked to wait there for her even if already home, or they wander off)
    this.saidTime = -99;
    setTimeout(() => { const now = this.state(); if (now && now.id === ad.id && now.step === s.step) K.narrate(L[ad.id].hint[s.step]); }, 900);
    this.show(); this.pop();
  },
  next() {
    const s = this.state(), ad = this.cur(); s.step++; Progress.set('adventure', s);
    if (s.step >= ad.steps.length) return this.finish(ad);
    this.startStep();
  },
  // a thing to find is tapped: Clementine walks over and picks it up (nobody else can)
  tapItem(rec) {
    const s = this.state(), ad = this.cur(), c = this.clem();
    if (!ad || ad !== rec.ad || s.step !== rec.i || !rec.g.visible || !c) return;
    if (K.viewOf(c.root.position.x, c.root.position.z) !== K.viewOf(rec.g.position.x, rec.g.position.z)) { K.narrate(L.needClem[0]); return; }
    AudioSys.select && AudioSys.select();
    if (c.root.position.distanceTo(rec.g.position) < 1.6) { this.collect(rec); return; }
    K.walkTo(c, rec.g.position, { verb: 'look', onReach: () => this.collect(rec) });
  },
  collect(rec) {
    const s = this.state(), ad = this.cur(); if (!ad || ad !== rec.ad || s.step !== rec.i || !rec.g.visible) return;
    rec.g.visible = false; s.got = [...new Set([...(s.got || []), rec.st.item])]; s.step++; Progress.set('adventure', s);
    const p = rec.g.position.clone().add(_v.set(0, 0.7, 0));
    K.FX.burst('star', p, 18, { color: 0xffe39a }); K.FX.burst('sparkle', p, 14); AudioSys.chime && AudioSys.chime(1);
    const c = this.clem(); if (c) { K.greet(c); K.say(c, pick(L.got)); }
    this.show(); this.pop();
    setTimeout(() => K.narrate(L[ad.id].found[rec.st.item]), 1600);
    setTimeout(() => {
      const now = this.state();
      if (!now || now.id !== ad.id) return;
      if (now.step >= ad.steps.length) this.finish(ad);
      else this.startStep();
    }, 2800);
  },
  // she has come to the friend: at the start they ask for what they need; at the end they make the prize
  arrive(ad, st) {
    const g = this.agent(ad.giver); this.busyStep = true;
    if (g) K.greet(g);
    if (st.kind === 'visit') {
      K.say(g, L[ad.id].ask[0]); setTimeout(() => K.say(g, L[ad.id].ask[1]), 400);
      setTimeout(() => { this.busyStep = false; this.next(); }, 1200);
    } else { this.busyStep = false; this.next(); }
  },
  finish(ad) {
    Progress.set('adventure', null); Progress.update('adventuresDone', (d) => [...new Set([...(d || []), ad.id])], []);
    this.offerT = 150 + Math.random() * 90;
    const g = this.agent(ad.giver), c = this.clem(), sp = SPARKLES.find((x) => x.key === ad.gift);
    if (g) { K.say(g, L[ad.id].done[0]); setTimeout(() => K.say(g, L[ad.id].done[1]), 300); K.kind(g); setTimeout(() => { g.stay = false; }, 20000); }   // (then back to their own day)
    if (c) { const top = c.root.position.clone().add(_v.set(0, c.rig.height * c.root.scale.y + 0.4, 0)); K.FX.burst('heart', top, 12); K.FX.burst('star', top, 26, { color: 0xffe39a, spread: 1.4 }); setTimeout(() => K.say(c, pick(L[ad.id].thanks)), 600); }
    AudioSys.chime && AudioSys.chime(3);
    if (sp) {
      const present = () => { if (K.busy()) setTimeout(present, 400); else K.giftCard(sp, g); };
      setTimeout(present, 5000);
    }
    setTimeout(() => K.narrate(pick(L.yay)), 2400);
    if (ADVENTURES.some((a) => !this.done().includes(a.id))) setTimeout(() => K.narrate(pick(L.next)), 14000);
    this.show(); this.pop();
  },
  update(t, dt) {
    if (!K.playing()) return;
    const s = this.state(), ad = this.cur();
    if (!s) { if ((this.offerT -= dt) < 0) { this.offerT = 60; this.offer(); } }
    // the things to find glint and bob (only the one being looked for, and only at its time of day)
    for (const rec of Object.values(this.items)) {
      const want = !!ad && rec.ad === ad && s.step === rec.i && (!rec.st.tod || rec.st.tod.includes(K.Day.slot));
      rec.g.visible = want;
      if (want) {
        rec.em.position.y = 0.8 + Math.sin(t * 2 + rec.phase) * 0.12; rec.glow.material.opacity = 0.6 + Math.sin(t * 3 + rec.phase) * 0.25;
        rec.beam.material.opacity = 0.3 + Math.sin(t * 1.6 + rec.phase) * 0.08; rec.ring.scale.setScalar(1 + Math.sin(t * 2.4) * 0.12);
        if ((rec.spark -= dt) < 0) { rec.spark = 0.35; K.FX.burst('sparkle', rec.g.position.clone().add(_v.set(0, 0.4, 0)), 3, { color: 0xffe39a, spread: 0.4, upMul: 1.2 }); }
      }
    }
    if (!ad || s.step < 0 || this.busyStep || (this.checkT -= dt) > 0) return;
    this.checkT = 0.5;
    const st = ad.steps[s.step], c = this.clem(); if (!c || !st) return;
    const there = c.room === st.room && c.mode === 'act';
    if (st.kind !== 'find' && there) this.arrive(ad, st);
    else if (st.kind === 'find' && st.tod && !st.tod.includes(K.Day.slot) && c.room === st.room && K.now() - this.saidTime > 40) { this.saidTime = K.now(); K.narrate(L.notYet[0]); }
  },
  buildUI() {
    const c = this.card = document.createElement('div'); c.id = 'adv-letter'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'A letter for Princess Clementine');
    c.innerHTML = `<div class="lt-card"><div class="lt-top"><span class="lt-face"></span><span class="lt-to">A letter for<br><b>Princess Clementine</b></span></div>
      <div class="lt-ico"></div><div class="lt-title"></div><p class="lt-text"></p>
      <div class="lt-row"><button type="button" class="lt-later">Later</button><button type="button" class="lt-go">✨ Let's go!</button></div></div>`;
    c.querySelector('.lt-go').onclick = () => this.accept();
    c.querySelector('.lt-later').onclick = () => this.later();
    document.body.appendChild(c);
    const b = this.chip = document.createElement('button'); b.id = 'adventure'; b.type = 'button'; b.title = "Clementine's adventure: tap for what to do next";
    b.innerHTML = '<span class="er-ico"></span><span class="er-t"></span>'; b.hidden = true;
    b.onclick = () => {
      const s = this.state(), ad = this.cur(); if (!ad) return; AudioSys.select && AudioSys.select();
      if (s.step < 0) { this.openCard(); return; }
      const cl = this.clem(); if (cl) K.play(cl); K.narrate(L[ad.id].hint[s.step]);
    };
    document.body.appendChild(b);
  },
  show() {
    const b = this.chip; if (!b) return;
    const s = this.state(), ad = this.cur(), c = this.clem();
    b.hidden = !ad || !c; if (b.hidden) return;
    const f = K.face(c), face = f ? `<img alt="" src="${f}">` : '';
    if (s.step < 0) { b.querySelector('.er-ico').innerHTML = `${face}💌`; b.querySelector('.er-t').textContent = 'A letter for Clementine!'; b.classList.add('letter'); return; }
    b.classList.remove('letter');
    const st = ad.steps[s.step], place = K.name(st.room);
    const giver = this.agent(ad.giver), gn = giver ? (giver.def.tier ? giver.def.name.replace(/^The /, 'the ') : giver.def.short) : 'a friend';
    const P = place[0].toUpperCase() + place.slice(1), what = st.kind === 'visit' ? `Go to ${place} to see ${gn}` : st.kind === 'find' ? `Find ${st.emoji} in ${place}` : `Back to ${P}!`;
    b.querySelector('.er-ico').innerHTML = `${face}${ad.icon}`; b.querySelector('.er-t').textContent = what;
  },
  pop() { const b = this.chip; if (!b) return; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); },
};

export { Adventures };
