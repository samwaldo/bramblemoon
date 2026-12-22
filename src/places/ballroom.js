// The ballroom (version 27; inside the castle since version 95). It was a place of its own through golden doors at the
// end of the Long Gallery; now it is the middle of the Royal Wing across the moat (src/places/wing.js), a room you can
// see from the castle, through the Great Hall's golden doors. A marble dance floor under a chandelier, a piano (click it
// to start, or finish, the grand ball: everyone is called to dance and a waltz plays), a cake table, rose trees and a
// velvet bench. Built by buildWing() with the wing's kit.
import * as THREE from 'three';
import { TAU, V3, faceTo, pick, rand } from '../engine/util.js';
import { BALLROOM_LINES } from '../content/lines.js';
import { Batch, G, archWindowShape, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { canvasTex, star5 } from '../engine/textures.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
function useKit(k) { K = k; }

// the room: x -10..10, z -38.5..-24.5, its middle at (0, BZ); the dance floor in the middle
const BZ = -31.5;
const BR = { W: 20, D: 14, floorR: 3.7 };
const P = (lx, y, lz) => V3(lx, y, BZ + lz);
// the waltz that plays during the grand ball (AudioSys.mood)
const WALTZ = { bpm: 156, per: 6, waltz: true, root: 65, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'flute', arp: 'box', dens: 0.3 };

// ---------- the grand ball ----------
// Clicking the piano calls every friend to the ballroom to dance. It lasts until the piano is clicked again, or until
// everyone has drifted away.
const Ball = {
  on: false, t: 0,
  start() {
    if (this.on) return; this.on = true; this.t = 0;
    K.Speech.narrate(K.pickLine('narrator', BALLROOM_LINES.ball), 3);
    K.AGENTS.forEach((a, i) => { a.manualHold = 2; a.goTo('ballroom', { verb: 'dance', delay: 0.6 + i * 0.6 }); });
    K.lookAt(0, BZ, 22); AudioSys.mood = WALTZ;
  },
  stop() {
    if (!this.on) return; this.on = false;
    K.Speech.narrate(K.pickLine('narrator', BALLROOM_LINES.over), 3);
    for (const a of K.AGENTS) a.manualHold = 0;
    if (AudioSys.mood === WALTZ) AudioSys.mood = null;
    K.applySchedule(K.Day.slot, { force: true });
  },
  update(dt) {
    if (!this.on) return;
    this.t += dt;
    if (this.t > 30 && !K.AGENTS.some((a) => a.room === 'ballroom' || (a.dest && a.dest.room === 'ballroom'))) { this.on = false; if (AudioSys.mood === WALTZ) AudioSys.mood = null; }
  },
};

// A pair of tall golden doors under an arched, glowing fanlight (on the north wall: the balcony doors)
function goldDoors(parent, x, y, z, ang) {
  const d = new THREE.Group(); d.position.set(x, y, z); d.rotation.y = ang; parent.add(d);
  const w = 1.5, h = 1.75, cream = MAT.plain(0xfff1d8, { roughness: 0.55 });
  mesh(new THREE.ShapeGeometry(archWindowShape(w, h), 12), MAT.plain(0xffe9b0, { emissive: 0xffc46b, emissiveIntensity: 0.9 }), 0, 0, 0.012, d, { cast: false });
  mesh(boxGeo(w - 0.06, h, 0.05), cream, 0, h / 2, 0.03, d, { cast: false });
  mesh(boxGeo(0.04, h, 0.07), MAT.gold, 0, h / 2, 0.035, d, { cast: false });
  for (const sx of [-1, 1]) {
    for (const [py, ph] of [[0.5, 0.7], [1.3, 0.62]]) { mesh(boxGeo(0.5, ph, 0.02), MAT.gold, sx * 0.37, py, 0.058, d, { cast: false }); mesh(boxGeo(0.4, ph - 0.1, 0.02), cream, sx * 0.37, py, 0.066, d, { cast: false }); }
    mesh(G.sphLo, MAT.gold, sx * 0.1, 0.92, 0.1, d, { cast: false }).scale.setScalar(0.055);
  }
  mesh(boxGeo(w + 0.1, 0.06, 0.08), MAT.gold, 0, h, 0.04, d, { cast: false });
  mesh(K.archFrameGeo(w, h, 0.14, 0.1), MAT.gold, 0, 0, 0, d, { cast: false });
  return d;
}

function buildBallroom() {
  const b = new Batch(), hw = BR.W / 2, hd = BR.D / 2;
  b.push(0, 0, BZ);
  const rose = MAT.cloth(0xc2305e), night = MAT.plain(0x1c1626, { roughness: 0.25 });
  // ---- the floor: polished marble, with a painted rosette for the dance floor ----
  b.add(boxGeo(BR.W, 0.1, BR.D), std({ map: MAT.marble.map, color: 0xd9c3d6, roughness: 0.4 }), 0, -0.04, 0);
  const rosette = canvasTex(512, 512, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#fff4e2'; c.beginPath(); c.arc(m, m, m, 0, TAU); c.fill();
    for (const [r, col] of [[0.98, '#d9a441'], [0.93, '#f7c9d8'], [0.74, '#d9a441'], [0.71, '#fff4e2']]) { c.fillStyle = col; c.beginPath(); c.arc(m, m, m * r, 0, TAU); c.fill(); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.fillStyle = i % 2 ? '#e9a7c0' : '#c2305e'; c.beginPath(); c.ellipse(m + Math.cos(a) * m * 0.83, m + Math.sin(a) * m * 0.83, m * 0.085, m * 0.045, a, 0, TAU); c.fill(); }
    c.fillStyle = '#d9a441'; star5(c, m, m, m * 0.62, m * 0.26); c.fill();
    c.save(); c.translate(m, m); c.rotate(Math.PI / 5); c.fillStyle = '#c2305e'; star5(c, 0, 0, m * 0.42, m * 0.18); c.fill(); c.restore();
    c.fillStyle = '#fff4e2'; c.beginPath(); c.arc(m, m, m * 0.12, 0, TAU); c.fill();
    c.fillStyle = '#d9a441'; c.beginPath(); c.arc(m, m, m * 0.07, 0, TAU); c.fill();
  }, { repeat: false });
  K.flatCircle(BR.floorR, 0.014, std({ map: rosette, color: 0xe6d6da, roughness: 0.35 }), 0, BZ, K.world);
  // ---- the north wall: tall windows with rose curtains, and the golden balcony doors in the middle ----
  const N = K.SIDES.wN.deco, inZ = -hd + 0.38;
  for (const x of [-7.6, -4.4, 4.4, 7.6]) {
    K.addWindow(N, x, 1.1, BZ + inZ, 0, 1.0, 1.9, { frame: MAT.gold });
    for (const s of [-1, 1]) mesh(boxGeo(0.3, 2.6, 0.12), rose, x + s * 0.75, 1.9, BZ + inZ + 0.08, N);
  }
  const balcony = goldDoors(N, 0, 0, BZ + inZ, 0);
  const balHit = mesh(boxGeo(1.8, 2.2, 0.5), K.HIT_MAT, 0, 1.1, BZ + inZ + 0.3, K.world, { cast: false, receive: false });
  K.addProp(balHit, 'balconyDoors', () => { K.FX.burst('sparkle', P(0, 1.6, -hd + 1), 24, { color: 0xffe39a }); K.FX.burst('star', P(0, 2.2, -hd + 1), 8); AudioSys.sparkle(); });
  K.Glow.add(P(0, 1.9, -hd + 0.6), 0xffd98a, 1.2, 0.5);
  void balcony;
  // (version 100) the same doors on the outside, with two stone steps down to the north lawn: friends go out this way to
  // the postern in the outer wall, and on to Bramblemoon Forest and the Ice Kingdom (src/places/wilds.js)
  goldDoors(N, 0, 0, BZ - hd - 0.37, Math.PI);
  for (const [w, y, z] of [[2.6, 0.08, -0.55], [2.2, 0.16, -0.3]]) mesh(boxGeo(w, y * 2, 0.5), MAT.stoneCap || MAT.stone, 0, 0, BZ - hd + z - 0.2, K.world, { cast: false });
  for (const s of [-1, 1]) { mesh(cylGeo(0.32, 0.26, 0.5, 10), MAT.terracotta || MAT.stone, s * 1.7, 0.25, BZ - hd - 0.9, K.world, { cast: false }); mesh(G.sphLo, MAT.leafDark || MAT.leaf, s * 1.7, 0.85, BZ - hd - 0.9, K.world, { cast: false }).scale.setScalar(0.45); }
  // ---- the chandelier over the dance floor: two gold rings of candles and a spray of crystals (click it) ----
  const ch = new THREE.Group(); ch.position.set(0, 4.6, BZ); K.world.add(ch); ch.userData.keep = true;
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
  }
  cb.add(G.dodec, crystal, 0, -0.5, 0, 0, 0, 0, 0.16, 0.26, 0.16);
  cb.build(ch);
  ch.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noAO = true; } });
  K.Glow.add(P(0, 4.8, 0), 0xffe0a0, 1.8, 0.3);
  const chHit = mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.4, 10), K.HIT_MAT, 0, 0.1, 0, ch, { cast: false, receive: false });
  let twinkle = 0;
  K.addProp(chHit, 'chandelier', () => { twinkle = 2.5; K.FX.burst('sparkle', P(0, 4.4, 0), 36, { color: 0xfff0c0 }); K.FX.burst('star', P(0, 4.4, 0), 14); AudioSys.sparkle(); });
  K.addLight(0, 3.9, BZ, 0xffd9a0, 6, 14, 0.3);
  // candle stands at the corners of the dance floor
  for (const [x, z] of [[-4.6, -3.6], [4.6, -3.6], [-4.6, 3.6], [4.6, 3.6]]) {
    b.add(cylGeo(0.22, 0.28, 0.1, 10), MAT.gold, x, 0.05, z); b.add(G.cylLo, MAT.gold, x, 0.75, z, 0, 0, 0, 0.04, 1.4, 0.04);
    b.add(cylGeo(0.16, 0.05, 0.1, 10), MAT.gold, x, 1.48, z); b.add(G.cylLo, MAT.plain(0xfffaf0), x, 1.66, z, 0, 0, 0, 0.05, 0.26, 0.05); b.add(G.coneLo, MAT.fire, x, 1.88, z, 0, 0, 0, 0.06, 0.18, 0.06);
    K.Glow.add(P(x, 1.9, z), 0xffc070, 1.0, 0.5); K.blockCircle(x, BZ + z, 0.35);
  }
  // ---- the piano, in the north-west corner (click it to start, or finish, the grand ball) ----
  const px = -6.9, pz = -4.4;
  const piano = new THREE.Group(); piano.position.copy(P(px, 0, pz)); piano.rotation.y = 0.5; K.world.add(piano);
  const pb = new Batch();
  pb.add(boxGeo(1.5, 0.34, 1.0), night, 0, 0.82, 0);
  pb.add(G.cyl, night, 0, 0.82, -0.75, 0, 0, 0, 0.75, 0.34, 0.75);
  pb.add(boxGeo(1.36, 0.05, 0.24), MAT.plain(0xfffaf0), 0, 0.72, 0.6);
  for (let i = 0; i < 9; i++) pb.add(boxGeo(0.05, 0.04, 0.13), night, -0.56 + i * 0.14, 0.76, 0.55);
  pb.add(boxGeo(1.5, 0.12, 0.3), night, 0, 0.66, 0.6);
  for (const [x, z] of [[-0.65, 0.4], [0.65, 0.4], [0, -1.15]]) pb.add(G.cylLo, night, x, 0.33, z, 0, 0, 0, 0.06, 0.66, 0.06);
  pb.add(boxGeo(1.46, 0.04, 1.5), night, 0.2, 1.42, -0.3, 0, 0, 0.62);
  pb.add(G.cylLo, MAT.gold, -0.5, 1.2, -0.2, 0, 0, 0, 0.02, 0.5, 0.02);
  pb.add(boxGeo(0.7, 0.1, 0.36), rose, 0, 0.5, 1.15); for (const x of [-0.28, 0.28]) pb.add(G.cylLo, MAT.gold, x, 0.23, 1.15, 0, 0, 0, 0.035, 0.46, 0.035);
  pb.build(piano);
  K.addProp(piano, 'piano', () => { K.FX.burst('note', P(px, 1.7, pz), 12); AudioSys.sparkle(); if (Ball.on) Ball.stop(); else Ball.start(); });
  K.blockCircle(px, BZ + pz, 1.3);
  // ---- the cake table along the north wall, east of the balcony doors ----
  const tx = 5.9, tz = -5.7;
  K.table(b, tx, tz, 3.6, 1.0, 0.8, 0, MAT.woodPale);
  b.add(boxGeo(3.7, 0.03, 1.1), MAT.plain(0xfffaf4), tx, 0.815, tz);
  for (const [r, y, col] of [[0.42, 0.95, 0xfff4f8], [0.3, 1.19, 0xffd3e4], [0.19, 1.4, 0xfff4f8]]) b.add(cylGeo(r, r, 0.24, 20), MAT.plain(col), tx - 0.9, y, tz);
  b.add(G.sphLo, MAT.plain(0xe0305a), tx - 0.9, 1.58, tz, 0, 0, 0, 0.07, 0.07, 0.07);
  b.add(cylGeo(0.36, 0.22, 0.26, 16), MAT.plain(0xd8f0ff, { roughness: 0.15 }), tx + 0.8, 0.96, tz); b.add(cylGeo(0.32, 0.32, 0.03, 16), MAT.plain(0xff8fb4), tx + 0.8, 1.07, tz);
  for (const dx of [0.2, 1.45]) b.add(cylGeo(0.07, 0.05, 0.12, 8), MAT.plain(0xffe9a8), tx + dx, 0.89, tz + 0.3);
  K.block(tx - 1.9, BZ + tz - 0.6, tx + 1.9, BZ + tz + 0.6);
  // ---- rose trees in gold pots either side of the doors from the Great Hall ----
  for (const x of [-3.0, 3.0]) {
    const z = hd - 0.8;
    b.add(cylGeo(0.34, 0.26, 0.5, 12), MAT.gold, x, 0.25, z); b.add(G.cylLo, MAT.trunk, x, 0.85, z, 0, 0, 0, 0.05, 0.8, 0.05);
    b.add(G.ico, MAT.leaf, x, 1.5, z, 0, 0, 0, 0.55, 0.5, 0.55);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, e = 0.5 + (i % 3) * 0.35; b.add(G.sphLo, MAT.blossom, x + Math.cos(a) * 0.45 * Math.sin(e + 0.6), 1.5 + Math.cos(e + 0.6) * 0.42, z + Math.sin(a) * 0.45 * Math.sin(e + 0.6), 0, 0, 0, 0.11, 0.11, 0.11); }
    K.blockRound(x, BZ + z, 0.45);   // (version 142: blockRound, so the pots' own cells are kept clear)
  }
  // ---- a velvet bench under the windows, west of the balcony doors ----
  const bx = -3.4, bz = -6.0;
  b.add(boxGeo(2.6, 0.14, 0.7), rose, bx, 0.4, bz); b.add(boxGeo(2.6, 0.6, 0.12), rose, bx, 0.72, bz - 0.32);
  for (const dx of [-1.15, 1.15]) for (const dz of [-0.25, 0.25]) b.add(G.cylLo, MAT.gold, bx + dx, 0.17, bz + dz, 0, 0, 0, 0.04, 0.34, 0.04);
  K.block(bx - 1.35, BZ + bz - 0.4, bx + 1.35, BZ + bz + 0.35);
  b.pop();
  b.build(K.world);
  // ---- where friends go ----
  const sp = (lx, lz, o) => K.spot('ballroom', lx, BZ + lz, o);
  sp(0, 0, { face: 0, verbs: ['dance', 'magic'], sp: 'hf', owner: 'clementine' });   // the middle of the dance floor is Clementine's
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; sp(x, z, { face: faceTo(x, z, 0, 0), verbs: ['dance', 'magic', 'idle'], sp: 'hqf' }); }
  sp(px + 1.9, pz + 1.5, { face: faceTo(px + 1.9, pz + 1.5, 0.5, 0), verbs: ['sing', 'look'], sp: 'h', owner: 'julia' });   // Queen Julia sings by the piano
  sp(tx - 0.9, tz + 1.0, { face: Math.PI, verbs: ['eat', 'look'], sp: 'hqf' });
  sp(tx + 0.8, tz + 1.0, { face: Math.PI, verbs: ['eat', 'drink', 'look'], sp: 'hq' });
  for (const dx of [-0.6, 0.6]) sp(bx + dx, bz + 0.05, { y: 0.4, face: 0, verbs: ['sit', 'nap'], sp: 'hf', approach: [bx + dx, BZ + bz + 1.0], hop: 0.3, pose: 'bench' });
  sp(8.0, 4.8, { face: -Math.PI / 2, verbs: ['look', 'idle'], sp: 'hfq' });
  // ---- everything that moves ----
  let glint = 2;
  K.onTick((t, dt) => {
    Ball.update(dt);
    twinkle = Math.max(0, twinkle - dt);
    ch.rotation.y = Math.sin(t * 0.35) * 0.12 + twinkle * Math.sin(t * 9) * 0.03;
    glint -= dt * (Ball.on ? 3 : 1);
    if (glint <= 0 && K.View.place === 'castle') { glint = rand(1.6, 3.4); K.FX.burst('sparkle', P(rand(-1.2, 1.2), 4.5 + rand(-0.3, 0.3), rand(-1.2, 1.2)), Ball.on ? 6 : 3, { color: pick([0xfff0c0, 0xffd9f2, 0xffffff]) }); if (Ball.on) K.FX.burst('note', P(px, 1.7, pz), 2); }
  });
}

// a friend walking into the ballroom sometimes says so
function ballroomArrive(a) { const pool = BALLROOM_LINES.arrive[a.id]; if (!pool) return false; K.sayLine(a, K.pickLine(a.id, pool), 1); return true; }

export { Ball, BZ, buildBallroom, ballroomArrive, useKit };
