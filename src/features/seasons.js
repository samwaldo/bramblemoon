// The seasons (version 90): from the 1st of December to the 6th of January Bramblemoon has its winter festival. A big
// festival tree stands in the castle courtyard, hung with twinkling lights in every colour and a glowing star on top
// (tap it and the lights dance and sparkles fly), and the storyteller says so when the gates open. `?season=winter` in
// the address shows it at any time of year (for testing). Built from shapes, about 2,000 triangles, in the castle's group.
// main.js calls Seasons.init(kit) once the world is built: { PLACES, addProp, onTick, FX, narrate(text), blockRound, SPOTS,
// pointClear }, and
// Seasons.announce() when the gates open.
import * as THREE from 'three';
import { SEASON_LINES } from '../content/lines.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const TREE_AT = [-3.4, 9.2];   // in the courtyard, beside the fountain (the castle's own ground)
const LIGHTS = [0xff6b8a, 0xf2c14e, 0x8fd0ff, 0x9fe0a0, 0xc8a8ff, 0xffffff];

const Seasons = {
  winter: false,
  init(kit) {
    K = kit;
    const d = new Date(), m = d.getMonth(), day = d.getDate();
    this.winter = /[?&]season=winter/.test(location.search) || m === 11 || (m === 0 && day <= 6);
    if (this.winter) this.buildTree();
  },
  announce() { if (this.winter) setTimeout(() => K.narrate(pick(SEASON_LINES.winter)), 2500); },
  buildTree() {
    const g = new THREE.Group(); g.position.set(TREE_AT[0], 0, TREE_AT[1]); g.userData.keep = true; K.PLACES.castle.group.add(g);
    // (version 142) friends walk round it, not through its branches, and the two places to stand that it was put on
    // top of move out from under it while it is up
    if (K.blockRound) K.blockRound(TREE_AT[0], TREE_AT[1], 1.4);
    for (const s of K.SPOTS || []) {
      if (s.room !== 'court' || Math.hypot(s.pos.x - TREE_AT[0], s.pos.z - TREE_AT[1]) > 2.0 || s.hop) continue;
      const a0 = Math.atan2(s.pos.z - TREE_AT[1], s.pos.x - TREE_AT[0]);
      for (const k of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
        const x = TREE_AT[0] + Math.cos(a0 + k) * 2.4, z = TREE_AT[1] + Math.sin(a0 + k) * 2.4; if (!K.pointClear(x, z)) continue;
        s.pos.set(x, s.pos.y, z); if (s.approach) s.approach.set(x, s.approach.y, z); s.face = Math.atan2(TREE_AT[0] - x, TREE_AT[1] - z); break;
      }
    }
    const green = new THREE.MeshStandardMaterial({ color: 0x2f7a5a, roughness: 0.8 }), snow = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 1 });
    const add = (geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
    add(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.9 }), 0, 0.3, 0);
    add(new THREE.CylinderGeometry(0.55, 0.45, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0xc8402e, roughness: 0.6 }), 0, 0.2, 0);   // (its pot)
    const tiers = [[1.35, 1.3, 0.85], [1.05, 1.15, 1.75], [0.75, 1.0, 2.55], [0.45, 0.85, 3.2]];
    for (const [r, h, y] of tiers) { add(new THREE.ConeGeometry(r, h, 10), green, 0, y, 0); add(new THREE.ConeGeometry(r * 0.96, h * 0.3, 10), snow, 0, y + h * 0.3, 0, false); }
    // the lights: little glowing balls spiralling round the tree, each colour its own material so they can twinkle
    this.bulbs = LIGHTS.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.3 }));
    const ball = new THREE.SphereGeometry(0.095, 8, 6);
    for (let i = 0; i < 46; i++) {
      const t = i / 46, y = 0.6 + t * 2.9, rad = 1.3 * (1 - t) + 0.12, a = t * Math.PI * 9;
      add(ball, this.bulbs[i % LIGHTS.length], Math.cos(a) * rad, y, Math.sin(a) * rad, false).userData.noAO = true;
    }
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.13 : 0.3; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    const star = add(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0xffc83a, emissiveIntensity: 1.1, roughness: 0.3 }), 0, 3.85, -0.04, false);
    // presents under the tree
    [[0.9, 0.4, 0xff8fb8], [-0.8, 0.6, 0x8fd0ff], [0.3, -0.95, 0x9fe0a0]].forEach(([x, z, c]) => { add(new THREE.BoxGeometry(0.4, 0.32, 0.4), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), x, 0.16, z); add(new THREE.BoxGeometry(0.42, 0.33, 0.07), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.4 }), x, 0.165, z, false); });
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4, 10), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 2; g.add(hit);
    let dance = 0;
    K.addProp(g, 'festivalTree', () => {
      dance = 3; AudioSys.chime && AudioSys.chime(2); AudioSys.sparkle && AudioSys.sparkle();
      for (const c of LIGHTS) K.FX.burst('star', g.position.clone().add(new THREE.Vector3(0, 3.9, 0)), 4, { color: c, spread: 1.2 });
    });
    K.onTick((t, dt) => {
      if (!g.visible) return;
      dance = Math.max(0, dance - dt);
      const fast = dance > 0 ? 9 : 2.2;
      this.bulbs.forEach((m, i) => { m.emissiveIntensity = 0.55 + Math.max(0, Math.sin(t * fast + i * 1.7)) * (dance > 0 ? 1.6 : 0.7); });
      star.rotation.y = Math.sin(t * 0.8) * 0.4 + (dance > 0 ? t * 4 : 0);
      if (dance > 0 && Math.random() < dt * 12) K.FX.burst('sparkle', g.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.8 + Math.random() * 2.8, (Math.random() - 0.5) * 2)), 1, { color: pick(LIGHTS) });
    });
  },
};

export { Seasons };
