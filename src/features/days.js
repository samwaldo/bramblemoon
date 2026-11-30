// Days that are different (version 126; docs/roadmap.md, "a festival calendar"). Every day in Bramblemoon has something
// on, by the real calendar, so coming back tomorrow is different. Every third day is a birthday (src/features/birthday.js);
// the others go round:
//   market day: three more stalls of treats in the village square (tap one for a treat), and the villagers and some of the
//     castle friends spend the morning and midday at the market;
//   ball night: in the evening everyone goes to the ballroom to dance;
//   full moon: at night a big moon hangs in the sky, the Witch's Tower on the crag glows violet, bats flit round its roof,
//     and Moth goes up the crag to stargaze;
//   rainy day: showers come often, puddles lie on the meadow and in the village, and frogs hop about them (tap one).
// The storyteller says what is on soon after the gates open, the world map says it under its title, and a friend who
// loves it has a word if you tap them. `?day=market` (or ball, moon, rain) in the address makes it that day.
// main.js calls Days.init(kit) once the world is built: { PLACES, AGENTS, onTick, FX, addProp, narrate(text),
// say(agent, text), Weather, Day, spot(room, x, z, o), V3 }, Days.announce() when the gates open, asks Days.hello(agent)
// when a friend is tapped, Days.override(agent, slot) when the day's schedule is applied, and reads Days.bigMoon.
import * as THREE from 'three';
import { DAY_LINES } from '../content/lines.js';
import { AudioSys } from '../engine/audio.js';
import { TEX, canvasTex } from '../engine/textures.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const KINDS = ['market', 'moon', 'ball', 'rain'];
const NAMES = { market: 'Market day in the village', ball: 'A ball tonight in the ballroom', moon: 'A full moon tonight', rain: 'A rainy day, with puddles and frogs', birthday: 'A birthday party in the Great Hall' };
const ICONS = { market: '🧺', ball: '💃', moon: '🌕', rain: '🌧️', birthday: '🎂' };
// who loves each day, and says so when tapped
const FAN = { market: 'mum', ball: 'julia', moon: 'moth', rain: 'clementine' };

const Days = {
  kind: null, bigMoon: false,
  today(birthdayWho) {
    const q = /[?&]day=([a-z]+)/.exec(location.search); if (q && KINDS.includes(q[1])) return q[1];
    if (birthdayWho) return 'birthday';
    const day = Math.floor(Date.now() / 864e5 - new Date().getTimezoneOffset() / 1440);
    const n = Math.floor(day / 3) * 2 + (day % 3 === 2 ? 1 : 0); return KINDS[n % KINDS.length];   // (the two days in three without a birthday, in turn)
  },
  init(kit) {
    K = kit;
    this.kind = this.today(kit.birthday);
    if (this.kind === 'market') this.buildMarket();
    if (this.kind === 'moon') this.buildMoon();
    if (this.kind === 'rain') this.buildRain();
    this.bigMoon = this.kind === 'moon';
    if (this.kind === 'rain' && K.Weather) K.Weather.rainy = true;
  },
  label() { return this.kind ? `${ICONS[this.kind]} Today: ${NAMES[this.kind]}` : ''; },
  announce() { if (this.kind && DAY_LINES.announce[this.kind]) setTimeout(() => K.narrate(DAY_LINES.announce[this.kind]), 16000); },
  hello(a) { const fan = FAN[this.kind]; if (!fan || a.id !== fan || Math.random() < 0.5) return false; K.say(a, pick(DAY_LINES.fan[this.kind])); return true; },
  // the day's own plans, over the usual schedule: [room, verb] or null
  override(a, slot) {
    if (this.kind === 'market' && (slot === 0 || slot === 1) && (['mum', 'girl', 'stableboy'].includes(a.id) || (slot === 1 && ['clementine', 'julia', 'mochi'].includes(a.id)))) return ['village', 'look'];
    if (this.kind === 'ball' && slot === 2) return ['ballroom', 'dance'];
    if (this.kind === 'moon' && slot === 3 && a.id === 'moth') return ['crag', 'stargaze'];
    return null;
  },
  // ---- market day: three more stalls round the square, each with a striped awning and its goods ----
  buildMarket() {
    const V = K.PLACES.village; if (!V || !V.group) return;
    const cx = V.hub.x, cz = V.hub.z - 3.6;   // (the middle of the square: the hub is 3.6 in front of it)
    const stripes = (a, b) => canvasTex(64, 64, (g, w) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / 4, 0, w / 4, w); } });
    const wood = new THREE.MeshStandardMaterial({ color: 0xb07a52, roughness: 0.9 });
    const goods = { buns: [0xd8a05a, 0xe8b870], fruit: [0xe2557a, 0xf2a93a, 0x9fd18a], flowers: [0xff8fb8, 0xfff2b0, 0xc8a8ff] };
    [[2.3, 'buns', '#c8402e'], [3.5, 'fruit', '#2f8f8f'], [4.6, 'flowers', '#7a68d0']].forEach(([ang, kind, col]) => {
      const g = new THREE.Group(); g.position.set(cx + Math.cos(ang) * 6.6, 0, cz + Math.sin(ang) * 6.6); g.rotation.y = -ang - Math.PI / 2; g.userData.keep = true; V.group.add(g);
      const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
      add(new THREE.BoxGeometry(1.8, 0.1, 0.8), wood, 0, 0.8, 0);
      for (const [x, z] of [[-0.82, -0.32], [0.82, -0.32], [-0.82, 0.32], [0.82, 0.32]]) add(new THREE.BoxGeometry(0.08, 0.8, 0.08), wood, x, 0.4, z);
      for (const [x, z] of [[-0.85, -0.38], [0.85, -0.38]]) add(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 6), wood, x, 1.0, z);
      const aw = add(new THREE.BoxGeometry(2.1, 0.06, 1.1), new THREE.MeshStandardMaterial({ map: stripes(col, '#fff3d6'), roughness: 0.9 }), 0, 2.02, 0.1); aw.rotation.x = 0.28;
      const cols = goods[kind];
      for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(kind === 'buns' ? 0.12 : 0.1, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.6 }), -0.6 + (i % 5) * 0.3, 0.92, -0.15 + Math.floor(i / 5) * 0.28);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 1.2), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.1; g.add(hit);
      K.addProp(hit, 'stall:' + kind, () => { const p = g.position.clone().add(new THREE.Vector3(0, 1.4, 0)); K.FX.burst('heart', p, 6); K.FX.burst('sparkle', p, 10); AudioSys.pop && AudioSys.pop(); K.narrate(DAY_LINES.treat[kind]); });
      const s = K.spot('village', g.position.x + Math.cos(ang) * -1.2, g.position.z + Math.sin(ang) * -1.2, { face: Math.atan2(Math.cos(ang), Math.sin(ang)), verbs: ['eat', 'look'], sp: 'hqf' });
      s.approach = s.pos.clone();
    });
  },
  // ---- the full moon: the Witch's Tower glows violet and bats flit round its roof, at evening and at night ----
  buildMoon() {
    const C = K.PLACES.crag; if (!C || !C.group || !C.tower) return;
    const g = new THREE.Group(); g.userData.keep = true; g.userData.noAO = true; C.group.add(g);
    const top = new THREE.Vector3(C.tower.x, C.HT + C.tower.H, C.tower.z);
    const glowM = new THREE.SpriteMaterial({ map: TEX.glow, color: 0xb48cff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, sp = new THREE.Sprite(glowM); sp.position.copy(top).add(new THREE.Vector3(Math.cos(a) * (C.tower.R + 0.4), -2.6 + (k % 2) * 1.4, Math.sin(a) * (C.tower.R + 0.4))); sp.scale.setScalar(4.2); g.add(sp); }
    { const sp = new THREE.Sprite(glowM); sp.position.copy(top).add(new THREE.Vector3(0, 5.2, 0)); sp.scale.setScalar(7); g.add(sp); }   // (round the tower's sides and over its roof: under the roof it was hidden)
    const batGeo = new THREE.BufferGeometry(); batGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.35, 0.12, -0.1, -0.1, 0, 0.05, 0, 0, 0, 0.1, 0, 0.05, 0.35, 0.12, -0.1], 3)); batGeo.computeVertexNormals();
    const batM = new THREE.MeshBasicMaterial({ color: 0x241c34, side: THREE.DoubleSide });
    const bats = [];
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(batGeo, batM); b.scale.setScalar(2); g.add(b); bats.push({ b, a: i / 9 * Math.PI * 2, r: C.tower.R + 1.6 + (i % 3) * 1.1, h: top.y + 1.2 + (i % 4) * 0.9, sp: 0.6 + (i % 3) * 0.25 }); }
    K.onTick((t, dt) => {
      g.visible = K.Day.slot >= 2; if (!g.visible) return;
      for (const s of g.children) if (s.isSprite) s.material.opacity = 0.55 + Math.sin(t * 1.3) * 0.15;
      for (const q of bats) { q.a += dt * q.sp; q.b.position.set(top.x + Math.cos(q.a) * q.r, q.h + Math.sin(t * 2 + q.a) * 0.4, top.z + Math.sin(q.a) * q.r); q.b.rotation.y = -q.a; q.b.scale.y = 2 * (0.4 + Math.abs(Math.sin(t * 14 + q.a * 3))); }
    });
  },
  // ---- the rainy day: puddles on the meadow and in the village, and frogs hopping about them ----
  buildRain() {
    const castle = K.PLACES.castle, V = K.PLACES.village; if (!castle || !castle.group) return;
    const g = new THREE.Group(); g.userData.keep = true; castle.group.add(g);
    const puddleM = new THREE.MeshStandardMaterial({ color: 0x8fb8cc, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.8, depthWrite: false });
    const spots = [[-6, 19], [4, 21], [9, 25], [-10, 24], [-2, 26], [14, 20]];
    if (V && V.hub) for (const [dx, dz] of [[-3, -6], [4, -4], [6, 5], [-5, 6]]) spots.push([V.hub.x + dx, V.hub.z + dz]);
    const frogs = [];
    spots.forEach(([x, z], i) => {
      const geo = new THREE.CircleGeometry(1, 20); geo.rotateX(-Math.PI / 2);
      const p = new THREE.Mesh(geo, puddleM); p.position.set(x, 0.03 + i * 0.002, z); p.scale.set(0.9 + (i % 3) * 0.3, 1, 0.6 + (i % 2) * 0.3); p.rotation.y = i; p.userData.noAO = true; g.add(p);
      if (i % 2) return;
      const f = new THREE.Group(); f.position.set(x + 1.1, 0, z + 0.4); g.add(f);
      const green = new THREE.MeshStandardMaterial({ color: 0x6fcf6a, roughness: 0.6 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), black = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), green); body.scale.set(1, 0.7, 1.15); body.position.y = 0.14; f.add(body);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), white); e.position.set(s * 0.09, 0.28, 0.1); f.add(e); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), black); pu.position.set(s * 0.09, 0.29, 0.155); f.add(pu); }
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.2; f.add(hit);
      const rec = { f, home: f.position.clone(), hop: 0, next: 2 + Math.random() * 4, dir: Math.random() * 6 };
      K.addProp(hit, 'frog', () => { rec.hop = 1; rec.next = 0.1; AudioSys.pop && AudioSys.pop(); K.FX.burst('sparkle', f.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 6, { color: 0x9fe0a0 }); K.narrate(pick(DAY_LINES.frog)); });
      frogs.push(rec);
    });
    K.onTick((t, dt) => {
      for (const q of frogs) {
        if ((q.next -= dt) < 0 && q.hop <= 0) { q.hop = 1; q.next = 2 + Math.random() * 5; q.dir += (Math.random() - 0.5) * 2; }
        if (q.hop > 0) {
          q.hop = Math.max(0, q.hop - dt * 2.2); const k = 1 - q.hop;
          q.f.position.y = Math.sin(k * Math.PI) * 0.45;
          const nx = q.f.position.x + Math.sin(q.dir) * dt * 1.6, nz = q.f.position.z + Math.cos(q.dir) * dt * 1.6;
          if (Math.hypot(nx - q.home.x, nz - q.home.z) < 2.2) { q.f.position.x = nx; q.f.position.z = nz; } else q.dir += Math.PI;
          q.f.rotation.y = q.dir;
        }
      }
    });
  },
};

export { Days, NAMES as DAY_NAMES };
