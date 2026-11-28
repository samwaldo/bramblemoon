// The little animals round the grounds (version 60, src/content/critters.js): bunnies hopping round the kitchen
// garden, a hedgehog carrying an apple through the orchard, an owl in a witch's hat on the crag's bridge at night, a
// crowned frog leaping between the lake's lily pads, and a fox in a green scarf peeking out of the woods by the lake path.
// Each is a Meshy model moved by code (no skeleton): hops are arcs, a waddle is a sway. Tap one and it jumps, with a
// sound and a little burst. They are scenery: friends walk past them, not round them.
// main.js calls Critters.init(kit) once the world is built: { PLACES, Day, addProp, onTick, FX, AGENTS, viewOf, View }.
// A critter with `move: 'follow'` (version 83, Clementine's puppy) is a pet: it trots after the friend named by `follow`.
import * as THREE from 'three';
import { CRITTERS } from '../content/critters.js';
import { sourcedProp } from '../engine/assets.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { Progress } from '../engine/progress.js';

let K = null;
const rnd = (a, b) => a + Math.random() * (b - a);
const out = (c, D) => c.when === 'any' || (c.when === 'night' ? D.night > 0.5 : D.night < 0.5);

const Critters = {
  list: [],
  init(kit) {
    K = kit;
    for (const c of CRITTERS) {
      if (c.move === 'follow') { this.addPet(c); continue; }   // (a pet goes everywhere with its friend: version 83)
      const pl = K.PLACES[c.place]; if (!pl || !pl.group) continue;
      const g = sourcedProp(c.model, c.height); if (!g) continue;
      const ox = c.place !== 'castle' && !pl.joined ? pl.x : 0;   // (a place on its own plot: its spots are measured from the plot, as in treasures.js)
      const [x, z] = c.move === 'lily' ? c.pads[0] : c.home;
      g.position.set(x + ox, c.y || (c.move === 'lily' ? 0.06 : 0), z); g.rotation.y = Math.random() * 6.3; pl.group.add(g);
      g.traverse((o) => { if (o.isMesh) o.castShadow = false; });   // (no shadows: they are small, and the shadow map is the dearest part of a frame)
      const r = { c, g, ox, base: g.position.clone(), from: g.position.clone(), to: g.position.clone(), t: 1, wait: rnd(0.5, 3), jump: 0, pad: 0, state: 0 };
      K.addProp(g, 'critter:' + c.id, () => { r.jump = 1; Progress.update('met', (m) => (m || []).includes(c.model) ? m : [...(m || []), c.model], []); AudioSys[c.sound] && AudioSys[c.sound](); K.FX.burst(c.fx, g.position.clone().add(new THREE.Vector3(0, c.height + 0.2, 0)), c.fx === 'heart' ? 3 : 10); });
      this.list.push(r);
    }
    K.onTick((t, dt) => this.update(t, dt));
  },
  // a pet (version 83): it lives in the scene itself rather than in a place, and trots after its friend wherever they go
  addPet(c) {
    const g = sourcedProp(c.model, c.height); if (!g) return;
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); scene.add(g);
    const r = { c, g, pet: true, jump: 0, moving: 0 };
    K.addProp(g, 'critter:' + c.id, () => { r.jump = 1; AudioSys[c.sound] && AudioSys[c.sound](); Progress.update('met', (m) => (m || []).includes(c.model) ? m : [...(m || []), c.model], []); K.FX.burst(c.fx, g.position.clone().add(new THREE.Vector3(0, c.height + 0.2, 0)), 4); });
    this.list.push(r);
  },
  updatePet(r, t, dt) {
    const a = K.AGENTS.find((x) => x.id === r.c.follow), g = r.g; if (!a) { g.visible = false; return; }
    const ry = a.root.rotation.y, tx = a.pos.x - Math.sin(ry) * 0.85 + Math.cos(ry) * 0.55, tz = a.pos.z - Math.cos(ry) * 0.85 - Math.sin(ry) * 0.55;
    const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
    if (d > 7) { g.position.set(tx, 0, tz); r.moving = 0; }   // (through a door or a curtain: straight there)
    else if (d > 0.35) { const sp = Math.min(d * 2.6, 5) * dt; g.position.x += dx / d * Math.min(sp, d); g.position.z += dz / d * Math.min(sp, d); this.face(r, dx, dz); r.moving = Math.min(1, r.moving + dt * 4); }
    else { r.moving = Math.max(0, r.moving - dt * 3); const fx = a.pos.x - g.position.x, fz = a.pos.z - g.position.z; const want = Math.atan2(fx, fz); g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 4); }
    g.visible = K.viewOf(g.position.x, g.position.z) === K.View.place;
    let y = Math.abs(Math.sin(t * 13)) * 0.09 * r.moving;
    if (r.jump > 0) { r.jump = Math.max(0, r.jump - dt * 2.2); y += Math.sin((1 - r.jump) * Math.PI) * 0.45; }
    r.floor = (r.floor ?? 0) + ((a.pos.y > 1 ? a.pos.y : 0) - (r.floor ?? 0)) * Math.min(1, dt * 6);   // (up the stairs with her; a bench or a chair is not a floor)
    g.position.y = r.floor + y; g.rotation.z = Math.sin(t * 13) * 0.05 * r.moving;
  },
  face(r, dx, dz) { if (Math.abs(dx) + Math.abs(dz) > 1e-3) r.g.rotation.y = Math.atan2(dx, dz); },
  update(t, dt) {
    const D = K.Day;
    for (const r of this.list) {
      if (r.pet) { this.updatePet(r, t, dt); continue; }
      const { c, g } = r;
      g.visible = out(c, D); if (!g.visible) continue;
      let y = c.y || 0, squash = 1;
      if (c.move === 'hop' || c.move === 'waddle' || c.move === 'peek' || c.move === 'graze') {
        if (r.t >= 1) {   // pause, then off somewhere new
          if ((r.wait -= dt) <= 0) {
            r.from.copy(g.position);
            if (c.move === 'peek') { r.state = 1 - r.state; const [px, pz] = r.state ? c.out : c.home; r.to.set(px + r.ox, 0, pz); r.wait = r.state ? rnd(4, 7) : rnd(6, 12); }
            else { const a = rnd(0, 6.3), d = rnd(0.6, c.range); r.to.set(c.home[0] + r.ox + Math.cos(a) * d, 0, c.home[1] + Math.sin(a) * d); r.wait = c.move === 'hop' ? rnd(0.8, 2.6) : c.move === 'graze' ? rnd(4, 9) : rnd(2, 5); }
            r.t = 0; r.len = r.from.distanceTo(r.to); this.face(r, r.to.x - r.from.x, r.to.z - r.from.z);
          }
        } else {
          const sp = c.move === 'hop' ? 1.6 : c.move === 'peek' ? 2.2 : c.move === 'graze' ? 0.8 : 0.45;
          r.t = Math.min(1, r.t + dt * sp / Math.max(0.3, r.len)); g.position.lerpVectors(r.from, r.to, r.t);
          if (c.move === 'hop') { const k = (r.t * Math.max(1, Math.round(r.len / 0.6))) % 1; y = Math.sin(k * Math.PI) * 0.22; squash = 1 - Math.sin(k * Math.PI) * 0.08; }
          else if (c.move === 'waddle') g.rotation.z = Math.sin(t * 9) * 0.06;
          else if (c.move === 'graze') y = Math.abs(Math.sin(t * 7)) * 0.04;
          else { y = Math.abs(Math.sin(t * 12)) * 0.05; }
        }
      } else if (c.move === 'perch') {
        if ((r.wait -= dt) <= 0) { r.wait = rnd(1.5, 4); r.look = rnd(-1.2, 1.2); }
        g.rotation.y += ((r.look || 0) + 0.7 - g.rotation.y) * Math.min(1, dt * 3);
        y = c.y + Math.sin(t * 1.6) * 0.015;
      } else if (c.move === 'lily') {
        if (r.t >= 1) {
          if ((r.wait -= dt) <= 0) { r.from.copy(g.position); r.pad = (r.pad + 1 + Math.floor(Math.random() * (c.pads.length - 1))) % c.pads.length; const [px, pz] = c.pads[r.pad]; r.to.set(px + r.ox, 0.06, pz); r.t = 0; r.len = r.from.distanceTo(r.to); r.wait = rnd(3, 7); this.face(r, r.to.x - r.from.x, r.to.z - r.from.z); }
          y = 0.06;
        } else {
          r.t = Math.min(1, r.t + dt * 2.4 / Math.max(1, r.len)); g.position.lerpVectors(r.from, r.to, r.t); y = 0.06 + Math.sin(r.t * Math.PI) * (0.6 + r.len * 0.08);
          if (r.t >= 1) K.FX.burst('splash', g.position.clone(), 6);
        }
      }
      if (r.jump > 0) { r.jump = Math.max(0, r.jump - dt * 2.2); y += Math.sin((1 - r.jump) * Math.PI) * 0.45; }
      g.position.y = y; g.scale.set(1, squash, 1);
    }
  },
};

export { Critters };
