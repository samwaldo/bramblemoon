// The daily present (version 87): once a day (by the calendar), a wrapped present appears somewhere in Bramblemoon, and
// the storyteller mentions it when the gates open. It sits where a lost thing of the errands can lie (places known to be
// open and in view), a little to one side. Tap it and it bursts open: confetti, a chime, a style star (the Magic Mirror's
// stars) and a word from the storyteller. One a day; the day it was opened is kept in the one save ('presentDay').
// main.js calls Present.init(kit) once the world is built: { PLACES, addProp, onTick, FX, narrate(text), started() }, and
// Present.announce() when the gates open.
import * as THREE from 'three';
import { QUESTS } from '../content/quests.js';
import { PRESENT_LINES } from '../content/lines.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const COLOURS = [[0xff8fb8, 0xf2c14e], [0x8fd0ff, 0xffffff], [0x9fe0a0, 0xff8fb8], [0xc8a8ff, 0xf2c14e], [0xffd27a, 0xe2557a]];

const Present = {
  g: null, rec: null,
  init(kit) {
    K = kit;
    if (Progress.get('presentDay') === today()) return;   // (today's is opened already)
    // where: a lost thing's spot, chosen by the date so it stays put all day, a step to one side
    const d = new Date(), seed = d.getDate() * 31 + d.getMonth() * 7 + d.getFullYear();
    const spots = QUESTS.filter((q) => K.PLACES[q.place] && K.PLACES[q.place].group && !q.at[1]);
    if (!spots.length) return;
    const q = spots[seed % spots.length], pl = K.PLACES[q.place], own = q.place !== 'castle' && !pl.joined;
    const [c1, c2] = COLOURS[seed % COLOURS.length];
    const g = this.g = new THREE.Group(); g.position.set(q.at[0] + (own ? pl.x : 0) + 0.9, 0, q.at[2] + 0.4); g.rotation.y = seed % 6; g.userData.keep = true; pl.group.add(g);
    const box = new THREE.MeshStandardMaterial({ color: c1, roughness: 0.5 }), rib = new THREE.MeshStandardMaterial({ color: c2, roughness: 0.35, metalness: 0.2 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    add(new THREE.BoxGeometry(0.5, 0.4, 0.5), box, 0, 0.2, 0);
    const lid = new THREE.Group(); lid.position.y = 0.4; g.add(lid); this.lid = lid;
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.56), box); l.position.y = 0.05; lid.add(l);
    add(new THREE.BoxGeometry(0.52, 0.41, 0.08), rib, 0, 0.2, 0); add(new THREE.BoxGeometry(0.08, 0.41, 0.52), rib, 0, 0.2, 0);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), rib); b.position.set(s * 0.08, 0.16, 0); b.rotation.y = Math.PI / 2; b.rotation.x = s * 0.5; lid.add(b); }
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.3; g.add(hit);
    this.rec = { open: 0, done: false, place: q.place };
    K.addProp(g, 'present', () => this.open());
    K.onTick((t, dt) => this.update(t, dt));
  },
  announce() { if (this.rec && !this.rec.done) setTimeout(() => K.narrate(pick(PRESENT_LINES.today)), 6000); },
  open() {
    const r = this.rec; if (!r || r.done) return;
    r.done = true; r.open = 0.001; Progress.set('presentDay', today());
    Progress.update('wish', (w) => ({ ...(w || {}), stars: ((w && w.stars) || 0) + 1 }), {});   // (a style star)
    Progress.update('presents', (n) => (n || 0) + 1, 0);
    const p = this.g.position.clone().add(new THREE.Vector3(0, 0.6, 0));
    for (const c of [0xff8fb8, 0xf2c14e, 0x8fd0ff, 0x9fe0a0, 0xc8a8ff]) K.FX.burst('star', p, 8, { color: c, spread: 1.5 });
    K.FX.burst('heart', p, 6); AudioSys.chime && AudioSys.chime(2); AudioSys.sparkle && AudioSys.sparkle();
    K.narrate(pick(PRESENT_LINES.opened));
  },
  update(t, dt) {
    const r = this.rec; if (!r || !this.g.visible) return;
    if (!r.done) { this.g.position.y = Math.abs(Math.sin(t * 2.4)) * 0.06; this.g.rotation.z = Math.sin(t * 4.8) * 0.03; if (Math.random() < dt * 1.2) K.FX.burst('sparkle', this.g.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 1, { color: 0xffe39a }); return; }
    if (r.open > 0) {   // the lid flies off and the box shrinks away
      r.open += dt; this.lid.position.y = 0.4 + r.open * 2.2; this.lid.rotation.x = r.open * 6; this.g.scale.setScalar(Math.max(0.01, 1 - Math.max(0, r.open - 0.6) * 1.4));
      if (r.open > 1.4) { this.g.visible = false; r.open = 0; }
    }
  },
};

export { Present };
