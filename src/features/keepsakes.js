// Homes that grow (version 129; docs/roadmap.md: "each friend's bedroom gains things from their wishes and finds... so
// the castle fills up with memories of play"). Each of Sam's own cast has a memory shelf at home: Clementine, Julia and
// Mochi in their bedrooms in the Royal Wing, Moth in her hideout, and Mum, the village girl and the stable boy share one
// in the inn, where they sleep. Every outing a friend has been on (version 124) and every wish of theirs a potion made
// come true (version 112) puts a keepsake on their shelf: a snow globe from the Ice Kingdom, a cloud pillow from the
// Dream Room, a jar of the potion that did it. They stay there for good (they come from the save: 'outingsDone' and
// 'wishGranted'), and a new one arrives with a sparkle.
// main.js calls Keepsakes.init(kit) once the world is built: { PLACES, onTick, FX, narrate(text) }.
import * as THREE from 'three';
import { OUTINGS } from '../content/outings.js';
import { WISHES, POTIONS } from '../content/potions.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';
import { KEEPSAKE_LINES } from '../content/lines.js';

let K = null;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
// where each shelf stands: the place, a point against a wall (world x, z, or the place's own x for a place on its own
// plot) and which way it faces; whose things go on it
const SHELVES = [
  { place: 'castle', x: -12.6, z: -25.2, ry: 0, who: ['clementine'] },   // Clementine's bedroom, on its back wall
  { place: 'castle', x: 12.6, z: -25.2, ry: 0, who: ['julia'] },        // Julia's
  { place: 'castle', x: 12.6, z: -30.2, ry: 0, who: ['mochi'] },        // Mochi's
  { place: 'hideout', lx: -5.65, z: 1.7, ry: Math.PI / 2, who: ['moth'] },   // Moth's hideout, on its west wall
  { place: 'inn', lx: 0.9, z: -5.2, ry: 0, who: ['mum', 'girl', 'stableboy'] },   // the inn, where the villagers sleep
];
// a keepsake for each outing, as a little model made of shapes
const MAKE = {
  globe: (g) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.07, 10), mat(0xf2c14e, { metalness: 0.4 })); b.position.y = 0.035; g.add(b); const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mat(0xdff4ff, { transparent: true, opacity: 0.55, roughness: 0.1 })); s.position.y = 0.17; g.add(s); const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 6), mat(0xffffff)); c.position.y = 0.14; g.add(c); },
  plush: (g, c = 0xfff4fa) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(c)); b.position.y = 0.11; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat(c)); h.position.set(0.04, 0.24, 0.02); g.add(h); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.08, 6), mat(0xf2c14e)); horn.position.set(0.05, 0.33, 0.04); g.add(horn); },
  cloud: (g) => { for (const [x, y, s] of [[0, 0.08, 0.1], [0.09, 0.07, 0.08], [-0.09, 0.07, 0.08], [0.02, 0.14, 0.08]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), mat(0xffffff, { roughness: 0.9 })); m.position.set(x, y, 0); g.add(m); } },
  star: (g) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.05 : 0.12; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), mat(0xfff2b0, { emissive: 0xffd36b, emissiveIntensity: 0.7 })); m.position.y = 0.14; g.add(m); },
  mushroom: (g) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.12, 8), mat(0xfff3dc)); s.position.y = 0.06; g.add(s); const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe2554a)); c.position.y = 0.11; g.add(c); },
  crystal: (g, c = 0xc8a8ff) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), mat(c, { emissive: c, emissiveIntensity: 0.5, flatShading: true })); m.scale.y = 1.6; m.position.y = 0.17; g.add(m); },
  horseshoe: (g) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 14, Math.PI * 1.3), mat(0xc8ccd4, { metalness: 0.5, roughness: 0.4 })); m.rotation.z = -Math.PI * 0.15 - Math.PI / 2 + Math.PI; m.position.y = 0.12; g.add(m); },
  shell: (g) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI), mat(0xffc8d8)); m.rotation.x = -Math.PI / 2; m.scale.z = 0.5; m.position.y = 0.06; g.add(m); },
  potion: (g, c = 0xc8a8ff) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mat(c, { emissive: c, emissiveIntensity: 0.35, transparent: true, opacity: 0.85, roughness: 0.15 })); b.position.y = 0.09; g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), mat(0xdff4ff, { transparent: true, opacity: 0.6 })); n.position.y = 0.2; g.add(n); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.04, 8), mat(0x9a6a4a)); k.position.y = 0.25; g.add(k); },
  fan: (g) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12, 0, Math.PI), mat(0xe2557a, { side: THREE.DoubleSide })); m.position.y = 0.06; g.add(m); },
  bell: (g) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 12, 1, true), mat(0xf2c14e, { metalness: 0.5, side: THREE.DoubleSide })); m.position.y = 0.09; g.add(m); },
  boat: (g) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.1), mat(0xd43d2c)); h.position.y = 0.04; g.add(h); const s = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 3), mat(0xffffff)); s.position.y = 0.15; g.add(s); },
  lighthouse: (g) => { for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05 - k * 0.005, 0.055 - k * 0.005, 0.06, 10), mat(k % 2 ? 0xe2554a : 0xffffff)); m.position.y = 0.03 + k * 0.06; g.add(m); } const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.06, 10), mat(0xe2554a)); c.position.y = 0.27; g.add(c); },
};
const FROM_OUTING = { snowcastle: ['globe'], unicorns: ['plush'], cloudnap: ['cloud'], stars: ['star'], mushrooms: ['mushroom'], crystals: ['crystal', 0x8fd0ff], unicornboy: ['horseshoe'], mermaids: ['shell'], cauldron: ['potion', 0x9fe0a0], ball: ['fan'], lookout: ['bell'], boat: ['boat'], lighthouse: ['lighthouse'], beanstalk: ['crystal', 0xf2c14e] };

const Keepsakes = {
  shelves: [], seen: '',
  init(kit) {
    K = kit;
    for (const S of SHELVES) {
      const P = K.PLACES[S.place]; if (!P || !P.group) continue;
      const g = new THREE.Group(); g.position.set(S.x != null ? S.x : P.x + S.lx, 0, S.z); g.rotation.y = S.ry; g.userData.keep = true; P.group.add(g);
      const wood = mat(0xb07a52, { roughness: 0.85 });
      for (const y of [0.95, 1.55]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.34), wood); b.position.set(0, y, 0); b.castShadow = true; g.add(b); }
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.34), wood); b.position.set(s * 0.79, 1.25, 0); g.add(b); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.38), wood); top.position.y = 1.78; g.add(top);
      this.shelves.push({ S, g, items: new THREE.Group() }); g.add(this.shelves[this.shelves.length - 1].items);
    }
    this.refresh(false);
    let t = 0; K.onTick((tt, dt) => { if ((t -= dt) > 0) return; t = 2; this.refresh(true); });
  },
  // what each friend has earned: [maker, colour] for each outing and wish come true
  earned(who) {
    const out = [], done = new Set(Progress.get('outingsDone', [])), wished = new Set(Progress.get('wishGranted', []));
    for (const o of OUTINGS) if (o.who === who && done.has(o.id) && FROM_OUTING[o.id]) out.push(FROM_OUTING[o.id]);
    const w = WISHES.find((x) => x.who === who); if (w && wished.has(who)) { const p = POTIONS.find((x) => x.id === w.potion); out.push(['potion', p ? p.color : 0xc8a8ff]); }
    return out;
  },
  refresh(announce) {
    const key = JSON.stringify([Progress.get('outingsDone', []), Progress.get('wishGranted', [])]); if (key === this.seen) return;
    const first = !this.seen; this.seen = key;
    for (const sh of this.shelves) {
      const all = sh.S.who.flatMap((w) => this.earned(w)), had = sh.items.children.length;
      sh.items.clear();
      all.slice(0, 10).forEach(([kind, col], i) => { const it = new THREE.Group(); (MAKE[kind] || MAKE.crystal)(it, col); it.position.set(-0.6 + (i % 5) * 0.3, i < 5 ? 0.98 : 1.58, 0.02); it.rotation.y = (i % 3 - 1) * 0.3; it.scale.setScalar(1.5); it.traverse((o) => { if (o.isMesh) o.castShadow = true; }); sh.items.add(it); });
      if (announce && !first && all.length > had) {
        const p = sh.g.getWorldPosition(V3(0, 0, 0)).add(V3(0, 1.4, 0)); K.FX.burst('sparkle', p, 16, { color: 0xffe39a }); AudioSys.chime && AudioSys.chime(1);
        setTimeout(() => K.narrate(KEEPSAKE_LINES.new[0]), 5200);
      }
    }
  },
};

export { Keepsakes };
