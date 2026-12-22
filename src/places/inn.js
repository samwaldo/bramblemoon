// The inn (version 37): inside Mum's inn, through its door on the village square. The first place inside another place:
// its parent is the village, so friends walk across the square to the door, and on the way back to the castle the
// route planner takes them out through the village. A warm room of plaster and dark timber: a big stone fireplace with
// a pot of soup on the hook, a bar with barrels and mugs, round tables with stools, a rug and two armchairs by the fire,
// and two beds in a nook at the back. Built in code, coloured from the style guide's palette.
import * as THREE from 'three';
import { TAU, V3, clamp, faceTo, mulberry32 } from '../engine/util.js';
import { definePlace } from '../engine/places.js';
import { INN_LINES } from '../content/lines.js';
import { Batch, G, boxGeo, cylGeo, mesh } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { canvasTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { AudioSys } from '../engine/audio.js';
import { VILLAGE } from './village.js';

// What this file takes from the rest of the game until those parts are modules of their own (see ballroom.js).
let FX, Glow, HIT_MAT, LIGHTS, View, addProp, addWindow, flatCircle, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, Glow, HIT_MAT, LIGHTS, View, addProp, addWindow, flatCircle, onTick, pickLine, sayLine, spot } = k); }

// The room is IN.W wide (x) and IN.D deep (z), floor at y = 0, centred on its plot; the door is in the front (south) wall.
const IN = { W: 16, D: 11, H: 3.4 };

const INN = definePlace({
  id: 'inn', name: 'Inn', parent: 'village', floor: 0, key: 'i',
  // firelight, the same at any time of day: warm amber with soft brown shadows
  light: { sun: 0xffe2b8, sunI: 1.1, sky: 0xffdcae, ground: 0x5a3a28, hemiI: 0.78, amb: 0.2, exposure: 1.06, fog: 0x2a1a12, env: 0.1,
    top: '#4a2e1c', bot: '#1c120c', lift: [0.04, 0.02, 0.0], gain: [1.08, 1.0, 0.9], sat: 1.1, con: 1.05, vig: 0.42, bl: 0.45, bt: 1.0 },
  button: { icon: 'mug', label: 'Inn', go: 'Go inside the inn', back: 'Go back out to the village' },
  // a jolly tune by the fire: a fiddle-ish flute over a squeezebox, four beats to the bar
  music: { bpm: 112, per: 8, root: 62, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'flute', arp: 'box', dens: 0.45 },
  narration: INN_LINES.narrator,
  // in the village: the step in front of the inn's door
  entrance: (x, z) => { const d = VILLAGE.innDoor; if (!d) return false; const dz = VILLAGE.z + d.z; return Math.abs(x - VILLAGE.x) < 1.4 && z > dz - 0.3 && z < dz + 1.5; },
  overlay(mat) {
    const d = VILLAGE.innDoor, step = new THREE.PlaneGeometry(2.4, 1.6); step.rotateX(-Math.PI / 2);
    mesh(step, mat, VILLAGE.x, 0.08, VILLAGE.z + d.z + 0.7, VILLAGE.group, { cast: false, receive: false }).renderOrder = 3;
    const fl = new THREE.PlaneGeometry(IN.W, IN.D); fl.rotateX(-Math.PI / 2);
    mesh(fl, mat, this.x, 0.06, 0, this.group, { cast: false, receive: false }).renderOrder = 3;
  },
  onArrive(a) { const pool = INN_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildInn(); },
});
INN.camera = { home: [INN.x, 0.4, 0.4], zoom: 0.6, min: 15, max: 40, bounds: [INN.x - 9, INN.x + 9, -6.5, 6.5] };
INN.labelAt = [INN.x, 4.4, -5.2];
const IP = (lx, y, lz) => V3(INN.x + lx, y, lz);

function buildInn() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; INN.group = g;
  const X = INN.x, hw = IN.W / 2, hd = IN.D / 2, H = IN.H, r = mulberry32(7171);
  const b = new Batch(); b.push(X, 0, 0);
  const plaster = std({ color: 0xfbefd2, roughness: 0.95 }), timber = std({ color: 0x5c3d2a, roughness: 0.9 });
  const red = MAT.cloth(0xc8402e), teal = MAT.cloth(0x2f8f8f), amber = MAT.cloth(0xf2a93a), cream = MAT.cloth(0xfff3d6);
  const pewter = MAT.plain(0xb8bec4, { roughness: 0.4, metalness: 0.3 });

  // ---- (version 123) outside: the inn stands in the village, on grass, with a cobbled path to its door, hedges, flower
  // tubs and lanterns, instead of floating in the dark ----
  { const out = new Batch(), grass = MAT.grass, hedge = MAT.plain(0x4f9a6a, { roughness: 1 }), tub = MAT.wood, lampM = MAT.plain(0xffd27a, { emissive: 0xffb84a, emissiveIntensity: 1.2 });
    const gr = new THREE.CircleGeometry(26, 48); gr.rotateX(-Math.PI / 2); out.add(gr, grass, X, -0.9, 0);
    for (let k = 0; k < 7; k++) out.add(boxGeo(1.3, 0.06, 0.9), MAT.cobble || MAT.stone, X - 0.2 + (k % 2) * 0.25, -0.87, IN.D / 2 + 1.2 + k * 1.05, 0, (k % 3 - 1) * 0.12, 0);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) out.add(G.sphLo, hedge, X + s * (IN.W / 2 + 1.6), -0.5, -IN.D / 2 + 0.8 + k * 1.9, 0, k, 0, 0.95, 0.75, 1.1);
      out.add(cylGeo(0.42, 0.34, 0.5, 10), tub, X + s * 1.8, -0.62, IN.D / 2 + 1.0); out.add(G.sphLo, MAT.plain(s > 0 ? 0xff8fb8 : 0xffd27a), X + s * 1.8, -0.25, IN.D / 2 + 1.0, 0, 0, 0, 0.42, 0.3, 0.42);
      out.add(cylGeo(0.06, 0.08, 2.6, 6), MAT.iron, X + s * 2.6, 0.4, IN.D / 2 + 2.6); out.add(G.sphLo, lampM, X + s * 2.6, 1.75, IN.D / 2 + 2.6, 0, 0, 0, 0.2, 0.26, 0.2);
    }
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.3, d = 16 + r() * 5; out.add(G.sphLo, k % 3 ? hedge : MAT.plain(0x6fae7a, { roughness: 1 }), X + Math.cos(a) * d, -0.4, Math.sin(a) * d, 0, 0, 0, 1.6 + r(), 1.2 + r(), 1.6 + r()); }
    out.build(g, { cast: false }); }

  // ---- the floor: wide planks on a stone footing ----
  b.add(boxGeo(IN.W, 0.1, IN.D), MAT.planks, 0, -0.05, 0);
  b.add(boxGeo(IN.W + 1.0, 0.8, IN.D + 1.0), MAT.stoneCap, 0, -0.5, 0);

  // ---- the walls: cream plaster between dark timbers; each sinks when it is between the camera and the room ----
  const wall = (n, x, z, len, ry, gap = 0) => {
    const grp = new THREE.Group(); grp.position.set(X + x, 0, z); g.add(grp);
    const wb = new Batch(); wb.push(0, 0, 0, ry);
    const seg = (a0, a1) => {
      const L = a1 - a0, c = (a0 + a1) / 2;
      wb.add(boxGeo(L - 0.02, H - 0.01, 0.4), plaster, c, (H - 0.01) / 2, 0);
      for (let t = a0; t <= a1 + 1e-6; t += Math.max(1.2, L / Math.max(1, Math.round(L / 2)))) wb.add(boxGeo(0.24, H, 0.48), timber, Math.min(t, a1 - 0.11) + (t === a0 ? 0.11 : 0), H / 2, 0);
      wb.add(boxGeo(L + 0.02, 0.26, 0.5), timber, c, H - 0.11, 0); wb.add(boxGeo(L + 0.02, 0.3, 0.5), timber, c, 0.15, 0);   // (a hair proud of the plaster, so their faces don't flicker: version 120)
    };
    if (gap) { seg(-len / 2, -gap / 2); seg(gap / 2, len / 2); wb.add(boxGeo(gap + 0.4, 0.4, 0.5), timber, 0, 2.3, 0); wb.add(boxGeo(gap, H - 2.31, 0.4), plaster, 0, (H + 2.29) / 2, 0); }
    else seg(-len / 2, len / 2);
    wb.pop(); wb.build(grp);
    const w = { group: grp, n, k: 1, deco: [] }; INN.walls.push(w); return w;
  };
  const wN = wall(V3(0, 0, -1), 0, -hd - 0.2, IN.W + 0.8, 0), wS = wall(V3(0, 0, 1), 0, hd + 0.2, IN.W + 0.8, 0, 1.7);
  const wW = wall(V3(-1, 0, 0), -hw - 0.2, 0, IN.D, Math.PI / 2), wE = wall(V3(1, 0, 0), hw + 0.2, 0, IN.D, Math.PI / 2);
  g.updateMatrixWorld(true);
  const hang = (w, o) => { w.group.add(o); o.position.x -= w.group.position.x - X; o.position.z -= w.group.position.z; w.deco.push(o); return o; };
  for (const x of [2.2, 5.6]) hang(wN, addWindow(g, x, 1.2, -hd + 0.02, 0, 0.9, 1.2, { frame: timber }));
  hang(wW, addWindow(g, -hw + 0.02, 1.2, 2.6, Math.PI / 2, 0.9, 1.2, { frame: timber }));
  hang(wE, addWindow(g, hw - 0.02, 1.2, 3.4, -Math.PI / 2, 0.9, 1.2, { frame: timber }));

  // ---- the fireplace on the back wall: a stone chimney breast, a crackling fire and a pot of soup on the hook ----
  const fx = -3.2, fz = -hd + 0.45;
  b.add(boxGeo(3.4, H + 0.04, 0.9), MAT.stone, fx, H / 2 + 0.02, fz);
  b.add(boxGeo(1.8, 1.25, 0.5), MAT.soot, fx, 0.62, fz + 0.22);
  b.add(boxGeo(3.8, 0.16, 0.7), MAT.woodDark, fx, 1.65, fz + 0.25);                       // the mantel shelf
  b.add(boxGeo(3.6, 0.12, 1.4), MAT.stoneCap, fx, 0.06, fz + 0.75);                      // the hearthstone
  for (let i = 0; i < 5; i++) b.add(G.cylLo, MAT.wood, fx - 0.32 + i * 0.16, 0.12 + (i % 2) * 0.01, fz + 0.32, Math.PI / 2, 0, 0, 0.06, 0.7, 0.06);   // logs, side by side (version 120: they lay end to end through each other and flickered)
  const fire = new THREE.Group(); fire.position.set(X + fx, 0.12, fz + 0.32); g.add(fire);
  const flames = [];
  for (const [dx, s] of [[-0.3, 0.8], [0, 1.1], [0.3, 0.85], [-0.12, 0.6], [0.16, 0.65]]) {
    const f = mesh(new THREE.ConeGeometry(0.16 * s, 0.6 * s, 8), MAT.fire, dx, 0.3 * s, 0, fire, { cast: false }); f.userData.base = s; flames.push(f);
    mesh(new THREE.ConeGeometry(0.08 * s, 0.35 * s, 8), MAT.fireCore, dx, 0.18 * s, 0.03, fire, { cast: false });
  }
  Glow.add(IP(fx, 0.55, fz + 0.5), 0xff9a3c, 2.2, 0.75);
  b.add(G.cylLo, MAT.iron, fx + 0.55, 1.1, fz + 0.3, 0, 0, 0, 0.025, 1.0, 0.025);   // the crane for the pot
  b.add(boxGeo(0.62, 0.03, 0.03), MAT.iron, fx + 0.27, 1.55, fz + 0.3);
  b.add(cylGeo(0.28, 0.22, 0.32, 14), MAT.iron, fx, 0.95, fz + 0.3);                // the soup pot
  b.add(cylGeo(0.24, 0.24, 0.02, 14), MAT.plain(0xe0a050, { roughness: 0.4 }), fx, 1.106, fz + 0.3);
  for (const dx of [-1.4, 1.4]) b.add(G.cylLo, cream, fx + dx, 1.85, fz + 0.25, 0, 0, 0, 0.05, 0.24, 0.05);   // candles on the mantel
  [0xc8402e, 0x2f8f8f, 0xf2a93a].forEach((col, i) => b.add(cylGeo(0.14, 0.14, 0.02, 14), MAT.plain(col, { roughness: 0.5 }), fx - 0.7 + i * 0.7, 1.9, fz + 0.12, Math.PI / 2 - 0.15, 0, 0));   // plates stood on the shelf
  // a rug by the fire and two armchairs
  const rug = canvasTex(256, 256, (c, w) => {
    const m = w / 2; for (const [rr, col] of [[1, '#c8402e'], [0.86, '#f2a93a'], [0.74, '#c8402e'], [0.5, '#2f8f8f'], [0.36, '#fbefd2']]) { c.fillStyle = col; c.beginPath(); c.ellipse(m, m, m * rr, m * rr * 0.7, 0, 0, TAU); c.fill(); }
  }, { repeat: false });
  const rugM = mesh(new THREE.PlaneGeometry(3.4, 2.4), std({ map: rug, transparent: true, alphaTest: 0.5, roughness: 1 }), X + fx, 0.012, fz + 2.3, g, { cast: false }); rugM.rotation.x = -Math.PI / 2;
  const chair = (x, z, ry, col) => {
    b.push(x, 0, z, ry);
    b.add(boxGeo(0.95, 0.42, 0.85), col, 0, 0.21, 0); b.add(boxGeo(0.95, 0.85, 0.22), col, 0, 0.62, -0.32); for (const sx of [-1, 1]) b.add(boxGeo(0.2, 0.55, 0.8), col, sx * 0.4, 0.42, 0);
    b.add(boxGeo(0.7, 0.12, 0.6), cream, 0, 0.47, 0.05);
    b.pop();
  };
  chair(fx - 1.8, fz + 2.2, 0.7, teal); chair(fx + 1.8, fz + 2.2, -0.7, red);
  INN.posts.push([X + fx, fz, 2.1], [X + fx - 1.8, fz + 2.2, 0.75], [X + fx + 1.8, fz + 2.2, 0.75]);

  // ---- the bar along the east side: a long counter, barrels on a rack, shelves of jars, mugs ----
  const bx = 5.2, bz0 = -4.4, bz1 = 1.0, bl = bz1 - bz0;
  b.add(boxGeo(0.7, 1.05, bl), MAT.wood, bx, 0.525, (bz0 + bz1) / 2); b.add(boxGeo(0.95, 0.1, bl + 0.2), MAT.woodDark, bx, 1.08, (bz0 + bz1) / 2);
  for (let z = bz0 + 0.5; z < bz1; z += 1.2) b.add(boxGeo(0.06, 0.9, 0.06), MAT.woodDark, bx - 0.36, 0.5, z);
  for (let i = 0; i < 6; i++) { const z = bz0 + 0.4 + i * 0.95; b.add(cylGeo(0.12, 0.1, 0.2, 10), pewter, bx + (i % 2 ? 0.1 : -0.15), 1.23, z); }   // mugs
  for (const [z, y] of [[-3.8, 0.45], [-2.6, 0.45], [-1.4, 0.45], [-3.2, 1.3], [-2.0, 1.3]]) {   // barrels on their sides on the rack
    b.add(cylGeo(0.42, 0.42, 0.9, 12), MAT.wood, hw - 0.6, y, z, 0, 0, Math.PI / 2); for (const dx of [-0.3, 0.3]) b.add(cylGeo(0.44, 0.44, 0.06, 12), MAT.iron, hw - 0.6 + dx, y, z, 0, 0, Math.PI / 2);
    b.add(G.cylLo, MAT.copper, hw - 1.07, y - 0.05, z, 0, 0, Math.PI / 2, 0.03, 0.1, 0.03);
  }
  b.add(boxGeo(1.1, 0.08, 3.4), MAT.woodDark, hw - 0.6, 0.9, -2.6);
  for (const y of [1.9, 2.5]) {   // shelves of jars and bottles on the back wall behind the bar
    b.add(boxGeo(2.6, 0.06, 0.32), MAT.woodDark, 5.6, y, -hd + 0.25);
    for (let i = 0; i < 8; i++) { const col = [0xc8402e, 0x2f8f8f, 0xf2a93a, 0x58b377, 0xee7fa8, 0x7a68d0][Math.floor(r() * 6)]; b.add(cylGeo(0.07, 0.08, 0.26 + r() * 0.12, 8), MAT.plain(col, { roughness: 0.3, transparent: false }), 4.5 + i * 0.3, y + 0.17, -hd + 0.25); }
  }
  for (let z = bz0 + 0.3; z < bz1; z += 0.9) INN.posts.push([X + bx, z, 0.6]);
  INN.posts.push([X + hw - 0.6, -2.6, 0.9]);

  // ---- tables and stools ----
  const TABLES = [[-2.6, 1.6], [1.2, -1.6], [2.6, 2.6]];
  const stools = (tx, tz) => [0, 1, 2].map((i) => { const a = i / 3 * TAU + 0.4; return [tx + Math.sin(a) * 1.1, tz + Math.cos(a) * 1.1]; });
  for (const [tx, tz] of TABLES) {
    b.add(cylGeo(0.75, 0.75, 0.08, 18), MAT.wood, tx, 0.82, tz); b.add(cylGeo(0.12, 0.2, 0.78, 10), MAT.woodDark, tx, 0.39, tz); b.add(cylGeo(0.42, 0.42, 0.05, 14), MAT.woodDark, tx, 0.025, tz);
    b.add(cylGeo(0.09, 0.08, 0.18, 10), cream, tx + 0.18, 0.95, tz - 0.1); b.add(cylGeo(0.2, 0.2, 0.025, 14), cream, tx - 0.2, 0.87, tz + 0.12);   // a jug and a plate
    for (const [sx, sz] of stools(tx, tz)) b.add(cylGeo(0.24, 0.2, 0.42, 12), MAT.wood, sx, 0.21, sz);
    INN.posts.push([X + tx, tz, 1.35]);   // (the table and its stools: version 142)
  }

  // ---- the sleeping nook at the back, behind a curtain: two beds with patchwork quilts ----
  const bedX = -hw + 1.1;
  for (const [bz, quilt] of [[-3.8, red], [-1.6, teal], [0.6, amber]]) {
    b.push(bedX, 0, bz);
    b.add(boxGeo(1.9, 0.42, 1.05), MAT.woodDark, 0, 0.21, 0); b.add(boxGeo(1.85, 0.16, 1.0), cream, 0, 0.48, 0); b.add(boxGeo(1.4, 0.06, 1.02), quilt, 0.22, 0.58, 0);
    b.add(boxGeo(0.12, 0.85, 1.1), MAT.woodDark, -0.95, 0.42, 0); b.add(boxGeo(0.42, 0.14, 0.7), cream, -0.65, 0.62, 0);
    b.pop();
    INN.posts.push([X + bedX, bz, 1.05]);
  }
  b.add(G.cylLo, MAT.iron, -hw + 2.3, 2.6, -1.6, Math.PI / 2, 0, 0, 0.025, 6.6, 0.025);   // the curtain rail
  for (const z of [-4.7, -4.3, 1.5, 1.9]) b.add(boxGeo(0.06, 2.4, 0.42), red, -hw + 2.3, 1.4, z);

  // ---- lanterns on the walls ----
  for (const [x, z] of [[-6.6, -hd + 0.3], [0.6, -hd + 0.3], [hw - 0.3, 3.0], [-hw + 0.3, 4.2]]) {
    b.add(boxGeo(0.22, 0.3, 0.22), MAT.plain(0xffe2a0, { emissive: 0xffb050, emissiveIntensity: 0.8 }), x, 2.4, z);
    Glow.add(IP(x, 2.4, z), 0xffc070, 0.9, 0.5);
  }
  b.build(g);

  // the fire's light, flickering, and the flames dancing
  const light = new THREE.PointLight(0xff9a48, 0, 9, 1.5); light.position.set(X + fx, 0.9, fz + 1.0); g.add(light);
  LIGHTS.push({ l: light, base: 6, day: 1, flicker: true, phase: 1.3 });
  onTick((t) => {
    if (!g.visible) return;
    flames.forEach((f, i) => { const k = 1 + Math.sin(t * (7 + i) + i) * 0.12 + Math.sin(t * 13.7 + i * 2) * 0.06; f.scale.set(1, k, 1); });
  });
  // clicking the fire crackles and sends up sparks
  const fireHit = mesh(boxGeo(1.8, 1.4, 1.0), HIT_MAT, X + fx, 0.7, fz + 0.5, g, { cast: false, receive: false });
  addProp(fireHit, 'innFire', () => { FX.burst('ember', IP(fx, 0.8, fz + 0.4), 18); FX.burst('sparkle', IP(fx, 1.0, fz + 0.5), 10, { color: 0xffb050 }); AudioSys.sparkle(); });
  // the door: out to the village
  const doorHit = mesh(boxGeo(1.7, 2.3, 0.6), HIT_MAT, X, 1.15, hd + 0.2, g, { cast: false, receive: false });
  addProp(doorHit, 'innDoorOut', () => View.go('village'));
  // and in the village, clicking the inn's door comes in here
  const d = VILLAGE.innDoor, inHit = mesh(boxGeo(2.0, 2.6, 1.0), HIT_MAT, VILLAGE.x, 1.3, VILLAGE.z + d.z + 0.2, VILLAGE.group, { cast: false, receive: false });
  addProp(inHit, 'innDoorIn', () => View.go('inn'));
  INN.doorLabel = [VILLAGE.x, 4.0, VILLAGE.z + d.z + 0.6];

  // ---- the way in: across the square to the door, through it, a step inside ----
  INN.portal = { outside: d.front, castleSide: [d.at], arrive: IP(0, 0, hd - 0.2), placeSide: [IP(0, 0, hd - 0.9)], foot: IP(0, 0, hd - 1.7) };

  // ---- where friends can go ----
  INN.hub = IP(-0.4, 0, 0.6);
  INN.wander = [IP(-0.6, 0, 3.6), IP(1.4, 0, 4.4), IP(3.6, 0, 0.2), IP(-5.0, 0, 2.6), IP(-0.2, 0, -3.4), IP(3.4, 0, -3.6), IP(-4.6, 0, -0.2)];
  // by the fire: in the armchairs, on the rug, and a warm spot for the four-legged
  spot('inn', X + fx - 1.8, fz + 2.2, { y: 0.45, face: 0.7 + Math.PI, verbs: ['sit', 'nap', 'read'], sp: 'hf', approach: [X + fx - 1.5, fz + 3.1], hop: 0.3, pose: 'stool' });
  spot('inn', X + fx + 1.8, fz + 2.2, { y: 0.45, face: -0.7 + Math.PI, verbs: ['sit', 'nap', 'read'], sp: 'hf', approach: [X + fx + 1.5, fz + 3.1], hop: 0.3, pose: 'stool' });
  spot('inn', X + fx, fz + 2.4, { face: Math.PI, verbs: ['sleep', 'idle', 'eat'], sp: 'q' });
  spot('inn', X + fx - 0.6, fz + 3.0, { face: Math.PI, verbs: ['look', 'magic', 'idle', 'sing'], sp: 'hf' });
  // stools round the tables (outward approach keeps friends walking around the table instead of through it)
  for (const [tx, tz] of TABLES) {
    stools(tx, tz).forEach(([sx, sz], i) => {
      const a = i / 3 * TAU + 0.4;
      const ax = clamp(tx + Math.sin(a) * 1.68, -hw + 0.8, hw - 0.8), az = clamp(tz + Math.cos(a) * 1.68, -hd + 0.8, hd - 0.8);
      spot('inn', X + sx, sz, { y: 0.42, face: faceTo(sx, sz, tx, tz), verbs: ['eat', 'sit'], sp: 'hf', approach: [X + ax, az], hop: 0.3, pose: 'stool' });
    });
  }
  // at the bar, the soup pot, and in the beds
  for (const z of [-3.4, -1.6, 0.2]) spot('inn', X + bx - 0.95, z, { face: Math.PI / 2, verbs: ['eat', 'look', 'idle', 'drink'], sp: 'hqf' });
  spot('inn', X + fx + 0.9, fz + 1.05, { face: Math.PI + 0.4, verbs: ['stir', 'brew', 'bake'], sp: 'h', owner: 'mum' });
  // the beds are Mum's, her daughter's and the stable boy's (version 38); friends may nap in them by day
  for (const [bz, owner] of [[-3.8, 'mum'], [-1.6, 'girl'], [0.6, 'stableboy']]) spot('inn', X + bedX, bz, { y: 0.6, face: Math.PI / 2, verbs: ['sleep', 'nap'], sp: 'hf', owner, approach: [X + bedX + 1.4, bz], hop: 0.45, pose: 'bed' });
}

export { INN, useKit };
