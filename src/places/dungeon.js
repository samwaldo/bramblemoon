// The dungeon (version 14): its record in the places registry, the stairwell down to it in the Throne Room floor, and
// everything in it: two cells, Mr. Bones, Boo the ghost, glowing mushrooms, the spider and the mouse.
import * as THREE from 'three';
import { TAU, V3, damp, dampAngle, faceTo, mulberry32, pick, rand } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { DUNGEON_LINES } from '../content/lines.js';
import { Batch, G, archWindowShape, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, glowMat, std, toon } from '../engine/materials.js';
import { TEX, canvasTex, rrect } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';

// What this file takes from the rest of the game until those parts are modules of their own. main.js fills these in
// (installKits) before the world is built; they are only used inside functions.
let Cam, FX, Glow, HIT_MAT, LIGHTS, RESIDENTS, SB, View, addCandles, addProp, addTorch, archFrameGeo, barrel, block, blockAt, crate, fillLine, flatCircle, onTick, pickLine, residentSay, residentTalking, sayLine, spot, world;
function useKit(k) { ({ Cam, FX, Glow, HIT_MAT, LIGHTS, RESIDENTS, SB, View, addCandles, addProp, addTorch, archFrameGeo, barrel, block, blockAt, crate, fillLine, flatCircle, onTick, pickLine, residentSay, residentTalking, sayLine, spot, world } = k); }

// The dungeon's floor is at y = 0, centred on (DG.x, 0), on its own plot (see src/engine/places.js).
const DG = { x: 200, W: 16, D: 11, H: 4.0 };

// the stairwell down to it: a hole in the Throne Room floor, two cells wide and three long, stepping down northward
const SW = { x0: -7, x1: -5, z0: -7.5, z1: -4.5, depth: 1.5 };
const inStairwell = (x, z) => x > SW.x0 && x < SW.x1 && z > SW.z0 && z < SW.z1;

// the stairwell: from the top step in the Throne Room down six steps to the dark doorway at the bottom
const DSTAIR = { top: V3(-6, 0, -3.95), down: [] };
for (let i = 0; i < 6; i++) DSTAIR.down.push(V3(-6, -(i + 1) * SW.depth / 6, SW.z1 - 0.25 - i * 0.5));

// ---------- the dungeon ----------
// Down the stairwell in the Throne Room floor. Built at DG.x (see the map notes) and shown only when the camera is
// down there. Two residents live in it: Boo the friendly ghost and Mr. Bones, a skeleton who likes his cell.
const DUNGEON = definePlace({
  id: 'dungeon', name: 'Dungeon', floor: -1, x: DG.x, key: 'g',
  camera: { home: [DG.x, 0, 0.9], zoom: 0.5, min: 14, max: 40, bounds: [DG.x - 9, DG.x + 9, -7, 8] },
  labelAt: [DG.x, 4.6, -0.5],
  button: { icon: 'ghost', label: 'Dungeon', go: 'Go down to the dungeon', back: 'Go back up to the castle' },
  // dim violet light from above, warm torches, glowing mushrooms: the same at any time of day
  light: { sun: 0xa898ff, sunI: 1.0, sky: 0x7a6ab8, ground: 0x2a1d38, hemiI: 0.6, amb: 0.12, exposure: 1.12, fog: 0x1a1328, env: 0.06,
    top: '#2a1f45', bot: '#0c0915', lift: [0.035, 0.0, 0.07], gain: [1.05, 0.97, 1.02], sat: 1.12, con: 1.08, vig: 0.55, bl: 0.75, bt: 0.8 },
  narration: DUNGEON_LINES.narrator,
  entrance: (x, z) => inStairwell(x, z),   // the stairwell in the Throne Room floor
  overlay(mat, castleGrp) {   // over the stairwell in the castle, and over the whole dungeon floor down there
    const sw = new THREE.PlaneGeometry(SW.x1 - SW.x0, SW.z1 - SW.z0); sw.rotateX(-Math.PI / 2);
    mesh(sw, mat, (SW.x0 + SW.x1) / 2, 0.05, (SW.z0 + SW.z1) / 2, castleGrp, { cast: false, receive: false }).renderOrder = 3;
    const fl = new THREE.PlaneGeometry(DG.W, DG.D); fl.rotateX(-Math.PI / 2);
    mesh(fl, mat, DG.x, 0.03, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) {   // Boo often says hello back
    const pool = DUNGEON_LINES.arrive[a.id]; if (!pool) return false;
    sayLine(a, pickLine(a.id, pool), 1, { onEnd: () => { if (Math.random() < 0.6) residentSay('ghost', pickLine('ghost', DUNGEON_LINES.ghostHi, (t) => fillLine(t, a, null)), 1); } });
    return true;
  },
  door: null, stair: [], foot: null,   // its own door at the top of its stair, the stair, and the first point on the floor (set in buildDungeon)
  build() { buildStairwell(); buildDungeon(); },
});
const DW = (lx, y, lz) => V3(DG.x + lx, y, lz);

// the stairwell in the Throne Room: a hole with six steps down to a dark doorway, a stone lip and a ghost-sign lantern
function buildStairwell() {
  const b = SB, cx = (SW.x0 + SW.x1) / 2, w = SW.x1 - SW.x0, len = SW.z1 - SW.z0, bot = -1.85;
  for (let i = 0; i < 6; i++) {
    const top = -(i + 1) * SW.depth / 6, z1 = SW.z1 - i * 0.5;
    b.add(boxGeo(w, top - bot, 0.5), MAT.stoneCap, cx, (top + bot) / 2, z1 - 0.25);
  }
  for (const [x, z, sx, sz] of [[SW.x0 + 0.05, (SW.z0 + SW.z1) / 2, 0.1, len], [SW.x1 - 0.05, (SW.z0 + SW.z1) / 2, 0.1, len], [cx, SW.z0 + 0.05, w, 0.1]]) b.add(boxGeo(sx, 1.9, sz), MAT.stoneDark, x, -0.95, z);
  const arch = mesh(new THREE.ShapeGeometry(archWindowShape(1.3, 1.45), 10), new THREE.MeshBasicMaterial({ color: 0x0b0814 }), cx, -SW.depth, SW.z0 + 0.11, world, { cast: false });
  arch.userData.noAO = true;
  for (const [x, z, sx, sz] of [[SW.x0 - 0.08, (SW.z0 + SW.z1) / 2, 0.16, len], [SW.x1 + 0.08, (SW.z0 + SW.z1) / 2, 0.16, len], [cx, SW.z0 - 0.08, w + 0.32, 0.16]]) b.add(boxGeo(sx, 0.14, sz), MAT.stoneCap, x, 0.07, z);
  // a lantern with a little ghost on its sign, so everyone knows what's down there
  const lx = -7.5, lz = -4.0;
  b.add(cylGeo(0.06, 0.08, 1.7, 8), MAT.iron, lx, 0.85, lz); b.add(cylGeo(0.2, 0.24, 0.1, 10), MAT.iron, lx, 0.05, lz);
  b.add(boxGeo(0.5, 0.05, 0.05), MAT.iron, lx + 0.22, 1.66, lz);
  const lan = mesh(boxGeo(0.22, 0.3, 0.22), MAT.plain(0x9cffd0, { emissive: 0x4dffa8, emissiveIntensity: 1.2 }), lx + 0.42, 1.45, lz, world, { cast: false });
  lan.userData.noAO = true;
  b.add(boxGeo(0.28, 0.05, 0.28), MAT.iron, lx + 0.42, 1.62, lz); b.add(boxGeo(0.28, 0.05, 0.28), MAT.iron, lx + 0.42, 1.28, lz);
  Glow.add(V3(lx + 0.42, 1.45, lz), 0x7dffc0, 1.0, 0.6);
  const signTex = canvasTex(128, 96, (g, W, H) => {
    g.fillStyle = '#3a2a4a'; rrect(g, 0, 0, W, H, 14); g.fill(); g.fillStyle = '#6b4a7a'; rrect(g, 6, 6, W - 12, H - 12, 10); g.fill();
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.moveTo(40, 80); g.lineTo(40, 42); g.arc(64, 42, 24, Math.PI, 0); g.lineTo(88, 80);
    for (let i = 0; i < 4; i++) g.lineTo(88 - (i + 0.5) * 12, i % 2 ? 80 : 72); g.closePath(); g.fill();
    g.fillStyle = '#2a1d3a'; g.beginPath(); g.ellipse(56, 44, 4, 6, 0, 0, TAU); g.ellipse(72, 44, 4, 6, 0, 0, TAU); g.fill();
  }, { repeat: false });
  const sign = mesh(new THREE.BoxGeometry(0.5, 0.38, 0.04), [MAT.woodDark, MAT.woodDark, MAT.woodDark, MAT.woodDark, std({ map: signTex, roughness: 0.8 }), std({ map: signTex, roughness: 0.8 })], lx, 1.15, lz + 0.09, world);
  sign.rotation.y = 0.2;
  blockAt(lx, lz);
  block(SW.x0, SW.z0, SW.x1, SW.z1);
  const hit = mesh(boxGeo(w, 0.5, len), HIT_MAT, cx, 0.1, (SW.z0 + SW.z1) / 2, world, { cast: false, receive: false });
  addProp(hit, 'stairs', () => View.go('dungeon'));
}

function buildDungeon() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; DUNGEON.group = g;
  const X = DG.x, hw = DG.W / 2, hd = DG.D / 2, H = DG.H;
  const b = new Batch(); b.push(X, 0, 0);
  const dStone = std({ map: TEX.stone, color: 0xa69cbf, roughness: 0.95 });
  const dCap = std({ map: TEX.stone, color: 0xc4bad6, roughness: 0.9 });
  const dFloor = std({ map: TEX.flag, color: 0x958ca8, roughness: 0.9 });
  const bone = std({ color: 0xf2e8d2, roughness: 0.55 });
  // the floor and the lump of rock it sits in, hanging in the dark
  b.add(boxGeo(DG.W, 0.1, DG.D), dFloor, 0, -0.05, 0);
  b.add(boxGeo(DG.W + 1.1, 1.4, DG.D + 1.1), MAT.earth, 0, -0.8, 0);
  const cone = new THREE.ConeGeometry(1, 1, 12, 4, true); cone.rotateX(Math.PI);
  const cp = cone.attributes.position, rr = mulberry32(31);
  for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); if (y < 0.49) { cp.setX(i, cp.getX(i) * (1 + (rr() - 0.5) * 0.3)); cp.setZ(i, cp.getZ(i) * (1 + (rr() - 0.5) * 0.3)); } }
  cone.computeVertexNormals();
  mesh(cone, MAT.rockDark, X, -1.5 - 3.5, 0, g, { cast: false }).scale.set(hw * 1.45, 7, hd * 1.5);
  // walls: each sinks out of the way when it's between the camera and the room
  const wall = (n, x, z, len, ry) => {
    const grp = new THREE.Group(); grp.position.set(X + x, 0, z); g.add(grp);
    const wb = new Batch();
    wb.add(boxGeo(len, H, 0.5), dStone, 0, H / 2, 0, 0, ry, 0);
    wb.add(boxGeo(len + 0.02, 0.4, 0.66), MAT.stoneDark, 0, 0.2, 0, 0, ry, 0);
    wb.add(boxGeo(len + 0.03, 0.18, 0.62), dCap, 0, H - 0.078, 0, 0, ry, 0);
    wb.build(grp);
    const w = { group: grp, n, k: 1, deco: [] }; DUNGEON.walls.push(w); return w;
  };
  const wN = wall(V3(0, 0, -1), 0, -hd - 0.25, DG.W + 1, 0), wS = wall(V3(0, 0, 1), 0, hd + 0.25, DG.W + 1, 0);
  const wW = wall(V3(-1, 0, 0), -hw - 0.25, 0, DG.D, Math.PI / 2), wE = wall(V3(1, 0, 0), hw + 0.25, 0, DG.D, Math.PI / 2);
  g.updateMatrixWorld(true);
  const deco = (w, o) => { w.group.add(o); o.position.x -= w.group.position.x; o.position.z -= w.group.position.z; w.deco.push(o); return o; };   // o placed in dungeon coordinates
  // torches on every wall, with two warm lights between them
  const torch = (w, lx, y, lz, ang) => { const before = w.group.children.length; const t = addTorch(w.group, lx + X - w.group.position.x, y, lz - w.group.position.z, ang); t.wall = w; w.deco.push(...w.group.children.slice(before)); };
  torch(wN, 0.6, 2.7, -hd, 0); torch(wN, 4.2, 3.0, -hd, 0); torch(wE, hw, 2.7, 1.4, -Math.PI / 2); torch(wS, -1.6, 2.7, hd, Math.PI); torch(wW, -hw, 2.7, 4.0, Math.PI / 2);
  const light = (x, y, z, color, base, dist, fl = true) => { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(X + x, y, z); g.add(l); LIGHTS.push({ l, base, day: 1, flicker: fl, phase: Math.random() * 10 }); return l; };
  light(0.5, 2.6, -3.6, 0xffa560, 9, 10); light(5.2, 2.6, 2.2, 0xffa560, 8, 10);
  // ---- the stair down from the doorway (top right of the back wall) ----
  b.add(boxGeo(1.8, 1.8, 1.3), dCap, 7.1, 0.9, -hd + 0.67);
  for (let i = 0; i < 5; i++) { const top = 1.5 - i * 0.3; b.add(boxGeo(0.6, top, 1.3), dCap, 5.9 - i * 0.6, top / 2, -hd + 0.65); }
  const doorDark = mesh(new THREE.ShapeGeometry(archWindowShape(1.25, 1.75), 10), new THREE.MeshBasicMaterial({ color: 0x07050c }), X + 7.1, 1.8, -hd + 0.015, g, { cast: false }); doorDark.userData.noAO = true; deco(wN, doorDark);
  deco(wN, mesh(archFrameGeo(1.25, 1.75, 0.16, 0.12), dCap, X + 7.1, 1.8, -hd, g));
  DUNGEON.door = DW(7.1, 1.8, -hd + 0.45);
  DUNGEON.stair = [DW(6.5, 1.8, -hd + 0.65), ...[0, 1, 2, 3, 4].map((i) => DW(5.9 - i * 0.6, 1.5 - i * 0.3, -hd + 0.65))];
  DUNGEON.foot = DW(2.6, 0, -hd + 0.95);
  // the way in: to the top of the stairwell in the Throne Room, down its steps, through the dark doorway, down the dungeon's own stair
  DUNGEON.portal = { outside: DSTAIR.top, castleSide: DSTAIR.down, arrive: DUNGEON.door, placeSide: DUNGEON.stair, foot: DUNGEON.foot };
  const upHit = mesh(boxGeo(5.6, 1.9, 1.4), HIT_MAT, X + 5.4, 0.95, -hd + 0.65, g, { cast: false, receive: false });
  addProp(upHit, 'stairsUp', () => View.go('castle'));
  // ---- two jail cells along the left wall ----
  const barX = -4.6, cellA = [-hd, -1.45], cellB = [-1.45, 2.65];
  b.add(boxGeo(hw + barX, 2.7, 0.3), dStone, (-hw + barX) / 2, 1.35, cellA[1]); b.add(boxGeo(hw + barX, 2.7, 0.3), dStone, (-hw + barX) / 2, 1.35, cellB[1]);
  b.add(boxGeo(hw + barX + 0.1, 0.12, 0.42), dCap, (-hw + barX) / 2, 2.76, cellA[1]); b.add(boxGeo(hw + barX + 0.1, 0.12, 0.42), dCap, (-hw + barX) / 2, 2.76, cellB[1]);
  const bars = (bb, z0, z1, x = 0) => {
    for (let z = z0 + 0.16; z < z1 - 0.05; z += 0.3) bb.add(G.cylLo, MAT.iron, x, 1.25, z, 0, 0, 0, 0.04, 2.5, 0.04);
    for (const y of [0.12, 1.25, 2.42]) bb.add(boxGeo(0.06, 0.08, z1 - z0), MAT.iron, x, y, (z0 + z1) / 2);
  };
  b.pop(); b.push(X + barX, 0, 0);
  bars(b, -hd, -3.3); bars(b, -2.1, 0.1); bars(b, 1.3, cellB[1]);
  b.pop(); b.push(X, 0, 0);
  const cellDoor = (z0, z1, ang) => {   // hinged at z1, swinging into the room
    const d = new THREE.Group(); d.position.set(X + barX, 0, z1); g.add(d);
    const db = new Batch(); bars(db, -(z1 - z0), 0); db.add(cylGeo(0.07, 0.07, 2.55, 8), MAT.iron, 0, 1.27, -0.02); db.build(d);
    d.add(mesh(boxGeo(0.1, 0.16, 0.12), MAT.gold, 0.02, 1.25, -(z1 - z0) + 0.12, null));
    d.rotation.y = ang; return d;
  };
  const doorA = cellDoor(-3.3, -2.1, 0), doorB = cellDoor(0.1, 1.3, Math.PI - 0.05); doorB.position.x += 0.1;
  let doorOpen = 0, doorWant = 0;
  addProp(doorA, 'cellDoor', () => {
    doorWant = doorWant ? 0 : 1; AudioSys.creak(); bonesWave = 2.2;
    if (doorWant) residentSay('bones', pick(DUNGEON_LINES.bonesDoor), 2);
  });
  // straw bed in the open cell
  b.add(G.sph, MAT.hay, -6.5, 0.05, 0.6, 0, 0.3, 0, 0.95, 0.28, 0.75);
  for (let i = 0; i < 14; i++) b.add(boxGeo(0.3, 0.02, 0.03), MAT.hay, -6.5 + rand(-1.3, 1.3), 0.02, 0.6 + rand(-1.4, 1.4), 0, rand(0, TAU), 0);
  // ---- Mr. Bones on his bench in the closed cell ----
  b.add(boxGeo(0.55, 0.45, 1.5), MAT.woodDark, -7.45, 0.225, -3.4);
  const sk = new THREE.Group(); sk.position.set(X - 7.25, 0, -3.4); sk.rotation.y = Math.PI / 2; g.add(sk);
  const sb = (geo, x, y, z, sx, sy, sz, parent = sk, mat = bone) => { const m = mesh(geo, mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
  sb(G.sph, 0, 0.56, 0.02, 0.19, 0.1, 0.13);
  sb(G.cylLo, 0, 0.88, -0.02, 0.045, 0.66, 0.045);
  for (const [y, r] of [[0.82, 0.17], [0.94, 0.19], [1.06, 0.18]]) { const rib = mesh(new THREE.TorusGeometry(r, 0.028, 6, 18), bone, 0, y, 0.02, sk); rib.rotation.x = Math.PI / 2; rib.scale.set(1, 0.8, 1); }
  sb(boxGeo(0.06, 0.3, 0.04), 0, 0.95, 0.18, 1, 1, 1);
  const bow = new THREE.Group(); bow.position.set(0, 1.2, 0.12); sk.add(bow);
  const bowM = MAT.plain(0x8a3fd0, { roughness: 0.5 });
  for (const sx of [-1, 1]) { const c = mesh(G.coneLo, bowM, sx * 0.07, 0, 0, bow); c.scale.set(0.06, 0.12, 0.06); c.rotation.z = sx * Math.PI / 2; }
  sb(G.sphLo, 0, 0, 0.01, 0.035, 0.035, 0.035, bow, bowM);
  const head = new THREE.Group(); head.position.set(0, 1.24, 0); sk.add(head);
  sb(G.sph, 0, 0.2, 0, 0.25, 0.24, 0.26, head);
  const dark = MAT.plain(0x1c1426, { roughness: 1 });
  for (const sx of [-1, 1]) sb(G.sphLo, sx * 0.095, 0.22, 0.2, 0.07, 0.085, 0.05, head, dark);
  sb(G.coneLo, 0, 0.12, 0.245, 0.03, 0.05, 0.02, head, dark).rotation.x = Math.PI;
  const jaw = new THREE.Group(); jaw.position.set(0, 0.04, -0.04); head.add(jaw);
  sb(boxGeo(0.28, 0.08, 0.24, 2), 0, 0, 0.1, 1, 1, 1, jaw);
  sb(boxGeo(0.2, 0.012, 0.01), 0, 0.03, 0.225, 1, 1, 1, jaw, dark);
  const limb = (parent, len, r = 0.035) => { const m = mesh(G.cylLo, bone, 0, -len / 2, 0, parent); m.scale.set(r, len, r); mesh(G.sphLo, bone, 0, -len, 0, parent).scale.setScalar(r * 1.5); return m; };
  const arms = [];
  for (const sx of [-1, 1]) {
    const up = new THREE.Group(); up.position.set(sx * 0.22, 1.12, 0); sk.add(up); limb(up, 0.3);
    const lo = new THREE.Group(); lo.position.set(0, -0.3, 0); up.add(lo); limb(lo, 0.28, 0.03); sb(G.sphLo, 0, -0.32, 0, 0.06, 0.04, 0.07, lo);
    up.rotation.set(-0.35, 0, sx * 0.12); lo.rotation.x = -1.0; arms.push({ up, lo });
  }
  const feet = [];
  for (const sx of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(sx * 0.1, 0.52, 0.02); th.rotation.x = -Math.PI / 2; sk.add(th); limb(th, 0.38, 0.04);
    const sh = new THREE.Group(); sh.position.set(0, -0.38, 0); sh.rotation.x = Math.PI / 2; th.add(sh); limb(sh, 0.42, 0.035);
    const ft = sb(boxGeo(0.1, 0.05, 0.18), 0, -0.45, 0.06, 1, 1, 1, sh); feet.push(ft);
  }
  let bonesWave = 0, bonesRattle = 0;
  addProp(sk, 'bones', () => { bonesWave = 2.5; bonesRattle = 0.8; AudioSys.rattle(); residentSay('bones', pick(DUNGEON_LINES.bones)); });
  // ---- glowing mushrooms by the back wall ----
  const shroomCols = [[0x4fffd8, 0xb06bff, 0x7dff6a], [0xff7ad8, 0x6bb8ff, 0xffe066], [0x9b7bff, 0x4fffd8, 0xff9f5a]];
  const shroomMats = [0, 1, 2].map((i) => std({ color: shroomCols[0][i], emissive: shroomCols[0][i], emissiveIntensity: 0.5, roughness: 0.4 }));
  const shroom = new THREE.Group(); shroom.position.set(X - 2.3, 0, -hd + 0.55); g.add(shroom);
  const shroomGlows = [];
  for (const [x, z, s, m] of [[0, 0, 1, 0], [0.55, 0.2, 0.7, 1], [-0.5, 0.15, 0.6, 2], [0.95, -0.05, 0.45, 2], [-0.85, 0.3, 0.4, 1], [0.25, 0.5, 0.35, 0]]) {
    mesh(cylGeo(0.07 * s, 0.1 * s, 0.6 * s, 8), MAT.plain(0xf3ead8), x, 0.3 * s, z, shroom);
    const cap = mesh(new THREE.SphereGeometry(0.34 * s, 16, 8, 0, TAU, 0, Math.PI / 2), shroomMats[m], x, 0.58 * s, z, shroom); cap.scale.y = 0.75;
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + x; mesh(G.sphLo, MAT.plain(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), x + Math.cos(a) * 0.2 * s, 0.7 * s, z + Math.sin(a) * 0.2 * s, shroom, { cast: false }).scale.setScalar(0.04 * s); }
    if (s > 0.55) { const gl = new THREE.Sprite(glowMat(shroomCols[0][m], 0.22)); gl.position.set(x, 0.65 * s, z); gl.scale.setScalar(1.6 * s); shroom.add(gl); shroomGlows.push({ gl, m }); }
  }
  const shroomLight = light(-2.3, 1.1, -hd + 1.3, 0x4fffd8, 5, 6, false);
  let shroomSet = 0, shroomPuff = 0;
  addProp(shroom, 'mushrooms', () => {
    shroomSet = (shroomSet + 1) % shroomCols.length; shroomPuff = 1;
    shroomMats.forEach((m, i) => { m.color.set(shroomCols[shroomSet][i]); m.emissive.set(shroomCols[shroomSet][i]); });
    shroomGlows.forEach((s) => s.gl.material.color.set(shroomCols[shroomSet][s.m])); shroomLight.color.set(shroomCols[shroomSet][0]);
    for (let i = 0; i < 24; i++) FX.emit('firefly', DW(-2.3 + rand(-0.8, 0.8), rand(0.4, 1.0), -hd + 0.6 + rand(-0.3, 0.5)), { color: pick(shroomCols[shroomSet]), lifeMul: 0.6 });
    AudioSys.chime(shroomSet);
  });
  // ---- chains and shackles on the back wall ----
  const chain = (lx, y0, n) => {
    const cg = new THREE.Group(); cg.position.set(X + lx, 0, -hd + 0.08); g.add(cg);
    for (let i = 0; i < n; i++) { const l = mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), MAT.iron, 0, y0 - i * 0.12, 0, cg, { cast: false }); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.scale.y = 1.25; }
    mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 14), MAT.iron, 0, y0 - n * 0.12 - 0.06, 0.02, cg).rotation.x = Math.PI / 2;
    mesh(boxGeo(0.12, 0.12, 0.06), MAT.iron, 0, y0 + 0.08, -0.04, cg);
    deco(wN, cg);
  };
  chain(-3.5, 3.1, 8); chain(-1.1, 3.1, 8);
  // ---- cobweb in the corner and a spider on a thread ----
  const webTex = canvasTex(256, 256, (c, W) => {
    c.strokeStyle = 'rgba(240,240,255,0.85)'; c.lineWidth = 2.2;
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * W, Math.sin(a) * W); c.stroke(); }
    c.lineWidth = 1.6; for (let r = 30; r < W; r += 32) { c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rr = r * (i % 2 ? 0.93 : 1); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); }
  }, { repeat: false });
  const webMat = new THREE.MeshBasicMaterial({ map: webTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.75 });
  const webGeo = new THREE.PlaneGeometry(1.5, 1.5); webGeo.translate(0.75, -0.75, 0); webGeo.rotateX(-Math.PI / 2);   // a quarter web spanning a top corner
  for (const [w, x, z, ry] of [[wW, -hw, -hd, 0], [wN, hw, -hd, -Math.PI / 2]]) {
    const web = mesh(webGeo, webMat, X + x, H - 0.12, z, g, { cast: false, receive: false });
    web.rotation.set(0, ry, 0); web.userData.noAO = true; deco(w, web);
  }
  const spider = new THREE.Group(); deco(wW, spider); spider.position.set(X - 7.0 - wW.group.position.x, 2.8, -4.7);
  const sMat = toon(0x2a1f3a);
  mesh(G.sph, sMat, 0, 0, 0, spider).scale.set(0.14, 0.12, 0.16); mesh(G.sph, sMat, 0, 0.02, 0.15, spider).scale.setScalar(0.08);
  for (const sx of [-1, 1]) { mesh(G.sphLo, MAT.plain(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), sx * 0.035, 0.05, 0.21, spider).scale.setScalar(0.025); for (let k = 0; k < 4; k++) { const leg = mesh(G.cylLo, sMat, sx * 0.15, -0.02, -0.08 + k * 0.07, spider); leg.scale.set(0.012, 0.24, 0.012); leg.rotation.z = sx * 1.0; } }
  const thread = mesh(G.cylLo, new THREE.MeshBasicMaterial({ color: 0xe8e8ff, transparent: true, opacity: 0.7 }), 0, 0, 0, spider.parent, { cast: false, receive: false }); deco(wW, thread);
  thread.userData.noAO = true;
  let spiderDrop = 0;
  addProp(spider, 'spider', () => { spiderDrop = 1; AudioSys.squeak(); });
  // ---- a mouse hole and its mouse ----
  const holeDark = mesh(new THREE.ShapeGeometry(archWindowShape(0.36, 0.3), 8), new THREE.MeshBasicMaterial({ color: 0x0b0814 }), X + 1.9, 0, -hd + 0.012, g, { cast: false }); holeDark.userData.noAO = true; deco(wN, holeDark);
  const mouse = new THREE.Group(); g.add(mouse); mouse.position.set(X + 1.9, 0, -hd - 0.3);
  const mGrey = toon(0xb3a9b8), mPink = toon(0xff9fc0);
  mesh(G.sph, mGrey, 0, 0.09, 0, mouse).scale.set(0.1, 0.08, 0.14); mesh(G.sph, mGrey, 0, 0.11, 0.13, mouse).scale.set(0.07, 0.065, 0.08);
  for (const sx of [-1, 1]) { mesh(G.sphLo, mPink, sx * 0.05, 0.18, 0.11, mouse).scale.set(0.04, 0.045, 0.015); mesh(G.sphLo, MAT.plain(0x140c1c), sx * 0.03, 0.13, 0.2, mouse).scale.setScalar(0.014); }
  mesh(G.sphLo, mPink, 0, 0.1, 0.21, mouse).scale.setScalar(0.018);
  const tail = mesh(G.cylLo, mPink, 0, 0.05, -0.2, mouse); tail.scale.set(0.012, 0.22, 0.012); tail.rotation.x = 1.3;
  let mouseT = 4, mouseRun = 0;
  addProp(mouse, 'mouse', () => { if (mouseRun <= 0) { mouseRun = 3.2; AudioSys.squeak(); FX.burst('heart', mouse.position.clone().add(V3(0, 0.4, 0)), 3); } });
  // ---- a table with a candle, a spell book and a grinning pumpkin ----
  const tx = 4.6, tz = 2.4;
  b.add(cylGeo(0.62, 0.62, 0.08, 18), MAT.woodDark, tx, 0.76, tz); b.add(cylGeo(0.08, 0.12, 0.72, 8), MAT.woodDark, tx, 0.36, tz); b.add(cylGeo(0.35, 0.4, 0.06, 12), MAT.woodDark, tx, 0.03, tz);
  b.add(boxGeo(0.34, 0.07, 0.26), MAT.plain(0x6b3fa0), tx - 0.2, 0.84, tz + 0.15, 0, 0.4, 0); b.add(boxGeo(0.3, 0.05, 0.24), MAT.plain(0xfff4dc), tx - 0.2, 0.86, tz + 0.15, 0, 0.4, 0);
  addCandles(g, X + tx + 0.22, 0.8, tz + 0.25, 1);
  const pk = new THREE.Group(); pk.position.set(X + tx + 0.1, 0.8, tz - 0.2); pk.rotation.y = 0.6; g.add(pk);
  const pkM = std({ color: 0xff8a2a, roughness: 0.6 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const s = mesh(G.sph, pkM, Math.cos(a) * 0.07, 0.15, Math.sin(a) * 0.07, pk); s.scale.set(0.15, 0.14, 0.15); }
  mesh(G.cylLo, MAT.leafDark, 0, 0.31, 0, pk).scale.set(0.025, 0.08, 0.025);
  const faceM = new THREE.MeshBasicMaterial({ color: 0xffd36a, toneMapped: false });
  const tri = new THREE.Shape([new THREE.Vector2(-0.04, -0.025), new THREE.Vector2(0.04, -0.025), new THREE.Vector2(0, 0.04)]);
  for (const sx of [-1, 1]) mesh(new THREE.ShapeGeometry(tri), faceM, sx * 0.07, 0.19, 0.228, pk, { cast: false });
  const grin = new THREE.Shape(); grin.moveTo(-0.1, 0.02); grin.quadraticCurveTo(0, -0.08, 0.1, 0.02); grin.quadraticCurveTo(0, -0.03, -0.1, 0.02);
  mesh(new THREE.ShapeGeometry(grin, 8), faceM, 0, 0.1, 0.228, pk, { cast: false });
  const pkGlow = new THREE.Sprite(glowMat(0xffa040, 0.35)); pkGlow.position.set(0, 0.17, 0.1); pkGlow.scale.setScalar(0.9); pk.add(pkGlow);
  // ---- barrels and crates in the corner ----
  barrel(b, -7.1, 3.7); barrel(b, -6.3, 4.6, 0.85); crate(b, -7.2, 4.75, 0.6, 0.3); crate(b, -5.6, 4.95, 0.5, -0.2);
  // ---- a puddle that drips ----
  // (see-through and paler since version 137: dark and metallic, it read as a hole in the floor)
  const puddle = flatCircle(0.62, 0.012, std({ color: 0x8aa0d6, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false }), X + 0.8, 3.7, g); puddle.scale.set(1, 1, 0.7); puddle.userData.noAO = true;
  let dripT = 1;
  b.build(g);
  // ---- Boo the ghost, floating around the middle of the room ----
  const ghost = new THREE.Group(); g.add(ghost);
  const prof = [[0.001, 1.0], [0.2, 0.97], [0.33, 0.88], [0.41, 0.72], [0.43, 0.55], [0.44, 0.35], [0.46, 0.15], [0.5, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const gg = new THREE.LatheGeometry(prof, 36); const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) { if (gp.getY(i) < 0.02) { const a = Math.atan2(gp.getZ(i), gp.getX(i)); gp.setY(i, gp.getY(i) + Math.sin(a * 7) * 0.06 - 0.03); } }
  gg.computeVertexNormals();
  const gMat = std({ color: 0xf6fbff, emissive: 0xcfe6ff, emissiveIntensity: 0.45, roughness: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const gBody = mesh(gg, gMat, 0, 0, 0, ghost, { cast: false, receive: false });
  const gDark = MAT.plain(0x1c1430, { roughness: 0.3 });
  const gEyes = [];
  for (const sx of [-1, 1]) { const e = mesh(G.sph, gDark, sx * 0.13, 0.64, 0.38, ghost, { cast: false }); e.scale.set(0.065, 0.095, 0.04); gEyes.push(e); mesh(G.sphLo, MAT.plain(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), sx * 0.13 - 0.02, 0.68, 0.415, ghost, { cast: false }).scale.setScalar(0.02); }
  for (const sx of [-1, 1]) mesh(G.sphLo, MAT.plain(0xffa6c8, { transparent: true, opacity: 0.75 }), sx * 0.24, 0.52, 0.34, ghost, { cast: false }).scale.set(0.06, 0.035, 0.02);
  const gMouth = mesh(G.sph, gDark, 0, 0.47, 0.42, ghost, { cast: false }); gMouth.scale.set(0.05, 0.04, 0.02);
  for (const sx of [-1, 1]) mesh(G.sph, gMat, sx * 0.43, 0.42, 0.05, ghost, { cast: false, receive: false }).scale.set(0.13, 0.08, 0.1);
  const gGlow = new THREE.Sprite(glowMat(0xbfe6ff, 0.32)); gGlow.position.y = 0.5; gGlow.scale.setScalar(2.4); ghost.add(gGlow);
  const gLight = light(0, 1.5, 0, 0x9fd8ff, 3.5, 5, false);
  let booSpin = 0, booFade = 8, ghostU = 0, ghostPause = 0;
  addProp(ghost, 'ghost', () => { booSpin = 1; AudioSys.boo(); FX.burst('sparkle', ghost.position.clone().add(V3(0, 0.6, 0)), 18, { color: 0xcfe8ff }); residentSay('ghost', pick(DUNGEON_LINES.ghost)); });
  // obstacles friends walk around, a middle to detour through, and free places to stand
  DUNGEON.posts = [[X + tx, tz, 0.95], [X - 6.6, 4.3, 1.3], [X - 2.3, -hd + 0.5, 1.0]];
  DUNGEON.hub = DW(0.6, 0, 0.6);
  DUNGEON.wander = [DW(0.4, 0, -1.2), DW(-1.6, 0, 1.6), DW(2.6, 0, 0.1), DW(1.2, 0, 2.4), DW(-2.6, 0, -1.9), DW(3.2, 0, -2.4), DW(-0.6, 0, 3.6)];
  // spots
  const fx = (lx, lz, tx2, tz2) => faceTo(lx, lz, tx2, tz2);
  spot('dungeon', X - 6.5, 0.6, { y: 0.24, face: Math.PI / 2, verbs: ['sleep', 'nap', 'sit'], sp: 'hq', approach: [X - 3.9, 0.7], hop: 0.25 });
  spot('dungeon', X - 3.9, -3.7, { face: -Math.PI / 2, verbs: ['look', 'idle'], sp: 'hfq' });
  spot('dungeon', X - 2.3, -3.5, { face: Math.PI, verbs: ['look', 'magic'], sp: 'hfq' });
  for (const [lx, lz] of [[0.6, 0.2], [-1.3, 1.6], [2.2, -1.4]]) spot('dungeon', X + lx, lz, { face: fx(lx, lz, 0.6, 0.8), verbs: ['dance', 'magic', 'idle'], sp: 'hqf' });
  spot('dungeon', X + 3.75, tz, { face: Math.PI / 2, verbs: ['read', 'eat', 'look'], sp: 'h' });
  spot('dungeon', X + tx, tz + 1.05, { face: Math.PI, verbs: ['eat', 'idle'], sp: 'q' });
  spot('dungeon', X + 0.8, 4.65, { face: Math.PI, verbs: ['drink', 'look', 'splash'], sp: 'qh' });
  spot('dungeon', X - 0.4, -1.9, { face: 0.3, verbs: ['sparkle', 'magic', 'dance'], sp: 'f' });
  spot('dungeon', X + 2.0, -3.4, { face: 0.4, verbs: ['idle', 'look'], sp: 'hfq' });
  // ---- everything that moves down here ----
  onTick((t, dt) => {
    if (!View.down) return;
    // Boo floats a lazy figure of eight, stops to look at whoever clicked, and now and then turns see-through
    if (residentTalking('ghost')) ghostPause = 0.6; ghostPause = Math.max(0, ghostPause - dt);
    if (ghostPause <= 0) ghostU += dt * 0.32;
    const gx = X + 0.4 + Math.cos(ghostU) * 3.1, gz = 0.4 + Math.sin(ghostU * 2) * 1.7, gy = 1.15 + Math.sin(t * 1.9) * 0.12;
    const hx = -Math.sin(ghostU) * 3.1, hz = Math.cos(ghostU * 2) * 3.4;
    ghost.position.set(gx, gy, gz);
    const faceAng = ghostPause > 0 ? Math.atan2(Math.sin(Cam.az), Math.cos(Cam.az)) : Math.atan2(hx, hz);
    booSpin = Math.max(0, booSpin - dt * 0.9);
    ghost.rotation.y = booSpin > 0 ? ghost.rotation.y + dt * 14 * booSpin : dampAngle(ghost.rotation.y, faceAng, 3, dt);
    ghost.rotation.z = Math.sin(t * 1.3) * 0.08; ghost.scale.setScalar(1 + booSpin * 0.25);
    booFade -= dt; if (booFade < -2.4) booFade = rand(9, 15);
    const see = booFade < 0 ? 0.35 + 0.65 * Math.abs(Math.cos(-booFade / 2.4 * Math.PI)) : 1;
    gMat.opacity = 0.88 * see; gGlow.material.opacity = 0.32 * see;
    gMouth.scale.y = residentTalking('ghost') ? 0.04 + Math.abs(Math.sin(t * 15)) * 0.05 : 0.04;
    for (const e of gEyes) e.scale.y = (Math.sin(t * 0.7) > 0.985 ? 0.015 : 0.095);
    gLight.position.set(gx, gy + 0.6, gz);
    RESIDENTS.ghost.anchor.set(gx, gy + 1.15, gz);
    if (Math.random() < dt * 3) FX.emit('sparkle', V3(gx + rand(-0.3, 0.3), gy + rand(0, 0.3), gz + rand(-0.3, 0.3)), { color: 0xd6ecff, scale: 0.5, upMul: -0.3 });
    // Mr. Bones taps his foot, nods along, waves when clicked and chatters while he talks
    bonesWave = Math.max(0, bonesWave - dt); bonesRattle = Math.max(0, bonesRattle - dt);
    const talk = residentTalking('bones');
    jaw.rotation.x = talk ? Math.abs(Math.sin(t * 14)) * 0.35 : bonesRattle > 0 ? Math.abs(Math.sin(t * 30)) * 0.3 : 0;
    head.rotation.set(Math.sin(t * 2.2) * 0.06, Math.sin(t * 0.5) * 0.3, Math.sin(t * 1.1) * 0.08);
    const wv = bonesWave > 0;
    arms[1].up.rotation.set(wv ? -2.6 : -0.35, 0, wv ? -0.4 + Math.sin(t * 10) * 0.35 : -0.12); arms[1].lo.rotation.x = wv ? -0.3 : -1.0;
    feet[0].rotation.x = Math.max(0, Math.sin(t * 6)) * -0.4;
    if (bonesRattle > 0) sk.position.x = X - 7.25 + Math.sin(t * 40) * 0.015;
    RESIDENTS.bones.anchor.set(X - 7.0, 2.0, -3.4);
    doorOpen = damp(doorOpen, doorWant, 4, dt); doorA.rotation.y = -doorOpen * 1.45;
    // mushrooms breathe and let off the odd glowing spore
    shroomPuff = Math.max(0, shroomPuff - dt);
    shroomMats.forEach((m, i) => { m.emissiveIntensity = 0.45 + Math.sin(t * 1.6 + i * 2) * 0.12 + shroomPuff * 0.6; });
    shroomLight.intensity = 3.5 * (0.85 + Math.sin(t * 1.6) * 0.15 + shroomPuff);
    if (Math.random() < dt * 1.2) FX.emit('firefly', DW(-2.3 + rand(-0.9, 0.9), rand(0.5, 1.2), -hd + 0.6 + rand(-0.2, 0.5)), { color: pick(shroomCols[shroomSet]), scale: 0.6 });
    // the spider drops on its thread when clicked and climbs back up
    spiderDrop = Math.max(0, spiderDrop - dt * 0.35);
    const sy = 2.8 - Math.sin(Math.min(1, spiderDrop * 1.4) * Math.PI / 2) * 1.5 + Math.sin(t * 1.5) * 0.05;
    spider.position.y = sy; spider.rotation.y = Math.sin(t * 0.8) * 0.5;
    thread.position.set(spider.position.x, (sy + H - 0.4) / 2, spider.position.z); thread.scale.set(0.006, H - 0.4 - sy, 0.006);
    // the mouse peeks out of its hole, and when clicked runs a little loop and dives back in
    mouseT -= dt; if (mouseT < -3) mouseT = rand(5, 9);
    if (mouseRun > 0) {
      mouseRun = Math.max(0, mouseRun - dt); const k = 1 - mouseRun / 3.2, a = k * TAU;
      mouse.position.set(X + 1.9 + Math.sin(a) * 0.9, 0, -hd + 0.8 - Math.cos(a) * 0.7); mouse.rotation.y = Math.PI / 2 - a;
    } else {
      const out = mouseT < 0 ? Math.min(1, -mouseT * 2, (3 + mouseT) * 2) : 0;
      mouse.position.set(X + 1.9, 0, -hd - 0.3 + out * 0.5); mouse.rotation.y = Math.sin(t * 3) * 0.2 * out;
    }
    // drips into the puddle
    dripT -= dt; if (dripT <= 0) { dripT = rand(1.2, 2.6); FX.emit('drop', DW(0.8 + rand(-0.2, 0.2), H - 0.3, 3.7 + rand(-0.1, 0.1))); setTimeout(() => { if (View.down) AudioSys.drip(); }, 550); }
  });
}

export { DUNGEON, SW, inStairwell, useKit };
