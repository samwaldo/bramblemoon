// The treasure hunt (version 57): twelve glowing gems hidden round the world (src/content/treasures.js). Tap one to
// collect it: a chime, a shower of its colour and a word from the storyteller. A little counter under the kindness jar
// shows how many are found; tap it and the storyteller gives a hint for one still hidden. Find them all and fireworks
// burst over the castle, and the rainbow gem necklace appears among the wardrobe's sparkly things. What has been found
// is kept in the one save (src/engine/progress.js), so the hunt carries on from one visit to the next.
// main.js calls Treasure.init(kit) once the world is built: { PLACES, addProp, onTick, FX, narrate(text) }.
import * as THREE from 'three';
import { TREASURES } from '../content/treasures.js';
import { TREASURE_LINES } from '../content/lines.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const GEM = new THREE.OctahedronGeometry(0.2, 0); GEM.scale(1, 1.35, 1);

const Treasure = {
  gems: [], el: null,
  found() { return new Set(Progress.get('gems', [])); },
  get complete() { return this.found().size >= TREASURES.length; },   // (all eighteen: the crystal crown)
  get roundOne() { const f = this.found(); return TREASURES.filter((t) => !t.round).every((t) => f.has(t.id)); },   // (the first twelve: the necklace)
  init(kit) {
    K = kit;
    const found = this.found();
    for (const t of TREASURES) {
      if (found.has(t.id)) continue;
      const pl = K.PLACES[t.place]; if (!pl || !pl.group) continue;
      const own = t.place !== 'castle' && !pl.joined, x = t.at[0] + (own ? pl.x : 0);
      const g = new THREE.Group(); g.position.set(x, t.at[1], t.at[2]); g.userData.keep = true; g.userData.noAO = true; pl.group.add(g);
      const mat = new THREE.MeshStandardMaterial({ color: t.color, emissive: t.color, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.1, flatShading: true });
      const m = new THREE.Mesh(GEM, mat); m.position.y = 0.22; m.castShadow = false; g.add(m);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.3; g.add(hit);
      const rec = { t, g, m, phase: Math.random() * 6 };
      K.addProp(g, 'gem:' + t.id, () => this.collect(rec));
      this.gems.push(rec);
    }
    K.onTick((tt, dt) => {
      for (const r of this.gems) { if (!r.g.visible) continue; r.m.rotation.y += dt * 1.6; r.m.position.y = 0.22 + Math.sin(tt * 2 + r.phase) * 0.06; if (Math.random() < dt * 0.6) K.FX.burst('sparkle', r.g.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 1, { color: r.t.color }); }
      if (this.fireworks > 0) this.fire(dt);
    });
    this.buildCounter();
  },
  collect(r) {
    if (!r.g.visible) return;
    r.g.visible = false; this.gems = this.gems.filter((x) => x !== r);
    const n = Progress.update('gems', (a) => [...new Set([...(a || []), r.t.id])], []).length;
    const p = r.g.position.clone().add(new THREE.Vector3(0, 0.5, 0));
    K.FX.burst('star', p, 24, { color: r.t.color }); K.FX.burst('sparkle', p, 20); AudioSys.chime && AudioSys.chime(3); AudioSys.sparkle && AudioSys.sparkle();
    this.showCount(true);
    const first = !r.t.round && this.roundOne;
    if (n >= TREASURES.length) { K.narrate(pick(TREASURE_LINES.all2)); this.fireworks = 14; }
    else if (first) { K.narrate(pick(TREASURE_LINES.all)); this.fireworks = 12; }
    else K.narrate(pick(TREASURE_LINES.found));
  },
  // fireworks over the castle: bursts of colour high in the sky, with pops
  fire(dt) {
    this.fireworks -= dt; this.fwT = (this.fwT || 0) - dt;
    if (this.fwT > 0) return;
    this.fwT = 0.35 + Math.random() * 0.4;
    const p = new THREE.Vector3(-14 + Math.random() * 28, 13 + Math.random() * 8, -12 + Math.random() * 20), c = [0xe2557a, 0xf2c14e, 0x4fa3e0, 0x58b377, 0xc8b4ff, 0xff9fc4][(Math.random() * 6) | 0];
    K.FX.burst('star', p, 54, { color: c, scale: 5, spread: 5, lifeMul: 1.8 }); K.FX.burst('sparkle', p, 40, { color: 0xffffff, scale: 3.5, spread: 4, lifeMul: 1.5 }); AudioSys.pop && AudioSys.pop();   // (big: seen from the whole castle)
  },
  // the counter under the kindness jar: a gem and "3 / 12"; tapped, a hint for one still hidden
  buildCounter() {
    const el = this.el = document.createElement('button'); el.id = 'gems'; el.type = 'button'; el.title = 'Treasure gems: tap for a hint';
    el.innerHTML = '<span class="gem-ico">💎</span><span class="gem-n"></span>';
    el.onclick = () => {
      const left = TREASURES.filter((t) => !this.found().has(t.id));
      AudioSys.select && AudioSys.select();
      K.narrate(left.length ? TREASURE_LINES.hint[pick(left).id] : pick(TREASURE_LINES.all));
    };
    el.hidden = true;   // (shown when the gates open: main.js sets Treasure.el.hidden = false)
    document.body.appendChild(el); this.showCount();
  },
  showCount(pop = false) {
    if (!this.el) return;
    this.el.querySelector('.gem-n').textContent = `${this.found().size} / ${TREASURES.length}`;
    this.el.classList.toggle('done', this.complete);
    if (pop) { this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop'); }
  },
};

export { Treasure };
