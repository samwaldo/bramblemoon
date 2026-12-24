// The Witch's Tower (version 101): Nocturna's room at the top of the slender tower on the witch's crag, outside the
// north-west corner of the outer wall, as on the world map (Sam: "the witch's tower is actually the little tower on the
// top of the mini mountain rather than the legacy tower that's just part of the castle"; the old round tower in the
// castle is the Library now). Its id is `tower`, as the room was, so Nocturna's evenings, the lines and the voices
// still find it.
// The way in (version 117): up the winding path of the witch's crag (src/places/crag.js, this place's parent) to the
// terrace on its top, and in at the tower's arched door; friends come up a spiral of steps through a hatch. (From
// version 101 to 116 it was a little door at the foot of the outer wall's corner tower, and the climb was imagined.)
// Inside, more room than the tower looks from below: a round room of midnight-teal stone under a dusky violet light,
// windows full of stars, a big round window with the moon, the bubbling cauldron in the middle (tap it and the brew
// changes colour), shelves of books and glowing potions, Nocturna's purple armchair, a crystal ball, a telescope,
// a broom against the wall, floating candles and a sleepy owl on top of the shelves.
import * as THREE from 'three';
import { definePlace } from '../engine/places.js';
import { TOWER_LINES } from '../content/lines.js';
import { DEG, TAU, V3, faceTo, mulberry32, rand } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, boxGeo, cylGeo, extrudeXZ, mesh, shapeFromXZ } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX } from '../engine/textures.js';
import { AudioSys } from '../engine/audio.js';
import { CRAG } from './crag.js';
import { Potions } from '../features/potions.js';
import { farCastle, groundDisc, moon, starField, treeClumps } from '../engine/backdrops.js';

let FX, Glow, HIT_MAT, LIGHTS, View, addProp, addWindow, flatCircle, onTick, pickLine, sayLine, spot;
function useKit(k) { ({ FX, Glow, HIT_MAT, LIGHTS, View, addProp, addWindow, flatCircle, onTick, pickLine, sayLine, spot } = k); }

const WT = { R: 5.0, H: 3.8 };   // the room: an octagon about R across from its middle to a wall, H tall
const TWO = CRAG.tower, TOWARD = Math.atan2(CRAG.top.z - TWO.z, CRAG.top.x - TWO.x);   // the tower on the crag's top, and which way its door faces
const DOOR = V3(TWO.x + Math.cos(TOWARD) * (TWO.R + 0.35), 0, TWO.z + Math.sin(TOWARD) * (TWO.R + 0.35));   // the doorstep, on the crag
const TOWER = definePlace({
  id: 'tower', name: "Witch's Tower", floor: 1, key: 'b', parent: 'crag',
  button: { icon: 'tower', label: "Witch's Tower", go: "Go up the Witch's Tower", back: 'Go back down to the castle', group: 'castle' },
  // dusky violet, the same at any time of day: candlelight and starlight
  light: { sun: 0xd8c8ff, sunI: 1.2, sky: 0xc0b0f0, ground: 0x2a2038, hemiI: 0.85, amb: 0.22, exposure: 1.08, fog: 0x140f22, env: 0.1,
    top: '#2c2452', bot: '#100c20', lift: [0.02, 0.0, 0.05], gain: [1.0, 0.98, 1.05], sat: 1.06, con: 1.05, vig: 0.45, bl: 0.75, bt: 0.85 },
  // a slow, mysterious waltz in a minor key: a celesta over a soft pad
  music: { bpm: 72, per: 6, root: 57, prog: [[0, 3, 7], [5, 8, 12], [8, 12, 15], [7, 11, 14]], lead: 'harp', arp: 'box', dens: 0.36 },
  narration: TOWER_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - TWO.x, z - TWO.z) < TWO.R + 0.3,   // (the tower itself; the terrace before its door is the crag's)
  overlay(mat, castleGrp) {
    flatCircle(1.3, CRAG.HT + 0.06, mat, DOOR.x, DOOR.z, castleGrp).renderOrder = 3;
    flatCircle(WT.R, 0.03, mat, this.x, 0, this.group).renderOrder = 3;
  },
  onArrive(a) { const pool = TOWER_LINES.arrive[a.id]; if (!pool) return false; sayLine(a, pickLine(a.id, pool), 1); return true; },
  build() { buildTower(); },
});
TOWER.camera = { home: [TOWER.x, 0.8, 0], zoom: 0.42, min: 12, max: 32, bounds: [TOWER.x - 6, TOWER.x + 6, -6, 6] };
TOWER.labelAt = [TOWER.x, 4.6, -1.5];
TOWER.doorLabel = [TWO.x, CRAG.HT + TWO.H + 7.6, TWO.z];
const TP = (lx, y, lz) => V3(TOWER.x + lx, y, lz);

function buildTower() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; TOWER.group = g;
  const X = TOWER.x, A = WT.R, H = WT.H, b = new Batch(), r = mulberry32(1313);
  b.push(X, 0, 0);
  const wallM = std({ map: TEX.stone, color: 0x8aa6b4, roughness: 0.9 }), capM = std({ map: TEX.stone, color: 0xb6c8d0, roughness: 0.85 });
  const floorM = std({ map: TEX.planks, color: 0x9a86a8, roughness: 0.85 });
  const velvet = MAT.cloth ? MAT.cloth(0x6a2c8f) : MAT.plain(0x6a2c8f), wood = MAT.woodDark, gold = MAT.gold;
  // ---- the floor: an octagon with a hatch where the steps come up ----
  const ro = (A + 0.5) / Math.cos(TAU / 16), oct = [];
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; oct.push([Math.cos(a) * ro, Math.sin(a) * ro]); }
  const hatch = [[-3.9, 0.4], [-2.9, 0.4], [-2.9, 2.3], [-3.9, 2.3]];
  const fg = extrudeXZ(shapeFromXZ(oct, [hatch]), 0.14, 0.5); fg.translate(0, -0.14, 0); b.add(fg, floorM);
  const drum = cylGeo(ro + 0.1, ro * 0.82, 5, 8); drum.rotateY(TAU / 16); b.add(drum, MAT.stoneDark || MAT.stone, 0, -2.64, 0);
  const steps = [[-1.5, 2.4], [-1.1, 1.95], [-0.75, 1.5], [-0.4, 1.05], [-0.05, 0.6]];
  for (const [y, z] of steps.slice(1)) b.add(boxGeo(0.95, 1.7 + y, 0.45), capM, -3.4, (y - 1.7) / 2, z);
  b.add(boxGeo(1.0, 1.6, 1.9), MAT.stoneDark || MAT.stone, -3.4, -2.5, 1.4);
  for (const [x, z] of [[-2.85, 0.45], [-2.85, 1.35], [-2.85, 2.3], [-3.4, 2.35], [-3.95, 2.35]]) { b.add(cylGeo(0.035, 0.035, 0.8, 6), wood, x, 0.4, z); b.add(G.sphLo, gold, x, 0.82, z, 0, 0, 0, 0.05, 0.05, 0.05); }
  TOWER.bottom = TP(-3.4, -1.5, 2.4); TOWER.foot = TP(-3.4, 0, -0.1);
  const stair = steps.slice(1).map(([y, z]) => TP(-3.4, y, z));
  // the way in: from the terrace on the crag's top, in at the tower's door
  TOWER.portal = { outside: CRAG.top.clone().setY(0), castleSide: [DOOR.clone()], arrive: TOWER.bottom, placeSide: [...stair, TOWER.foot], foot: TOWER.foot };

  // ---- the walls: an octagon, the ones between the camera and the room sink ----
  const walls = [];
  for (let i = 0; i < 8; i++) {
    const th = i * TAU / 8, n = V3(Math.cos(th), 0, Math.sin(th)), len = 2 * (A + 0.25) * Math.tan(TAU / 16) + 0.2;
    const grp = new THREE.Group(); grp.position.set(X + n.x * (A + 0.25), 0, n.z * (A + 0.25)); grp.rotation.y = Math.PI / 2 - th; g.add(grp);
    const wb = new Batch();
    wb.add(boxGeo(len, H, 0.5), wallM, 0, H / 2, 0); wb.add(boxGeo(len + 0.02, 0.3, 0.64), MAT.stoneDark || MAT.stone, 0, 0.15, 0); wb.add(boxGeo(len + 0.1, 0.18, 0.64), capM, 0, H - 0.078, 0);
    for (const t of [-1, 0, 1]) wb.add(boxGeo(0.62, 0.45, 0.5), capM, t * len / 3, H + 0.22, 0);
    wb.build(grp);
    const w = { group: grp, n, k: 1, deco: [] }; TOWER.walls.push(w); walls.push(w);
  }
  const onWall = (i, make) => { const w = walls[i], before = w.group.children.length; make(w.group); w.deco.push(...w.group.children.slice(before)); };
  const night = std({ color: 0x23265e, emissive: 0x4a44b8, emissiveIntensity: 0.75, roughness: 0.3 });
  for (const i of [3]) onWall(i, (p) => addWindow(p, 0, 1.5, -0.26, Math.PI, 0.8, 1.5, { mat: night, frame: capM, sill: true, mull: true }));
  onWall(5, (p) => {   // the big round window: the night sky with the moon, on the back wall
    const sky = mesh(new THREE.CircleGeometry(1.05, 32), night, 0, 2.0, -0.27, p, { cast: false }); sky.rotation.y = Math.PI;
    const rim = mesh(new THREE.TorusGeometry(1.08, 0.09, 6, 32), capM, 0, 2.0, -0.28, p, { cast: false }); rim.rotation.y = Math.PI;
    for (const a of [0, Math.PI / 2]) { const bar = mesh(boxGeo(2.1, 0.05, 0.04), capM, 0, 2.0, -0.29 - a * 0.01, p, { cast: false }); bar.rotation.z = a; }
    const moonS = new THREE.Shape(); moonS.absarc(0, 0, 0.32, 0, TAU, false); const hole = new THREE.Path(); hole.absarc(0.14, 0.08, 0.27, 0, TAU, true); moonS.holes.push(hole);
    const moon = mesh(new THREE.ShapeGeometry(moonS, 20), MAT.plain(0xfff2b0, { emissive: 0xffe08a, emissiveIntensity: 0.9 }), 0.42, 2.38, -0.3, p, { cast: false }); moon.rotation.y = Math.PI;
    for (let k = 0; k < 9; k++) { const s = mesh(G.sphLo, MAT.plain(0xffffff, { emissive: 0xfff6d8, emissiveIntensity: 1 }), (r() - 0.5) * 1.5, 2.0 + (r() - 0.5) * 1.5, -0.3, p, { cast: false }); s.scale.setScalar(0.025 + r() * 0.025); }
  });
  onWall(7, (p) => {   // a painted star chart
    const c = mesh(boxGeo(1.2, 0.9, 0.03), MAT.plain(0x2a2a5a, { roughness: 0.8 }), -0.6, 1.9, -0.27, p, { cast: false }); c.rotation.y = Math.PI;
    for (let k = 0; k < 12; k++) mesh(G.sphLo, MAT.plain(0xffe39a, { emissive: 0xffd36b, emissiveIntensity: 0.8 }), -0.6 + (r() - 0.5) * 1.0, 1.9 + (r() - 0.5) * 0.7, -0.3, p, { cast: false }).scale.setScalar(0.03);
  });
  onWall(7, (p) => {   // dried herbs hanging from a rail
    mesh(boxGeo(1.4, 0.05, 0.05), wood, 0.9, 3.0, -0.35, p, { cast: false });
    for (let k = 0; k < 4; k++) { const hb = mesh(G.coneLo, MAT.plain([0x6fae5e, 0x9a6ac8, 0xc9a24a][k % 3], { roughness: 0.9 }), 0.45 + k * 0.3, 2.65, -0.4, p, { cast: false }); hb.scale.set(0.1, 0.5, 0.1); hb.rotation.x = Math.PI; }
  });

  // ---- the moon rug, and the cauldron in the middle ----
  flatCircle(1.9, 0.012, std({ map: TEX.rugMoon, roughness: 1 }), X + 0.3, 0, g);
  const caul = new THREE.Group(); caul.position.set(X + 0.3, 0, 0); g.add(caul);
  const pot = mesh(new THREE.SphereGeometry(0.62, 20, 14, 0, TAU, 0.35, Math.PI - 0.35), MAT.soot, 0, 0.62, 0, caul); pot.scale.y = 0.85;
  mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 24), MAT.iron, 0, 1.12, 0, caul).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; mesh(G.cylLo, MAT.iron, Math.cos(a) * 0.42, 0.12, Math.sin(a) * 0.42, caul).scale.set(0.05, 0.3, 0.05); }
  const brewMat = new THREE.MeshBasicMaterial({ color: 0x9b5cff, toneMapped: false });
  const brew = flatCircle(0.52, 1.06, brewMat, 0, 0, caul); brew.userData.keep = true;
  const brewCols = [0x9b5cff, 0x5cffb0, 0xff6bd6, 0x6bb8ff];
  let brewIdx = 0;
  const caulHit = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 10), HIT_MAT, 0, 0.65, 0, caul, { cast: false, receive: false });
  addProp(caulHit, 'cauldron', () => { Potions.open(); brewIdx = (brewIdx + 1) % brewCols.length; FX.burst('puff', TP(0.3, 1.3, 0), 22, { color: brewCols[brewIdx] }); FX.burst('sparkle', TP(0.3, 1.4, 0), 18, { color: brewCols[brewIdx] }); AudioSys.poof && AudioSys.poof(); });
  TOWER.posts.push([X + 0.3, 0, 0.95]);

  // ---- along the walls ----
  const at = (deg, rr) => [Math.cos(deg * DEG) * rr, Math.sin(deg * DEG) * rr];
  const inward = (deg) => Math.atan2(-Math.cos(deg * DEG), -Math.sin(deg * DEG));
  // two tall shelves of books and glowing potions (walls 4 and 6), with a sleepy owl on top of one
  for (const deg of [180, -90]) {   // (walls 4 and 6, either side of the moon window)
    const [x, z] = at(deg, A - 0.45); b.push(x, 0, z, inward(deg));
    b.add(boxGeo(1.6, 2.6, 0.45), wood, 0, 1.3, 0);
    for (let s = 0; s < 5; s++) {
      b.add(boxGeo(1.5, 0.05, 0.38), MAT.wood, 0, 0.22 + s * 0.5, 0.04);
      let px = -0.68; while (px < 0.62) {
        if (r() < 0.3) { const pc = [0x7dffb0, 0xff6bd6, 0x8fd0ff, 0xffd36b][(r() * 4) | 0]; b.add(G.sphLo, MAT.plain(pc, { emissive: pc, emissiveIntensity: 0.7, roughness: 0.2 }), px + 0.08, 0.36 + s * 0.5, 0.08, 0, 0, 0, 0.08, 0.11, 0.08); px += 0.2; continue; }
        const w = 0.07 + r() * 0.06, h = Math.min(0.26 + r() * 0.14, 2.5 - (0.25 + s * 0.5)); b.add(boxGeo(w, h, 0.28), MAT.plain([0x7b3fa0, 0x3f7ba0, 0xa03f5a, 0x4fa06a, 0xc9a24a][(r() * 5) | 0]), px + w / 2, 0.25 + s * 0.5 + h / 2, 0.06); px += w + 0.012;
      }
    }
    b.pop();
    TOWER.posts.push([X + x, z, 0.95]);
  }
  { // the owl, asleep on the left shelf
    const [x, z] = at(180, A - 0.45); const ow = new THREE.Group(); ow.position.set(X + x, 2.62, z); ow.rotation.y = inward(180); g.add(ow);
    const fe = MAT.plain(0x8a6a4a, { roughness: 0.9 }), pale = MAT.plain(0xe8d8b8, { roughness: 0.9 });
    mesh(G.sphLo, fe, 0, 0.22, 0, ow).scale.set(0.2, 0.24, 0.18); mesh(G.sphLo, pale, 0, 0.2, 0.08, ow).scale.set(0.13, 0.16, 0.12);
    mesh(G.sphLo, fe, 0, 0.5, 0, ow).scale.set(0.17, 0.15, 0.16);
    for (const s of [-1, 1]) { mesh(G.coneLo, fe, s * 0.1, 0.65, 0, ow).scale.set(0.04, 0.1, 0.04); mesh(boxGeo(0.07, 0.015, 0.01), MAT.plain(0x2a1838), s * 0.065, 0.52, 0.16, ow); }
    mesh(G.coneLo, MAT.plain(0xf2a93a), 0, 0.47, 0.16, ow).scale.set(0.03, 0.06, 0.03);
    let hoot = 0;
    const oh = mesh(boxGeo(0.5, 0.8, 0.5), HIT_MAT, 0, 0.4, 0, ow, { cast: false, receive: false });
    addProp(oh, 'owl', () => { hoot = 1; FX.burst('sparkle', ow.position.clone().add(V3(0, 0.8, 0)), 10, { color: 0xffe39a }); AudioSys.chime && AudioSys.chime(0); });
    onTick((t, dt) => { if (!g.visible) return; hoot = Math.max(0, hoot - dt); ow.rotation.z = Math.sin(t * 0.8) * 0.04 + Math.sin(hoot * 20) * 0.15 * hoot; });
  }
  // Nocturna's armchair (wall 1, the front right)
  { const deg = 65, [x, z] = at(deg, A - 1.4); b.push(x, 0, z, inward(deg));
    b.add(boxGeo(1.05, 0.42, 0.95), velvet, 0, 0.21, 0); b.add(boxGeo(1.05, 1.25, 0.25), velvet, 0, 0.62, -0.4);
    b.add(boxGeo(0.2, 0.62, 0.9), velvet, -0.5, 0.42, 0); b.add(boxGeo(0.2, 0.62, 0.9), velvet, 0.5, 0.42, 0);
    b.add(G.sph, velvet, -0.5, 1.25, -0.4, 0, 0, 0, 0.14, 0.14, 0.14); b.add(G.sph, velvet, 0.5, 1.25, -0.4, 0, 0, 0, 0.14, 0.14, 0.14);
    b.pop(); TOWER.posts.push([X + x, z, 0.7]); }
  // the crystal ball on its little table (wall 0, the right)
  const [cbx, cbz] = at(-10, A - 1.0);
  b.add(cylGeo(0.36, 0.36, 0.06, 16), wood, cbx, 0.72, cbz); b.add(cylGeo(0.06, 0.1, 0.7, 8), wood, cbx, 0.35, cbz);
  TOWER.posts.push([X + cbx, cbz, 0.5]);
  // the broom against the wall by the shelves
  { const [x, z] = at(160, A - 0.35); b.add(G.cylLo, MAT.wood, x, 0.85, z, 0.22, 0, 0.12, 0.04, 1.7, 0.04); b.add(G.cone, MAT.hay || MAT.wood, x + 0.05, 0.14, z + 0.18, 0, 0, 0.1, 0.2, 0.5, 0.2); }
  // ---- (version 135) outside: the crag's grassy top round the tower's foot, with boulders, pines and its low wall; the
  // castle far below; a moon and stars in the night sky, instead of the tower hanging in empty purple ----
  { const yG = -5.4, rk = mulberry32(135), rockM = MAT.plain(0x8a94b8, { roughness: 0.9, flatShading: true }), rock2 = MAT.plain(0x9a88b8, { roughness: 0.9, flatShading: true });
    groundDisc(b, 0, yG, 0, 13, 0x7fae86);
    b.add(cylGeo(13.2, 10, 3.5, 24), rockM, 0, yG - 1.8, 0);
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, d = 11.6 + rk() * 1.2; b.add(boxGeo(1.0, 0.55, 0.45), MAT.stone, Math.cos(a) * d, yG + 0.27, Math.sin(a) * d, 0, -a + Math.PI / 2, 0); }
    for (let k = 0; k < 14; k++) { const a = rk() * TAU, d = 7.5 + rk() * 4, s = 0.6 + rk() * 0.9; b.add(G.dodec, k % 2 ? rockM : rock2, Math.cos(a) * d, yG + s * 0.4, Math.sin(a) * d, rk(), rk() * 6, 0, s, s * 0.8, s); }
    for (let k = 0; k < 7; k++) { const a = rk() * TAU, d = 8 + rk() * 3, s = 0.9 + rk() * 0.5; b.add(new THREE.ConeGeometry(0.9 * s, 2.8 * s, 7), MAT.plain(0x2f6e66, { roughness: 0.9 }), Math.cos(a) * d, yG + 1.6 * s, Math.sin(a) * d); b.add(cylGeo(0.12, 0.15, 0.6, 5), MAT.woodDark || MAT.wood, Math.cos(a) * d, yG + 0.3, Math.sin(a) * d); }
    farCastle(b, 34, -26, 30, 1.3);
    treeClumps(b, 30, 26, -26, { n: 16, r0: 10, r1: 22, seed: 13 });
    groundDisc(b, 28, -26.2, 24, 34, 0x6f9a6a);
    starField(g, X, 0, { n: 220, r: 55, y0: 4, y1: 34, seed: 11 });
    moon(g, X - 22, 16, -30, 3.2); }
  b.pop(); b.build(g);
  const ballMat = std({ color: 0xc8b2ff, emissive: 0x7a4dff, emissiveIntensity: 0.7, roughness: 0.08, transparent: true, opacity: 0.85 });
  const ball = mesh(new THREE.SphereGeometry(0.27, 20, 14), ballMat, X + cbx, 1.02, cbz, g);
  let ballPulse = 0;
  addProp(ball, 'crystal', () => { ballPulse = 1; FX.burst('sparkle', TP(cbx, 1.05, cbz), 20, { color: 0xc49bff }); AudioSys.chime && AudioSys.chime(1); });
  Glow.add(TP(cbx, 1.02, cbz), 0xa37bff, 0.9, 0.5);
  // the telescope, pointing out of the big round window (wall 5)
  const tel = new THREE.Group(); { const [x, z] = at(-135, 3.4); tel.position.set(X + x, 0, z); } tel.rotation.y = Math.atan2(Math.cos(-135 * DEG), Math.sin(-135 * DEG)); g.add(tel);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const leg = mesh(G.cylLo, MAT.woodDark, Math.cos(a) * 0.22, 0.45, Math.sin(a) * 0.22, tel); leg.scale.set(0.03, 0.95, 0.03); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); }
  const tube = mesh(cylGeo(0.1, 0.14, 1.25, 12), MAT.copper, 0, 1.15, 0.05, tel); tube.rotation.x = 0.95;
  addProp(tel, 'telescope', () => { FX.shootingStar(tel.position); AudioSys.chime && AudioSys.chime(2); });
  // floating candles, bobbing
  const candles = [];
  const wax = MAT.plain(0xfff3dc, { roughness: 0.7 }), flame = new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + 0.3, rr = 2.4 + (i % 2) * 0.8, c = new THREE.Group(); c.position.set(X + Math.cos(a) * rr, 2.6 + r() * 0.5, Math.sin(a) * rr); g.add(c);
    mesh(cylGeo(0.06, 0.06, 0.3, 8), wax, 0, 0, 0, c, { cast: false }); mesh(G.sphLo, flame, 0, 0.2, 0, c, { cast: false }).scale.set(0.04, 0.07, 0.04);
    candles.push({ c, y: c.position.y, ph: r() * TAU });
  }
  // light: a violet glow off the brew and a warm one off the candles
  const light = (x, y, z, color, base, dist) => { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(X + x, y, z); g.add(l); LIGHTS.push({ l, base, day: 1, flicker: false, phase: 0 }); };
  light(0.3, 2.0, 0, 0xb07bff, 9, 9); light(1.5, 3.0, 1.5, 0xffc88a, 5, 9);
  onTick((t, dt) => {
    if (!g.visible) return;
    const c = new THREE.Color(brewCols[brewIdx]); brewMat.color.lerp(c, 0.05);
    if (Math.random() < dt * 3) FX.emit('bubble', TP(0.3 + rand(-0.35, 0.35), 1.1, rand(-0.35, 0.35)), { color: brewMat.color.getHex() });
    ballPulse = Math.max(0, ballPulse - dt * 0.5); ballMat.emissiveIntensity = 0.6 + 0.3 * Math.sin(t * 2.3) + ballPulse * 2;
    for (const k of candles) k.c.position.y = k.y + Math.sin(t * 1.1 + k.ph) * 0.12;
  });
  // the way back down: click the hatch
  const downHit = mesh(boxGeo(1.2, 1.0, 2.0), HIT_MAT, X - 3.4, 0.3, 1.4, g, { cast: false, receive: false });
  addProp(downHit, 'towerHatch', () => View.go('castle'));

  // ---- where friends can go ----
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('tower', X + x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o, approach: o.approach && [X + o.approach[0], o.approach[1]] });
  sp(0.3, -1.1, 0.3, 0, ['brew', 'stir', 'magic'], { sp: 'h', owner: 'nocturna' });   // stirring the cauldron
  sp(1.4, 0.2, 0.3, 0, ['brew', 'sparkle', 'magic'], { sp: 'fh' });
  { const [x, z] = at(65, A - 1.4); const [ax, az] = at(65, A - 2.4); sp(x, z, 0, 0, ['nap', 'sit', 'read'], { sp: 'h', owner: 'nocturna', y: 0.42, hop: 0.35, pose: 'chair', approach: [ax, az] }); }   // in the armchair
  { const [x, z] = at(-135, 2.5); sp(x, z, x * 2, z * 2, ['stargaze', 'look', 'read'], { sp: 'fh', owner: 'moth' }); }   // at the telescope, under the moon window (Moth's: version 111)
  { const [x, z] = at(-90, A - 1.35); sp(x, z, x * 2, z * 2, ['read', 'look'], { sp: 'hf' }); }   // at the shelves
  { const [x, z] = at(180, A - 1.35); sp(x, z, x * 2, z * 2, ['read', 'look', 'magic'], { sp: 'hf' }); }
  sp(cbx - 0.75, cbz + 0.35, cbx, cbz, ['look', 'magic'], { sp: 'hf' });   // gazing into the crystal ball
  sp(-1.2, 1.3, 0.3, 0, ['idle', 'dance', 'magic'], { sp: 'hqf' });
  sp(1.6, 2.4, 0.3, 0, ['sleep', 'idle', 'eat'], { sp: 'q' });
  TOWER.hub = TP(0.4, 0, 1.6);
  TOWER.wander = [TP(1.6, 0, 1.4), TP(-1.4, 0, 1.0), TP(-0.8, 0, -1.6), TP(1.8, 0, -1.4), TP(0.2, 0, 2.6), TP(-1.6, 0, -0.4)];
}

export { TOWER, useKit };
