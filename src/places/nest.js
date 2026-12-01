// The Secret Tower (version 16), Clementine's playroom at the top of the north-east tower. Its id is `nest`. Its record in
// the places registry, the little purple door in the kitchen corner that leads to it, and everything in it: the bed,
// the wardrobe, the Magic Mirror, the toy chest, the rocking horse and the tiny castle.
import * as THREE from 'three';
import { definePlace } from '../engine/places.js';
import { NEST_LINES } from '../content/lines.js';
import { DEG, TAU, V3, damp, faceTo, pick, rand } from '../engine/util.js';
import { scene } from '../engine/renderer.js';
import { Batch, G, archWindowShape, boxGeo, cylGeo, extrudeXZ, mesh, shapeFromXZ } from '../engine/geometry.js';
import { MAT, std } from '../engine/materials.js';
import { TEX, canvasTex, star5 } from '../engine/textures.js';
import { AudioSys } from '../engine/audio.js';
import { farCastle, moon, starField } from '../engine/backdrops.js';

// What this file takes from the rest of the game until those parts are modules of their own. main.js fills these in
// (installKits) before the world is built; they are only used inside functions.
let FX, Glow, HIT_MAT, LIGHTS, Moments, RESIDENTS, Speech, View, addProp, addWindow, archFrameGeo, fillLine, flatCircle, missions, onTick, pickLine, residentSay, residentTalking, sayLine, spot, world;
function useKit(k) { ({ FX, Glow, HIT_MAT, LIGHTS, Moments, RESIDENTS, Speech, View, addProp, addWindow, archFrameGeo, fillLine, flatCircle, missions, onTick, pickLine, residentSay, residentTalking, sayLine, spot, world } = k); }

// The room's floor is at y = 0, centred on (NT.x, 0), on its own plot (see src/engine/places.js).
const NT = { x: 300, R: 4.6, H: 3.6 };

// ---------- the Secret Tower: Clementine's spooky-cute playroom at the top of the north-east tower ----------
// Like the dungeon it's its own little world far to the east (NT.x), shown on its own floor. Friends reach it by the
// little door in the kitchen's north-east corner: they step through it (a warp) and come up a stair through a hatch.
const NEST = definePlace({
  id: 'nest', name: 'Secret Tower', floor: 1, x: NT.x,
  camera: { home: [NT.x, 0.8, 0], zoom: 0.38, min: 12, max: 30, bounds: [NT.x - 6, NT.x + 6, -6, 6] },
  labelAt: [NT.x, 4.4, -1.5],
  button: { icon: 'bat', label: 'Secret Tower', go: 'Go up to the Secret Tower', back: 'Go back down to the castle' },
  // warm pink light, the same at any time of day
  light: { sun: 0xffd8f0, sunI: 1.5, sky: 0xffc8ec, ground: 0x4a2a58, hemiI: 0.85, amb: 0.2, exposure: 1.1, fog: 0x2a1a40, env: 0.12,
    top: '#4a2a6a', bot: '#1a0f2a', lift: [0.03, 0.0, 0.05], gain: [1.06, 0.98, 1.04], sat: 1.1, con: 1.04, vig: 0.45, bl: 0.7, bt: 0.85 },
  narration: NEST_LINES.narrator,
  entrance: (x, z) => Math.hypot(x - 17.8, z + 12.3) < 1.8,   // the foot of the north-east tower
  overlay(mat, castleGrp) {   // around the foot of the north-east tower, and over the tower room's floor up there
    flatCircle(1.9, 0.05, mat, 17.8, -12.3, castleGrp).renderOrder = 3;
    flatCircle(NT.R, 0.03, mat, NT.x, 0, this.group).renderOrder = 3;
  },
  onArrive(a) {   // the Magic Mirror sometimes answers
    const pool = NEST_LINES.arrive[a.id]; if (!pool) return false;
    sayLine(a, pickLine(a.id, pool), 1, { onEnd: () => { if (Math.random() < 0.35 && !residentTalking('mirror')) residentSay('mirror', pickLine('mirror', NEST_LINES.mirrorHi, (t) => fillLine(t, a, null)), 1); } });
    return true;
  },
  bottom: null, stair: [], foot: null,   // where friends appear below the hatch, the stair up through it, and the first point on the floor (set in buildNest)
  build() { buildNest(); buildNestDoor(); },
});
const NW = (lx, y, lz) => V3(NT.x + lx, y, lz);
const KDOOR = { out: V3(16.1, 0, -10.15), in: V3(16.1, 0, -10.9) };
function buildNest() {
  const g = new THREE.Group(); scene.add(g); g.visible = false; NEST.group = g;
  const X = NT.x, A = NT.R, H = NT.H;
  const b = new Batch(); b.push(X, 0, 0);
  const wallM = std({ map: TEX.stone, color: 0xe8cdee, roughness: 0.9 }), capM = std({ map: TEX.stone, color: 0xfaeefc, roughness: 0.85 });
  const floorM = std({ map: TEX.planks, color: 0xf2cfe8, roughness: 0.8 });
  const purple = MAT.plain(0x5a2a86, { roughness: 0.7 }), black = MAT.plain(0x2a1838, { roughness: 0.6 }), pink = MAT.plain(0xff9fc8, { roughness: 0.6 }), lime = MAT.plain(0x7dffb0, { roughness: 0.4, emissive: 0x2a8a50, emissiveIntensity: 0.6 });
  // octagonal floor with a hatch for the stair from below, sitting on the top of the tower
  const ro = (A + 0.5) / Math.cos(TAU / 16), oct = [];
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; oct.push([Math.cos(a) * ro, Math.sin(a) * ro]); }
  const hatch = [[-3.6, 0.4], [-2.6, 0.4], [-2.6, 2.2], [-3.6, 2.2]];
  const fg = extrudeXZ(shapeFromXZ(oct, [hatch]), 0.14, 0.5); fg.translate(0, -0.14, 0); b.add(fg, floorM);
  const drum = cylGeo(ro + 0.1, ro * 0.82, 5, 8); drum.rotateY(TAU / 16); b.add(drum, MAT.stone, 0, -2.64, 0);
  const lip = cylGeo(ro + 0.25, ro + 0.1, 0.35, 8); lip.rotateY(TAU / 16); b.add(lip, capM, 0, -0.3, 0);
  // the stair up through the hatch, and a little railing around it
  const steps = [[-1.5, 2.3], [-1.1, 1.85], [-0.75, 1.4], [-0.4, 0.95], [-0.05, 0.55]];
  for (const [y, z] of steps.slice(1)) b.add(boxGeo(0.95, 1.7 + y, 0.45), capM, -3.1, (y - 1.7) / 2, z);
  b.add(boxGeo(1.0, 1.6, 1.9), MAT.stoneDark, -3.1, -2.5, 1.3);
  for (const [x, z] of [[-2.55, 0.45], [-2.55, 1.3], [-2.55, 2.2], [-3.1, 2.25], [-3.65, 2.25]]) { b.add(cylGeo(0.035, 0.035, 0.8, 6), MAT.woodDark, x, 0.4, z); b.add(G.sphLo, MAT.gold, x, 0.82, z, 0, 0, 0, 0.05, 0.05, 0.05); }
  b.add(boxGeo(0.06, 0.06, 1.8), MAT.woodDark, -2.55, 0.78, 1.32); b.add(boxGeo(1.12, 0.06, 0.06), MAT.woodDark, -3.1, 0.78, 2.25);
  NEST.bottom = NW(-3.1, -1.5, 2.3);
  NEST.stair = steps.slice(1).map(([y, z]) => NW(-3.1, y, z));
  NEST.foot = NW(-3.1, 0, -0.15);
  // the way in: to the little purple door in the kitchen corner, through it, and up the stair through the hatch
  NEST.portal = { outside: KDOOR.out, castleSide: [KDOOR.in], arrive: NEST.bottom, placeSide: [...NEST.stair, NEST.foot], foot: NEST.foot };
  // walls: an octagon, and the ones between the camera and the room sink like the dungeon's
  const walls = [];
  for (let i = 0; i < 8; i++) {
    const th = i * TAU / 8, n = V3(Math.cos(th), 0, Math.sin(th)), len = 2 * (A + 0.25) * Math.tan(TAU / 16) + 0.2;
    const grp = new THREE.Group(); grp.position.set(X + n.x * (A + 0.25), 0, n.z * (A + 0.25)); grp.rotation.y = Math.PI / 2 - th; g.add(grp);
    const wb = new Batch();
    wb.add(boxGeo(len, H, 0.5), wallM, 0, H / 2, 0); wb.add(boxGeo(len + 0.02, 0.3, 0.64), MAT.stoneDark, 0, 0.15, 0); wb.add(boxGeo(len + 0.1, 0.18, 0.64), capM, 0, H - 0.078, 0);
    for (const t of [-1, 0, 1]) wb.add(boxGeo(0.62, 0.45, 0.5), capM, t * len / 3, H + 0.22, 0);
    wb.build(grp);
    const w = { group: grp, n, k: 1, deco: [] }; NEST.walls.push(w); walls.push(w);
  }
  const onWall = (i, make) => { const w = walls[i], before = w.group.children.length; make(w.group); w.deco.push(...w.group.children.slice(before)); };
  const night = std({ color: 0x2a2c66, emissive: 0x5a4ac8, emissiveIntensity: 0.7, roughness: 0.3 });
  for (const i of [3, 5, 7]) onWall(i, (p) => addWindow(p, 0, 1.4, -0.26, Math.PI, 0.75, 1.35, { mat: night, frame: capM, sill: true, mull: true }));
  onWall(4, (p) => {   // a big painted moon with a bat on the corner wall over the bed
    const m = mesh(new THREE.CircleGeometry(0.5, 24), MAT.plain(0xfff2b0, { emissive: 0xffe08a, emissiveIntensity: 0.5 }), 0, 2.75, -0.26, p, { cast: false }); m.rotation.y = Math.PI;
    const bat = new THREE.Shape(); bat.moveTo(-0.3, 0); bat.quadraticCurveTo(-0.15, 0.12, 0, 0.04); bat.quadraticCurveTo(0.15, 0.12, 0.3, 0); bat.quadraticCurveTo(0.15, -0.02, 0.1, -0.1); bat.lineTo(0, -0.05); bat.lineTo(-0.1, -0.1); bat.quadraticCurveTo(-0.15, -0.02, -0.3, 0);
    const bm = mesh(new THREE.ShapeGeometry(bat), black, 0.15, 2.7, -0.27, p, { cast: false }); bm.rotation.y = Math.PI;
  });
  // (version 132) the mission board, beside the window on the north-west wall: the map of the kingdom pinned on cork.
  // When a friend wants an outing or needs help, a big gold star pin glows on it with what they want; tap it and the
  // storyteller says who and where, and the camera goes to them. (Everyone ends up in Clementine's tower: so the
  // missions are pinned up where she is.)
  if (missions) onWall(5, (p) => {
    const bx = -1.15, by = 1.75, z = -0.27;
    const frame = mesh(boxGeo(1.25, 0.95, 0.06), MAT.wood, bx, by, z + 0.02, p, { cast: false });
    const cork = mesh(new THREE.PlaneGeometry(1.1, 0.8), MAT.plain(0xc8975a, { roughness: 1 }), bx, by, z - 0.015, p, { cast: false }); cork.rotation.y = Math.PI;
    const mapT = new THREE.TextureLoader().load('assets/map/world.webp'); mapT.colorSpace = THREE.SRGBColorSpace;
    const map = mesh(new THREE.PlaneGeometry(0.78, 0.52), MAT.plain(0xffffff, { map: mapT, roughness: 0.9 }), bx - 0.08, by + 0.03, z - 0.022, p, { cast: false }); map.rotation.set(0, Math.PI, 0.04);
    const note = canvasTex(256, 256, () => {}, { repeat: false }), draw = (txt) => { const c = note.image.getContext('2d'); c.clearRect(0, 0, 256, 256); if (!txt) { note.needsUpdate = true; return; } c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(128, 128, 118, 0, TAU); c.fill(); c.strokeStyle = '#e2a93a'; c.lineWidth = 12; c.stroke(); c.font = '130px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 128, 136); note.needsUpdate = true; };
    const pin = mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ map: note, transparent: true, toneMapped: false }), bx + 0.36, by + 0.18, z - 0.03, p, { cast: false }); pin.rotation.y = Math.PI;
    const ssh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.09 : 0.22; ssh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    const star = mesh(new THREE.ExtrudeGeometry(ssh, { depth: 0.03, bevelEnabled: false }), MAT.plain(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.8 }), bx + 0.42, by + 0.5, z - 0.04, p, { cast: false }); star.rotation.y = Math.PI;
    const hit = mesh(boxGeo(1.3, 1.0, 0.3), HIT_MAT, bx, by, z - 0.1, p, { cast: false, receive: false });
    addProp(hit, 'missionBoard', () => { AudioSys.select && AudioSys.select(); missions.tap(); });
    let shown = '', t0 = 0;
    onTick((t) => {
      if (!g.visible) return;
      const now = missions.icon() || ''; if (now !== shown) { shown = now; draw(now); }
      pin.visible = star.visible = !!now; if (now) { const k = 1 + Math.sin(t * 4) * 0.12; star.scale.set(k, k, 1); if (t - t0 > 1.2) { t0 = t; FX.burst('sparkle', star.getWorldPosition(V3(0, 0, 0)), 2, { color: 0xffe39a }); } }
    });
  });
  // fairy lights strung along the back walls
  for (let i = 0; i <= 24; i++) {
    const a = (100 + i * 7.5) * DEG, r = A - 0.05, sag = Math.sin((i % 6) / 6 * Math.PI) * 0.25;
    Glow.add(NW(Math.cos(a) * r, H - 0.35 - sag, Math.sin(a) * r), [0xff9fd2, 0xc49bff, 0x7dffb0, 0xffe39a][i % 4], 0.35, 0.8);
  }
  // round rug with stars and little bats
  const rugTex = canvasTex(512, 512, (c) => {
    const grd = c.createRadialGradient(256, 256, 30, 256, 256, 256); grd.addColorStop(0, '#7a4ab0'); grd.addColorStop(0.85, '#4a2378'); grd.addColorStop(1, '#ff9fc8');
    c.fillStyle = grd; c.beginPath(); c.arc(256, 256, 254, 0, TAU); c.fill();
    c.strokeStyle = '#ffd36b'; c.lineWidth = 6; c.beginPath(); c.arc(256, 256, 215, 0, TAU); c.stroke();
    c.fillStyle = '#ffe39a'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; star5(c, 256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 16, 7); }
    c.fillStyle = '#ff9fc8'; star5(c, 256, 256, 44, 20);
  }, { repeat: false });
  const rug = mesh(new THREE.CircleGeometry(2.0, 40), std({ map: rugTex, roughness: 1 }), X + 0.2, 0.012, -0.2, g, { cast: false }); rug.rotation.x = -Math.PI / 2;
  // four-poster bed in the back corner with a black canopy and pink trim
  b.push(-2.35, 0, -2.35, faceTo(-2.35, -2.35, 0, 0));
  b.add(boxGeo(1.35, 0.35, 2.1), MAT.woodDark, 0, 0.3, 0);
  b.add(boxGeo(1.25, 0.18, 2.0), MAT.plain(0xfff6fa), 0, 0.55, 0);
  b.add(boxGeo(1.3, 0.1, 1.35), purple, 0, 0.64, 0.3); b.add(boxGeo(1.32, 0.04, 0.12), pink, 0, 0.69, -0.4);
  b.add(G.sph, MAT.plain(0xffffff), 0, 0.72, -0.72, 0, 0, 0, 0.42, 0.12, 0.22);
  for (const [x, z] of [[-0.62, -1.0], [0.62, -1.0], [-0.62, 1.0], [0.62, 1.0]]) { b.add(cylGeo(0.06, 0.06, 2.3, 8), MAT.woodDark, x, 1.15, z); b.add(G.sphLo, MAT.gold, x, 2.33, z, 0, 0, 0, 0.08, 0.08, 0.08); }
  for (const s of [-1, 1]) { b.add(boxGeo(0.04, 0.24, 2.15), black, s * 0.68, 2.16, 0); b.add(boxGeo(0.06, 0.05, 2.17), pink, s * 0.68, 2.03, 0); }
  b.add(boxGeo(1.4, 0.24, 0.04), black, 0, 2.16, 1.03); b.add(boxGeo(1.44, 0.05, 0.06), pink, 0, 2.03, 1.04);
  b.add(boxGeo(1.4, 0.24, 0.04), black, 0, 2.16, -1.03);
  for (const s of [-1, 1]) for (const z of [-1.0, 1.0]) b.add(boxGeo(0.12, 1.5, 0.12), black, s * 0.68, 1.3, z * 0.98, 0, 0, s * 0.04);   // tied-back drapes
  b.add(boxGeo(1.3, 0.9, 0.08), MAT.woodDark, 0, 0.8, -1.03);
  b.pop();
  NEST.posts.push([X - 2.35, -2.35, 1.25]);
  // wardrobe against the back wall (for dressing up one day)
  b.push(-0.25, 0, -3.85, 0);
  b.add(boxGeo(1.4, 2.2, 0.6), purple, 0, 1.1, 0); b.add(boxGeo(1.5, 0.12, 0.66), MAT.gold, 0, 2.26, 0);
  b.add(boxGeo(0.02, 1.9, 0.02), MAT.gold, 0, 1.1, 0.31); for (const s of [-1, 1]) b.add(G.sphLo, MAT.gold, s * 0.1, 1.15, 0.32, 0, 0, 0, 0.04, 0.04, 0.04);
  b.add(new THREE.TorusGeometry(0.22, 0.03, 6, 20), pink, -0.35, 1.6, 0.31); b.add(new THREE.TorusGeometry(0.22, 0.03, 6, 20), pink, 0.35, 1.6, 0.31);
  b.pop();
  NEST.posts.push([X - 0.25, -3.85, 0.85]);
  const wardHit = mesh(boxGeo(1.5, 2.4, 0.8), HIT_MAT, X - 0.25, 1.2, -3.85, g, { cast: false, receive: false });
  addProp(wardHit, 'wardrobe', () => { FX.burst('sparkle', NW(-0.25, 1.4, -3.4), 18, { color: 0xffc8ec }); View.go('dream'); });   // the magic wardrobe: through it to Clementine's Dream Room (version 52, src/places/dream.js)
  // toy chest in the corner
  b.push(2.8, 0, -2.8, faceTo(2.8, -2.8, 0, 0));
  b.add(boxGeo(1.1, 0.55, 0.65), MAT.plain(0xff8fb8, { roughness: 0.6 }), 0, 0.28, 0); b.add(boxGeo(1.16, 0.06, 0.7), MAT.gold, 0, 0.12, 0);
  b.pop();
  const lid = new THREE.Group(); lid.position.set(X + 2.8 + Math.cos(-faceTo(2.8, -2.8, 0, 0) - Math.PI / 2) * 0, 0.56, -2.8); lid.rotation.y = faceTo(2.8, -2.8, 0, 0); g.add(lid);
  const lidHinge = new THREE.Group(); lidHinge.position.z = -0.32; lid.add(lidHinge);
  mesh(boxGeo(1.14, 0.14, 0.68), MAT.plain(0xffb0d0, { roughness: 0.6 }), 0, 0.07, 0.33, lidHinge);
  mesh(G.sphLo, MAT.gold, 0, 0.08, 0.68, lidHinge).scale.setScalar(0.06);
  let lidT = 0;
  onTick((t, dt) => { lidT = Math.max(0, lidT - dt); lidHinge.rotation.x = damp(lidHinge.rotation.x, lidT > 0 ? -1.3 : 0, 6, dt); });
  const chestHit = mesh(boxGeo(1.3, 1.0, 0.9), HIT_MAT, X + 2.8, 0.5, -2.8, g, { cast: false, receive: false }); chestHit.rotation.y = faceTo(2.8, -2.8, 0, 0);
  addProp(chestHit, 'toychest', () => { lidT = 2.5; AudioSys.boing(); const p = NW(2.8, 0.9, -2.8); FX.burst('star', p, 16, { color: 0xffe39a }); FX.burst('rainbow', p, 16); FX.burst('heart', p, 4); });
  NEST.posts.push([X + 2.8, -2.8, 0.7]);
  // magic mirror on a stand: it talks when clicked
  const mir = new THREE.Group(); mir.position.set(X + 1.65, 0, -3.65); mir.rotation.y = -0.15; g.add(mir);
  const mirB = new Batch();
  mirB.add(cylGeo(0.3, 0.38, 0.08, 16), MAT.gold, 0, 0.04, 0); mirB.add(cylGeo(0.04, 0.05, 0.6, 8), MAT.gold, 0, 0.35, 0);
  mirB.add(new THREE.TorusGeometry(0.5, 0.07, 8, 32), MAT.gold, 0, 1.35, 0, 0, 0, 0, 0.8, 1.15, 1);
  for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + (i - 3) * 0.32; mirB.add(G.sphLo, pink, Math.cos(a) * 0.42, 1.35 + Math.sin(a) * 0.6, 0.04, 0, 0, 0, 0.06, 0.06, 0.06); }
  mirB.add(G.sphLo, MAT.gold, 0, 2.08, 0, 0, 0, 0, 0.1, 0.1, 0.05);
  mirB.build(mir);
  const glassM = std({ color: 0xbfe6ff, metalness: 0.9, roughness: 0.08, emissive: 0x7a5aff, emissiveIntensity: 0.15 });
  const glass = mesh(new THREE.CircleGeometry(0.5, 32), glassM, 0, 1.35, 0.01, mir, { cast: false }); glass.scale.set(0.8, 1.15, 1);
  // a sleepy painted face appears in the glass while the mirror talks
  const faceTex = canvasTex(256, 256, (c) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.arc(88, 110, 22, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(168, 110, 22, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    c.beginPath(); c.arc(128, 150, 36, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.fillStyle = 'rgba(255,160,200,0.6)'; c.beginPath(); c.arc(70, 150, 16, 0, TAU); c.fill(); c.beginPath(); c.arc(186, 150, 16, 0, TAU); c.fill();
  }, { repeat: false });
  const faceM = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const face = mesh(new THREE.PlaneGeometry(0.7, 0.7), faceM, 0, 1.35, 0.02, mir, { cast: false, receive: false }); face.userData.noAO = true;
  RESIDENTS.mirror = { def: { name: 'Magic Mirror', short: 'Mirror', color: '#bfe6ff', c2: '#7a5aff' }, anchor: NW(1.55, 2.25, -3.55) };
  onTick((t, dt) => { if (!g.visible) return; const talking = residentTalking('mirror'); faceM.opacity = damp(faceM.opacity, talking ? 0.9 : 0, 6, dt); face.scale.y = talking ? 1 + Math.abs(Math.sin(t * 14)) * 0.06 : 1; glassM.emissiveIntensity = 0.15 + faceM.opacity * 0.6 + Math.sin(t * 2) * 0.05; });
  const mirHit = mesh(boxGeo(1.0, 2.2, 0.5), HIT_MAT, 0, 1.1, 0, mir, { cast: false, receive: false });
  addProp(mirHit, 'mirror', () => { if (residentTalking('mirror')) return; FX.burst('sparkle', NW(1.6, 1.4, -3.4), 18, { color: 0xbfe6ff }); AudioSys.chime(2); residentSay('mirror', pick(NEST_LINES.mirror), 3); });
  NEST.posts.push([X + 1.65, -3.65, 0.5]);
  // reading nook: two big cushions and a pumpkin lantern
  b.add(G.sph, MAT.cloth(0xc49bff), -3.55, 0.18, -1.3, 0, 0, 0, 0.55, 0.2, 0.5); b.add(G.sph, MAT.cloth(0xff9fc8), -3.9, 0.55, -1.3, 0, 0, 0.5, 0.2, 0.42, 0.5);
  b.add(G.sph, MAT.plain(0xff8a2a, { roughness: 0.5 }), -3.7, 0.2, -2.3, 0, 0, 0, 0.24, 0.2, 0.24); b.add(cylGeo(0.03, 0.04, 0.1, 6), MAT.leafDark, -3.7, 0.42, -2.3);
  Glow.add(NW(-3.6, 0.25, -2.15), 0xffa040, 0.9, 0.6);
  NEST.posts.push([X - 3.6, -1.6, 0.7]);
  // rocking horse: rocks when clicked or ridden
  const horse = new THREE.Group(); horse.position.set(X - 0.8, 0, 3.0); horse.rotation.y = Math.PI / 2; g.add(horse);
  const hz = new THREE.Group(); horse.add(hz);
  const hb = new Batch();
  const rocker = new THREE.TorusGeometry(1.3, 0.05, 6, 24, 1.1); rocker.rotateZ(-Math.PI / 2 - 0.55);
  for (const s of [-1, 1]) hb.add(rocker, MAT.woodDark, s * 0.22, 1.33, 0, 0, Math.PI / 2, 0);
  for (const [x, z] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]]) hb.add(cylGeo(0.04, 0.04, 0.3, 6), MAT.woodPale, x, 0.2, z);
  hb.add(G.sph, MAT.plain(0xffffff, { roughness: 0.5 }), 0, 0.45, 0, 0, 0, 0, 0.24, 0.2, 0.45);
  hb.add(G.sph, MAT.plain(0xffffff, { roughness: 0.5 }), 0, 0.72, 0.42, 0.6, 0, 0, 0.13, 0.22, 0.15);
  hb.add(G.sph, MAT.plain(0xffffff, { roughness: 0.5 }), 0, 0.82, 0.58, 0, 0, 0, 0.1, 0.09, 0.15);
  hb.add(G.sph, MAT.plain(0xc49bff), 0, 0.82, 0.32, 0.4, 0, 0, 0.05, 0.18, 0.14);
  hb.add(G.sph, MAT.plain(0xc49bff), 0, 0.5, -0.48, -0.8, 0, 0, 0.05, 0.08, 0.2);
  hb.add(boxGeo(0.3, 0.04, 0.3), pink, 0, 0.64, 0);
  for (const s of [-1, 1]) hb.add(G.sphLo, black, s * 0.08, 0.86, 0.68, 0, 0, 0, 0.02, 0.02, 0.02);
  hb.build(hz);
  let rockT = 0;
  const rockSpot = spot('nest', NT.x - 0.8, 3.0, { y: 0.55, face: Math.PI / 2, verbs: ['play'], sp: 'hf', approach: [NT.x - 0.8, 2.0], hop: 0.35, pose: 'rock' });
  onTick((t, dt) => { rockT = Math.max(0, rockT - dt); const on = rockT > 0 || (rockSpot.occupant && rockSpot.occupant.mode === 'act'); hz.rotation.x = damp(hz.rotation.x, on ? Math.sin(t * 3.2) * 0.22 : 0, 5, dt); });
  const horseHit = mesh(boxGeo(0.6, 1.0, 1.4), HIT_MAT, 0, 0.5, 0, horse, { cast: false, receive: false });
  addProp(horseHit, 'rockinghorse', () => { rockT = 4; AudioSys.neigh(); FX.burst('sparkle', NW(-0.8, 1.0, 3.0), 10, { color: 0xc49bff }); });
  NEST.posts.push([X - 0.8, 3.0, 0.65]);
  // a tiny castle dollhouse on a low table: a castle inside the castle
  b.push(3.05, 0, 1.25, -Math.PI / 2 - 0.3);
  b.add(cylGeo(0.62, 0.62, 0.06, 20), MAT.woodPale, 0, 0.42, 0); b.add(cylGeo(0.06, 0.08, 0.4, 8), MAT.woodPale, 0, 0.2, 0);
  b.add(boxGeo(0.7, 0.36, 0.45), MAT.stoneCap, 0, 0.63, 0);
  for (const [x, z] of [[-0.35, -0.22], [0.35, -0.22], [-0.35, 0.22], [0.35, 0.22]]) { b.add(cylGeo(0.08, 0.08, 0.5, 10), MAT.stoneCap, x, 0.7, z); b.add(new THREE.ConeGeometry(0.11, 0.2, 10), MAT.roofBlue, x, 1.05, z); }
  b.add(boxGeo(0.14, 0.18, 0.02), MAT.woodDark, 0, 0.54, 0.23);
  b.pop();
  const dhHit = mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.2, 10), HIT_MAT, X + 3.05, 0.6, 1.25, g, { cast: false, receive: false });
  addProp(dhHit, 'dollhouse', () => { FX.burst('sparkle', NW(3.05, 1.1, 1.25), 20, { color: 0xffe39a }); AudioSys.chime(1); Speech.narrate(pick(NEST_LINES.dollhouse), 3); });
  NEST.posts.push([X + 3.05, 1.25, 0.75]);
  // Mochi's basket
  b.add(cylGeo(0.55, 0.45, 0.22, 16, 0.5, true), MAT.hay, 1.5, 0.11, 3.0); b.add(cylGeo(0.5, 0.5, 0.08, 16), MAT.cloth(0xffac5a), 1.5, 0.06, 3.0);
  // a bat mobile floating over the rug
  const mob = new THREE.Group(); mob.position.set(X + 0.2, 3.0, -0.2); g.add(mob);
  mesh(cylGeo(0.012, 0.012, 1.2, 4), MAT.gold, 0, 0, 0, mob).rotation.z = Math.PI / 2; mesh(cylGeo(0.012, 0.012, 1.2, 4), MAT.gold, 0, 0, 0, mob).rotation.x = Math.PI / 2;
  const batShape = new THREE.Shape(); batShape.moveTo(-0.22, 0); batShape.quadraticCurveTo(-0.1, 0.1, 0, 0.03); batShape.quadraticCurveTo(0.1, 0.1, 0.22, 0); batShape.quadraticCurveTo(0.1, -0.02, 0.06, -0.08); batShape.lineTo(0, -0.04); batShape.lineTo(-0.06, -0.08); batShape.quadraticCurveTo(-0.1, -0.02, -0.22, 0);
  const batGeo = new THREE.ShapeGeometry(batShape);
  for (const [x, z, c] of [[0.6, 0, black], [-0.6, 0, purple], [0, 0.6, black], [0, -0.6, purple]]) {
    mesh(cylGeo(0.005, 0.005, 0.4, 3), MAT.gold, x, -0.2, z, mob, { cast: false });
    const bt = mesh(batGeo, new THREE.MeshStandardMaterial({ color: c.color, side: THREE.DoubleSide, roughness: 0.6 }), x, -0.42, z, mob); bt.rotation.y = Math.atan2(x, z);
  }
  mesh(G.sphLo, MAT.gold, 0, 0.12, 0, mob).scale.setScalar(0.07);
  onTick((t) => { if (g.visible) mob.rotation.y = t * 0.4; });
  // ---- (version 135) outside: the Secret Tower stands at the top of the castle's north-east tower, so below and round it
  // are the castle's own roofs and battlements, its other towers with their pointed roofs, and stars and a moon above ----
  { const wallM = MAT.plain(0xf4ead8, { roughness: 0.8 }), roofB = MAT.plain(0x4d63c9, { roughness: 0.6 }), roofP = MAT.plain(0xd65a8a, { roughness: 0.6 }), gold = MAT.gold;
    b.add(cylGeo(5.6, 6.2, 12, 10), wallM, 0, -11.3, 0);
    for (const [x, z, y, h, rr, pink] of [[-14, 4, -12, 10, 1.6, 1], [10, -12, -14, 11, 1.8, 0], [-16, -14, -15, 12, 2.0, 0], [14, 10, -16, 10, 1.6, 1]]) {
      b.add(cylGeo(rr, rr * 1.05, h, 12), wallM, x, y + h / 2, z); b.add(new THREE.ConeGeometry(rr + 0.5, rr * 2.6, 12), pink ? roofP : roofB, x, y + h + rr * 1.3, z); b.add(G.sphLo, gold, x, y + h + rr * 2.6 + 0.2, z, 0, 0, 0, 0.25, 0.25, 0.25); }
    for (const [x0, z0, x1, z1] of [[-14, 4, -16, -14], [-16, -14, 10, -12], [-5, 6, -14, 4]]) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      b.add(boxGeo(1.4, 3, len), wallM, mx, -12, mz, 0, ry, 0); for (let k = 0; k < Math.floor(len / 1.4); k++) { const t = (k + 0.5) / Math.floor(len / 1.4) - 0.5; b.add(boxGeo(1.4, 0.7, 0.7), wallM, mx + Math.sin(ry) * t * len, -10.15, mz + Math.cos(ry) * t * len, 0, ry, 0); } }
    starField(g, X, 0, { n: 200, r: 50, y0: 3, y1: 30, seed: 7 });
    moon(g, X - 20, 15, -28, 2.8); }
  b.pop(); b.build(g);
  // a warm pink light and a cool moonlight
  const light = (x, y, z, color, base, dist) => { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(X + x, y, z); g.add(l); LIGHTS.push({ l, base, day: 1, flicker: false, phase: 0 }); };
  light(0.5, 3.0, 0.5, 0xffc0e0, 9, 11); light(-2.5, 2.5, -2.5, 0xb8a8ff, 5, 7);
  // the way back down: click the hatch
  const downHit = mesh(boxGeo(1.2, 1.0, 2.0), HIT_MAT, X - 3.1, 0.3, 1.3, g, { cast: false, receive: false });
  addProp(downHit, 'hatch', () => View.go('castle'));
  // spots
  spot('nest', NT.x - 1.9, -1.9, { y: 0.66, face: faceTo(-1.9, -1.9, 0, 0), verbs: ['sleep', 'nap'], sp: 'hf', owner: 'clementine', approach: [NT.x - 1.0, -1.0], hop: 0.45, pose: 'bed' });
  spot('nest', NT.x + 1.55, -2.75, { face: Math.PI - 0.15, verbs: ['brush', 'look'], sp: 'hf' });
  NEST.wardrobe = spot('nest', NT.x - 0.25, -2.95, { face: Math.PI, verbs: ['look'], sp: 'hf', owner: 'clementine' });
  NEST.wardrobeJulia = spot('nest', NT.x + 0.8, -2.85, { face: faceTo(0.8, -2.85, -0.25, -3.85), verbs: ['look'], sp: 'h', onlyChosen: true });   // Mommy borrows dresses too (only when the wardrobe sends her)
  spot('nest', NT.x + 2.05, -2.05, { face: faceTo(2.05, -2.05, 2.8, -2.8), verbs: ['play', 'look'], sp: 'hfq' });
  spot('nest', NT.x - 3.4, -1.3, { y: 0.32, face: Math.PI / 2, verbs: ['read', 'sit', 'nap'], sp: 'hf', approach: [NT.x - 2.5, -1.3], hop: 0.25, pose: 'bench' });
  spot('nest', NT.x + 2.1, 0.85, { face: faceTo(2.1, 0.85, 3.05, 1.25), verbs: ['play', 'look'], sp: 'hfq' });
  for (const [x, z] of [[0.5, -0.6], [-0.9, 0.5], [0.9, 0.9]]) spot('nest', NT.x + x, z, { face: rand(-Math.PI, Math.PI), verbs: ['dance', 'magic', 'idle'], sp: 'hfq' });
  spot('nest', NT.x + 1.5, 3.0, { y: 0.08, face: -Math.PI * 0.75, verbs: ['sleep', 'idle'], sp: 'q', owner: 'mochi' });
  spot('nest', NT.x + 0.1, 1.9, { face: Math.PI, verbs: ['idle', 'sleep'], sp: 'q' });
  NEST.hub = NW(0.2, 0, 0.4);
  NEST.wander = [NW(0.3, 0, 0.2), NW(-1.5, 0, 1.0), NW(1.4, 0, -0.9), NW(0.4, 0, 2.1), NW(-0.6, 0, -1.5), NW(-1.4, 0, -0.2)];
}
// the little door in the kitchen's north-east corner, and a glow in the tower window above it, show the way up
function buildNestDoor() {
  const door = new THREE.Group(); door.position.set(KDOOR.in.x, 0, -11.13); world.add(door); door.userData.keep = true;
  mesh(new THREE.ShapeGeometry(archWindowShape(0.78, 1.55), 10), MAT.woodDark, 0, 0, 0.01, door, { cast: false });
  mesh(archFrameGeo(0.78, 1.55, 0.1, 0.08), MAT.plain(0x6a2a8a, { roughness: 0.6 }), 0, 0, 0, door, { cast: false });
  for (const y of [0.4, 1.0]) mesh(boxGeo(0.7, 0.05, 0.03), MAT.iron, 0, y, 0.03, door, { cast: false });
  mesh(G.sphLo, MAT.gold, 0.25, 0.75, 0.05, door).scale.setScalar(0.045);
  const heart = new THREE.Shape(); heart.moveTo(0, -0.08); heart.bezierCurveTo(-0.16, 0.02, -0.08, 0.14, 0, 0.06); heart.bezierCurveTo(0.08, 0.14, 0.16, 0.02, 0, -0.08);
  mesh(new THREE.ShapeGeometry(heart), MAT.plain(0xff9fc8, { emissive: 0xff5a9a, emissiveIntensity: 0.6 }), 0, 1.22, 0.04, door, { cast: false });
  const hit = mesh(boxGeo(1.0, 1.7, 0.4), HIT_MAT, 0, 0.85, 0.15, door, { cast: false, receive: false });
  addProp(hit, 'nestDoor', () => View.go('nest'));
  Glow.add(V3(KDOOR.in.x, 1.2, -11.0), 0xff9fd2, 0.6, 0.45);
  // clicking the tower itself goes up too
  const tHit = mesh(new THREE.CylinderGeometry(1.8, 1.8, 6, 10), HIT_MAT, 17.8, 3, -12.3, world, { cast: false, receive: false });
  addProp(tHit, 'nestTower', () => View.go('nest'));
}

export { NEST, useKit };
