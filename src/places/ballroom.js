// The ballroom (version 27), the first place built entirely through the places registry. Grand golden doors at the west
// end of the Long Gallery lead to it; friends come in at the top of a grand staircase and walk down onto a marble
// dance floor under a chandelier. Clicking the piano starts the grand ball: everyone is called to dance.
import * as THREE from 'three';
import { TAU, V3, faceTo, pick, rand } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { BALLROOM_LINES } from '../content/lines.js';
import { Batch, G, archWindowShape, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { canvasTex, star5 } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';

// What this file takes from the rest of the game until those parts are modules of their own. main.js fills these in
// (installKits) before the world is built; they are only used inside functions.
let AGENTS, Day, FX, Glow, HIT_MAT, LIGHTS, SIDES, Speech, View, addProp, addWindow, applySchedule, archFrameGeo, flatCircle, onTick, pickLine, sayLine, spot, table, world;
function useKit(k) { ({ AGENTS, Day, FX, Glow, HIT_MAT, LIGHTS, SIDES, Speech, View, addProp, addWindow, applySchedule, archFrameGeo, flatCircle, onTick, pickLine, sayLine, spot, table, world } = k); }

// The room is BR.W wide (x) and BR.D deep (z) with its floor at y = 0, centred on its plot (BALLROOM.x, 0).
const BR = { W: 20, D: 14, H: 4.6, floorR: 3.7, cz: 1.3 };
// the golden doors in the castle: at the west end of the Long Gallery, where the red carpet ends
const BDOOR = { out: V3(-15.5, 0, -1.0), in: V3(-16.4, 0, -1.0) };

const BALLROOM = definePlace({
  id: 'ballroom', name: 'Ballroom', floor: 1, key: 'b',
  // warm candlelight, the same at any time of day
  light: { sun: 0xfff0d8, sunI: 1.15, sky: 0xffe8cc, ground: 0x6a4a5c, hemiI: 0.7, amb: 0.16, exposure: 1.0, fog: 0x2a1c3a, env: 0.12,
    top: '#40306a', bot: '#171030', lift: [0.03, 0.012, 0.04], gain: [1.05, 1.0, 0.95], sat: 1.15, con: 1.05, vig: 0.4, bl: 0.4, bt: 1.05 },
  button: { icon: 'music', label: 'Ballroom', go: 'Go to the ballroom', back: 'Go back to the castle' },
  // a waltz plays while the camera is here (see AudioSys.schedule): three beats to the bar, oom-pah-pah
  music: { bpm: 156, per: 6, waltz: true, root: 65, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'flute', arp: 'box', dens: 0.3 },
  narration: BALLROOM_LINES.narrator,
  entrance: (x, z) => x < -16.2 && Math.abs(z + 1) < 0.75,   // the threshold of the golden doors
  overlay(mat, castleGrp) {
    const th = new THREE.PlaneGeometry(0.8, 1.5); th.rotateX(-Math.PI / 2);
    mesh(th, mat, -16.6, 0.05, -1.0, castleGrp, { cast: false, receive: false }).renderOrder = 3;
    const fl = new THREE.PlaneGeometry(BR.W, BR.D); fl.rotateX(-Math.PI / 2);
    mesh(fl, mat, this.x, 0.04, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = BALLROOM_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildBallroomDoor(); buildBallroom(); },
});
BALLROOM.camera = { home: [BALLROOM.x, 0.6, 0.4], zoom: 0.66, min: 17, max: 46, bounds: [BALLROOM.x - 10, BALLROOM.x + 10, -8, 8] };
BALLROOM.labelAt = [BALLROOM.x, 5.6, -5.5];
const BP = (lx, y, lz) => V3(BALLROOM.x + lx, y, lz);

// ---------- the grand ball ----------
// Clicking the piano calls every friend to the ballroom to dance. It lasts until the next change of time (like a
// tea party), or until the piano is clicked again.
const Ball = {
  on: false, t: 0,
  start() {
    if (this.on) return; this.on = true; this.t = 0;
    Speech.narrate(pickLine('narrator', BALLROOM_LINES.ball), 3);
    const hold = Day.secondsLeftInSlot() < 40 ? 2 : 1;
    AGENTS.forEach((a, i) => { a.manualHold = hold; a.goTo('ballroom', { verb: 'dance', delay: 0.6 + i * 0.6 }); });
    if (View.place !== 'ballroom') View.go('ballroom');
  },
  stop() {
    if (!this.on) return; this.on = false;
    Speech.narrate(pickLine('narrator', BALLROOM_LINES.over), 3);
    for (const a of AGENTS) a.manualHold = 0;
    applySchedule(Day.slot, { force: true });
  },
  update(dt) {
    if (!this.on) return;
    this.t += dt;
    // over once everyone has drifted away (the time of day changed and their day carried on)
    if (this.t > 30 && !AGENTS.some((a) => a.room === 'ballroom' || (a.dest && a.dest.room === 'ballroom'))) this.on = false;
  },
};

// A pair of tall golden doors under an arched, glowing fanlight. Used at both ends of the way in.
function goldDoors(parent, x, y, z, ang) {
  const d = new THREE.Group(); d.position.set(x, y, z); d.rotation.y = ang; parent.add(d);
  const w = 1.5, h = 1.75, cream = MAT.plain(0xfff1d8, { roughness: 0.55 });
  mesh(new THREE.ShapeGeometry(archWindowShape(w, h), 12), MAT.plain(0xffe9b0, { emissive: 0xffc46b, emissiveIntensity: 0.9 }), 0, 0, 0.012, d, { cast: false });   // the fanlight glows behind
  mesh(boxGeo(w - 0.06, h, 0.05), cream, 0, h / 2, 0.03, d, { cast: false });   // the two leaves
  mesh(boxGeo(0.04, h, 0.07), MAT.gold, 0, h / 2, 0.035, d, { cast: false });   // where they meet
  for (const sx of [-1, 1]) {
    for (const [py, ph] of [[0.5, 0.7], [1.3, 0.62]]) {   // gold-edged panels
      mesh(boxGeo(0.5, ph, 0.02), MAT.gold, sx * 0.37, py, 0.058, d, { cast: false });
      mesh(boxGeo(0.4, ph - 0.1, 0.02), cream, sx * 0.37, py, 0.066, d, { cast: false });
    }
    mesh(G.sphLo, MAT.gold, sx * 0.1, 0.92, 0.1, d, { cast: false }).scale.setScalar(0.055);   // handles
  }
  mesh(boxGeo(w + 0.1, 0.06, 0.08), MAT.gold, 0, h, 0.04, d, { cast: false });
  mesh(archFrameGeo(w, h, 0.14, 0.1), MAT.gold, 0, 0, 0, d, { cast: false });
  return d;
}
// the castle's side of the way in: the doors in the Long Gallery's west wall, which sink with that wall
function buildBallroomDoor() {
  goldDoors(SIDES.W.deco, -16.63, 0, BDOOR.in.z, Math.PI / 2);
  const hit = mesh(boxGeo(0.5, 2.5, 1.7), HIT_MAT, -16.45, 1.25, BDOOR.in.z, world, { cast: false, receive: false });
  addProp(hit, 'ballDoor', () => View.go('ballroom'));
  Glow.add(V3(-16.4, 2.1, BDOOR.in.z), 0xffd98a, 1.1, 0.5);
}

function buildBallroom() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; BALLROOM.group = g;
  const X = BALLROOM.x, hw = BR.W / 2, hd = BR.D / 2, H = BR.H, cz = BR.cz;
  const b = new Batch(); b.push(X, 0, 0);
  const plaster = std({ color: 0xf4dce8, roughness: 0.9 }), panel = std({ color: 0xfff6ec, roughness: 0.8 });
  const rose = MAT.cloth(0xc2305e), night = MAT.plain(0x1c1626, { roughness: 0.25 });
  // ---- the floor: polished marble on a pale stone slab, with a painted rosette for the dance floor ----
  b.add(boxGeo(BR.W, 0.1, BR.D), std({ map: MAT.marble.map, color: 0xd9c3d6, roughness: 0.4 }), 0, -0.05, 0);
  b.add(boxGeo(BR.W + 1.2, 1.1, BR.D + 1.2), MAT.stoneCap, 0, -0.65, 0);
  b.add(boxGeo(BR.W + 1.6, 0.3, BR.D + 1.6), MAT.gold, 0, -1.3, 0);
  const rosette = canvasTex(512, 512, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#fff4e2'; c.beginPath(); c.arc(m, m, m, 0, TAU); c.fill();
    for (const [r, col] of [[0.98, '#d9a441'], [0.93, '#f7c9d8'], [0.74, '#d9a441'], [0.71, '#fff4e2']]) { c.fillStyle = col; c.beginPath(); c.arc(m, m, m * r, 0, TAU); c.fill(); }
    for (let i = 0; i < 16; i++) {   // petals round the rim
      const a = i / 16 * TAU; c.fillStyle = i % 2 ? '#e9a7c0' : '#c2305e';
      c.beginPath(); c.ellipse(m + Math.cos(a) * m * 0.83, m + Math.sin(a) * m * 0.83, m * 0.085, m * 0.045, a, 0, TAU); c.fill();
    }
    c.fillStyle = '#d9a441'; star5(c, m, m, m * 0.62, m * 0.26); c.fill();
    c.save(); c.translate(m, m); c.rotate(Math.PI / 5); c.fillStyle = '#c2305e'; star5(c, 0, 0, m * 0.42, m * 0.18); c.fill(); c.restore();
    c.fillStyle = '#fff4e2'; c.beginPath(); c.arc(m, m, m * 0.12, 0, TAU); c.fill();
    c.fillStyle = '#d9a441'; c.beginPath(); c.arc(m, m, m * 0.07, 0, TAU); c.fill();
  }, { repeat: false });
  flatCircle(BR.floorR, 0.012, std({ map: rosette, color: 0xe6d6da, roughness: 0.35 }), X, cz, g);
  // ---- walls: blush plaster over pale panelling with gold rails; each sinks when it is between the camera and the room ----
  const wall = (n, x, z, len, ry) => {
    const grp = new THREE.Group(); grp.position.set(X + x, 0, z); g.add(grp);
    const wb = new Batch();
    wb.add(boxGeo(len, H, 0.5), plaster, 0, H / 2, 0, 0, ry, 0);
    wb.add(boxGeo(len, 1.1, 0.58), panel, 0, 0.55, 0, 0, ry, 0);
    wb.add(boxGeo(len, 0.1, 0.64), MAT.gold, 0, 1.15, 0, 0, ry, 0);
    wb.add(boxGeo(len, 0.22, 0.66), MAT.gold, 0, H - 0.1, 0, 0, ry, 0);
    wb.build(grp);
    const w = { group: grp, n, k: 1, deco: [] }; BALLROOM.walls.push(w); return w;
  };
  const wN = wall(V3(0, 0, -1), 0, -hd - 0.25, BR.W + 1, 0), wS = wall(V3(0, 0, 1), 0, hd + 0.25, BR.W + 1, 0);
  const wW = wall(V3(-1, 0, 0), -hw - 0.25, 0, BR.D, Math.PI / 2), wE = wall(V3(1, 0, 0), hw + 0.25, 0, BR.D, Math.PI / 2);
  g.updateMatrixWorld(true);
  // things hung on a wall are given in room coordinates and hide when the wall sinks
  const hang = (w, o) => { w.group.add(o); o.position.x -= w.group.position.x - X; o.position.z -= w.group.position.z; w.deco.push(o); return o; };
  // tall arched windows with rose curtains
  const win = (w, lx, lz, ang) => {
    hang(w, addWindow(g, lx, 1.35, lz, ang, 1.15, 2.2, { frame: MAT.gold }));
    const side = Math.abs(Math.cos(ang)) > 0.5 ? [1, 0] : [0, 1];   // which way "along the wall" runs
    for (const s of [-1, 1]) hang(w, mesh(boxGeo(side[0] ? 0.3 : 0.12, 3.0, side[0] ? 0.12 : 0.3), rose, lx + side[0] * s * 0.85 + (side[0] ? 0 : Math.sin(ang) * 0.08), 2.35, lz + side[1] * s * 0.85 + (side[0] ? Math.cos(ang) * 0.08 : 0), g));
  };
  for (const x of [-7.6, -4.4, 4.4, 7.6]) win(wN, x, -hd + 0.02, 0);
  for (const z of [-4.4, -0.6, 3.2, 6.0]) win(wW, -hw + 0.02, z, Math.PI / 2);
  for (const x of [-6, 0, 6]) win(wS, x, hd - 0.02, Math.PI);
  for (const z of [-4, 0, 4]) win(wE, hw - 0.02, z, -Math.PI / 2);
  // ---- the grand staircase: in through the golden doors at the top, down a red carpet to the dance floor ----
  const sz0 = -hd + 1.0;   // the front edge of the landing
  b.add(boxGeo(3.6, 1.8, 1.0), MAT.stoneCap, 0, 0.9, -hd + 0.5);
  for (let i = 0; i < 5; i++) { const top = 1.5 - i * 0.3; b.add(boxGeo(3.2, top, 0.5), MAT.stoneCap, 0, top / 2, sz0 + 0.25 + i * 0.5); b.add(boxGeo(1.5, 0.03, 0.5), rose, 0, top + 0.015, sz0 + 0.25 + i * 0.5); }
  b.add(boxGeo(1.5, 0.03, 1.0), rose, 0, 1.815, -hd + 0.5);
  b.add(boxGeo(1.5, 0.02, 2.0), rose, 0, 0.012, sz0 + 3.5);
  for (const sx of [-1, 1]) {   // gold balustrades with a ball on each newel post
    for (let i = 0; i <= 5; i++) { const y = 1.8 - i * 0.3, z = sz0 + (i === 0 ? 0 : -0.25 + i * 0.5); b.add(G.cylLo, MAT.gold, sx * 1.5, y + 0.4, z, 0, 0, 0, 0.045, 0.8, 0.045); }
    b.add(boxGeo(0.09, 0.07, 2.72), MAT.gold, sx * 1.5, 1.85, sz0 + 1.125, Math.atan2(1.5, 2.25), 0, 0);
    b.add(G.sph, MAT.gold, sx * 1.5, 1.2, sz0 + 2.25, 0, 0, 0, 0.14, 0.14, 0.14);
    b.add(G.sph, MAT.gold, sx * 1.5, 2.7, sz0, 0, 0, 0, 0.12, 0.12, 0.12);
  }
  hang(wN, goldDoors(g, 0, 1.8, -hd + 0.02, 0));
  const upHit = mesh(boxGeo(1.9, 2.2, 0.6), HIT_MAT, X, 2.8, -hd + 0.3, g, { cast: false, receive: false });
  addProp(upHit, 'ballDoorIn', () => View.go('castle'));
  BALLROOM.door = BP(0, 1.8, -hd + 0.45);
  BALLROOM.stair = [BP(0, 1.8, sz0 - 0.1), ...[0, 1, 2, 3, 4].map((i) => BP(0, 1.5 - i * 0.3, sz0 + 0.25 + i * 0.5))];
  BALLROOM.foot = BP(0, 0, sz0 + 3.1);
  // the way in: along the Long Gallery to the golden doors, through them, and down the grand staircase
  BALLROOM.portal = { outside: BDOOR.out, castleSide: [BDOOR.in], arrive: BALLROOM.door, placeSide: BALLROOM.stair, foot: BALLROOM.foot };
  // ---- the chandelier over the dance floor: two gold rings of candles and a spray of crystals (click it) ----
  const ch = new THREE.Group(); ch.position.set(X, 4.5, cz); g.add(ch);
  const cb = new Batch();
  cb.add(G.cylLo, MAT.gold, 0, 1.5, 0, 0, 0, 0, 0.035, 3.0, 0.035);
  const crystal = MAT.plain(0xfff6ff, { emissive: 0xffd9f2, emissiveIntensity: 0.9, roughness: 0.15 });
  for (const [r, y, n] of [[1.25, 0, 10], [0.7, 0.45, 6]]) {
    cb.add(new THREE.TorusGeometry(r, 0.045, 6, 28), MAT.gold, 0, y, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r;
      cb.add(G.cylLo, MAT.plain(0xfffaf0), x, y + 0.14, z, 0, 0, 0, 0.04, 0.24, 0.04);
      cb.add(G.coneLo, MAT.fire, x, y + 0.34, z, 0, 0, 0, 0.05, 0.16, 0.05);
      cb.add(G.dodec, crystal, x, y - 0.2, z, 0, 0, 0, 0.07, 0.12, 0.07);
    }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; cb.add(boxGeo(r, 0.03, 0.03), MAT.gold, Math.cos(a) * r / 2, y, Math.sin(a) * r / 2, 0, -a, 0); }
  }
  cb.add(G.dodec, crystal, 0, -0.5, 0, 0, 0, 0, 0.16, 0.26, 0.16);
  cb.build(ch);
  ch.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  Glow.add(BP(0, 4.7, cz), 0xffe0a0, 1.8, 0.3);
  const chHit = mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.4, 10), HIT_MAT, 0, 0.1, 0, ch, { cast: false, receive: false });
  let twinkle = 0;
  addProp(chHit, 'chandelier', () => { twinkle = 2.5; FX.burst('sparkle', BP(0, 4.3, cz), 36, { color: 0xfff0c0 }); FX.burst('star', BP(0, 4.3, cz), 14); AudioSys.sparkle(); });
  const light = (x, y, z, color, base, dist) => { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(X + x, y, z); g.add(l); LIGHTS.push({ l, base, day: 1, flicker: true, phase: Math.random() * 10 }); return l; };
  light(0, 3.9, cz, 0xffd9a0, 5, 14); light(-6.6, 2.4, -4.2, 0xffc890, 3.5, 9);
  // candle stands at the corners of the dance floor
  for (const [x, z] of [[-4.6, cz - 3.6], [4.6, cz - 3.6], [-4.6, cz + 3.6], [4.6, cz + 3.6]]) {
    b.add(cylGeo(0.22, 0.28, 0.1, 10), MAT.gold, x, 0.05, z); b.add(G.cylLo, MAT.gold, x, 0.75, z, 0, 0, 0, 0.04, 1.4, 0.04);
    b.add(cylGeo(0.16, 0.05, 0.1, 10), MAT.gold, x, 1.48, z); b.add(G.cylLo, MAT.plain(0xfffaf0), x, 1.66, z, 0, 0, 0, 0.05, 0.26, 0.05); b.add(G.coneLo, MAT.fire, x, 1.88, z, 0, 0, 0, 0.06, 0.18, 0.06);
    Glow.add(BP(x, 1.9, z), 0xffc070, 1.0, 0.5);
  }
  // ---- the piano (click it to start, or finish, the grand ball) ----
  const px = -6.9, pz = -4.3;
  const piano = new THREE.Group(); piano.position.set(X + px, 0, pz); piano.rotation.y = 0.5; g.add(piano);
  const pb = new Batch();
  pb.add(boxGeo(1.5, 0.34, 1.0), night, 0, 0.82, 0);
  pb.add(G.cyl, night, 0, 0.82, -0.75, 0, 0, 0, 0.75, 0.34, 0.75);
  pb.add(boxGeo(1.36, 0.05, 0.24), MAT.plain(0xfffaf0), 0, 0.72, 0.6);
  for (let i = 0; i < 9; i++) pb.add(boxGeo(0.05, 0.04, 0.13), night, -0.56 + i * 0.14, 0.76, 0.55);
  pb.add(boxGeo(1.5, 0.12, 0.3), night, 0, 0.66, 0.6);
  for (const [x, z] of [[-0.65, 0.4], [0.65, 0.4], [0, -1.15]]) pb.add(G.cylLo, night, x, 0.33, z, 0, 0, 0, 0.06, 0.66, 0.06);
  pb.add(boxGeo(1.46, 0.04, 1.5), night, 0.2, 1.42, -0.3, 0, 0, 0.62);   // the lid, propped open
  pb.add(G.cylLo, MAT.gold, -0.5, 1.2, -0.2, 0, 0, 0, 0.02, 0.5, 0.02);
  pb.add(boxGeo(0.7, 0.1, 0.36), rose, 0, 0.5, 1.15); for (const x of [-0.28, 0.28]) pb.add(G.cylLo, MAT.gold, x, 0.23, 1.15, 0, 0, 0, 0.035, 0.46, 0.035);   // the stool
  pb.build(piano);
  addProp(piano, 'piano', () => {
    FX.burst('note', BP(px, 1.7, pz), 12); AudioSys.sparkle();
    if (Ball.on) Ball.stop(); else Ball.start();
  });
  // ---- the banquet table along the west wall: a tall cake and a punch bowl ----
  const tx = -8.5, tz = 3.6;
  table(b, tx, tz, 1.1, 3.6, 0.8, 0, MAT.woodPale);
  b.add(boxGeo(1.2, 0.03, 3.7), MAT.plain(0xfffaf4), tx, 0.815, tz);
  for (const [r, y, col] of [[0.42, 0.95, 0xfff4f8], [0.3, 1.19, 0xffd3e4], [0.19, 1.4, 0xfff4f8]]) b.add(cylGeo(r, r, 0.24, 20), MAT.plain(col), tx, y, tz - 0.9);
  b.add(G.sphLo, MAT.plain(0xe0305a), tx, 1.58, tz - 0.9, 0, 0, 0, 0.07, 0.07, 0.07);
  b.add(cylGeo(0.36, 0.22, 0.26, 16), MAT.plain(0xd8f0ff, { roughness: 0.15 }), tx, 0.96, tz + 0.7); b.add(cylGeo(0.32, 0.32, 0.03, 16), MAT.plain(0xff8fb4), tx, 1.07, tz + 0.7);
  for (const dz of [-0.2, 0.25, 1.45]) b.add(cylGeo(0.07, 0.05, 0.12, 8), MAT.plain(0xffe9a8), tx + 0.3, 0.89, tz + dz);
  // ---- rose trees in gold pots at the foot of the stairs, and a velvet bench along the east wall ----
  for (const x of [-2.9, 2.9]) {
    const z = sz0 + 2.6;
    b.add(cylGeo(0.34, 0.26, 0.5, 12), MAT.gold, x, 0.25, z); b.add(G.cylLo, MAT.trunk, x, 0.85, z, 0, 0, 0, 0.05, 0.8, 0.05);
    b.add(G.ico, MAT.leaf, x, 1.5, z, 0, 0, 0, 0.55, 0.5, 0.55);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, e = 0.5 + (i % 3) * 0.35; b.add(G.sphLo, MAT.blossom, x + Math.cos(a) * 0.45 * Math.sin(e + 0.6), 1.5 + Math.cos(e + 0.6) * 0.42, z + Math.sin(a) * 0.45 * Math.sin(e + 0.6), 0, 0, 0, 0.11, 0.11, 0.11); }
  }
  const bx = 8.9, bz = 1.0;
  b.add(boxGeo(0.7, 0.14, 2.6), rose, bx, 0.4, bz); b.add(boxGeo(0.12, 0.6, 2.6), rose, bx + 0.32, 0.72, bz);
  for (const dz of [-1.15, 1.15]) for (const dx of [-0.25, 0.25]) b.add(G.cylLo, MAT.gold, bx + dx, 0.17, bz + dz, 0, 0, 0, 0.04, 0.34, 0.04);
  b.build(g);
  // ---- where friends can go ----
  BALLROOM.posts = [[X, -hd + 1.4, 1.75], [X + px, pz, 1.55], [X + tx, tz - 0.9, 1.05], [X + tx, tz + 0.9, 1.05], [X - 2.9, sz0 + 2.6, 0.6], [X + 2.9, sz0 + 2.6, 0.6], [X + bx, bz, 1.0]];
  BALLROOM.hub = BP(0, 0, -1.6);
  BALLROOM.wander = [BP(0, 0, cz), BP(3.6, 0, cz + 2.6), BP(-3.6, 0, cz + 2.8), BP(5.2, 0, -1.2), BP(-3.4, 0, -1.6), BP(0.4, 0, cz + 4.6), BP(7.0, 0, 2.0), BP(2.6, 0, -2.6)];
  spot('ballroom', X, cz, { face: 0, verbs: ['dance', 'magic'], sp: 'hf', owner: 'clementine' });   // the middle of the dance floor is Clementine's
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39, x = Math.cos(a) * 2.6, z = cz + Math.sin(a) * 2.6; spot('ballroom', X + x, z, { face: faceTo(x, z, 0, cz), verbs: ['dance', 'magic', 'idle'], sp: 'hqf' }); }
  spot('ballroom', X + px + 1.9, pz + 1.5, { face: faceTo(px + 1.9, pz + 1.5, 0.5, cz), verbs: ['sing', 'look'], sp: 'h', owner: 'julia' });   // Queen Julia sings by the piano
  spot('ballroom', X + tx + 1.15, tz - 0.9, { face: -Math.PI / 2, verbs: ['eat', 'look'], sp: 'hqf' });
  spot('ballroom', X + tx + 1.15, tz + 0.8, { face: -Math.PI / 2, verbs: ['eat', 'drink', 'look'], sp: 'hq' });
  spot('ballroom', X + 6.0, -hd + 1.1, { face: Math.PI, verbs: ['look', 'stargaze', 'idle'], sp: 'hfq' });
  for (const dz of [-0.6, 0.7]) spot('ballroom', X + bx - 0.05, bz + dz, { y: 0.4, face: -Math.PI / 2, verbs: ['sit', 'nap'], sp: 'hf', approach: [X + bx - 1.0, bz + dz], hop: 0.3, pose: 'bench' });
  // ---- everything that moves ----
  let glint = 2;
  onTick((t, dt) => {
    Ball.update(dt);
    if (View.place !== 'ballroom') return;
    twinkle = Math.max(0, twinkle - dt);
    ch.rotation.y = Math.sin(t * 0.35) * 0.12 + twinkle * Math.sin(t * 9) * 0.03;
    glint -= dt * (Ball.on ? 3 : 1);
    if (glint <= 0) { glint = rand(1.6, 3.4); FX.burst('sparkle', BP(rand(-1.2, 1.2), 4.4 + rand(-0.3, 0.3), cz + rand(-1.2, 1.2)), Ball.on ? 6 : 3, { color: pick([0xfff0c0, 0xffd9f2, 0xffffff]) }); if (Ball.on) FX.burst('note', BP(px, 1.7, pz), 2); }
  });
}

export { BALLROOM, Ball, useKit };
