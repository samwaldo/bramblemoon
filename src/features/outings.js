// Outings (version 124; docs/roadmap.md, "friends who want things"). One of Sam's own cast at a time wants to go
// somewhere special (src/content/outings.js): a little map 🗺️ floats over their head and their face in the bar, and the
// badge under the errand badge says so. Tap them and they say where and why (and the storyteller how to take them; they
// are picked, so tapping Places and the picture of the place takes them). When they are there, with their friend and at
// the right time if the outing wants that, they do their thing, a small celebration goes off, a heart goes in the
// kindness jar and a sticker in the journal. Then a while later someone else wants to go somewhere. Nothing is ever lost:
// an outing waits as long as you like, and is kept in the save (src/engine/progress.js, key 'outing': { id, asked },
// and 'outingsDone').
// main.js calls Outings.init(kit) once the world is built:
//   { AGENTS, onTick, FX, toScreen, viewOf, View, Day, say(agent, text), narrate(text), greet(agent), kind(agent),
//     play(agent), face(agent), name(room), playing() }
// and asks Outings.hello(agent) when a friend is tapped (true: the outing answered, so no hello), and Outings.wants(room)
// for the Places sheet (the friend who wants to go there, or null).
import * as THREE from 'three';
import { OUTINGS } from '../content/outings.js';
import { OUTING_LINES } from '../content/lines.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';
import { SPARKLES } from '../content/wardrobe.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const _v = new THREE.Vector3();
const label = (a) => (a ? (a.def.tier ? a.def.name.replace(/^The /, 'the ') : a.def.short) : 'a friend');
const Label = (a) => { const t = label(a); return t[0].toUpperCase() + t.slice(1); };
const TOD = ['morning', 'midday', 'evening', 'midnight'];

const Outings = {
  badge: null, chip: null, waitT: 25, checkT: 0, saidWait: 0,
  state() { return Progress.get('outing', null); },
  done() { return Progress.get('outingsDone', []); },
  cur() { const s = this.state(); return s && OUTINGS.find((o) => o.id === s.id) || null; },
  agent(id) { return K.AGENTS.find((a) => a.id === id) || null; },
  init(kit) {
    K = kit; this.buildUI();
    const o = this.cur(); if (this.state() && (!o || !this.agent(o.who))) Progress.set('outing', null);
    K.onTick((t, dt) => this.update(t, dt));
    this.show();
  },
  // which friend wants to go to a room (for the Places sheet), or null
  wants(room) { const o = this.cur(); return o && o.room === room ? this.agent(o.who) : null; },
  hello(a) {
    const o = this.cur(); if (!o || o.who !== a.id) return false;
    const L = OUTING_LINES[o.id];
    K.say(a, pick(L.ask)); K.greet(a);
    setTimeout(() => { if (this.cur() === o) K.narrate(L.hint); }, 2600);
    if (!this.state().asked) { Progress.set('outing', { id: o.id, asked: true }); AudioSys.chime && AudioSys.chime(2); }
    K.play(a);   // (picked, and the camera goes to them: Places then takes them)
    this.show(); this.pop();
    return true;
  },
  // the next outing: one not done yet if there is one, not the last friend who asked
  offer() {
    const done = new Set(this.done()), ok = (o) => this.agent(o.who) && o.who !== this.lastWho;
    let left = OUTINGS.filter((o) => ok(o) && !done.has(o.id)); if (!left.length) left = OUTINGS.filter(ok);
    if (!left.length) return;
    const o = pick(left); this.lastWho = o.who; Progress.set('outing', { id: o.id, asked: false });
    setTimeout(() => K.narrate(pick(OUTING_LINES.offer)), 600);
    this.show(); this.pop();
  },
  // are they there, with whoever has to come, at the right time?
  check() {
    const o = this.cur(), s = this.state(); if (!o || !s || !s.asked) return;
    const a = this.agent(o.who); if (!a || a.room !== o.room || a.mode !== 'act') return;
    const pal = o.with && this.agent(o.with), palHere = !o.with || (pal && pal.room === o.room && pal.mode === 'act'), timeOk = o.tod == null || K.Day.slot === o.tod;
    if (!palHere || !timeOk) {
      if (K.now() - this.saidWait > 30) { this.saidWait = K.now(); const L = OUTING_LINES[o.id]; if (L.wait) K.say(a, pick(L.wait)); if (!timeOk) setTimeout(() => K.narrate(OUTING_LINES.slide[o.tod]), 2400); }
      return;
    }
    this.celebrate(o, a, pal);
  },
  celebrate(o, a, pal) {
    Progress.set('outing', null); Progress.update('outingsDone', (d) => [...new Set([...(d || []), o.id])], []);
    this.waitT = 70 + Math.random() * 50;
    const L = OUTING_LINES[o.id];
    if (o.verb && a.setVerb) a.setVerb(o.verb);
    K.greet(a); K.say(a, pick(L.done)); K.kind(a);
    const top = a.root.position.clone().add(_v.set(0, a.rig.height * a.root.scale.y + 0.4, 0));
    K.FX.burst('heart', top, 10); K.FX.burst('star', top, 24, { color: 0xffe39a, spread: 1.4 });
    if (pal) { K.greet(pal); K.FX.burst('heart', pal.root.position.clone().add(_v.set(0, 2, 0)), 6); }
    AudioSys.chime && AudioSys.chime(3);
    setTimeout(() => K.narrate(pick(OUTING_LINES.yay)), 3400);
    const sp = o.gift && SPARKLES.find((x) => x.key === o.gift); if (sp && K.giftCard) setTimeout(() => K.giftCard(sp, a), 7500);   // (a present for the wardrobe: version 131)
    this.show(); this.pop();
  },
  update(t, dt) {
    if (!K.playing()) return;
    if (!this.state() && (this.waitT -= dt) < 0) { this.waitT = 60; this.offer(); }
    if ((this.checkT -= dt) < 0) { this.checkT = 0.5; this.check(); }
    // the little map over the head of whoever wants to go out
    const o = this.cur(), a = o && this.agent(o.who), show = !!a && K.viewOf(a.root.position.x, a.root.position.z) === K.View.place;
    this.badge.classList.toggle('show', show);
    if (show) {
      _v.copy(a.root.position); _v.y += (a.pose && a.pose.lie > 0.5 ? 1.0 : a.rig.height * a.root.scale.y) + 0.55;
      const [x, y] = K.toScreen(_v); this.badge.style.transform = `translate(${Math.round(x) + 26}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    }
  },
  buildUI() {
    const b = this.badge = document.createElement('div'); b.className = 'quest-badge outing-badge'; b.setAttribute('aria-hidden', 'true'); b.textContent = '🗺️';
    (document.getElementById('overlay') || document.body).appendChild(b);
    const c = this.chip = document.createElement('button'); c.id = 'outing'; c.type = 'button'; c.title = 'An outing: tap for where to go';
    c.innerHTML = '<span class="er-ico"></span><span class="er-t"></span>';
    c.onclick = () => {
      const o = this.cur(), a = o && this.agent(o.who); if (!a) return; AudioSys.select && AudioSys.select();
      K.play(a);
      if (this.state().asked) K.narrate(OUTING_LINES[o.id].hint); else K.narrate(pick(OUTING_LINES.offer));
    };
    c.hidden = true; document.body.appendChild(c);
  },
  show() {
    const c = this.chip; if (!c) return;
    const o = this.cur(), s = this.state(), a = o && this.agent(o.who);
    for (const q of K.AGENTS) { const el = document.getElementById('friend-' + q.id); if (el) el.classList.toggle('wants-out', !!a && q === a); }
    c.hidden = !a || !K.playing(); c.classList.toggle('on', !!a && K.playing());
    if (!a) return;
    const f = K.face && K.face(a), face = f ? `<img alt="" src="${f}">` : '';   // (no picture rather than a broken one while the faces load: version 137)
    c.querySelector('.er-ico').innerHTML = `${face}${s.asked ? o.icon : '🗺️'}`;
    const pal = o.with && this.agent(o.with);
    c.querySelector('.er-t').textContent = s.asked ? `Take ${label(a)}${pal ? ' and ' + label(pal) : ''} to ${K.name(o.room)}${o.tod != null ? ' at ' + TOD[o.tod] : ''}` : `${Label(a)} wants to go somewhere`;
  },
  pop() { const c = this.chip; if (!c) return; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); },
};

export { Outings };
