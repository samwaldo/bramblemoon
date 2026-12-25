// Bramblemoon Castle: the game. Loaded by index.html as a module; three.js comes from vendor/three through the
// import map there. This file is being split into smaller modules under src/ (see the Architecture roadmap in
// docs/design-notes.md); what is still here is everything that hasn't been moved yet.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { DEG, TAU, V3, clamp, damp, dampAngle, faceTo, lerp, mulberry32, pick, rand, smoothstep, srand, srange, wrapAngle } from './engine/util.js';
import { QUALITY, basePixelRatio, renderer, scene, viewEl } from './engine/renderer.js';
import { LOOK } from './engine/look.js';
import { TEX, bannerTex, canvasTex, star5, textTex } from './engine/textures.js';
import { MAT, TOON_GRAD, celMat, glowMat, std, toon } from './engine/materials.js';
import { Models, TexPack } from './engine/assets.js';
import { Batch, G, lighter, arcPts, archWindowShape, bakeKey, bakedMat, boxGeo, cylGeo, extrudeXZ, mergeGeos, mesh, portalGeo, roundedRectPts, shapeFromXZ, taperTube, xform } from './engine/geometry.js';
import { AudioSys } from './engine/audio.js';
import { meshyOutfits, meshyRig } from './engine/meshy.js';
import { ROOMS, ROOM_IDS, roomWord } from './content/rooms.js';
import { FAVOURITE_LINES, MISSION_LINES } from './content/lines.js';
import { DEFS } from './content/cast.js';
import { LINES, MOMENT_LINES, NARRATION, WISH_LINES, PAIRS, MORE_PAIRS, PORTRAIT_LINES, SLEEPING_LINES, SLOT_WORD, TEA_LINES, STYLE_LINES } from './content/lines.js';
import { VERB_LABEL, resolveVerb } from './content/verbs.js';
import { ICON } from './ui/icons.js';
import { PLACES, PLACE_LIST, groundAt, openFloorWander, placeWalk, placeAt, placeChain, placeOf, portalIn, portalOut, viewOf, viewOfPlace } from './engine/places.js';
import { CASTLE } from './places/castle.js';
import { DUNGEON, SW, inStairwell, useKit as useDungeonKit } from './places/dungeon.js';
import { NEST, useKit as useNestKit } from './places/nest.js';
import { useKit as useBallroomKit, ballroomArrive } from './places/ballroom.js';
import { ROOM_HOOKS, WING, buildWing, useKit as useWingKit } from './places/wing.js';
import { useKit as useVillageKit } from './places/village.js';
import { useKit as useInnKit } from './places/inn.js';
import { useKit as useHideoutKit } from './places/hideout.js';
import { buildCountryside, buildWilds, inWilds, useKit as useWildsKit } from './places/wilds.js';
import { WATER } from './engine/water.js';
import { OUTER, buildHills, buildMeadowToys, inClearing, buildOrchard, buildOuterWall, buildStream, insideOuter, nearStream, useKit as useGroundsKit } from './places/grounds.js';
import { useKit as useGardenKit } from './places/garden.js';
import { useKit as usePaddockKit } from './places/paddock.js';
import { useKit as useLakeKit } from './places/lake.js';
import { useKit as useForestKit } from './places/forest.js';
import { useKit as useIslandKit } from './places/island.js';
import { useKit as useCliffsKit } from './places/cliffs.js';
import { useKit as useCloudsKit } from './places/clouds.js';
import { useKit as useIceKit } from './places/ice.js';
import { useKit as useCavesKit } from './places/caves.js';
import { useKit as useIceHallKit } from './places/icehall.js';
import { useKit as useLagoonKit } from './places/lagoon.js';
import { useKit as useDreamKit } from './places/dream.js';
import { useKit as useCragKit } from './places/crag.js';   // (version 117: joined to the castle's ground, so it takes no plot)
import { useKit as useTowerKit } from './places/witchtower.js';   // (last, so the places before it keep their plots: version 101)
import { Atelier } from './ui/atelier.js';
import { Weather } from './engine/weather.js';
import { Treasure } from './features/treasure.js';
import { Potions } from './features/potions.js';
import { SavePanel } from './ui/savepanel.js';
import { Progress } from './engine/progress.js';
import { Birthday } from './features/birthday.js';
import { Critters } from './features/critters.js';
import { Quests } from './features/quests.js';
import { Outings } from './features/outings.js';
import { Adventures } from './features/adventures.js';
import { Days } from './features/days.js';
import { Keepsakes } from './features/keepsakes.js';
import { FAVOURITES } from './content/favourites.js';
import { Present } from './features/present.js';
import { Seasons } from './features/seasons.js';
import { HideSeek } from './features/hideseek.js';
import { WorldMap } from './ui/worldmap.js';
import { Pickers } from './ui/picker.js';
import { Storybook } from './ui/storybook.js';
import { Photos } from './ui/photos.js';
import { QUESTS } from './content/quests.js';
import { CRITTERS } from './content/critters.js';
import { SPARKLE_MAKERS, WING_TEX, sparkleClash, storyDresser } from './engine/dressup.js';
import { DRESSERS, GOWNS, SPARKLES, gownFiles } from './content/wardrobe.js';
import { FLOWER_COLS, NATURE_MAT, WIND, bushGeo, butterfly, flowerGeos, scatterFlowers, scatterGrass, tileInstances, swaying, treeKinds, tuftGeo } from './engine/nature.js';
// =====================================================================
//  MAP: grid of regions, doors, pathfinding, rooms and activity spots
//  1 cell = 1 world unit. Castle occupies rows 0-22 (z -11.5..11.5),
//  cols 0-33 (x -17..17). The gate, drawbridge and meadow lie south.
// =====================================================================
// (version 95) the grid reaches NR rows further north for the Royal Wing across the moat; the old castle's rows keep
// their numbers in the calls below (fillRect, doorH, doorV and wallH add NR), and the wing is laid out in world units
const NR = 27, GW = 34, GH = 34 + NR, GX0 = -17, GZ0 = -11.5 - NR;
const cellX = (c) => GX0 + c + 0.5, cellZ = (r) => GZ0 + r + 0.5;
const toCol = (x) => Math.floor(x - GX0), toRow = (z) => Math.floor(z - GZ0);
const inGrid = (r, c) => r >= 0 && c >= 0 && r < GH && c < GW;
const TW = { x: -12.5, z: -7.0 };   // the middle of the castle's north-west corner: the Library (version 117: a square room; its round tower, the Witch's Tower until version 101, is up on the witch's crag now)

const REGIONS = ['void', 'library', 'throne', 'kitchen', 'gallery', 'bedroom', 'wclo', 'court', 'eclo', 'stable', 'gate', 'bridge', 'meadow', ...WING.regions.map((r) => r[0])];
const RID = {}; REGIONS.forEach((n, i) => { RID[n] = i; });
const grid = new Uint8Array(GW * GH), blockedCell = new Uint8Array(GW * GH);
const cid = (r, c) => r * GW + c;
function fillRect(name, c0, c1, r0, r1) { for (let r = r0 + NR; r <= r1 + NR; r++) for (let c = c0; c <= c1; c++) grid[cid(r, c)] = RID[name]; }
fillRect('throne', 9, 24, 0, 8);
fillRect('kitchen', 25, 33, 0, 8);
fillRect('library', 0, 8, 0, 8);   // (version 117: the whole corner, square; a round tower stood in it until then)
fillRect('gallery', 0, 33, 9, 11);
fillRect('bedroom', 0, 9, 12, 22);
fillRect('wclo', 10, 11, 12, 22);
fillRect('court', 12, 21, 12, 22);
fillRect('eclo', 22, 23, 12, 22);
fillRect('stable', 24, 33, 12, 22);
fillRect('gate', 15, 18, 23, 24);
fillRect('bridge', 15, 18, 25, 27);
fillRect('meadow', 5, 28, 28, 33);
const regionAt = (x, z) => { const r = toRow(z), c = toCol(x); return inGrid(r, c) ? REGIONS[grid[cid(r, c)]] : 'void'; };
const isCastleCell = (r, c) => r >= NR && r <= NR + 22 && c >= 0 && c < GW;

// ---------- doors & extra walls ----------
const doorEdges = new Set(), wallEdges = new Set(), DOORS = [];
const ekey = (a, b) => (a < b ? a * 10000 + b : b * 10000 + a);
function doorH(r, c0, c1, o = {}) { rawDoorH(r + NR, c0, c1, o); }
function rawDoorH(r, c0, c1, o = {}) {   // opening in the edge between row r and r+1
  for (let c = c0; c <= c1; c++) doorEdges.add(ekey(cid(r, c), cid(r + 1, c)));
  DOORS.push({ axis: 'h', a: GX0 + c0, b: GX0 + c1 + 1, at: GZ0 + r + 1, ...o });
}
function doorV(c, r0, r1, o = {}) { rawDoorV(c, r0 + NR, r1 + NR, o); }
function rawDoorV(c, r0, r1, o = {}) {   // opening in the edge between col c and c+1
  for (let r = r0; r <= r1; r++) doorEdges.add(ekey(cid(r, c), cid(r, c + 1)));
  DOORS.push({ axis: 'v', a: GZ0 + r0, b: GZ0 + r1 + 1, at: GX0 + c + 1, ...o });
}
function wallH(r, c0, c1) { r += NR; for (let c = c0; c <= c1; c++) wallEdges.add(ekey(cid(r, c), cid(r + 1, c))); }
doorH(8, 3, 5, { style: 'arch', torches: true, side: 1 });
doorH(8, 15, 18, { style: 'grand', torches: true, side: 1 });
doorH(8, 28, 30, { style: 'arch', torches: true, side: 1 });
doorV(24, 3, 4, { style: 'arch' });
doorH(11, 4, 6, { style: 'arch', torches: true, side: -1 });
doorH(11, 10, 11, { style: 'open' });
doorH(11, 15, 18, { style: 'grand', torches: true, side: -1 });
doorH(11, 22, 23, { style: 'open' });
doorH(11, 27, 29, { style: 'arch', torches: true, side: -1 });
doorV(9, 16, 17, { style: 'arch' });
doorV(23, 16, 18, { style: 'barn' });
for (const [r0, r1] of [[13, 14], [16, 17], [19, 20]]) { doorV(11, r0, r1, { style: 'none' }); doorV(21, r0, r1, { style: 'none' }); }
doorH(22, 15, 18, { style: 'none' });
doorH(24, 15, 18, { style: 'none' });
doorH(27, 15, 18, { style: 'none' });
wallH(12, 31, 33); wallH(15, 31, 33); wallH(18, 31, 33);   // stable stall partitions
// the Royal Wing across the moat (version 95, src/places/wing.js), laid out in world units
function fillXZ(name, x0, x1, z0, z1) { for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const x = cellX(c), z = cellZ(r); if (x > x0 && x < x1 && z > z0 && z < z1) grid[cid(r, c)] = RID[name]; } }
for (const [name, x0, x1, z0, z1] of WING.regions) fillXZ(name, x0, x1, z0, z1);
for (const [axis, at, a, b, o] of WING.doors) {
  if (axis === 'x') rawDoorH(toRow(at - 0.5), toCol(a + 0.5), toCol(b - 0.5), o);   // a door in a wall along x, at z = at
  else rawDoorV(toCol(at - 0.5), toRow(a + 0.5), toRow(b - 0.5), o);               // one in a wall along z, at x = at
}

function block(x0, z0, x1, z1) {   // mark cells whose centres fall inside the rectangle as blocked
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    const x = cellX(c), z = cellZ(r);
    if (x >= Math.min(x0, x1) && x <= Math.max(x0, x1) && z >= Math.min(z0, z1) && z <= Math.max(z0, z1)) blockedCell[cid(r, c)] = 1;
  }
}
function blockAt(x, z) { const r = toRow(z), c = toCol(x); if (inGrid(r, c)) blockedCell[cid(r, c)] = 1; }
// (version 142) every cell a round thing of radius rad overlaps, even a little (blockCircle only takes the cells whose
// middles it covers, so a pot standing where four cells meet blocked none of them and friends walked through it)
function blockRound(x, z, rad) { for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const dx = Math.max(Math.abs(cellX(c) - x) - 0.5, 0), dz = Math.max(Math.abs(cellZ(r) - z) - 0.5, 0); if (Math.hypot(dx, dz) < rad) blockedCell[cid(r, c)] = 1; } }
function blockCircle(x, z, rad) { for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) if (Math.hypot(cellX(c) - x, cellZ(r) - z) < rad) blockedCell[cid(r, c)] = 1; }

// ---------- connectivity ----------
function walkable(r, c) { if (!inGrid(r, c)) return false; const i = cid(r, c); return grid[i] !== 0 && !blockedCell[i]; }
function passable(r1, c1, r2, c2) {
  if (!walkable(r1, c1) || !walkable(r2, c2)) return false;
  const a = cid(r1, c1), b = cid(r2, c2), k = ekey(a, b);
  if (wallEdges.has(k)) return false;
  if (grid[a] === grid[b]) return true;
  return doorEdges.has(k);
}
function stepOK(r, c, dr, dc) {
  if (dr === 0 || dc === 0) return passable(r, c, r + dr, c + dc);
  return passable(r, c, r + dr, c) && passable(r + dr, c, r + dr, c + dc) && passable(r, c, r, c + dc) && passable(r, c + dc, r + dr, c + dc);
}
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
function heapPush(h, n) { h.push(n); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
function heapPop(h) {
  const top = h[0], last = h.pop();
  if (h.length) { h[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } }
  return top;
}
function astar(sr, sc, tr, tc) {
  const N = GW * GH, gS = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const h = (r, c) => { const dr = Math.abs(r - tr), dc = Math.abs(c - tc); return Math.max(dr, dc) + (Math.SQRT2 - 1) * Math.min(dr, dc); };
  const s = cid(sr, sc), t = cid(tr, tc), open = [];
  gS[s] = 0; heapPush(open, [h(sr, sc), s]);
  while (open.length) {
    const cur = heapPop(open)[1];
    if (closed[cur]) continue; closed[cur] = 1;
    if (cur === t) break;
    const r = (cur / GW) | 0, c = cur % GW;
    for (const [dr, dc, cost] of DIRS) {
      const nr = r + dr, nc = c + dc; if (!inGrid(nr, nc)) continue;
      const n = cid(nr, nc); if (closed[n] || !stepOK(r, c, dr, dc)) continue;
      const ng = gS[cur] + cost; if (ng < gS[n]) { gS[n] = ng; came[n] = cur; heapPush(open, [ng + h(nr, nc), n]); }
    }
  }
  if (!closed[t]) return null;
  const path = []; for (let k = t; k !== -1; k = came[k]) path.push([(k / GW) | 0, k % GW]);
  return path.reverse();
}
const CLEAR = 0.4;
function cornerOK(r, c, dr, dc) { return passable(r + dr, c, r + dr, c + dc) && passable(r, c + dc, r + dr, c + dc) && passable(r, c, r + dr, c) && passable(r, c, r, c + dc); }
function pointClear(x, z) {
  const r = toRow(z), c = toCol(x); if (!walkable(r, c)) return false;
  const fx = x - (GX0 + c), fz = z - (GZ0 + r);
  const W = fx < CLEAR, E = fx > 1 - CLEAR, Nn = fz < CLEAR, S = fz > 1 - CLEAR;
  if (W && !passable(r, c, r, c - 1)) return false;
  if (E && !passable(r, c, r, c + 1)) return false;
  if (Nn && !passable(r, c, r - 1, c)) return false;
  if (S && !passable(r, c, r + 1, c)) return false;
  if (W && Nn && !cornerOK(r, c, -1, -1) && Math.hypot(fx, fz) < CLEAR) return false;
  if (E && Nn && !cornerOK(r, c, -1, 1) && Math.hypot(1 - fx, fz) < CLEAR) return false;
  if (W && S && !cornerOK(r, c, 1, -1) && Math.hypot(fx, 1 - fz) < CLEAR) return false;
  if (E && S && !cornerOK(r, c, 1, 1) && Math.hypot(1 - fx, 1 - fz) < CLEAR) return false;
  return true;
}
function segClear(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), steps = Math.max(1, Math.ceil(len / 0.1));
  let pr = toRow(az), pc = toCol(ax);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, x = ax + dx * t, z = az + dz * t, r = toRow(z), c = toCol(x);
    if (r !== pr || c !== pc) { const dr = r - pr, dc = c - pc; if (Math.abs(dr) > 1 || Math.abs(dc) > 1 || !stepOK(pr, pc, dr, dc)) return false; pr = r; pc = c; }
    if (!pointClear(x, z)) return false;
  }
  return true;
}
function smoothPath(pts) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 40);
    for (; j > i + 1; j--) if (segClear(pts[i][0], pts[i][1], pts[j][0], pts[j][1])) break;
    out.push(pts[j]); i = j;
  }
  return out;
}
function nearestWalkable(r, c, regionFilter = null) {
  for (let rad = 0; rad <= 5; rad++) {
    let best = null, bd = 1e9;
    for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
      if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
      const rr = r + dr, cc = c + dc; if (!walkable(rr, cc)) continue;
      if (regionFilter && !regionFilter(REGIONS[grid[cid(rr, cc)]])) continue;
      const d = dr * dr + dc * dc; if (d < bd) { bd = d; best = [rr, cc]; }
    }
    if (best) return best;
  }
  return null;
}
// ground path between two points; returns [[x,z], ...] including both ends, or null
function groundPath(fx, fz, tx, tz) {
  let sr = toRow(fz), sc = toCol(fx), tr = toRow(tz), tc = toCol(tx);
  if (!walkable(sr, sc)) { const n = nearestWalkable(sr, sc); if (!n) return null; [sr, sc] = n; }
  if (!walkable(tr, tc)) { const n = nearestWalkable(tr, tc); if (!n) return null; [tr, tc] = n; }
  const cells = astar(sr, sc, tr, tc); if (!cells) return null;
  const pts = [[fx, fz]];
  for (let i = 1; i < cells.length - 1; i++) pts.push([cellX(cells[i][1]), cellZ(cells[i][0])]);
  if (cells.length > 1) pts.push([tx, tz]); else pts.push([tx, tz]);
  return smoothPath(pts);
}

const REGION_ROOM = { library: 'library', throne: 'throne', kitchen: 'kitchen', gallery: 'gallery', bedroom: 'bedroom', wclo: 'court', court: 'court', eclo: 'court', gate: 'court', stable: 'stable', bridge: 'meadow', meadow: 'meadow', ...WING.regionRoom };
function roomAt(x, z, y = 0) {
  const here = placeOf(x, z);
  for (const pl of PLACE_LIST) if (pl.parent === here && pl.id !== here && pl.entrance && pl.entrance(x, z)) return pl.id;   // its stairwell or door in the castle (or the inn's door in the village)
  if (here !== 'castle') return here;
  return REGION_ROOM[regionAt(x, z)] || null;
}

// ---------- activity spots ----------
const SPOTS = [];
function spot(room, x, z, o = {}) {
  const s = {
    id: SPOTS.length, room, pos: V3(x, o.y || 0, z), face: o.face ?? 0, verbs: o.verbs || ['idle'], sp: o.sp || 'hqf',
    owner: o.owner || null, tea: !!o.tea, onlyChosen: !!o.onlyChosen, level: o.level || 0, hop: o.hop || 0, pose: o.pose || null, occupant: null, approach: null, _ap: o.approach || null,
  };
  SPOTS.push(s); return s;
}
function finalizeSpots() {
  for (const s of SPOTS) {
    if (placeOf(s.pos.x, s.pos.z) !== 'castle') { s.approach = s._ap ? V3(s._ap[0], 0, s._ap[1]) : V3(s.pos.x, 0, s.pos.z); continue; }
    if (s._ap) { s.approach = V3(s._ap[0], 0, s._ap[1]); continue; }
    if (s.pos.y < 0.05 && pointClear(s.pos.x, s.pos.z)) { s.approach = V3(s.pos.x, 0, s.pos.z); continue; }
    const regs = Object.keys(REGION_ROOM).filter((k) => REGION_ROOM[k] === s.room);
    const n = nearestWalkable(toRow(s.pos.z), toCol(s.pos.x), (reg) => regs.includes(reg));
    s.approach = n ? V3(cellX(n[1]), 0, cellZ(n[0])) : V3(s.pos.x, 0, s.pos.z);
  }
}
// a free, walkable fallback spot in a room when all named spots are busy
function wanderSpot(room) {
  const regs = Object.keys(REGION_ROOM).filter((k) => REGION_ROOM[k] === room);
  if (PLACES[room] && PLACES[room] !== CASTLE) return openFloorWander(PLACES[room], room, (p) => AGENTS.some((a) => a.spot && a.spot.pos.distanceTo(p) < 1.1));
  // every cell of the room a friend can stand on and walk to (worked out once per room, after the world is built).
  // Picking from this list, rather than trying cells at random, means an order to a crowded room is never dropped
  // because the cell chosen happened to be walled in (a stable stall) or eighty random tries all missed the room.
  const cells = WANDER_CELLS[room] || (WANDER_CELLS[room] = wanderCells(regs));
  if (!cells.length) return null;
  const taken = (p) => AGENTS.some((a) => (a.spot && a.spot.pos.distanceTo(p) < 1.1) || (a.dest && a.dest.pos.distanceTo(p) < 1.1));
  const free = cells.filter((p) => !taken(p));
  const p = pick(free.length ? free : cells).clone();   // a full room: stand close to someone rather than not go
  return { room, pos: p, face: rand(-Math.PI, Math.PI), verbs: ['idle'], sp: 'hqf', level: 0, hop: 0, approach: p.clone(), temp: true };
}
const WANDER_CELLS = {};
let REACHABLE = null;
function wanderCells(regs) {
  if (!REACHABLE) {   // flood fill from the courtyard: every cell a friend can actually walk to
    REACHABLE = new Uint8Array(GW * GH);
    const s = nearestWalkable(toRow(5.2), toCol(0)), stack = s ? [s] : [];
    if (s) REACHABLE[cid(s[0], s[1])] = 1;
    while (stack.length) {
      const [r, c] = stack.pop();
      for (const [dr, dc] of DIRS) { const nr = r + dr, nc = c + dc; if (!inGrid(nr, nc) || REACHABLE[cid(nr, nc)] || !stepOK(r, c, dr, dc)) continue; REACHABLE[cid(nr, nc)] = 1; stack.push([nr, nc]); }
    }
  }
  const out = [];
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    const reg = REGIONS[grid[cid(r, c)]];
    if (!REACHABLE[cid(r, c)] || !regs.includes(reg) || reg === 'bridge' || reg === 'span') continue;
    const x = cellX(c), z = cellZ(r);
    if (pointClear(x, z)) out.push(V3(x, 0, z));
  }
  return out;
}

// =====================================================================
//  WORLD: floating island, moat, curtain walls, towers, gatehouse,
//  drawbridge, the witch's tower, rooms, furniture and props
// =====================================================================
const world = new THREE.Group(); scene.add(world); CASTLE.group = world;
const TORCHES = [], CANDLES = [], FLAGS = [], PROPS = [], PROP_HITS = [], FADERS = [], LIGHTS = [], TICKS = [];
const SIDES = {}, OVERLAYS = {}, PORTRAITS = {}, WINDOW_MATS = [];
const onTick = (fn) => TICKS.push(fn);
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });
const worldPos = (o) => o.getWorldPosition(new THREE.Vector3());

// merge every static mesh under `root` (by material) into a few big meshes; `keep` objects and their subtrees are left alone
function flattenInto(root, keep = () => false) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), victims = [];
  const visit = (o) => {
    for (const c of [...o.children]) {
      if (c.userData.keep || keep(c)) continue;
      if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material) && c.material !== HIT_MAT && c.material.visible !== false) {
        const bk = bakeKey(c.material), key = bk || c.material;
        let b = buckets.get(key); if (!b) buckets.set(key, b = { geos: [], cast: false, receive: false, order: c.renderOrder, mat: bk ? bakedMat(bk, c.material) : c.material });
        const m = inv.clone().multiply(c.matrixWorld);
        const cg = lighter(c.geometry, m);   // (small balls, posts and cones merge with fewer sides, version 51)
        let g = cg.index ? cg.toNonIndexed() : cg.clone();
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        if (!g.attributes.normal) g.computeVertexNormals();
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        if (bk) { const cc = c.material.color, n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }
        g.applyMatrix4(m);
        if (m.determinant() < 0) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i += 3) for (const A of [P, N, U]) { const k = A.itemSize; for (let j = 0; j < k; j++) { const t = A.array[(i + 1) * k + j]; A.array[(i + 1) * k + j] = A.array[(i + 2) * k + j]; A.array[(i + 2) * k + j] = t; } } }
        if (globalThis.__TRACE) g.userData.srcs = c.userData.srcs || [[g.attributes.position.count, c.userData.src || (c.parent && c.parent.userData.src) || '']];
        b.geos.push(g); b.cast = b.cast || c.castShadow; b.receive = b.receive || c.receiveShadow; victims.push(c);
        const pr = c.userData.prop || null; if (b.prop === undefined) b.prop = pr; else if (b.prop !== pr) b.prop = null;
      }
      if (!c.isSprite && !c.isPoints) visit(c);
    }
  };
  visit(root);
  for (const v of victims) if (v.parent) v.parent.remove(v);
  if (victims.some((v) => v.userData.prop)) { const dead = new Set(victims); for (let i = PROP_HITS.length - 1; i >= 0; i--) if (dead.has(PROP_HITS[i])) PROP_HITS.splice(i, 1); }
  const out = [];
  for (const b of buckets.values()) { const srcs = globalThis.__TRACE ? b.geos.flatMap((g) => g.userData.srcs) : null; const mm = new THREE.Mesh(mergeGeos(b.geos), b.mat); if (srcs) mm.userData.srcs = srcs; mm.castShadow = b.cast; mm.receiveShadow = b.receive; mm.renderOrder = b.order; if (b.prop) { mm.userData.prop = b.prop; PROP_HITS.push(mm); } root.add(mm); out.push(mm); }
  return out;
}
// one additive point layer for all the torch and candle glows
const Glow = (() => {
  const CAP = 160, geo = new THREE.BufferGeometry();
  const P = new Float32Array(CAP * 3), Cc = new Float32Array(CAP * 3), S = new Float32Array(CAP), A = new Float32Array(CAP);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aColor', new THREE.BufferAttribute(Cc, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(S, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(A, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 30 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aSize; attribute float aAlpha; attribute vec3 aColor; uniform float uScale; varying float vA; varying vec3 vC; void main(){ vA = aAlpha; vC = aColor; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * uScale; }',
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float r = length(gl_PointCoord * 2.0 - 1.0); float a = smoothstep(1.0, 0.0, r); a = a * a * 0.75 + smoothstep(0.3, 0.0, r) * 0.5; a *= vA; if (a < 0.004) discard; gl_FragColor = vec4(vC, a);\n #include <colorspace_fragment>\n }',
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
  let n = 0; const tmp = new THREE.Color();
  return {
    add(p, color, size, alpha) { const i = n++; P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; tmp.set(color); Cc[i * 3] = tmp.r; Cc[i * 3 + 1] = tmp.g; Cc[i * 3 + 2] = tmp.b; S[i] = size; A[i] = alpha; geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = geo.attributes.aColor.needsUpdate = true; return i; },
    set(i, size, alpha) { S[i] = size; A[i] = alpha; },
    move(i, x, y, z) { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; geo.attributes.position.needsUpdate = true; },
    update(scale) { mat.uniforms.uScale.value = scale; geo.attributes.aSize.needsUpdate = geo.attributes.aAlpha.needsUpdate = true; },
  };
})();
MAT.window = std({ color: 0x9cc6ea, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 }); MAT.window.userData.noBake = true;
WINDOW_MATS.push({ mat: MAT.window, glow: new THREE.Color(0xffc46b) });
MAT.water = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 }, uDeep: { value: new THREE.Color('#2f86c4') }, uShallow: { value: new THREE.Color('#7fd3ea') },
    uGlint: { value: new THREE.Color('#ffffff') }, uAlpha: { value: 0.9 },
  },
  vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uGlint; uniform float uAlpha; varying vec2 vW;
    float wv(vec2 p){ return sin(p.x*1.3+uTime*1.1)*0.5 + sin(p.y*1.7-uTime*0.9)*0.5 + sin((p.x+p.y)*0.8+uTime*0.7)*0.5; }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){
      float w = wv(vW);
      vec3 c = mix(uDeep, uShallow, 0.5 + 0.22*w);
      float gl = smoothstep(1.1, 1.42, wv(vW*2.3 + vec2(3.0,1.0)));
      c += uGlint * gl * 0.35;
      // (version 102) ripple strokes like the storybook water's (src/engine/water.js), and twinkling glints
      vec2 q = vW + vec2(0.1, 0.05) * uTime;
      float band = abs(fract(q.y * 0.9 + q.x * 0.25 + noise(q * 0.55) * 2.2) - 0.5);
      c = mix(c, mix(uShallow, vec3(1.0), 0.5), smoothstep(0.045, 0.0, band - 0.012) * smoothstep(0.5, 0.72, noise(q * vec2(1.6, 0.9) + 3.0)) * 0.45);
      float h = hash(floor(q * 2.2)); c += uGlint * step(0.965, h) * smoothstep(0.35, 0.0, length(fract(q * 2.2) - 0.5)) * (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0)) * 0.6;
      gl_FragColor = vec4(c, uAlpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false,
});
TEX.rainbowRing = canvasTex(256, 256, (g) => {
  const cols = ['#ff5a6e', '#ff9b4a', '#ffe15a', '#6ee07a', '#5ab8ff', '#9b7bff'];
  for (let i = 0; i < 6; i++) { g.strokeStyle = cols[i]; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 125 - i * 4.6, 0, TAU); g.stroke(); }
}, { repeat: false });

// ---------- shared small geometries ----------
const GEO = {
  flame: new THREE.ConeGeometry(0.1, 0.34, 10), flameCore: new THREE.ConeGeometry(0.055, 0.2, 8),
  hitBall: new THREE.SphereGeometry(0.4, 8, 6),
  barrel: new THREE.LatheGeometry([[0.28, 0], [0.34, 0.2], [0.36, 0.4], [0.34, 0.6], [0.28, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)), 14),
  candle: new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8), candleFlame: new THREE.ConeGeometry(0.04, 0.12, 8),
};

// ---------- small building blocks ----------
function addProp(root, name, onClick) {
  const rec = { root, name, onClick }; root.userData.keep = true;
  root.traverse((o) => { if (o.isMesh) { o.userData.prop = rec; PROP_HITS.push(o); } });
  PROPS.push(rec); return rec;
}
const TORCH_FLAMES = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.34, 10), MAT.fire, 96);
const TORCH_CORES = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.2, 8), MAT.fireCore, 96);
const CANDLE_FLAMES = new THREE.InstancedMesh(GEO.candleFlame, MAT.fire, 128), _cq = new THREE.Quaternion();   // (version 98)
for (const im of [TORCH_FLAMES, TORCH_CORES, CANDLE_FLAMES]) { im.count = 0; im.frustumCulled = false; im.castShadow = false; scene.add(im); }
function addTorch(parent, x, y, z, ang, side = null) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ang; parent.add(g);
  mesh(boxGeo(0.16, 0.34, 0.05), MAT.iron, 0, -0.05, 0.025, g, { cast: false });
  mesh(boxGeo(0.05, 0.05, 0.26), MAT.iron, 0, -0.12, 0.15, g, { cast: false });
  mesh(cylGeo(0.09, 0.06, 0.12, 10), MAT.iron, 0, -0.06, 0.27, g, { cast: false });
  mesh(cylGeo(0.045, 0.035, 0.42, 8), MAT.wood, 0, -0.14, 0.27, g, { cast: false });
  const hit = mesh(GEO.hitBall, HIT_MAT, 0, 0.12, 0.27, g, { cast: false, receive: false });
  g.updateMatrixWorld(true);
  const p = V3(0, 0.2, 0.27).applyMatrix4(g.matrixWorld);
  const t = { p, idx: TORCHES.length, phase: Math.random() * 10, flare: 0, side, glow: Glow.add(p.clone().add(V3(0, 0.03, 0)), 0xffa24a, 1.2, 0.7) };
  TORCHES.push(t); TORCH_FLAMES.count = TORCH_CORES.count = TORCHES.length;
  addProp(hit, 'torch', () => { t.flare = 1; FX.burst('ember', t.p.clone(), 16); AudioSys.whoosh(); });
  return t;
}
function addCandles(parent, x, y, z, n = 3, spread = 0.22) {
  for (let i = 0; i < n; i++) {
    const cx = x + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * spread);
    mesh(GEO.candle, MAT.plain(0xfff4e0), cx, y + 0.14, z, parent, { cast: false });
    // (version 98: every candle flame is one instance of a single mesh, flickering as before)
    parent.updateMatrixWorld(true); const p = V3(cx, y + 0.34, z).applyMatrix4(parent.matrixWorld);
    const idx = CANDLE_FLAMES.count++;
    CANDLES.push({ f: true, idx, p, gl: Glow.add(V3(cx, y + 0.36, z).applyMatrix4(parent.matrixWorld), 0xffb35c, 0.55, 0.55), phase: Math.random() * 10 });
  }
}
function archFrameGeo(w, h, t, d) {
  const W = w / 2 + t, s = new THREE.Shape();
  s.moveTo(-W, -t); s.lineTo(W, -t); s.lineTo(W, h - w / 2); s.absarc(0, h - w / 2, W, 0, Math.PI, false); s.lineTo(-W, -t);
  s.holes.push(archWindowShape(w, h));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
  return g;
}
function addWindow(parent, x, y, z, ang, w = 0.9, h = 1.5, { mat = MAT.window, frame = MAT.stoneCap, sill = true, mull = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ang; parent.add(g);
  mesh(new THREE.ShapeGeometry(archWindowShape(w, h), 10), mat, 0, 0, 0.012, g, { cast: false });
  mesh(archFrameGeo(w, h, 0.13, 0.09), frame, 0, 0, 0, g, { cast: false });
  if (mull) { mesh(boxGeo(0.05, h - 0.06, 0.03), MAT.iron, 0, (h - 0.06) / 2, 0.035, g, { cast: false }); mesh(boxGeo(w, 0.05, 0.03), MAT.iron, 0, h * 0.55, 0.035, g, { cast: false }); }
  if (sill) mesh(boxGeo(w + 0.36, 0.1, 0.2), frame, 0, -0.1, 0.09, g, { cast: false });
  return g;
}
function addBanner(parent, x, yTop, z, ang, tex, w = 0.9, h = 1.7) {
  const g = new THREE.Group(); g.position.set(x, yTop, z); g.rotation.y = ang; parent.add(g);
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, -h); s.lineTo(0, -h + 0.3); s.lineTo(-w / 2, -h); s.closePath();
  const geo = new THREE.ShapeGeometry(s); const uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, 1 + p.getY(i) / h);
  mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.95 }), 0, 0, 0.04, g, { cast: false });
  const rod = mesh(G.cyl, MAT.gold, 0, 0, 0.07, g, { cast: false }); rod.scale.set(0.035, w + 0.3, 0.035); rod.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) mesh(G.sphLo, MAT.gold, sx * (w / 2 + 0.16), 0, 0.07, g, { cast: false }).scale.setScalar(0.06);
  return g;
}
function addFlag(parent, x, y, z, color = 0xe2557a, len = 1.3, mat = null) {
  mesh(cylGeo(0.035, 0.035, 1.7, 6), mat || MAT.gold, x, y + 0.85, z, parent, { cast: false });
  const geo = new THREE.PlaneGeometry(len, 0.62, 10, 1); geo.translate(len / 2, 0, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - (p.getX(i) / len) * 0.85));
  const m = mesh(geo, mat ? mat.userData.flagMat : new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.9 }), x, y + 1.38, z, parent, { cast: false });
  m.rotation.y = -0.6; m.userData.keep = true;
  FLAGS.push({ m, base: p.array.slice(), len, phase: Math.random() * 6 });
  return m;
}
function addLight(x, y, z, color, base, dist, day = 0.08, flicker = true) {
  const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(x, y, z); world.add(l);
  LIGHTS.push({ l, base, day, flicker, phase: Math.random() * 10 }); return l;
}
function pillar(b, x, z, h = 3.4, r = 0.32, mat = MAT.stoneCap) {
  b.add(boxGeo(r * 2.9, 0.3, r * 2.9), mat, x, 0.15, z);
  b.add(cylGeo(r, r * 1.06, h - 0.6, 16), mat, x, 0.3 + (h - 0.6) / 2, z);
  b.add(boxGeo(r * 2.8, 0.3, r * 2.8), mat, x, h - 0.15, z);
}
function runnerGeo(w, len) {
  const g = new THREE.PlaneGeometry(w, len); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / (w * 2));
  return g;
}
function table(b, x, z, w, d, h, ry = 0, mat = MAT.wood) {
  b.push(x, 0, z, ry);
  b.add(boxGeo(w, 0.12, d), mat, 0, h - 0.06, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(boxGeo(0.12, h - 0.12, 0.12), mat, sx * (w / 2 - 0.12), (h - 0.12) / 2, sz * (d / 2 - 0.12));
  b.pop();
}
function stool(b, x, z, h = 0.42) {
  b.push(x, 0, z);
  b.add(cylGeo(0.26, 0.26, 0.08, 14), MAT.wood, 0, h - 0.04, 0);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.add(G.cylLo, MAT.woodDark, Math.cos(a) * 0.16, (h - 0.08) / 2, Math.sin(a) * 0.16, 0, 0, 0, 0.035, h - 0.08, 0.035); }
  b.pop();
}
function barrel(b, x, z, s = 1, extra = null) {
  b.push(x, 0, z, 0, s);
  b.add(GEO.barrel, MAT.wood, 0, 0, 0);
  for (const y of [0.15, 0.65]) b.add(new THREE.TorusGeometry(0.345, 0.025, 6, 20), MAT.iron, 0, y, 0, Math.PI / 2, 0, 0);
  b.add(cylGeo(0.28, 0.28, 0.02, 14), MAT.woodDark, 0, 0.8, 0);
  if (extra) extra(b);
  b.pop();
}
function crate(b, x, z, s = 0.7, ry = 0) {
  b.push(x, 0, z, ry);
  b.add(boxGeo(s, s, s), MAT.woodPale, 0, s / 2, 0);
  for (const sz of [-1, 1]) { b.add(boxGeo(s + 0.02, 0.08, 0.04), MAT.wood, 0, s * 0.2, sz * s / 2); b.add(boxGeo(s + 0.02, 0.08, 0.04), MAT.wood, 0, s * 0.8, sz * s / 2); }
  b.pop();
}
function cellFloorGeo(cells, y, uvScale = 0.5) {
  const pos = [], nor = [], uv = [];
  for (const [x0, z0] of cells) {
    const x1 = x0 + 1, z1 = z0 + 1;
    const A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
    for (const v of [A, C, B, A, D, C]) { pos.push(...v); nor.push(0, 1, 0); uv.push(v[0] * uvScale, -v[2] * uvScale); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function flatCircle(r, y, mat, x, z, parent = world, uvRepeat = 1) {
  const g = new THREE.CircleGeometry(r, 40); g.rotateX(-Math.PI / 2);
  if (uvRepeat !== 1) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvRepeat, uv.getY(i) * uvRepeat); }
  return mesh(g, mat, x, y, z, parent, { cast: false });
}
const fadeClone = (m) => { const c = m.clone(); c.transparent = true; return c; };

// =====================================================================
const SB = new Batch();   // static world batch

function buildGround() {
  const base = roundedRectPts(-27, -42, 27, 27, 6, 10);   // (version 95: the land reaches north under the Royal Wing)
  const moatOuter = roundedRectPts(-22.5, -17, 22.5, 16.5, 4.5, 10);
  const moatCurb = roundedRectPts(-22.9, -17.4, 22.9, 16.9, 4.9, 10);
  const island = roundedRectPts(-19.5, -14, 19.5, 13.5, 2.2, 8);
  const land = extrudeXZ(shapeFromXZ(base, [moatCurb]), 3.4, 0.25); land.translate(0, -3.4, 0);
  const landMesh = new THREE.Mesh(land, [MAT.grass, MAT.earth]); landMesh.receiveShadow = true; world.add(landMesh);
  const curb = extrudeXZ(shapeFromXZ(moatCurb, [moatOuter]), 1.45, 0.5); curb.translate(0, -1.37, 0);
  mesh(curb, MAT.stoneCap, 0, 0, 0, world, { cast: false });
  // the island, with the stairwell down to the dungeon cut out of it
  const isl = extrudeXZ(shapeFromXZ(island, [[[SW.x0, SW.z0], [SW.x1, SW.z0], [SW.x1, SW.z1], [SW.x0, SW.z1]]]), 1.8, 0.25); isl.translate(0, -1.8, 0);
  const islMesh = new THREE.Mesh(isl, [MAT.grass, MAT.stone]); islMesh.receiveShadow = true; world.add(islMesh);
  const bedG = new THREE.ShapeGeometry(shapeFromXZ(moatOuter, [island]), 10); bedG.rotateX(-Math.PI / 2);
  mesh(bedG, MAT.plain(0x2d5b67, { roughness: 1 }), 0, -1.3, 0, world, { cast: false });
  const waterG = new THREE.ShapeGeometry(shapeFromXZ(moatOuter, [island]), 10); waterG.rotateX(-Math.PI / 2);
  const water = mesh(waterG, MAT.water, 0, -0.5, 0, world, { cast: false, receive: false }); water.renderOrder = 1;
}

function buildFloors() {
  const matFor = { library: MAT.planks, throne: MAT.marble, kitchen: MAT.tiles, gallery: MAT.flagWarm, bedroom: MAT.icetile, wclo: MAT.flag, eclo: MAT.flag, court: MAT.cobble, stable: MAT.planks, gate: MAT.flag };
  for (const [reg, m] of Object.entries(WING.floors)) matFor[reg] = MAT[m];
  const buckets = new Map();
  for (let r = 0; r <= NR + 24; r++) for (let c = 0; c < GW; c++) {
    const m = matFor[REGIONS[grid[cid(r, c)]]]; if (!m || inStairwell(cellX(c), cellZ(r))) continue;
    if (!buckets.has(m)) buckets.set(m, []);
    buckets.get(m).push([GX0 + c, GZ0 + r]);
  }
  for (const [m, cells] of buckets) { const f = mesh(cellFloorGeo(cells, 0.02), m, 0, 0, 0, world, { cast: false }); f.receiveShadow = true; }
  // grass tufts in the courtyard corners
  for (const [x, z, rr] of [[-4.2, 1.3, 0.9], [4.2, 1.2, 0.8], [-4.1, 10.8, 0.9], [4.3, 10.6, 0.8], [1.6, 1.3, 0.6]]) flatCircle(rr, 0.03, MAT.grass, x, z, world, 0.5);
}

function buildInnerWalls() {
  const H = 1.3, T = 0.28;
  const kind = (r1, c1, r2, c2) => {
    if (!isCastleCell(r1, c1) || !isCastleCell(r2, c2)) return null;
    const a = cid(r1, c1), b = cid(r2, c2), A = REGIONS[grid[a]], B = REGIONS[grid[b]];
    if (A === B || doorEdges.has(ekey(a, b))) return null;
    if (A === 'void' && B === 'void') return null;
    if ((A === 'court' && (B === 'wclo' || B === 'eclo')) || (B === 'court' && (A === 'wclo' || A === 'eclo'))) return null;
    return 'wall';
  };
  const emit = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = Math.abs(x1 - x0) > 0.01 ? 0 : Math.PI / 2;
    SB.add(boxGeo(len + T, H, T), MAT.stone, cx, H / 2, cz, 0, ry, 0);
    SB.add(boxGeo(len + T + 0.08, 0.1, T + 0.1), MAT.stoneCap, cx, H + 0.05, cz, 0, ry, 0);
  };
  for (let r = NR; r < NR + 22; r++) { let run = -1; for (let c = 0; c <= GW; c++) { const k = c < GW && kind(r, c, r + 1, c) === 'wall'; if (k && run < 0) run = c; if (!k && run >= 0) { emit(GX0 + run, GZ0 + r + 1, GX0 + c, GZ0 + r + 1); run = -1; } } }
  for (let c = 0; c < GW - 1; c++) { let run = -1; for (let r = NR; r <= NR + 23; r++) { const k = r <= NR + 22 && kind(r, c, r, c + 1) === 'wall'; if (k && run < 0) run = r; if (!k && run >= 0) { emit(GX0 + c + 1, GZ0 + run, GX0 + c + 1, GZ0 + r); run = -1; } } }
  // cloister arcades between the cloisters and the courtyard
  const arcade = (len, opens, Hh, spring, rise) => {
    const s = new THREE.Shape(); s.moveTo(0, 0);
    for (const [a, b] of opens) {
      s.lineTo(a, 0); s.lineTo(a, spring);
      for (let i = 0; i <= 12; i++) { const ang = Math.PI - i / 12 * Math.PI; s.lineTo((a + b) / 2 + Math.cos(ang) * (b - a) / 2, spring + Math.sin(ang) * rise); }
      s.lineTo(b, 0);
    }
    s.lineTo(len, 0); s.lineTo(len, Hh); s.lineTo(0, Hh); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false }); g.translate(0, 0, -0.17);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
    return g;
  };
  const ag = arcade(11, [[1, 3], [4, 6], [7, 9]], 2.1, 1.45, 0.5);
  for (const x of [-5, 5]) {
    SB.add(ag, MAT.stoneCap, x, 0, 0.5, 0, -Math.PI / 2, 0);
    SB.add(boxGeo(0.5, 0.12, 11.1), MAT.stoneCap, x, 2.16, 6.0);
  }
}

function buildDoors() {
  for (const d of DOORS) {
    if (!['grand', 'arch', 'barn'].includes(d.style)) continue;
    const w = d.b - d.a, grand = d.style === 'grand';
    const cx = d.axis === 'h' ? (d.a + d.b) / 2 : d.at, cz = d.axis === 'h' ? d.at : (d.a + d.b) / 2, rot = d.axis === 'h' ? 0 : Math.PI / 2;
    const border = grand ? 0.42 : 0.3, depth = grand ? 0.46 : 0.38;
    SB.add(portalGeo(w, grand ? 2.0 : 1.75, grand ? 0.85 : Math.min(0.7, w * 0.28), border, depth, grand ? 0.25 : 0), d.style === 'barn' ? MAT.woodDark : MAT.stoneCap, cx, 0, cz, 0, rot, 0);
    if (grand) SB.add(G.sph, MAT.gold, cx, 2.0 + 0.85 + 0.42, cz, 0, 0, 0, 0.16, 0.16, 0.16);
    if (d.torches && d.axis === 'h') {
      const off = w / 2 + border / 2;
      for (const sx of [-1, 1]) addTorch(world, cx + sx * off, 1.85, cz + d.side * (depth / 2 + 0.01), d.side > 0 ? 0 : Math.PI);
    }
  }
  // gallery cross-arches with torches
  for (const x of [-14.5, -7.5, 7.5, 14.5]) {
    SB.add(portalGeo(2.7, 1.95, 0.55, 0.3, 0.42), MAT.stoneCap, x, 0, -1.0, 0, Math.PI / 2, 0);
    const face = x < 0 ? 1 : -1;
    for (const z of [-2.35, 0.35]) addTorch(world, x + face * 0.22, 1.8, z, face > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
}

// ---------- curtain walls (lower when facing the camera) ----------
const CUR = { H: 3.4, T: 0.7, low: 0.62 };
function sideSpot(key, t, y) {   // a point on the inner face of a curtain side + the angle that faces into the castle
  const s = SIDES[key], inset = CUR.T / 2 + 0.02;
  if (key === 'N') return [t, y, -11.5 + inset, 0];
  if (key === 'S') return [t, y, 11.5 - inset, Math.PI];
  if (key === 'E') return [17 - inset, y, t, -Math.PI / 2];
  return [-17 + inset, y, t, Math.PI / 2];
}
function buildCurtain() {
  const defs = {
    N: { n: V3(0, 0, -1), axis: 'x', line: -11.5, segs: [[-17.35, -8.0], [-5.0, 17.35]] },   // (from x -8 to -5: the way to the Royal Wing's bridge, version 95; the Library's corner walled since version 117)
    S: { n: V3(0, 0, 1), axis: 'x', line: 11.5, segs: [[-17.35, -2.6], [2.6, 17.35]] },
    E: { n: V3(1, 0, 0), axis: 'z', line: 17, segs: [[-11.85, 11.85]] },
    W: { n: V3(-1, 0, 0), axis: 'z', line: -17, segs: [[-11.85, 11.85]] },
  };
  for (const [key, d] of Object.entries(defs)) {
    const g = new THREE.Group(), deco = new THREE.Group(); world.add(g); world.add(deco);
    const b = new Batch();
    for (const [s0, s1] of d.segs) {
      const len = s1 - s0, mid = (s0 + s1) / 2, ry = d.axis === 'x' ? 0 : Math.PI / 2;
      const [x, z] = d.axis === 'x' ? [mid, d.line] : [d.line, mid];
      b.add(boxGeo(len, CUR.H, CUR.T), MAT.stone, x, CUR.H / 2, z, 0, ry, 0);
      b.add(boxGeo(len, 0.4, CUR.T + 0.26), MAT.stoneDark, x, 0.2, z, 0, ry, 0);
      b.add(boxGeo(len, 0.16, CUR.T + 0.18), MAT.stoneCap, x, CUR.H - 0.068, z, 0, ry, 0);   // a hair above the wall top, so the two tops don't flicker against each other
      const n = Math.max(1, Math.round(len / 1.15));
      for (let i = 0; i < n; i++) {
        const t = s0 + (i + 0.5) * len / n; const [mx, mz] = d.axis === 'x' ? [t, d.line] : [d.line, t];
        b.add(boxGeo(0.58, 0.52, CUR.T), MAT.stoneCap, mx, CUR.H + 0.26, mz, 0, ry, 0);
      }
    }
    b.build(g);
    g.userData.keep = deco.userData.keep = true;
    SIDES[key] = { group: g, deco, n: d.n, k: 1, target: 1 };
  }
}
function decorateCurtain() {
  const T = (key, t, y) => { const [x, yy, z, a] = sideSpot(key, t, y); return addTorch(SIDES[key].deco, x, yy, z, a, key); };
  const Wn = (key, t, y, w, h) => { const [x, yy, z, a] = sideSpot(key, t, y); return addWindow(SIDES[key].deco, x, yy, z, a, w, h); };
  const Bn = (key, t, y, tex, w, h) => { const [x, yy, z, a] = sideSpot(key, t, y); return addBanner(SIDES[key].deco, x, yy, z, a, tex, w, h); };
  const bRose = bannerTex('#b8284e', '#f3c653', 'star'), bBlue = bannerTex('#3450a8', '#f3c653', 'crown');
  const bIce = bannerTex('#6f8fd8', '#ffffff', 'flake'), bShoe = bannerTex('#7a4a2a', '#f3c653', 'shoe');
  // --- north: throne room & kitchen
  {
    const [x, y, z] = sideSpot('N', 0, 2.35);
    const rose = new THREE.Group(); rose.position.set(x, y, z); SIDES.N.deco.add(rose);
    mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshBasicMaterial({ map: TEX.stained, toneMapped: false }), 0, 0, 0.01, rose, { cast: false });
    mesh(new THREE.TorusGeometry(1.18, 0.12, 8, 40), MAT.stoneCap, 0, 0, 0.02, rose, { cast: false });
    const rg = new THREE.Sprite(glowMat(0xffd6f0, 0.18)); rg.scale.setScalar(3.4); rg.position.z = 0.1; rose.add(rg);
    addProp(rose, 'rose', () => { FX.burst('rainbow', V3(0, 1.8, -10.4), 26); AudioSys.sparkle(); setRainbow('throne', 3.5); });
  }
  Wn('N', -4.3, 1.15, 0.75, 1.9); Wn('N', 5.5, 1.15, 0.85, 1.9);
  Bn('N', -2.6, 3.15, bRose, 0.8, 1.6); Bn('N', 2.6, 3.15, bBlue, 0.8, 1.6);
  T('N', 7.0, 2.1);
  Wn('N', 15.3, 2.05, 0.7, 1.1); T('N', 9.3, 2.1);
  { // copper pans hanging by the hearth, and a chimney stack above the hearth
    const [x, , z] = sideSpot('N', 10.2, 0);
    for (let i = 0; i < 3; i++) { const pan = mesh(new THREE.CylinderGeometry(0.2 + i * 0.03, 0.17, 0.08, 16), MAT.copper, x + i * 0.52 - 0.5, 1.9 - i * 0.08, z + 0.1, SIDES.N.deco, { cast: false }); pan.rotation.x = Math.PI / 2; }
    const ch = new THREE.Group(); SIDES.N.deco.add(ch);
    mesh(boxGeo(1.3, 1.3, 1.0), MAT.brick, 12.5, CUR.H + 0.65, -11.5, ch);
    mesh(boxGeo(1.5, 0.16, 1.2), MAT.stoneCap, 12.5, CUR.H + 1.35, -11.5, ch);
  }
  // --- east: kitchen, gallery end, stable
  Wn('E', -4.9, 1.35, 0.8, 1.4); T('E', -1.0, 2.0);
  Wn('E', 3.0, 1.7, 0.75, 1.2); Wn('E', 6.0, 1.7, 0.75, 1.2); T('E', 9.4, 2.1); Bn('E', 10.8, 3.1, bShoe, 0.7, 1.4);
  T('E', -9.2, 2.1);
  // --- south: bedroom, courtyard gate, stable
  Wn('S', -12.2, 1.3, 0.85, 1.5); T('S', -9.2, 2.1); T('S', -14.8, 2.1);
  Bn('S', -3.6, 3.15, bRose, 0.85, 1.7); Bn('S', 3.6, 3.15, bBlue, 0.85, 1.7);
  T('S', 2.9, 2.0); T('S', -2.9, 2.0);
  Wn('S', 13.5, 1.3, 0.85, 1.5); T('S', 10.3, 2.1);
  // --- west: gallery end, bedroom
  Wn('W', 2.3, 1.3, 0.8, 1.45); Wn('W', 9.0, 1.3, 0.8, 1.45); Bn('W', 5.5, 3.2, bIce, 0.95, 1.4); T('W', 7.6, 2.1);
}

// ---------- the Royal Wing's walls (version 95) ----------
// Inside the wing, low walls between rooms, as in the castle; round its outside, tall walls like the curtain walls,
// grouped by which way they face (SIDES.wN, wS, wE, wW) so the ones towards the camera sink in the same way.
function buildWingWalls() {
  const reg = (r, c) => (inGrid(r, c) ? grid[cid(r, c)] : 0), wing = (r) => r >= 0 && r < NR;
  const out = {}, H = CUR.H, T = CUR.T;
  for (const [k, n] of [['N', V3(0, 0, -1)], ['S', V3(0, 0, 1)], ['E', V3(1, 0, 0)], ['W', V3(-1, 0, 0)]]) {
    const g = new THREE.Group(), deco = new THREE.Group(); g.userData.keep = deco.userData.keep = true; world.add(g); world.add(deco);
    SIDES['w' + k] = { group: g, deco, n, k: 1, target: 1 }; out[k] = new Batch();
  }
  const tall = (k, x0, z0, x1, z1) => {   // a run of outer wall along one grid line, its ends lapped over the corners
    const b = out[k], alongX = Math.abs(x1 - x0) > 0.01, len = (alongX ? x1 - x0 : z1 - z0) + T, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = alongX ? 0 : Math.PI / 2;
    b.add(boxGeo(len, H, T), MAT.stone, cx, H / 2, cz, 0, ry, 0);
    b.add(boxGeo(len, 0.4, T + 0.26), MAT.stoneDark, cx, 0.2, cz, 0, ry, 0);
    b.add(boxGeo(len, 0.16, T + 0.18), MAT.stoneCap, cx, H - 0.068, cz, 0, ry, 0);
    const n = Math.max(1, Math.round(len / 1.15));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; b.add(boxGeo(0.58, 0.52, T), MAT.stoneCap, cx + (alongX ? t * len : 0), H + 0.26, cz + (alongX ? 0 : t * len), 0, ry, 0); }
  };
  const low = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = Math.abs(x1 - x0) > 0.01 ? 0 : Math.PI / 2, LH = 1.3, LT = 0.28;
    SB.add(boxGeo(len + LT, LH, LT), MAT.stone, cx, LH / 2, cz, 0, ry, 0);
    SB.add(boxGeo(len + LT + 0.08, 0.1, LT + 0.1), MAT.stoneCap, cx, LH + 0.05, cz, 0, ry, 0);
  };
  // what stands on the edge between two cells: an outer wall facing one way, an inner wall, or nothing
  const edge = (r1, c1, r2, c2, kOut1, kOut2) => {
    const a = reg(r1, c1), b2 = reg(r2, c2), w1 = wing(r1) && a, w2 = wing(r2) && b2;
    if (!w1 && !w2) return null;
    if (w1 && !b2) return kOut1; if (w2 && !a) return kOut2;
    if (!w1 || !w2) return null;   // (where the bridge meets the Throne Room)
    if (a === b2 || doorEdges.has(ekey(cid(r1, c1), cid(r2, c2)))) return null;
    return 'in';
  };
  const runs = (count, get, emit) => { for (let i = 0; i < count; i++) { let k0 = null, s0 = 0; for (let j = 0; j <= GW + GH; j++) { const k = get(i, j); if (k !== k0) { if (k0) emit(k0, i, s0, j); k0 = k; s0 = j; } } } };
  // edges between row r-1 and row r, along x at z = GZ0 + r
  runs(NR + 1, (r, c) => (c < GW ? edge(r - 1, c, r, c, 'S', 'N') : null), (k, r, c0, c1) => { const z = GZ0 + r, x0 = GX0 + c0, x1 = GX0 + c1; if (k === 'in') low(x0, z, x1, z); else tall(k, x0, z, x1, z); });
  // edges between col c-1 and col c, along z at x = GX0 + c
  runs(GW + 1, (c, r) => (r < NR ? edge(r, c - 1, r, c, 'E', 'W') : null), (k, c, r0, r1) => { const x = GX0 + c, z0 = GZ0 + r0, z1 = GZ0 + r1; if (k === 'in') low(x, z0, x, z1); else tall(k, x, z0, x, z1); });
  for (const k in out) out[k].build(SIDES['w' + k].group);
  // the walls between the castle and the wing sink when the camera looks past them at the other side: the castle's
  // back wall when you look at the wing from the south, the wing's front walls when you look at the castle from the north
  SIDES.N.between = (g, d) => g.z < -14 && d.z > 0.1;
  SIDES.wS.between = (g, d) => g.z > -16.5 && d.z < -0.1;
}

// ---------- corner towers & gatehouse (fade when in front) ----------
function roofGeo(R, H, uRep = 8) {
  const g = new THREE.ConeGeometry(R, H, 22, 1, true);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, uv.getY(i) * 2);
  return g;
}
// When a wall or tower sinks it is squashed vertically, which would squash its stone texture into thin stripes that
// shimmer as the camera moves. Give each sinking group its own copies of its textured materials that stretch the
// texture back on upright faces, so the stone keeps its size and the lowered wall just looks shorter.
function keepTexScale(root, skip = []) {
  const u = { value: 1 }, copies = new Map();
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const m = o.material;
    if (!m.map || m.isShaderMaterial || skip.includes(m)) return;
    let c = copies.get(m);
    if (!c) {
      c = m.clone(); c.userData = { ...m.userData };
      c.onBeforeCompile = (sh) => { sh.uniforms.uVScale = u; sh.vertexShader = 'uniform float uVScale;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n if (abs(normal.y) < 0.5) { vMapUv.y *= uVScale;\n #ifdef USE_NORMALMAP\n vNormalMapUv.y *= uVScale;\n #endif\n }'); };
      c.customProgramCacheKey = () => 'keepTexScale';
      copies.set(m, c);
    }
    o.material = c;
  });
  return u;
}
function registerFader(root, kind, dir) {
  const mats = new Set(), meshes = [];
  root.traverse((o) => { if (o.isMesh && o.material && o.material.transparent && !o.material.isShaderMaterial) { mats.add(o.material); meshes.push(o); } });
  const f = { root, mats: [...mats], meshes, kind, dir, cur: 1, target: 1 }; root.userData.keep = true;
  FADERS.push(f); return f;
}
function cornerTower(x, z, roofMat, flagColor) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); world.add(grp);
  const stone = fadeClone(MAT.stone), cap = fadeClone(MAT.stoneCap), roof = fadeClone(roofMat), gold = fadeClone(MAT.gold), win = fadeClone(MAT.window);
  WINDOW_MATS.push({ mat: win, glow: new THREE.Color(0xffc46b) });
  gold.userData.flagMat = new THREE.MeshStandardMaterial({ color: flagColor, side: THREE.DoubleSide, roughness: 0.9, transparent: true });
  const R = 1.65, H = 5.0;
  mesh(cylGeo(R, R + 0.14, H, 22), stone, 0, H / 2, 0, grp);
  mesh(cylGeo(R + 0.18, R + 0.05, 0.4, 22), cap, 0, H - 0.188, 0, grp);
  mesh(roofGeo(R + 0.5, 3.4), roof, 0, H + 1.7, 0, grp);
  mesh(G.sph, gold, 0, H + 3.45, 0, grp).scale.setScalar(0.13);
  addFlag(grp, 0, H + 3.4, 0, flagColor, 1.1, gold);
  for (const a of [-45, 45, 135, -135]) {
    const ang = a * DEG, w = addWindow(grp, Math.cos(ang) * (R + 0.02), 2.6, Math.sin(ang) * (R + 0.02), Math.atan2(Math.cos(ang), Math.sin(ang)), 0.42, 0.85, { mat: win, frame: cap, sill: false, mull: false });
  }
  const f = registerFader(grp, 'corner', V3(Math.sign(x), 0, Math.sign(z)).normalize()); f.roofMats = [roof, gold, gold.userData.flagMat];
  return grp;
}
const BRIDGE = { angle: -1.42, target: -1.42, port: 0, portTarget: 0, want: false, hinge: null, deck: null, chains: [], anchors: [], tops: [] };
function buildGatehouse() {
  const grp = new THREE.Group(); world.add(grp);
  const stone = fadeClone(MAT.stone), cap = fadeClone(MAT.stoneCap), roof = fadeClone(MAT.roofBlue), gold = fadeClone(MAT.gold), iron = fadeClone(MAT.iron), win = fadeClone(MAT.window);
  WINDOW_MATS.push({ mat: win, glow: new THREE.Color(0xffc46b) });
  gold.userData.flagMat = new THREE.MeshStandardMaterial({ color: 0xe2557a, side: THREE.DoubleSide, roughness: 0.9, transparent: true });
  const H = 5.3;
  mesh(portalGeo(4.0, 2.35, 0.75, 0.62, 2.5, 1.58), stone, 0, 0, 12.35, grp);
  mesh(boxGeo(5.5, 0.16, 2.7), cap, 0, H - 0.068, 12.35, grp);
  for (let i = 0; i < 5; i++) for (const zz of [11.2, 13.5]) mesh(boxGeo(0.56, 0.5, 0.35), cap, -2.2 + i * 1.1, H + 0.25, zz, grp);
  for (const sx of [-1, 1]) {
    const x = sx * 3.35, z = 12.5;
    mesh(cylGeo(1.35, 1.45, 6.0, 20), stone, x, 3.0, z, grp);
    mesh(cylGeo(1.55, 1.4, 0.36, 20), cap, x, 5.85, z, grp);
    mesh(roofGeo(1.8, 3.0, 7), roof, x, 6.0 + 1.5, z, grp);
    mesh(G.sph, gold, x, 9.05, z, grp).scale.setScalar(0.12);
    addFlag(grp, x, 9.0, z, 0xe2557a, 1.0, gold);
    addWindow(grp, x, 3.2, z + 1.42, 0, 0.36, 0.8, { mat: win, frame: cap, sill: false, mull: false });
  }
  // portcullis. Raised, it clears the top of the arch (version 43: at 2.2 its spikes hung at the height of Julia's crown
  // and tall friends walked through them); the part above the gatehouse's top is clipped away
  iron.clippingPlanes = [new THREE.Plane(V3(0, -1, 0), H - 0.05)]; renderer.localClippingEnabled = true;
  const port = new THREE.Group(); port.position.set(0, 0, 13.35); grp.add(port); port.userData.keep = true;
  for (let i = 0; i < 8; i++) mesh(boxGeo(0.08, 3.05, 0.08), iron, -1.75 + i * 0.5, 1.55, 0, port, { cast: false });
  for (let j = 0; j < 5; j++) mesh(boxGeo(3.8, 0.07, 0.07), iron, 0, 0.35 + j * 0.65, 0.02, port, { cast: false });
  for (let i = 0; i < 8; i++) mesh(new THREE.ConeGeometry(0.06, 0.18, 6), iron, -1.75 + i * 0.5, -0.04, 0, port, { cast: false }).rotation.x = Math.PI;
  BRIDGE.port3d = port;
  const fader = registerFader(grp, 'gate', V3(0, 0, 1)); fader.roofMats = [roof, gold, gold.userData.flagMat];
  // drawbridge (hinged at the gate mouth)
  const hinge = new THREE.Group(); hinge.position.set(0, 0, 13.6); world.add(hinge); hinge.userData.keep = true;
  const deck = new THREE.Group(); hinge.add(deck);
  mesh(boxGeo(4.0, 0.24, 3.0), MAT.woodDark, 0, -0.12, 1.5, deck);
  for (const zz of [0.3, 1.5, 2.7]) mesh(boxGeo(4.06, 0.05, 0.14), MAT.iron, 0, 0.02, zz, deck, { cast: false });
  for (let i = 0; i < 9; i++) mesh(boxGeo(0.03, 0.02, 2.95), MAT.soot, -1.8 + i * 0.45, 0.005, 1.5, deck, { cast: false, receive: false });
  BRIDGE.hinge = hinge; BRIDGE.deck = deck;
  flattenInto(port); flattenInto(deck);   // (version 98: each moves as one piece, so its bars and planks are merged: drawn in two steps, not thirty)
  for (const sx of [-1, 1]) {
    const a = new THREE.Object3D(); a.position.set(sx * 1.85, 0.05, 2.85); deck.add(a); BRIDGE.anchors.push(a);
    BRIDGE.tops.push(V3(sx * 1.85, 3.9, 13.6));
    const ch = mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), MAT.iron, 0, 0, 0, world, { cast: false }); ch.userData.keep = true; BRIDGE.chains.push(ch);
  }
  addProp(deck, 'bridge', () => toggleBridge(true));
  hinge.rotation.x = BRIDGE.angle;
  // gate-mouth torches (on the outside, facing the meadow)
  addTorch(grp, -2.75, 2.3, 13.62, 0, 'S'); addTorch(grp, 2.75, 2.3, 13.62, 0, 'S');
  BRIDGE.gateFader = fader;
  return fader;
}
function setBridge(open) {
  if (open) { BRIDGE.target = 0; BRIDGE.want = true; }
  else { BRIDGE.portTarget = 0; BRIDGE.want = false; }
}
function toggleBridge(fromUser) {
  const goingUp = BRIDGE.want;
  if (goingUp && AGENTS.some((a) => ['gate', 'bridge', 'meadow'].includes(regionAt(a.pos.x, a.pos.z)) || (a.dest && a.dest.room === 'meadow'))) {
    if (fromUser) { const a = AGENTS.find((q) => roomAt(q.pos.x, q.pos.z) === 'meadow' || (q.dest && q.dest.room === 'meadow')); if (a) sayLine(a, pickLine(a.id, LINES[a.id].outside), 2); }
    return;
  }
  setBridge(!goingUp); AudioSys.chain(goingUp ? 3.0 : 3.2);
}
const bridgeOpen = () => BRIDGE.angle > -0.04 && BRIDGE.port > 0.9;
onTick((t, dt) => {
  // drawbridge & portcullis sequencing
  if (BRIDGE.want) { BRIDGE.target = 0; if (BRIDGE.angle > -0.05) BRIDGE.portTarget = 1; }
  else { BRIDGE.portTarget = 0; if (BRIDGE.port < 0.05) BRIDGE.target = -1.42; }
  const sp = 0.55 * dt;
  BRIDGE.angle += clamp(BRIDGE.target - BRIDGE.angle, -sp, sp);
  BRIDGE.port += clamp(BRIDGE.portTarget - BRIDGE.port, -0.7 * dt, 0.7 * dt);
  BRIDGE.hinge.rotation.x = BRIDGE.angle;
  BRIDGE.port3d.position.y = BRIDGE.port * 2.95;
  for (let i = 0; i < 2; i++) {
    const a = worldPos(BRIDGE.anchors[i]), b = BRIDGE.tops[i], ch = BRIDGE.chains[i];
    const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), len = dir.length();
    ch.position.copy(mid); ch.scale.set(1, len, 1); ch.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  }
});

// ---------- the Library (version 117: a square room in the castle's north-west corner) ----------
// The round tower that stood here (the Witch's Tower until version 101, then the Library) is up on the witch's crag
// now (src/places/crag.js). The corner is one room: shelves of books along the outer walls, a reading table with a
// globe in the middle on a moon rug, a teal armchair with a lamp, a ladder, and a telescope at the window.
const ROOM_PROXIES = [];   // things standing up off the ground that count as a room when clicked (the crag, its tower)
function roomProxy(m, room) { m.userData.room = room; ROOM_PROXIES.push(m); return m; }
function buildLibrary() {
  const X = TW.x, Z = TW.z, b = new Batch(), rb = mulberry32(55), BOOK = [0x7b3fa0, 0x3f7ba0, 0xa03f5a, 0x4fa06a, 0xc9a24a, 0x2f8f8a, 0xe8703c];
  const shelf = (x, z, ry, rows = 4, w = 1.6) => {
    b.push(x, 0, z, ry);
    const H = rows * 0.48 + 0.2;   // (open-fronted: a back, two sides and a top, so the books show)
    b.add(boxGeo(w, H, 0.06), MAT.woodDark, 0, H / 2, -0.18); b.add(boxGeo(w + 0.08, 0.08, 0.44), MAT.woodDark, 0, H, 0);
    for (const sx of [-1, 1]) b.add(boxGeo(0.07, H, 0.42), MAT.woodDark, sx * (w / 2), H / 2, 0);
    for (let s = 0; s < rows; s++) { b.add(boxGeo(w - 0.04, 0.05, 0.38), MAT.wood, 0, 0.2 + s * 0.48, 0.02); let x = -(w - 0.2) / 2; while (x < (w - 0.25) / 2) { const bw = 0.07 + rb() * 0.06, h = 0.26 + rb() * 0.12; b.add(boxGeo(bw, h, 0.26), MAT.plain(BOOK[(rb() * BOOK.length) | 0]), x + bw / 2, 0.23 + s * 0.48 + h / 2, 0.0); x += bw + 0.01; } }
    b.pop(); blockCircle(x, z, 0.6);
  };
  // shelves along the north wall and the west wall (the room is x -17..-8, z -11.5..-2.5)
  for (const x of [-15.6, -13.8, -11.2, -9.4]) shelf(x, -11.0, 0);
  for (const z of [-9.4, -7.6]) shelf(-16.5, z, Math.PI / 2);
  flatCircle(1.9, 0.03, std({ map: TEX.rugMoon, roughness: 1 }), X, Z);
  // armchair, in teal velvet, by the west wall, and a reading lamp
  const velvet = MAT.cloth(0x2f8f8a), cx = -15.4, cz = -4.4, ca = Math.atan2(X - cx, Z - cz);
  b.push(cx, 0, cz, ca);
  b.add(boxGeo(1.05, 0.42, 0.95), velvet, 0, 0.21, 0); b.add(boxGeo(1.05, 1.2, 0.25), velvet, 0, 0.6, -0.4);
  b.add(boxGeo(0.2, 0.62, 0.9), velvet, -0.5, 0.42, 0); b.add(boxGeo(0.2, 0.62, 0.9), velvet, 0.5, 0.42, 0);
  b.add(G.sph, velvet, -0.5, 1.2, -0.4, 0, 0, 0, 0.14, 0.14, 0.14); b.add(G.sph, velvet, 0.5, 1.2, -0.4, 0, 0, 0, 0.14, 0.14, 0.14);
  b.pop(); blockCircle(cx, cz, 0.55);
  const lx = -16.3, lz = -3.3;
  b.add(cylGeo(0.04, 0.12, 1.5, 8), MAT.gold, lx, 0.75, lz); b.add(cylGeo(0.12, 0.32, 0.3, 12, 0.5, true), MAT.plain(0x2f8f8a, { side: THREE.DoubleSide }), lx, 1.55, lz);
  mesh(G.sphLo, MAT.plain(0xfff1c8, { emissive: 0xffc46b, emissiveIntensity: 1.2 }), lx, 1.45, lz, world, { cast: false }).scale.setScalar(0.1);
  // the library ladder against the north shelves
  b.push(-12.5, 0, -10.55, 0);
  for (const sx of [-0.22, 0.22]) b.add(boxGeo(0.05, 2.2, 0.05), MAT.wood, sx, 1.05, 0.1, -0.12, 0, 0);
  for (let k = 0; k < 6; k++) b.add(boxGeo(0.44, 0.04, 0.05), MAT.wood, 0, 0.25 + k * 0.34, 0.2 - k * 0.04);
  b.pop();
  // the reading table in the middle with open books
  b.add(cylGeo(0.75, 0.75, 0.07, 20), MAT.woodDark, X, 0.72, Z); b.add(cylGeo(0.1, 0.16, 0.7, 10), MAT.woodDark, X, 0.35, Z);
  b.add(boxGeo(0.5, 0.03, 0.34), MAT.plain(0xfff3dc), X - 0.2, 0.77, Z + 0.15, 0, 0.3, 0.06); b.add(boxGeo(0.4, 0.08, 0.3), MAT.plain(0xa03f5a), X + 0.3, 0.79, Z - 0.2, 0, -0.4, 0);
  for (const [sx, sz] of [[-1.15, 0], [1.15, 0], [0, 1.15]]) { b.add(cylGeo(0.26, 0.26, 0.06, 12), MAT.wood, X + sx, 0.46, Z + sz); b.add(cylGeo(0.04, 0.05, 0.44, 6), MAT.woodDark, X + sx, 0.22, Z + sz); }
  b.build(world);
  blockCircle(X, Z, 0.8);
  // the globe on the reading table: tap it and it spins
  const globe = new THREE.Group(); globe.position.set(X + 0.25, 0.78, Z + 0.25); world.add(globe); globe.userData.keep = true;
  mesh(cylGeo(0.03, 0.1, 0.12, 8), MAT.gold, 0, 0.06, 0, globe);
  const ball = mesh(new THREE.SphereGeometry(0.22, 16, 12), MAT.plain(0x4fa3c8, { roughness: 0.5 }), 0, 0.36, 0, globe);
  for (let k = 0; k < 4; k++) { const land = mesh(new THREE.SphereGeometry(0.225, 8, 6, k * 1.6, 0.7, 0.6 + k * 0.2, 0.7), MAT.plain(0x7fb069, { roughness: 0.8 }), 0, 0, 0, ball); land.userData.noAO = true; }
  mesh(new THREE.TorusGeometry(0.26, 0.012, 6, 24), MAT.gold, 0, 0.36, 0, globe).rotation.x = 0.4;
  let spin = 0;
  addProp(globe, 'globe', () => { spin = 1; FX.burst('sparkle', worldPos(globe).add(V3(0, 0.5, 0)), 14, { color: 0xffe39a }); AudioSys.chime(1); });
  onTick((t, dt) => { spin = Math.max(0, spin - dt * 0.35); ball.rotation.y += dt * (0.2 + spin * 9); });
  // the telescope, in the north-east corner, pointing up out of the window
  const tel = new THREE.Group(); tel.position.set(-8.9, 0, -9.6); tel.rotation.y = Math.PI * 0.85; world.add(tel); tel.userData.keep = true;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const leg = mesh(G.cylLo, MAT.woodDark, Math.cos(a) * 0.22, 0.45, Math.sin(a) * 0.22, tel); leg.scale.set(0.03, 0.95, 0.03); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); }
  const tube = mesh(cylGeo(0.1, 0.14, 1.25, 12), MAT.copper, 0, 1.15, 0.05, tel); tube.rotation.x = 0.95;
  mesh(cylGeo(0.05, 0.05, 0.2, 8), MAT.iron, 0, 0.8, -0.45, tel).rotation.x = 0.95;
  addProp(tel, 'telescope', () => { FX.shootingStar(V3(-12.5, 0, -12)); AudioSys.chime(2); });
  blockCircle(-8.9, -9.6, 0.5);
  addLight(X, 2.4, Z, 0xffc88a, 7, 8, 0.25);
  // spots
  const sp = (x, z, fx, fz, verbs, o = {}) => spot('library', x, z, { face: faceTo(x, z, fx, fz), verbs, sp: 'hqf', ...o });
  sp(X - 1.15, Z, X, Z, ['read', 'look', 'idle'], { sp: 'hf' });   // at the reading table
  sp(X + 1.15, Z, X, Z, ['read', 'look', 'magic'], { sp: 'hf' });
  sp(X, Z + 1.15, X, Z, ['read', 'idle', 'sing'], { sp: 'hf' });
  sp(-9.4, -8.6, -8.9, -9.6, ['stargaze', 'look'], { sp: 'fh' });   // at the telescope
  sp(cx, cz, cx + Math.sin(ca), cz + Math.cos(ca), ['nap', 'sit', 'read'], { sp: 'h', y: 0.42, hop: 0.35, pose: 'chair', approach: [cx + Math.sin(ca) * 0.9, cz + Math.cos(ca) * 0.9] });   // in the armchair
  sp(-13.8, -10.0, -13.8, -11, ['read', 'look'], { sp: 'hf' });   // at the shelves
  sp(-10.3, -10.0, -10.3, -11, ['read', 'look'], { sp: 'hf' });
  sp(-15.5, -8.5, -16.5, -8.5, ['read', 'look', 'magic'], { sp: 'hf' });
  sp(-10.2, -4.6, X, Z, ['sleep', 'idle', 'eat'], { sp: 'q' });
  sp(-12.5, -4.2, X, Z, ['idle', 'dance', 'read'], { sp: 'hqf' });
}
const RESIDENTS = {
  ghost: { def: { name: 'Boo the Ghost', short: 'Boo', color: '#d6ecff', c2: '#5d6fb8' }, anchor: V3() },
  bones: { def: { name: 'Mr. Bones', short: 'Mr. Bones', color: '#f4e9cf', c2: '#6d5a86' }, anchor: V3() },
};
function residentSay(id, text, pri = 2, onEnd, menu = false) { const r = RESIDENTS[id]; return Speech.say({ id, def: r.def, anchor: r.anchor }, text, pri, onEnd, menu); }
const residentTalking = (id) => !!(Speech.cur && Speech.cur.who && Speech.cur.who.id === id);
function buildThroneRoom() {
  const b = SB;
  b.add(boxGeo(5.4, 0.28, 2.0), MAT.stoneCap, 0, 0.14, -10.15);
  b.add(boxGeo(4.0, 0.26, 1.6), MAT.stoneCap, 0, 0.41, -10.35);
  b.add(runnerGeo(2.2, 1.5), MAT.carpet, 0, 0.545, -10.25);
  const red = MAT.cloth(0xb32450);
  b.push(0, 0.54, -10.45);
  b.add(boxGeo(1.4, 0.45, 1.05), MAT.gold, 0, 0.225, 0);
  b.add(boxGeo(1.18, 0.14, 0.9), red, 0, 0.52, 0.05);
  b.add(boxGeo(1.4, 2.0, 0.26), MAT.gold, 0, 1.45, -0.42);
  b.add(boxGeo(1.08, 1.5, 0.08), red, 0, 1.28, -0.27);
  b.add(new THREE.ConeGeometry(0.99, 0.75, 4), MAT.gold, 0, 2.82, -0.42, 0, Math.PI / 4, 0, 1, 1, 0.26);
  for (const sx of [-1, 1]) { b.add(boxGeo(0.18, 0.4, 0.95), MAT.gold, sx * 0.72, 0.6, 0); b.add(G.sph, MAT.gold, sx * 0.72, 0.84, 0.42, 0, 0, 0, 0.13, 0.13, 0.13); }
  for (let i = 0; i < 5; i++) b.add(G.coneLo, MAT.gold, -0.4 + i * 0.2, 3.32, -0.42, 0, 0, 0, 0.07, 0.22, 0.07);
  b.add(G.sph, MAT.plain(0xff3d6e, { emissive: 0x7a0024, emissiveIntensity: 0.6, roughness: 0.2 }), 0, 2.55, -0.27, 0, 0, 0, 0.14, 0.14, 0.08);
  b.pop();
  b.add(runnerGeo(2.4, 6.6), MAT.carpet, 0, 0.03, -5.85);
  for (const x of [-4.5, 4.5]) for (const z of [-9.0, -5.0]) pillar(b, x, z, 3.0, 0.3);   // shorter and slimmer since version 30, so they hide less of the room
  const bR = bannerTex('#b8284e', '#f3c653', 'star'), bB = bannerTex('#3450a8', '#f3c653', 'crown');
  for (const x of [-4.5, 4.5]) for (const [z, tex] of [[-9.0, bR], [-5.0, bB]]) addBanner(world, x - Math.sign(x) * 0.36, 3.3, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, tex, 0.6, 1.4);
  for (const x of [-3.3, 3.3]) {
    b.add(G.cone, MAT.gold, x, 0.12, -10.6, 0, 0, 0, 0.3, 0.24, 0.3); b.add(G.cylLo, MAT.gold, x, 0.7, -10.6, 0, 0, 0, 0.05, 1.2, 0.05);
    b.add(boxGeo(0.62, 0.05, 0.08), MAT.gold, x, 1.3, -10.6);
    addCandles(world, x, 1.33, -10.6, 3, 0.25);
  }
  block(-2.7, -11.4, 2.7, -9.3); block(-4.6, -9.1, -4.4, -8.9); block(4.4, -9.1, 4.6, -8.9); block(-4.6, -5.1, -4.4, -4.9); block(4.4, -5.1, 4.6, -4.9);
  blockAt(-3.3, -10.6); blockAt(3.3, -10.6);
  // treasure chest (click to open)
  const chest = new THREE.Group(); chest.position.set(6.4, 0, -10.4); world.add(chest);
  mesh(boxGeo(1.0, 0.5, 0.66), MAT.wood, 0, 0.25, 0, chest);
  for (const x of [-0.35, 0.35]) mesh(boxGeo(0.08, 0.52, 0.68), MAT.gold, x, 0.25, 0, chest);
  const coins = mesh(boxGeo(0.9, 0.04, 0.56), MAT.gold, 0, 0.47, 0, chest, { cast: false });
  const lidP = new THREE.Group(); lidP.position.set(0, 0.5, -0.33); chest.add(lidP); lidP.userData.keep = true; coins.userData.keep = true;
  const lid = mesh(new THREE.CylinderGeometry(0.33, 0.33, 1.0, 14, 1, false, 0, Math.PI), MAT.wood, 0, 0, 0.33, lidP); lid.rotation.z = Math.PI / 2;
  mesh(boxGeo(0.12, 0.14, 0.05), MAT.gold, 0, -0.02, 0.67, lidP);
  let open = 0, openT = 0;
  addProp(chest, 'chest', () => { openT = 3.5; FX.burst('sparkle', V3(6.4, 0.9, -10.4), 26, { color: 0xffd76a }); AudioSys.coins(); });
  onTick((t, dt) => { openT = Math.max(0, openT - dt); open = damp(open, openT > 0 ? 1 : 0, 6, dt); lidP.rotation.x = -open * 1.9; coins.visible = open > 0.1; });
  block(5.8, -10.8, 7.0, -10.0);
  // rainbow for Iris by the lancet window
  const rbMat = new THREE.MeshBasicMaterial({ map: TEX.rainbowRing, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const rb = mesh(new THREE.RingGeometry(1.4, 1.8, 40, 1, 0, Math.PI), rbMat, -5.5, 0.4, -9.4, world, { cast: false, receive: false });
  rb.rotation.y = 0.35; rb.userData.keep = true; RAINBOWS.throne = { mat: rbMat, k: 0, hold: 0 };
  addLight(0, 2.8, -8.6, 0xffc07a, 12, 10, 0.05);
  // spots
  spot('throne', 0, -10.45, { y: 0.99, face: 0, verbs: ['sit'], sp: 'hf', owner: 'isla', approach: [0, -8.75], hop: 0.55, pose: 'throne' });
  spot('throne', -3.2, -9.7, { face: faceTo(-3.2, -9.7, 0, -7.5), verbs: ['rainbow', 'look', 'magic'], sp: 'fh', owner: 'iris' });   // in the open, not behind the pillar
  spot('throne', 0, -6.2, { face: 0, verbs: ['dance', 'idle', 'magic'], sp: 'hfq' });
  spot('throne', -2.4, -7.5, { face: faceTo(-2.4, -7.5, 0, -10.4), verbs: ['idle', 'look', 'dance'], sp: 'hfq' });
  spot('throne', 2.4, -7.5, { face: faceTo(2.4, -7.5, 0, -10.4), verbs: ['idle', 'look', 'dance'], sp: 'hfq' });
  spot('throne', 6.4, -9.2, { face: Math.PI, verbs: ['look'], sp: 'hfq' });
  spot('throne', -4.5, -7.0, { face: Math.PI / 2, verbs: ['idle', 'sleep', 'eat'], sp: 'q' });
  spot('throne', 4.5, -7.0, { face: -Math.PI / 2, verbs: ['idle', 'sleep'], sp: 'q' });
}
const RAINBOWS = {};
function setRainbow(key, secs) { if (RAINBOWS[key]) RAINBOWS[key].hold = Math.max(RAINBOWS[key].hold, secs); }
onTick((t, dt) => {
  for (const k in RAINBOWS) { const r = RAINBOWS[k]; r.hold = Math.max(0, r.hold - dt); r.k = damp(r.k, r.hold > 0 ? 1 : 0, 2.2, dt); r.mat.opacity = r.k * (r.max || 0.85); }
});

function buildKitchen() {
  const b = SB;
  // hearth with arched firebox, mantel and chimney breast
  b.add(portalGeo(1.9, 0.9, 0.45, 0.65, 1.1, 0.1), MAT.brick, 12.5, 0, -10.6);
  b.add(boxGeo(1.9, 1.35, 0.12), MAT.soot, 12.5, 0.67, -11.08);
  b.add(boxGeo(3.5, 0.14, 1.3), MAT.woodDark, 12.5, 2.17, -10.55);
  b.add(boxGeo(2.4, 1.3, 0.8), MAT.brick, 12.5, 2.9, -10.75);
  b.add(boxGeo(1.6, 0.12, 0.9), MAT.soot, 12.5, 0.06, -10.55);
  for (let i = 0; i < 3; i++) b.add(G.cylLo, MAT.woodDark, 12.2 + i * 0.3, 0.16, -10.6, 0, 0.4 * (i - 1), Math.PI / 2, 0.07, 0.7, 0.07);
  // pot on a hook
  b.add(boxGeo(0.05, 0.5, 0.05), MAT.iron, 12.5, 1.15, -10.45);
  b.add(new THREE.SphereGeometry(0.34, 16, 12, 0, TAU, 0.3, Math.PI - 0.3), MAT.soot, 12.5, 0.62, -10.45, 0, 0, 0, 1, 0.8, 1);
  const fire = new THREE.Group(); fire.position.set(12.5, 0.12, -10.6); world.add(fire); fire.userData.keep = true;
  const flames = [];
  for (let i = 0; i < 4; i++) { const f = mesh(i % 2 ? GEO.flame : GEO.flameCore, i % 2 ? MAT.fire : MAT.fireCore, -0.3 + i * 0.2, 0.2, rand(-0.1, 0.1), fire, { cast: false, receive: false }); f.scale.setScalar(1.8); flames.push(f); }
  const fg = new THREE.Sprite(glowMat(0xff9a3c, 0.8)); fg.position.set(0, 0.35, 0.2); fg.scale.setScalar(2.4); fire.add(fg);
  onTick((t) => { flames.forEach((f, i) => { f.scale.y = 1.8 + Math.sin(t * 11 + i * 2) * 0.35 + Math.sin(t * 19 + i) * 0.2; }); fg.material.opacity = 0.65 + Math.sin(t * 13) * 0.12; });
  addLight(12.5, 1.0, -9.7, 0xff8a3c, 10, 9, 0.55);
  block(10.9, -11.4, 14.1, -10.2);
  // oven
  b.push(14.55, 0, -10.15);
  b.add(cylGeo(0.85, 0.9, 0.7, 20), MAT.brick, 0, 0.35, 0);
  b.add(new THREE.SphereGeometry(0.85, 20, 12, 0, TAU, 0, Math.PI / 2), MAT.brick, 0, 0.7, 0);
  b.add(cylGeo(0.14, 0.14, 0.7, 10), MAT.brick, 0.2, 1.8, -0.3);
  b.pop();
  const ovenMouthMat = new THREE.MeshBasicMaterial({ color: 0xff8a3c, toneMapped: false });
  const mouthShape = archWindowShape(0.62, 0.55);
  const mouth = mesh(new THREE.ShapeGeometry(mouthShape, 10), ovenMouthMat, 13.95, 0.15, -9.46, world, { cast: false });
  mouth.rotation.y = faceTo(14.55, -10.15, 12.5, -7);
  const ovenHit = mesh(new THREE.SphereGeometry(0.95, 10, 8), HIT_MAT, 14.55, 0.9, -10.15, world, { cast: false, receive: false });
  let ovenGlow = 0;
  addProp(ovenHit, 'oven', () => { ovenGlow = 1; FX.cookie(V3(14.1, 1.0, -9.6)); AudioSys.ding(); });
  onTick((t, dt) => { ovenGlow = Math.max(0, ovenGlow - dt * 0.6); ovenMouthMat.color.setHSL(0.07, 1, 0.45 + 0.08 * Math.sin(t * 5) + ovenGlow * 0.3); });
  block(13.6, -11.1, 15.6, -9.3);
  // long table with breakfast
  table(b, 12.5, -6.4, 3.6, 1.3, 0.8, 0, MAT.wood);
  for (const [x, z] of [[11.6, -7.6], [13.4, -7.6], [11.6, -5.2], [13.4, -5.2]]) stool(b, x, z);
  for (const [x, z] of [[11.6, -6.85], [13.4, -6.85], [11.6, -5.95], [13.4, -5.95]]) { b.add(cylGeo(0.22, 0.2, 0.04, 16), MAT.plain(0xf6f0ff), x, 0.82, z); }
  b.add(G.sph, MAT.plain(0xd99a52), 12.5, 0.92, -6.4, 0, 0.3, 0, 0.36, 0.16, 0.2);
  b.add(cylGeo(0.26, 0.28, 0.24, 18), MAT.plain(0xffe0ef), 13.9, 0.94, -6.4); b.add(cylGeo(0.27, 0.27, 0.05, 18), MAT.plain(0xff8fb8), 13.9, 1.07, -6.4);
  b.add(G.sph, MAT.plain(0xe0243f), 13.9, 1.14, -6.4, 0, 0, 0, 0.06, 0.06, 0.06);
  b.add(cylGeo(0.1, 0.1, 0.18, 10), MAT.plain(0xc2335a, { roughness: 0.3 }), 11.1, 0.91, -6.4);
  b.add(cylGeo(0.28, 0.18, 0.12, 16), MAT.woodPale, 11.6, 0.88, -6.4);
  for (let i = 0; i < 4; i++) b.add(G.sph, MAT.plain(i % 2 ? 0xe23b3b : 0x7ac142), 11.5 + (i % 2) * 0.15, 0.98, -6.45 + (i > 1 ? 0.12 : 0), 0, 0, 0, 0.09, 0.09, 0.09);
  block(10.8, -7.1, 14.2, -5.7);
  // low dresser with jars along the east wall
  b.push(16.3, 0, -7.5, -Math.PI / 2);
  b.add(boxGeo(2.4, 0.95, 0.6), MAT.woodDark, 0, 0.475, 0);
  b.add(boxGeo(2.5, 0.07, 0.66), MAT.wood, 0, 0.98, 0);
  for (const sx of [-0.6, 0.6]) b.add(G.sph, MAT.gold, sx, 0.6, 0.31, 0, 0, 0, 0.05, 0.05, 0.05);
  for (let j = 0; j < 6; j++) b.add(cylGeo(0.11, 0.11, 0.24 + (j % 2) * 0.1, 10), MAT.plain([0xe8a13a, 0x7fc1e8, 0xe86a8f, 0x9ed36a, 0xf2e2a0, 0xb28dff][j], { roughness: 0.4 }), -1.0 + j * 0.4, 1.14 + (j % 2) * 0.05, 0);
  b.pop();
  block(15.9, -8.8, 16.9, -6.2);
  // veggie crate and carrot barrel
  crate(b, 9.25, -3.25, 0.75, 0.2);
  for (let i = 0; i < 3; i++) b.add(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI), MAT.plain(0x4fa34a), 9.0 + i * 0.25, 0.78, -3.25, 0, 0, Math.PI / 2 * 0, 1, 0.9, 1);
  b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 16, 1, false, 0, Math.PI), MAT.plain(0xff5a6a), 9.3, 0.8, -3.35, Math.PI / 2, 0, 0);
  barrel(b, 16.2, -3.3, 1, (bb) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bb.add(G.cone, MAT.plain(0xff8a2a), Math.cos(a) * 0.14, 0.9, Math.sin(a) * 0.14, Math.PI, 0, 0, 0.05, 0.3, 0.05); bb.add(G.coneLo, MAT.plain(0x5dbb4a), Math.cos(a) * 0.14, 1.12, Math.sin(a) * 0.14, 0, 0, 0, 0.05, 0.14, 0.05); } });
  block(8.8, -3.7, 9.7, -2.8); block(15.7, -3.8, 16.7, -2.8);
  // flour sacks
  b.add(G.sph, MAT.plain(0xf2e8d5), 16.2, 0.35, -9.0, 0, 0.3, 0, 0.34, 0.4, 0.3);
  // spots
  spot('kitchen', 12.5, -9.35, { face: Math.PI, verbs: ['stir', 'bake', 'idle'], sp: 'h' });
  spot('kitchen', 13.9, -9.05, { face: faceTo(13.9, -9.05, 14.55, -10.15), verbs: ['bake', 'stir'], sp: 'h', owner: 'nocturna' });
  for (const [x, z, f] of [[11.6, -7.6, 0], [13.4, -7.6, 0], [11.6, -5.2, Math.PI], [13.4, -5.2, Math.PI]]) spot('kitchen', x, z, { y: 0.42, face: f, verbs: ['eat'], sp: 'hf', hop: 0.3, pose: 'stool' });
  spot('kitchen', 9.45, -4.35, { face: faceTo(9.45, -4.35, 9.25, -3.25), verbs: ['eat'], sp: 'q', owner: 'mochi' });
  spot('kitchen', 15.55, -4.55, { face: faceTo(15.55, -4.55, 16.2, -3.3), verbs: ['eat'], sp: 'q', owner: 'stardust' });
  spot('kitchen', 10.2, -9.0, { face: Math.PI * 0.8, verbs: ['idle', 'dance'], sp: 'hqf' });
}

function buildGallery() {
  const b = SB;
  b.add(runnerGeo(1.3, 33.2), MAT.carpet, 0, 0.03, -1.0, 0, Math.PI / 2, 0);
  const order = [['nocturna', -16.0], ['isla', -10.0], ['iris', -4.5], ['mochi', 4.5], ['stardust', 10.0]];
  for (const [id, x] of order) {
    const g = new THREE.Group(); g.position.set(x, 0, -2.0); world.add(g);
    for (const sx of [-1, 1]) { const leg = mesh(boxGeo(0.07, 1.9, 0.07), MAT.wood, sx * 0.42, 0.92, 0.05, g); leg.rotation.z = sx * 0.12; }
    const back = mesh(boxGeo(0.06, 1.8, 0.06), MAT.wood, 0, 0.85, -0.35, g); back.rotation.x = -0.3;
    mesh(boxGeo(1.1, 0.06, 0.16), MAT.wood, 0, 0.62, 0.12, g);
    mesh(boxGeo(1.08, 1.3, 0.06), MAT.gold, 0, 1.3, 0.12, g);
    const pm = std({ color: 0xffffff, roughness: 0.9 }); pm.userData.noBake = true;
    mesh(new THREE.PlaneGeometry(0.9, 1.1), pm, 0, 1.3, 0.16, g, { cast: false });
    PORTRAITS[id] = pm;
    addProp(g, 'portrait', () => { const a = AGENTS.find((q) => q.id === id); if (a) sayLine(a, pick(PORTRAIT_LINES[id]), 3, { anywhere: true }); FX.burst('sparkle', V3(x, 1.4, -1.8), 12, { color: 0xffe39a }); });
    blockAt(x, -2.0);
    spot('gallery', x, -0.85, { face: Math.PI, verbs: ['look'], sp: 'hfq' });
  }
  // suits of armour
  for (const [x, z, ry] of [[16.3, -2.0, -Math.PI / 2], [-16.3, 0.0, Math.PI / 2], [16.3, 0.0, -Math.PI / 2]]) buildArmour(x, z, ry);
  // potted plants by the throne door
  for (const x of [-2.75, 2.75]) {
    SB.add(cylGeo(0.3, 0.22, 0.5, 12), MAT.plain(0xb8643a), x, 0.25, -2.05);
    SB.add(G.ico, MAT.leaf, x, 0.85, -2.05, 0, 0, 0, 0.45, 0.55, 0.45);
    blockAt(x, -2.0);
  }
  addLight(-7.5, 2.2, -1.0, 0xffb466, 9, 9, 0.02);
  addLight(7.5, 2.2, -1.0, 0xffb466, 9, 9, 0.02);
}
function buildArmour(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  const st = MAT.steel;
  // (version 98) the body, base and the arm holding the halberd never move: they go in the castle's static batch
  SB.push(x, 0, z, ry);
  SB.add(boxGeo(0.7, 0.14, 0.5), MAT.stoneCap, 0, 0.07, 0);
  for (const sx of [-1, 1]) SB.add(cylGeo(0.09, 0.08, 0.75, 10), st, sx * 0.13, 0.52, 0);
  SB.add(cylGeo(0.26, 0.2, 0.62, 14), st, 0, 1.18, 0);
  SB.add(cylGeo(0.22, 0.27, 0.16, 14), st, 0, 0.86, 0);
  SB.add(cylGeo(0.07, 0.06, 0.55, 8), st, -0.32, 1.15, 0);
  SB.add(G.cylLo, MAT.woodDark, -0.37, 1.12, 0.12, 0, 0, 0, 0.03, 2.4, 0.03);
  SB.add(new THREE.ConeGeometry(0.1, 0.35, 4), st, -0.37, 2.4, 0.12);
  SB.pop();
  mesh(boxGeo(0.7, 2.2, 0.5), HIT_MAT, 0, 1.1, 0, g, { cast: false, receive: false });   // (something to tap, now the body is in the batch)
  const head = new THREE.Group(); head.position.set(0, 1.66, 0); g.add(head); head.userData.keep = true;
  mesh(new THREE.SphereGeometry(0.2, 16, 12), st, 0, 0, 0, head);
  mesh(boxGeo(0.26, 0.05, 0.05), MAT.soot, 0, 0.0, 0.18, head, { cast: false });
  const plume = mesh(new THREE.SphereGeometry(0.12, 10, 8), MAT.cloth(0xd62f5a), 0, 0.24, -0.08, head); plume.scale.set(0.6, 1.4, 1.6);
  const armL = new THREE.Group(); armL.position.set(0.32, 1.42, 0); g.add(armL); armL.userData.keep = true;
  mesh(cylGeo(0.07, 0.06, 0.55, 8), st, 0, -0.27, 0, armL);
  let wave = 0;
  addProp(g, 'armour', () => { wave = 2.2; AudioSys.clank(); FX.burst('sparkle', V3(x, 1.8, z), 8, { color: 0xdfe8ff }); });
  onTick((t, dt) => {
    wave = Math.max(0, wave - dt);
    const k = Math.min(1, wave);
    armL.rotation.z = k * (2.4 + Math.sin(t * 12) * 0.35);
    head.rotation.z = k * Math.sin(t * 9) * 0.15;
    plume.rotation.x = Math.sin(t * 3) * 0.05 + k * Math.sin(t * 14) * 0.3;
  });
  blockAt(x, z);
}

function buildBedroom() {
  const b = SB;
  // canopy bed (head against the west wall)
  b.push(-15.25, 0, 5.5);
  b.add(boxGeo(2.7, 0.35, 2.2), MAT.woodPale, 0, 0.25, 0);
  b.add(boxGeo(2.55, 0.22, 2.05), MAT.plain(0xf3efff), 0, 0.53, 0);
  b.add(boxGeo(1.55, 0.1, 2.12), MAT.plain(0xa9b8ff), 0.55, 0.66, 0);
  b.add(boxGeo(0.55, 0.16, 0.8), MAT.plain(0xffffff), -0.95, 0.72, -0.48); b.add(boxGeo(0.55, 0.16, 0.8), MAT.plain(0xffffff), -0.95, 0.72, 0.48);
  b.add(boxGeo(0.18, 1.6, 2.2), MAT.woodPale, -1.28, 0.8, 0);
  for (let i = 0; i < 5; i++) b.add(new THREE.OctahedronGeometry(0.16), MAT.plain(0xbfe6ff, { emissive: 0x6fb8ff, emissiveIntensity: 0.4, roughness: 0.15 }), -1.28, 1.72 + (i === 2 ? 0.2 : 0), -0.6 + i * 0.3, 0, 0, 0, 0.8, 1.6, 0.8);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(cylGeo(0.07, 0.07, 2.6, 8), MAT.woodPale, sx * 1.27, 1.3, sz * 1.03);
  for (const sz of [-1, 1]) b.add(boxGeo(2.6, 0.08, 0.08), MAT.woodPale, 0, 2.6, sz * 1.03);
  for (const sx of [-1, 1]) b.add(boxGeo(0.08, 0.08, 2.14), MAT.woodPale, sx * 1.27, 2.6, 0);
  b.pop();
  const drape = new THREE.MeshStandardMaterial({ color: 0xc8dcff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 1, depthWrite: false });
  for (const sz of [-1, 1]) { const d = mesh(new THREE.PlaneGeometry(0.9, 2.3, 1, 1), drape, -16.3, 1.45, 5.5 + sz * 1.0, world, { cast: false }); d.rotation.y = Math.PI / 2; d.rotation.z = sz * 0.08; }
  block(-16.7, 4.3, -13.8, 6.7);
  flatCircle(1.5, 0.035, std({ map: TEX.rugIce, roughness: 1 }), -11.3, 6.0);
  // vanity with mirror
  table(b, -15.5, 0.98, 1.7, 0.62, 0.78, 0, MAT.woodPale);
  b.add(boxGeo(0.5, 0.3, 0.5), MAT.woodPale, -15.9, 0.55, 0.98);
  const mirMat = new THREE.MeshBasicMaterial({ map: canvasTex(64, 128, (g) => { const gr = g.createLinearGradient(0, 0, 64, 128); gr.addColorStop(0, '#f4fbff'); gr.addColorStop(0.5, '#b9d8f5'); gr.addColorStop(0.55, '#e9f5ff'); gr.addColorStop(1, '#8fb3de'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); }, { repeat: false }) });
  const mir = mesh(new THREE.CircleGeometry(0.42, 24), mirMat, -15.5, 1.52, 0.72, world, { cast: false }); mir.scale.y = 1.3;
  const mf = mesh(new THREE.TorusGeometry(0.43, 0.05, 8, 28), MAT.gold, -15.5, 1.52, 0.71, world, { cast: false }); mf.scale.y = 1.3;
  stool(b, -15.5, 1.9, 0.4);
  block(-16.4, 0.6, -14.6, 1.4);
  // wardrobe
  b.push(-7.53, 0, 1.6, -Math.PI / 2);
  b.add(boxGeo(1.7, 2.3, 0.72), MAT.woodPale, 0, 1.15, 0);
  b.add(boxGeo(0.02, 2.0, 0.02), MAT.woodDark, 0, 1.15, 0.37);
  for (const sx of [-0.12, 0.12]) b.add(G.sph, MAT.gold, sx, 1.2, 0.38, 0, 0, 0, 0.05, 0.05, 0.05);
  b.add(new THREE.ConeGeometry(0.2, 0.3, 5), MAT.gold, 0, 2.45, 0);
  b.pop();
  block(-8.0, 0.6, -7.1, 2.5);
  // nightstand with a music box
  b.add(boxGeo(0.7, 0.6, 0.6), MAT.woodPale, -16.2, 0.3, 3.75);
  const mb = new THREE.Group(); mb.position.set(-16.2, 0.6, 3.75); world.add(mb);
  mesh(boxGeo(0.42, 0.22, 0.32), MAT.plain(0xf7a8c8), 0, 0.11, 0, mb);
  mesh(boxGeo(0.44, 0.03, 0.34), MAT.gold, 0, 0.225, 0, mb);
  const lidM = mesh(boxGeo(0.42, 0.03, 0.32), MAT.plain(0xf7a8c8), 0, 0.38, -0.16, mb); lidM.rotation.x = -1.2;
  const dancer = new THREE.Group(); dancer.position.set(0, 0.24, 0); mb.add(dancer); dancer.userData.keep = true;
  mesh(new THREE.ConeGeometry(0.07, 0.12, 10), MAT.plain(0xbfe6ff), 0, 0.06, 0, dancer); mesh(G.sphLo, MAT.plain(0xffe0d0), 0, 0.15, 0, dancer).scale.setScalar(0.035);
  let mbPlay = 0;
  addProp(mb, 'musicbox', () => { mbPlay = 7; AudioSys.lullaby(); });
  onTick((t, dt) => { mbPlay = Math.max(0, mbPlay - dt); if (mbPlay > 0) { dancer.rotation.y += dt * 4; if (Math.random() < dt * 3) FX.emit('note', V3(-16.2, 1.0, 3.75)); } });
  block(-16.6, 3.4, -15.8, 4.1);
  // toy chest
  b.add(boxGeo(1.1, 0.6, 0.7), MAT.plain(0x8fb8ff), -8.2, 0.3, 10.7);
  b.add(boxGeo(1.14, 0.08, 0.74), MAT.plain(0xffffff), -8.2, 0.62, 10.7);
  b.add(G.sph, MAT.plain(0xff6b8a), -8.5, 0.78, 10.7, 0, 0, 0, 0.14, 0.14, 0.14);
  b.add(G.sph, MAT.plain(0xffd35c), -7.95, 0.76, 10.65, 0, 0, 0, 0.12, 0.12, 0.12);
  block(-8.8, 10.3, -7.6, 11.1);
  addLight(-12.4, 2.4, 4.8, 0x9cc8ff, 8, 9, 0.02);
  // spots
  spot('bedroom', -14.35, 5.5, { y: 0.64, face: Math.PI / 2, verbs: ['sleep', 'nap'], sp: 'hf', owner: 'isla', approach: [-12.85, 5.5], hop: 0.45, pose: 'bed' });
  spot('bedroom', -11.3, 6.0, { y: 0.04, face: -Math.PI / 2, verbs: ['sleep', 'play', 'idle'], sp: 'qhf', owner: 'mochi' });
  spot('bedroom', -15.5, 2.0, { face: Math.PI, verbs: ['brush', 'look'], sp: 'hf' });
  spot('bedroom', -15.85, 9.0, { face: -Math.PI / 2, verbs: ['look'], sp: 'hfq' });
  spot('bedroom', -8.95, 9.5, { face: faceTo(-8.95, 9.5, -8.2, 10.7), verbs: ['play', 'idle'], sp: 'hfq' });
  spot('bedroom', -10.5, 9.0, { face: 0.5, verbs: ['dance', 'idle'], sp: 'hfq' });
}

function buildCourtyard() {
  const b = SB;
  // fountain: the Blender model (dressed in the painted stone) or the old shapes
  const fModel = Models.has('fountain');
  if (fModel) {
    const f = Models.clone('fountain'); f.position.set(0, 0, 6.0);
    f.traverse((o) => { if (o.isMesh) { o.material = o.material.name === 'pool' ? MAT.plain(0x6aa8c8) : MAT.stoneCap; o.castShadow = o.receiveShadow = true; } });
    world.add(f);
  } else {
    b.add(new THREE.LatheGeometry([[1.88, 0.0], [1.88, 0.52], [1.5, 0.52], [1.5, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 8), MAT.stoneCap, 0, 0, 6.0);
    b.add(cylGeo(1.52, 1.52, 0.06, 8), MAT.plain(0x6aa8c8), 0, 0.05, 6.0);
    b.add(cylGeo(0.26, 0.34, 1.1, 12), MAT.stoneCap, 0, 0.55, 6.0);
    b.add(new THREE.LatheGeometry([[0.1, 0], [0.62, 0.12], [0.8, 0.3], [0.72, 0.32], [0.5, 0.2], [0.1, 0.18]].map(([x, y]) => new THREE.Vector2(x, y)), 16), MAT.stoneCap, 0, 1.08, 6.0);
    b.add(cylGeo(0.09, 0.12, 0.4, 8), MAT.stoneCap, 0, 1.45, 6.0);
  }
  const fStar = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.1 : 0.24; if (i) fStar.lineTo(Math.cos(a) * r, Math.sin(a) * r); else fStar.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const fs = mesh(new THREE.ExtrudeGeometry(fStar, { depth: 0.06, bevelEnabled: false }), MAT.gold, 0, 1.85, 6.0, world); fs.userData.keep = true;
  onTick((t) => { fs.rotation.y = t * 0.6; });
  const fw = flatCircle(1.5, 0.38, MAT.water, 0, 6.0); fw.renderOrder = 1;
  const fwb = fModel ? flatCircle(0.8, 1.33, MAT.water, 0, 6.0) : flatCircle(0.7, 1.24, MAT.water, 0, 6.0); fwb.renderOrder = 1;
  const fHit = mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.9, 10), HIT_MAT, 0, 0.95, 6.0, world, { cast: false, receive: false });
  addProp(fHit, 'fountain', () => { FX.burst('splash', V3(0, 0.6, 6.0), 40); FX.burst('sparkle', V3(0, 1.6, 6.0), 14, { color: 0xbfefff }); AudioSys.splash(); });
  onTick((t, dt) => { if (Math.random() < dt * 14) { const a = rand(0, TAU); FX.emit('drop', V3(Math.cos(a) * 0.5, 1.5, 6.0 + Math.sin(a) * 0.5), { vel: V3(Math.cos(a) * rand(0.7, 1.1), rand(1.2, 1.8), Math.sin(a) * rand(0.7, 1.1)) }); } });
  addLight(0, 1.3, 6.0, 0x8fe3ff, 7, 7, 0.0);
  blockCircle(0, 6.0, 1.95);
  // blossom tree with a fairy door
  b.add(cylGeo(0.18, 0.3, 1.9, 10), MAT.trunk, -3.8, 0.95, 1.8);
  for (const [dx, dy, dz, r] of [[0, 2.35, 0, 1.0], [0.55, 2.1, 0.3, 0.7], [-0.5, 2.15, -0.2, 0.75], [0.1, 2.85, -0.1, 0.65]]) b.add(G.ico, MAT.blossom, -3.8 + dx, dy, 1.8 + dz, 0, dx, 0, r, r * 0.85, r);
  b.add(new THREE.ShapeGeometry(archWindowShape(0.22, 0.34), 8), MAT.plain(0x8a4b2a), -3.8, 0.0, 1.8 + 0.3, 0, faceTo(-3.8, 1.8, 0, 6), 0);
  const fwin = mesh(new THREE.CircleGeometry(0.06, 10), MAT.window, -3.66, 0.62, 2.05, world, { cast: false }); fwin.rotation.y = faceTo(-3.8, 1.8, 0, 6);
  blockAt(-3.8, 1.8);
  // Iris's giant flower bed
  b.add(G.cylLo, MAT.leafDark, -2.7, 0.4, 2.7, 0, 0, 0, 0.05, 0.8, 0.05);
  b.add(G.sph, MAT.leaf, -2.85, 0.3, 2.75, 0, 0, 0.8, 0.22, 0.05, 0.1);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(G.sph, MAT.plain(0xff9fd2), -2.7 + Math.cos(a) * 0.26, 0.86, 2.7 + Math.sin(a) * 0.26, 0, -a, 0.5, 0.26, 0.06, 0.14); }
  b.add(G.sph, MAT.plain(0xffe07a), -2.7, 0.86, 2.7, 0, 0, 0, 0.12, 0.05, 0.12);
  blockAt(-2.7, 2.7);
  // flower beds
  for (const [x, z] of [[3.7, 2.0], [3.7, 10.3], [-3.7, 10.3]]) {
    b.add(boxGeo(0.8, 0.35, 1.5), MAT.stoneCap, x, 0.175, z); b.add(boxGeo(0.66, 0.05, 1.36), MAT.plain(0x6b4a33), x, 0.36, z);
    for (let i = 0; i < 7; i++) { const fx = x + rand(-0.25, 0.25), fz = z + rand(-0.55, 0.55); b.add(G.cylLo, MAT.leafDark, fx, 0.5, fz, 0, 0, 0, 0.02, 0.28, 0.02); b.add(G.ico, MAT.plain(pick([0xff6b8a, 0xffd35c, 0xb28dff, 0xff9f5a, 0xffffff])), fx, 0.66, fz, 0, 0, 0, 0.09, 0.07, 0.09); }
    blockAt(x, z);
  }
  // bench facing the fountain
  b.push(-3.9, 0, 6.0, Math.PI / 2);
  b.add(boxGeo(1.4, 0.08, 0.5), MAT.wood, 0, 0.45, 0); b.add(boxGeo(1.4, 0.45, 0.08), MAT.wood, 0, 0.75, -0.24);
  for (const sx of [-0.6, 0.6]) b.add(boxGeo(0.08, 0.45, 0.45), MAT.iron, sx, 0.22, 0);
  b.pop();
  blockAt(-3.9, 6.0);
  // spots
  spot('court', 0.95, 6.45, { y: 0.08, face: -Math.PI / 2, verbs: ['bathe', 'splash'], sp: 'qh', owner: 'mochi', hop: 0.75, pose: 'bath', approach: [2.5, 6.0] });
  spot('court', -0.95, 5.55, { y: 0.08, face: Math.PI / 2, verbs: ['bathe', 'splash'], sp: 'qh', hop: 0.75, pose: 'bath', approach: [-2.5, 6.0] });
  spot('court', 0, 8.3, { face: Math.PI, verbs: ['drink', 'splash', 'look'], sp: 'qh' });
  for (const [x, z] of [[-1.5, 3.0], [1.5, 3.0], [0, 9.4], [-2.6, 8.6], [2.6, 8.6]]) spot('court', x, z, { face: faceTo(x, z, 0, 6), verbs: ['magic', 'dance', 'idle'], sp: 'hfq' });
  spot('court', 2.6, 2.0, { face: Math.PI / 2, verbs: ['water', 'look'], sp: 'fh', owner: 'iris' });
  spot('court', 2.6, 10.3, { face: Math.PI / 2, verbs: ['water', 'look'], sp: 'fh' });
  spot('court', -2.6, 10.3, { face: -Math.PI / 2, verbs: ['water', 'look'], sp: 'fh' });
  spot('court', -2.7, 2.7, { y: 0.9, face: 0.6, verbs: ['sleep', 'nap'], sp: 'f', owner: 'iris', approach: [-1.5, 3.0], hop: 0.4, pose: 'flower' });
  spot('court', -3.75, 6.0, { y: 0.45, face: Math.PI / 2, verbs: ['sit', 'nap'], sp: 'h', approach: [-2.5, 5.0], hop: 0.2, pose: 'bench' });
}

function buildStable() {
  const b = SB;
  for (const [x, z, rr] of [[12, 9.5, 1.2], [9.3, 3.8, 0.9], [15.3, 3.0, 1.0], [15.3, 6.0, 1.0]]) flatCircle(rr, 0.03, MAT.hay, x, z, world, 0.5);
  // stall partitions (on grid edges z = 1.5, 4.5, 7.5; x 14..17)
  for (const z of [1.5, 4.5, 7.5]) {
    b.add(boxGeo(2.65, 1.15, 0.14), MAT.wood, 15.33, 0.575, z);
    b.add(boxGeo(0.2, 1.6, 0.2), MAT.woodDark, 14.05, 0.8, z);
    b.add(G.sph, MAT.woodDark, 14.05, 1.66, z, 0, 0, 0, 0.12, 0.12, 0.12);
  }
  b.add(boxGeo(0.12, 0.12, 3.0), MAT.woodDark, 14.05, 2.3, 3.0);
  for (const z of [1.5, 4.5]) b.add(boxGeo(0.12, 0.8, 0.12), MAT.woodDark, 14.05, 1.9, z);
  const plaque = mesh(new THREE.PlaneGeometry(1.5, 0.38), std({ map: textTex('Stardust', { w: 512, h: 128, size: 64, bg: '#7a4a2a', fg: '#ffe39a' }), roughness: 0.8 }), 13.97, 2.3, 3.0, world, { cast: false });
  plaque.rotation.y = -Math.PI / 2;
  b.add(new THREE.TorusGeometry(0.16, 0.04, 6, 14, Math.PI * 1.3), MAT.steel, 14.05, 1.35, 4.62, 0, 0, Math.PI * 1.35);
  // mangers
  for (const z of [3.0, 6.0]) { b.add(boxGeo(0.5, 0.35, 1.2), MAT.wood, 16.35, 0.75, z); b.add(boxGeo(0.4, 0.12, 1.1), MAT.hay, 16.35, 0.95, z); }
  // hay bales
  for (const [x, y, z] of [[7.8, 0.3, 1.15], [8.9, 0.3, 1.15], [8.35, 0.9, 1.15]]) { b.add(boxGeo(1.0, 0.6, 0.7), MAT.hay, x, y, z); b.add(boxGeo(1.02, 0.05, 0.72), MAT.plain(0xb07a3a), x, y, z); }
  block(7.1, 0.6, 9.5, 1.6);
  // loose hay pile
  const hp = new THREE.LatheGeometry([[1.15, 0], [1.0, 0.25], [0.6, 0.55], [0.01, 0.65]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const hayPile = mesh(hp, MAT.hay, 11.8, 0, 10.45, world);
  addProp(hayPile, 'hay', () => { FX.burst('hay', V3(11.8, 0.6, 10.45), 30); AudioSys.rustle(); });
  blockAt(11.8, 10.45);
  // water trough
  b.add(boxGeo(1.8, 0.5, 0.62), MAT.wood, 8.8, 0.25, 10.95);
  const tw = mesh(new THREE.PlaneGeometry(1.6, 0.44), MAT.water, 8.8, 0.46, 10.95, world, { cast: false, receive: false }); tw.rotation.x = -Math.PI / 2; tw.renderOrder = 1;
  block(7.9, 10.6, 9.7, 11.3);
  // saddle on a rack
  b.add(boxGeo(0.1, 1.0, 0.1), MAT.woodDark, 7.3, 0.5, 9.8); b.add(boxGeo(0.6, 0.08, 0.1), MAT.woodDark, 7.55, 1.0, 9.8);
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 12, 1, false, 0, Math.PI), MAT.cloth(0xb32450), 7.6, 1.05, 9.8, 0, 0, Math.PI / 2);
  blockAt(7.4, 9.8);
  // lantern post
  b.add(boxGeo(0.18, 2.3, 0.18), MAT.woodDark, 10.5, 1.15, 5.5); b.add(boxGeo(0.6, 0.1, 0.1), MAT.woodDark, 10.75, 2.25, 5.5);
  b.add(boxGeo(0.22, 0.3, 0.22), MAT.iron, 11.0, 1.95, 5.5);
  mesh(new THREE.SphereGeometry(0.08, 8, 6), MAT.fireCore, 11.0, 1.95, 5.5, world, { cast: false });
  CANDLES.push({ f: null, gl: Glow.add(V3(11.0, 1.95, 5.5), 0xffc46b, 1.3, 0.7), phase: 2 });
  addLight(11.0, 2.0, 5.6, 0xffb35c, 8, 9, 0.03);
  blockAt(10.5, 5.5);
  // bucket and pitchfork
  b.add(cylGeo(0.2, 0.16, 0.34, 12), MAT.wood, 9.9, 0.17, 7.6);
  b.add(G.cylLo, MAT.woodDark, 7.35, 0.9, 7.9, 0.12, 0, 0.1, 0.03, 1.8, 0.03);
  // spots
  spot('stable', 15.4, 3.0, { face: -Math.PI / 2, verbs: ['sleep', 'eat', 'idle'], sp: 'q', owner: 'stardust' });
  spot('stable', 15.4, 6.0, { face: -Math.PI / 2, verbs: ['sleep', 'eat', 'idle'], sp: 'q' });
  spot('stable', 11.8, 9.35, { face: 0, verbs: ['eat', 'sleep'], sp: 'q', owner: 'mochi' });
  spot('stable', 8.8, 9.95, { face: 0, verbs: ['drink', 'look'], sp: 'qh' });
  spot('stable', 13.35, 3.0, { face: Math.PI / 2, verbs: ['brush', 'look'], sp: 'fh', owner: 'iris' });
  spot('stable', 14.2, 4.6, { face: faceTo(14.2, 4.6, 15.4, 3.0), verbs: ['brush', 'look'], sp: 'h', owner: 'stableboy' });   // the stable boy brushes Stardust (version 38)
  spot('stable', 11.2, 7.2, { face: 0.6, verbs: ['idle', 'dance'], sp: 'hfq' });
  spot('stable', 9.2, 2.4, { face: Math.PI, verbs: ['idle', 'eat'], sp: 'hfq' });
}

function buildMeadow() {
  const b = SB;
  for (const [x, z] of [[0.1, 17.1], [-0.3, 17.9], [0.2, 18.7], [-0.1, 19.4]]) b.add(cylGeo(0.36, 0.4, 0.08, 10), MAT.stoneCap, x, 0.02, z);
  // signpost with the castle name
  b.add(boxGeo(0.14, 1.5, 0.14), MAT.woodDark, 3.4, 0.75, 17.6);
  const sign = mesh(new THREE.BoxGeometry(1.9, 0.5, 0.08), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex('Bramblemoon', { w: 512, h: 128, size: 58 }), roughness: 0.8 }), MAT.wood], 3.4, 1.35, 17.6, world);
  sign.rotation.y = -0.35;
  addProp(sign, 'sign', () => { Speech.narrate(MOMENT_LINES.common.sign[1]); FX.burst('sparkle', V3(3.4, 1.6, 17.6), 16, { color: 0xffe39a }); });
  blockAt(3.4, 17.6);
  // big meadow rainbow (appears at midday)
  const rm = new THREE.MeshBasicMaterial({ map: TEX.rainbowRing, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  mesh(new THREE.RingGeometry(7.0, 9.0, 56, 1, 0, Math.PI), rm, 0, -0.6, 24.2, world, { cast: false, receive: false });
  RAINBOWS.meadow = { mat: rm, k: 0, hold: 0, max: 0.6 };
  spot('meadow', 0, 20.3, { face: 0, verbs: ['prance', 'dance', 'idle'], sp: 'qhf', owner: 'stardust' });
  spot('meadow', -5.5, 19.5, { face: 0.4, verbs: ['water', 'look', 'idle', 'dance'], sp: 'fhq' });
  spot('meadow', 5.5, 20.8, { face: -0.5, verbs: ['idle', 'look', 'dance'], sp: 'fhq' });
  spot('meadow', -2.5, 21.6, { face: 0, verbs: ['idle', 'dance', 'eat'], sp: 'fhq' });
}

// ---------- the tea party table in the meadow ----------
// A garden table with a tuffet (or a floor cushion) for each friend is always there; the Tea party button lays it
// for tea (a sparkle, then the teapot, cups, cakes and fairy lights appear) and calls everyone over (see Tea).
const TEA = { c: V3(-7, 0, 19.9), seats: {}, set: null, k: 0, lights: [], cups: [] };
// The tea party (redesigned in version 44, Sam: "let's make the tea party bigger"): a long garden table in the
// meadow under bunting and lantern posts, open to the sky so the camera sees everyone, with a place for all eleven
// friends. Clementine hosts at the west end, Stardust has a big cushion at the east end, Mochi a cushion at the side.
// friend, x and z from the table's middle (x runs along the table), and which way they face
const TEA_SEATS = [
  ['clementine', -3.75, 0, 'E'],
  ['isla', -2.4, -1.15, 'S'], ['iris', -1.2, -1.15, 'S'], ['julia', 0, -1.15, 'S'], ['nocturna', 1.2, -1.15, 'S'], ['moth', 2.4, -1.15, 'S'],
  ['mum', -2.4, 1.15, 'N'], ['girl', -1.2, 1.15, 'N'], ['mochi', 0, 1.4, 'N'], ['stableboy', 1.2, 1.15, 'N'], ['alexander', 2.4, 1.15, 'N'],
  ['stardust', 4.3, 0, 'W'],
];
const TEA_DIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };   // which way a seat faces the table
function buildTeaTable() {
  const b = SB, { x: cx, z: cz } = TEA.c, L = 6.6, W = 1.3, H = 0.7;
  const cloth = MAT.plain(0xfff6ea, { roughness: 0.9 }), lace = MAT.plain(0xf2b8a2, { roughness: 0.8 }), runner = MAT.plain(0x2f8f8a, { roughness: 0.85 });
  const gold = MAT.gold, pole = MAT.woodPale;
  // the table: a long cloth-covered board with a lace edge and a teal runner down the middle
  b.add(boxGeo(L, 0.05, W), cloth, cx, H - 0.025, cz);
  b.add(boxGeo(L + 0.08, 0.26, W + 0.08), cloth, cx, H - 0.17, cz);
  for (const [sx, sz, len, rot] of [[0, W / 2 + 0.05, L, 0], [0, -W / 2 - 0.05, L, 0], [L / 2 + 0.05, 0, W, Math.PI / 2], [-L / 2 - 0.05, 0, W, Math.PI / 2]]) {
    const n = Math.round(len / 0.22);
    for (let i = 0; i <= n; i++) { const t = -len / 2 + i * len / n; b.add(G.ico, lace, cx + sx + (rot ? 0 : t), H - 0.31, cz + sz + (rot ? t : 0), 0, 0, 0, 0.07, 0.06, 0.07); }
  }
  b.add(boxGeo(L - 0.3, 0.006, 0.42), runner, cx, H + 0.003, cz);
  for (let i = -L / 2 + 0.15; i <= L / 2 - 0.1; i += 0.3) b.add(boxGeo(0.12, 0.008, 0.43), MAT.plain(0xf0c35a), cx + i, H + 0.007, cz);
  for (let x = -L / 2 + 0.6; x <= L / 2 - 0.5; x += 0.55) blockCircle(cx + x, cz, 0.72);
  // four lantern posts with flower garlands, and bunting strung between them
  const posts = [[-L / 2 - 0.45, -W / 2 - 0.9], [L / 2 + 0.45, -W / 2 - 0.9], [L / 2 + 0.45, W / 2 + 0.9], [-L / 2 - 0.45, W / 2 + 0.9]];
  const flowers = [0xf2b8a2, 0xf6d24a, 0xffffff, 0xc8a8ff, 0xff9fc4];
  for (const [px, pz] of posts) {
    b.add(cylGeo(0.05, 0.06, 2.7, 8), pole, cx + px, 1.35, cz + pz);
    b.add(G.sphLo, gold, cx + px, 2.75, cz + pz, 0, 0, 0, 0.09, 0.09, 0.09);
    for (let i = 0; i < 14; i++) { const y = 0.4 + i * 0.16, a = i * 1.7; b.add(G.ico, i % 3 ? MAT.leafDark : MAT.plain(flowers[i % flowers.length], { roughness: 0.6 }), cx + px + Math.cos(a) * 0.07, y, cz + pz + Math.sin(a) * 0.07, 0, 0, 0, 0.055, 0.055, 0.055); }
    blockCircle(cx + px, cz + pz, 0.3);
  }
  const flagCols = [0x2f8f8a, 0xf0c35a, 0xf2b8a2, 0xfff6ea, 0xc8a8ff];
  const flag = new THREE.ConeGeometry(0.11, 0.24, 3); flag.rotateX(Math.PI); flag.scale(1, 1, 0.12);
  const strings = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  let fi = 0;
  for (const [i, j] of strings) {
    const [ax, az] = posts[i], [bx, bz] = posts[j], len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.32), ry = Math.atan2(bx - ax, bz - az);
    for (let k = 1; k < n; k++) {
      const t = k / n, sag = Math.sin(t * Math.PI) * (len > 5 ? 0.55 : 0.3);
      b.add(flag, MAT.plain(flagCols[fi++ % flagCols.length], { roughness: 0.8 }), cx + ax + (bx - ax) * t, 2.55 - sag, cz + az + (bz - az) * t, 0, ry + Math.PI / 2, 0);
    }
  }
  // the seats
  for (const [id, sx, sz, dir] of TEA_SEATS) {
    const def = DEFS.find((d) => d.id === id); if (!def) continue;
    const x = cx + sx, z = cz + sz, [dx, dz] = TEA_DIR[dir], face = Math.atan2(dx, dz), col = new THREE.Color(def.color).getHex();
    const ax = x - dx * 0.9, az = z - dz * 0.9;
    if (def.species === 'q') {   // a big round floor cushion with a button in the middle
      const s = id === 'stardust' ? 1.35 : 1;
      b.add(G.sph, MAT.cloth(col), x, 0.05, z, 0, 0, 0, 0.5 * s, 0.07, 0.5 * s);
      b.add(G.sphLo, gold, x, 0.11, z, 0, 0, 0, 0.05, 0.03, 0.05);
      TEA.seats[id] = spot('meadow', x, z, { y: 0.04, face, verbs: ['tea'], sp: 'q', owner: id, tea: true, approach: [ax, az], hop: 0.15 });
    } else {   // a tuffet: a little wooden drum with a buttoned cushion on top
      b.add(cylGeo(0.26, 0.22, 0.26, 14), pole, x, 0.13, z);
      b.add(G.sph, MAT.cloth(col), x, 0.32, z, 0, 0, 0, 0.3, 0.11, 0.3);
      b.add(G.sphLo, gold, x, 0.43, z, 0, 0, 0, 0.035, 0.02, 0.035);
      TEA.seats[id] = spot('meadow', x, z, { y: 0.42, face, verbs: ['tea'], sp: 'hf', owner: id, tea: true, approach: [ax, az], hop: 0.3, pose: 'tuffet' });
    }
  }
  // the tea things, laid only during a party: their own small batch so they can pop in and out
  const g = new THREE.Group(); g.position.set(cx, H, cz); g.userData.keep = true; g.visible = false; g.scale.setScalar(0.01); world.add(g);
  const tb = new Batch(), china = MAT.plain(0xfffaf4, { roughness: 0.3 }), pink = MAT.plain(0xff8fb8, { roughness: 0.4 }), tea = MAT.plain(0xb8682e, { roughness: 0.2 });
  const cakeCols = [0xff9fc4, 0xffe07a, 0xc8a8ff, 0xffffff, 0x9fe0c0];
  const stand = (ox) => {   // a three-tier cake stand of little cakes
    tb.add(cylGeo(0.018, 0.018, 0.6, 8), gold, ox, 0.3, 0); tb.add(G.sphLo, gold, ox, 0.62, 0, 0, 0, 0, 0.04, 0.04, 0.04);
    [[0.3, 0.06, 6], [0.22, 0.27, 5], [0.15, 0.47, 3]].forEach(([r, y, n], ti) => {
      tb.add(cylGeo(r, r * 0.85, 0.02, 24), china, ox, y, 0);
      tb.add(new THREE.TorusGeometry(r, 0.008, 4, 28), gold, ox, y + 0.01, 0, Math.PI / 2);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + ti, px = ox + Math.cos(a) * r * 0.62, pz = Math.sin(a) * r * 0.62, c = cakeCols[(i + ti * 2) % cakeCols.length];
        tb.add(cylGeo(0.045, 0.05, 0.05, 10), MAT.plain(0xf3d29a), px, y + 0.035, pz);
        tb.add(G.sphLo, MAT.plain(c, { roughness: 0.5 }), px, y + 0.065, pz, 0, 0, 0, 0.047, 0.025, 0.047);
        tb.add(G.sphLo, MAT.plain(0xe0304a, { roughness: 0.3 }), px, y + 0.095, pz, 0, 0, 0, 0.016, 0.016, 0.016);
      }
    });
  };
  stand(-2.0); stand(2.0);
  // the celebration cake in the middle: three tiers with pink icing and a heart on top
  const icing = MAT.plain(0xffc6dc, { roughness: 0.5 }), sponge = MAT.plain(0xfff3e0, { roughness: 0.6 });
  tb.add(cylGeo(0.36, 0.38, 0.03, 32), china, 0, 0.015, 0);
  [[0.3, 0.16, 0.03], [0.22, 0.14, 0.19], [0.14, 0.12, 0.33]].forEach(([r, h, y], i) => {
    tb.add(cylGeo(r, r, h, 28), i % 2 ? icing : sponge, 0, y + h / 2, 0);
    tb.add(new THREE.TorusGeometry(r, 0.018, 6, 28), i % 2 ? sponge : icing, 0, y + h, 0, Math.PI / 2);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; tb.add(G.sphLo, MAT.plain(0xe0304a, { roughness: 0.3 }), Math.cos(a) * r, y + h * 0.5, Math.sin(a) * r, 0, 0, 0, 0.02, 0.02, 0.02); }
  });
  const heart = new THREE.Shape(); heart.moveTo(0, -0.06); heart.bezierCurveTo(-0.075, -0.015, -0.07, 0.045, -0.035, 0.045); heart.bezierCurveTo(-0.012, 0.045, 0, 0.03, 0, 0.018);
  heart.bezierCurveTo(0, 0.03, 0.012, 0.045, 0.035, 0.045); heart.bezierCurveTo(0.07, 0.045, 0.075, -0.015, 0, -0.06);
  tb.add(new THREE.ExtrudeGeometry(heart, { depth: 0.025, bevelEnabled: false }), MAT.plain(0xe0304a, { roughness: 0.35 }), 0, 0.53, -0.012);
  // two teapots (the host's one pours: TEA.spout), milk and sugar
  const pot = (ox, oz, ry) => {
    tb.push(ox, 0, oz, ry);
    tb.add(G.sph, china, 0, 0.13, 0, 0, 0, 0, 0.15, 0.13, 0.15);
    tb.add(new THREE.TorusGeometry(0.15, 0.012, 6, 24), pink, 0, 0.13, 0, Math.PI / 2);
    tb.add(G.sph, pink, 0, 0.245, 0, 0, 0, 0, 0.08, 0.035, 0.08); tb.add(G.sphLo, gold, 0, 0.29, 0, 0, 0, 0, 0.025, 0.025, 0.025);
    tb.add(cylGeo(0.018, 0.035, 0.2, 8), china, 0.18, 0.17, 0, 0, 0, -0.9);
    tb.add(new THREE.TorusGeometry(0.07, 0.016, 6, 14, Math.PI * 1.2), china, -0.15, 0.14, 0, 0, 0, Math.PI * 0.4);
    tb.pop();
  };
  pot(-3.0, 0.2, 0); pot(1.0, -0.25, Math.PI);
  TEA.spout = V3(cx - 3.0 + 0.26, H + 0.25, cz + 0.2);
  for (const ox of [-1.0, 3.0]) {
    tb.add(cylGeo(0.05, 0.06, 0.12, 12), pink, ox, 0.06, 0.15); tb.add(G.sphLo, china, ox + 0.13, 0.06, 0.2, 0, 0, 0, 0.07, 0.05, 0.07);
    for (let i = 0; i < 3; i++) tb.add(boxGeo(0.025, 0.025, 0.025), MAT.plain(0xffffff), ox + 0.11 + i * 0.03, 0.11, 0.19 + (i % 2) * 0.02);
  }
  // a cup and saucer at every place; friends on cushions get a cup on the grass in front of them
  for (const [id, sx, sz, dir] of TEA_SEATS) {
    const def = DEFS.find((d) => d.id === id); if (!def) continue;
    const [dx, dz] = TEA_DIR[dir];
    if (def.species === 'q') {
      const px = sx + dx * 0.62, pz = sz + dz * 0.62;
      tb.add(cylGeo(0.13, 0.1, 0.02, 16), china, px, -H + 0.01, pz);
      tb.add(cylGeo(0.09, 0.065, 0.1, 14), china, px, -H + 0.07, pz); tb.add(cylGeo(0.082, 0.082, 0.01, 14), tea, px, -H + 0.115, pz);
      tb.add(new THREE.TorusGeometry(0.09, 0.008, 4, 20), pink, px, -H + 0.1, pz, Math.PI / 2);
      TEA.cups.push(V3(cx + px, 0.15, cz + pz));
    } else {
      const px = sx + dx * 0.5, pz = sz + dz * 0.5;
      tb.add(cylGeo(0.1, 0.075, 0.015, 16), china, px, 0.008, pz);
      tb.add(new THREE.TorusGeometry(0.095, 0.006, 4, 20), pink, px, 0.017, pz, Math.PI / 2);
      tb.add(cylGeo(0.045, 0.045, 0.015, 12), MAT.plain(0xe0a860), px + dz * 0.12, 0.025, pz + dx * 0.12);
    }
  }
  tb.build(g, { cast: true, receive: true });
  g.traverse((o) => { if (o.isMesh) o.matrixAutoUpdate = true; });
  TEA.set = g;
  // lanterns hanging along the bunting, lit during the party (brighter at night)
  for (const [i, j] of [[0, 1], [3, 2], [0, 2], [1, 3]]) for (const t of [0.3, 0.7]) {
    const [ax, az] = posts[i], [bx, bz] = posts[j], p = V3(cx + ax + (bx - ax) * t, 2.2, cz + az + (bz - az) * t);
    TEA.lights.push({ p, a: TEA.lights.length, gl: Glow.add(p, [0xffd36b, 0xff9fd2, 0xbfe6ff][TEA.lights.length % 3], 0.45, 0) });
  }
}

// ---------- beyond the castle (version 18): open country, a road and woods fading into the haze ----------
// The castle no longer floats: its land sits in a wide meadow. A road runs south from the drawbridge with paths off
// into the woods, and everything far away fades into the sky colour (hazeMat), so the kingdom seems to go on.
const HAZE = { uHaze: { value: new THREE.Color(0xcfefff) }, uNear: { value: 72 }, uFar: { value: 150 }, uCenter: { value: new THREE.Vector2(22, 32) } };
WATER.haze = HAZE;   // (the storybook water out on the castle's ground fades with it too: version 102)   // (version 45: centred between the castle and the village, which share the ground)
function hazeMat(base) {
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, HAZE);
    sh.vertexShader = 'uniform vec2 uCenter; varying float vHazeD;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hwp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        hwp = instanceMatrix * hwp;
      #endif
      hwp = modelMatrix * hwp; vHazeD = length(hwp.xz - uCenter);`);
    sh.fragmentShader = 'uniform vec3 uHaze; uniform float uNear; uniform float uFar; varying float vHazeD;\n' + sh.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, smoothstep(uNear, uFar, vHazeD));');
  };
  m.customProgramCacheKey = () => 'haze';
  return m;
}
const ROAD = { main: null, paths: [] };
function ribbon(curve, w, y, mat, n = 120) {
  const pos = [], uv = [], idx = []; let len = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), t = curve.getTangent(i / n), nx = -t.z, nz = t.x;
    if (prev) len += p.distanceTo(prev); prev = p;
    pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2);
    uv.push(0, len / w, 1, len / w);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.keep = true; world.add(m); return m;
}
function buildBeyond() {
  // the wide meadow around the castle's land (which ends at the rounded rectangle in buildGround)
  const base = roundedRectPts(-27, -42, 27, 27, 6, 10), R = 170;
  const ground = extrudeXZ(shapeFromXZ([[-R, -R], [R, -R], [R, R], [-R, R]], [base]), 0.1, 0.25); ground.translate(0, -0.1, 0);
  const gm = hazeMat(MAT.grass), gMesh = new THREE.Mesh(ground, [gm, gm]); gMesh.receiveShadow = true; world.add(gMesh);
  // the road south from the drawbridge, and two paths into the woods with a signpost at the fork
  const roadM = hazeMat(TEX.road ? std({ map: TEX.road, roughness: 1 }) : MAT.plain(0xd8b47a, { roughness: 1 }));
  const C = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z)));
  ROAD.main = C([[0, 20.2], [0.2, 27], [1.6, 36], [-1.2, 47], [2.8, 61], [-0.5, 80], [-4.5, 101], [0, 132], [3, 165]]);
  ROAD.paths = [C([[1.2, 39], [8, 37], [16, 38.5], [26, 42.5], [38, 44.5], [50, 42.5], [60.2, 43.5], [60.2, 52]])];   // (the east one on down to the village, version 45)
  ribbon(ROAD.main, 3.4, 0.022, roadM, 160);
  for (const p of ROAD.paths) ribbon(p, 2.0, 0.018, roadM, 70);
  const b = SB;
  b.add(boxGeo(0.16, 2.0, 0.16), MAT.woodDark, 2.9, 1.0, 42.5);
  const signs = [['Castle', 0.25, -1], ['Village', -0.15, 1]];   // (the forest's path went north in version 100)
  signs.forEach(([txt, rot, dir], i) => {
    const sg = mesh(new THREE.BoxGeometry(1.7, 0.36, 0.07), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, std({ map: textTex(txt, { w: 512, h: 112, size: txt.length > 10 ? 44 : 60 }), roughness: 0.8 }), MAT.wood], 2.9 + dir * 0.55, 1.55 - i * 0.45, 42.5, world);
    sg.rotation.y = rot + (dir < 0 ? 0 : 0); sg.userData.keep = false;
  });
  // the woods: a few hundred trees of the three kinds near the castle, thinning out and fading with distance
  const r = mulberry32(4242), trees = [[], [], []];
  const nearRoad = (x, z) => { let d = 1e9; for (const c of [ROAD.main, ...ROAD.paths]) for (let i = 0; i <= 60; i++) { const p = c.getPoint(i / 60); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };
  for (let tries = 0; tries < 5000 && trees[0].length + trees[1].length + trees[2].length < 460; tries++) {
    const a = r() * TAU, d = 30 + Math.pow(r(), 0.8) * 95, x = Math.cos(a) * d * 1.1, z = 4 + Math.sin(a) * d;
    if (Math.abs(x) < 30 && z > -50 && z < 31) continue;
    if (r() > 1.15 - d / 110) { /* thinner far out */ } else if (d > 70) continue;
    if (nearRoad(x, z) < (d < 60 ? 3.2 : 2.6)) continue;
    if (Math.hypot(x - 36, z - 39) < 5) continue;   // a clearing where a path ends
    if (inWilds(x, z)) continue;   // the forest's edge, the snowfield and the mountains, and the paths north (version 100)
    if (Math.hypot(x - 52, z - 70) < 36) continue;   // the village (version 45)
    if (insideOuter(x, z, 4.5) || nearStream(x, z) < 4) continue;   // the outer wall and the stream (version 46)
    if (placeOf(x, z) !== 'castle' || nearWay(x, z) < 3) continue;   // the places joined to the castle and the ways to them (version 50)
    if (inClearing(x, z)) continue;   // the witch's crag (version 58)
    const k = r(); trees[k < 0.4 ? 0 : k < 0.85 ? 1 : 2].push([x, z, 0.8 + r() * 0.8 + d * 0.004, r() * TAU]);
  }
  const parts = treeKinds('far').map((pieces) => pieces.map(([geo, key, y]) => [geo, NATURE_MAT[key], y]));   // the storybook trees, lighter (nature.js)
  const mtx = new THREE.Matrix4();
  trees.forEach((list, k) => {
    for (const [geo, mat, y] of parts[k]) {
      const im = new THREE.InstancedMesh(geo.index ? geo.toNonIndexed() : geo, hazeMat(mat), list.length);
      list.forEach(([x, z, s, ry], i) => { im.setMatrixAt(i, mtx.compose(V3(x, y * s, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(s, s, s))); });
      im.castShadow = false; im.receiveShadow = false; im.userData.keep = true; im.userData.noAO = true; world.add(im);
      tileInstances(im, 24);   // (in tiles, so those off screen are skipped: version 136)
    }
  });
}

// ---------- the outside view (version 18; the showpiece castle in version 19) ----------
// View.outside keeps every wall and tower standing and puts the showpiece castle on, seen zoomed out. The normal view
// lifts it off again, dollhouse style.
const ROOFS = { group: null, k: 0 };
function gableGeo(x0, z0, x1, z1, y, alongX, o = 0.4, pitch = 0.38) {
  const w = alongX ? z1 - z0 : x1 - x0, len = alongX ? x1 - x0 : z1 - z0, h = w * pitch;
  const L = len / 2 + o, W = w / 2 + o, slope = Math.hypot(W, h);
  // slopes first (uv in world units / 2, like the walls), then the two gable ends
  const P = [], U = [], I = [];
  const quad = (a, b2, c, d, ua, va) => { const n = P.length / 3; P.push(...a, ...b2, ...c, ...d); U.push(0, 0, ua, 0, ua, va, 0, va); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  quad([-L, 0, W], [L, 0, W], [L, h, 0], [-L, h, 0], len, slope);
  quad([L, 0, -W], [-L, 0, -W], [-L, h, 0], [L, h, 0], len, slope);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U.map((v) => v * 0.5), 2)); g.setIndex(I); g.computeVertexNormals();
  const ends = new THREE.BufferGeometry(); ends.setAttribute('position', new THREE.Float32BufferAttribute([-len / 2, 0, w / 2, -len / 2, 0, -w / 2, -len / 2, h, 0, len / 2, 0, -w / 2, len / 2, 0, w / 2, len / 2, h, 0], 3));
  ends.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w * 0.5, 0, w * 0.25, h * 0.5, 0, 0, w * 0.5, 0, w * 0.25, h * 0.5], 2)); ends.computeVertexNormals();
  const mx = new THREE.Matrix4().makeRotationY(alongX ? 0 : Math.PI / 2).setPosition((x0 + x1) / 2, y, (z0 + z1) / 2);
  g.applyMatrix4(mx); ends.applyMatrix4(mx);
  return [g, ends];
}
function buildRoofs() {
  // The showpiece castle (version 19): a fairytale palace seen from afar, standing on the castle's footprint but not
  // tied to the rooms below. Ramparts with big round towers and a grand gatehouse, a terrace, the palace body with
  // its wings, and a tall keep, with turrets and spires at every level. It's on in the outside view (zoomed out) and
  // lifts off to show the rooms; zooming in lifts it off too.
  const grp = new THREE.Group(); grp.visible = false; grp.userData.keep = true; world.add(grp); ROOFS.group = grp;
  const b = new Batch();
  const rampart = std({ map: TEX.stone, color: 0xfff6f8, roughness: 0.85 }), wall = std({ color: 0xfbf1f3, roughness: 0.7 }), trim = std({ color: 0xffffff, roughness: 0.55 });
  const blue = std({ map: TEX.shingleBlue, roughness: 0.5, emissive: 0x3a5cc0, emissiveIntensity: 0.32 }), pink = std({ map: TEX.shinglePink || TEX.shingleRed, roughness: 0.5, emissive: 0xc04a8a, emissiveIntensity: 0.18 });
  const gable = wall.clone(); gable.side = THREE.DoubleSide;
  const gold = MAT.gold, win = MAT.window, dark = MAT.plain(0x2a1d3a, { roughness: 1 });
  const winGeo = new THREE.ShapeGeometry(archWindowShape(0.5, 1.0), 6), flags = [];
  const addWin = (x, y, z, ry, s = 1) => { b.push(x, y, z, ry, s); b.add(winGeo, win); b.add(boxGeo(0.66, 0.09, 0.14), trim, 0, -0.05, 0.05); b.pop(); };
  const finial = (x, y, z, s = 1) => { b.add(G.sph, gold, x, y + 0.14 * s, z, 0, 0, 0, 0.15 * s, 0.15 * s, 0.15 * s); b.add(G.cone, gold, x, y + 0.55 * s, z, 0, 0, 0, 0.06 * s, 0.6 * s, 0.06 * s); };
  const facing = (x, z) => Math.atan2(x, z);
  // a round tower: body, a corbelled lip, a tall pointed cone, a finial, and windows up its outward side
  const turret = (x, z, r, y0, y1, coneH, roof, flag = null) => {
    b.add(cylGeo(r, r, y1 - y0, 18), wall, x, (y0 + y1) / 2, z);
    b.add(cylGeo(r + 0.2, r, 0.4, 18), trim, x, y1 - 0.1, z);
    b.add(roofGeo(r + 0.35, coneH, Math.max(5, Math.round(r * 7))), roof, x, y1 + coneH / 2 + 0.1, z);
    finial(x, y1 + coneH + 0.1, z, 0.7 + r * 0.45);
    const out = facing(x, z), rows = Math.floor((y1 - y0) / 2.6);
    for (let i = 0; i < rows; i++) for (const a of [out, out + 0.9, out - 0.9]) addWin(x + Math.sin(a) * (r + 0.01), y1 - 1.9 - i * 2.6, z + Math.cos(a) * (r + 0.01), a, Math.min(1.1, 0.5 + r * 0.5));
    if (flag) flags.push([x, y1 + coneH + 0.7, z, flag]);
  };
  // a rectangular block with windows in rows on all four sides, a white band at the top, and either battlements or a steep roof
  let blockN = 0;
  const block = (x0, z0, x1, z1, y0, y1, { mat = wall, rows = 1, roof = null, pitch = 0.6, crenel = false } = {}) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hair = (blockN++ % 3) * 0.006;   // (blocks that line up differ by a hair, so their faces don't flicker: version 120)
    b.add(boxGeo(w - hair, y1 - y0, d - hair), mat, cx, (y0 + y1) / 2, cz);
    b.add(boxGeo(w + 0.4, 0.3, d + 0.4), trim, cx, y1, cz);
    for (let row = 0; row < rows; row++) {
      const y = y1 - 2.2 - row * ((y1 - y0 - 1.2) / Math.max(1, rows));
      const nx = Math.max(1, Math.round(w / 2.2)), nz = Math.max(1, Math.round(d / 2.2));
      for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * w / nx; addWin(x, y, z1 + 0.01, 0); addWin(x, y, z0 - 0.01, Math.PI); }
      for (let i = 0; i < nz; i++) { const z = z0 + (i + 0.5) * d / nz; addWin(x1 + 0.01, y, z, Math.PI / 2); addWin(x0 - 0.01, y, z, -Math.PI / 2); }
    }
    if (crenel) {
      const merlons = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 1.1); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(boxGeo(0.6, 0.6, 0.6), trim, ax + (bx - ax) * t, y1 + 0.45, az + (bz - az) * t); } };
      merlons(x0, z0, x1, z0); merlons(x0, z1, x1, z1); merlons(x0, z0, x0, z1); merlons(x1, z0, x1, z1);
    }
    if (roof) { const [g, e] = gableGeo(x0, z0, x1, z1, y1 + 0.15, w >= d, 0.4, pitch); b.add(g, roof); b.add(e, gable); }
  };
  // 1. the ramparts: thick walls round the whole castle, with battlements
  const RH = 6.4, T = 1.5;
  for (const [x0, z0, x1, z1] of [[-17.6, -12.2, 17.6, -10.8], [-17.6, 10.8, -4.2, 12.2], [4.2, 10.8, 17.6, 12.2], [-17.6, -12.2, -16.1, 12.2], [16.1, -12.2, 17.6, 12.2]]) block(x0, z0, x1, z1, 0, RH, { mat: rampart, rows: 0, crenel: true });
  // big round towers at the corners and half way along the sides
  for (const [x, z, roof, f] of [[17.8, -12.3, pink, 0x9a4ae0], [17.8, 12.3, blue, 0x4d6fe0], [-17.8, 12.3, blue, 0xf3c653], [-17.8, -12.3, blue, 0xe2557a]]) turret(x, z, 2.4, 0, 10.5, 6.5, roof, f);
  for (const [x, z] of [[17.4, 0], [-17.4, 0], [0, -11.9], [-9, -11.9], [9, -11.9]]) turret(x, z, 1.5, 0, 8.4, 4.4, x === 0 ? pink : blue);
  // the gatehouse over the drawbridge: a tall arch between two towers
  block(-3.6, 10.6, 3.6, 14.0, 0, 9.0, { mat: rampart, rows: 1, crenel: true });
  b.add(new THREE.ShapeGeometry(archWindowShape(3.6, 4.6), 12), dark, 0, 0, 14.02);
  b.add(archFrameGeo(3.6, 4.6, 0.4, 0.2), trim, 0, 0, 13.95);
  for (const sx of [-1, 1]) turret(sx * 4.1, 12.6, 2.0, 0, 12.5, 6.5, blue, 0xe2557a);
  // 2. the terrace: a broad white storey inside the ramparts
  block(-14.5, -9.5, 14.5, 9.0, 0, 8.6, { rows: 1, crenel: true });
  for (const [x, z] of [[-14.5, -9.5], [14.5, -9.5], [-14.5, 9.0], [14.5, 9.0]]) turret(x, z, 1.35, 8.0, 13.6, 4.6, (x > 0) === (z > 0) ? pink : blue);
  // 3. the palace: a great hall with a steep blue roof, two wings, and a grand front with a rose window
  block(-9.5, -6.5, 9.5, 4.0, 8.6, 14.2, { rows: 2, roof: blue, pitch: 0.5 });
  block(-13.5, -5.0, -9.5, 2.5, 8.6, 12.4, { rows: 1, roof: pink, pitch: 0.8 });
  block(9.5, -5.0, 13.5, 2.5, 8.6, 12.4, { rows: 1, roof: pink, pitch: 0.8 });
  block(-3.4, 4.0, 3.4, 7.0, 8.6, 15.4, { rows: 1, roof: blue, pitch: 1.1 });   // the front, facing the gate
  b.add(new THREE.CircleGeometry(1.1, 24), win, 0, 13.0, 7.03); b.add(new THREE.TorusGeometry(1.12, 0.14, 8, 28), trim, 0, 13.0, 7.05);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(boxGeo(0.06, 1.0, 0.04), trim, Math.cos(a) * 0.55, 13.0 + Math.sin(a) * 0.55, 7.06, 0, 0, a + Math.PI / 2); }
  b.add(boxGeo(4.6, 0.2, 1.2), trim, 0, 10.4, 7.5); for (let i = 0; i < 11; i++) b.add(cylGeo(0.05, 0.05, 0.6, 6), trim, -2.1 + i * 0.42, 10.8, 8.0);   // a balcony
  for (const sx of [-1, 1]) turret(sx * 4.6, 6.0, 1.25, 8.6, 17.4, 5.2, blue, sx < 0 ? 0xffd35c : 0x9a4ae0);
  for (const [x, z, c] of [[-9.5, -6.5, pink], [9.5, -6.5, pink], [-9.5, 4.0, blue], [9.5, 4.0, blue], [-13.5, -5.0, blue], [13.5, -5.0, blue], [-13.5, 2.5, pink], [13.5, 2.5, pink]]) turret(x, z, 0.85, 12.0, 17.0 + (Math.abs(x) < 10 ? 1.2 : 0), 3.6, c);
  // 4. the keep: a tall square tower out of the great hall, a round drum, and the highest spire
  block(-2.8, -4.6, 2.8, 0.6, 14.2, 22.5, { rows: 2 });
  turret(0, -2.0, 2.2, 22.5, 25.6, 9.0, blue, 0xffd35c);
  for (const [dx, dz] of [[-2.8, -4.6], [2.8, -4.6], [-2.8, 0.6], [2.8, 0.6]]) turret(dx, dz, 0.75, 17.0, 24.6, 3.8, dz > 0 ? pink : blue);
  for (const [x, z] of [[-5.6, -5.4], [5.6, -5.4], [-6.4, 2.6], [6.4, 2.6]]) turret(x, z, 0.55, 14.2, 21.0, 3.6, pink);   // slender spires round the keep
  // 5. the Royal Wing (version 95): the bedroom wings either side, the Great Hall, the covered bridge, and the ballroom
  // under a glass dome with gold ribs, with tall turrets at its corners
  block(-17.6, -36.1, -9.8, -18.9, 0, 7.4, { rows: 2, roof: pink, pitch: 0.7 });
  block(9.8, -36.1, 17.6, -18.9, 0, 7.4, { rows: 2, roof: pink, pitch: 0.7 });
  block(-9.8, -24.6, 9.8, -19.0, 0, 8.0, { rows: 2, roof: blue, pitch: 0.55 });
  block(-8.3, -19.2, -4.7, -11.9, 0, 5.2, { rows: 1, roof: blue, pitch: 0.8 });
  block(-10.2, -39.0, 10.2, -24.4, 0, 9.4, { rows: 2, crenel: true });
  const glass = std({ color: 0xcfeeff, roughness: 0.12, metalness: 0.15, emissive: 0x6fb8ff, emissiveIntensity: 0.3 });
  b.add(new THREE.SphereGeometry(6.0, 28, 10, 0, TAU, 0, Math.PI / 2), glass, 0, 9.5, -31.7);
  for (let i = 0; i < 8; i++) b.add(new THREE.TorusGeometry(6.03, 0.09, 6, 24, Math.PI), gold, 0, 9.5, -31.7, 0, i * Math.PI / 8, 0);
  b.add(cylGeo(0.9, 1.0, 1.6, 12), trim, 0, 16.2, -31.7); finial(0, 17.0, -31.7, 1.6);
  for (const [x, z, roof, f] of [[-17.6, -36.1, blue, 0xe2557a], [17.6, -36.1, blue, 0x4d6fe0], [-17.6, -19.0, pink, 0xffd35c], [17.6, -19.0, pink, 0x9a4ae0], [-10.6, -39.1, pink, 0xf3c653], [10.6, -39.1, pink, 0xf3c653]]) turret(x, z, 1.7, 0, 10.5, 5.6, roof, f);
  b.build(grp, { cast: true, receive: true });
  for (const [x, y, z, c] of flags) addFlag(grp, x, y, z, c, 1.5);
}

// ---------- the nature kit's materials and scatterers (version 44, src/engine/nature.js) ----------
onTick((t) => { WIND.uTime.value = t; });

// ---------- outdoors: trees, flowers, ducks, clouds ----------
const DUCKS = [];
// how far a point is from the paths friends walk to the places joined to the castle (the garden, the paddock, ...)
function nearWay(x, z) {
  let d = 1e9;
  for (const pl of PLACE_LIST) {
    if (!pl.joined || !pl.portal || (pl.parent || 'castle') !== 'castle') continue;
    const P = pl.portal, pts = [P.outside, ...P.castleSide, P.arrive, ...P.placeSide, P.foot];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(a.x + dx * t - x, a.z + dz * t - z)); }
  }
  return d;
}
function buildOutdoors() {
  const b = SB;
  const inside = (x, z, m) => x > -22.5 - m && x < 22.5 + m && z > -17 - m && z < 16.5 + m;
  const trees = [];
  for (let i = 0; i < 400 && trees.length < 34; i++) {
    const x = srange(-25.5, 25.5), z = srange(-19.5, 25.5);
    if (inside(x, z, 1.4)) continue;
    if (Math.abs(x) < 12.5 && z > 16) continue;
    if (placeOf(x, z) !== 'castle' || nearWay(x, z) < 2.4) continue;   // not in a place joined to the castle, nor on the way to one (version 48)
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2.6)) continue;
    trees.push([x, z]);
  }
  // the storybook trees (version 44, src/engine/nature.js): round clustered canopies, pines, blossom
  const TK = treeKinds('mid');
  for (const [x, z] of trees) {
    const k = srand(), s = 0.8 + srand() * 0.5, ry = srand() * TAU, kind = k < 0.45 ? 0 : k < 0.8 ? 1 : 2;
    for (const [geo, key, y] of TK[kind]) b.add(geo, NATURE_MAT[key], x, y * s, z, 0, ry, 0, s, s, s);
  }
  // bushes on the island berm
  for (let i = 0; i < 26; i++) {
    const side = i % 4; let x, z;
    if (side === 0) { x = srange(-18.6, 18.6); z = -13.2; } else if (side === 1) { x = 18.7; z = srange(-13, 10); } else if (side === 2) { x = -18.7; z = srange(-2, 12.6); } else { x = srange(-18, 18); z = 12.8; if (Math.abs(x) < 5) continue; }
    b.add(bushGeo(), MAT.leaf, x, 0.25, z, 0, srand() * TAU, 0, 1, 0.9, 1);
  }
  // flowers (instanced, version 44): daisies and tulips in patches, each with a stem and leaves, swaying a little
  scatterFlowers(world, (add) => {
    for (let p = 0; p < 34; p++) {   // patches in the meadow
      const px = srange(-12.5, 12.5), pz = srange(17.2, 25.2), col = FLOWER_COLS[(srand() * FLOWER_COLS.length) | 0], tul = srand() < 0.3;
      for (let i = 0; i < 9; i++) { const x = px + srange(-0.9, 0.9), z = pz + srange(-0.7, 0.7); if ((Math.abs(x) < 0.9 && z < 19.8) || (Math.abs(x + 7) < 4.3 && Math.abs(z - 19.9) < 1.3)) continue; add(x, z, srand() < 0.75 ? col : FLOWER_COLS[(srand() * FLOWER_COLS.length) | 0], tul); }
    }
    for (let i = 0; i < 180; i++) { const x = srange(-26, 26), z = srange(-20.5, 26); if (inside(x, z, 0.6) || placeOf(x, z) !== 'castle') continue; add(x, z, FLOWER_COLS[(srand() * FLOWER_COLS.length) | 0], srand() < 0.25); }
  });
  // grass tufts on the meadow and the land round the moat
  scatterGrass(world, (add) => {
    for (let i = 0; i < 1400; i++) { const x = srange(-13, 13), z = srange(16.8, 26); if ((Math.abs(x) < 1.1 && z < 19.8) || (Math.abs(x + 7) < 3.9 && Math.abs(z - 19.9) < 0.95)) continue; add(x, z); }
    for (let i = 0; i < 1100; i++) { const x = srange(-27, 27), z = srange(-21, 26); if (inside(x, z, 0.8) || (Math.abs(x) < 13 && z > 16) || placeOf(x, z) !== 'castle') continue; add(x, z); }
  });
  // lily pads
  for (let i = 0; i < 16; i++) {
    const a = srand() * TAU; const x = Math.cos(a) * 21, z = Math.sin(a) * 15.3 + (Math.sin(a) > 0 ? 0 : -0.3);
    if (Math.abs(x) < 3 && z > 12) continue;
    const pad = mesh(new THREE.CircleGeometry(0.4, 12, 0.3, TAU - 0.6), MAT.leaf, x, -0.47 + i * 0.003, z, world, { cast: false }); pad.rotation.x = -Math.PI / 2; pad.rotation.z = srand() * TAU;
    if (i % 3 === 0) mesh(G.sphLo, MAT.plain(0xffa6cf), x, -0.4, z, world, { cast: false }).scale.set(0.12, 0.08, 0.12);
  }
  // ducks: a mother and ducklings paddling around the moat
  const path = roundedRectPts(-21, -15.5, 21, 15.0, 3.2, 12).map(([x, z]) => V3(x, -0.5, z));
  const lens = [0]; for (let i = 1; i <= path.length; i++) lens.push(lens[i - 1] + path[i % path.length].distanceTo(path[i - 1]));
  const total = lens[lens.length - 1];
  const at = (s) => { s = ((s % total) + total) % total; let i = 1; while (lens[i] < s) i++; const t = (s - lens[i - 1]) / (lens[i] - lens[i - 1]); return path[i - 1].clone().lerp(path[i % path.length], t); };
  const mkDuck = (scale, body, s0) => {
    const d = new THREE.Group(); world.add(d); d.scale.setScalar(scale);
    const bm = toon(body);
    mesh(G.sph, bm, 0, 0.12, 0, d).scale.set(0.22, 0.16, 0.32);
    mesh(G.sph, bm, 0, 0.3, 0.2, d).scale.setScalar(0.12);
    mesh(G.coneLo, toon(0xff9a2a), 0, 0.29, 0.34, d).scale.set(0.05, 0.1, 0.05); d.children[2].rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) mesh(G.sphLo, toon(0x1a1030), sx * 0.07, 0.33, 0.28, d).scale.setScalar(0.022);
    mesh(G.coneLo, bm, 0, 0.17, -0.3, d).scale.set(0.08, 0.14, 0.08); d.children[5].rotation.x = -2.2;
    const rec = { d, s: s0, hop: 0 };
    DUCKS.push(rec);
    addProp(d, 'duck', () => { rec.hop = 1; AudioSys.quack(); FX.burst('splash', d.position.clone().add(V3(0, 0.3, 0)), 8); });
    return rec;
  };
  mkDuck(1.4, 0xffffff, 10); mkDuck(0.8, 0xffe066, 8.8); mkDuck(0.8, 0xffe066, 7.9); mkDuck(1.4, 0xffffff, total * 0.55);
  onTick((t, dt) => {
    for (const q of DUCKS) {
      q.s -= dt * 0.55;
      const p = at(q.s), nx = at(q.s - 0.3);
      q.hop = Math.max(0, q.hop - dt * 1.6);
      q.d.position.set(p.x, -0.52 + Math.sin(t * 3 + q.s) * 0.015 + Math.sin(q.hop * Math.PI) * 0.35, p.z);
      q.d.rotation.y = Math.atan2(nx.x - p.x, nx.z - p.z);
    }
  });
  // clouds drifting under and around the island
  const cloudMat = std({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, transparent: true, opacity: 0.95 });
  CLOUD_MAT.m = cloudMat;
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group(); const r = mulberry32(300 + i);
    for (let j = 0; j < 6; j++) mesh(G.sph, cloudMat, (r() - 0.5) * 3.4, (r() - 0.5) * 0.6, (r() - 0.5) * 1.6, c, { cast: false, receive: false }).scale.setScalar(0.8 + r() * 0.9);
    const high = i >= 6;
    c.position.set(-40 + i * 9.5, high ? 13 + r() * 3 : 10 + r() * 4, high ? -62 - r() * 4 : (i % 2 ? -64 : 40) + r() * 6);   // (the northern ones further out since version 58, and beyond the Royal Wing and the orchard since version 95)
    c.scale.setScalar(high ? 1.6 : 1.3);
    world.add(c); c.userData.keep = true;
    CLOUDS.push({ c, v: 0.35 + r() * 0.3 });
  }
  onTick((t, dt) => { for (const q of CLOUDS) { q.c.position.x += q.v * dt; if (q.c.position.x > 44) q.c.position.x = -44; } });
}
const CLOUDS = [], CLOUD_MAT = { m: null };

// ---------- room highlight overlays ----------
function buildOverlays() {
  for (const room of ROOM_IDS) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const grp = new THREE.Group(); world.add(grp); grp.userData.keep = true;
    if (PLACES[room] && PLACES[room].overlay) {
      PLACES[room].overlay(mat, grp);
    } else {
      const cells = [];
      for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const reg = REGIONS[grid[cid(r, c)]]; if (REGION_ROOM[reg] === room) cells.push([GX0 + c, GZ0 + r]); }
      const m = mesh(cellFloorGeo(cells, 0.05), mat, 0, 0, 0, grp, { cast: false, receive: false }); m.renderOrder = 3;
    }
    OVERLAYS[room] = { mat, k: 0 };
  }
}

function buildWorld() {
  buildGround(); buildFloors(); buildInnerWalls(); buildDoors();
  buildCurtain(); decorateCurtain(); buildWingWalls(); buildWing();   // (the Royal Wing, version 95)
  cornerTower(17.8, -12.3, TEX.shinglePink ? std({ map: TEX.shinglePink, roughness: 0.7 }) : MAT.roofBlue, 0x9a4ae0);   // the Secret Tower is up in this one cornerTower(17.8, 12.3, MAT.roofRed, 0x4d6fe0); cornerTower(-17.8, 12.3, MAT.roofBlue, 0xf3c653);
  buildGatehouse(); buildLibrary(); cornerTower(-17.8, -12.3, MAT.roofBlue, 0xf3c653);   // (the Library's corner gets a turret like the Secret Tower's: version 117)
  buildThroneRoom(); buildKitchen(); buildGallery(); buildBedroom(); buildCourtyard(); buildStable(); buildMeadow(); buildTeaTable(); buildOuterWall(); buildOutdoors(); buildBeyond(); buildStream(); buildHills(); buildWilds(); buildCountryside((x, z) => !insideOuter(x, z, 4) && placeOf(x, z) === 'castle' && nearWay(x, z) > 3 && nearStream(x, z) > 4 && !inWilds(x, z) && Math.hypot(x - 52, z - 70) > 36 && Math.abs(x) > 3.5); buildOrchard(); buildMeadowToys(); buildRoofs();
  for (const pl of PLACE_LIST) if (pl.build) pl.build();   // every other place: the dungeon, the Secret Tower, the ballroom...
  for (const pl of PLACE_LIST) if (pl.flatten && pl.group && pl.group !== world) flattenInto(pl.group);   // (a place built of many small plain-coloured pieces asks for them to be merged, version 48)
  SB.build(world);
  buildOverlays();
  finalizeSpots();
  // merge static geometry to keep draw calls low
  for (const k in SIDES) flattenInto(SIDES[k].deco);
  for (const f of FADERS) { flattenInto(f.root); const mats = new Set(), meshes = []; f.root.traverse((o) => { if (o.isMesh && o.material && o.material.transparent && !o.material.isShaderMaterial) { mats.add(o.material); meshes.push(o); } }); f.mats = [...mats]; f.meshes = meshes; for (const m of f.mats) { m.transparent = false; m.needsUpdate = true; } }
  for (const pr of PROPS) if (pr.root.isGroup) flattenInto(pr.root);
  for (const c of CLOUDS) flattenInto(c.c);
  flattenInto(world);
  for (const k in SIDES) SIDES[k].texK = keepTexScale(SIDES[k].group);
  for (const pl of PLACE_LIST) for (const w of pl.walls) w.texK = keepTexScale(w.group);
  for (const f of FADERS) f.texK = keepTexScale(f.root, f.roofMats || []);
}

// =====================================================================
//  CHARACTERS: procedural toy-line models, rigs and portraits
// =====================================================================
const OUTLINES = {};
function outlineMat(th) {
  const key = th.toFixed(4);
  if (OUTLINES[key]) return OUTLINES[key];
  const m = new THREE.MeshBasicMaterial({ color: 0x2a1c40, side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${th.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'outline' + key;
  OUTLINES[key] = m; return m;
}
const TMC = {};
const tm = (c, o) => { const k = c + '|' + (o ? JSON.stringify(o) : ''); return TMC[k] || (TMC[k] = toon(c, o || {})); };
function part(geo, mat, parent, x = 0, y = 0, z = 0, { ol = 0.02, cast = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = false; parent.add(m);
  if (ol) { const o = new THREE.Mesh(geo, outlineMat(ol)); o.castShadow = false; m.add(o); }
  return m;
}
const onSurface = (obj, dir, r) => { const d = dir.clone().normalize(); obj.position.copy(d.clone().multiplyScalar(r)); obj.quaternion.setFromUnitVectors(V3(0, 0, 1), d); return obj; };
function addEyes(head, r, cx, cy, cz, { color = 0x2a2150, spread = 0.36, y = -0.13, size = 1, lashes = false, lid = 0 } = {}) {
  const eyes = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); head.add(g);
    onSurface(g, V3(sx * spread, y, 1), r * 0.985); g.position.add(V3(cx, cy, cz));
    const e = part(G.sph, tm(color), g, 0, 0, 0, { ol: 0 }); e.scale.set(0.078 * size * r / 0.3, 0.1 * size * r / 0.3, 0.035);
    const hl = part(G.sphLo, tm(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), g, -sx * 0.018 * r / 0.3, 0.032 * r / 0.3, 0.025, { ol: 0 }); hl.scale.setScalar(0.024 * size * r / 0.3);
    if (lashes) { const l = part(boxGeo(0.07 * r / 0.3, 0.012, 0.012), tm(0x241634), g, sx * 0.05 * r / 0.3, 0.075 * r / 0.3, 0.02, { ol: 0 }); l.rotation.z = sx * 0.5; }
    if (lid) { const ld = part(G.sph, tm(lid), g, 0, 0.04 * r / 0.3, 0.012, { ol: 0 }); ld.scale.set(0.085 * size * r / 0.3, 0.06 * r / 0.3, 0.036); }
    eyes.push(g);
  }
  return eyes;
}
function addFace(head, r, cx, cy, cz, { mouth = 0x7a2f4a, cheeks = 0xff9fb8, smile = 1 } = {}) {
  const m = new THREE.Group(); head.add(m); onSurface(m, V3(0, -0.46, 1), r * 0.99); m.position.add(V3(cx, cy, cz));
  const sm = part(new THREE.TorusGeometry(0.045 * r / 0.3, 0.011 * r / 0.3, 6, 12, Math.PI), tm(mouth), m, 0, 0, 0, { ol: 0 }); sm.rotation.z = smile > 0 ? Math.PI : 0;
  for (const sx of [-1, 1]) { const c = new THREE.Group(); head.add(c); onSurface(c, V3(sx * 0.5, -0.36, 0.8), r * 0.965); c.position.add(V3(cx, cy, cz)); const ch = part(G.sphLo, tm(cheeks, { transparent: true, opacity: 0.7 }), c, 0, 0, 0, { ol: 0 }); ch.scale.set(0.06 * r / 0.3, 0.035 * r / 0.3, 0.02); }
  return m;
}
function arm(parent, x, y, sleeveMat, skinMat, { len = 0.24, r = 0.05, flare = 0, ol = 0.016 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g);
  if (flare) part(new THREE.CylinderGeometry(r, flare, len + 0.06, 12, 1, true), sleeveMat, g, 0, -len / 2 - 0.02, 0, { ol });
  else part(new THREE.CapsuleGeometry(r, len - 2 * r, 4, 10), sleeveMat, g, 0, -len / 2, 0, { ol });
  part(G.sph, sleeveMat, g, 0, 0, 0, { ol }).scale.setScalar(r * 1.5);
  const hand = part(G.sph, skinMat, g, 0, -len - 0.02, 0, { ol }); hand.scale.setScalar(r * 1.12);
  g.userData.hand = hand;
  return g;
}
function dressTex(draw) { return canvasTex(256, 256, draw, { repeat: false }); }
function flake(g, x, y, s, col = 'rgba(255,255,255,0.9)') {
  g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = s * 0.18; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s); g.moveTo(0, s * 0.55); g.lineTo(s * 0.28, s * 0.8); g.moveTo(0, s * 0.55); g.lineTo(-s * 0.28, s * 0.8); g.stroke(); }
  g.restore();
}
const CTEX = {
  isla: dressTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b7a6ff'); gr.addColorStop(1, '#6a8cff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(3); for (let i = 0; i < 22; i++) flake(g, r() * w, 60 + r() * (h - 70), 7 + r() * 7); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, h - 26, w, 26); }),
  noct: dressTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a2a72'); gr.addColorStop(0.6, '#2a1844'); gr.addColorStop(1, '#170d26'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(9); g.fillStyle = '#c99bff'; for (let i = 0; i < 26; i++) star5(g, r() * w, h * 0.55 + r() * h * 0.4, 3 + r() * 3, 1.3); g.fillStyle = '#b04ad8'; g.fillRect(0, h - 10, w, 10); }),
  iris: dressTex((g, w, h) => { const cols = ['#9b7bff', '#5ab8ff', '#6ee07a', '#ffe15a', '#ff9b4a', '#ff5a6e']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 6, w, h / 6 + 1); }); g.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 3, h); }),
  horn: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9ad3c'; g.lineWidth = 9; for (let i = -4; i < 10; i++) { g.beginPath(); g.moveTo(0, i * 22); g.lineTo(w, i * 22 + 34); g.stroke(); } }),
  wing: WING_TEX,   // (drawn in src/engine/dressup.js)
};
CTEX.horn.wrapS = CTEX.horn.wrapT = THREE.RepeatWrapping;

// ---------- Princess Tindra (ice; her id is still 'isla') ----------
function buildIsla() { return Models.has('isla') ? buildIslaModel() : buildIslaShapes(); }
function buildIslaModel() {
  const root = new THREE.Group(), model = ninModel('isla', 1.0); root.add(model); const get = (n) => model.getObjectByName(n);
  return { root, body: get('body'), head: get('head'), armL: get('arm_l'), armR: get('arm_r'), eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'),
    feet: [get('foot_l'), get('foot_r')], height: 1.58, species: 'h', props: { wand: get('wand') }, headC: V3(0, 0.28, 0), noOptimize: true };
}
function buildIslaShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = tm(0xffe2d6), dressM = toon(0xffffff, { map: CTEX.isla }), bodice = tm(0x7f9cff), fur = tm(0xffffff), hair = tm(0xb8cbff);
  const prof = [[0.001, 0.03], [0.44, 0.03], [0.45, 0.09], [0.4, 0.26], [0.31, 0.46], [0.21, 0.63], [0.17, 0.75]].map(([x, y]) => new THREE.Vector2(x, y));
  const dress = part(new THREE.LatheGeometry(prof, 30), dressM, body);
  part(new THREE.TorusGeometry(0.44, 0.05, 8, 30), fur, body, 0, 0.06, 0, { ol: 0.015 }).rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.15, 0.17, 0.22, 18), bodice, body, 0, 0.84, 0);
  part(new THREE.TorusGeometry(0.13, 0.05, 8, 20), fur, body, 0, 0.95, 0, { ol: 0.012 }).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, 0.98, 0); body.add(head);
  const HR = 0.3, hc = V3(0, 0.27, 0);
  part(new THREE.SphereGeometry(HR, 28, 20), skin, head, hc.x, hc.y, hc.z);
  const eyes = addEyes(head, HR, hc.x, hc.y, hc.z, { color: 0x3b3a8a, spread: 0.38, lashes: true });
  const mouth = addFace(head, HR, hc.x, hc.y, hc.z);
  // fluffy bob
  part(new THREE.SphereGeometry(0.325, 26, 16, 0, TAU, 0, Math.PI * 0.42), hair, head, 0, hc.y + 0.02, -0.02).scale.set(1.04, 1.0, 1.0);
  part(new THREE.SphereGeometry(0.335, 26, 16, Math.PI * 0.8, Math.PI * 1.4, Math.PI * 0.3, Math.PI * 0.45), hair, head, 0, hc.y + 0.02, -0.03);
  for (let i = 0; i < 5; i++) { const a = -0.55 + i * 0.275; part(G.sph, hair, head, Math.sin(a) * 0.25, hc.y + 0.19 - Math.abs(a) * 0.1, Math.cos(a) * 0.2, { ol: 0.012 }).scale.set(0.1, 0.07, 0.07); }
  for (const sx of [-1, 1]) part(G.sph, hair, head, sx * 0.29, hc.y - 0.1, -0.02, { ol: 0.012 }).scale.set(0.09, 0.14, 0.12);
  // ice-crystal tiara
  const ice = tm(0xcff0ff, { emissive: 0x7fd0ff, emissiveIntensity: 0.55 });
  for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.25; const c = part(new THREE.OctahedronGeometry(0.05), ice, head, Math.sin(a) * 0.21, hc.y + 0.3 + (i === 2 ? 0.05 : 0), Math.cos(a) * 0.1, { ol: 0.01 }); c.scale.y = i === 2 ? 2.4 : 1.6; }
  const armL = arm(body, 0.18, 0.9, bodice, skin), armR = arm(body, -0.18, 0.9, bodice, skin);
  // snowflake wand in the right hand
  const wand = new THREE.Group(); wand.position.copy(armR.userData.hand.position); armR.add(wand);
  part(G.cylLo, tm(0xe8f4ff), wand, 0, -0.02, 0.15, { ol: 0 }).scale.set(0.014, 0.3, 0.014); wand.children[0].rotation.x = Math.PI / 2 - 0.3;
  const wandStar = new THREE.Group(); wandStar.position.set(0, 0.03, 0.3); wand.add(wandStar);
  for (let i = 0; i < 3; i++) { const bar = part(boxGeo(0.018, 0.14, 0.018), ice, wandStar, 0, 0, 0, { ol: 0 }); bar.rotation.z = i * Math.PI / 3; }
  const feet = []; for (const sx of [-1, 1]) { const f = part(G.sph, tm(0x7f9cff), body, sx * 0.1, 0.03, 0.12, { ol: 0.012 }); f.scale.set(0.07, 0.05, 0.1); feet.push(f); }
  return { root, body, head, armL, armR, eyes, mouth, feet, height: 1.62, species: 'h', props: { wand: wandStar }, headC: hc };
}

// ---------- Nocturna, the night witch ----------
function buildNocturna() { return USE_MESHY && Models.has('nocturna_meshy') ? buildNocturnaMeshy() : Models.has('nocturna') ? buildNocturnaModel() : buildNocturnaShapes(); }
// Meshy's Nocturna (version 17): one skinned mesh on a Mixamo-style skeleton, with walking and running clips, driven
// by the shared Meshy driver (src/engine/meshy.js) like every Meshy character. Add ?classic to the address to see the
// old Blender Nocturna.
const USE_MESHY = !/[?&]classic\b/.test(location.search);
function buildNocturnaMeshy() {
  const R = meshyRig(Models.gltf.nocturna_meshy, { height: 2.05, armHang: -0.35, elbows: false, material: (map) => glossMat({ map, roughness: 0.62 }) });
  // the glowing orb on top of her moon staff, held in her left hand
  const s = R.scale, holder = R.attach('LeftHand', V3(0.47 * s, 1.42 * s, 0.02 * s));
  const orbGlow = new THREE.Sprite(glowMat(0xd06bff, 0.8)); orbGlow.scale.setScalar(0.5); holder.add(orbGlow);
  R.props.orbGlow = orbGlow; R.height = 2.1;
  return R;
}

function buildNocturnaModel() {
  const root = new THREE.Group(), model = ninModel('nocturna', 1.0); root.add(model); const get = (n) => model.getObjectByName(n);
  const orb = get('orb'), orbGlow = new THREE.Sprite(glowMat(0xd06bff, 0.8)); orbGlow.scale.setScalar(0.5); orb.add(orbGlow);
  for (const n of ['horn_tips']) { const t = get(n); if (t) t.traverse((o) => { if (o.isMesh) o.castShadow = false; }); }
  return { root, body: get('body'), head: get('head'), armL: get('arm_l'), armR: get('arm_r'), eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'),
    feet: [get('foot_l'), get('foot_r')], cape: get('cape'), height: 2.1, species: 'h', props: { staff: get('staff'), orb, orbGlow }, headC: V3(0, 0.2, 0), noOptimize: true };
}
function buildNocturnaShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = tm(0xe9def6), robe = toon(0xffffff, { map: CTEX.noct }), dark = tm(0x2b1a40), plum = tm(0x5b2c8a), magenta = tm(0xc254e6), horn = tm(0x1d1428);
  const prof = [[0.001, 0.03], [0.47, 0.03], [0.48, 0.07], [0.39, 0.3], [0.29, 0.6], [0.2, 0.88], [0.17, 0.97]].map(([x, y]) => new THREE.Vector2(x, y));
  part(new THREE.LatheGeometry(prof, 30), robe, body);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const c = part(G.coneLo, tm(0x2a1844), body, Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45, { ol: 0.01 }); c.scale.set(0.07, 0.14, 0.07); c.rotation.set(Math.sin(a) * 2.6, 0, -Math.cos(a) * 2.6); }
  part(new THREE.CylinderGeometry(0.14, 0.17, 0.24, 18), dark, body, 0, 1.06, 0);
  part(new THREE.TorusGeometry(0.15, 0.025, 6, 20), tm(0xb04ad8, { emissive: 0x6a1a8a, emissiveIntensity: 0.4 }), body, 0, 0.95, 0, { ol: 0 }).rotation.x = Math.PI / 2;
  // cape (outer dark, inner magenta)
  const capeG = new THREE.CylinderGeometry(0.2, 0.56, 1.1, 22, 1, true, Math.PI * 0.55, Math.PI * 1.35);
  const cape = new THREE.Group(); cape.position.set(0, 0.6, -0.04); body.add(cape);
  part(capeG, tm(0x241438), cape, 0, 0, 0, { ol: 0.015 });
  const capeIn = new THREE.Mesh(capeG, tm(0x9b3fc4, { side: THREE.BackSide })); cape.add(capeIn);
  // spiky high collar
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.62 + i * 0.19); const c = part(G.coneLo, i % 2 ? plum : dark, body, Math.cos(a) * 0.16, 1.32, Math.sin(a) * 0.16 - 0.03, { ol: 0.012 });
    c.scale.set(0.07, 0.42 - Math.abs(i - 2) * 0.06, 0.035); c.rotation.set(-Math.sin(a) * 0.5 - 0.25, 0, Math.cos(a) * 0.55);
  }
  const head = new THREE.Group(); head.position.set(0, 1.18, 0); body.add(head);
  const HR = 0.28, hc = V3(0, 0.25, 0);
  part(new THREE.SphereGeometry(HR, 28, 20), skin, head, hc.x, hc.y, hc.z);
  const eyes = addEyes(head, HR, hc.x, hc.y, hc.z, { color: 0x3a1a5a, spread: 0.38, lashes: true, lid: 0x7b4aa8 });
  const mouth = addFace(head, HR, hc.x, hc.y, hc.z, { mouth: 0x6a1f5a, cheeks: 0xd9a0e8 });
  for (const sx of [-1, 1]) { const brow = new THREE.Group(); head.add(brow); onSurface(brow, V3(sx * 0.36, 0.1, 1), HR * 1.0); brow.position.add(hc); const bb = part(boxGeo(0.1, 0.018, 0.012), tm(0x2a1a3a), brow, 0, 0, 0, { ol: 0 }); bb.rotation.z = -sx * 0.35; }
  // wrap headdress + curling horns
  part(new THREE.SphereGeometry(0.3, 26, 16, 0, TAU, 0, Math.PI * 0.4), dark, head, 0, hc.y + 0.02, -0.02);
  part(new THREE.SphereGeometry(0.31, 26, 16, Math.PI * 0.8, Math.PI * 1.4, Math.PI * 0.3, Math.PI * 0.45), dark, head, 0, hc.y, -0.02);
  const peak = part(G.coneLo, dark, head, 0, hc.y + 0.2, 0.2, { ol: 0.01 }); peak.scale.set(0.05, 0.12, 0.03); peak.rotation.x = Math.PI + 0.5;
  const tips = [];
  for (const sx of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([V3(sx * 0.17, hc.y + 0.16, 0.02), V3(sx * 0.3, hc.y + 0.38, -0.06), V3(sx * 0.3, hc.y + 0.62, -0.2), V3(sx * 0.2, hc.y + 0.8, -0.36), V3(sx * 0.1, hc.y + 0.86, -0.46)]);
    part(taperTube(curve, 24, 10, 0.075, 0.012), horn, head, 0, 0, 0, { ol: 0.012 });
    const tp = curve.getPointAt(1); const st = new THREE.Sprite(glowMat(0xd98bff, 0.9)); st.position.copy(tp); st.scale.setScalar(0.22); head.add(st); tips.push(st);
  }
  const armL = arm(body, 0.18, 1.1, dark, skin, { len: 0.3, r: 0.045, flare: 0.13 });
  const armR = arm(body, -0.18, 1.1, dark, skin, { len: 0.3, r: 0.045, flare: 0.13 });
  // crescent-moon staff
  const staff = new THREE.Group(); armR.add(staff); staff.position.set(0, -0.33, 0.06);
  part(G.cylLo, tm(0x3a2230), staff, 0, 0.2, 0, { ol: 0.01 }).scale.set(0.022, 1.7, 0.022);
  const moon = part(new THREE.TorusGeometry(0.13, 0.03, 8, 20, Math.PI * 1.3), tm(0xd8c2ff, { emissive: 0x8b5cff, emissiveIntensity: 0.35 }), staff, 0, 1.12, 0, { ol: 0.01 }); moon.rotation.z = -Math.PI * 0.15;
  const orb = part(new THREE.SphereGeometry(0.07, 14, 10), tm(0xf2a8ff, { emissive: 0xc04dff, emissiveIntensity: 1.0 }), staff, 0, 1.1, 0, { ol: 0 });
  const orbGlow = new THREE.Sprite(glowMat(0xd06bff, 0.8)); orbGlow.position.set(0, 1.1, 0); orbGlow.scale.setScalar(0.5); staff.add(orbGlow);
  const feet = []; for (const sx of [-1, 1]) { const f = part(G.coneLo, tm(0x1d1428), body, sx * 0.1, 0.04, 0.14, { ol: 0.01 }); f.scale.set(0.06, 0.16, 0.06); f.rotation.x = Math.PI / 2; feet.push(f); }
  return { root, body, head, armL, armR, eyes, mouth, feet, cape, height: 2.05, species: 'h', props: { staff, orb, orbGlow, tips }, headC: hc };
}

// ---------- Mochi the capybara (wears a clementine) ----------
function buildMochi() { return STORYBOOK && Models.has('storybook/mochi') ? buildMochiStory() : Models.has('mochi') ? buildMochiModel() : buildMochiShapes(); }
// The storybook Mochi (version 53): the Meshy capybara from his design picture, clementine hat and all, rigged with the
// game's four-legged skeleton by tools/models/rig_quad_meshy.py (no mane: --hair-sat 0.99). His dragon form is still the
// Blender model (tools/models/build_dragon.py), swapped in by setDragon the same way.
function buildMochiStory() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const model = cloneSkinned(Models.gltf['storybook/mochi'].scene); body.add(model);
  const bone = (n) => { let b = null; model.traverse((o) => { if (!b && o.name === n) b = o; }); return b; };
  model.traverse((o) => { if (o.isSkinnedMesh) { o.material = storyMat(o.material.map); o.frustumCulled = false; o.castShadow = true; } });
  const rig = { root, model, body, head: bone('head'), eyes: [], mouth: null, legs: [0, 1, 2, 3].map((i) => bone('leg_' + i)), tail: null,
    height: 1.0, species: 'q', props: { hat: bone('horn_tip') }, headC: V3(0, 0.2, 0), noOptimize: true };   // (the hat's wobble turns the empty at its top: it is part of his head)
  if (Models.has('mochi_dragon')) {
    const dm = ninModel('mochi_dragon', 1.0); dm.visible = false; root.add(dm);
    dm.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    const g = (n) => dm.getObjectByName(n);
    rig.dragon = { root, model: dm, body: g('body'), head: g('head'), eyes: [g('eye_l'), g('eye_r')], mouth: g('mouth'), legs: [0, 1, 2, 3].map((i) => g('leg_' + i)),
      height: 1.55, species: 'q', props: { hat: g('hat') }, wings: [g('wing_l'), g('wing_r')], tail: g('tail'), isDragon: true, noOptimize: true };
  }
  return rig;
}
// an outline shell for a mesh from a model file (skinned meshes share the skeleton so the shell bends too)
function addOutline(m, th) {
  const o = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, outlineMat(th)) : new THREE.Mesh(m.geometry, outlineMat(th));
  if (m.isSkinnedMesh) { o.bind(m.skeleton, m.bindMatrix); o.bindMode = m.bindMode; }
  o.castShadow = false; o.frustumCulled = false; m.add(o); return o;
}
let MOCHI_MATS = null;
function buildMochiModel() {
  // one smooth skinned body; its bones are named to match the rig the animation code drives
  MOCHI_MATS = MOCHI_MATS || { fur: glossMat({ vertexColors: true, roughness: 0.55 }), eye: glossMat({ color: 0x1c120e, roughness: 0.2 }), eye_shine: new THREE.MeshBasicMaterial({ color: 0xffffff }), nose: glossMat({ color: 0x3a2418 }), hat_orange: glossMat({ color: 0xff8a1f, roughness: 0.4 }), leaf: glossMat({ color: 0x4fae4a }), stem: glossMat({ color: 0x5a7a2a }) };
  const root = new THREE.Group(), model = Models.clone('mochi'); root.add(model);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material = MOCHI_MATS[o.material.name] || o.material;
    o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
  });
  const get = (n) => model.getObjectByName(n);
  const rig = { root, model, body: get('body'), head: get('head'), eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'), legs: [0, 1, 2, 3].map((i) => get('leg_' + i)),
    height: 1.0, species: 'q', props: { hat: get('hat') }, sleepyEyes: true, noOptimize: true };
  // his dragon form (tools/models/build_dragon.py): same bone names, hidden until he and Queen Julia share the throne room at evening
  if (Models.has('mochi_dragon')) {
    const dm = ninModel('mochi_dragon', 1.0); dm.visible = false; root.add(dm);
    dm.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    const g = (n) => dm.getObjectByName(n);
    rig.dragon = { root, model: dm, body: g('body'), head: g('head'), eyes: [g('eye_l'), g('eye_r')], mouth: g('mouth'), legs: [0, 1, 2, 3].map((i) => g('leg_' + i)),
      height: 1.55, species: 'q', props: { hat: g('hat') }, wings: [g('wing_l'), g('wing_r')], tail: g('tail'), isDragon: true, noOptimize: true };
  }
  return rig;
}
function buildMochiShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = tm(0xa9754c), furLight = tm(0xc79467), furDark = tm(0x7a5236), nose = tm(0x5a3a28);
  part(G.sph, fur, body, 0, 0.42, -0.02, { ol: 0.02 }).scale.set(0.37, 0.33, 0.5);
  part(G.sph, furLight, body, 0, 0.33, 0.02, { ol: 0 }).scale.set(0.3, 0.24, 0.42);
  const head = new THREE.Group(); head.position.set(0, 0.56, 0.34); body.add(head);
  const skull = part(new THREE.CapsuleGeometry(0.19, 0.2, 8, 16), fur, head, 0, 0.02, 0.14, { ol: 0.018 }); skull.rotation.x = Math.PI / 2 - 0.12; skull.scale.set(1.05, 1, 0.95);
  part(G.sph, furDark, head, 0, -0.02, 0.37, { ol: 0.012 }).scale.set(0.16, 0.13, 0.07);
  for (const sx of [-1, 1]) part(G.sphLo, tm(0x2a1a14), head, sx * 0.05, 0.01, 0.43, { ol: 0 }).scale.set(0.022, 0.03, 0.012);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); head.add(g); g.position.set(sx * 0.17, 0.12, 0.12); g.rotation.y = sx * 1.0;
    const e = part(G.sph, tm(0x1c120e), g, 0, 0, 0, { ol: 0 }); e.scale.set(0.035, 0.032, 0.02);
    part(G.sph, fur, g, 0, 0.024, 0.005, { ol: 0 }).scale.set(0.045, 0.022, 0.025);
    part(G.sphLo, tm(0xffffff), g, -0.01, 0.006, 0.016, { ol: 0 }).scale.setScalar(0.008);
    eyes.push(g);
  }
  for (const sx of [-1, 1]) part(G.sph, furDark, head, sx * 0.13, 0.2, -0.04, { ol: 0.012 }).scale.set(0.05, 0.045, 0.035);
  const mouth = part(new THREE.TorusGeometry(0.03, 0.007, 6, 10, Math.PI), tm(0x3a2418), head, 0, -0.1, 0.36, { ol: 0 }); mouth.rotation.z = Math.PI;
  // the clementine hat
  const hat = new THREE.Group(); hat.position.set(0, 0.26, 0.04); head.add(hat);
  part(new THREE.SphereGeometry(0.105, 18, 14), tm(0xff8a1f), hat, 0, 0, 0, { ol: 0.012 }).scale.y = 0.85;
  part(G.cylLo, tm(0x5a7a2a), hat, 0, 0.1, 0, { ol: 0 }).scale.set(0.012, 0.04, 0.012);
  const leaf = part(G.sph, tm(0x4fae4a), hat, 0.05, 0.1, 0, { ol: 0.008 }); leaf.scale.set(0.07, 0.012, 0.035); leaf.rotation.z = 0.35;
  const legs = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const g = new THREE.Group(); g.position.set(sx * 0.2, 0.24, sz * 0.27); body.add(g);
    part(G.cylLo, furDark, g, 0, -0.1, 0, { ol: 0.012 }).scale.set(0.075, 0.22, 0.075);
    part(G.sph, furDark, g, 0, -0.21, 0.03, { ol: 0.01 }).scale.set(0.075, 0.04, 0.1);
    legs.push(g);
  }
  return { root, body, head, eyes, mouth, legs, height: 1.0, species: 'q', props: { hat }, sleepyEyes: true };
}

// ---------- Stardust the unicorn ----------
function buildStardust() { return STORYBOOK && Models.has('storybook/stardust') ? buildStardustStory() : Models.has('stardust') ? buildStardustModel() : buildStardustShapes(); }
// The storybook Stardust (version 44): the Meshy model from her design picture, which Meshy could not rig (it rigs only
// people), with the game's four-legged skeleton put on it by tools/models/rig_quad_meshy.py. animQuad turns her head,
// leg and tail bones; the body group above the model sits at the ground, as the figurine's does, so it can move her.
function buildStardustStory() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const model = cloneSkinned(Models.gltf['storybook/stardust'].scene); body.add(model);
  const bone = (n) => { let b = null; model.traverse((o) => { if (!b && o.name === n) b = o; }); return b; };
  model.traverse((o) => { if (o.isSkinnedMesh) { o.material = storyMat(o.material.map); o.frustumCulled = false; o.castShadow = true; } });
  const hornM = { emissiveIntensity: 0 };   // (her horn is in her texture; the glow sprite does the shining)
  const hornGlow = new THREE.Sprite(glowMat(0xffd76a, 0)); hornGlow.scale.setScalar(0.6); bone('horn_tip').add(hornGlow);
  return { root, body, head: bone('head'), eyes: [], mouth: null, legs: [0, 1, 2, 3].map((i) => bone('leg_' + i)), tail: bone('tail'),
    height: 1.75, species: 'q', props: { hornGlow, hornM }, headC: V3(0, 0.33, 0), noOptimize: true };
}
function buildStardustModel() {
  const root = new THREE.Group(), model = ninModel('stardust', 1.0); root.add(model); const get = (n) => model.getObjectByName(n);
  const hornM = glossMat({ color: 0xffe28a, roughness: 0.35, emissive: 0xffb830, emissiveIntensity: 0.25 });
  model.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material.name === 'horn') o.material = hornM; } });
  const hornGlow = new THREE.Sprite(glowMat(0xffd76a, 0)); hornGlow.scale.setScalar(0.6); get('horn_tip').add(hornGlow);
  return { root, body: get('body'), head: get('head'), eyes: [get('eye_l'), get('eye_r')], mouth: null, legs: [0, 1, 2, 3].map((i) => get('leg_' + i)),
    tail: get('tail'), height: 1.75, species: 'q', props: { horn: get('horn'), hornGlow, hornM, mane: get('mane') }, headC: V3(0, 0.33, 0), noOptimize: true };
}
function buildStardustShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const coat = tm(0xfdf8ff), muzzle = tm(0xffe6f0), hoof = tm(0xf2c14e, { emissive: 0x5a3a00, emissiveIntensity: 0.3 });
  const torso = part(new THREE.CapsuleGeometry(0.27, 0.42, 8, 18), coat, body, 0, 0.78, -0.02); torso.rotation.x = Math.PI / 2;
  const neck = part(new THREE.CapsuleGeometry(0.14, 0.3, 6, 14), coat, body, 0, 1.03, 0.3); neck.rotation.x = 0.55;
  const head = new THREE.Group(); head.position.set(0, 1.26, 0.43); body.add(head);
  part(G.sph, coat, head, 0, 0.05, 0.02, { ol: 0.018 }).scale.set(0.19, 0.19, 0.24);
  part(G.sph, muzzle, head, 0, -0.04, 0.2, { ol: 0.016 }).scale.set(0.14, 0.12, 0.15);
  for (const sx of [-1, 1]) part(G.sphLo, tm(0xd07a9a), head, sx * 0.05, -0.02, 0.34, { ol: 0 }).scale.set(0.018, 0.012, 0.01);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); head.add(g); g.position.set(sx * 0.13, 0.09, 0.1); g.rotation.y = sx * 0.75;
    part(G.sph, tm(0x3a1f5c), g, 0, 0, 0, { ol: 0 }).scale.set(0.05, 0.062, 0.025);
    part(G.sphLo, tm(0xffffff), g, -sx * 0.012, 0.022, 0.02, { ol: 0 }).scale.setScalar(0.015);
    const l = part(boxGeo(0.05, 0.01, 0.01), tm(0x241634), g, sx * 0.03, 0.055, 0.01, { ol: 0 }); l.rotation.z = sx * 0.6;
    eyes.push(g);
  }
  for (const sx of [-1, 1]) { const c = part(G.sphLo, tm(0xffb3c9, { transparent: true, opacity: 0.7 }), head, sx * 0.12, -0.02, 0.18, { ol: 0 }); c.scale.set(0.035, 0.022, 0.02); }
  const mouth = part(new THREE.TorusGeometry(0.03, 0.007, 6, 10, Math.PI), tm(0x9a4a6a), head, 0, -0.1, 0.32, { ol: 0 }); mouth.rotation.z = Math.PI;
  for (const sx of [-1, 1]) { const e = part(G.coneLo, coat, head, sx * 0.1, 0.24, -0.06, { ol: 0.012 }); e.scale.set(0.05, 0.13, 0.04); e.rotation.z = -sx * 0.25; }
  const hornM = toon(0xffffff, { map: CTEX.horn, emissive: 0xffb830, emissiveIntensity: 0.25 });
  const horn = part(new THREE.ConeGeometry(0.05, 0.38, 14), hornM, head, 0, 0.33, 0.1, { ol: 0.01 }); horn.rotation.x = 0.35;
  const hornGlow = new THREE.Sprite(glowMat(0xffd76a, 0)); hornGlow.position.set(0, 0.45, 0.16); hornGlow.scale.setScalar(0.6); head.add(hornGlow);
  // rainbow mane and tail
  const rainbow = [0xff7a9a, 0xffa86b, 0xffe070, 0x8fe39a, 0x7ec8ff, 0xb59bff];
  part(G.sph, tm(rainbow[0]), head, 0, 0.2, 0.1, { ol: 0.01 }).scale.set(0.08, 0.06, 0.1);
  const mane = [];
  for (let i = 0; i < 7; i++) { const t = i / 6; const m = part(G.sph, tm(rainbow[i % 6]), body, 0, lerp(1.34, 0.95, t), lerp(0.36, 0.1, t) - 0.05, { ol: 0.01 }); m.scale.set(0.07, 0.09, 0.09); mane.push(m); }
  const tail = new THREE.Group(); tail.position.set(0, 0.86, -0.46); body.add(tail);
  for (let i = 0; i < 6; i++) { const t = i / 5; const s = part(G.sph, tm(rainbow[i]), tail, 0, -Math.sin(t * 1.4) * 0.35, -Math.sin(t * 1.2) * 0.22, { ol: 0.01 }); s.scale.set(0.08 - t * 0.02, 0.1, 0.08 - t * 0.02); }
  for (const sx of [-1, 1]) { const st = part(new THREE.CircleGeometry(0.06, 5), tm(0xffd35c, { emissive: 0x6a4a00, emissiveIntensity: 0.3 }), body, sx * 0.275, 0.84, -0.18, { ol: 0 }); st.rotation.y = sx * Math.PI / 2; }
  const legs = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const g = new THREE.Group(); g.position.set(sx * 0.14, 0.62, sz * 0.26); body.add(g);
    part(new THREE.CapsuleGeometry(0.055, 0.44, 4, 10), coat, g, 0, -0.28, 0, { ol: 0.012 });
    part(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 10), hoof, g, 0, -0.58, 0, { ol: 0.01 });
    legs.push(g);
  }
  return { root, body, head, eyes, mouth, legs, tail, height: 1.75, species: 'q', props: { horn, hornGlow, hornM, mane } };
}

// ---------- Iris the rainbow fairy ----------
function buildIris() { return Models.has('iris') ? buildIrisModel() : buildIrisShapes(); }
function buildIrisModel() {
  const root = new THREE.Group(), model = ninModel('iris', 0.5); root.add(model); const get = (n) => model.getObjectByName(n);
  const wing = new THREE.MeshBasicMaterial({ map: CTEX.wing, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, opacity: 0.92 });
  const wings = [];
  for (const [sx, node] of [[1, get('wing_l')], [-1, get('wing_r')]]) for (const up of [1, 0]) {
    const pv = new THREE.Group(); node.add(pv);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(up ? 0.62 : 0.46, up ? 0.95 : 0.7), wing);
    w.position.set(sx * (up ? 0.3 : 0.22), up ? 0.36 : -0.12, 0); w.scale.x = -sx; w.rotation.z = sx * (up ? -0.35 : 0.9);
    pv.add(w); pv.userData.sx = sx; wings.push(pv);
  }
  const ws = new THREE.Sprite(glowMat(0xfff2a0, 0.95)); ws.scale.setScalar(0.2); get('wand_tip').add(ws);
  return { root, body: get('body'), head: get('head'), armL: get('arm_l'), armR: get('arm_r'), eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'),
    feet: [get('foot_l'), get('foot_r')], wings, height: 1.2, species: 'f', props: { wandGlow: ws }, headC: V3(0, 0.28, 0), bodyScale: 0.5, noOptimize: true };
}
function buildIrisShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(0.5);
  const OL = 0.04;
  const skin = tm(0xffdcc8), dressM = toon(0xffffff, { map: CTEX.iris }), hair = tm(0xff7fa8);
  const prof = [[0.001, 0.12], [0.42, 0.12], [0.4, 0.3], [0.3, 0.5], [0.2, 0.66], [0.16, 0.76]].map(([x, y]) => new THREE.Vector2(x, y));
  part(new THREE.LatheGeometry(prof, 24), dressM, body, 0, 0, 0, { ol: OL });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const p = part(G.sph, tm([0xff5a6e, 0xff9b4a, 0xffe15a, 0x6ee07a, 0x5ab8ff, 0x9b7bff, 0xff7ac8, 0x6ee07a][i]), body, Math.cos(a) * 0.36, 0.1, Math.sin(a) * 0.36, { ol: OL * 0.6 }); p.scale.set(0.13, 0.07, 0.13); }
  part(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 16), tm(0xffe15a), body, 0, 0.84, 0, { ol: OL });
  const head = new THREE.Group(); head.position.set(0, 0.95, 0); body.add(head);
  const HR = 0.32, hc = V3(0, 0.28, 0);
  part(new THREE.SphereGeometry(HR, 26, 18), skin, head, hc.x, hc.y, hc.z, { ol: OL });
  const eyes = addEyes(head, HR, hc.x, hc.y, hc.z, { color: 0x2a6a4a, spread: 0.36, size: 1.15, lashes: true });
  const mouth = addFace(head, HR, hc.x, hc.y, hc.z, { cheeks: 0xff8fb0 });
  part(new THREE.SphereGeometry(0.34, 24, 14, 0, TAU, 0, Math.PI * 0.42), hair, head, 0, hc.y + 0.03, -0.03, { ol: OL });
  part(new THREE.SphereGeometry(0.35, 24, 14, Math.PI * 0.85, Math.PI * 1.3, Math.PI * 0.4, Math.PI * 0.3), hair, head, 0, hc.y, -0.03, { ol: OL });
  for (const sx of [-1, 1]) part(G.sph, hair, head, sx * 0.34, hc.y + 0.12, -0.05, { ol: OL }).scale.setScalar(0.15);
  const crownCols = [0xff5a6e, 0xffe15a, 0x5ab8ff, 0x6ee07a, 0xb59bff];
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; part(G.sph, tm(crownCols[i]), head, Math.sin(a) * 0.28, hc.y + 0.27, Math.cos(a) * 0.12, { ol: OL * 0.5 }).scale.setScalar(0.065); }
  const armL = arm(body, 0.17, 0.88, tm(0xffe15a), skin, { ol: OL }), armR = arm(body, -0.17, 0.88, tm(0xffe15a), skin, { ol: OL });
  const wing = new THREE.MeshBasicMaterial({ map: CTEX.wing, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, opacity: 0.92 });
  const wings = [];
  for (const sx of [-1, 1]) for (const up of [1, 0]) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.06, 0.82, -0.12); body.add(pv);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(up ? 0.62 : 0.46, up ? 0.95 : 0.7), wing);
    w.position.set(sx * (up ? 0.3 : 0.22), up ? 0.36 : -0.12, 0); w.scale.x = -sx; w.rotation.z = sx * (up ? -0.35 : 0.9);
    pv.add(w); pv.userData.sx = sx; wings.push(pv);
  }
  const feet = []; for (const sx of [-1, 1]) { const f = part(G.sph, tm(0xff7ac8), body, sx * 0.09, 0.08, 0.05, { ol: OL * 0.6 }); f.scale.set(0.06, 0.05, 0.09); feet.push(f); }
  const wand = new THREE.Group(); wand.position.copy(armR.userData.hand.position); armR.add(wand);
  part(G.cylLo, tm(0xffffff), wand, 0, 0, 0.12, { ol: 0 }).scale.set(0.018, 0.24, 0.018); wand.children[0].rotation.x = Math.PI / 2;
  const ws = new THREE.Sprite(glowMat(0xfff2a0, 0.95)); ws.position.set(0, 0, 0.26); ws.scale.setScalar(0.2); wand.add(ws);
  return { root, body, head, armL, armR, eyes, mouth, feet, wings, height: 1.2, species: 'f', props: { wandGlow: ws } };
}
// ---------- Julia, the queen bee (rainbow sequined gown, long black hair) ----------
CTEX.julia = dressTex((g, w, h) => {
  const cols = ['#e0182c', '#ff6a14', '#ffbe1a', '#2fae4a', '#1e6fdc', '#6a34d0', '#e0359a'];
  g.save(); g.translate(w / 2, h / 2); g.rotate(-0.5); for (let i = -14; i < 14; i++) { g.fillStyle = cols[((i % 7) + 7) % 7]; g.fillRect(i * 30, -h, 31, h * 2); } g.restore();
  const r = mulberry32(41); for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,245,215,0.5)' : 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 1.6, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 6; for (let x = -40; x < w; x += 46) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 30, h * 0.5, x + 8, h); g.stroke(); }
});
function buildJulia() { return STORYBOOK && Models.has(JULIA_GOWNS[JULIA_HOME]) ? buildJuliaStory() : Models.has('julia') ? buildJuliaModel() : buildJuliaShapes(); }
// Queen Julia from Blender (tools/models/build_julia.py); her golden microphone shows while she sings
function buildJuliaModel() {
  const root = new THREE.Group(), model = ninModel('julia', 1.0); root.add(model);
  const get = (n) => model.getObjectByName(n), mic = get('mic'); mic.visible = false;
  const rig = { root, body: get('body'), head: get('head'), armL: get('arm_l'), armR: get('arm_r'), eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'),
    feet: [get('foot_l'), get('foot_r')], height: 2.0, species: 'h', props: { mic }, headC: V3(0, 0.18, 0), noOptimize: true, sitSink: 0.62 };   // her long gown sinks into the seat
  // her dresses: her own rainbow gown (JULIA_HOME), or one of Clementine's four borrowed from the wardrobe, painted onto
  // her mermaid gown and sleeves (meshes "gown_dress", "armskin_l", "armskin_r"; hands below the bangles keep their skin)
  const parts = ['gown_dress', 'armskin_l', 'armskin_r'].map(get).filter((m) => m && m.isMesh && m.geometry.attributes.color);
  if (parts.length) {
    for (const m of parts) { m.geometry = m.geometry.clone(); m.userData.home = m.geometry.attributes.color.array.slice(); m.userData.sleeve = m.name !== 'gown_dress'; m.userData.cache = {}; }
    rig.outfit = JULIA_HOME; rig.homeOutfit = JULIA_HOME;
    rig.setOutfit = (k) => {
      rig.outfit = k;
      for (const m of parts) {
        const col = m.geometry.attributes.color, pos = m.geometry.attributes.position;
        if (k === JULIA_HOME) col.array.set(m.userData.home);
        else {
          if (!m.userData.cache[k]) {   // paint once, then reuse
            col.array.set(m.userData.home);
            for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (m.userData.sleeve && y < 0.946) continue; const c = juliaDress(k, pos.getX(i), y, pos.getZ(i)); col.setXYZ(i, c.r, c.g, c.b); }
            m.userData.cache[k] = col.array.slice();
          }
          col.array.set(m.userData.cache[k]);
        }
        col.needsUpdate = true;
      }
    };
  }
  return rig;
}
// Clementine's four gowns (sunrise gold with black lace, crimson with black thorn vines and roses, violet with gold
// stars, black with glowing green swirls) painted at a point on Julia's gown; 4 is her own rainbow gown
const JULIA_HOME = 4;
function juliaDress(k, x, y, z) {
  const th = Math.atan2(x, z), t = clamp(1 - y / 1.27, 0, 1);   // 0 at the neckline, 1 at the hem
  let h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; h -= Math.floor(h);   // fixed per point, like a sequin
  const grad = (stops) => { const n = stops.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f); return new THREE.Color(stops[i]).lerp(new THREE.Color(stops[i + 1]), f - i); };
  let c;
  if (k === 0) {
    c = grad([0xffe58a, 0xf2b83a, 0xd88f22]);
    if (y < 0.13 + 0.03 * Math.abs(Math.sin(th * 12))) c = new THREE.Color(h > 0.8 ? 0xf2b83a : 0x241624);   // black lace hem
    else if (Math.abs(((y * 9) % 1) - 0.5) < 0.05) c.lerp(new THREE.Color(0xa05a14), 0.35);                  // scalloped rows
  } else if (k === 1) {
    c = grad([0xe8385a, 0xb0183a, 0x7a0c26]);
    if (Math.abs(Math.sin(th * 5 + y * 9 + Math.sin(y * 21) * 0.4)) < 0.11 && y < 1.0) c = new THREE.Color(0x1c0f16);   // thorn vines
    else if (h > 0.985) c = new THREE.Color(0xff9ab0);                                                                   // roses
  } else if (k === 2) {
    c = grad([0x8a5ad8, 0x4a2a9a, 0x221450]);
    if (h > 0.93 || y < 0.06) c = new THREE.Color(0xffd96a);   // gold stars and hem
  } else {
    c = grad([0x3a1a4e, 0x1c0e28, 0x0c0814]);
    if (y < 0.08) c = new THREE.Color(0x5aff9a);
    else if (Math.abs(Math.sin(th * 7 - y * 11)) < 0.07 && y < 0.9) c = new THREE.Color(Math.sin(th * 3) > 0 ? 0x5aff9a : 0xa05aff);   // glowing swirls
  }
  return c.multiplyScalar(0.9 + h * 0.18);
}
function buildJuliaShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = tm(0xf1cdb0), gown = toon(0xffffff, { map: CTEX.julia }), red = tm(0xd8172f), redDark = tm(0x8e0c22), hair = tm(0x17121c), gold = tm(0xf2c14e, { emissive: 0x5a3a00, emissiveIntensity: 0.35 });
  // mermaid gown: fitted through the hips, flaring at the hem
  const prof = [[0.001, 0.03], [0.5, 0.03], [0.5, 0.08], [0.37, 0.2], [0.21, 0.42], [0.19, 0.62], [0.2, 0.8], [0.17, 0.96]].map(([x, y]) => new THREE.Vector2(x, y));
  part(new THREE.LatheGeometry(prof, 32), gown, body);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; const f = part(G.sph, redDark, body, Math.cos(a) * 0.46, 0.07, Math.sin(a) * 0.46, { ol: 0.01 }); f.scale.set(0.09, 0.05, 0.09); }
  part(new THREE.CylinderGeometry(0.14, 0.17, 0.24, 18), red, body, 0, 1.06, 0);
  part(new THREE.TorusGeometry(0.155, 0.02, 6, 20), redDark, body, 0, 1.17, 0, { ol: 0 }).rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), skin, body, 0, 1.22, 0, { ol: 0.01 });
  // the queen-bee brooch at her waist
  const bee = new THREE.Group(); bee.position.set(0, 0.97, 0.18); body.add(bee);
  part(G.sph, gold, bee, 0, 0, 0, { ol: 0.006 }).scale.set(0.045, 0.035, 0.03);
  for (const x of [-0.012, 0.014]) part(boxGeo(0.01, 0.07, 0.066), tm(0x1a1420), bee, x, 0, 0, { ol: 0 });
  for (const sx of [-1, 1]) part(G.sphLo, tm(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), bee, sx * 0.02, 0.035, -0.005, { ol: 0 }).scale.set(0.022, 0.03, 0.01);
  const head = new THREE.Group(); head.position.set(0, 1.2, 0); body.add(head);
  const HR = 0.28, hc = V3(0, 0.25, 0);
  // long straight black hair behind the head (drawn first so the face sits in front)
  const back = part(new THREE.CapsuleGeometry(0.2, 0.62, 6, 18), hair, head, 0, hc.y - 0.3, -0.12, { ol: 0.014 }); back.scale.set(1.45, 1, 0.62);
  part(new THREE.SphereGeometry(HR, 28, 20), skin, head, hc.x, hc.y, hc.z);
  const eyes = addEyes(head, HR, hc.x, hc.y, hc.z, { color: 0x2a1a14, spread: 0.38, lashes: true });
  const mouth = addFace(head, HR, hc.x, hc.y, hc.z, { mouth: 0xc8102e, cheeks: 0xf2a0a0 });
  for (const sx of [-1, 1]) { const brow = new THREE.Group(); head.add(brow); onSurface(brow, V3(sx * 0.36, 0.12, 1), HR); brow.position.add(hc); const bb = part(boxGeo(0.1, 0.018, 0.012), hair, brow, 0, 0, 0, { ol: 0 }); bb.rotation.z = -sx * 0.22; }
  part(new THREE.SphereGeometry(0.3, 26, 16, 0, TAU, 0, Math.PI * 0.44), hair, head, 0, hc.y + 0.01, -0.01);
  part(new THREE.SphereGeometry(0.31, 26, 16, Math.PI * 0.75, Math.PI * 1.5, Math.PI * 0.3, Math.PI * 0.5), hair, head, 0, hc.y, -0.02);
  // side-swept fringe and long locks framing the face
  const fringe = part(G.sph, hair, head, -0.08, hc.y + 0.2, 0.2, { ol: 0.01 }); fringe.scale.set(0.2, 0.08, 0.1); fringe.rotation.z = -0.35;
  for (const sx of [-1, 1]) { const lock = part(new THREE.CapsuleGeometry(0.06, 0.5, 4, 10), hair, head, sx * 0.26, hc.y - 0.3, 0.02, { ol: 0.01 }); lock.rotation.z = sx * 0.06; }
  for (const sx of [-1, 1]) { const hoop = part(new THREE.TorusGeometry(0.035, 0.008, 6, 14), gold, head, sx * 0.285, hc.y - 0.12, 0.02, { ol: 0 }); hoop.rotation.y = Math.PI / 2; }
  const armL = arm(body, 0.18, 1.1, skin, skin, { len: 0.3, r: 0.042 });
  const armR = arm(body, -0.18, 1.1, skin, skin, { len: 0.3, r: 0.042 });
  // a golden microphone that appears when she sings
  const mic = new THREE.Group(); mic.position.copy(armR.userData.hand.position); armR.add(mic);
  part(G.cylLo, tm(0x2a2230), mic, 0, 0.02, 0.06, { ol: 0 }).scale.set(0.018, 0.14, 0.018);
  part(G.sph, gold, mic, 0, 0.1, 0.06, { ol: 0.006 }).scale.setScalar(0.04);
  mic.visible = false;
  const feet = []; for (const sx of [-1, 1]) { const f = part(G.coneLo, red, body, sx * 0.1, 0.04, 0.14, { ol: 0.01 }); f.scale.set(0.06, 0.16, 0.06); f.rotation.x = Math.PI / 2; feet.push(f); }
  return { root, body, head, armL, armR, eyes, mouth, feet, height: 2.02, species: 'h', props: { mic }, keep: [mic], headC: hc };
}

// ---------- Clementine, the little princess with a spooky side ----------
// four gowns, one for each time of day: sunrise gold, thorny rose, twilight stars, dark fairy
const CLEM_TOP = [0xf2b83a, 0xb0183a, 0x5a36a8, 0x2a1438];
CTEX.clem = [
  dressTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(0.7, '#f2b83a'); gr.addColorStop(1, '#d88f22'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,90,20,0.35)'; g.lineWidth = 3; for (let y = 40; y < h - 30; y += 34) { g.beginPath(); for (let x = 0; x <= w; x += 32) g.arc(x + 16, y, 16, Math.PI, 0, true); g.stroke(); }
    g.fillStyle = '#241624'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#f2b83a'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.arc(x + 8, h - 22, 8, 0, Math.PI); g.fill(); } }),
  dressTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8385a'); gr.addColorStop(1, '#7a0c26'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(17); g.strokeStyle = '#1c0f16'; g.fillStyle = '#1c0f16'; g.lineWidth = 3.5;
    for (let k = 0; k < 5; k++) { let x = r() * w, y = h; g.beginPath(); g.moveTo(x, y); const pts = []; for (let i = 0; i < 6; i++) { const nx = x + (r() - 0.5) * 70, ny = y - 30 - r() * 20; g.quadraticCurveTo((x + nx) / 2 + 20, (y + ny) / 2, nx, ny); pts.push([nx, ny]); x = nx; y = ny; } g.stroke();
      for (const [px, py] of pts) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + 9, py - 5); g.lineTo(px + 2, py + 3); g.fill(); } }
    for (let k = 0; k < 6; k++) { const x = r() * w, y = 90 + r() * (h - 110); g.fillStyle = '#ff9ab0'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.fillStyle = '#c21848'; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); } }),
  dressTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a5ad8'); gr.addColorStop(0.6, '#4a2a9a'); gr.addColorStop(1, '#221450'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(23); g.fillStyle = '#ffd96a'; for (let i = 0; i < 30; i++) star5(g, r() * w, 40 + r() * (h - 50), 4 + r() * 4, 1.8); g.fillStyle = '#ffd96a'; g.fillRect(0, h - 12, w, 12); }),
  dressTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a1a4e'); gr.addColorStop(0.6, '#1c0e28'); gr.addColorStop(1, '#0c0814'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(31); g.lineWidth = 4; for (let k = 0; k < 9; k++) { g.strokeStyle = k % 2 ? 'rgba(160,90,255,0.75)' : 'rgba(90,255,160,0.7)'; g.beginPath(); const x = r() * w, y = 60 + r() * (h - 80); g.arc(x, y, 10 + r() * 14, r() * 3, r() * 3 + 4); g.stroke(); }
    g.fillStyle = '#5aff9a'; g.fillRect(0, h - 14, w, 14); }),
];
function buildClementine() { return STORYBOOK && Models.has(CLEM_GOWNS[0]) ? buildClementineStory() : Models.has('clementine') ? buildClementineModel() : buildClementineShapes(); }
// Princess Clementine from Blender: painted vertex colours, four gowns as node groups (outfit_k, sleeve_l_k,
// sleeve_r_k, crown_k) and pivots named after the human rig the animation code drives
// Nintendo-style character shading: smooth light with a soft sheen and a warm rim light round the edges, no ink outlines
function glossMat(o = {}) {
  if (LOOK.ink) return celMat(o);   // the storybook look: flat cel shading instead of a glossy toy finish (src/engine/materials.js)
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, ...o });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 vd = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
        float rim = pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.94, 0.86) * rim * 0.55 + diffuseColor.rgb * 0.06; }`);
  };
  m.customProgramCacheKey = () => 'gloss';
  return m;
}
// shared by every Nintendo-style model file: swaps in the game's materials by name and returns the model
let NIN_MATS = null;
function ninModel(name, scale, onNode) {
  NIN_MATS = NIN_MATS || {
    paint: glossMat({ vertexColors: true, roughness: 0.48 }),
    gold: glossMat({ color: 0xf2c14e, metalness: 0.6, roughness: 0.3, emissive: 0x3a2400, emissiveIntensity: 0.3 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.8), vertexColors: true, toneMapped: false }),
    shine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  };
  const model = Models.clone(name); model.scale.setScalar(scale);
  model.traverse((o) => {
    if (onNode) onNode(o);
    if (!o.isMesh) return;
    o.material = NIN_MATS[o.material.name] || o.material;
    if (o.material.name === 'eye_decal' && !o.material.userData.done) {   // painted eyes: cut out by the texture's alpha
      Object.assign(o.material, { alphaTest: 0.5, transparent: false, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.3 }); o.material.userData.done = true; o.material.needsUpdate = true;
    }
    o.castShadow = o.material !== NIN_MATS.shine && o.material.name !== 'eye_decal'; o.receiveShadow = false;
  });
  return model;
}
// The visiting prince uses the same painted child rig in both looks. His boots swing from
// hip pivots, so he can take a full stride and sit down on the tuffet at tea.
function buildAlexander() {
  const root = new THREE.Group(), model = ninModel('alexander', 0.95);
  root.add(model);
  const get = (n) => model.getObjectByName(n);
  return { root, body: get('body'), head: get('head'), armL: get('arm_l'), armR: get('arm_r'), cape: get('cape'),
    eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'), hips: [get('hip_l'), get('hip_r')],
    height: 1.5, species: 'h', props: {}, headTilt: 0.16, headC: V3(0, 0.23, 0), bodyScale: 0.95, noOptimize: true };
}
function buildClementineModel() {
  const groups = [], root = new THREE.Group();
  const model = ninModel('clementine', 0.9, (o) => { const m = /^(outfit|crown|sleeve_[lr])_(\d)$/.exec(o.name); if (m) groups.push([o, +m[2]]); });
  root.add(model);
  const get = (n) => model.getObjectByName(n);
  const rig = { root, body: get('body'), head: get('head'), armL: get('arm_l'), armR: get('arm_r'), eyes: [get('eye_l'), get('eye_r')], mouth: get('mouth'),
    feet: [get('foot_l'), get('foot_r')], height: 1.42, species: 'h', props: {}, headC: V3(0, 0.26, 0), bodyScale: 0.9, outfit: 0, noOptimize: true };
  rig.setOutfit = (k) => { rig.outfit = k; for (const [g, i] of groups) g.visible = i === k; };
  rig.setOutfit(0);
  return rig;
}
function buildClementineShapes() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(0.84);
  const skin = tm(0xffe0cc), hair = tm(0x6b3f22), hairHi = tm(0x8a5530);
  const top = toon(CLEM_TOP[0]); top.userData.noBake = true;
  // one skirt per outfit; only the current one is shown
  const skirt = [[0.001, 0.03], [0.66, 0.03], [0.67, 0.1], [0.62, 0.24], [0.5, 0.42], [0.32, 0.6], [0.19, 0.72]].map(([x, y]) => new THREE.Vector2(x, y));
  const trims = [[0x241624, 0xf2c14e], [0x1c0f16, 0x1c0f16], [0xffd96a, 0xffd96a], [0x5aff9a, 0x8a4aff]];
  const outfits = [], hats = [];
  for (let k = 0; k < 4; k++) {
    const o = new THREE.Group(); body.add(o); outfits.push(o);
    part(new THREE.LatheGeometry(skirt, 34), toon(0xffffff, { map: CTEX.clem[k] }), o);
    const glow = k === 3 ? { emissive: 0x2aff7a, emissiveIntensity: 0.8 } : {};
    part(new THREE.TorusGeometry(0.66, 0.045, 8, 36), tm(trims[k][0], glow), o, 0, 0.07, 0, { ol: 0.012 }).rotation.x = Math.PI / 2;
    for (const [y, r] of [[0.26, 0.61], [0.44, 0.48]]) part(new THREE.TorusGeometry(r, 0.022, 6, 32), tm(trims[k][1], k === 3 ? { emissive: 0x6a2aff, emissiveIntensity: 0.6 } : {}), o, 0, y, 0, { ol: 0 }).rotation.x = Math.PI / 2;
    if (k === 1) { const rose = part(G.sph, tm(0xe8385a), o, 0.12, 0.74, 0.14, { ol: 0.01 }); rose.scale.setScalar(0.07); for (const sx of [-1, 1]) part(G.sph, tm(0x2a5a2a), o, 0.12 + sx * 0.07, 0.72, 0.12, { ol: 0 }).scale.set(0.05, 0.02, 0.03); }
    if (k === 3) for (let i = 0; i < 5; i++) { const a = Math.PI * (0.62 + i * 0.19); const c = part(G.coneLo, tm(i % 2 ? 0x4a1a6a : 0x1c0e28), o, Math.cos(a) * 0.15, 0.92, Math.sin(a) * 0.15 - 0.02, { ol: 0.01 }); c.scale.set(0.06, 0.3 - Math.abs(i - 2) * 0.05, 0.03); c.rotation.set(-Math.sin(a) * 0.5 - 0.25, 0, Math.cos(a) * 0.55); }
    o.visible = k === 0;
  }
  part(new THREE.CylinderGeometry(0.14, 0.17, 0.22, 18), top, body, 0, 0.82, 0);
  const head = new THREE.Group(); head.position.set(0, 0.94, 0); body.add(head);
  const HR = 0.34, hc = V3(0, 0.3, 0);
  // long curly brown hair: a cap, then curls falling down her back and past her shoulders
  for (let row = 0; row < 5; row++) for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.02 + i / 6 * 0.96) + (row % 2) * 0.1, rr = 0.3 - row * 0.012;
    part(G.sph, (i + row) % 3 ? hair : hairHi, head, Math.cos(a) * rr, hc.y - 0.02 - row * 0.12, Math.sin(a) * rr * 0.75 - 0.08, { ol: 0.01 }).scale.setScalar(0.1 + (row < 2 ? 0.02 : 0));
  }
  part(new THREE.SphereGeometry(HR, 28, 20), skin, head, hc.x, hc.y, hc.z);
  const eyes = addEyes(head, HR, hc.x, hc.y, hc.z, { color: 0x4a2a14, spread: 0.36, size: 1.15, lashes: true });
  const mouth = addFace(head, HR, hc.x, hc.y, hc.z, { mouth: 0x9a2a4a, cheeks: 0xff9fb0 });
  part(new THREE.SphereGeometry(0.355, 26, 16, 0, TAU, 0, Math.PI * 0.42), hair, head, 0, hc.y + 0.02, -0.02);
  for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3; part(G.sph, i % 2 ? hairHi : hair, head, Math.sin(a) * 0.28, hc.y + 0.2 - Math.abs(a) * 0.12, Math.cos(a) * 0.22, { ol: 0.01 }).scale.setScalar(0.085); }
  for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) part(G.sph, j % 2 ? hairHi : hair, head, sx * (0.33 + j * 0.01), hc.y - 0.08 - j * 0.13, 0.02, { ol: 0.01 }).scale.setScalar(0.09);
  // headpieces: a gold tiara for the day, dark little horns at midnight
  for (let k = 0; k < 4; k++) {
    const hp = new THREE.Group(); head.add(hp); hats.push(hp);
    if (k < 3) {
      const gem = [0xff5a8a, 0xe8385a, 0x8a5aff][k];
      part(new THREE.TorusGeometry(0.2, 0.02, 6, 20, Math.PI), tm(0xf2c14e, { emissive: 0x5a3a00, emissiveIntensity: 0.35 }), hp, 0, hc.y + 0.3, 0.02, { ol: 0.008 }).rotation.set(-0.35, 0, 0);
      for (let i = 0; i < 3; i++) part(G.coneLo, tm(0xf2c14e, { emissive: 0x5a3a00, emissiveIntensity: 0.35 }), hp, (i - 1) * 0.1, hc.y + 0.36 + (i === 1 ? 0.03 : 0), 0.08 - Math.abs(i - 1) * 0.02, { ol: 0.008 }).scale.set(0.025, 0.08 + (i === 1 ? 0.04 : 0), 0.025);
      part(G.sphLo, tm(gem, { emissive: gem, emissiveIntensity: 0.4 }), hp, 0, hc.y + 0.33, 0.13, { ol: 0 }).scale.setScalar(0.03);
    } else {
      for (const sx of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([V3(sx * 0.14, hc.y + 0.26, 0.04), V3(sx * 0.2, hc.y + 0.4, 0.0), V3(sx * 0.18, hc.y + 0.52, -0.08), V3(sx * 0.12, hc.y + 0.56, -0.14)]);
        part(taperTube(curve, 16, 8, 0.045, 0.01), tm(0x1c0e28), hp, 0, 0, 0, { ol: 0.01 });
      }
      part(G.sphLo, tm(0x5aff9a, { emissive: 0x2aff7a, emissiveIntensity: 0.9 }), hp, 0, hc.y + 0.3, 0.3, { ol: 0 }).scale.setScalar(0.03);
    }
    hp.visible = k === 0;
  }
  const armL = arm(body, 0.17, 0.87, top, skin, { len: 0.22, r: 0.045 }), armR = arm(body, -0.17, 0.87, top, skin, { len: 0.22, r: 0.045 });
  for (const a of [armL, armR]) part(G.sph, top, a, 0, 0, 0, { ol: 0.012 }).scale.setScalar(0.085);   // puff sleeves
  const feet = []; for (const sx of [-1, 1]) { const f = part(G.sph, tm(0x241624), body, sx * 0.09, 0.03, 0.1, { ol: 0.01 }); f.scale.set(0.06, 0.045, 0.09); feet.push(f); }
  const rig = { root, body, head, armL, armR, eyes, mouth, feet, height: 1.5, species: 'h', props: {}, keep: [...outfits, ...hats], headC: hc, bodyScale: 0.84, outfit: 0 };
  rig.setOutfit = (k) => { rig.outfit = k; outfits.forEach((o, i) => { o.visible = i === k; }); hats.forEach((h, i) => { h.visible = i === k; }); top.color.setHex(CLEM_TOP[k]); };
  return rig;
}
// ---------- the storybook cast (version 33) ----------
// In the ink look, friends who have one are their storybook models made in Meshy (assets/models/storybook/, see
// docs/style-guide.md), on the shared Meshy driver (src/engine/meshy.js); ?look=classic keeps the Blender figurines.
// Clementine has four gowns and Julia two, each a whole model of its own: the first comes with the game, the others
// are fetched in the background as soon as it has started (STORY_LATER), so they never hold up the gates.
const STORYBOOK = LOOK.ink;
const storyMat = (map) => glossMat({ map, roughness: 0.62 });
// Everyone who dresses up can wear every gown (version 43): the catalogue is src/content/wardrobe.js (version 47),
// a key the same gown for everyone, each a whole Meshy model of that character in it. Julia puts on her nightgown at
// midnight; Clementine changes gown with the time of day (0 to 3).
const CLEM_GOWNS = gownFiles('clementine'), JULIA_GOWNS = gownFiles('julia');
const JULIA_SEA = 5, JULIA_NIGHT = 11;
// what comes with the game and what follows in the background; any other gown is fetched when it is first tried on
const STORY_FIRST = STORYBOOK ? [CLEM_GOWNS[0], JULIA_GOWNS[JULIA_HOME], 'storybook/stardust', 'storybook/mochi'] : [];
const STORY_LATER = STORYBOOK ? [CLEM_GOWNS[1], CLEM_GOWNS[2], CLEM_GOWNS[3], JULIA_GOWNS[JULIA_NIGHT]] : [];
function loadStoryLater() {
  Models.load([...STORY_LATER, ...Object.values(FOLK_MODELS).map(([f]) => f)]).then(() => { for (const a of AGENTS) if (a.rig.refresh) { a.rig.refresh(); Portrait.trayFace(a); a.headTop.position.y = a.rig.height; } });
}
// ---------- the second tier (version 38): Mum, the village girl, the stable boy and Moth ----------
// Storybook models on the shared Meshy driver, loaded in the background in either look (they have no figurines);
// each stands invisible at its height until its model arrives. Moth tips her head back so her hat brim does not hide
// her face from the camera above (docs/style-guide.md).
const FOLK_MODELS = {
  mum: ['storybook/mum', { height: 2.0, armHang: 0.3 }], girl: ['storybook/girl', { height: 1.5, armHang: 0.22 }],
  stableboy: ['storybook/stableboy', { height: 1.55, armHang: 0.2 }], moth: ['moth', { height: 1.85, armHang: 0.22, headTilt: 0.4 }],
};
// (one outfit each, so a home outfit: without it the time-of-day gown change, meant for Clementine, would dress them in
// outfits they do not have from midday on and they would vanish)
function buildFolk(id) { const [file, o] = FOLK_MODELS[id], R = meshyOutfits({ 0: file }, { ...o, material: storyMat }); R.homeOutfit = 0; return R; }
// Styling (version 92): every friend's card has Home (back to where their day has them now, and following their day
// again), Tidy up (their own gown, hair and no sparkly things) and, for those who dress up, the Wardrobe; and Everyone
// home sends the whole cast home tidy.
function sendHome(a, { quiet = false } = {}) {
  const [room] = a.def.schedule[Day.slot];
  commandTo(a, room, { quiet }); a.stay = false; a.manualHold = 0;
}
function tidyLook(a, { quiet = false } = {}) {
  const R = a.rig, home = DRESSERS[a.id];
  if (R.wearGown && home) R.wearGown(home.gown);
  if (R.setHair && R.hairHome && R.hair !== R.hairHome) R.setHair(R.hairHome);
  if (R.setStyle && R.style !== R.styleHome) R.setStyle(R.styleHome);   // (her own curls back: version 142)
  if (R.wear && R.setAccessory) for (const k of [...R.wear]) R.setAccessory(k, false);
  a.outfitHold = false;
  Portrait.trayFace(a); if (Portrait.cur === a) Portrait.show(a);
  if (!quiet) { FX.burst('sparkle', a.root.position.clone().add(V3(0, 1.0, 0)), 24); AudioSys.sparkle(); a.doGreet(); saveWorld(); }
}
// the world as you left it (version 116): the time, whether it is running, and what everyone is wearing
function saveWorld() {
  if (!Game.started) return;
  const looks = {}; for (const a of AGENTS) { const R = a.rig; if (R.wearGown && R.outfit != null) looks[a.id] = { gown: R.outfit, hair: R.hair, ...(R.setStyle ? { style: R.style } : {}), wear: [...(R.wear || [])] }; }
  Progress.set('world', { t: Day.t, playing: Day.playing, looks }, { quiet: true });
}
function restoreLook(a, l) {
  const R = a.rig;
  try { if (l.gown != null) R.wearGown(l.gown); if (l.hair && R.setHair) R.setHair(l.hair); if (R.setStyle) R.setStyle(l.style || R.styleHome); if (R.setAccessory) for (const key of Object.keys(SPARKLE_MAKERS)) R.setAccessory(key, (l.wear || []).includes(key)); } catch (e) { tidyLook(a, { quiet: true }); return; }
  a.outfitHold = true; Portrait.trayFace(a); if (Portrait.cur === a) Portrait.show(a);
}
function everyoneHome() { AGENTS.forEach((a, i) => setTimeout(() => { tidyLook(a, { quiet: i > 0 }); sendHome(a, { quiet: true }); }, i * 250)); AudioSys.go(); Speech.narrate(pick(STYLE_LINES.home), 2); }
// What "Wear it!" in the wardrobe does: the gown, hair and sparkly things go on at once, wherever she is, with a
// burst of sparkles; it all stays on until the next morning (onSlotChange)
function wearLook(id, d) {
  const a = ag(id), R = a.rig;
  R.wearGown(d.gown); a.outfitHold = true; a.stay = true; R.setHair(d.hair); if (R.setStyle) R.setStyle(d.style || R.styleHome);
  for (const key of Object.keys(SPARKLE_MAKERS)) R.setAccessory(key, d.wear.has(key));
  Portrait.trayFace(a); if (Portrait.cur === a) Portrait.show(a);
  const p = a.root.position.clone(); FX.burst('sparkle', p.clone().add(V3(0, 1.0, 0)), 34); FX.burst(d.hair === 'rainbow' ? 'star' : 'heart', p.clone().add(V3(0, 1.6, 0)), 6);
  AudioSys.sparkle(); AudioSys.twirl(); a.doGreet();
  saveWorld();
}
// (the dress-up driver is storyDresser in src/engine/dressup.js, version 47; its look comes from src/content/wardrobe.js)
const trayFaceOf = (R) => { for (const a of AGENTS) if (a.rig === R) Portrait.trayFace(a); };
// Clementine: arms held out a little over her wide skirt, and a shorter stride in an ankle-length gown
function buildClementineStory() {
  const R = storyDresser('clementine', { material: storyMat, onGown: trayFaceOf });
  R.setOutfit(0); return R;
}
// Julia: her rainbow gown at home and gowns of her own (Sam's choice: her own rather than borrowing Clementine's);
// a short stride in a mermaid gown, a lower seat on the throne, and her golden microphone in her right hand while
// she sings. Her hair can be dyed at the wardrobe too (version 41), with masks made for black hair.
function buildJuliaStory() {
  const R = storyDresser('julia', { material: storyMat, onGown: trayFaceOf });
  R.sitSink = 0.42; R.homeOutfit = JULIA_HOME; R.nightOutfit = JULIA_NIGHT; R.setOutfit(JULIA_HOME);
  const mic = new THREE.Group(); mic.visible = false; R.body.add(mic);
  mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.2, 10), MAT.gold, 0, -0.08, 0, mic, { cast: false });
  mesh(new THREE.SphereGeometry(0.045, 12, 10), MAT.plain(0x3a3340, { roughness: 0.5 }), 0, 0.04, 0, mic, { cast: false });
  R.props.mic = mic;
  const hp = V3(), pose = R.meshyPose;
  R.meshyPose = (agent, v, dt) => {
    pose(agent, v, dt);
    if (!mic.visible) return;
    R.bones.RightHand.getWorldPosition(hp); R.body.worldToLocal(hp); mic.position.set(hp.x, hp.y + 0.06, hp.z + 0.04); mic.rotation.set(-0.5, 0, 0.15);
  };
  return R;
}
const BUILDERS = { alexander: buildAlexander, isla: buildIsla, nocturna: buildNocturna, mochi: buildMochi, stardust: buildStardust, iris: buildIris, julia: buildJulia, clementine: buildClementine,
  mum: () => buildFolk('mum'), girl: () => buildFolk('girl'), stableboy: () => buildFolk('stableboy'), moth: () => buildFolk('moth') };

// ---------- portraits for the friends tray ----------
function renderPortraits() {
  const out = {};
  try {
    const size = 200;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(size, size); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7aa8, 2.0));
    const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(1, 2, 3); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
    const frames = {
      isla: { off: V3(0.25, 0.1, 1.6), look: V3(0, -0.02, 0) },
      nocturna: { off: V3(0.25, 0.25, 2.1), look: V3(0, 0.12, 0) },
      mochi: { off: V3(0.7, 0.3, 1.2), look: V3(0, 0.05, 0.1) },
      stardust: { off: V3(0.9, 0.2, 1.5), look: V3(0, 0.1, 0.08) },
      iris: { off: V3(0.12, 0.05, 0.9), look: V3(0, 0.0, 0) },
      julia: { off: V3(0.25, 0.22, 2.0), look: V3(0, 0.1, 0) },
      clementine: { off: V3(0.22, 0.1, 1.55), look: V3(0, -0.02, 0) },
    };
    for (const { id } of AGENTS) {
      const rig = BUILDERS[id](); sc.add(rig.root); rig.root.updateMatrixWorld(true);
      const hp = rig.head.getWorldPosition(new THREE.Vector3());
      if (rig.headC) hp.y += rig.headC.y * (rig.bodyScale || 1);
      const f = frames[id] || { off: V3(0.25, 0.12, 1.7), look: V3(0, 0.02, 0) }; const target = hp.clone().add(f.look);   // anyone not framed above: a head-and-shoulders view
      cam.position.copy(target).add(f.off); cam.lookAt(target);
      r.render(sc, cam);
      out[id] = r.domElement.toDataURL('image/png');
      // a larger head-and-shoulders render for the portrait card (used until a painted portrait exists)
      r.setSize(400, 500); cam.aspect = 0.8; cam.fov = 24; cam.updateProjectionMatrix();
      const big = target.clone().add(V3(0, -0.02 * (rig.bodyScale || 1), 0));
      cam.position.copy(big).add(f.off.clone().multiplyScalar(1.35)); cam.lookAt(big); r.render(sc, cam);
      out['big:' + id] = r.domElement.toDataURL('image/png');
      r.setSize(size, size); cam.aspect = 1; cam.fov = 26; cam.updateProjectionMatrix();
      sc.remove(rig.root);
    }
    r.dispose(); r.forceContextLoss && r.forceContextLoss();
  } catch (e) { console.warn('portraits failed', e); }
  return out;
}

// =====================================================================
//  FX: particles, sleepy Zs, cookies, shooting stars, bats, butterflies
// =====================================================================
const FX = (() => {
  const CAP = 1800;
  const vs = `attribute float aSize; attribute float aAlpha; attribute float aShape; attribute vec3 aColor;
    uniform float uScale; varying float vA; varying float vS; varying vec3 vC;
    void main(){ vA = aAlpha; vS = aShape; vC = aColor; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_PointSize = max(1.0, aSize * uScale); }`;
  const fs = `varying float vA; varying float vS; varying vec3 vC;
    void main(){
      vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p); float a;
      if (vS < 0.5) { a = smoothstep(1.0, 0.0, r); a *= a; }
      else if (vS < 1.5) { float s = max(0.0, 1.0 - abs(p.x * p.y) * 16.0) * smoothstep(1.0, 0.1, r); a = max(s, smoothstep(0.42, 0.0, r)); }
      else if (vS < 2.5) { float ang = atan(p.y, p.x); float arms = abs(cos(ang * 3.0)); a = smoothstep(0.2, 0.0, r * (1.0 - arms) ) * smoothstep(1.0, 0.75, r) + smoothstep(0.28, 0.0, r); }
      else if (vS < 3.5) { a = smoothstep(0.18, 0.0, abs(r - 0.72)) + 0.18 * smoothstep(1.0, 0.0, r) + 0.6 * smoothstep(0.2, 0.0, length(p - vec2(-0.3, -0.3))); }
      else { vec2 q = vec2(p.x, -p.y) * 1.25; q.y -= 0.25; float ang = atan(q.x, q.y) / 3.14159; float h = abs(ang); float d = (13.0*h - 22.0*h*h + 10.0*h*h*h) / (6.0 - 5.0*h); a = smoothstep(d, d - 0.12, length(q) * 1.1); }
      a *= vA; if (a < 0.01) discard;
      gl_FragColor = vec4(vC, a);
      #include <colorspace_fragment>
    }`;
  function makeSys(blending) {
    const geo = new THREE.BufferGeometry();
    const at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(CAP * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a; };
    const S = { pos: at('position', 3), col: at('aColor', 3), size: at('aSize', 1), alpha: at('aAlpha', 1), shape: at('aShape', 1) };
    const mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 30 } }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    Object.assign(S, { mat, pts, head: 0, vel: new Float32Array(CAP * 3), life: new Float32Array(CAP), max: new Float32Array(CAP), grav: new Float32Array(CAP), drag: new Float32Array(CAP), s0: new Float32Array(CAP), s1: new Float32Array(CAP), wob: new Float32Array(CAP), a0: new Float32Array(CAP), pulse: new Float32Array(CAP) });
    return S;
  }
  const glow = makeSys(THREE.AdditiveBlending), soft = makeSys(THREE.NormalBlending);
  const RB = [0xff5a6e, 0xff9b4a, 0xffe15a, 0x6ee07a, 0x5ab8ff, 0x9b7bff, 0xff7ac8];
  const tmpC = new THREE.Color();
  const P = {
    sparkle: { sys: glow, shape: 1, col: 0xffe39a, life: [0.7, 1.3], size: [0.28, 0.04], spd: [0.6, 1.6], up: 1.2, grav: -0.4, drag: 1.5 },
    ember: { sys: glow, shape: 0, col: 0xffa24a, life: [0.5, 1.0], size: [0.14, 0.02], spd: [0.3, 0.8], up: 2.2, grav: -1.2, drag: 1 },
    splash: { sys: soft, shape: 0, col: 0xdaf4ff, life: [0.5, 0.9], size: [0.13, 0.05], spd: [1.2, 2.6], up: 3.2, grav: 7, drag: 0.4 },
    drop: { sys: soft, shape: 0, col: 0xcdefff, life: [0.55, 0.7], size: [0.07, 0.05], spd: [0, 0], up: 0, grav: 5.5, drag: 0 },
    puff: { sys: soft, shape: 0, col: 0xd9c2ff, life: [1.0, 1.6], size: [0.35, 1.0], spd: [0.3, 0.9], up: 0.8, grav: -0.3, drag: 1.5, a0: 0.6 },
    steam: { sys: soft, shape: 0, col: 0xffffff, life: [1.4, 2.2], size: [0.2, 0.7], spd: [0.05, 0.2], up: 0.5, grav: -0.1, drag: 0.8, a0: 0.28 },
    smoke: { sys: soft, shape: 0, col: 0xcfc8d8, life: [2.5, 3.5], size: [0.35, 1.3], spd: [0.05, 0.2], up: 0.7, grav: -0.05, drag: 0.4, a0: 0.3 },
    bubble: { sys: soft, shape: 3, col: 0xd8f6ff, life: [0.6, 1.0], size: [0.1, 0.16], spd: [0.05, 0.2], up: 0.6, grav: -0.2, drag: 1, a0: 0.9 },
    snow: { sys: soft, shape: 2, col: 0xf2fbff, life: [2.0, 3.0], size: [0.2, 0.14], spd: [0.2, 0.6], up: 1.4, grav: 0.35, drag: 1.2, wob: 1 },
    frost: { sys: glow, shape: 2, col: 0x9fdcff, life: [0.9, 1.5], size: [0.3, 0.05], spd: [0.5, 1.4], up: 1.4, grav: -0.3, drag: 1.4 },
    star: { sys: glow, shape: 1, col: 0xd48bff, life: [0.9, 1.6], size: [0.34, 0.05], spd: [0.5, 1.4], up: 1.6, grav: -0.3, drag: 1.2 },
    rainbow: { sys: glow, shape: 1, col: -1, life: [0.8, 1.4], size: [0.26, 0.04], spd: [0.6, 1.6], up: 1.3, grav: -0.2, drag: 1.4 },
    trail: { sys: glow, shape: 1, col: -1, life: [0.4, 0.7], size: [0.16, 0.02], spd: [0.05, 0.2], up: 0.1, grav: 0.2, drag: 1 },
    hay: { sys: soft, shape: 0, col: 0xf0c860, life: [0.6, 1.1], size: [0.09, 0.06], spd: [1, 2.4], up: 2.6, grav: 6, drag: 0.8 },
    crumb: { sys: soft, shape: 0, col: 0xd9a25a, life: [0.4, 0.7], size: [0.06, 0.04], spd: [0.3, 0.8], up: 1.0, grav: 5, drag: 0.5 },
    note: { sys: glow, shape: 4, col: -2, life: [1.4, 2.0], size: [0.22, 0.12], spd: [0.1, 0.3], up: 0.9, grav: -0.1, drag: 1, wob: 1 },
    heart: { sys: glow, shape: 4, col: 0xff6b9a, life: [1.2, 1.8], size: [0.34, 0.2], spd: [0.1, 0.4], up: 1.0, grav: -0.2, drag: 1.2, wob: 1 },
    firefly: { sys: glow, shape: 0, col: 0xe8ff7a, life: [3, 5], size: [0.2, 0.18], spd: [0.1, 0.35], up: 0.1, grav: 0, drag: 0.1, wob: 1.5, pulse: 1 },
  };
  function emit(type, p, o = {}) {
    const d = P[type]; if (!d) return; const S = d.sys; const i = S.head; S.head = (S.head + 1) % CAP;
    S.pos.setXYZ(i, p.x, p.y, p.z);
    let c = o.color ?? d.col; if (c === -1) c = pick(RB); if (c === -2) c = pick([0xffd35c, 0xff9fd2, 0xb59bff, 0x9fe3ff]);
    tmpC.set(c); S.col.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
    const sp = rand(d.spd[0], d.spd[1]) * (o.spread ?? 1), a = rand(0, TAU), ey = rand(0.3, 1);
    if (o.vel) { S.vel[i * 3] = o.vel.x; S.vel[i * 3 + 1] = o.vel.y; S.vel[i * 3 + 2] = o.vel.z; }
    else { S.vel[i * 3] = Math.cos(a) * sp; S.vel[i * 3 + 1] = d.up * ey * (o.upMul ?? 1); S.vel[i * 3 + 2] = Math.sin(a) * sp; }
    S.max[i] = S.life[i] = rand(d.life[0], d.life[1]) * (o.lifeMul ?? 1);
    S.grav[i] = d.grav; S.drag[i] = d.drag; S.s0[i] = d.size[0] * (o.scale ?? 1); S.s1[i] = d.size[1] * (o.scale ?? 1);
    S.wob[i] = d.wob || 0; S.a0[i] = d.a0 ?? 1; S.pulse[i] = d.pulse ? rand(0, 10) : -1;
    S.shape.setX(i, d.shape);
  }
  function burst(type, p, n = 10, o = {}) { for (let k = 0; k < n; k++) emit(type, o.jitter ? p.clone().add(V3(rand(-o.jitter, o.jitter), rand(0, o.jitter), rand(-o.jitter, o.jitter))) : p, o); }
  function stepSys(S, dt, t) {
    const pos = S.pos.array;
    for (let i = 0; i < CAP; i++) {
      if (S.life[i] <= 0) { if (S.alpha.array[i] !== 0) { S.alpha.array[i] = 0; } continue; }
      S.life[i] -= dt; const k = 1 - S.life[i] / S.max[i];
      const dr = Math.exp(-S.drag[i] * dt);
      S.vel[i * 3] *= dr; S.vel[i * 3 + 2] *= dr; S.vel[i * 3 + 1] = S.vel[i * 3 + 1] * dr - S.grav[i] * dt;
      let wx = 0, wz = 0; if (S.wob[i]) { wx = Math.sin(t * 2.3 + i) * 0.35 * S.wob[i]; wz = Math.cos(t * 1.9 + i * 1.7) * 0.35 * S.wob[i]; }
      pos[i * 3] += (S.vel[i * 3] + wx) * dt; pos[i * 3 + 1] += S.vel[i * 3 + 1] * dt; pos[i * 3 + 2] += (S.vel[i * 3 + 2] + wz) * dt;
      S.size.array[i] = lerp(S.s0[i], S.s1[i], k);
      let a = S.a0[i] * Math.min(1, k * 8) * (1 - smoothstep(0.6, 1, k));
      if (S.pulse[i] >= 0) a *= 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + S.pulse[i]));
      S.alpha.array[i] = S.life[i] > 0 ? a : 0;
    }
    S.pos.needsUpdate = S.size.needsUpdate = S.alpha.needsUpdate = S.col.needsUpdate = S.shape.needsUpdate = true;
  }
  // ---- sleepy Zs ----
  const zTex = canvasTex(64, 64, (g) => { g.font = 'bold 50px "Andika", "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#3a2a6a'; g.strokeText('Z', 32, 34); g.fillStyle = '#e9e2ff'; g.fillText('Z', 32, 34); }, { repeat: false });
  const zs = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 6; scene.add(s); zs.push({ s, life: 0 }); }
  let zHead = 0;
  function zzz(p) { const z = zs[zHead]; zHead = (zHead + 1) % zs.length; z.s.position.copy(p); z.life = 2.2; z.x0 = p.x; z.s.visible = true; }
  // ---- cookies that pop out of the oven ----
  const cookieMat = toon(0xd9a05a), chipMat = toon(0x4a2a1a);
  const flying = [];
  // subtle expanding gold tap ring on the ground when sending friends to a spot
  const tapRings = [];
  const ringGeo = new THREE.RingGeometry(0.18, 0.34, 24); ringGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe39a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; m.renderOrder = 4; m.userData.noAO = true; scene.add(m);
    tapRings.push({ m, life: 0, max: 0.55 });
  }
  let ringHead = 0;
  function ring(p) {
    const r = tapRings[ringHead]; ringHead = (ringHead + 1) % tapRings.length;
    r.m.position.set(p.x, p.y, p.z); r.m.scale.setScalar(0.45); r.m.material.opacity = 0.85; r.m.visible = true; r.life = r.max;
  }
  function cookie(p) {
    const g = new THREE.Group(); g.position.copy(p); scene.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), cookieMat); g.add(c);
    for (let i = 0; i < 5; i++) { const ch = new THREE.Mesh(G.sphLo, chipMat); ch.scale.setScalar(0.03); ch.position.set(rand(-0.1, 0.1), 0.03, rand(-0.1, 0.1)); g.add(ch); }
    flying.push({ g, v: V3(rand(-0.9, -0.4), 3.2, rand(0.5, 1.0)), life: 2.2, spin: rand(4, 8) });
    burst('crumb', p, 8);
  }
  // ---- shooting stars ----
  const streaks = [];
  function shootingStar(at = null) { const o = at || V3(TW.x, 0, TW.z), s = V3(o.x + rand(-6, 2), o.y + rand(9, 12), o.z + rand(-8, -2));   // (over `at`: a telescope anywhere, version 101)
    streaks.push({ p: s, v: V3(rand(5, 8), -rand(1.5, 3), rand(3, 6)), life: 1.3 }); }
  // ---- bats around the Witch's Tower on the crag (version 101; round the castle's old tower before) ----
  const bats = []; let batBoost = 0;
  const batMat = toon(0x2d1f45), wingMat = new THREE.MeshToonMaterial({ color: 0x3d2a5c, gradientMap: TOON_GRAD, side: THREE.DoubleSide });
  const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.1, 0.42, 0.05, 0, 0, 0, -0.12, 0.42, 0.05, 0, 0.3, -0.06, -0.1, 0, 0, -0.12], 3)); wingG.computeVertexNormals();
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); scene.add(g);
    const b = new THREE.Mesh(G.sph, batMat); b.scale.set(0.09, 0.08, 0.13); g.add(b);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), batMat); e.position.set(sx * 0.04, 0.08, 0.04); g.add(e); }
    const wl = new THREE.Mesh(wingG, wingMat), wr = new THREE.Mesh(wingG, wingMat); wr.scale.x = -1; g.add(wl); g.add(wr);
    g.scale.setScalar(1.4); g.visible = false;
    bats.push({ g, wl, wr, ph: i / 6 * TAU, r: rand(4.5, 6.5), h: rand(7, 10), sp: rand(0.5, 0.8) });
  }
  function batBurst() { batBoost = 7; AudioSys.flutter(); }
  // ---- butterflies by day ----
  const bfTex = canvasTex(64, 64, (g) => { const cols = ['#ff9ad2', '#ffd35c']; for (const sx of [-1, 1]) { g.fillStyle = cols[0]; g.beginPath(); g.ellipse(32 + sx * 13, 24, 13, 15, sx * 0.4, 0, TAU); g.fill(); g.fillStyle = cols[1]; g.beginPath(); g.ellipse(32 + sx * 10, 44, 9, 10, -sx * 0.3, 0, TAU); g.fill(); } g.fillStyle = '#3a2a4a'; g.fillRect(30, 16, 4, 34); }, { repeat: false });
  const bflies = [];
  for (let i = 0; i < 14; i++) {
    // (version 44: two wings that flap, instead of a flat picture)
    const s = butterfly(bfTex, new THREE.Color().setHSL(rand(0, 1), 0.6, 0.78)); s.scale.setScalar(1.25);   // (not in the scene: drawn through BFI below, version 98)
    const home = i < 9 ? V3(rand(-11, 11), 0.7, rand(17.5, 24.5)) : V3(rand(-3.5, 3.5), 1.1, rand(2, 10));
    bflies.push({ s, home, ph: rand(0, 10), last: home.clone() });
  }
  // (version 98) all the butterflies are drawn as three instanced meshes, each butterfly in its own colour: three
  // drawing steps instead of forty-two. Each butterfly's group still works out where its wings are.
  const BFI = bflies[0].s.children.map((m, k) => { const im = new THREE.InstancedMesh(m.geometry, k < 2 ? m.material.clone() : m.material, bflies.length); if (k < 2) im.material.color.set(0xffffff); im.frustumCulled = false; im.userData.noAO = true; scene.add(im); return im; });
  bflies.forEach((b, i) => { BFI[0].setColorAt(i, b.s.children[0].material.color); BFI[1].setColorAt(i, b.s.children[1].material.color); });
  for (const im of BFI.slice(0, 2)) im.instanceColor.needsUpdate = true;
  function update(dt, t, night, pxPerUnit) {
    glow.mat.uniforms.uScale.value = soft.mat.uniforms.uScale.value = pxPerUnit;
    stepSys(glow, dt, t); stepSys(soft, dt, t);
    for (const z of zs) { if (z.life <= 0) continue; z.life -= dt; const k = 1 - z.life / 2.2; z.s.position.y += dt * 0.45; z.s.position.x = z.x0 + Math.sin(k * 6) * 0.15; z.s.scale.setScalar(0.25 + k * 0.35); z.s.material.opacity = Math.min(1, k * 5) * (1 - smoothstep(0.65, 1, k)); if (z.life <= 0) z.s.visible = false; }
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.life -= dt; f.v.y -= 7 * dt; f.g.position.addScaledVector(f.v, dt); if (f.g.position.y < 0.05) { f.g.position.y = 0.05; f.v.set(0, 0, 0); } f.g.rotation.x += f.spin * dt * (f.v.y ? 1 : 0); if (f.life < 0.5) f.g.scale.setScalar(Math.max(0.01, f.life * 2)); if (f.life <= 0) { scene.remove(f.g); flying.splice(i, 1); } }
    for (const r of tapRings) { if (r.life <= 0) continue; r.life -= dt; const k = 1 - Math.max(0, r.life) / r.max, e = 1 - (1 - k) * (1 - k); r.m.scale.setScalar(0.45 + e * 1.45); r.m.material.opacity = 0.85 * (1 - k) * (1 - k * 0.4); if (r.life <= 0) r.m.visible = false; }
    for (let i = streaks.length - 1; i >= 0; i--) { const s = streaks[i]; s.life -= dt; s.p.addScaledVector(s.v, dt); for (let k = 0; k < 3; k++) emit('trail', s.p.clone().add(V3(rand(-0.05, 0.05), rand(-0.05, 0.05), rand(-0.05, 0.05))), { color: 0xfff2c0, scale: 1.6 }); if (s.life <= 0) streaks.splice(i, 1); }
    batBoost = Math.max(0, batBoost - dt);
    const showBats = night > 0.55 || batBoost > 0;
    for (const b of bats) {
      b.g.visible = showBats;
      if (!showBats) continue;
      const boost = batBoost > 0 ? 1.8 : 1;
      b.ph += dt * b.sp * boost;
      const r = b.r * (batBoost > 0 ? 1.4 : 1), h = b.h + Math.sin(t * 1.3 + b.ph) * 0.8;
      b.g.position.set(OUTER.cragTop.x + Math.cos(b.ph) * r * 0.55, h + OUTER.cragTop.y - 8, OUTER.cragTop.z + Math.sin(b.ph) * r * 0.55);   // (round the Witch's Tower on the crag: version 101)
      b.g.rotation.y = -b.ph; const f = Math.sin(t * 22 + b.ph * 5) * 0.9; b.wl.rotation.z = f; b.wr.rotation.z = -f;
    }
    const day = 1 - night;
    for (const b of bflies) {
      b.s.visible = day > 0.4;
      if (!b.s.visible) continue;
      b.ph += dt;
      b.last.copy(b.s.position);
      b.s.position.set(b.home.x + Math.sin(b.ph * 0.6) * 2.2, b.home.y + Math.sin(b.ph * 1.7) * 0.35 + 0.2, b.home.z + Math.sin(b.ph * 0.45 + 1) * 1.8);
      const dx = b.s.position.x - b.last.x, dz = b.s.position.z - b.last.z; if (dx * dx + dz * dz > 1e-6) b.s.rotation.y = Math.atan2(dx, dz);
      b.s.userData.flap(t * 13 + b.ph);
    }
    { const on = day > 0.4; for (const im of BFI) im.count = on ? bflies.length : 0;
      if (on) { bflies.forEach((b, i) => { b.s.updateMatrixWorld(true); b.s.children.forEach((m, k) => BFI[k].setMatrixAt(i, m.matrixWorld)); }); for (const im of BFI) im.instanceMatrix.needsUpdate = true; } }
    if (night > 0.5 && Math.random() < dt * 5 * night) {
      const where = Math.random();
      const p = where < 0.4 ? V3(rand(-4.5, 4.5), rand(0.5, 1.8), rand(1, 11)) : where < 0.8 ? V3(rand(-12, 12), rand(0.4, 1.6), rand(17, 24)) : V3(rand(-20, 20), rand(0.2, 1.2), pick([-15.5, 15.2]));
      emit('firefly', p);
    }
  }
  return { emit, burst, ring, update, zzz, cookie, shootingStar, batBurst };
})();

// ---------- recorded voices (assets/voices/index.json maps each role's line text to a clip) ----------
const Voices = {
  map: {}, loaded: false,
  load() { if (location.protocol === 'file:') return; fetch('assets/voices/index.json').then((r) => (r.ok ? r.json() : {})).then((m) => { this.map = m || {}; this.loaded = Object.keys(this.map).length > 0; }).catch(() => { /* no recordings: browser speech only */ }); },
  url(role, text) { const f = this.map[role] && this.map[role][text]; return f ? 'assets/voices/' + f : null; },
  has(role, text) { return !!(this.map[role] && this.map[role][text]); },
};
// per-voice touch-ups on top of the loudness levelling: Clementine's voice is bright, so it's a little softer
const VOICE_TONE = { clementine: { gain: 0.85, lowpass: 6500 } };
// pick a line (filled in by `fill`), preferring ones that have a recording so a friend doesn't switch
// between their recorded and robot voice
function pickLine(id, pool, fill = (t) => t) {
  const all = pool.map(fill), rec = all.filter((t) => Voices.has(id, t));
  return pick(rec.length ? rec : all);
}

// ---------- speech: one voice per character, a queue, speech bubbles ----------
const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Deranged|Hysterical|Princess/i;
const Speech = {
  ok: 'speechSynthesis' in window, voices: [], queue: [], cur: null, muted: false, assigned: {},
  init() {
    if (!this.ok) return;
    const load = () => { this.voices = speechSynthesis.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang) && !NOVELTY.test(v.name)); this.assign(); };
    load(); speechSynthesis.onvoiceschanged = load;
  },
  assign() {
    const used = new Set(); this.assigned = {};
    const people = [...DEFS.map((d) => [d.id, d.voice]), ['narrator', { prefer: ['Daniel', 'Google UK English Male', 'Arthur', 'Oliver', 'Samantha', 'Alex'], pitch: 1.0, rate: 0.95 }]];
    for (const [id, v] of people) {
      if (v.recordedOnly) continue;
      let pickV = null;
      for (const p of v.prefer) { const c = this.voices.find((x) => x.name === p || x.name.startsWith(p + ' ') || x.name.startsWith(p)); if (c && !used.has(c.name)) { pickV = c; break; } }
      if (!pickV) for (const p of v.prefer) { const c = this.voices.find((x) => x.name.startsWith(p)); if (c) { pickV = c; break; } }
      if (!pickV) pickV = this.voices.find((x) => x.localService && !used.has(x.name)) || this.voices[0] || null;
      if (pickV) used.add(pickV.name);
      this.assigned[id] = { voice: pickV, pitch: v.pitch, rate: v.rate };
    }
  },
  // item: { who (agent or 'narrator'), text, pri }
  say(who, text, pri = 1, onEnd, menu = false) {
    const item = { who, text, pri, onEnd, menu };
    // (version 138) while a menu holds the world still, only the menu's own voices speak (the storybook reading, the
    // Magic Mirror, the map); anything the world says is held, the newest few, and said when the menu closes
    if (this.frozen && !menu && this.asking()) item.menu = menu = true;   // (a choice panel's question and choices are read aloud)
    if (this.frozen && !menu) {
      if (pri < 2 || this.held.some((q) => q.who === who && q.text === text)) { onEnd && onEnd(); return false; }
      this.held.push(item); while (this.held.length > 3) { const d = this.held.shift(); d.onEnd && d.onEnd(); }
      return true;
    }
    // (version 96) the same line never waits twice, and a friend tapped again and again has only their newest line
    // waiting: the rest are dropped, instead of piling up and being said fifty times in a row
    const same = (q) => q.who === who && q.text === text;
    // (version 116, Sam: "can we not hear other people's comments even when we're far away from them?") a friend who is
    // somewhere else, or far from where the camera looks, isn't heard: their idle chatter is dropped, and what they do say
    // gets quieter with distance (see hearing)
    if (who !== 'narrator' && pri < 3 && hearing(who) < 0.15) { onEnd && onEnd(); return false; }
    if ((this.cur && same(this.cur)) || this.queue.some(same)) { onEnd && onEnd(); return false; }
    if (who !== 'narrator') { const mine = this.queue.findIndex((q) => q.who === who && !q.onEnd); if (mine >= 0) this.queue.splice(mine, 1); }
    if (pri >= 3) {
      const dropped = this.queue.filter((q) => q.pri < 3); this.queue = this.queue.filter((q) => q.pri >= 3);
      dropped.forEach((q) => q.onEnd && q.onEnd());
      if (this.cur && this.cur.pri < 3) { this.queue.unshift(item); this.stopCurrent(); setTimeout(() => this.next(), 160); return true; }
    } else if (this.queue.length >= 3) { const low = this.queue.findIndex((q) => q.pri <= pri); if (low >= 0) { const [d] = this.queue.splice(low, 1); d.onEnd && d.onEnd(); } else return false; }
    this.queue.push(item); this.next(); return true;
  },
  narrate(text, pri = 2) { this.say('narrator', text, pri); },
  // (version 138) the hard pause: what is being said stops where it is and waits, to be said again from the start
  frozen: false, held: [],
  asking() { const on = (id) => !!document.getElementById(id)?.classList.contains('on'); return on('moment') || on('gift') || on('adv-letter'); },
  freeze() {
    if (this.frozen) return; this.frozen = true;
    if (this.asking()) { if (this.cur) this.cur.menu = true; for (const q of this.queue) q.menu = true; return; }   // (it is the panel's own voice)
    const c = this.cur; if (!c || c.menu) return;
    this.cur = null; clearTimeout(c.timer); AudioSys.duck(false);
    if (c.src) { try { c.src.stop(); } catch (e) { /* already stopped */ } }
    if (this.ok) { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    UI.hideBubble(c.who); c.src = null; this.held.unshift(c);
  },
  thaw() {
    if (!this.frozen) return; this.frozen = false;
    this.queue.push(...this.held); this.held = [];
    setTimeout(() => this.next(), 400);
  },
  stopCurrent() {
    if (!this.cur) return; const c = this.cur; this.cur = null; clearTimeout(c.timer); this.holdUntil = performance.now() + 150;
    if (c.src) { try { c.src.stop(); } catch (e) { /* already stopped */ } }
    if (this.ok) { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    UI.hideBubble(c.who); c.onEnd && c.onEnd();
  },
  next() {
    if (this.cur || !this.queue.length) return;
    if (this.holdUntil && performance.now() < this.holdUntil) { setTimeout(() => this.next(), this.holdUntil - performance.now() + 5); return; }
    const mi = this.frozen ? this.queue.findIndex((q) => q.menu) : 0; if (mi < 0) return;   // (frozen: only the menu's own lines)
    const it = this.cur = this.queue.splice(mi, 1)[0];
    const speakText = it.text.replace(/\bz{2,}\b\.*/gi, '').replace(/\.\.\./g, ', ').trim();
    UI.showBubble(it.who, it.text);
    AudioSys.duck(true);
    const done = () => {
      if (this.cur !== it) return;
      clearTimeout(it.timer); this.cur = null; AudioSys.duck(false);
      setTimeout(() => UI.hideBubble(it.who, it.text), 700);
      it.onEnd && it.onEnd();
      setTimeout(() => this.next(), 260);
    };
    const est = 1.2 + it.text.length * 0.075;
    it.timer = setTimeout(done, (est + 2.5) * 1000);
    const key = it.who === 'narrator' ? 'narrator' : it.who.id;
    const clip = Voices.url(key, it.text);
    if (clip && AudioSys.ok && !this.muted && speakText) {
      AudioSys.loadClip(clip).then((buf) => {
        if (this.cur !== it) return;
        clearTimeout(it.timer); it.timer = setTimeout(done, (buf.duration + 3) * 1000);
        const tone = VOICE_TONE[key] || {}, h = it.who === 'narrator' ? 1 : Math.max(0.25, hearing(it.who));
        it.src = AudioSys.playClip(buf, done, { ...tone, gain: (tone.gain ?? 1) * h });
      }).catch(() => { if (this.cur === it) this.speakTTS(it, speakText, key, done, est); });
      return;
    }
    this.speakTTS(it, speakText, key, done, est);
  },
  // The browser's own speech sounds robotic beside the recorded voices (Sam, version 42), so it is only used when
  // there are no recordings at all (the page opened from disk); a line that has no recording shows its bubble quietly.
  speakTTS(it, speakText, key, done, est) {
    if (!this.ok || this.muted || !speakText || Voices.loaded || it.who.def?.voice?.recordedOnly) { clearTimeout(it.timer); it.timer = setTimeout(done, est * 1000); return; }
    try {
      const u = new SpeechSynthesisUtterance(speakText);
      const a = this.assigned[key] || {};
      if (a.voice) u.voice = a.voice; u.pitch = a.pitch ?? 1; u.rate = a.rate ?? 1; u.volume = 1;
      u.onend = done; u.onerror = done;
      it.u = u; speechSynthesis.speak(u);
    } catch (e) { clearTimeout(it.timer); it.timer = setTimeout(done, est * 1000); }
  },
  setMuted(m) { this.muted = m; if (m && this.ok) { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } } if (m && this.cur && this.cur.src) { try { this.cur.src.stop(); } catch (e) { /* ignore */ } } },
};
const AGENTS = [];
// The seven castle friends are selected by default for tea. The tray and Everyone include visitors too.
const FRIENDS = () => AGENTS.filter((a) => !a.def.tier);
// everyone in the bar at the bottom, in its order (version 94: the village folk are in it too, no longer in a panel of
// their own; Clementine first, as the one you play most)
const BAR = () => [...AGENTS.filter((a) => a.id === 'clementine'), ...AGENTS.filter((a) => a.id !== 'clementine')];
const fillLine = (s, other, room) => s.replace('{name}', other ? other.def.short : '').replace('{tod}', SLOT_WORD[Day.slot]).replace('{room}', room ? roomWord(room) : 'castle');
// how well a friend is heard from where the camera looks: 0 in another place, 1 close by, fading out beyond the middle
// of the picture (version 116)
function hearing(who) {
  const p = who.anchor || (who.root && who.root.position); if (!p) return 1;
  if (viewOf(p.x, p.z) !== View.place) return 0;
  const d = Math.hypot(p.x - Cam.target.x, p.z - Cam.target.z), R = Math.max(8, Cam.view * 0.55);
  return d < R ? 1 : clamp(1 - (d - R) / R, 0, 1);
}
function sayLine(a, text, pri = 1, opts = {}) {
  const who = opts.at ? { id: a.id, def: a.def, anchor: opts.at } : a;
  return Speech.say(who, text, pri, opts.onEnd);
}

// ---------- routes ----------
// Between the castle and another place (see src/engine/places.js): walk to the place's door in the castle, through its
// portal (the steps either side are marked `transit` so a new order never strands anyone halfway, and one `warp`
// jumps between the two plots), then across its open floor; the reverse on the way out. The castle is the hub, so a
// trip between two other places goes out of one, across the castle and into the other.
function planRoute(start, level, spot) {
  const out = [], ap = spot.approach, from = placeAt(start.x, start.z), to = placeAt(spot.pos.x, spot.pos.z);
  if (from !== CASTLE || to !== CASTLE) {
    if (from === to) out.push(...placeWalk(start, ap, to));
    else {
      // Places sit inside places (the inn in the village, the village off the castle): climb out through each door to
      // the nearest place both ends share, then walk in through each door down to the one wanted (version 37).
      const up = placeChain(from), down = placeChain(to), shared = up.find((p) => down.includes(p));
      let cur = start, lv = level;
      for (const p of up) { if (p === shared) break; out.push(...placeWalk(cur, p.portal.foot, p), ...portalOut(p)); cur = p.portal.outside; lv = 0; }
      for (const p of down.slice(0, down.indexOf(shared)).reverse()) {
        const outer = PLACES[p.parent || 'castle'];
        if (outer === CASTLE) { const r = planRoute(cur, lv, { level: 0, approach: p.portal.outside, pos: p.portal.outside }); if (!r) return null; out.push(...r); }
        else out.push(...placeWalk(cur, p.portal.outside, outer));
        out.push(...portalIn(p)); cur = p.portal.foot; lv = 0;
      }
      if (to === CASTLE) { const r = planRoute(cur, lv, spot); if (!r) return null; out.push(...r); return out; }   // the castle's own walking adds the last step
      out.push(...placeWalk(cur, ap, to));
    }
    if (spot.pos.distanceTo(ap) > 0.02) out.push({ p: spot.pos.clone(), hop: spot.hop || 0.001 });
    return out;
  }
  const g = groundPath(start.x, start.z, ap.x, ap.z); if (!g) return null;
  for (let i = 1; i < g.length; i++) out.push({ p: V3(g[i][0], 0, g[i][1]) });
  if (spot.pos.distanceTo(ap) > 0.02) out.push({ p: spot.pos.clone(), hop: spot.hop || 0.001 });
  return out;
}
function chooseSpot(agent, room, verb) {
  let best = null, bs = -1e9;
  const sp = agent.def.species, v = resolveVerb(sp, verb);
  for (const s of SPOTS) {
    if (s.room !== room || !s.sp.includes(sp) || s.tea || s.onlyChosen) continue;   // tea seats and onlyChosen spots are only used when picked on purpose
    if (s.occupant && s.occupant !== agent) continue;
    let sc = Math.random() * 0.6;
    if (v && (s.verbs.includes(v) || s.verbs.includes(verb))) sc += 3;
    if (s.owner === agent.id) sc += 2.5; else if (s.owner) sc -= 1.2;
    if (agent.spot === s) sc += 0.4;
    if (sc > bs) { bs = sc; best = s; }
  }
  return best || wanderSpot(room);
}
function performedVerb(agent, spot, verb) {
  const sp = agent.def.species, v = resolveVerb(sp, verb);
  if (v === 'sing') return v;
  if (v && (spot.verbs.includes(v) || spot.verbs.includes(verb))) return v;
  return resolveVerb(sp, spot.verbs[0]) || 'idle';
}

// ---------- the agent ----------
function optimizeRig(R) {
  if (R.noOptimize) return;   // model-file rigs are already one skinned mesh
  const P = R.props || {};
  const nodes = [R.body, R.head, R.armL, R.armR, R.tail, R.cape, R.mouth, P.hat, ...(R.keep || []), ...(R.legs || []), ...(R.wings || []), ...(R.eyes || []), ...(R.feet || [])].filter(Boolean);
  const set = new Set(nodes);
  for (const n of nodes) if (!n.isMesh) flattenInto(n, (c) => set.has(c));
}
const ringGeo = new THREE.RingGeometry(0.55, 0.72, 36); ringGeo.rotateX(-Math.PI / 2);
class Agent {
  constructor(def) {
    this.def = def; this.id = def.id; this.species = def.species;
    this.rig = BUILDERS[def.id](); this.root = this.rig.root; scene.add(this.root);
    this.root.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; });
    optimizeRig(this.rig);
    this.pos = V3(); this.faceCur = 0; this.faceTarget = 0; this.level = 0;
    this.mode = 'act'; this.verb = 'idle'; this.path = []; this.pi = 0; this.spot = null; this.dest = null;
    this.seed = Math.random() * 10; this.walkPh = 0; this.blinkT = rand(2, 5); this.blink = 0; this.verbT = 0;
    this.pose = { by: 0, brx: 0, brz: 0, hx: 0, hy: 0, hz: 0, aLx: 0, aLz: 0.12, aRx: 0, aRz: -0.12, lie: 0, sink: 0, fold: 0, spin: 0, lap: 0 };
    this.offset = V3(); this.offTarget = V3(); this.greetT = 0; this.faceOverride = null;
    this.lastGreet = {}; this.manualHold = 0; this.depart = 0; this.pending = null; this.fxT = 0; this.selected = false; this.hover = false;
    // click target
    const hitGeo = this.species === 'q' ? new THREE.SphereGeometry(0.75, 10, 8) : new THREE.CapsuleGeometry(this.species === 'f' ? 0.45 : 0.48, this.species === 'f' ? 0.3 : 1.0, 4, 8);
    this.hit = new THREE.Mesh(hitGeo, HIT_MAT); this.hit.position.y = this.species === 'q' ? 0.7 : this.species === 'f' ? 0.95 : 0.95; this.hit.userData.agent = this; this.root.add(this.hit);
    if (this.species === 'q') this.hit.scale.set(0.9, 0.9, 1.2);
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe39a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    this.ring.renderOrder = 4; scene.add(this.ring);
    this.headTop = new THREE.Object3D(); this.root.add(this.headTop); this.headTop.position.y = this.rig.height;
    if (this.species !== 'q') addTeacup(this);
    this.toastT = 0; this.sadT = 0; this.nudge = V3();
  }
  get room() { return this._room; }
  placeAt(spot, verb) {
    if (this.spot && this.spot.occupant === this) this.spot.occupant = null;
    this.spot = spot; if (!spot.temp) spot.occupant = this;
    this.pos.copy(spot.pos); this.level = spot.level || 0; this.faceCur = this.faceTarget = spot.face;
    this.mode = 'act'; this.dest = null; this.setVerb(performedVerb(this, spot, verb));
  }
  goTo(room, { verb = null, delay = 0, spot: chosen = null } = {}) {
    if (this.ride) return false;   // (riding: they get off where it stops, version 128)
    const spot = chosen || chooseSpot(this, room, verb); if (!spot) return false;
    this.destVerb = verb;
    if (this.spot && this.spot !== spot && this.spot.occupant === this) this.spot.occupant = null;
    if (this.spot === spot && this.mode === 'act') { if (!spot.temp) spot.occupant = this; this.setVerb(performedVerb(this, spot, verb)); this.dest = null; return 'same'; }
    if (this.dest && this.dest !== spot && this.dest.occupant === this) this.dest.occupant = null;
    if (!spot.temp) spot.occupant = this;
    this.dest = spot;
    if (delay > 0) { this.pending = spot; this.depart = delay; return true; }
    return this.startRoute(spot);
  }
  startRoute(spot) {
    const pts = []; let start = this.pos.clone();
    const leaving = this.spot;
    const cur = this.mode === 'walk' && this.path[this.pi];
    // partway between the castle and the dungeon: finish going down (or up) first
    if (cur && cur.transit) { let j = this.pi; while (j < this.path.length && this.path[j].transit) pts.push(this.path[j++]); start = pts[pts.length - 1].p.clone(); }
    if (leaving && this.mode === 'act' && leaving.approach && leaving.approach.distanceTo(this.pos) > 0.05) { pts.push({ p: leaving.approach.clone(), hop: leaving.hop || 0.001 }); start = leaving.approach.clone(); }
    const level = start.y > 2.4 ? 1 : 0;
    const route = planRoute(start, level, spot);
    if (!route) { console.warn('no route', this.id, spot.room); this.dest = null; if (spot.occupant === this) spot.occupant = null; return false; }
    if (leaving && leaving !== spot && leaving.occupant === this) leaving.occupant = null;
    pts.push(...route);
    this.path = pts; this.pi = 0; this.mode = 'walk'; this.spot = null; this.nudge.set(0, 0, 0); this.hopState = null; this.verb = 'walk'; this.offTarget.set(0, 0, 0);
    return true;
  }
  arrive() {
    const s = this.dest || this.spot; this.dest = null; this.path = []; this.pi = 0; this.hurry = 0;
    this.spot = s; this.mode = 'act'; this.pos.copy(s.pos); this.level = s.level || 0;
    this.faceTarget = s.face;
    this.setVerb(performedVerb(this, s, this.destVerb));
    onArrive(this);
    if (s.onReach) { const f = s.onReach; s.onReach = null; f(this); }   // (sent to play with something: version 121)
  }
  setVerb(v) {
    this.verb = v; this.verbT = 0; this.fxT = 0;
    if (v === 'rainbow') setRainbow('throne', 2);
  }
  // does going on to waypoint wp cross the drawbridge (or the gate passage), which has to be down first?
  crossesBridge(wp) {
    const here = regionAt(this.pos.x, this.pos.z), there = regionAt(wp.p.x, wp.p.z);
    // outside the walls: the bridge, the meadow, and the road beyond it (which is off the castle's floor plan)
    const out = (r, p) => r === 'gate' || r === 'bridge' || r === 'meadow' || p.z > GZ0 + GH;   // (the gate passage too: wait in the courtyard, not under the portcullis)
    const onPlot = placeOf(this.pos.x, this.pos.z) === 'castle' && placeOf(wp.p.x, wp.p.z) === 'castle';
    return onPlot && (out(here, this.pos) !== out(there, wp.p) || here === 'bridge' || there === 'bridge');
  }
  stepPath(dt) {
    if (this.pi >= this.path.length) { this.arrive(); return; }
    const wp = this.path[this.pi];
    if (this.level === 0 && !wp.hop && this.crossesBridge(wp) && !bridgeOpen()) {
      if (!BRIDGE.want) { setBridge(true); AudioSys.chain(3.2); }
      this.mode = 'wait'; this.faceTarget = Math.atan2(wp.p.x - this.pos.x, wp.p.z - this.pos.z); return;
    }
    if (wp.warp) { this.pos.copy(wp.p); this.pi++; onWarp(this); return; }
    this.mode = 'walk';
    const sp = this.def.speed * (wp.stair || wp.transit ? 0.7 : 1) * (this.hurry || 1);   // (sent from the Places sheet, they hurry: version 124)
    if (wp.hop) {
      if (!this.hopState) { const len = Math.max(0.4, this.pos.distanceTo(wp.p)); this.hopState = { from: this.pos.clone(), t: 0, len }; }
      const hs = this.hopState; hs.t = Math.min(1, hs.t + dt * sp * 0.6 / hs.len);
      this.pos.lerpVectors(hs.from, wp.p, hs.t); this.pos.y += Math.sin(hs.t * Math.PI) * wp.hop;
      const dx = wp.p.x - hs.from.x, dz = wp.p.z - hs.from.z; if (Math.hypot(dx, dz) > 0.15) this.faceTarget = Math.atan2(dx, dz);
      if (hs.t >= 1) { this.hopState = null; this.pi++; }
      this.walkPh += dt * sp * 3;
      return;
    }
    // (version 142) reaching a corner of the route, the rest of this frame's step carries on along the next stretch,
    // so a friend keeps an even pace instead of pausing for a moment at every corner (the camera shook with them)
    let left = sp * dt, w = wp;
    for (;;) {
      const d = w.p.clone().sub(this.pos), dist = d.length();
      if (Math.hypot(d.x, d.z) > 0.03) this.faceTarget = Math.atan2(d.x, d.z);
      if (dist > left) { this.pos.addScaledVector(d, left / dist); break; }
      this.pos.copy(w.p); this.pi++; left -= dist;
      const nx = this.path[this.pi];
      if (!nx || left < 1e-5 || nx.hop || nx.warp || !!nx.stair !== !!w.stair || !!nx.transit !== !!w.transit || (this.level === 0 && this.crossesBridge(nx) && !bridgeOpen())) break;
      w = nx;
    }
    this.walkPh += dt * sp * 4.0;
    this.level = this.pos.y > 2.4 ? 1 : 0;
    if (this.species === 'f' && Math.random() < dt * 14) FX.emit('trail', this.root.position.clone().add(V3(0, 0.75, 0)));
  }
  // Mochi turns into his dragon form and back (see dragonCheck)
  setDragon(on) {
    const base = this.baseRig || (this.baseRig = this.rig); if (!base.dragon) return;
    const target = on ? base.dragon : base; if (this.rig === target) return;
    const p = this.root.position.clone().add(V3(0, 0.8, 0));
    FX.burst('star', p, 30); FX.burst('sparkle', p, 30, { color: 0xffb030 }); FX.burst('ember', p, 16);
    base.model.visible = !on; base.dragon.model.visible = on;
    this.rig = target; this.dragon = on; this.headTop.position.y = target.height; this.hit.scale.setScalar(on ? 1.5 : 1);
    if (on) AudioSys.roar(); else AudioSys.poof();
  }
  lookAtAgent(o) { this.faceOverride = Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  doGreet() { this.greetT = 1.6; greetFX(this); }
  update(dt, t) {
    if (this.depart > 0) { this.depart -= dt; if (this.depart <= 0 && this.pending) { const s = this.pending; this.pending = null; if (this.dest === s) this.startRoute(s); } }
    if (this.mode === 'walk' || this.mode === 'wait') this.stepPath(dt);
    else this.verbT += dt;
    this.greetT = Math.max(0, this.greetT - dt); this.toastT = Math.max(0, this.toastT - dt); this.sadT = Math.max(0, this.sadT - dt);
    if (this.greetT <= 0) this.faceOverride = null;
    this._room = roomAt(this.pos.x, this.pos.z, this.pos.y);
    // facing
    const ft = this.faceOverride ?? this.faceTarget;
    this.faceCur = dampAngle(this.faceCur, ft, this.mode === 'walk' ? 10 : 6, dt);
    // prance / fly patterns (offsets around the spot)
    this.offTarget.set(0, 0, 0);
    if (this.mode === 'act' && this.greetT <= 0) {
      if (this.verb === 'prance') { const a = t * 1.3 + this.seed; this.offTarget.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3); this.faceOverride = a + Math.PI; this.faceCur = dampAngle(this.faceCur, a + Math.PI, 8, dt); }
      if (this.verb === 'water' && this.species === 'f') { const s = Math.sin(t * 0.9 + this.seed) * 0.55; this.offTarget.set(Math.cos(this.spot?.face || 0) * s, 0, -Math.sin(this.spot?.face || 0) * s); }
    }
    this.offset.x = damp(this.offset.x, this.offTarget.x, 3, dt); this.offset.z = damp(this.offset.z, this.offTarget.z, 3, dt);
    this.root.position.copy(this.pos).add(this.offset).add(this.nudge);
    const gy = groundAt(this.root.position.x, this.root.position.z); this.root.position.y += gy;   // (up a hill: the witch's crag, version 117)
    this.root.rotation.y = this.faceCur;
    if (this.ride) {   // (version 128: riding in the balloon, the boat, the mine cart or the carriage, wherever it goes)
      const R = this.ride; R.obj.updateWorldMatrix(true, false); this.root.position.copy(R.off).applyMatrix4(R.obj.matrixWorld);
      this.pos.set(this.root.position.x, 0, this.root.position.z); R.obj.getWorldQuaternion(_rq); this.faceCur = _re.setFromQuaternion(_rq, 'YXZ').y + (R.ry || 0); this.root.rotation.y = this.faceCur;
    }
    if (this.species === 'q') this.animQuad(dt, t); else this.animHuman(dt, t);
    this.activityFX(dt, t);
    // selection ring & hover
    const rk = this.selected ? 0.9 : this.hover ? 0.45 : 0;
    this.ring.material.opacity = damp(this.ring.material.opacity, rk * (0.75 + 0.25 * Math.sin(t * 5)), 10, dt);
    this.ring.position.set(this.root.position.x, this.pos.y + gy + 0.04, this.root.position.z);
    this.ring.scale.setScalar(this.species === 'f' ? 0.7 : this.species === 'q' ? 1.15 : 1);
    this.ring.visible = this.ring.material.opacity > 0.01 && !this.ride;
    const s = damp(this.root.scale.x, this.hover || this.selected ? 1.06 : 1, 10, dt); this.root.scale.setScalar(s);
    // blinking & talking
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 0.14; this.blinkT = rand(2.2, 5); }
    this.blink = Math.max(0, this.blink - dt);
    const asleep = this.mode === 'act' && (this.verb === 'sleep' || this.verb === 'nap' || (this.verb === 'bathe' && this.id === 'mochi'));
    const eyeY = asleep ? 0.12 : this.blink > 0 ? 0.12 : 1;
    for (const e of this.rig.eyes) e.scale.y = damp(e.scale.y, eyeY, 30, dt);
    const talking = Speech.cur && (Speech.cur.who === this || (Speech.cur.who.id === this.id && Speech.cur.who.anchor == null));
    if (this.rig.mouth) this.rig.mouth.scale.y = talking ? 1 + Math.abs(Math.sin(t * 16)) * 1.4 : damp(this.rig.mouth.scale.y, 1, 10, dt);
  }
  animHuman(dt, t) {
    const R = this.rig, P = this.pose, fairy = this.species === 'f';
    const T = { by: 0, brx: 0, brz: 0, hx: 0, hy: 0, hz: 0, aLx: 0, aLz: 0.12, aRx: 0, aRz: -0.12, lie: 0, sink: 0, fold: 0, spin: 0, lap: 0 };
    const atTea = this.mode === 'act' && this.verb === 'tea';
    const v = this.greetT > 0 && !atTea ? 'greet' : this.mode === 'act' ? this.verb : this.mode;
    let sip = 0;
    const w = Math.sin(t * 1.7 + this.seed);
    switch (v) {
      case 'walk': { const p = this.walkPh; T.by = Math.abs(Math.sin(p)) * 0.05; T.aLx = Math.sin(p) * 0.55; T.aRx = -Math.sin(p) * 0.55; T.brz = Math.sin(p) * 0.035; if (fairy) { T.brx = 0.3; T.aLx = -0.4; T.aRx = -0.4; T.aLz = 0.6; T.aRz = -0.6; T.by = 0; } break; }
      case 'wait': case 'idle': case 'look': T.by = w * 0.01; T.hy = Math.sin(t * 0.45 + this.seed) * 0.35; if (v === 'look') { T.hx = -0.12; T.aLx = -0.25; T.aRx = -0.25; } break;
      case 'sit': T.sink = R.sitSink ?? 0.3; T.brx = R.sitSink ? -0.12 : 0; T.aLx = -0.7; T.aRx = -0.7; T.aLz = 0.35; T.aRz = -0.35; T.hy = Math.sin(t * 0.4) * 0.25; break;
      case 'nap': T.sink = 0.3; T.aLx = -0.7; T.aRx = -0.7; T.aLz = 0.3; T.aRz = -0.3; T.hz = 0.35; T.hx = 0.2; T.by = Math.sin(t * 1.2) * 0.01; break;
      case 'sleep': T.lie = fairy ? 0.6 : 1; T.aLz = 0.25; T.aRz = -0.25; break;
      case 'eat': { const k = (Math.sin(t * 3.2 + this.seed) + 1) / 2; T.sink = this.spot && this.spot.pose === 'stool' ? 0.27 : 0; T.aRx = -1.7 - k * 0.7; T.aRz = -0.25; T.aLx = -0.7; T.hx = 0.05 + k * 0.1; break; }
      case 'stir': case 'brew': T.aRx = -1.15 + Math.sin(t * 3.4) * 0.28; T.aRz = -0.25 + Math.cos(t * 3.4) * 0.3; T.aLx = -0.9; T.aLz = 0.2; T.hx = 0.3; T.brx = 0.12; break;
      case 'bake': { const k = (Math.sin(t * 1.8) + 1) / 2; T.aLx = T.aRx = -1.3 - k * 0.3; T.brx = 0.08 + k * 0.14; T.hx = 0.1; break; }
      case 'magic': T.aLx = T.aRx = -2.7 + Math.sin(t * 2.2) * 0.2; T.aLz = 0.45; T.aRz = -0.45; T.by = 0.04 + Math.sin(t * 2.2) * 0.05; T.hx = -0.25; T.brz = Math.sin(t * 1.1) * 0.08; break;
      case 'dance': case 'play': if (this.spot && this.spot.pose === 'rock') { const k = Math.sin(t * 3.2); T.sink = 0.3; T.brx = k * 0.18; T.aLx = T.aRx = -1.0; T.aLz = 0.3; T.aRz = -0.3; T.by = k * 0.04; break; }
        T.spin = 1; T.by = Math.abs(Math.sin(t * 5)) * 0.12; T.aLz = 1.3 + Math.sin(t * 5) * 0.3; T.aRz = -1.3 - Math.sin(t * 5) * 0.3; break;
      case 'brush': T.aRx = -2.5; T.aRz = -0.25 + Math.sin(t * 7) * 0.2; T.aLx = -0.4; T.hz = Math.sin(t * 1.4) * 0.12; if (fairy) { T.aLx = -1.2; T.aRx = -1.4 + Math.sin(t * 8) * 0.3; } break;
      case 'read': T.aLx = T.aRx = -1.15; T.aLz = 0.35; T.aRz = -0.35; T.hx = 0.35; if (this.spot && this.spot.pose === 'bench') T.sink = R.sitSink ?? 0.3; break;   // on a seat, sitting down
      case 'water': T.aRx = -1.1 + Math.sin(t * 6) * 0.15; T.aLz = 0.5; T.brx = 0.15; break;
      case 'stargaze': T.brx = 0.12; T.hx = -0.4; T.aLx = T.aRx = -1.35; T.aLz = 0.2; T.aRz = -0.2; break;
      case 'ride': T.aLx = -0.4; T.aLz = 2.1 + Math.sin(t * 7) * 0.35; T.aRx = -0.6; T.aRz = -0.3; T.by = Math.sin(t * 2.2) * 0.03; T.hy = Math.sin(t * 0.7) * 0.4; break;   // (version 128: waving from the balloon, the boat or the cart)
      case 'splash': { const k = Math.sin(t * 6); T.aLx = T.aRx = -1.3 + k * 0.5; T.aLz = 0.3; T.aRz = -0.3; T.hy = Math.sin(t * 2) * 0.3; break; }
      case 'sing': T.aRx = -1.45; T.aRz = -0.3; T.aLz = 0.9 + Math.sin(t * 1.4) * 0.35; T.aLx = -0.5; T.brz = Math.sin(t * 1.2) * 0.06; T.hx = -0.12; T.hz = Math.sin(t * 1.2) * 0.08; break;
      case 'tea': {   // sitting on a tuffet, a sip every few seconds; waves instead of standing up to greet, raises the cup for a toast
        const c = (t * 0.3 + this.seed) % 1; sip = c < 0.24 ? Math.sin(c / 0.24 * Math.PI) : 0;
        T.sink = this.spot && this.spot.pose === 'tuffet' && !fairy ? Math.min(R.sitSink ?? 0.27, 0.36) : 0;
        T.aRx = -0.85 - sip * 1.45; T.aRz = -0.2; T.aLx = -0.6; T.aLz = 0.25; T.hx = -sip * 0.15; T.hy = sip ? 0 : Math.sin(t * 0.45 + this.seed) * 0.3;
        if (this.greetT > 0) { T.aLx = -0.3; T.aLz = 2.2 + Math.sin(t * 10) * 0.3; }
        if (this.toastT > 0) { sip = 0; T.aRx = -2.6; T.aRz = -0.35; T.hx = -0.2; T.by = 0.05; }
        break;
      }
      case 'rainbow': case 'sparkle': T.aLx = -2.4 + Math.sin(t * 4) * 0.3; T.aRx = -2.4 - Math.sin(t * 4) * 0.3; T.aLz = 0.5; T.aRz = -0.5; T.by = Math.sin(t * 2.4) * 0.12; break;
      case 'greet': {
        const k = 1.6 - this.greetT;
        if (this.id === 'isla') { T.sink = k < 1.1 ? 0.14 * Math.sin(Math.min(1, k / 1.1) * Math.PI) : 0; T.aLz = 0.9; T.aRz = -0.9; T.hx = 0.15; }
        else if (this.id === 'nocturna') { T.spin = k < 0.9 ? 2.4 : 0; T.aLz = 1.4; T.aRz = -1.4; }
        else if (this.id === 'julia') { T.aLx = -0.35; T.aLz = 0.75; T.aRz = -2.3 + Math.sin(t * 9) * 0.25; T.hz = 0.18; T.brz = -0.06; }
        else if (this.id === 'alexander') { T.brx = 0.22; T.hx = -0.12; T.aRz = -2.15 + Math.sin(t * 10) * 0.22; }
        else if (this.id === 'clementine') { T.spin = k < 0.9 ? 2.0 : 0; T.sink = k > 0.9 && k < 1.5 ? 0.1 : 0; T.aLz = 1.1; T.aRz = -1.1; }
        else { T.by = Math.abs(Math.sin(k * 6)) * 0.3; T.spin = k < 1.0 ? 2.2 : 0; T.aLz = 2.0; T.aRz = -2.0 + Math.sin(t * 12) * 0.3; }
        break;
      }
    }
    // the storybook characters' long arms: sitting, napping and reading rest the upper arms down and bend the elbows,
    // hands in the lap or holding a book, rather than reaching forward and out like the figurines' short arms (version 43)
    if (R.meshyPose && (v === 'sit' || v === 'nap' || v === 'read')) { T.aLx = T.aRx = v === 'read' ? -0.45 : -0.2; T.aLz = 0.1; T.aRz = -0.1; T.lap = v === 'read' ? 1.25 : 1; }
    if (this.sadT > 0 && v !== 'sleep' && v !== 'walk') { T.hx = Math.max(T.hx, 0.4); T.aLz = 0.05; T.aRz = -0.05; T.by -= 0.02; T.spin = 0; }
    for (const k in T) if (k !== 'spin') P[k] = damp(P[k], T[k], k === 'lie' ? 4 : 9, dt);
    P.spin = T.spin ? P.spin + dt * 5.5 * T.spin : dampAngle(P.spin, 0, 6, dt);
    const hover = fairy ? 0.55 + Math.sin(t * 2.6 + this.seed) * 0.07 : 0;
    R.body.position.set(0, P.by - P.sink + hover * (1 - P.lie * 0.9) + P.lie * (fairy ? 0.1 : 0.34), P.lie * (fairy ? 0.1 : 0));
    R.body.rotation.set(P.brx - P.lie * Math.PI / 2, P.spin, P.brz);
    R.head.rotation.set(P.hx + P.lie * 0.25 - (R.headTilt || 0) * (1 - P.lie), P.hy * (1 - P.lie), P.hz);
    R.armL.rotation.set(P.aLx, 0, P.aLz); R.armR.rotation.set(P.aRx, 0, P.aRz);
    if (R.hips) R.hips.forEach((hip, i) => {
      const stride = v === 'walk' ? -Math.sin(this.walkPh + i * Math.PI) * 0.47 : 0;
      hip.rotation.x = damp(hip.rotation.x, T.sink ? -1.25 : stride, 18, dt);
    });
    if (R.feet) { const walking = v === 'walk' && !fairy; R.feet.forEach((f, i) => { f.position.z = (fairy ? 0.05 : 0.12) + (walking ? Math.sin(this.walkPh + i * Math.PI) * 0.07 : 0); }); }
    if (R.wings) { const fl = v === 'walk' || v === 'greet' ? 18 : 7; R.wings.forEach((g) => { g.rotation.y = g.userData.sx * (0.35 + Math.sin(t * fl + this.seed) * 0.45); }); }
    if (R.cape) R.cape.scale.set(1 + (v === 'walk' ? 0.08 : 0) + (v === 'greet' ? 0.25 : 0), 1, 1 + (v === 'greet' ? 0.3 : 0));
    if (R.props.mic) R.props.mic.visible = v === 'sing';
    if (R.cup) { R.cup.visible = v === 'tea'; R.cup.rotation.set(-P.aRx + sip * 0.7, 0, -P.aRz); }
    if (R.meshyPose) R.meshyPose(this, v, dt);
    if (this.id === 'nocturna') { const glowK = v === 'magic' || v === 'brew' || v === 'greet' ? 1 : 0.55; R.props.orbGlow.scale.setScalar(0.4 + glowK * 0.35 + Math.sin(t * 3) * 0.05); }
  }
  animQuad(dt, t) {
    const R = this.rig, P = this.pose, uni = this.id === 'stardust';
    const T = { by: 0, brx: 0, brz: 0, hx: 0, hy: 0, hz: 0, fold: 0 };
    const atTea = this.mode === 'act' && this.verb === 'tea';
    const v = this.greetT > 0 && !atTea ? 'greet' : this.mode === 'act' ? this.verb : this.mode;
    let legSwing = 0; const p = this.walkPh;
    switch (v) {
      case 'walk': legSwing = uni ? 0.55 : 0.6; T.by = Math.abs(Math.sin(p)) * (uni ? 0.05 : 0.03); T.brz = uni ? 0 : Math.sin(p) * 0.06; T.hx = Math.sin(p * 2) * 0.04; break;
      case 'prance': legSwing = 0.7; T.by = Math.abs(Math.sin(t * 7)) * 0.12; T.brx = -0.06; T.hx = -0.15; break;
      case 'wait': case 'idle': case 'look': T.hy = Math.sin(t * 0.5 + this.seed) * 0.4; T.hx = v === 'look' ? -0.2 : Math.sin(t * 0.7) * 0.05; break;
      case 'eat': T.hx = 0.55 + Math.sin(t * 7) * 0.07; T.by = 0; break;
      case 'drink': T.hx = 0.75 + Math.sin(t * 4) * 0.04; break;
      case 'sleep': T.fold = 1; T.hx = uni ? 0.35 : 0.25; T.hy = uni ? 0.5 : 0; break;
      case 'tea': {   // on the floor cushion, dipping down to the cup in front now and then
        const c = (t * 0.28 + this.seed) % 1, sip = c < 0.26 ? Math.sin(c / 0.26 * Math.PI) : 0;
        T.fold = 0.7; T.hx = 0.05 + sip * (uni ? 0.75 : 0.5); T.hy = sip ? 0 : Math.sin(t * 0.5 + this.seed) * 0.35;
        if (this.greetT > 0 || this.toastT > 0) { T.hx = -0.35; T.by = Math.abs(Math.sin(t * 8)) * 0.06; }
        break;
      }
      case 'bathe': T.fold = 0.9; T.by = -0.18 + Math.sin(t * 1.5) * 0.02; T.hx = -0.1; break;
      case 'magic': if (uni) { T.brx = -0.3 + Math.sin(t * 3) * 0.05; T.hx = -0.25; } else { T.fold = 0.7; T.hx = -0.15; T.by = Math.sin(t * 2) * 0.01; } break;
      case 'greet': { const k = 1.6 - this.greetT; if (uni) { T.brx = k < 1.2 ? -0.55 * Math.sin(Math.min(1, k / 1.2) * Math.PI) : 0; T.hx = -0.3; } else { T.by = Math.abs(Math.sin(k * 7)) * 0.22; } break; }
    }
    if (this.sadT > 0 && v !== 'sleep' && v !== 'walk') { T.hx = Math.max(T.hx, 0.5); T.by = 0; }
    for (const k in T) P[k] = damp(P[k], T[k], 8, dt);
    const L = uni ? 0.62 : 0.24;
    R.body.position.set(0, P.by - P.fold * L * 0.62, P.brx < -0.05 ? -P.brx * 0.3 : 0);
    R.body.rotation.set(P.brx, 0, P.brz);
    R.head.rotation.set(P.hx, P.hy, P.hz);
    R.legs.forEach((g, i) => { const ph = (i === 0 || i === 3) ? 0 : Math.PI; g.rotation.x = legSwing ? Math.sin(p + ph) * legSwing : damp(g.rotation.x, 0, 8, dt); g.scale.y = 1 - P.fold * 0.62; });
    if (uni) {
      R.tail.rotation.y = Math.sin(t * (v === 'walk' || v === 'prance' ? 8 : 2)) * 0.35; R.tail.rotation.x = v === 'sleep' ? 0.6 : 0;
      const hk = v === 'magic' || v === 'prance' || v === 'greet' ? 1 : 0; R.props.hornGlow.material.opacity = damp(R.props.hornGlow.material.opacity, hk * (0.7 + 0.3 * Math.sin(t * 6)), 6, dt);
      R.props.hornM.emissiveIntensity = 0.25 + R.props.hornGlow.material.opacity * 0.8;
    } else {
      R.props.hat.rotation.z = Math.sin(t * 2) * 0.05 + (v === 'greet' ? Math.sin(t * 20) * 0.2 : 0);
    }
    if (R.isDragon) {   // Mochi's dragon form: slow proud wingbeats, faster when greeting or walking
      const fl = v === 'greet' ? 9 : v === 'walk' ? 6 : 2.2, amp = v === 'greet' ? 0.7 : 0.35;
      R.wings.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * (0.15 + Math.sin(t * fl + this.seed) * amp); });
      R.tail.rotation.y = Math.sin(t * (v === 'walk' ? 5 : 1.6)) * 0.3;
    }
  }
  headWorld() { return this.headTop.getWorldPosition(new THREE.Vector3()); }
  activityFX(dt, t) {
    this.fxT -= dt; if (this.fxT > 0) return;
    if (this.sadT > 0) { FX.emit('drop', this.headWorld().add(V3(rand(-0.2, 0.2), 0.45, rand(-0.2, 0.2))), { color: 0x8fc6ff, vel: V3(0, -0.6, 0) }); this.fxT = 0.35; return; }
    const v = this.mode === 'act' ? this.verb : null; if (!v) return;
    const hp = this.headWorld(), rp = this.root.position;
    const at = (x, y, z) => V3(rp.x + x, rp.y + y, rp.z + z);
    const fwd = V3(Math.sin(this.faceCur), 0, Math.cos(this.faceCur));
    switch (v) {
      case 'sleep': case 'nap': FX.zzz(hp.clone().add(V3(0.15, this.species === 'q' ? -0.2 : (this.verb === 'sleep' && this.species === 'h' ? -1.1 : 0), 0))); this.fxT = 1.7; break;
      case 'eat': FX.burst('crumb', hp.clone().add(fwd.clone().multiplyScalar(0.3)).add(V3(0, this.species === 'q' ? -0.5 : -0.35, 0)), 2); this.fxT = 0.7; break;
      case 'stir': case 'brew': case 'bake': FX.emit(v === 'brew' ? 'bubble' : 'steam', rp.clone().add(fwd.clone().multiplyScalar(0.9)).add(V3(0, v === 'brew' ? 1.1 : 0.9, 0)), { color: v === 'brew' ? 0xd8b2ff : undefined }); this.fxT = 0.35; break;
      case 'magic':
        if (this.id === 'isla') { FX.burst('snow', at(rand(-0.6, 0.6), 1.8, rand(-0.6, 0.6)), 2); FX.emit('frost', at(0, 1.4, 0)); }
        else if (this.id === 'nocturna') { FX.burst('star', at(0, 1.6, 0), 2); }
        else if (this.id === 'iris') FX.burst('rainbow', at(0, 1.0, 0), 2);
        else if (this.id === 'clementine') FX.emit('sparkle', at(rand(-0.4, 0.4), 1.3, rand(-0.4, 0.4)), { color: pick([0x7dffb0, 0xc49bff, 0x5aff9a]) });
        else if (this.id === 'stardust') FX.burst('rainbow', hp.clone().add(V3(0, 0.1, 0)).add(fwd.clone().multiplyScalar(0.3)), 2);
        else FX.emit('bubble', at(rand(-0.3, 0.3), 0.8, rand(-0.3, 0.3)));
        this.fxT = 0.18; if (Math.random() < 0.04) AudioSys.magic(this.id); break;
      case 'dance': case 'play': FX.emit(Math.random() < 0.3 ? 'heart' : 'sparkle', at(0, 1.2, 0), { color: pick([0xffe39a, 0xff9fd2, 0xbfe6ff]) }); this.fxT = 0.3; break;
      case 'bathe': FX.emit('steam', at(rand(-0.4, 0.4), 0.55, rand(-0.4, 0.4))); if (Math.random() < 0.3) FX.emit('bubble', at(rand(-0.5, 0.5), 0.4, rand(-0.5, 0.5))); this.fxT = 0.45; break;
      case 'splash': FX.burst('splash', at(0, 0.5, 0).add(fwd.clone().multiplyScalar(0.5)), 4); this.fxT = 0.4; break;
      case 'water': FX.emit('drop', at(0, 0.6, 0).add(fwd.clone().multiplyScalar(0.5)), { vel: V3(rand(-0.2, 0.2), -0.5, rand(-0.2, 0.2)) }); if (Math.random() < 0.3) FX.emit('sparkle', at(0, 0.9, 0), { color: 0xbfe6ff, scale: 0.6 }); this.fxT = 0.12; break;
      case 'rainbow': setRainbow('throne', 1.5); FX.burst('rainbow', at(0, 1.1, 0), 1); this.fxT = 0.25; break;
      case 'sparkle': FX.emit('rainbow', at(rand(-0.3, 0.3), 1.0, rand(-0.3, 0.3)), { scale: 0.7 }); this.fxT = 0.2; break;
      case 'prance': FX.emit('rainbow', rp.clone().add(V3(0, 0.6, 0)), { scale: 0.8 }); setRainbow('meadow', 2); this.fxT = 0.1; break;
      case 'brush': FX.emit('sparkle', hp.clone().add(fwd.clone().multiplyScalar(0.6)).add(V3(0, -0.3, 0)), { color: pick([0xff9fd2, 0xbfe6ff, 0xffe39a]), scale: 0.6 }); this.fxT = 0.3; break;
      case 'stargaze': if (Math.random() < 0.1) FX.shootingStar(this.pos); this.fxT = 1.2; break;
      case 'tea': {
        const cp = this.rig.cup ? worldPos(this.rig.cup).add(V3(0, 0.12, 0)) : TEA.cups.reduce((m, c) => (c.distanceTo(rp) < m.distanceTo(rp) ? c : m), TEA.cups[0]).clone();
        FX.emit('steam', cp, { scale: 0.35 }); if (Math.random() < 0.15) FX.emit('heart', hp.clone().add(V3(0, 0.2, 0)), { scale: 0.6 });
        this.fxT = 0.7; break;
      }
      case 'sing': FX.emit('note', at(rand(-0.3, 0.3), 2.1, rand(-0.3, 0.3))); this.fxT = 0.45; break;
      default: this.fxT = 1;
    }
  }
}
function greetFX(a) {
  const p = a.root.position.clone().add(V3(0, a.species === 'q' ? 1.1 : 1.5, 0));
  if (a.id === 'isla') { FX.burst('frost', p, 14); AudioSys.magic('isla'); }
  else if (a.id === 'nocturna') { FX.burst('star', p, 16); AudioSys.magic('nocturna'); }
  else if (a.id === 'mochi') { FX.burst('heart', p, 5); AudioSys.squeak(); }
  else if (a.id === 'stardust') { FX.burst('rainbow', p.add(V3(0, 0.3, 0)), 18); AudioSys.neigh(); }
  else if (a.id === 'julia') { FX.burst('heart', p.add(V3(0, 0.4, 0)), 8); AudioSys.chime(1); }
  else if (a.id === 'clementine') { FX.burst('sparkle', p, 16); AudioSys.twirl(); }
  else { FX.burst('rainbow', p, 16); AudioSys.twirl(); }
}

// ---------- conversations ----------
const Chat = { busy: false, until: 0, safety: null };
const nowS = () => performance.now() / 1000;
function endChat(pause = 5) { Chat.busy = false; Chat.until = nowS() + pause; clearTimeout(Chat.safety); }
function onArrive(a) {
  if (a.id === 'clementine' && a.spot === NEST.wardrobe) { setTimeout(() => Moments.start('wardrobe', 'clementine'), 400); a.announceArrival = false; return; }
  if (a.id === 'julia' && a.spot === NEST.wardrobeJulia) { setTimeout(() => Moments.start('wardrobe', 'julia'), 400); a.announceArrival = false; return; }
  if (a.spot && a.spot.tea) { if (!Chat.busy && (a.announceArrival || Math.random() < 0.35)) sayLine(a, pickLine(a.id, LINES[a.id].verb.tea), 1); a.announceArrival = false; return; }
  const now = nowS();
  const others = AGENTS.filter((o) => o !== a && o.room === a.room && o.mode === 'act');
  if (others.length && !Chat.busy && now > Chat.until) {
    others.sort((x, y) => (a.lastGreet[x.id] || -99) - (a.lastGreet[y.id] || -99));
    const b = others[0];
    if (now - (a.lastGreet[b.id] || -99) > 35) { greet(a, b); return; }
  }
  const here = PLACES[a.room] || ROOM_HOOKS[a.room];   // a place (or a room of the Royal Wing) with something to say when a friend walks in
  if (here && here.onArrive && (a.announceArrival || Math.random() < 0.6) && !Chat.busy && here.onArrive(a)) { a.announceArrival = false; return; }
  if (a.announceArrival || Math.random() < 0.4) {
    const pool = LINES[a.id].verb[a.verb];
    if (pool && !Chat.busy) sayLine(a, pickLine(a.id, pool), 1);
  }
  a.announceArrival = false;
}
const Ambient = { t: 20 };
// Mochi becomes a dragon when he and Queen Julia are together in the Throne Room in the evening, and turns
// back when either leaves or the evening ends
function dragonCheck(dt) {
  const m = AGENTS.find((a) => a.id === 'mochi'), j = AGENTS.find((a) => a.id === 'julia');
  if (!m || !j || !(m.baseRig || m.rig).dragon) return;
  const together = (Day.slot === 2 && m.room === 'throne' && j.room === 'throne') || Potions.dragonOn();   // (or a Dragon Potion: version 109)
  const want = Potions.dragonOn() || (m.dragon ? together : together && m.mode === 'act' && j.mode === 'act');
  if (want === !!m.dragon) { m.dragonT = 0; return; }
  m.dragonT = (m.dragonT || 0) + dt; if (m.dragonT < (want ? 1.2 : 0.2)) return;
  m.dragonT = 0; m.setDragon(want);
  if (want) { Speech.queue = []; sayLine(m, pickLine('mochi', LINES.mochi.dragon), 3, { onEnd: () => { j.lookAtAgent(m); sayLine(j, pickLine('julia', LINES.julia.dragon), 2); } }); }
  else sayLine(m, pickLine('mochi', LINES.mochi.undragon), 2);
}
// ---------- the tea party ----------
// A teacup for each friend with hands, found at the bottom of their right arm and shown only while they have tea
function addTeacup(a) {
  const arm = a.rig.armR; if (!arm) return;
  if (a.rig.meshyPose) {   // a Meshy character has no mesh on its arm stand-in: the cup goes on the body and follows the hand (src/engine/meshy.js)
    const cup = teacupMesh(); cup.rotation.order = 'ZYX'; a.rig.body.add(cup); a.rig.cup = cup; return;
  }
  a.root.updateMatrixWorld(true);
  const inv = arm.matrixWorld.clone().invert(), box = new THREE.Box3(), bb = new THREE.Box3();
  arm.traverse((o) => {
    if (!o.isMesh || o.material === HIT_MAT || !visibleChain(o)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.union(bb.copy(o.geometry.boundingBox).applyMatrix4(inv.clone().multiply(o.matrixWorld)));
  });
  if (box.isEmpty()) return;
  const s = arm.getWorldScale(V3()).x, c = box.getCenter(V3());
  const cup = new THREE.Group(); cup.rotation.order = 'ZYX';
  cup.position.set(c.x, box.min.y + 0.03 / s, c.z + 0.05 / s); cup.scale.setScalar(1 / s);
  cup.add(...teacupMesh().children); cup.visible = false;
  arm.add(cup); a.rig.cup = cup;
}
function teacupMesh() {
  const cup = new THREE.Group(), china = MAT.plain(0xfffaf4, { roughness: 0.3 }), pink = MAT.plain(0xff8fb8, { roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.042, 0.07, 14), china); body.position.y = 0.035;
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.054, 14), MAT.plain(0xb8682e, { roughness: 0.2 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.066;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 4, 18), pink); band.rotation.x = Math.PI / 2; band.position.y = 0.055;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 4, 10), china); handle.position.set(0, 0.04, -0.062); handle.rotation.y = Math.PI / 2;
  cup.add(body, tea, band, handle); cup.visible = false;
  return cup;
}
const Tea = {
  active: false, opened: false, t: 0, idle: 0,
  invited: new Set(), picking: false,
  toggle() { if (this.active) this.stop(); else if (!this.picking) this.invite(); },
  // Clementine is the host: she picks who to invite (everyone is ticked to start with), then calls them over
  invite() {
    if (!Game.started || Moments.cur) return;
    this.picking = true; this.wasPlaying = Day.playing; UI.setPlaying(false);
    if (View.place !== 'castle') View.go('castle');
    const guests = AGENTS.filter((a) => TEA.seats[a.id]), el = document.getElementById('moment'), box = el.querySelector('.choices'), chosen = new Set(FRIENDS().map((a) => a.id));   // (the castle seven ticked to start; the village folk can be added)
    el.querySelector('.q').textContent = TEA_LINES.host.ask; box.innerHTML = '';
    for (const a of guests) {
      if (a.id === 'clementine') continue;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pick' + (chosen.has(a.id) ? '' : ' off');
      const face = Portrait.face(a);
      b.innerHTML = `<span class="ic">${face ? `<img src="${face}" alt="">` : '💌'}</span><span>${a.def.short}</span>`;
      b.addEventListener('click', () => { if (chosen.has(a.id)) chosen.delete(a.id); else chosen.add(a.id); b.classList.toggle('off', !chosen.has(a.id)); AudioSys.select(); });
      box.appendChild(b);
    }
    const go = document.createElement('button'); go.type = 'button'; go.className = 'go';
    go.innerHTML = '<span class="ic">☕</span><span>Let\'s have tea!</span>';
    go.addEventListener('click', () => { el.classList.remove('on'); this.picking = false; Speech.stopCurrent(); if (this.wasPlaying) UI.setPlaying(true); this.start([...chosen]); });
    box.appendChild(go);
    el.classList.add('on');
    sayLine(ag('clementine'), TEA_LINES.host.ask, 3);
  },
  start(ids = AGENTS.filter((a) => TEA.seats[a.id]).map((a) => a.id)) {
    if (!Game.started) return;
    this.invited = new Set([...ids, 'clementine']);
    this.active = true; this.opened = false; this.t = 0; this.idle = 0;
    if (View.place !== 'castle') View.go('castle');
    Cam.follow = null; Cam.goal.set(TEA.c.x + 0.3, 0.5, TEA.c.z); Cam.viewGoal = Math.min(Cam.viewGoal, 20); Cam.clampGoal();
    FX.burst('sparkle', TEA.c.clone().add(V3(0, 1.1, 0)), 40, { color: 0xffc6dc, jitter: 0.6 }); FX.burst('heart', TEA.c.clone().add(V3(0, 1.4, 0)), 6, { jitter: 0.5 });
    AudioSys.chime(0);
    sayLine(ag('clementine'), this.invited.size >= FRIENDS().length ? TEA_LINES.host.all : TEA_LINES.host.some, 3);
    // like an order from Sam, the party holds until the next change of time (or the one after, if this one is close)
    const hold = Day.secondsLeftInSlot() < 40 ? 2 : 1;
    AGENTS.forEach((a, i) => { const s = TEA.seats[a.id]; if (!s || !this.invited.has(a.id)) return; a.manualHold = hold; a.goTo('meadow', { verb: 'tea', spot: s, delay: 0.8 + i * 0.4 }); });
    UI.setTeaBtn();
  },
  stop() {   // everyone goes back to what the time of day says; the table clears once they've left it
    Speech.narrate(pick(TEA_LINES.end), 3);
    applySchedule(Day.slot, { force: true });
  },
  finish() {
    this.active = false; UI.setTeaBtn();
    FX.burst('sparkle', TEA.c.clone().add(V3(0, 1.0, 0)), 30, { color: 0xffc6dc, jitter: 0.6 }); AudioSys.poof();
  },
  update(dt, t) {
    // lay or clear the table
    const k = TEA.k = damp(TEA.k, this.active ? 1 : 0, 5, dt), g = TEA.set;
    g.visible = k > 0.02; g.scale.setScalar(Math.max(0.01, k < 0.999 ? k * (1 + Math.sin(k * Math.PI) * 0.25) : 1));
    for (const L of TEA.lights) { Glow.move(L.gl, L.p.x, L.p.y + Math.sin(t * 1.3 + L.a * 2) * 0.05, L.p.z); Glow.set(L.gl, 0.42 + Math.sin(t * 3 + L.a) * 0.05, k * (0.35 + Day.night * 0.55)); }
    if (k > 0.5 && Math.random() < dt * 2.5) FX.emit('steam', TEA.spout, { scale: 0.4 });
    if (!this.active) return;
    this.t += dt;
    const coming = AGENTS.filter((a) => (a.spot && a.spot.tea) || (a.dest && a.dest.tea));
    if (!coming.length) { this.idle += dt; if (this.idle > 1.5) this.finish(); return; }
    this.idle = 0;
    const seated = coming.filter((a) => a.mode === 'act' && a.spot && a.spot.tea);
    if (!this.opened && seated.length >= 2 && (seated.length === coming.length || this.t > 40) && !Chat.busy && !Speech.cur) this.open(seated);
  },
  // the host welcomes everyone and pours, a guest says something, then the host raises a toast and the cups clink
  open(seated) {
    this.opened = true; Chat.busy = true; clearTimeout(Chat.safety); Chat.safety = setTimeout(() => endChat(2), 30000);
    const host = seated.find((a) => a.id === 'clementine') || seated.find((a) => TEA_LINES.welcome[a.id]) || seated[0];
    const guest = pick(seated.filter((a) => a !== host));
    const cheers = () => {
      for (const a of seated) a.toastT = 2.2;
      sayLine(host, pickLine(host.id, TEA_LINES.cheers[host.id]), 2, { onEnd: () => endChat(8) });
      setTimeout(() => { AudioSys.clink(seated.length); FX.burst('sparkle', TEA.c.clone().add(V3(0, 1.4, 0)), 30, { color: 0xffe39a, jitter: 0.8 }); FX.burst('heart', TEA.c.clone().add(V3(0, 1.6, 0)), 8, { jitter: 0.8 }); }, 900);
    };
    host.doGreet();
    sayLine(host, pickLine(host.id, TEA_LINES.welcome[host.id] || TEA_LINES.cheers[host.id]), 2, {
      onEnd: () => {
        AudioSys.pour(); FX.burst('steam', TEA.spout, 6, { scale: 0.5 });
        guest.lookAtAgent(host); guest.doGreet();
        if (sayLine(guest, pickLine(guest.id, LINES[guest.id].verb.tea), 2, { onEnd: cheers }) === false) cheers();
      },
    });
  },
};
// ---------- kindness: the jar and the Moments ----------
// A kind choice (or making up afterwards) sends a heart flying into the Kindness Jar; a full jar sets off fireworks.
// Hearts are kept in this browser only.
const Kind = {
  hearts: 0, jars: 0, max: 5, KEY: 'starbramble.kindness',
  load() { try { const d = JSON.parse(localStorage.getItem(this.KEY) || '{}'); this.hearts = d.hearts | 0; this.jars = d.jars | 0; } catch (e) { /* no storage */ } this.render(); },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify({ hearts: this.hearts, jars: this.jars })); } catch (e) { /* no storage */ } },
  render() {
    const el = document.getElementById('jar'); if (!el) return;
    const k = this.hearts / this.max, top = 40 - 27 * k;
    el.querySelector('.fill').setAttribute('y', top.toFixed(1)); el.querySelector('.fill').setAttribute('height', (27 * k + 2).toFixed(1));
    el.querySelector('.stars').textContent = this.jars ? '★'.repeat(Math.min(this.jars, 5)) + (this.jars > 5 ? '+' : '') : '';
    el.setAttribute('aria-label', `Kindness Jar: ${this.hearts} of ${this.max} hearts`);
  },
  add(from) {
    const jar = document.getElementById('jar'), r = jar.getBoundingClientRect();
    const [x, y] = from ? toScreen(from.headWorld()) : [innerWidth / 2, innerHeight / 2];
    if (from) FX.burst('heart', from.headWorld().add(V3(0, 0.3, 0)), 8);
    const h = document.createElement('div'); h.className = 'flyheart'; h.textContent = '♥'; h.style.transform = `translate(${x}px, ${y}px) scale(1.6)`; document.body.appendChild(h);
    AudioSys.chime(1);
    requestAnimationFrame(() => requestAnimationFrame(() => { h.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height * 0.6}px) scale(0.7)`; }));
    setTimeout(() => {
      h.remove(); this.hearts++; jar.classList.remove('bump'); void jar.offsetWidth; jar.classList.add('bump'); AudioSys.sparkle();
      if (this.hearts >= this.max) { this.hearts = 0; this.jars++; setTimeout(() => this.celebrate(), 600); }
      this.save(); this.render();
    }, 1200);
  },
  celebrate() {
    Speech.say('narrator', MOMENT_LINES.common.full[1], 3);
    for (const a of AGENTS) if (viewOf(a.pos.x, a.pos.z) === View.place && a.mode === 'act' && a.verb !== 'sleep') setTimeout(() => a.doGreet(), rand(0, 1500));
    for (let i = 0; i < 14; i++) setTimeout(() => {
      const p = Cam.goal.clone().add(V3(rand(-7, 7), rand(5, 9), rand(-7, 7)));
      FX.burst(pick(['rainbow', 'sparkle', 'star', 'heart']), p, 36, { color: pick([undefined, 0xffd35c, 0xff9fd2, 0x9fe3ff]) }); AudioSys.pop();
      if (i % 3 === 0) AudioSys.twirl();
    }, 300 + i * 330);
  },
};
// talk and wait: a promise that settles when the line has been said (or dropped)
const ag = (id) => AGENTS.find((a) => a.id === id);
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
function talk([who, text], pri = 3) {
  return new Promise((res) => {
    const safety = setTimeout(res, 12000), done = () => { clearTimeout(safety); res(); };
    const ok = who === 'narrator' ? Speech.say('narrator', text, pri, done) : RESIDENTS[who] ? residentSay(who, text, pri, done) : sayLine(ag(who), text, pri, { onEnd: done });
    if (ok === false) done();
  });
}
function untilTrue(fn, max = 14) { return new Promise((res) => { const t0 = nowS(), iv = setInterval(() => { if (fn() || nowS() - t0 > max) { clearInterval(iv); res(); } }, 200); }); }
const Moments = {
  cur: null, cool: 45, tweens: [], partyDone: false,
  update(dt, t) {
    for (let i = this.tweens.length - 1; i >= 0; i--) {   // small flights (the cupcake)
      const w = this.tweens[i]; w.t = Math.min(1, w.t + dt / w.dur);
      w.obj.position.lerpVectors(w.from, w.to, smoothstep(0, 1, w.t)); w.obj.position.y += Math.sin(w.t * Math.PI) * w.arc;
      if (w.t >= 1) { this.tweens.splice(i, 1); w.done && w.done(); }
    }
    if (this.cake && !this.tweens.some((w) => w.obj === this.cake)) { this.cake.rotation.y = t * 1.5; this.cake.position.y = this.cakeY + Math.sin(t * 2.5) * 0.06; }
    if (!Tea.active) this.partyDone = this.inviteDone = false;
    if (this.cur || !Game.started || View.busy || Tea.picking) return;
    this.cool -= dt;
    if (Chat.busy || Speech.cur || Speech.queue.length) return;
    const m = ag('mochi'), s = ag('stardust'), c = ag('clementine'), ti = ag('isla');
    const seated = (a) => a.mode === 'act' && a.spot && a.spot.tea;
    // tea party Moments don't wait for the usual gap, only a short breather after the last one
    if (Tea.opened && nowS() - (this.lastEnd || 0) > 12) {
      const left = this.inviteDone || Tea.t < 15 ? [] : FRIENDS().filter((a) => !Tea.invited.has(a.id) && a.mode === 'act' && a.verb !== 'sleep' && a.verb !== 'nap');
      if (left.length) { this.inviteDone = true; this.start('invite', pick(left)); return; }
      if (!this.partyDone && Tea.t > 25 && seated(m) && seated(s)) { this.partyDone = true; this.start('cupcake'); return; }
    }
    if (this.cool > 0) return;
    if (ti.mode === 'act' && ti.spot && ti.spot.pose === 'throne' && c.mode === 'act' && c.room === 'throne' && c.greetT <= 0) { this.start('throne'); return; }
  },
  async start(id, arg) {
    if (this.cur) {
      if ((id === 'wardrobe' || id === 'dressWho') && (this.cur === 'wardrobe' || this.cur === 'dressWho') && !Atelier.open) this.cur = null;
      else return;
    }
    const run = (this._run = (this._run || 0) + 1);
    this.cur = id;
    Chat.busy = true; clearTimeout(Chat.safety); Speech.queue = [];
    this.wasPlaying = Day.playing; UI.setPlaying(false);   // the day waits while she decides
    try { await this[id](arg); } catch (e) { console.error(e); }
    if (this._run !== run) return;
    this.hide(); this.cur = null; this.lastEnd = nowS(); if (id !== 'wardrobe' && id !== 'dressWho') this.cool = rand(150, 220); endChat(8);
    if (this.wasPlaying) UI.setPlaying(true);
  },
  // Ask a question with picture buttons. The kindness lessons read every choice aloud; dress-up menus (`read: false`,
  // version 43, Sam: not every gown and accessory every time) only ask the question.
  ask(q, choices, { read = true } = {}) {
    const el = document.getElementById('moment');
    el.querySelector('.q').textContent = q[1];
    const box = el.querySelector('.choices'); box.innerHTML = '';
    return new Promise((res) => {
      for (const ch of choices) {
        const b = document.createElement('button'); b.type = 'button';
        b.innerHTML = `<span class="ic">${ch.icon}</span><span>${ch.line[1]}</span>`;
        if (read) b.addEventListener('pointerenter', () => { if (!Speech.cur) Speech.say('narrator', ch.line[1], 2); });
        b.addEventListener('click', () => { if (!el.classList.contains('on')) return; AudioSys.select(); Speech.stopCurrent(); Speech.queue = []; this.hide(); res(ch.key); });
        box.appendChild(b);
      }
      el.classList.add('on');
      talk(q).then(() => read && choices.reduce((p, ch) => p.then(() => (el.classList.contains('on') ? talk(ch.line, 2) : null)), Promise.resolve()));
    });
  },
  hide() { document.getElementById('moment').classList.remove('on'); },
  hold(...as) { for (const a of as) a.manualHold = Math.max(a.manualHold, Day.secondsLeftInSlot() < 40 ? 2 : 1); },
  fly(obj, to, dur = 1, arc = 0.6) { return new Promise((done) => this.tweens.push({ obj, from: obj.position.clone(), to: to.clone(), t: 0, dur, arc, done })); },
  makeCake(scale = 1) {
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.13, 0.1, 0.14, 16), MAT.plain(0xff8fb8, { roughness: 0.5 }), 0, 0.07, 0, null));
    g.add(mesh(G.sph, MAT.plain(0xfff4fa, { roughness: 0.4 }), 0, 0.17, 0, null)); g.children[1].scale.set(0.15, 0.1, 0.15);
    g.add(mesh(G.sph, MAT.plain(0xffd0e8, { roughness: 0.4 }), 0, 0.25, 0, null)); g.children[2].scale.set(0.09, 0.07, 0.09);
    g.add(mesh(G.sphLo, MAT.plain(0xe0304a, { roughness: 0.3 }), 0, 0.33, 0, null)); g.children[3].scale.setScalar(0.04);
    g.scale.setScalar(scale); scene.add(g); return g;
  },
  // sharing at the tea party: one cupcake left, and Mochi and Stardust both want it
  async cupcake() {
    const L = MOMENT_LINES.cupcake, C = MOMENT_LINES.common, m = ag('mochi'), s = ag('stardust');
    this.hold(m, s);
    this.cake = this.makeCake(1.6); this.cakeY = 1.55; this.cake.position.copy(TEA.c).setY(this.cakeY);
    FX.burst('sparkle', this.cake.position, 20, { color: 0xffe39a }); AudioSys.chime(0);
    await talk(L.intro);
    m.lookAtAgent(s); await talk(L.mochiWant); s.lookAtAgent(m); await talk(L.stardustWant);
    const cupFor = (a) => TEA.cups.reduce((b, c) => (c.distanceTo(a.pos) < b.distanceTo(a.pos) ? c : b), TEA.cups[0]).clone().add(V3(0, 0.25, 0));
    const ch = await this.ask(C.ask, [{ key: 'share', icon: '🍰', line: L.share }, { key: 'give', icon: '🎁', line: L.give }, { key: 'keep', icon: '😋', line: L.keep }]);
    const cake = this.cake; this.cake = null;
    if (ch === 'share') {
      const half = this.makeCake(1.1); half.position.copy(cake.position); cake.scale.setScalar(1.1);
      FX.burst('sparkle', cake.position, 16);
      await Promise.all([this.fly(cake, cupFor(m)), this.fly(half, cupFor(s))]);
      for (const k of [cake, half]) { FX.burst('crumb', k.position, 8); scene.remove(k); }
      await talk(L.mochiShare); s.doGreet(); await talk(L.stardustLesson); Kind.add(m);
    } else if (ch === 'give') {
      await this.fly(cake, cupFor(s)); FX.burst('crumb', cake.position, 10); scene.remove(cake);
      await talk(L.mochiGive); s.doGreet(); await talk(L.stardustThanks); Kind.add(m);
    } else {
      await this.fly(cake, cupFor(m)); FX.burst('crumb', cake.position, 14); scene.remove(cake);
      await talk(L.mochiKeep); s.sadT = 40; await talk(L.stardustSad); m.lookAtAgent(s); await talk(L.mochiNotice);
      const r = await this.ask(L.repair, [{ key: 'sorry', icon: '🙏', line: C.sorry }, { key: 'nothing', icon: '🤷', line: C.nothing }]);
      if (r === 'sorry') { m.lookAtAgent(s); await talk(L.mochiSorry); s.sadT = 0; s.doGreet(); await talk(L.stardustForgive); Kind.add(m); }
      else { await talk(L.stardustLeave); s.sadT = 70; s.manualHold = 2; s.goTo('stable', { verb: 'idle' }); await wait(2); await talk(L.mochiLesson); }
    }
  },
  // including others: a friend who wasn't invited to the tea party feels left out
  async invite(f) {
    const L = MOMENT_LINES.invite, c = ag('clementine');
    this.hold(f); f.sadT = 8;
    await talk(L['left_' + f.id]);
    const ch = await this.ask(L.ask, [{ key: 'yes', icon: '💌', line: L.yes }, { key: 'no', icon: '🙅', line: L.no }]);
    if (ch === 'yes') {
      await talk(L.clemInvite); f.sadT = 0; f.doGreet(); await talk(L['yay_' + f.id]);
      Tea.invited.add(f.id); f.goTo('meadow', { verb: 'tea', spot: TEA.seats[f.id] }); Kind.add(c);
    } else { await talk(L['sad_' + f.id]); f.sadT = 50; await wait(1.2); await talk(L.clemLesson); }
  },
  // who is dressing up? Clementine, or Queen Julia borrowing from her closet; they walk to the wardrobe (or start at once)
  async dressWho() {
    if (STORYBOOK) { await this.wardrobe(null); return; }   // the wardrobe screen chooses who (version 43)
    const W = MOMENT_LINES.wardrobe, img = (k) => { const f = Portrait.faces[k] || Portrait.painted[k]; return f ? `<img src="${f}" alt="">` : '👗'; };
    const who = await this.ask(W.who, [{ key: 'clementine', icon: img('clementine-' + ag('clementine').rig.outfit), line: W.whoClem }, { key: 'julia', icon: img('julia-' + ag('julia').rig.outfit), line: W.whoJulia }], { read: false });
    const a = ag(who), sp = who === 'julia' ? NEST.wardrobeJulia : NEST.wardrobe;
    if (a.spot === sp && a.mode === 'act') { setTimeout(() => Moments.start('wardrobe', who), 300); return; }
    a.manualHold = Day.secondsLeftInSlot() < 20 ? 2 : 1; a.goTo('nest', { verb: 'look', spot: sp });
    sayLine(a, pickLine(who, LINES[who].go, (t) => fillLine(t, null, 'nest')), 3);
  },
  // dressing up: Clementine picks one of her four gowns at the wardrobe in her Secret Tower, or Julia borrows one (or
  // puts her rainbow gown back on); it stays on until the next morning
  async wardrobe(who = 'clementine') {
    const tab = who && typeof who === 'object' ? who.tab : null; if (who && typeof who === 'object') who = who.who;   // (the Dream Room's stations open a page of their own, version 52)
    if (STORYBOOK) {   // the wardrobe screen (version 43): try everything on, then "Wear it!" (Atelier, kit.apply below)
      const seq = (this._wardSeq = (this._wardSeq || 0) + 1);
      const r = await Atelier.show(who, { tab }); if (!r) return;
      // Release Moments.cur right away so the player can re-open Wardrobe immediately if they want;
      // the celebratory dialogue still plays cleanly unless they reopen Wardrobe.
      (async () => {
        const W = MOMENT_LINES.wardrobe, c = ag(r.who); await wait(0.6);
        if (this._wardSeq !== seq || Atelier.open) return;
        await talk(r.who === 'julia' ? W.tadaJulia : W.tada);
        if (this._wardSeq !== seq || Atelier.open) return;
        if (r.wish) {   // the Magic Mirror's wish came true (version 49): a style star, and at three the star tiara
          FX.burst('star', c.root.position.clone().add(V3(0, 1.4, 0)), 30); AudioSys.chime(3);
          await talk(['mirror', pick(r.tiara ? WISH_LINES.tiara : WISH_LINES.met)]);
          return;
        }
        // a friend nearby says something nice (version 47); in the Secret Tower the Magic Mirror may too
        const fans = AGENTS.filter((a) => a !== c && LINES[a.id].compliment && a.mode !== 'walk' && !(a.mode === 'act' && a.verb === 'sleep') && viewOf(a.pos.x, a.pos.z) === viewOf(c.pos.x, c.pos.z) && a.pos.distanceTo(c.pos) < 9);
        if (fans.length) {
          const f = fans.find((a) => a.id === (r.who === 'julia' ? 'clementine' : 'julia')) || pick(fans);
          f.lookAtAgent(c); f.doGreet(); await new Promise((res) => { if (sayLine(f, pickLine(f.id, LINES[f.id].compliment), 2, { onEnd: res }) === false) res(); });
          FX.burst('heart', f.root.position.clone().add(V3(0, 1.6, 0)), 4);
        } else if (c.room === 'nest' && Math.random() < 0.7) await talk(r.who === 'julia' ? W.mirrorJulia : W.mirror);
      })();
      return;
    }
    const W = MOMENT_LINES.wardrobe, c = ag(who), mom = who === 'julia', icons = ['🌅', '🌹', '🌙', '🦇', '🌈'];
    const face = (k) => (mom && Portrait.faces['julia-' + k]) || Portrait.faces['clementine-' + k] || Portrait.painted['clementine-' + k];
    let choices = [0, 1, 2, 3].map((i) => ({ key: i, icon: face(i) ? `<img src="${face(i)}" alt="">` : icons[i], line: W['g' + i] }));
    if (mom) choices.push({ key: JULIA_HOME, icon: Portrait.faces.julia ? `<img src="${Portrait.faces.julia}" alt="">` : icons[4], line: W.g4 });
    const k = await this.ask(mom ? W.askJulia : W.ask, choices, { read: false });   // (the classic look's figurines)
    c.rig.setOutfit(k); c.outfitHold = true; Portrait.trayFace(c); if (Portrait.cur === c) Portrait.show(c);
    FX.burst('sparkle', c.root.position.clone().add(V3(0, 1.0, 0)), 34); FX.burst('heart', c.root.position.clone().add(V3(0, 1.6, 0)), 5); AudioSys.sparkle(); AudioSys.twirl(); c.doGreet();
    if (c.rig.setHair) {   // and her hair (version 34; Julia's too since version 41)
      const hk = await this.ask(mom ? W.askHairJulia : W.askHair, c.rig.hairs.map(([key, , css]) => ({ key, icon: `<span class="swatch" style="background:${css}"></span>`, line: W['hair_' + key] })), { read: false });
      c.rig.setHair(hk); FX.burst(hk === 'rainbow' ? 'star' : 'sparkle', c.root.position.clone().add(V3(0, 1.3, 0)), 28); AudioSys.sparkle();
    }
    if (!mom && c.rig.setAccessory) {   // and something special to wear (version 35): pick one at a time, again to take it off
      const icons = { wand: '🪄', wings: '🧚', pearls: '📿', bow: '🎀', purse: '👛' };
      for (let n = 0; n < 8; n++) {
        const ak = await this.ask(n ? W.askMore : W.askThings, [...Object.keys(icons).map((key) => ({ key, icon: icons[key] + (c.rig.wear.has(key) ? '<span class="tick">✓</span>' : ''), line: W['acc_' + key] })), { key: 'done', icon: '✨', line: W.acc_done }], { read: false });
        if (ak === 'done') break;
        const on = !c.rig.wear.has(ak); c.rig.setAccessory(ak, on);
        if (on) { FX.burst('sparkle', c.root.position.clone().add(V3(0, 1.0, 0)), 18); AudioSys.sparkle(); } else AudioSys.poof();
      }
    }
    if (!mom) { await talk(W.tada); if (Math.random() < 0.7) await talk(W.mirror); return; }
    await talk(W.tadaJulia);
    const cl = ag('clementine');
    if (cl.room === 'nest' && cl.mode === 'act') { cl.lookAtAgent(c); await talk(W.clemMommy); } else if (Math.random() < 0.7) await talk(W.mirrorJulia);
  },
  // taking turns: Clementine wants the throne while Tindra is sitting on it
  async throne() {
    const L = MOMENT_LINES.throne, C = MOMENT_LINES.common, c = ag('clementine'), t = ag('isla'), ts = t.spot;
    this.hold(c, t);
    c.lookAtAgent(t); await talk(L.intro); await talk(L.clemWant); t.lookAtAgent(c); await talk(L.islaHere);
    const swap = async () => {   // Tindra hops down and Clementine climbs up
      t.goTo('throne', { verb: 'look' }); await wait(0.6);
      c.goTo('throne', { verb: 'sit', spot: ts }); await untilTrue(() => c.mode === 'act' && c.spot === ts);
    };
    const ch = await this.ask(C.ask, [{ key: 'turns', icon: '⏳', line: L.turns }, { key: 'together', icon: '👭', line: L.together }, { key: 'mine', icon: '😠', line: L.mine }]);
    if (ch === 'turns') { await talk(L.islaTurn); await swap(); await talk(L.clemThanks); t.lookAtAgent(c); await talk(L.islaLesson); Kind.add(t); }
    else if (ch === 'together') {
      await talk(L.islaScoot);
      t.nudge.set(-0.3, 0, 0);
      const seat = { room: 'throne', pos: ts.pos.clone().add(V3(0.3, 0, 0)), face: ts.face, verbs: ['sit'], sp: 'hf', level: 0, hop: ts.hop, pose: 'throne', approach: ts.approach.clone().add(V3(0.5, 0, 0)), temp: true };
      c.goTo('throne', { verb: 'sit', spot: seat }); await untilTrue(() => c.mode === 'act' && c.spot === seat);
      await talk(L.clemTogether); await talk(L.islaLesson2); Kind.add(t);
    } else {
      await talk(L.clemMine); t.sadT = 40; await talk(L.islaSad); await swap();
      const r = await this.ask(L.repair, [{ key: 'sorry', icon: '🙏', line: C.sorry }, { key: 'nothing', icon: '🤷', line: C.nothing }]);
      if (r === 'sorry') { c.lookAtAgent(t); await talk(L.clemSorry); t.sadT = 0; t.doGreet(); await talk(L.islaForgive); Kind.add(c); }
      else { await talk(L.islaLeave); t.sadT = 70; t.manualHold = 2; t.goTo('bedroom', { verb: 'brush' }); await wait(3); await talk(L.clemLesson); }
    }
  },
};
function ambientChatter(dt) {
  if (!Game.started) return;
  Ambient.t -= dt; if (Ambient.t > 0) return;
  Ambient.t = rand(20, 36);
  if (Chat.busy || Speech.cur || Speech.queue.length) return;
  const sleepers = AGENTS.filter((a) => a.mode === 'act' && (a.verb === 'sleep' || a.verb === 'nap'));
  if (sleepers.length && Math.random() < 0.25) { sayLine(pick(sleepers), 'Zzz...', 1); return; }
  const awake = AGENTS.filter((a) => a.mode === 'act' && a.verb !== 'sleep' && a.verb !== 'nap' && a.greetT <= 0);
  if (!awake.length) return;
  const a = pick(awake), mates = awake.filter((o) => o !== a && o.room === a.room);
  if (mates.length && Math.random() < 0.75) { greet(a, pick(mates), true); return; }
  const pool = LINES[a.id].verb[a.verb]; if (pool) sayLine(a, pickLine(a.id, pool), 1);
}
function greet(a, b, chat = false) {
  Chat.busy = true; Chat.safety = setTimeout(() => endChat(2), 14000);
  const now = nowS(); a.lastGreet[b.id] = now; b.lastGreet[a.id] = now;
  const asleep = b.verb === 'sleep' || b.verb === 'nap';
  const k = a.id + '>' + b.id, pairs = [...(PAIRS[k] ? [PAIRS[k]] : []), ...(MORE_PAIRS[k] || [])], pair = pairs.length ? pairs[(Math.random() * pairs.length) | 0] : null;   // (version 147: a choice of conversations)
  let l1, l2;
  if (asleep) { l1 = pickLine(a.id, SLEEPING_LINES, (t) => fillLine(t, b)); l2 = 'Zzz...'; }
  else if (pair && Math.random() < (chat ? 0.45 : 0.7)) [l1, l2] = pair;
  else { l1 = pickLine(a.id, LINES[a.id][chat ? 'chat' : 'greet'], (t) => fillLine(t, b)); l2 = pickLine(b.id, LINES[b.id].reply, (t) => fillLine(t, a)); }
  a.lookAtAgent(b); a.doGreet();
  const ok = sayLine(a, l1, 1, {
    onEnd: () => {
      if (!asleep) { b.lookAtAgent(a); b.doGreet(); }
      const ok2 = sayLine(b, l2, 1, { onEnd: () => endChat(6) });
      if (ok2 === false) endChat(4);
    },
  });
  if (ok === false) endChat(3);
}
// (version 125) a friend caught doing one of their favourite things: learned, for the journal
function learnFavourite(a) {
  const favs = FAVOURITES[a.id]; if (!favs || a.mode !== 'act') return false;
  const f = favs.find(([v]) => v.split('|').includes(a.verb)); if (!f) return false;
  const key = a.id + ':' + f[0]; if (Progress.get('favourites', []).includes(key)) return false;
  Progress.update('favourites', (l) => [...new Set([...(l || []), key])], []);
  setTimeout(() => Speech.narrate(FAVOURITE_LINES[key], 2), 1800);
  FX.burst('heart', a.root.position.clone().add(V3(0, a.rig.height * a.root.scale.y + 0.4, 0)), 6); AudioSys.chime && AudioSys.chime(1);
  return true;
}
function agentHello(a) {
  learnFavourite(a);
  if (Birthday.hello(a)) return;
  if (Days.hello(a)) return;   // a friend who loves what is on today (version 126)   // it's their birthday (version 115)
  if (Outings.hello(a)) return;   // an outing: they say where they want to go (version 124)
  if (Adventures.hello(a)) return;   // Clementine's adventure: her letter, or the friend making her prize reminds her (version 140)
  if (Potions.hello(a)) return;   // a wish: they say what they wish for (version 112)
  if (Quests.hello(a)) return;   // an errand: one friend wants to talk to another (version 97: even if asleep, they get up for it)
  const asleep = a.mode === 'act' && (a.verb === 'sleep' || a.verb === 'nap');
  if (asleep) { sayLine(a, pickLine(a.id, LINES[a.id].sleepy), 3); if (a.id === 'mochi') AudioSys.snore(); return; }
  if (HideSeek.hello(a)) return;   // found the friend who was hiding (version 91)
  a.greetT = 1.2; greetFX(a);
  const L = LINES[a.id];
  // a rare, quiet line for the right moment (Moth tells you her real name at home in her hideout, or at night)
  if (L.name && (a.room === 'hideout' || Day.slot === 3) && Math.random() < 0.17) { sayLine(a, pickLine(a.id, L.name), 3); return; }
  // not the same thing twice in a row: the last few lines are left out while there are others (version 43)
  const recent = a.recentHello = a.recentHello || [], pool = L.hello.filter((t) => !recent.includes(t));
  const line = pickLine(a.id, pool.length ? pool : L.hello);
  recent.push(line); if (recent.length > Math.min(4, L.hello.length - 1)) recent.shift();
  sayLine(a, line, 3);
}
// send a friend to stand by a point, anywhere in Bramblemoon (version 96: Clementine fetching a lost thing, and taking
// it back to its owner): the nearest clear spot to it, facing it
function walkToPoint(a, p, { face = null, verb = 'look', onReach = null } = {}) {
  const at = standPoint(p.x, p.z); if (!at) return false;
  const [x, z, room] = at;
  const pos = V3(x, 0, z), spot = { room, pos, face: face != null ? face : faceTo(x, z, p.x, p.z), verbs: [verb], sp: 'hqf', level: 0, hop: 0, approach: pos.clone(), temp: true, onReach };
  a.manualHold = Day.secondsLeftInSlot() < 20 ? 2 : 1; a.stay = true; if (Portrait.cur === a) Portrait.tools(a);
  return a.goTo(room, { verb, spot });
}
// (version 121) the nearest place a friend can stand to a point, and the room it is in: [x, z, room], or null for
// nowhere (the open road, the sea). On the castle's floor plan that is the nearest open cell; in a place, outside its
// posts (trees, tables, pillars) and no further out than the place's own spots and wandering points go.
function standPoint(x, z) {
  const pl = placeOf(x, z), P = PLACES[pl];
  if (pl === 'castle') {
    if (!pointClear(x, z) || !roomAt(x, z)) { const n = nearestWalkable(toRow(z), toCol(x)); if (!n || Math.hypot(cellX(n[1]) - x, cellZ(n[0]) - z) > 3) return null; x = cellX(n[1]); z = cellZ(n[0]); }
    const room = roomAt(x, z); return room ? [x, z, room] : null;
  }
  if (P.walk && !P.climbs) return [x, z, pl];   // (a hill or a path keeps friends to it by itself)
  if (P.climbs && P.climbs.some((c) => Math.hypot(x - c.top.x, z - c.top.z) <= c.top.r - 0.3)) return [x, z, pl];   // (up on a raised top: version 122)
  for (const [px, pz, r] of P.posts || []) { const d = Math.hypot(x - px, z - pz); if (d < r + 0.15) { const k = (r + 0.2) / Math.max(d, 1e-3); x = px + (x - px) * k; z = pz + (z - pz) * k; } }
  const hub = P.hub || V3(P.x || 0, 0, 0); let reach = 0;
  for (const w of [...(P.wander || []), ...SPOTS.filter((s) => s.room === pl).map((s) => s.pos)]) reach = Math.max(reach, Math.hypot(w.x - hub.x, w.z - hub.z));
  const d = Math.hypot(x - hub.x, z - hub.z), lim = reach + 0.8;
  if (d > lim) { x = hub.x + (x - hub.x) * lim / d; z = hub.z + (z - hub.z) * lim / d; }
  return [x, z, pl];
}
// (version 121) a spot of the room near a point (the bed, a chair, the stove), when the point was meant for it
function spotNear(a, room, x, z, within = 0.9) {
  let best = null, bd = within;
  for (const s of SPOTS) {
    if (s.room !== room || !s.sp.includes(a.def.species) || s.tea || (s.occupant && s.occupant !== a)) continue;
    const d = Math.hypot(s.pos.x - x, s.pos.z - z); if (d < bd) { bd = d; best = s; }
  }
  return best;
}
// (version 121) send friends to stand exactly where you tapped (or dropped them): a spot that is there (a bed, a seat)
// is used for what it is for, and several friends stand round the point instead of on top of each other
function sendToPoint(group, p) {
  let first = null;
  group.forEach((a, i) => {
    const ang = i * 2.4 + Cam.az, rr = i ? 0.75 + 0.18 * Math.floor(i / 6) : 0, x = p.x + Math.sin(ang) * rr, z = p.z + Math.cos(ang) * rr;
    const at = standPoint(x, z); if (!at) return;
    const s = spotNear(a, at[2], at[0], at[1]);
    let res;
    if (s) { a.manualHold = Day.secondsLeftInSlot() < 20 ? 2 : 1; a.stay = true; if (Portrait.cur === a) Portrait.tools(a); res = a.goTo(s.room, { verb: s.verbs[0], spot: s }); }
    else res = walkToPoint(a, V3(at[0], 0, at[1]), { face: Cam.az + rand(-0.5, 0.5), verb: 'idle' });   // (they turn to face you)
    if (!res) return;
    if (!first) first = [a, res, at[2]];
    if (res !== 'same') previewPath(a);
  });
  if (!first) return false;
  const [a, res, room] = first; AudioSys.go();
  if (res === 'same') sayLine(a, pickLine(a.id, LINES[a.id].here), 3);
  else if (Math.random() < 0.6) { sayLine(a, pickLine(a.id, LINES[a.id].go, (t) => fillLine(t, null, room)), 3); a.announceArrival = true; }
  const gp = V3(p.x, groundAt(p.x, p.z) + 0.08, p.z);
  FX.burst('sparkle', gp, 10, { color: 0xffe39a, spread: 0.35, upMul: 0.4 });
  FX.ring(gp);
  return true;
}
// (version 128) getting about: a friend climbs into something that moves (the balloon, the boat, the mine cart, the
// carriage) and rides wherever it goes, `off` from its middle and turned `ry` from its way; `alight` sets them down
function board(a, obj, off, ry = 0) {
  if (a.spot && a.spot.occupant === a) a.spot.occupant = null;
  a.ride = { obj, off: off.clone(), ry }; a.path = []; a.pi = 0; a.dest = null; a.pending = null; a.spot = null; a.mode = 'act'; a.stay = true; a.setVerb('ride');
  if (UI.group.length === 1 && UI.group[0] === a) Cam.follow = a;
}
function alight(a, x, z, face = 0) {
  if (!a.ride) return; a.ride = null;
  const at = standPoint(x, z) || standPoint(x * 0.9, z * 0.9) || [x, z, placeOf(x, z) === 'castle' ? 'meadow' : placeOf(x, z)], pos = V3(at[0], 0, at[1]);
  a.pos.copy(pos); a.spot = { room: at[2], pos, face, verbs: ['look'], sp: 'hqf', level: 0, hop: 0, approach: pos.clone(), temp: true }; a.mode = 'act'; a.faceTarget = face; a.setVerb('look');
  a.greetT = 1.2; greetFX(a);
}
const _rq = new THREE.Quaternion(), _re = new THREE.Euler();
// (version 121) send friends to a thing you tapped (a toy, the fountain, the cauldron): they walk over, and when the
// first one gets there they play with it
function sendToProp(group, prop) {
  const box = new THREE.Box3().setFromObject(prop.root), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const r = Math.min(2.2, Math.max(size.x, size.z) / 2 + 0.45);
  let played = false, sent = false;
  group.forEach((a, i) => {
    const from = Math.atan2(a.pos.x - c.x, a.pos.z - c.z) + i * 0.7, x = c.x + Math.sin(from) * r, z = c.z + Math.cos(from) * r;
    const at = standPoint(x, z); if (!at) return;
    const s = spotNear(a, at[2], c.x, c.z, r + 0.6);   // (a seat at the table, the spot by the cauldron)
    const t0 = nowS(), reach = (who) => { if (played || nowS() - t0 > 90) return; played = true; who.greetT = 1.2; greetFX(who); prop.onClick(who); };   // (the friend who got there: they can ride it, version 128)
    let res;
    if (s) { s.onReach = reach; a.manualHold = Day.secondsLeftInSlot() < 20 ? 2 : 1; a.stay = true; if (Portrait.cur === a) Portrait.tools(a); res = a.goTo(s.room, { verb: s.verbs[0], spot: s }); }
    else res = walkToPoint(a, c, { verb: 'look', onReach: reach });
    if (res === 'same') reach(a);
    if (res) sent = true;
  });
  if (sent) AudioSys.go();
  return sent;
}
function commandTo(a, room, { quiet = false } = {}) {
  if (!a || !room) return;
  const wasHere = a.room === room && a.mode === 'act';
  a.manualHold = Day.secondsLeftInSlot() < 20 ? 2 : 1;
  a.stay = true;   // (version 92: a friend you move stays there, whatever the time, until you send them home)
  if (Portrait.cur === a) Portrait.tools(a);
  const sched = a.def.schedule.find(([r]) => r === room);
  const res = a.goTo(room, { verb: sched ? sched[1] : null });
  AudioSys.go();
  if (quiet) { if (res && res !== 'same') previewPath(a); }
  else if (res === 'same' || (wasHere && res === true && a.path.length < 3)) sayLine(a, pickLine(a.id, LINES[a.id].here), 3);
  else if (res) { sayLine(a, pickLine(a.id, LINES[a.id].go, (t) => fillLine(t, null, room)), 3); a.announceArrival = true; previewPath(a); }
  // sending a friend down to the dungeon takes the camera down with them when they reach the bottom of the stairs
  a.viewOnWarp = false;   // the camera stays put when a friend goes down or up (Sam's call); follow them (double-click) to go along
}
function onWarp(a) {
  const place = viewOf(a.pos.x, a.pos.z);
  if ((Cam.follow === a || a.viewOnWarp) && View.place !== place && (place !== 'castle' || Cam.follow === a)) View.go(place, Cam.follow === a ? a : null);
  a.viewOnWarp = false;
}
function previewPath(a) {
  let prev = a.pos.clone(), k = 0;
  for (const w of a.path) {
    if (w.warp) { prev = w.p; continue; }
    const d = w.p.distanceTo(prev), n = Math.floor(d / 0.7);
    for (let i = 1; i <= n; i++) { const p = prev.clone().lerp(w.p, i / n); p.y += 0.15; if (k++ < 80) FX.emit('sparkle', p, { color: 0xffe39a, spread: 0.1, upMul: 0.2, lifeMul: 0.8 + k * 0.012, scale: 0.8 }); }
    prev = w.p;
  }
}
function applySchedule(slot, { stagger = true, force = false } = {}) {
  // everyone about to move lets go of their spot first, so a friend can take a seat someone else is leaving
  for (const a of AGENTS) if (!a.stay && (force || a.manualHold <= 1) && a.spot && a.spot.occupant === a) a.spot.occupant = null;
  AGENTS.forEach((a, i) => {
    if (a.stay) return;   // (moved or styled by you: they stay put until "Home")
    if (!force && a.manualHold > 0) { a.manualHold--; if (a.manualHold > 0) return; }
    a.manualHold = 0;
    const [room, verb] = Days.override(a, slot) || a.def.schedule[slot];   // (the day's own plans: version 126)
    const moving = a.goTo(room, { verb, delay: stagger ? 1.6 + i * 0.7 + rand(0, 0.8) : rand(0, 0.4) });
    // The road between the inn and castle takes longer than a phase at walking pace.
    if (moving === true && a.id === 'alexander' && (room === 'inn' || a.spot?.room === 'inn')) a.hurry = 1.9;
  });
}
function placeAtSchedule(slot) {
  for (const a of AGENTS) {
    const [room, verb] = a.def.schedule[slot];
    const s = chooseSpot(a, room, verb); if (s) a.placeAt(s, verb);
  }
}

// =====================================================================
//  DAY CYCLE, LIGHTING, SKY and the ISOMETRIC CAMERA
// =====================================================================
const Day = {
  t: 3.86, slot: 3, playing: true, slotLen: 60, scrubbing: false, night: 1,
  update(dt) {
    if (this.playing && !this.scrubbing && Game.started) this.t = (this.t + dt / this.slotLen) % 4;
    const s = Math.floor(this.t) % 4;
    if (!this.scrubbing && s !== this.slot) { this.slot = s; onSlotChange(s, {}); }
  },
  secondsLeftInSlot() { return (1 - (this.t % 1)) * this.slotLen; },
};
AudioSys.daySlot = () => Day.slot;
// lights
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x7d6a58, 1.0); scene.add(hemi);
const amb = new THREE.AmbientLight(0xffffff, 0.2); scene.add(amb);
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(QUALITY.shadow, QUALITY.shadow);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = LOOK.ink ? 1.5 : 3;   // crisper shadow shapes in the ink look
sun.target.position.set(0, 0, 3); scene.add(sun); scene.add(sun.target);
const C = (h) => new THREE.Color(h);
// bl/bt = bloom strength/threshold, sat/con = saturation/contrast, lift = tint added to shadows, gain = tint multiplied into highlights (display space)
const SKY_CLASSIC = [
  { t: 0.0, top: C('#6b7fd0'), bot: C('#ffc4a8'), sun: C('#ffc6a0'), sI: 1.5, hs: C('#cdd3f5'), hg: C('#6e5a66'), hI: 0.85, a: 0.2, n: 0.3, el: 10, az: 95, exp: 1.02, bt: 1.3, bl: 0.45, sat: 1.16, con: 1.06, lift: [0.035, 0.0, 0.05], gain: [1.03, 0.97, 0.92], vig: 0.35 },
  { t: 0.5, top: C('#78bff2'), bot: C('#ffe9c8'), sun: C('#fff0d6'), sI: 2.7, hs: C('#d6e9ff'), hg: C('#7d6a58'), hI: 1.0, a: 0.2, n: 0.0, el: 33, az: 70, exp: 0.97, bt: 1.6, bl: 0.3, sat: 1.2, con: 1.08, lift: [0.01, 0.01, 0.045], gain: [1.03, 1.0, 0.95], vig: 0.3 },
  { t: 1.5, top: C('#4fa9f0'), bot: C('#cfefff'), sun: C('#ffffff'), sI: 3.0, hs: C('#e4f2ff'), hg: C('#80745f'), hI: 1.15, a: 0.22, n: 0.0, el: 62, az: 15, exp: 0.94, bt: 1.8, bl: 0.25, sat: 1.2, con: 1.08, lift: [0.0, 0.015, 0.05], gain: [1.02, 1.0, 0.96], vig: 0.28 },
  { t: 2.5, top: C('#6653a8'), bot: C('#ffae86'), sun: C('#ffae74'), sI: 2.1, hs: C('#ffcfb0'), hg: C('#54405e'), hI: 0.85, a: 0.18, n: 0.4, el: 17, az: -70, exp: 1.02, bt: 1.2, bl: 0.5, sat: 1.18, con: 1.06, lift: [0.045, 0.0, 0.06], gain: [1.05, 0.96, 0.9], vig: 0.38 },
  { t: 3.0, top: C('#27245f'), bot: C('#9a5d95'), sun: C('#b9a8ff'), sI: 1.0, hs: C('#7d78c8'), hg: C('#2a1d40'), hI: 0.65, a: 0.18, n: 0.85, el: 24, az: -40, exp: 1.15, bt: 0.85, bl: 0.75, sat: 1.06, con: 1.05, lift: [0.02, 0.0, 0.07], gain: [0.98, 0.97, 1.04], vig: 0.45 },
  { t: 3.5, top: C('#0b0e2c'), bot: C('#2b2468'), sun: C('#aec0ff'), sI: 1.15, hs: C('#5664b4'), hg: C('#1b1436'), hI: 0.6, a: 0.16, n: 1.0, el: 48, az: 20, exp: 1.22, bt: 0.8, bl: 0.85, sat: 1.04, con: 1.06, lift: [0.0, 0.01, 0.06], gain: [0.95, 0.98, 1.06], vig: 0.5 },
];
// The storybook look (see src/engine/look.js): skies that run from bright teal-blue to cream or amber, moonlit teal
// nights that stay readable, and warm light with a little teal in the shadows. Version 30 turned the colour back up
// (it had been quieter than the classic table above): a small child's game should be bright, so the saturation is
// about the classic look's and the days are sunnier, while the palette stays teal, cream and amber.
const SKY_INK = [
  { t: 0.0, top: C('#74c3d2'), bot: C('#ffd3b0'), sun: C('#ffd6ae'), sI: 1.6, hs: C('#d8ece8'), hg: C('#6a756a'), hI: 0.95, a: 0.22, n: 0.3, el: 10, az: 95, exp: 1.04, bt: 1.3, bl: 0.4, sat: 1.18, con: 1.04, lift: [0.0, 0.012, 0.02], gain: [1.04, 0.99, 0.93], vig: 0.3 },
  { t: 0.5, top: C('#6ccbe2'), bot: C('#fbeecb'), sun: C('#fff2da'), sI: 2.7, hs: C('#e2f3ee'), hg: C('#857e68'), hI: 1.1, a: 0.22, n: 0.0, el: 33, az: 70, exp: 1.0, bt: 1.6, bl: 0.28, sat: 1.2, con: 1.05, lift: [0.0, 0.012, 0.018], gain: [1.03, 1.0, 0.95], vig: 0.26 },
  { t: 1.5, top: C('#57c2e6'), bot: C('#f2f6dc'), sun: C('#fffbf2'), sI: 3.0, hs: C('#ebf7f1'), hg: C('#8c846c'), hI: 1.18, a: 0.24, n: 0.0, el: 62, az: 15, exp: 0.95, bt: 1.8, bl: 0.22, sat: 1.22, con: 1.05, lift: [0.0, 0.012, 0.02], gain: [1.03, 1.0, 0.96], vig: 0.24 },
  { t: 2.5, top: C('#4a9fb2'), bot: C('#ffb877'), sun: C('#ffbb7c'), sI: 2.1, hs: C('#fbd8b4'), hg: C('#4f5f5e'), hI: 0.95, a: 0.2, n: 0.4, el: 17, az: -70, exp: 1.04, bt: 1.2, bl: 0.45, sat: 1.18, con: 1.04, lift: [0.0, 0.012, 0.025], gain: [1.06, 0.97, 0.89], vig: 0.32 },
  { t: 3.0, top: C('#22687c'), bot: C('#66adae'), sun: C('#c6ecea'), sI: 1.05, hs: C('#7abdc0'), hg: C('#1b424b'), hI: 0.74, a: 0.2, n: 0.85, el: 24, az: -40, exp: 1.17, bt: 0.85, bl: 0.7, sat: 1.1, con: 1.04, lift: [0.0, 0.015, 0.03], gain: [0.97, 1.0, 1.02], vig: 0.4 },
  { t: 3.5, top: C('#12475a'), bot: C('#4696a4'), sun: C('#d2f0f0'), sI: 1.25, hs: C('#5aa7af'), hg: C('#14343d'), hI: 0.7, a: 0.18, n: 1.0, el: 48, az: 20, exp: 1.24, bt: 0.8, bl: 0.8, sat: 1.1, con: 1.04, lift: [0.0, 0.012, 0.028], gain: [0.96, 1.0, 1.03], vig: 0.44 },
];
const SKY = LOOK.ink ? SKY_INK : SKY_CLASSIC;
SKY.push({ ...SKY[0], t: 4.0 });
const starsEl = document.getElementById('stars');
const L = { top: C('#fff'), bot: C('#fff'), sun: C('#fff'), hs: C('#fff'), hg: C('#fff') };
const WATER_NIGHT_TINT = new THREE.Color(0.42, 0.5, 0.78);
const WATER_DAY = LOOK.ink ? { deep: C('#2b8a96'), shallow: C('#8fd3ca'), glint: C('#ffffff') } : { deep: C('#2f86c4'), shallow: C('#7fd3ea'), glint: C('#ffffff') };
const WATER_NIGHT = LOOK.ink ? { deep: C('#0d3a48'), shallow: C('#2f7482'), glint: C('#d2f2ee') } : { deep: C('#141f4d'), shallow: C('#2c4a8a'), glint: C('#c7d6ff') };
const WIN_DAY = C(LOOK.ink ? '#a6d2cf' : '#9cc6ea'), WIN_NIGHT = C(LOOK.ink ? '#16404c' : '#2a2c55');
const CLOUD_DAY = C(LOOK.ink ? '#fff7e6' : '#ffffff'), CLOUD_NIGHT = C(LOOK.ink ? '#5f9aa0' : '#48508a');
function applyLighting(t) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1].t <= t) i++;
  const A = SKY[i], B = SKY[i + 1], k = smoothstep(0, 1, (t - A.t) / (B.t - A.t));
  for (const key of ['top', 'bot', 'sun', 'hs', 'hg']) L[key].lerpColors(A[key], B[key], k);
  const n = lerp(A.n, B.n, k); Day.night = n;
  const el = lerp(A.el, B.el, k) * DEG, az = lerp(A.az, B.az, k) * DEG;
  sun.color.copy(L.sun); sun.intensity = lerp(A.sI, B.sI, k) * Weather.dim;   // (dimmer in a shower or the snow, version 56)
  sun.position.set(Math.cos(el) * Math.sin(az) * 70, Math.sin(el) * 70, 3 + Math.cos(el) * Math.cos(az) * 70);
  hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = lerp(A.hI, B.hI, k);
  amb.intensity = lerp(A.a, B.a, k);
  renderer.toneMappingExposure = lerp(A.exp, B.exp, k);
  SkyBG.set(L.top, L.bot, smoothstep(0.35, 0.9, n));
  scene.fog.color.lerpColors(L.bot, L.top, 0.35);
  HAZE.uHaze.value.lerpColors(L.bot, L.top, 0.2);
  WATER.tint.value.setRGB(1, 1, 1).lerp(WATER_NIGHT_TINT, n);   // (the storybook water darkens to a moonlit blue: version 102)
  scene.environmentIntensity = lerp(0.14, 0.08, n);
  Post.grade(A, B, k);
  const u = MAT.water.uniforms;
  u.uDeep.value.lerpColors(WATER_DAY.deep, WATER_NIGHT.deep, n); u.uShallow.value.lerpColors(WATER_DAY.shallow, WATER_NIGHT.shallow, n); u.uGlint.value.lerpColors(WATER_DAY.glint, WATER_NIGHT.glint, n);
  for (const w of WINDOW_MATS) { w.mat.color.lerpColors(WIN_DAY, WIN_NIGHT, n); w.mat.emissive.copy(w.glow); w.mat.emissiveIntensity = n * 1.7; }
  if (CLOUD_MAT.m) { CLOUD_MAT.m.color.lerpColors(CLOUD_DAY, CLOUD_NIGHT, n); CLOUD_MAT.m.emissiveIntensity = 0.25 * (1 - n); CLOUD_MAT.m.opacity = 0.95 - n * 0.35; }
  // an outdoor place (one with no lighting of its own) has the same sun, moved over to its own plot
  // In the castle's view the sun and its shadows follow the camera (version 45: the village is down the road, past
  // the shadow map's reach from the castle). Version 142: it glides along with the camera and is then nudged onto the
  // shadow map's own grid of texels, so shadows neither shimmer as the view pans nor jump (it used to move in steps
  // of 4, which are not whole texels: every shadow hopped a little each time).
  const px = View.place === 'castle' ? Cam.goal.x : PLACES[View.place].x || 0, pz = View.place === 'castle' ? Cam.goal.z - 3 : 0;
  sun.position.x += px; sun.position.z += pz; sun.target.position.set(px, 0, 3 + pz);
  snapSun();
  if (PLACES[View.place].light) { placeLighting(PLACES[View.place]); return 1; }
  return n;
}
// nudge the sun (and its target) so the shadow camera sits on whole texels of the shadow map (version 142)
const _sz = new THREE.Vector3(), _sx = new THREE.Vector3(), _sy = new THREE.Vector3();
function snapSun() {
  const cam = sun.shadow.camera, tx = (cam.right - cam.left) / sun.shadow.mapSize.x;
  _sz.subVectors(sun.position, sun.target.position).normalize();
  _sx.crossVectors(cam.up, _sz); if (_sx.lengthSq() < 1e-8) return; _sx.normalize(); _sy.crossVectors(_sz, _sx);
  const a = sun.position.dot(_sx), b = sun.position.dot(_sy);
  _sx.multiplyScalar(Math.round(a / tx) * tx - a); _sy.multiplyScalar(Math.round(b / tx) * tx - b);
  sun.position.add(_sx).add(_sy); sun.target.position.add(_sx).add(_sy);
}
// A place with a `light` record on it (see src/engine/places.js) looks the same at any time of day: these are the same
// settings the SKY table gives the castle, as one fixed set. The sun sits up and to the side of the place's plot.
function placeLighting(pl) {
  const m = pl.light; if (!m.topC) { m.topC = C(m.top); m.botC = C(m.bot); }
  sun.color.set(m.sun); sun.intensity = m.sunI;
  sun.position.set(pl.x - 22, 60, 30); sun.target.position.set(pl.x, 0, 0);
  hemi.color.set(m.sky); hemi.groundColor.set(m.ground); hemi.intensity = m.hemiI; amb.intensity = m.amb;
  renderer.toneMappingExposure = m.exposure;
  SkyBG.set(m.topC, m.botC, 0);
  scene.fog.color.set(m.fog); scene.environmentIntensity = m.env;
  Post.grade(m, m, 0);
}
const _fm = new THREE.Matrix4(), _fp = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fs = new THREE.Vector3();
function flicker(t, dt, n) {
  for (const tc of TORCHES) {
    tc.flare = Math.max(0, tc.flare - dt * 0.8);
    const hidden = (tc.side && SIDES[tc.side].k < 0.92) || (tc.wall && tc.wall.k < 0.6);
    const f = 1 + Math.sin(t * 13 + tc.phase) * 0.14 + Math.sin(t * 23 + tc.phase * 2) * 0.08 + tc.flare * 1.6;
    if (hidden) _fs.set(0, 0, 0); else _fs.set(1 + tc.flare * 0.8, f, 1 + tc.flare * 0.8);
    TORCH_FLAMES.setMatrixAt(tc.idx, _fm.compose(tc.p, _fq, _fs));
    _fp.copy(tc.p); _fp.y -= 0.05; if (!hidden) _fs.set(1, f, 1);
    TORCH_CORES.setMatrixAt(tc.idx, _fm.compose(_fp, _fq, _fs));
    Glow.set(tc.glow, hidden ? 0 : (0.8 + n * 1.0) * (1 + tc.flare * 1.4), hidden ? 0 : (0.3 + n * 0.55) * (0.85 + Math.sin(t * 17 + tc.phase) * 0.1) + tc.flare * 0.4);
  }
  TORCH_FLAMES.instanceMatrix.needsUpdate = TORCH_CORES.instanceMatrix.needsUpdate = true;
  for (const c of CANDLES) { const f = 1 + Math.sin(t * 15 + c.phase) * 0.15; if (c.f) { _fs.set(1, f, 1); CANDLE_FLAMES.setMatrixAt(c.idx, _fm.compose(c.p, _cq, _fs)); } Glow.set(c.gl, c.f ? 0.55 : 1.3, (0.3 + n * 0.5) * f); }
  CANDLE_FLAMES.instanceMatrix.needsUpdate = true;
  Glow.update(Cam.pxPerUnit);
  for (const l of LIGHTS) { const fl = l.flicker ? 1 + Math.sin(t * 11 + l.phase) * 0.06 + Math.sin(t * 27 + l.phase) * 0.04 : 1; l.l.intensity = l.base * (l.day + (1 - l.day) * n) * fl; }
  for (const f of FLAGS) {
    const p = f.m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = f.base[i * 3]; p.setZ(i, Math.sin(x * 3 - t * 5 + f.phase) * 0.12 * (x / f.len)); }
    p.needsUpdate = true;
  }
}
function drawStars() {
  const c = starsEl, w = c.width = innerWidth * 1, h = c.height = innerHeight * 1, g = c.getContext('2d'), r = mulberry32(99);
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h * 0.9, s = r() < 0.08 ? 2.2 : r() < 0.4 ? 1.4 : 0.9; g.fillStyle = `rgba(255,255,${220 + r() * 35},${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
  const mr = Days.bigMoon ? 64 : 26;   // (a full moon on its day: version 126)
  g.fillStyle = 'rgba(255,250,230,0.95)'; g.beginPath(); g.arc(w * 0.82, h * 0.16, mr, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,250,230,0.12)'; g.beginPath(); g.arc(w * 0.82, h * 0.16, mr * 1.7, 0, TAU); g.fill();
  if (Days.bigMoon) { g.fillStyle = 'rgba(220,210,190,0.35)'; for (const [dx, dy, r] of [[-18, -10, 12], [14, 8, 9], [-4, 22, 7], [20, -18, 6]]) { g.beginPath(); g.arc(w * 0.82 + dx, h * 0.16 + dy, r, 0, TAU); g.fill(); } }
  SkyBG.starsChanged();
}

// ---------- camera ----------
const Cam = {
  cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400),
  az: 45 * DEG, azT: 45 * DEG, elev: 36 * DEG, target: V3(0, 0, 1.5), goal: V3(0, 0, 1.5), view: 30, viewGoal: 30, follow: null, pxPerUnit: 30,
  defaultView() { const a = innerWidth / innerHeight, usable = Math.max(0.45, (innerHeight - 250) / innerHeight); return clamp(Math.max(22.5 / usable, 42 / a), 24, 64); },
  home() {
    const c = PLACES[View.place].camera;
    this.goal.set(...c.home); this.viewGoal = clamp(this.defaultView() * c.zoom, c.min, c.max);
    this.follow = null;
  },
  right() { return V3(Math.cos(this.az), 0, -Math.sin(this.az)); },
  fwd() { return V3(-Math.sin(this.az), 0, -Math.cos(this.az)); },
  pan(dxPx, dyPx) {
    const upp = this.view / innerHeight;
    this.goal.addScaledVector(this.right(), -dxPx * upp).addScaledVector(this.fwd(), dyPx * upp / Math.sin(this.elev));
    this.follow = null; this.goal.y *= 0.9; this.clampGoal();
  },
  zoomAt(factor, sx, sy) {
    if (View.outside && factor < 1) { UI.setOutside(false); return; }   // zooming in on the showpiece lifts it off
    const nv = clamp(this.viewGoal * factor, 8, 64); const ratio = 1 - nv / this.viewGoal;
    const aspect = innerWidth / innerHeight, nx = sx / innerWidth * 2 - 1, ny = -(sy / innerHeight * 2 - 1);
    if (sx != null && !this.follow) this.goal.addScaledVector(this.right(), nx * this.viewGoal * aspect / 2 * ratio).addScaledVector(this.fwd(), ny * this.viewGoal / 2 / Math.sin(this.elev) * ratio);
    this.viewGoal = nv; this.clampGoal();
  },
  rotate(dir) { this.azT += dir * Math.PI / 2; AudioSys.pop(); },
  focusOn(a) {
    if (viewOf(a.pos.x, a.pos.z) !== View.place) { View.go(viewOf(a.pos.x, a.pos.z), a); return; }
    this.goal.set(a.pos.x, a.pos.y, a.pos.z); this.clampGoal(); this.viewGoal = Math.min(this.viewGoal, 17);
  },
  clampGoal() {
    const [x0, x1, z0, z1] = PLACES[View.place].camera.bounds;
    this.goal.x = clamp(this.goal.x, x0, x1); this.goal.z = clamp(this.goal.z, z0, z1);
    this.goal.y = clamp(this.goal.y, 0, View.outside ? 7 : 4);
  },
  // (version 142, no more shaking) Following a friend, the camera keeps them exactly where they are on the screen and
  // only the distance it still has to catch up shrinks, so uneven frames (an iPad drops some) never jiggle them about;
  // it used to chase a point that moved on by a different amount each frame. step() calls this after the friends
  // have moved, so the camera sees where they are now. The picture is drawn from a camera nudged onto the screen's
  // pixel grid, so the castle slides by whole pixels and its ink lines and textures don't crawl as it moves.
  lag: V3(), _x: V3(), _y: V3(),
  update(dt) {
    const follow = this.follow && viewOf(this.follow.root.position.x, this.follow.root.position.z) === View.place;
    if (this.follow && !follow) View.go(viewOf(this.follow.root.position.x, this.follow.root.position.z), this.follow);
    if (follow) {
      const fp = this.follow.root.position, k = Math.exp(-6 * dt), L = this.lag;
      if (this._fw !== this.follow) L.set(this.target.x - fp.x, 0, this.target.z - fp.z);   // (just started following: glide over to them)
      else {
        L.multiplyScalar(k);
        const jx = fp.x - this._fp.x, jz = fp.z - this._fp.z; if (jx * jx + jz * jz > 2.25) { L.x -= jx; L.z -= jz; }   // (they hopped a long way: glide after them)
      }
      if (L.lengthSq() > 1600) L.set(0, 0, 0);   // (another place: a cut, behind the curtain)
      this._fw = this.follow; this._fp = (this._fp || V3()).copy(fp);
      this.goal.set(fp.x, fp.y, fp.z);
      this.target.set(fp.x + L.x, this.target.y + (fp.y - this.target.y) * (1 - k), fp.z + L.z);
    } else { this._fw = null; this.target.lerp(this.goal, 1 - Math.exp(-6 * dt)); }
    this.view = damp(this.view, this.viewGoal, 7, dt);
    this.az = dampAngle(this.az, this.azT, 6, dt);
    const aspect = innerWidth / innerHeight, h = this.view, w = h * aspect, c = this.cam;
    // On an upright phone the portrait takes 170px on the left and the controls 110px on the right.
    // Centre the friend in the remaining space and ease back to the middle on release.
    this.inset = damp(this.inset || 0, follow && innerWidth <= 560 && Portrait.el?.classList.contains('on') ? 30 : 0, 9, dt);
    const shift = Math.round(this.inset) * h / innerHeight;
    c.left = -w / 2 - shift; c.right = w / 2 - shift; c.top = h / 2; c.bottom = -h / 2; c.updateProjectionMatrix();
    const d = V3(Math.cos(this.elev) * Math.sin(this.az), Math.sin(this.elev), Math.cos(this.elev) * Math.cos(this.az));
    c.position.copy(this.target).addScaledVector(d, 150); c.lookAt(this.target);
    const px = h / renderer.domElement.height;   // (one pixel, in the world)
    c.updateMatrixWorld(); this._x.setFromMatrixColumn(c.matrixWorld, 0); this._y.setFromMatrixColumn(c.matrixWorld, 1);
    const sx = c.position.dot(this._x), sy = c.position.dot(this._y);
    c.position.addScaledVector(this._x, Math.round(sx / px) * px - sx).addScaledVector(this._y, Math.round(sy / px) * px - sy); c.updateMatrixWorld();
    this.pxPerUnit = renderer.domElement.height / h;
    HAZE.uCenter.value.set(this.target.x, this.target.z);   // (the haze sits round wherever the camera looks, so the far north is clear when you go there: version 100)
  },
};
// ---------- castle or dungeon: which one the camera shows ----------
// Going down (or up) draws a dark curtain over the screen, swaps which world is drawn and moves the camera, then
// lifts the curtain while the camera glides the last few steps down (or up).
// which place the camera shows: 'castle' or any other place's id ('dungeon' down the stairwell, 'nest' up in the Secret Tower).
// Only that floor is drawn; switching goes behind a dark curtain, like The Sims going up or down a floor.
const View = {
  place: 'castle', busy: false, visited: {}, outside: true, _queued: null,
  get down() { return this.place === 'dungeon'; },
  go(place, focus = null, after = null) {
    // a joined place (the village, version 45) is part of its parent's ground: be in that view and glide over
    if (PLACES[place] && PLACES[place].joined) {
      const host = viewOfPlace(place), glide = () => {
        const c = PLACES[place].camera; Cam.follow = focus || null; Cam.goal.set(...(focus ? [focus.pos.x, 0, focus.pos.z] : c.home)); Cam.viewGoal = Math.min(Cam.viewGoal, (c.max || 50) * 0.75); Cam.clampGoal();
        if (PLACES[place].narration && !this.visited[place]) { this.visited[place] = true; Speech.narrate(pick(PLACES[place].narration), 2); }
        if (after) after();
      };
      if (this.place !== host || this.busy) this.go(host, focus, glide); else glide();
      return;
    }
    if (this.busy) { this._queued = [place, focus, after]; return; }
    if (place === this.place) { if (after) after(); return; }
    this.busy = true; const veil = document.getElementById('veil'), theme = PLACES[place].veil || PLACES[this.place].veil || '';   // (a place may have its own veil: the Dream Room's swirl, version 52)
    veil.className = theme; veil.classList.add('on'); if (theme === 'magic') AudioSys.twirl && AudioSys.twirl();
    if (PLACES[place].floor < PLACES[this.place].floor) AudioSys.descend(); else AudioSys.ascend();
    setTimeout(() => {
      this.set(place, focus); veil.classList.remove('on'); this.busy = false;
      if (after) after();
      if (PLACES[place].narration && !this.visited[place]) { this.visited[place] = true; Speech.narrate(pick(PLACES[place].narration), 2); }
      if (this._queued) { const q = this._queued; this._queued = null; this.go(...q); }
    }, theme ? 620 : 340);
  },
  set(place, focus = null) {
    if (PLACES[place].joined) {   // (version 45) a joined place is seen from its parent's view, with the camera over it
      this.set(viewOfPlace(place), focus); const c = PLACES[place].camera;
      if (!focus) { Cam.goal.set(...c.home); Cam.clampGoal(); Cam.target.copy(Cam.goal); }
      return;
    }
    const from = this.place;
    const follow = Cam.follow && viewOf(Cam.follow.pos.x, Cam.follow.pos.z) === place ? Cam.follow : null;
    this.place = place; for (const pl of PLACE_LIST) if (pl.group) pl.group.visible = viewOfPlace(pl.id) === place;   // only the place the camera is in is drawn (and the places joined to it)
    AudioSys.mood = PLACES[place].music;
    Cam.home(); Cam.follow = follow;
    if (focus && viewOf(focus.pos.x, focus.pos.z) === place) { Cam.goal.copy(focus.pos); Cam.clampGoal(); Cam.viewGoal = Math.min(Cam.viewGoal, 17); }
    Cam.view = Cam.viewGoal; Cam.target.copy(Cam.goal); Cam.target.y += PLACES[place].floor < PLACES[from].floor ? 3 : -2;
    UI.setPlaceBtns();
    if (Pause.on) Post.render(0);
  },
};
// ---------- sky backdrop, haze and soft reflections ----------
// The sky is a full-screen quad drawn behind everything, so post effects treat it as part of the picture.
const SkyBG = (() => {
  const stars = new THREE.CanvasTexture(starsEl); stars.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uStars: { value: stars }, uStarA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uBot; uniform sampler2D uStars; uniform float uStarA; varying vec2 vUv;
      void main(){
        vec3 c = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y));
        vec4 st = texture2D(uStars, vUv);
        c = mix(c, st.rgb * 1.6, st.a * uStarA);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  m.frustumCulled = false; m.renderOrder = -1e6; m.userData.noAO = true; scene.add(m);
  return {
    set(top, bot, starA) { mat.uniforms.uTop.value.copy(top); mat.uniforms.uBot.value.copy(bot); mat.uniforms.uStarA.value = starA; },
    starsChanged() { stars.dispose(); stars.needsUpdate = true; },   // a rotated phone needs new storage for the resized canvas
  };
})();
// light haze on the far side of the island (the camera always sits 150 units from its target)
scene.fog = new THREE.Fog(0xcfefff, 175, 520);
// a soft studio environment gives metals and stone gentle reflected light
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
  pm.dispose();
}

// ---------- post-processing: contact shadows, glow, colour grade ----------
// ambient occlusion that ignores see-through things (water, fading walls, room highlights, glows, outlines)
class SoftAOPass extends GTAOPass {
  overrideVisibility() {
    const cache = this._visibilityCache;
    this.scene.traverse((o) => {
      cache.set(o, o.visible);
      if (o.isPoints || o.isLine || o.isSprite || o.userData.noAO) { o.visible = false; return; }
      const m = o.material;
      if (o.isMesh && m && !Array.isArray(m) && (m.isShaderMaterial || m.side === THREE.BackSide || (m.transparent && (m.opacity < 0.97 || !m.depthWrite)))) o.visible = false;
    });
  }
  // on high-density screens the AO buffers run at half resolution
  setSize(w, h) { const k = renderer.getPixelRatio() > 1.2 ? 0.5 : 1; super.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); }
}
// ---------- ink outlines (the storybook look; see src/engine/look.js) ----------
// Draws a dark ink line wherever one shape ends and another begins. It reads the depth and surface direction of every
// pixel (the same pictures the ambient-occlusion pass makes; when that pass is off, this one draws them itself) and
// inks a pixel when its neighbours are at a different depth (the outline of a shape) or face a different way (a
// crease, a corner). Glows, water, sparkles and see-through things aren't in those pictures, so they get no lines.
const InkShader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, tNormal: { value: null },
    uTexel: { value: new THREE.Vector2(1, 1) }, uRange: { value: 399 }, uNear: { value: 1 }, uFocus: { value: 150 },
    uInk: { value: new THREE.Vector3(0.012, 0.03, 0.045) }, uStrength: { value: 0.92 }, uFade: { value: new THREE.Vector2(42, 96) }, uZoom: { value: 30 },
    uTint: { value: 0 }, uCrease: { value: 0.8 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform sampler2D tNormal;
    uniform vec2 uTexel; uniform float uRange; uniform float uNear; uniform float uFocus; uniform vec3 uInk; uniform float uStrength; uniform vec2 uFade; uniform float uZoom; uniform float uTint; uniform float uCrease; varying vec2 vUv;
    float dist(vec2 uv){ return uNear + texture2D(tDepth, uv).x * uRange; }   // the camera is orthographic, so depth is a plain distance
    vec3 nrm(vec2 uv){ return normalize(texture2D(tNormal, uv).xyz * 2.0 - 1.0); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
      float d0 = dist(vUv), dl = dist(vUv - dx), dr = dist(vUv + dx), du = dist(vUv + dy), dd = dist(vUv - dy);
      // a flat surface, however steeply it tilts away, changes depth evenly, so this is zero on it and jumps at an edge
      float bend = abs(dl + dr - 2.0 * d0) + abs(du + dd - 2.0 * d0);
      float outline = smoothstep(0.05, 0.22, bend);
      vec3 n0 = nrm(vUv);
      float turn = max(max(1.0 - dot(n0, nrm(vUv - dx)), 1.0 - dot(n0, nrm(vUv + dx))), max(1.0 - dot(n0, nrm(vUv + dy)), 1.0 - dot(n0, nrm(vUv - dy))));
      // seen from far away (few screen pixels to a step), small things like battlements would clot into black beads:
      // creases fade out and the outlines go lighter
      float close = smoothstep(9.0, 26.0, uZoom);
      float crease = smoothstep(0.45, 0.95, turn) * uCrease * close;
      float nearest = min(d0, min(min(dl, dr), min(du, dd)));
      float fade = 1.0 - smoothstep(uFade.x, uFade.y, abs(nearest - uFocus));
      float ink = max(outline, crease) * fade * uStrength * mix(0.5, 1.0, close);
      // the line's colour: the ink, pulled towards a deep shade of whatever it is drawn on
      vec3 line = mix(uInk, min(c.rgb, vec3(1.0)) * c.rgb * 0.36 + uInk * 0.6, uTint);
      gl_FragColor = vec4(mix(c.rgb, line, ink), c.a);
    }`,
};
class InkPass extends ShaderPass {
  constructor(ao, cam) { super(InkShader); this.ao = ao; this.cam = cam; this.width = 1; }
  render(renderer, writeBuffer, readBuffer, dt, mask) {
    const ao = this.ao, rt = ao.normalRenderTarget, u = this.uniforms;
    if (!ao.enabled) { ao.overrideVisibility(); ao.renderOverride(renderer, ao.normalMaterial, rt, 0x7777ff, 1.0); ao.restoreVisibility(); }   // nobody else has drawn the depth and direction pictures this frame
    u.tDepth.value = rt.depthTexture; u.tNormal.value = rt.texture;
    const wide = (renderer.getPixelRatio() > 1.2 ? 1.15 : 1.7) * this.width;
    u.uTexel.value.set(wide / rt.width, wide / rt.height);
    u.uNear.value = this.cam.near; u.uRange.value = this.cam.far - this.cam.near;
    u.uZoom.value = Cam.pxPerUnit / renderer.getPixelRatio();   // screen pixels to one step of the world
    super.render(renderer, writeBuffer, readBuffer, dt, mask);
  }
}
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 1 }, uCon: { value: 1 }, uVig: { value: 0.3 }, uAspect: { value: 1 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uLift; uniform vec3 uGain; uniform float uSat; uniform float uCon; uniform float uVig; uniform float uAspect; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      const vec3 W = vec3(0.2126, 0.7152, 0.0722);
      c = mix(vec3(dot(c, W)), c, uSat);
      c = (c - 0.5) * uCon + 0.5;
      float l = clamp(dot(c, W), 0.0, 1.0);
      c += uLift * (1.0 - l) * (1.0 - l);
      c *= mix(vec3(1.0), uGain, l);
      vec2 d = vUv - 0.5; d.x *= uAspect;
      c *= 1.0 - uVig * smoothstep(0.4, 1.1, length(d));
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};
const Post = {
  ok: false, composer: null, ao: null, ink: null, bloom: null, gradePass: null,
  init() {
    try {
      // 4x antialiasing on ordinary screens; on Retina-density screens the pixels are small enough that 2x looks the same
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: QUALITY.lite || renderer.getPixelRatio() >= 1.75 ? 2 : 4 });
      const c = this.composer = new EffectComposer(renderer, rt);
      c.setPixelRatio(renderer.getPixelRatio()); c.setSize(innerWidth, innerHeight);
      c.addPass(new RenderPass(scene, Cam.cam));
      const ao = this.ao = new SoftAOPass(scene, Cam.cam, innerWidth, innerHeight);
      ao.updateGtaoMaterial({ radius: 1.8, distanceExponent: 1.6, thickness: 2.5, scale: 2.4, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 9, rings: 2, samples: 16 });
      ao.blendIntensity = 1; ao.enabled = QUALITY.ao;
      c.addPass(ao);
      if (LOOK.ink) {
        const ink = this.ink = new InkPass(ao, Cam.cam), L = LOOK.line;
        ink.uniforms.uInk.value.set(...L.color); ink.uniforms.uStrength.value = L.strength; ink.uniforms.uFade.value.set(L.fadeNear, L.fadeFar);
        ink.uniforms.uTint.value = L.tint; ink.uniforms.uCrease.value = L.crease; ink.width = L.width;
        c.addPass(ink);
      }
      this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.55, 0.92);
      c.addPass(this.bloom);
      c.addPass(new OutputPass());
      this.gradePass = new ShaderPass(GradeShader); c.addPass(this.gradePass);
      this.setSize();
      // with bloom in play, flames and embers can glow brighter than white
      MAT.fire.color.multiplyScalar(2.2); MAT.fireCore.color.multiplyScalar(2.6);
      this.ok = true;
    } catch (err) { console.warn('Post effects unavailable, drawing plainly', err); this.ok = false; }
  },
  setSize() {
    if (!this.composer) return;
    this.composer.setPixelRatio(renderer.getPixelRatio()); this.composer.setSize(innerWidth, innerHeight);
    this.gradePass.uniforms.uAspect.value = innerWidth / innerHeight;
  },
  grade(A, B, k) {
    if (!this.ok) return;
    const u = this.gradePass.uniforms;
    u.uLift.value.set(lerp(A.lift[0], B.lift[0], k), lerp(A.lift[1], B.lift[1], k), lerp(A.lift[2], B.lift[2], k));
    u.uGain.value.set(lerp(A.gain[0], B.gain[0], k), lerp(A.gain[1], B.gain[1], k), lerp(A.gain[2], B.gain[2], k));
    u.uSat.value = lerp(A.sat, B.sat, k); u.uCon.value = lerp(A.con, B.con, k); u.uVig.value = lerp(A.vig, B.vig, k);
    this.bloom.strength = lerp(A.bl, B.bl, k); this.bloom.threshold = lerp(A.bt, B.bt, k);
  },
  render(dt) { if (this.ok) this.composer.render(dt); else renderer.render(scene, Cam.cam); },
  // called when the machine can't keep up and the resolution is already at its floor
  shed() {
    if (!this.ok) return false;
    if (this.ao.enabled) { this.ao.enabled = false; return true; }
    if (this.bloom.enabled) { this.bloom.enabled = false; return true; }
    return false;
  },
};
function updateWalls(dt) {
  const d = V3(Math.sin(Cam.azT), 0, Math.cos(Cam.azT)), out = View.outside;
  // the outside view: roofs drop on and every wall stays standing
  ROOFS.k = damp(ROOFS.k, out ? 1 : 0, out ? 5 : 2.6, dt); ROOFS.group.visible = ROOFS.k > 0.02; ROOFS.group.position.y = (1 - ROOFS.k) * 18;
  for (const k in SIDES) {
    const s = SIDES[k]; s.target = (s.n.dot(d) > 0.1 || (s.between && s.between(Cam.goal, d))) && !out ? CUR.low / CUR.H : 1; s.k = damp(s.k, s.target, 4, dt); s.group.scale.y = s.k; s.texK.value = s.k;
    s.deco.scale.y = s.k; s.deco.visible = s.k > 0.6;
  }
  for (const f of FADERS) {
    const low = !out && (f.kind === 'corner' ? f.dir.dot(d) > 0.9 : f.dir.dot(d) > 0.1);
    f.cur = damp(f.cur, low ? 0.18 : 1, 4, dt);
    if (f.kind === 'gate') {   // (version 116: the gatehouse is trimmed off low rather than squashed, so the stone over its passage never comes down to the height of friends' legs as they walk through)
      if (!f.clip) { f.clip = new THREE.Plane(V3(0, -1, 0), 99); const mats = new Set(); f.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material)) mats.add(o.material); }); for (const m of mats) m.clippingPlanes = [...(m.clippingPlanes || []), f.clip]; }
      f.root.scale.y = 1; f.texK.value = 1; f.clip.constant = f.cur > 0.97 ? 99 : Math.max(0.95, 6.5 * f.cur);
    } else { f.root.scale.y = f.cur; f.texK.value = f.cur; }
    if (f.roofMats) { const vis = f.cur > 0.6 && ROOFS.k < 0.5; f.root.traverse((o) => { if ((o.isMesh || o.isSprite) && f.roofMats.includes(o.material)) o.visible = vis; }); }
  }
  if (BRIDGE.gateFader) for (const tp of BRIDGE.tops) tp.y = 3.9 * BRIDGE.gateFader.cur;
  for (const pl of PLACE_LIST) for (const w of pl.walls) {   // other places' walls nearest the camera sink the same way
    w.k = damp(w.k, w.n.dot(d) > 0.1 && (!w.near || (!out && w.near(Cam.goal, Cam.view))) ? 0.2 : 1, 4, dt); w.group.scale.y = w.k; w.texK.value = w.k;   // (`near`: only when the camera is close, version 48)
    for (const o of w.deco) o.visible = w.k > 0.6;
  }
}
function fadeMats(mats, k) { for (const m of mats) { m.opacity = k; m.depthWrite = k > 0.96; } }
const SLOT_NAMES = ['Morning', 'Midday', 'Evening', 'Midnight'], SLOT_ICONS = ['sunrise', 'sun', 'sunset', 'moon'];
const overlay = document.getElementById('overlay');
const _sp = new THREE.Vector3();
function toScreen(v) { _sp.copy(v).project(Cam.cam); return [(_sp.x + 1) / 2 * innerWidth, (1 - _sp.y) / 2 * innerHeight, _sp.z]; }

// ---------- portrait card ----------
// Painted portraits are listed in assets/portraits/index.json ({ "mochi": "mochi.webp", "clementine-2": ... },
// made by tools/portraits.py); until one exists the card shows a large render of the 3D model.
// ---------- the scroll: a checklist of things to try, ticked by hand and kept in this browser ----------
const TODO = [
  'Send a friend over the bridge to the ballroom in the Royal Wing',
  'Put everyone to bed in their own bedrooms',
  'Click the piano in the ballroom to start the grand ball',
  'Have a tea party in the meadow',
  'Leave someone out of the tea party, then help Clementine make it right',
  "Pick a dress at Clementine's wardrobe in her Secret Tower",
  'Put the fairytale castle top on, then lift it off again',
  'Find the signpost where the road splits in the woods',
  'Send a friend down the road to the village',
  'Ring the bell in the village',
  'At a tea party, help Mochi and Stardust with the last cupcake',
  'Send Clementine to the Throne Room while Tindra sits on the throne',
  'Fill the Kindness Jar with hearts',
  'Send Clementine up to the Magic Mirror in her Secret Tower',
  'Open the toy chest and ride the rocking horse',
  'Send everyone to the dungeon to meet Boo',
  'Click Boo the ghost and Mr. Bones',
  'Make the mushrooms in the dungeon change colour',
  'Turn Mochi into a dragon (send him to Queen Julia in the Throne Room in the evening)',
  "See all four of Clementine's dresses (slide the sun along the sky bar)",
  'Hear Queen Julia sing to the moon at midnight',
  "Spot a shooting star with the telescope in the Witch's Tower",
  'Find a book to read in the Library',
  'Play the lullaby on the music box',
  'Make the fountain splash',
  'Lower the drawbridge and send Stardust to the meadow',
  'Climb the Witch\'s Tower on the crag and wake the sleepy owl',
  'Find a sparkling ingredient and brew a potion in the Witch\'s Tower',
  'Fill Moth\'s spell book with all seven potions',
  'Turn Mochi into a dragon with a potion',
  'Get the oven to bake a cookie',
  'Go out through the ballroom\'s garden doors and into Bramblemoon Forest',
  'Tap the fairy ring in the forest and watch the fairies dance',
  'Visit the forest at midnight to see the glowing mushrooms',
  'Open the map and tap a friend to go and find them',
  'Help a friend who has a ! over their head find what they lost',
  'Walk up the rainbow by the lake to Unicorn Island',
  'Play the six singing crystals on Unicorn Island up the scale',
  'Go skating on the frozen pond in the Ice Kingdom',
  'Watch for the northern lights over the Ice Kingdom at midnight',
  'Find the mine entrance north of the lake and ride the mine cart',
  'Pick a friend and tap the floor: they walk to that very spot',
  'Take a friend on an outing when the little map 🗺️ is over their head',
  'Pick a friend, then tap the hot-air balloon: up they go, round the whole castle!',
  'Send a friend down the village lane to the Sea Cliffs and up the lighthouse',
  'Catch a friend doing their favourite thing, for the Kingdom Journal',
  'Look at the memory shelves at home after an outing',
  'Make a glowing fish jump in the cave pool',
  'Open the book and listen to a bedtime story',
  'Open the sticker book and see how many stickers you have',
  'Take a photo with the camera button, then find it in the book',
  'Find the bubbling pool on Unicorn Island and dive down to Mermaid Lagoon',
  'Press the monkey button and play hide and seek'
];
const Todo = {
  KEY: 'starbramble.todo', done: {},
  build() {
    try { this.done = JSON.parse(localStorage.getItem(this.KEY) || '{}'); } catch (e) { this.done = {}; }
    const el = document.getElementById('todo'), list = el.querySelector('.list');
    list.innerHTML = '';
    TODO.forEach((text, i) => {
      const l = document.createElement('label'), cb = document.createElement('input'), sp = document.createElement('span');
      cb.type = 'checkbox'; cb.checked = !!this.done[text]; sp.textContent = text;
      cb.addEventListener('change', () => { if (cb.checked) { this.done[text] = 1; AudioSys.sparkle(); } else delete this.done[text]; this.save(); });
      l.append(cb, sp); list.appendChild(l);
    });
    el.querySelector('.reset').onclick = () => { this.done = {}; this.save(); this.build(); };
    this.count();
  },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.done)); } catch (e) { /* no storage */ } this.count(); },
  count() { const n = TODO.filter((t) => this.done[t]).length; document.querySelector('#todo .count').textContent = `${n} of ${TODO.length} done`; },
  show(on) {
    document.getElementById('todo').hidden = !on; document.getElementById('todoBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { document.getElementById('help').hidden = true; AudioSys.pop(); }
  },
};
const Portrait = {
  el: null, painted: {}, faces: {}, cur: null, settled: false, renders: null,
  init() {
    this.el = document.getElementById('portrait');
    const noArt = () => { this.settled = true; this.useRenders(); };
    if (location.protocol === 'file:') { noArt(); return; }
    // The offline helper serves old pictures first. Request the matching sets together on the first visit after v145.
    const url = (key, file) => 'assets/portraits/' + file + (DRESSERS[key.split('-')[0]] ? '?v=146' : '');
    // the big paintings: only the addresses are kept here; each picture is downloaded the first time its card shows
    fetch('assets/portraits/index.json').then((r) => (r.ok ? r.json() : {})).then((m) => {
      for (const [key, file] of Object.entries(m || {})) this.painted[key] = url(key, file);
      if (this.cur) this.show(this.cur);
    }).catch(() => { /* no painted portraits yet */ });
    // round crops of the painted portraits (made by tools/avatars.py): the friends tray, the picture cards, the drag
    // ghost and the paintings in the Long Gallery all use them
    fetch('assets/portraits/faces/index.json').then((r) => (r.ok ? r.json() : null)).then((m) => {
      if (!m || !Object.keys(m).length) { noArt(); return; }
      for (const [key, file] of Object.entries(m)) this.faces[key] = url(key, file);
      this.settled = true;
      for (const a of AGENTS) this.trayFace(a);
      paintPortraitTextures(this.faces);
      if (Quests.chip) Quests.show(); if (Outings.chip) Outings.show(); if (Adventures.chip) Adventures.show();   // (the counters' faces, if they showed before the faces came: version 137)
    }).catch(noArt);
  },
  // 3D renders of the friends (renderPortraits). They take a second or so and a second WebGL context, so they are
  // only made if a painted picture is missing: a friend with no painting yet, or the page opened from disk.
  render(id, big = false) {
    if (!this.settled) return '';
    this.renders = this.renders || renderPortraits();
    return (big && this.renders['big:' + id]) || this.renders[id] || '';
  },
  useRenders() {
    for (const a of AGENTS) {
      const b = UI.friendEls[a.id], src = this.render(a.id); if (!b || !src || b.querySelector('.medal img')) continue;
      const img = document.createElement('img'); img.alt = ''; img.src = src; b.querySelector('.medal').appendChild(img);
    }
    paintPortraitTextures(this.renders || {});
    if (this.cur) this.show(this.cur);
  },
  // a small picture of a friend's face: the painted one (in the gown she's wearing, if she changes gowns), else a 3D render
  art(a, table) { return table[`${a.id}-${a.rig.outfit}`] || table[a.id]; },
  face(a) { return this.art(a, this.faces) || this.render(a.id); },
  trayFace(a) {   // the tray shows the painted face (Clementine's follows her gown), else the 3D render
    const art = this.art(a, this.faces), b = UI.friendEls[a.id];
    if (!art || !b) return;
    let img = b.querySelector('.medal img');
    if (!img) { img = document.createElement('img'); img.alt = ''; b.querySelector('.medal').appendChild(img); }
    if (img.getAttribute('src') !== art) img.src = art;
  },
  show(a) {
    this.cur = a; const el = this.el; if (!el) return;
    const art = this.art(a, this.painted);
    const img = el.querySelector('img'); img.src = art || this.render(a.id, true); img.classList.toggle('painted', !!art);
    el.style.setProperty('--p1', a.def.color); el.style.setProperty('--p2', a.def.c2);
    el.querySelector('.pn').textContent = a.def.name; el.querySelector('.pt').textContent = a.def.title || '';
    this.tools(a);
    el.classList.add('on');
  },
  // the styling buttons under the card (version 92): Home, Tidy up, the Wardrobe for those who dress up, and Everyone
  tools(a) {
    const box = this.el.querySelector('.ptools'); if (!box) return;
    const b = (cls, label, title, fn) => `<button type="button" class="${cls}" title="${title}">${label}</button>`;
    box.innerHTML = (a.stay ? '<p class="pstay">📌 Staying here until you send them home</p>' : '') + '<div class="prow">'
      + b('ph', '🏠 Home', 'Back home, and following their day again') + b('pt2', '✨ Tidy up', 'Their own clothes, hair and sparkles')
      + (DRESSERS[a.id] ? b('pw', '👗 Wardrobe', 'Dress up') : '') + '</div>'
      + '<div class="prow">' + b('pall', '🏠 Everyone home', 'Everyone back home, tidy') + b('pgo', '👋 Let go', 'Stop playing as them (tapping the ground sends them there)') + '</div>';
    box.querySelector('.ph').onclick = () => { sendHome(a); this.tools(a); };
    box.querySelector('.pt2').onclick = () => tidyLook(a);
    const w = box.querySelector('.pw'); if (w) w.onclick = () => Moments.start('wardrobe', a.id);
    box.querySelector('.pall').onclick = () => { everyoneHome(); setTimeout(() => this.tools(a), 200); };
    box.querySelector('.pgo').onclick = () => UI.deselect();   // (version 121: tapping the ground sends a picked friend there now, so letting go is a button)
  },
  hide() { this.cur = null; if (this.el) this.el.classList.remove('on'); },
};

const UI = {
  hoverRoom: null, selected: null, group: [], few: false, dragging: null, hoverAgent: null, labels: {}, bubbles: new Map(), friendEls: {}, statusT: 0, portraits: {}, clockOpen: false, _phaseShown: -1,
  build() {
    document.getElementById('crest').innerHTML = `<span style="color:#f0c35a">${ICON.castle}</span><span class="nm">Bramblemoon Castle</span>`;
    const segs = document.querySelectorAll('.seg');
    segs.forEach((s, i) => { s.innerHTML = `${ICON[SLOT_ICONS[i]]}<span>${SLOT_NAMES[i]}</span>`; });
    for (const [id, ic] of [['soundBtn', 'soundOn'], ['helpBtn', 'help'], ['todoBtn', 'scroll'], ['rotL', 'rotL'], ['rotR', 'rotR'], ['zoomIn', 'plus'], ['zoomOut', 'minus'], ['homeBtn', 'castle']]) document.getElementById(id).innerHTML = ICON[ic];
    // friends tray
    const tray = document.getElementById('tray');
    // (version 94) one bar with everyone in it: Everyone (the whole cast, villagers too) and Pick a few (tap faces to
    // gather a group, or take one out of Everyone) at the front, then every friend's face. Picking one friend is like
    // playing as them: the camera follows them until you drag the view, and they stay picked after you send them.
    const all = document.createElement('button'); all.className = 'friend all'; all.type = 'button'; all.id = 'friend-all';
    all.setAttribute('aria-label', 'Pick everyone');
    all.innerHTML = `<span class="medal"><span class="key">0</span>${ICON.group}</span><span class="nm long">Everyone</span>`;
    all.addEventListener('pointerdown', (e) => { if (!Game.started || e.button !== 0) return; e.preventDefault(); Ptr.begin(e, 'all'); });
    all.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.selectAll(); } });
    const few = document.createElement('button'); few.className = 'friend few'; few.type = 'button'; few.id = 'friend-few';
    few.setAttribute('aria-pressed', 'false'); few.setAttribute('aria-label', 'Pick a few friends together');
    few.innerHTML = `<span class="medal"><span class="fewplus">+</span></span><span class="nm">A few</span>`;
    few.addEventListener('click', () => { if (Game.started) this.setFew(!this.few); });
    const lead = document.createElement('div'); lead.className = 'lead'; lead.append(all, few); tray.appendChild(lead);
    const faces = document.createElement('div'); faces.className = 'faces'; tray.appendChild(faces);
    BAR().forEach((a, i) => {
      const b = document.createElement('button'); b.className = 'friend'; b.type = 'button'; b.id = 'friend-' + a.id;
      b.style.setProperty('--c1', a.def.color); b.style.setProperty('--c2', a.def.c2);
      b.setAttribute('aria-label', a.def.name);
      const nm = a.def.trayName || a.def.short;   // (long names a size smaller rather than cut short: version 137)
      b.innerHTML = `<span class="medal">${i < 9 ? `<span class="key">${i + 1}</span>` : ''}<span class="tick">✓</span></span><span class="nm${nm.length >= 8 ? ' long' : ''}">${nm}</span>`;
      faces.appendChild(b); this.friendEls[a.id] = b;
      b.addEventListener('pointerdown', (e) => { if (!Game.started || e.button !== 0) return; e.preventDefault(); Ptr.begin(e, 'tray', a); });
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.play(a); } });
    });
    // the bar's height, for the friend's card and the buttons that sit above it
    const setH = () => document.documentElement.style.setProperty('--tray-h', tray.offsetHeight + 'px');
    if (window.ResizeObserver) new ResizeObserver(setH).observe(tray); setH();
    // room labels
    for (const r of ROOM_IDS) {
      const el = document.createElement('div'); el.className = 'room-label'; el.dataset.room = r;
      el.innerHTML = `${ICON[ROOMS[r].icon]}<span>${ROOMS[r].name}</span>`;
      el.addEventListener('pointerup', (e) => { if (this.selected && !this.dragging && e.button === 0) { this.send(r); e.stopPropagation(); } });
      el.addEventListener('pointerenter', () => { this.labelHover = r; });
      el.addEventListener('pointerleave', () => { if (this.labelHover === r) this.labelHover = null; });
      overlay.appendChild(el); this.labels[r] = el;
    }
    // name tags
    for (const a of AGENTS) { const t = document.createElement('div'); t.className = 'tag'; t.textContent = a.def.name; t.style.setProperty('--tc', a.def.color); overlay.appendChild(t); a.tagEl = t; }
    // buttons
    const $ = (id) => document.getElementById(id);
    $('phaseBtn').onclick = (e) => { if (!Game.started) return; this.setClockOpen(!this.clockOpen, { focus: e.detail === 0 }); AudioSys.select(); };
    $('playBtn').onclick = () => this.setPlaying(!Day.playing);
    this.setPlaying(Day.playing);
    this.syncPhase(true);
    $('soundBtn').onclick = () => this.setMuted(!AudioSys.muted);
    $('helpBtn').onclick = () => { this.setClockOpen(false); $('help').hidden = !$('help').hidden; if (!$('help').hidden) Todo.show(false); };
    $('todoBtn').onclick = () => { this.setClockOpen(false); Todo.show($('todo').hidden); };
    // the wardrobe (version 43): the tailoring screen, from anywhere (the storybook look's models only)
    $('wardBtn').innerHTML = ICON.dress;
    if (STORYBOOK && ag('clementine').rig.files && ag('julia').rig.files) {
      Atelier.init({ toneMapping: renderer.toneMapping, material: storyMat, face: (id) => Portrait.face(ag(id)), scale: (id) => ag(id).rig.baseScale(),
        current: (id) => { const r = ag(id).rig; return { gown: r.outfit, hair: r.hair, style: r.style, wear: r.wear }; },
        apply: wearLook, sound: (n) => AudioSys[n] && AudioSys[n](), say: (t) => residentSay('mirror', t, 3, undefined, true) });   // (a menu's own voice: heard while the world is paused, version 138)
      $('wardBtn').onclick = () => { if (Game.started) Moments.start('wardrobe', null); };
    } else $('wardBtn').hidden = true;
    Todo.build();
    $('rotL').onclick = () => Cam.rotate(-1); $('rotR').onclick = () => Cam.rotate(1);
    $('zoomIn').onclick = () => Cam.zoomAt(0.8); $('zoomOut').onclick = () => Cam.zoomAt(1.25);
    $('homeBtn').onclick = () => { if (View.place !== 'castle') View.go('castle'); else Cam.home(); };
    // the Places button (version 93): one button opens the picture sheet of every place (it replaced a button for each);
    // the Back button shows inside a place that is itself inside another (the inn in the village) and goes up one
    const placesBtn = document.createElement('button'); placesBtn.className = 'iconbtn placebtn'; placesBtn.type = 'button'; placesBtn.id = 'placesBtn';
    placesBtn.setAttribute('aria-label', 'Go somewhere'); placesBtn.setAttribute('aria-expanded', 'false');
    placesBtn.innerHTML = `${ICON.map}<span>Places</span>`; placesBtn.onclick = () => Pickers.toggle('places');
    const backBtn = document.createElement('button'); backBtn.className = 'iconbtn placebtn'; backBtn.type = 'button'; backBtn.id = 'backBtn';
    backBtn.onclick = () => { const pl = PLACES[View.place]; if (pl && pl.parent) View.go(pl.parent); };
    $('camctl').insertBefore(placesBtn, $('outBtn')); $('camctl').insertBefore(backBtn, $('outBtn'));
    $('outBtn').onclick = () => UI.setOutside(!View.outside);
    this.setPlaceBtns();
    $('teaBtn').onclick = () => Tea.toggle();
    this.setTeaBtn();
    $('gateBtn').onclick = () => Game.start(); $('gateBtn').disabled = false; $('gateBtn').textContent = 'Open the gates';
    // ribbon scrubbing (inside the compact clock popover, version 145)
    const rib = $('ribbon');
    const setFromX = (x) => { const r = rib.getBoundingClientRect(); if (!r.width) return; Day.t = clamp((x - r.left) / r.width, 0, 0.9999) * 4; this.syncPhase(); };
    rib.addEventListener('pointerdown', (e) => { if (!Game.started) return; e.preventDefault(); rib.setPointerCapture(e.pointerId); Day.scrubbing = true; setFromX(e.clientX); });
    rib.addEventListener('pointermove', (e) => { if (Day.scrubbing) setFromX(e.clientX); });
    const endScrub = () => { if (!Day.scrubbing) return; Day.scrubbing = false; const s = Math.floor(Day.t) % 4; if (s !== Day.slot) { Day.slot = s; onSlotChange(s, { scrub: true }); } this.syncPhase(true); };
    rib.addEventListener('pointerup', endScrub); rib.addEventListener('pointercancel', endScrub);
    rib.addEventListener('keydown', (e) => {
      if (!Game.started) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.setClockOpen(false); $('phaseBtn').focus(); return; }
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); e.stopPropagation();
      const s = e.key === 'Home' ? 0 : e.key === 'End' ? 3 : (Day.slot + step + 4) % 4;
      Day.t = s + 0.08; Day.slot = s; onSlotChange(s, { scrub: true }); this.syncPhase(true);
    });
  },
  setClockOpen(on, { focus = false } = {}) {
    on = !!on;
    const pop = document.getElementById('clockPop'), clk = document.getElementById('clock'), btn = document.getElementById('phaseBtn');
    if (!pop || !clk || !btn) return;
    if (this.clockOpen === on && pop.hidden === !on) return;
    this.clockOpen = on;
    pop.hidden = !on;
    clk.classList.toggle('open', on);
    btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { this.syncPhase(true); if (focus) document.getElementById('ribbon')?.focus(); }
  },
  syncPhase(force = false) {
    const s = Math.floor(Day.t) % 4, rib = document.getElementById('ribbon'), knob = document.getElementById('knob');
    if (knob) knob.style.left = (Day.t / 4 * 100) + '%';
    const gem = knob && knob.querySelector('.gem'); if (gem) gem.classList.toggle('moon', Day.night > 0.5 || s === 3);
    if (rib) { rib.setAttribute('aria-valuenow', Day.t.toFixed(2)); rib.setAttribute('aria-valuetext', SLOT_NAMES[s]); }
    document.querySelectorAll('.seg').forEach((el, i) => el.classList.toggle('on', i === s));
    if (!force && this._phaseShown === s) return;
    this._phaseShown = s;
    const btn = document.getElementById('phaseBtn');
    if (btn) {
      btn.className = 'iconbtn phasebtn s' + s;
      btn.innerHTML = `${ICON[SLOT_ICONS[s]]}<span class="phase-chev" aria-hidden="true"></span>`;
      btn.setAttribute('aria-label', `${SLOT_NAMES[s]}. Change the time of day`);
      btn.title = `${SLOT_NAMES[s]} — tap to change the time of day`;
    }
  },
  setPlaying(p) {
    Day.playing = p; const b = document.getElementById('playBtn');
    b.innerHTML = `${ICON[p ? 'timeOn' : 'timeOff']}<span>${p ? 'Time moves' : 'Time stays'}</span>`;
    b.setAttribute('aria-pressed', p ? 'false' : 'true');
    b.setAttribute('aria-label', p ? 'Time moves. Click to stay at this time' : 'Time stays. Click to let the day move again');
    document.getElementById('clock').classList.toggle('stopped', !p);
  },
  // the place buttons: each says Castle while you're there
  setPlaceBtns() {
    const pl = PLACES[View.place], up = pl && pl.parent && pl.parent !== 'castle' ? PLACES[pl.parent] : null, b = document.getElementById('backBtn');
    b.hidden = !up;
    if (up) { const lb = up.button || { icon: 'house', label: up.name.replace(/^The /, '') }; b.innerHTML = `${ICON.rotL}<span>${lb.label}</span>`; b.setAttribute('aria-label', 'Go back to ' + up.name); }
    document.getElementById('outBtn').hidden = View.place !== 'castle';
    this.setOutside(View.outside);
  },
  setOutside(on) {
    const was = View.outside;
    View.outside = on && View.place === 'castle'; const b = document.getElementById('outBtn');
    if (was !== View.outside && Game.started) { Cam.goal.y = View.outside ? 7 : 0; if (View.outside) { Cam.goal.x = -0.2; Cam.goal.z = -8; Cam.viewGoal = Math.max(Cam.viewGoal, 64); } else Cam.viewGoal = Math.min(Cam.viewGoal, Cam.defaultView()); }
    b.innerHTML = `${ICON[View.outside ? 'eye' : 'roof']}<span>${View.outside ? 'Look inside' : 'Castle top'}</span>`;
    b.setAttribute('aria-pressed', View.outside ? 'true' : 'false');
  },
  setTeaBtn() {
    const b = document.getElementById('teaBtn'), on = Tea.active;
    b.innerHTML = `${ICON.teapot}<span>${on ? 'Tea is over' : 'Tea party'}</span>`;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'Finish the tea party' : 'Have a tea party in the meadow');
  },
  setMuted(m) { AudioSys.setMuted(m); Speech.setMuted(m); const b = document.getElementById('soundBtn'); b.innerHTML = ICON[m ? 'soundOff' : 'soundOn']; b.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); },
  // the picked friends: one, or a group made with Shift-click (or Cmd/Ctrl) or the Everyone button; a room order goes to all of them
  select(a, add = false) {
    if (a && (add || this.few)) { const i = this.group.indexOf(a); if (i >= 0) this.group.splice(i, 1); else this.group.push(a); }
    else this.group = a ? [a] : [];
    // one friend picked: the camera follows them (until you drag the view); a group: it stays where it is
    Cam.follow = this.group.length === 1 && !this.few ? this.group[0] : null;
    this.refreshPick(a && this.group.includes(a));
  },
  // playing as one friend: pick them, the camera goes to them (to their place, if they are somewhere else) and follows
  play(a) {
    if (UI.selected === a && this.group.length === 1) { agentHello(a); return; }
    this.select(a); agentHello(a); Cam.focusOn(a); Cam.follow = a;
  },
  // Pick a few: while it is on, tapping a face (or a friend) adds them to the group or takes them out
  setFew(on) {
    this.few = on; const b = document.getElementById('friend-few');
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); document.getElementById('tray').classList.toggle('few', on);
    if (on) Cam.follow = null; else if (this.group.length === 1) Cam.follow = this.group[0];
    AudioSys.select();
  },
  selectAll() {
    const all = AGENTS;
    if (this.group.length === all.length) { this.deselect(); return; }
    this.group = [...all]; Cam.follow = null; this.refreshPick(true); AudioSys.twirl();
    for (const a of all) FX.burst('sparkle', a.root.position.clone().add(V3(0, 1.2, 0)), 8);
  },
  refreshPick(sound) {
    const g = this.group;
    for (const o of AGENTS) o.selected = g.includes(o);
    this.selected = g.length ? g[g.length - 1] : null;
    for (const id in this.friendEls) this.friendEls[id].classList.toggle('sel', g.some((a) => a.id === id));
    document.getElementById('friend-all').classList.toggle('sel', g.length === AGENTS.length);
    document.getElementById('tray').classList.toggle('group', g.length > 1);
    overlay.classList.toggle('show-rooms', g.length > 0);
    if (sound && g.length) AudioSys.select();
    if (g.length === 1) Portrait.show(g[0]); else Portrait.hide();
  },
  deselect() { this.group = []; Cam.follow = null; this.refreshPick(false); },
  // send the picked friends to a room: only the first one answers, so a group doesn't talk over itself. They stay
  // picked (version 94), so you can keep moving them; tap open ground to let go.
  send(room) {
    this.group.forEach((a, i) => commandTo(a, room, { quiet: i > 0 }));
    if (this.group.length === 1) Cam.follow = this.group[0];
  },
  banner(slot) {
    const b = document.getElementById('banner');
    b.innerHTML = `${ICON[SLOT_ICONS[slot]]}<span>${SLOT_NAMES[slot]}</span>`;
    b.classList.add('on'); clearTimeout(this.bannerT); this.bannerT = setTimeout(() => b.classList.remove('on'), 2400);
  },
  bubbleKey(who) { return who === 'narrator' ? 'narrator' : who.anchor ? 'at-' + who.id : who.id; },
  placeBubble(b) {
    const where = b.who === 'narrator' ? null : (b.who.anchor || b.who.pos);
    b.el.style.visibility = where != null && viewOf(where.x, where.z) !== View.place ? 'hidden' : '';
    let x, y;
    if (b.who === 'narrator') { x = innerWidth / 2; y = 150; }
    else {
      let p;
      if (b.who.anchor) p = b.who.anchor.clone();
      else { const a = b.who; const lying = a.pose.lie > 0.5; p = a.root.position.clone(); p.y += lying ? 1.0 : a.rig.height * a.root.scale.y + 0.15; }
      [x, y] = toScreen(p); y -= 8;
    }
    const bw = Math.min(250, Math.max(120, b.el.offsetWidth || 180));
    const pad = Math.min(bw / 2 + 12, innerWidth / 2);
    const bh = b.el.offsetHeight || 60;
    x = clamp(x, pad, innerWidth - pad);
    y = clamp(y, 92 + bh, innerHeight - 130);
    b.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  },
  showBubble(who, text) {
    const key = this.bubbleKey(who); let b = this.bubbles.get(key);
    if (!b) { const el = document.createElement('div'); el.className = 'bubble'; overlay.appendChild(el); b = { el, who }; this.bubbles.set(key, b); }
    b.who = who; b.text = text;
    const def = who === 'narrator' ? null : who.def;
    b.el.style.setProperty('--bc', def ? def.color : '#f0c35a'); b.el.style.setProperty('--bd', def ? def.c2 : '#9b6a22');
    b.el.innerHTML = `<span class="who">${def ? def.name : 'Storyteller'}</span>${text}`;
    this.placeBubble(b);
    b.el.classList.add('show');
  },
  hideBubble(who, text) {
    const b = this.bubbles.get(this.bubbleKey(who)); if (!b) return;
    if (text && b.text !== text) return;
    b.el.classList.remove('show');
  },
  update(dt) {
    hoverPick();
    // clock pill & ribbon
    this.syncPhase();
    // room hover & overlays
    const showRooms = !!(this.selected || this.dragging);
    overlay.classList.toggle('show-rooms', showRooms);
    const hot = this.labelHover || this.hoverRoom;
    for (const r of ROOM_IDS) {
      const o = OVERLAYS[r]; const tgt = showRooms && hot === r ? 0.32 + Math.sin(performance.now() / 180) * 0.06 : 0;
      o.mat.opacity = damp(o.mat.opacity, tgt, 12, dt);
      const inner = PLACES[r] && PLACES[r].parent !== 'castle' && viewOfPlace(PLACES[r].parent) === View.place && PLACES[r].doorLabel;   // the inn's label over its door in the village (seen from the castle since version 45)
      const el = this.labels[r], away = !inner && (View.place !== 'castle' || !!(PLACES[r] && PLACES[r].parent !== 'castle')) && r !== View.place;
      el.classList.toggle('away', !!away);   // (a force of undefined would flip it every frame: the blinking labels, version 43)
      if (showRooms && !away) {
        const p = r === View.place ? V3(...PLACES[r].labelAt) : inner ? V3(...PLACES[r].doorLabel) : V3(...ROOMS[r].label);
        const [x, y] = toScreen(p);
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
        el.classList.toggle('hot', hot === r);
      }
    }
    // bubbles
    for (const b of this.bubbles.values()) {
      if (!b.el.classList.contains('show') && b.el.style.opacity === '0') continue;
      this.placeBubble(b);
    }
    // name tags
    for (const a of AGENTS) {
      const show = (this.hoverAgent === a) && !a.tagHideForBubble;
      a.tagEl.classList.toggle('show', show);
      if (show) { const p = a.root.position.clone(); p.y -= 0.2; const [x, y] = toScreen(p); a.tagEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, 0)`; }
      a.hover = this.hoverAgent === a || this.dragging === a;
    }
  },
};

function hoverPick() {
  if (!UI.hoverAt || UI.dragging || (Ptr.down && Ptr.kind === 'pan')) return;
  const [x, y] = UI.hoverAt; UI.hoverAt = null;
  const a = pickAgent(x, y); UI.hoverAgent = a;
  const p = a ? null : pickProp(x, y);
  UI.hoverRoom = pickRoom(x, y);
  viewEl.classList.toggle('point', !!(a || p || (UI.selected && UI.hoverRoom)));
}
// ---------- picking ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(V3(0, 1, 0), 0);
function setRay(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, Cam.cam); }
const visibleChain = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
function pickAgent(x, y) { setRay(x, y); const h = ray.intersectObjects(AGENTS.map((a) => a.hit), false); return h.length ? h[0].object.userData.agent : null; }
function pickProp(x, y) {
  setRay(x, y); const hits = ray.intersectObjects(PROP_HITS, false);
  for (const h of hits) if (visibleChain(h.object) && (!h.object.material.transparent || h.object.material.opacity > 0.5)) return h.object.userData.prop;
  return null;
}
// (version 121) the point on the ground under the pointer, on a hill too (the plane is lifted to the ground's height
// there and tried again), or null when it is not in the place on screen
function pickGround(x, y) {
  setRay(x, y); const g = new THREE.Vector3(), plane = new THREE.Plane(V3(0, 1, 0), 0);
  for (let k = 0; k < 4; k++) { if (!ray.ray.intersectPlane(plane, g)) return null; plane.constant = -groundAt(g.x, g.z); }
  return viewOf(g.x, g.z) === View.place ? g : null;
}
// (version 121) what is under the pointer to send friends to: a room's label sends them to the room (to do what they
// do there); anywhere else on the ground, to that very spot
function targetUnder(x, y) {
  const el = document.elementFromPoint(x, y); const lab = el && el.closest && el.closest('.room-label');
  if (lab) return { room: lab.dataset.room };
  if (el && el !== renderer.domElement && !overlay.contains(el)) return null;
  const pr = (setRay(x, y), ray.intersectObjects(ROOM_PROXIES.filter(visibleChain), false));
  if (pr.length) return { room: pr[0].object.userData.room };
  const g = pickGround(x, y); if (g && standPoint(g.x, g.z)) return { point: g };
  const room = pickRoom(x, y); return room ? { room } : null;
}
function sendTo(t) { if (!t) return false; if (t.point) return sendToPoint(UI.group, t.point); UI.send(t.room); return true; }
function pickRoom(x, y) {
  setRay(x, y);
  const pr = ray.intersectObjects(ROOM_PROXIES.filter(visibleChain), false);   // (things standing up off the ground that are rooms: the crag and its tower, version 117)
  if (pr.length) return pr[0].object.userData.room;
  const g = new THREE.Vector3(); const hitG = ray.ray.intersectPlane(groundPlane, g);
  return hitG ? roomAt(g.x, g.z) : null;
}

// ---------- pointer handling ----------
const Ptr = {
  down: false, kind: null, agent: null, prop: null, x0: 0, y0: 0, lx: 0, ly: 0, moved: false,
  begin(e, kind, agent = null, prop = null) { Object.assign(this, { down: true, kind, agent, prop, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, moved: false }); },
};
const ghost = document.getElementById('ghost');
function startDrag(a) {
  UI.dragging = a; if (!UI.group.includes(a)) UI.select(a); ghost.querySelector('img').src = Portrait.face(a);
  ghost.style.background = `radial-gradient(circle at 50% 35%, ${a.def.color}, ${a.def.c2})`; ghost.classList.add('on'); viewEl.classList.add('grab');
}
function endDrag() { UI.dragging = null; ghost.classList.remove('on'); viewEl.classList.remove('grab'); }
function roomUnder(x, y) {
  const el = document.elementFromPoint(x, y); const lab = el && el.closest && el.closest('.room-label');
  if (lab) return lab.dataset.room;
  if (el && el !== renderer.domElement && !overlay.contains(el)) return null;
  return pickRoom(x, y);
}
function initInput() {
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => {
    if (!Game.started) return;
    if (e.button === 2) { Ptr.begin(e, 'right'); return; }
    if (e.button !== 0) return;
    const lost = Quests.hitAt(e.clientX, e.clientY);   // (a lost thing being looked for comes first: version 96)
    if (lost) { Ptr.begin(e, 'prop', null, lost); return; }
    const a = pickAgent(e.clientX, e.clientY);
    if (a) Ptr.begin(e, 'agent', a);
    else { const p = pickProp(e.clientX, e.clientY); Ptr.begin(e, p ? 'prop' : 'empty', null, p); }
  });
  window.addEventListener('pointermove', (e) => {
    const x = e.clientX, y = e.clientY;
    if (Ptr.down) {
      if (!Ptr.moved && Math.hypot(x - Ptr.x0, y - Ptr.y0) > 7) {
        Ptr.moved = true;
        if (Ptr.kind === 'agent' || Ptr.kind === 'tray') startDrag(Ptr.agent);
        else if (Ptr.kind === 'empty' || Ptr.kind === 'prop') { Ptr.kind = 'pan'; viewEl.classList.add('grab'); }
      }
      if (Ptr.kind === 'pan') Cam.pan(x - Ptr.lx, y - Ptr.ly);
      Ptr.lx = x; Ptr.ly = y;
    }
    if (UI.dragging) { ghost.style.transform = `translate(${x}px, ${y}px)`; UI.hoverRoom = roomUnder(x, y); UI.hoverAgent = null; return; }
    if (!Game.started || e.target !== cv) { if (e.target !== cv) { UI.hoverAgent = null; UI.hoverAt = null; if (!UI.labelHover) UI.hoverRoom = null; } return; }
    if (Ptr.kind === 'pan' && Ptr.down) return;
    UI.hoverAt = [x, y];   // picked once per frame in hoverPick()
  });
  window.addEventListener('pointerup', (e) => {
    if (!Ptr.down) return; Ptr.down = false; viewEl.classList.remove('grab');
    const x = e.clientX, y = e.clientY;
    if (UI.dragging) {
      const a = UI.dragging, t = targetUnder(x, y); endDrag();
      if (!sendTo(t)) UI.select(a);
      return;
    }
    if (Ptr.moved) return;
    const add = e.shiftKey || e.metaKey || e.ctrlKey;
    if (Ptr.kind === 'all') { UI.selectAll(); return; }
    if (Ptr.kind === 'tray' && add) { UI.select(Ptr.agent, true); return; }
    if (Ptr.kind === 'agent' && add) { UI.select(Ptr.agent, true); return; }
    if (Ptr.kind === 'tray') { if (UI.few) UI.select(Ptr.agent, true); else UI.play(Ptr.agent); return; }
    if (Ptr.kind === 'right') { UI.deselect(); return; }
    if (Ptr.kind === 'agent') { const a = Ptr.agent; if (UI.few) UI.select(a, true); else { UI.select(a); agentHello(a); } return; }
    // a thing to play with plays even while someone is picked (and they go to it); open ground lets go of them
    // (version 121) with a friend picked, a thing to play with sends them over to play with it
    if (Ptr.kind === 'prop' && Ptr.prop) { if (UI.selected && !Ptr.prop.noSend && Ptr.prop.root && sendToProp(UI.group, Ptr.prop)) { const g = pickGround(x, y); if (g) { FX.burst('sparkle', g.clone().setY(g.y + 0.6), 8, { color: 0xffe39a, spread: 0.3, upMul: 0.5 }); FX.ring(g.clone().setY(g.y + 0.08)); } } else Ptr.prop.onClick(); return; }
    if (UI.selected) { if (!sendTo(targetUnder(x, y))) UI.deselect(); return; }
  });
  cv.addEventListener('dblclick', (e) => { const a = pickAgent(e.clientX, e.clientY); Cam.follow = a || null; if (a) UI.select(a); });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('wheel', (e) => {
    e.preventDefault(); if (!Game.started) return;
    const k = e.deltaMode === 1 ? 16 : 1;
    if (e.ctrlKey) Cam.zoomAt(Math.exp(e.deltaY * 0.012), e.clientX, e.clientY);
    else if (e.deltaMode === 1 || (Math.abs(e.deltaY) >= 80 && e.deltaX === 0)) Cam.zoomAt(Math.exp(e.deltaY * k * 0.0016), e.clientX, e.clientY);
    else Cam.pan(-e.deltaX * k, -e.deltaY * k);
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (!Game.started || e.metaKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') return; e.preventDefault(); UI.setPlaying(!Day.playing); }
    else if (k === 'q') Cam.rotate(-1); else if (k === 'e') Cam.rotate(1);
    else if (k === '+' || k === '=') Cam.zoomAt(0.8); else if (k === '-' || k === '_') Cam.zoomAt(1.25);
    else if (k === 'm') UI.setMuted(!AudioSys.muted);
    else if (k === 'escape') { if (UI.clockOpen) { UI.setClockOpen(false); document.getElementById('phaseBtn')?.focus(); return; } if (UI.few) UI.setFew(false); UI.deselect(); document.getElementById('help').hidden = true; Todo.show(false); }
    else if (k === '0') UI.selectAll();
    else if (k >= '1' && k <= '9') { const a = BAR()[+k - 1]; if (a) UI.play(a); }
    else if (['arrowleft', 'a'].includes(k)) Cam.pan(90, 0); else if (['arrowright', 'd'].includes(k)) Cam.pan(-90, 0);
    else if (['arrowup', 'w'].includes(k)) Cam.pan(0, 90); else if (['arrowdown', 's'].includes(k)) Cam.pan(0, -90);
    else if (k === 'h' || k === '?') { const h = document.getElementById('help'); h.hidden = !h.hidden; }
    else if (PLACE_LIST.some((q) => q.key === k)) { const pl = PLACE_LIST.find((q) => q.key === k); View.go(View.place === pl.id ? pl.parent || 'castle' : pl.id); }
    else if (k === 't') Tea.toggle();
    else if (k === 'o') UI.setOutside(!View.outside);
  });
}

// =====================================================================
//  MAIN: boot, slot changes, game loop
// =====================================================================
const Game = {
  started: false,
  start() {
    if (this.started) return; this.started = true;
    AudioSys.init(); Speech.init();
    const st = document.getElementById('start'); st.classList.add('gone'); setTimeout(() => { st.hidden = true; }, 1000);
    if (Treasure.el) Treasure.el.hidden = false;
    if (Potions.el) Potions.el.hidden = false;
    if (Quests.chip) Quests.chip.hidden = false;
    Outings.show();
    Present.announce(); Seasons.announce(); Birthday.announce(); Days.announce();
    // (version 116) back where you left off: the time of day and everyone's looks come back from the save; a first visit
    // starts in the morning with everyone in their own look
    const w = Progress.get('world', null);
    for (const a of AGENTS) if (DRESSERS[a.id] && a.rig.wearGown) { const l = w && w.looks && w.looks[a.id]; if (l) restoreLook(a, l); else tidyLook(a, { quiet: true }); }
    setInterval(saveWorld, 20000); addEventListener('pagehide', saveWorld); document.addEventListener('visibilitychange', () => { if (document.hidden) saveWorld(); });
    if (w && typeof w.t === 'number') { Day.t = w.t % 4; Day.slot = (Math.floor(Day.t) + 3) % 4; if (w.playing === false) setTimeout(() => UI.setPlaying(false), 200); }   // (the slot just before, so arriving in this one fires its schedule)
    else Day.t = 0.0; // crossing into morning fires the morning schedule, narration and drawbridge
    setTimeout(() => { UI.setOutside(false); AudioSys.chime(0); }, 1400);   // the castle top lifts off to show the rooms inside
  },
};
function onSlotChange(slot, { scrub = false } = {}) {
  UI.banner(slot); AudioSys.slotCue(slot); Weather.onSlot(slot);
  // (version 92: nobody's clothes, hair or sparkly things change by themselves with the time of day any more; "Tidy up"
  // on a friend's card puts their own look back)
  Speech.narrate(pick(NARRATION[slot]), 2);
  applySchedule(slot, { stagger: !scrub, force: scrub });
  const outside = () => AGENTS.some((a) => ['gate', 'bridge', 'meadow'].includes(regionAt(a.pos.x, a.pos.z)) || (a.dest && a.dest.room === 'meadow'));
  if (slot === 0 || slot === 1) { if (!BRIDGE.want) setTimeout(() => { if (!BRIDGE.want) { setBridge(true); AudioSys.chain(3.2); } }, 1200); }
  else if (slot === 3) setTimeout(() => { if (Day.slot === 3 && BRIDGE.want && !outside()) { setBridge(false); AudioSys.chain(3.0); } }, 9000);
  if (slot === 1) setRainbow('meadow', 30);
}
// the paintings on easels in the Long Gallery: each friend's face on a wash of their colours
function paintPortraitTextures(portraits) {
  for (const a of AGENTS) {
    const src = portraits[a.id]; if (!src || !PORTRAITS[a.id]) continue;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 312; const g = c.getContext('2d');
      const gr = g.createRadialGradient(128, 130, 20, 128, 150, 200); gr.addColorStop(0, a.def.color); gr.addColorStop(1, a.def.c2);
      g.fillStyle = gr; g.fillRect(0, 0, 256, 312);
      g.drawImage(img, 8, 40, 240, 240);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, 256, 18);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; PORTRAITS[a.id].map = t; PORTRAITS[a.id].needsUpdate = true;
    };
    img.src = src;
  }
}
let T = 0, last = performance.now(), FRAMES = 0;
const DEBUG = { speed: 1 };
// The hard pause (version 138, Sam: "We need the world to pause - like a hard pause, everyone freezes in place no
// dialogue no walking no time progress - when we're in menus, wardrobe, story books, map, places, anything that stops
// the game to make choices"). While any of them is open the world isn't stepped at all (friends, the clock, critters,
// water, sparkles, the camera), what is being said stops and waits, and the picture isn't redrawn; it all carries on
// from the same moment when the last one closes. The menus' own voices (the storybook, the Magic Mirror) still speak.
const Pause = {
  on: false,
  menus() {
    if (!Game.started) return false;
    const shown = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; }, on = (id) => !!document.getElementById(id)?.classList.contains('on');
    return !!(Pickers.open || WorldMap.open || Storybook.open || Atelier.open || shown('help') || shown('todo') || shown('cauldron') || on('moment') || on('gift') || on('adv-letter'));
  },
  check() {
    const want = this.menus(); if (want === this.on) return want;
    this.on = want; document.body.classList.toggle('paused', want);
    if (want) { UI.setClockOpen(false); Speech.freeze(); } else Speech.thaw();
    return want;
  },
};
function step(dt) {
  T += dt;
  Day.update(dt);
  const n = applyLighting(Day.t);
  for (const a of AGENTS) a.update(dt, T);
  Cam.update(dt);   // (after the friends move: version 142)
  updateWalls(dt);
  ambientChatter(dt);
  dragonCheck(dt);
  Tea.update(dt, T);
  Moments.update(dt, T);
  for (const f of TICKS) f(T, dt);
  flicker(T, dt, n);
  MAT.water.uniforms.uTime.value = T; WATER.time.value = T;
  FX.update(dt, T, n, Cam.pxPerUnit);
  UI.update(dt);
}
// quietly lower the render resolution if a machine can't keep up
const Perf = { acc: 0, n: 0, pr: renderer.getPixelRatio(), cool: 4 };
function watchPerf(raw, fps = 60) {   // slow means well behind the pace the frame was meant to keep
  if (raw > 0.25 || document.visibilityState !== 'visible') return;
  Perf.acc += raw; Perf.n++; Perf.cool -= raw;
  if (Perf.n < 90) return;
  const avg = Perf.acc / Perf.n; Perf.acc = Perf.n = 0;
  if (avg <= 1.45 / fps || Perf.cool > 0) return;
  if (Perf.pr > 1) { Perf.pr = Math.max(1, Perf.pr - 0.25); renderer.setPixelRatio(Perf.pr); renderer.setSize(innerWidth, innerHeight); Post.setSize(); Perf.cool = 2.5; }
  else if (Post.shed()) Perf.cool = 2.5;
}
// Pacing: the picture is drawn at most 60 times a second however fast the screen refreshes (a 120 Hz screen would
// otherwise double the work for nothing), and only while you are touching or moving the view; otherwise 30, since
// then you're watching the friends potter about, and 20 once nobody has touched anything for a while (QUALITY).
// (version 139, Sam: "When Clementine double clicks the title screen it zoomed in, couldn't zoom out and it was stuck. Don't
// want to be able to change the zoom at all") the page itself never zooms: not by pinching (Safari's gesture events), not
// by a double tap or a double click. The game's own view still zooms with its + and - buttons, the wheel and two fingers
// on the castle.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
{ let lastEnd = 0; document.addEventListener('touchend', (e) => { const now = performance.now(); if (now - lastEnd < 350 && !e.touches.length && !(e.target.closest && e.target.closest('button, a, [role="button"], [role="tab"], input, textarea, select, label, #ribbon'))) e.preventDefault(); lastEnd = now; }, { passive: false }); }
const Pace = { drawn: 0, touched: performance.now(), idle: false, fps: 60 };
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart']) window.addEventListener(ev, () => { Pace.touched = performance.now(); }, { passive: true, capture: true });
// (version 138) the help and the scroll of things to try hold the world still too, so a tap anywhere else puts them away
// and play carries on, rather than leaving everyone frozen behind a panel at the side
window.addEventListener('pointerdown', (e) => {
  if (UI.clockOpen && !(e.target.closest && e.target.closest('#clock, #clockPop'))) UI.setClockOpen(false);
  const h = document.getElementById('help'), t = document.getElementById('todo'); if (h.hidden && t.hidden) return;
  if (e.target.closest && e.target.closest('#help, #todo, #helpBtn, #todoBtn')) return;
  h.hidden = true; Todo.show(false);
}, { capture: true });
function frame(now) {
  requestAnimationFrame(frame);
  if (Pause.check()) { last = now; return; }   // (the hard pause: nothing moves and the last picture stays on screen)
  const idle = now - Pace.touched > QUALITY.idleAfter * 1000 && !(Cam.follow && Cam.follow.mode === 'walk') && !View.busy;
  if (idle !== Pace.idle) { Pace.idle = idle; Perf.acc = Perf.n = 0; }
  const busy = now - Pace.touched < QUALITY.busyFor * 1000 || Ptr.down || View.busy || Atelier.open;
  const fps = idle ? QUALITY.idleFps : busy ? QUALITY.fps : QUALITY.calmFps;
  if (fps !== Pace.fps) { Pace.fps = fps; Perf.acc = Perf.n = 0; }
  if (now - Pace.drawn < 1000 / fps - 3) return;   // 3 ms of slack so a 60 Hz screen never skips a beat
  Pace.drawn = now;
  const raw = Math.max(0, (now - last) / 1000); if (!idle) watchPerf(raw, fps);
  const dt = Math.min(0.05, raw) * DEBUG.speed; last = now; FRAMES++;
  step(dt);
  renderer.shadowMap.needsUpdate = (FRAMES & 1) === 0 || (fps <= 30 && !!Cam.follow);   // on alternate frames, as before; and 30 times a second while the camera follows a friend at the calm pace (at 15 their shadow lagged behind them: version 142)
  if (Meter.on) { renderer.info.autoReset = false; renderer.info.reset(); }
  Post.render(dt);
  if (Meter.on) Meter.tick(now);
}
// The speed meter (version 98): add ?fps to the address and a little panel in the corner shows how fast the picture is
// drawn (frames a second, and how long the slowest one took), what one frame costs (drawing steps, triangles, pixels),
// which picture mode is on, and the memory in use where the browser says. For checking the game on a real iPad.
const Meter = {
  on: /[?&]fps\b/.test(location.search), el: null, n: 0, t0: 0, worst: 0, prev: 0,
  tick(now) {
    if (!this.el) { this.el = document.createElement('div'); this.el.id = 'meter'; document.body.appendChild(this.el); this.t0 = now; this.prev = now; }
    this.n++; this.worst = Math.max(this.worst, now - this.prev); this.prev = now;
    if (now - this.t0 < 1000) return;
    const fps = this.n * 1000 / (now - this.t0), i = renderer.info.render, px = renderer.domElement.width * renderer.domElement.height;
    const mem = performance.memory ? ` · ${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB` : '';
    this.el.innerHTML = `<b>${fps.toFixed(0)} fps</b> (slowest ${this.worst.toFixed(0)} ms, aiming for ${Pace.fps})<br>${i.calls} drawing steps · ${(i.triangles / 1000).toFixed(0)}k triangles<br>${(px / 1e6).toFixed(1)}M pixels ×${renderer.getPixelRatio().toFixed(2)} · ${QUALITY.lite ? 'lite' : 'full'}${Post.ao && Post.ao.enabled ? ' · AO' : ''}${Post.bloom && Post.bloom.enabled ? ' · glow' : ''}${mem}`;
    this.n = 0; this.t0 = now; this.worst = 0;
  },
};
function onResize() {
  Perf.pr = Math.min(Perf.pr, basePixelRatio()); renderer.setPixelRatio(Perf.pr);
  renderer.setSize(innerWidth, innerHeight);
  Post.setSize();
  drawStars();
  if (Pause.on) Post.render(0);   // (resizing clears the picture: draw the still one again)
}
function showFatal(msg) {
  const card = document.querySelector('#start .card');
  if (card) card.innerHTML = `<h1>Bramblemoon Castle</h1><p class="sub">${msg}</p>`;
}
let booted = false;
function start() {
  if (booted) return; booted = true;
  try {
    installKits();
    Voices.load();
    TexPack.applyImages();
    buildWorld();
    Weather.init({ Cam, Day, AGENTS, FX, outdoor: () => !PLACES[View.place].light, setRainbow, narrate: (t) => Speech.narrate(t, 1) }); onTick((t, dt) => Weather.update(dt, t));   // (rain, snow, fireflies and shooting stars, version 56)
    Treasure.init({ PLACES, addProp, onTick, FX, narrate: (t) => Speech.narrate(t, 2) });
    Potions.init({ PLACES, addProp, onTick, FX, narrate: (t) => Speech.narrate(t, 2), say: (id, t) => { const a = AGENTS.find((x) => x.id === id); if (a) sayLine(a, t, 2); }, AGENTS, setRainbow, Weather, View, Cam, toScreen, viewOf, kind: (a) => Kind.add(a) });   // (Moth's potions, version 109; wishes, version 112)
    Critters.init({ PLACES, Day, addProp, onTick, FX, AGENTS, viewOf, View });   // (bunnies, a hedgehog, an owl, a frog and a fox, version 60)
    Quests.init({ PLACES, AGENTS, addProp, onTick, FX, View, toScreen, viewOf, scene, walkTo: walkToPoint, play: (a) => { if (UI.selected !== a || UI.group.length !== 1) UI.select(a); Cam.focusOn(a); Cam.follow = a; },
      wear: (a, key) => { const R = a.rig; if (R.setAccessory) { R.setAccessory(key, true); a.outfitHold = true; FX.burst('sparkle', a.root.position.clone().add(V3(0, 1.4, 0)), 20); AudioSys.sparkle(); Portrait.trayFace(a); saveWorld(); } }, playing: () => Game.started,
      face: (a) => Portrait.face(a), wardrobe: () => { if (document.getElementById('wardBtn').onclick) Moments.start('wardrobe', null); }, say: (a, t) => sayLine(a, t, 3), narrate: (t) => Speech.narrate(t, 2), greet: (a) => { a.greetT = 1.2; greetFX(a); } });   // (the little errands, version 63)
    Outings.init({ AGENTS, onTick, FX, toScreen, viewOf, View, Day, now: nowS, say: (a, t) => sayLine(a, t, 3), narrate: (t) => Speech.narrate(t, 2), greet: (a) => { a.greetT = 1.2; greetFX(a); },
      giftCard: (sp, a) => Quests.offerGift(sp, a, AGENTS.find((x) => x.id === 'clementine')),
      kind: (a) => Kind.add(a), play: (a) => { if (UI.selected !== a || UI.group.length !== 1) UI.select(a); Cam.focusOn(a); Cam.follow = a; }, face: (a) => Portrait.face(a), playing: () => Game.started,
      name: (room) => { const n = (PLACES[room] && PLACES[room].name) || (ROOMS[room] && ROOMS[room].name) || room; return /^(The |Mermaid|Unicorn|Bramblemoon)/.test(n) ? n.replace(/^The /, 'the ') : 'the ' + n; } });   // (outings, version 124)
    HideSeek.init({ FRIENDS, send: (a, room) => commandTo(a, room, { quiet: true }), narrate: (t) => Speech.narrate(t, 3), FX, face: (a) => Portrait.face(a), greet: (a) => { a.greetT = 1.2; greetFX(a); }, started: () => Game.started });   // (hide and seek, version 91)
    document.getElementById('hideBtn').innerHTML = '<span class="emo" aria-hidden="true">🙈</span>'; document.getElementById('hideBtn').onclick = () => HideSeek.start();
    Seasons.init({ PLACES, addProp, onTick, FX, narrate: (t) => Speech.narrate(t, 2), blockRound, SPOTS, pointClear });   // (the winter festival, version 90)
    SavePanel.init({});   // (the save tick and the "Your save" section of the help panel, version 116)
    Birthday.init({ PLACES, AGENTS, addProp, onTick, FX, narrate: (t) => Speech.narrate(t, 2), say: (id, t) => { const a = AGENTS.find((x) => x.id === id); if (a) sayLine(a, t, 2); } });   // (birthdays, version 115)
    Days.init({ PLACES, AGENTS, onTick, FX, addProp, Weather, Day, spot, birthday: Birthday.who, narrate: (t) => Speech.narrate(t, 2), say: (a, t) => sayLine(a, t, 3) });   // (days that are different, version 126)
    if (Days.bigMoon) drawStars();
    Keepsakes.init({ PLACES, onTick, FX, narrate: (t) => Speech.narrate(t, 2) });   // (homes that grow, version 129)
    Present.init({ PLACES, addProp, onTick, FX, narrate: (t) => Speech.narrate(t, 2) });   // (the daily present, version 87)
    Adventures.init({ PLACES, AGENTS, addProp, onTick, FX, View, viewOf, Day, now: nowS, say: (a, t) => sayLine(a, t, 3), narrate: (t) => Speech.narrate(t, 2),
      letterSay: (t) => Speech.say('narrator', t, 3, undefined, true), greet: (a) => { a.greetT = 1.2; greetFX(a); }, kind: (a) => Kind.add(a),
      play: (a) => { if (UI.selected !== a || UI.group.length !== 1) UI.select(a); Cam.focusOn(a); Cam.follow = a; }, send: (a, room) => commandTo(a, room, { quiet: true }),
      walkTo: walkToPoint, face: (a) => Portrait.face(a), giftCard: (sp, a) => Quests.offerGift(sp, a, AGENTS.find((x) => x.id === 'clementine')), playing: () => Game.started,
      busy: () => Pause.on || Pause.menus(),
      name: (room) => { const n = (PLACES[room] && PLACES[room].name) || (ROOMS[room] && ROOMS[room].name) || room; return /^(The |Mermaid|Unicorn|Bramblemoon|Moth)/.test(n) ? n.replace(/^The /, 'the ') : 'the ' + n; } });   // (Clementine's adventures, version 140)
    // the little counters down the left (gems and the satchel side by side, then the errand, the outing and hide and seek)
    // in one column, so whichever show sit one under another with no gaps and never on top of each other (version 137)
    { const col = document.createElement('div'), row = document.createElement('div'), el = (id) => document.getElementById(id);
      col.id = 'chips'; row.className = 'chip-row';
      for (const id of ['gems', 'satchel']) { const e = el(id); if (e) row.appendChild(e); }
      col.appendChild(row); for (const id of ['adventure', 'errand', 'outing', 'hideseek']) { const e = el(id); if (e) col.appendChild(e); }
      document.body.appendChild(col); }
    WorldMap.init({ AGENTS, FRIENDS, placeOf, hiding: (a) => HideSeek.who === a, View, Cam, onTick, face: (a) => Portrait.face(a), narrate: (t) => Speech.say('narrator', t, 3, undefined, true), sound: (n) => AudioSys[n] && AudioSys[n](), started: () => Game.started,
      visit: (a) => { UI.select(a); Cam.focusOn(a); } });   // (the world map, version 64)
    { const wt = WorldMap.el && WorldMap.el.querySelector('.wm-title'); if (wt && Days.label()) wt.insertAdjacentHTML('beforeend', `<div class="wm-today">${Days.label()}</div>`); }
    Pickers.init({ AGENTS, face: (a) => Portrait.face(a), sound: (n) => AudioSys[n] && AudioSys[n](), started: () => Game.started, wants: (id) => Outings.wants(id) || Adventures.wants(id),
      send: (id) => { if (!UI.group.length || !(ROOMS[id] || (PLACES[id] && PLACES[id].portal))) return false; for (const a of UI.group) { commandTo(a, id, { quiet: a !== UI.group[0] }); if (a.path && a.path.length > 6) a.hurry = 2.2; } if (UI.group.length === 1) Cam.follow = UI.group[0]; return true; },   // (version 124: picked friends hurry there)
      here: () => View.place, go: (id) => (WING_LOOKS[id] ? lookAt(...WING_LOOKS[id]) : View.go(id)), whereIs: (a) => (HideSeek.who === a ? null : a.room === 'ballroom' ? 'ballroom' : WING.beds.some((r) => r.id === a.room) ? 'wing' : placeOf(a.pos.x, a.pos.z)),
      places: () => {   // (the Places sheet: the castle, then every place with a button, grouped by its spot on the world map
        // unless its button names a group, and in the map's order, each place after the one it is inside)
        const G = { castle: 'At the castle', village: 'In the village', away: 'Further away' }, order = Object.values(G);
        const spots = WorldMap.spots(), sp = (id) => WorldMap.spotOf(id), depth = (q) => { let n = 0; while (q && q.parent && q.parent !== 'castle') { n++; q = PLACES[q.parent]; } return n; };
        const grp = (q) => G[q.button.group] || (sp(q.id).id === 'castle' ? G.castle : sp(q.id).id === 'village' ? G.village : G.away);
        const list = PLACE_LIST.filter((q) => q.button).map((q) => ({ id: q.id, label: q.button.label, icon: ICON[q.button.icon] || ICON.map, group: grp(q), k: [spots.indexOf(sp(q.id)), depth(q)] }));
        list.sort((x, y) => order.indexOf(x.group) - order.indexOf(y.group) || x.k[0] - y.k[0] || x.k[1] - y.k[1]);
        return [{ id: 'castle', label: 'The castle', icon: ICON.castle, group: G.castle }, { id: 'ballroom', label: 'Ballroom', icon: ICON.music, group: G.castle }, { id: 'wing', label: 'Bedrooms', icon: ICON.bed, group: G.castle }, ...list];
      } });   // (the Places sheet, version 93)
    Photos.init({ snap: () => { Post.render(1 / 60); return renderer.domElement.toDataURL('image/jpeg', 0.85); }, sound: (n) => AudioSys[n] && AudioSys[n](), started: () => Game.started,
      where: () => (WorldMap.spotHere() || {}).name || 'Bramblemoon', pose: () => { for (const a of AGENTS) if (viewOf(a.pos.x, a.pos.z) === View.place && a.verb !== 'sleep') a.doGreet(); } });   // (the snapshot camera, version 80; say cheese, 81)
    document.getElementById('photoBtn').innerHTML = ICON.camera; document.getElementById('photoBtn').onclick = () => Photos.cheese();
    Storybook.init({ quiet: (on) => AudioSys.setQuiet(on), read: (who, t, onEnd) => Speech.say(who === 'narrator' ? 'narrator' : (AGENTS.find((a) => a.id === who) || 'narrator'), t, 3, onEnd, true), hush: () => Speech.stopCurrent(), sound: (n) => AudioSys[n] && AudioSys[n](), started: () => Game.started });   // (bedtime stories, version 71)
    document.getElementById('storyBtn').innerHTML = ICON.book; document.getElementById('storyBtn').onclick = () => Storybook.toggle();
    document.getElementById('mapBtn').innerHTML = ICON.map; document.getElementById('mapBtn').onclick = () => { if (Game.started) WorldMap.toggle(); };
    TexPack.applyNormals([scene]);
    for (const d of DEFS) {
      if (d.id === 'alexander' && !Models.has(d.id)) continue;   // no substitute figurine when the file is unavailable
      AGENTS.push(new Agent(d));
    }
    placeAtSchedule(3);
    for (const a of AGENTS) if (a.rig.setOutfit && a.rig.homeOutfit == null) a.rig.setOutfit(3);
    UI.build(); Portrait.init(); Kind.load();   // Portrait.init fetches the painted faces and hangs them in the Long Gallery
    initInput();
    Cam.home(); if (View.outside) { Cam.goal.y = 7; Cam.viewGoal = Math.max(Cam.viewGoal, 58); } Cam.view = Cam.viewGoal; Cam.target.copy(Cam.goal);
    Post.init();
    Cam.update(0); updateWalls(10); drawStars(); applyLighting(Day.t);
    window.addEventListener('resize', onResize);
    // (version 139) if the iPad takes the graphics card's memory back (it does when short of room), three.js asks for it
    // again; when it comes back every picture is sent again, so nothing is left black, and the shadows redrawn
    renderer.domElement.addEventListener('webglcontextlost', () => console.warn('graphics context lost'));
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      console.warn('graphics context restored');
      scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map((u) => u && u.value)]) if (v && v.isTexture && v.image && !v.isRenderTargetTexture) v.needsUpdate = true; });
      renderer.shadowMap.needsUpdate = true; Post.setSize(); if (Pause.on) Post.render(0);
    });
    Speech.init();
    window.__castle = { walkable, toRow, toCol, regionAt, pointClear, standPoint, groundAt, DEBUG, sim(sec, h = 1 / 30, noRender = false) { for (let k = 0; k < sec / h; k++) step(h); if (!noRender) { renderer.shadowMap.needsUpdate = true; Post.render(h); } return renderer.info.render; }, get T() { return T; }, get frames() { return FRAMES; }, AGENTS, Day, Cam, UI, BRIDGE, Post, SKY, QUALITY, Pace, Perf, commandTo, SPOTS, FX, THREE, scene, renderer, onSlotChange, Speech, Voices, pickLine, AudioSys, Models, dragonCheck, View, DUNGEON, PROPS, TORCHES, Tea, TEA, Moments, Kind, NEST, Atelier, Pause, Portrait, TexPack, TEX, ROOFS, PLACES, LOOK, Weather, Treasure, Critters, Quests, FADERS, PROPS, SIDES, Pickers, WorldMap, Storybook, Photos, Present, Seasons, HideSeek, Potions, Outings, Adventures, Progress };
    requestAnimationFrame((t) => { last = t; frame(t); });
    loadStoryLater();   // the storybook gowns not worn yet arrive in the background
  } catch (err) {
    console.error(err);
    showFatal('The castle could not be drawn on this device. It needs a browser with 3D graphics (WebGL) turned on.');
  }
}
(async () => {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fonts optional */ }
  try { await Promise.race([Promise.all([Models.load(['alexander', 'mochi', 'mochi_dragon', 'fountain', ...(STORYBOOK ? STORY_FIRST : ['clementine', 'julia']), 'isla', USE_MESHY ? 'nocturna_meshy' : 'nocturna', 'iris', 'stardust', ...PLACE_LIST.flatMap((pl) => pl.models || []), ...new Set([...CRITTERS, ...QUESTS, ...SPARKLES.filter((sp) => sp.model)].map((c) => c.model))]), TexPack.load()]), new Promise((r) => setTimeout(r, 25000))]); } catch (e) { /* built-in shapes */ }
  start();
})();


// Hands each place file the parts of the game it uses that are still in this file (see useKit in src/places/*.js).
// the camera glides to a spot on the castle's ground (from somewhere else: back to the castle first). The Places sheet
// uses it for the rooms of the Royal Wing (version 95), the ballroom's grand ball too
function lookAt(x, z, view) { const go = () => { Cam.follow = null; Cam.goal.set(x, 0, z); Cam.viewGoal = view; Cam.clampGoal(); }; if (View.place !== 'castle') View.go('castle', null, go); else go(); }
const WING_LOOKS = { ballroom: [0, -31.5, 22], wing: [0, -27.5, 30] };
// (version 132) the mission board in Clementine's tower: what is waiting (an outing, then an errand), and what tapping it does
const MISSIONS = {
  icon() { const o = Outings.cur(); if (o) return Progress.get('outing', {}).asked ? o.icon : '🗺️'; const q = Quests.state(); return q.offer ? '💬' : q.active ? (Quests.quest(q.active) || {}).emoji || '❓' : null; },
  tap() { if (Outings.cur() && Outings.chip) Outings.chip.onclick(); else if ((Quests.state().offer || Quests.state().active) && Quests.chip) Quests.chip.onclick(); else Speech.narrate(MISSION_LINES.none[Math.floor(Math.random() * MISSION_LINES.none.length)], 2); },
};
function installKits() {
  useGroundsKit({ Cam, FX, HIT_MAT, SB, View, addFlag, addProp, alight, blockCircle, board, hazeMat, narrate: (t) => Speech.narrate(t, 2), onTick, ribbon, roofGeo, world });
  useWildsKit({ Day, FX, addProp, hazeMat, onTick, ribbon, world });
  useGardenKit({ FX, HIT_MAT, addProp, onTick, pickLine, sayLine, spot });
  usePaddockKit({ FX, HIT_MAT, addProp, onTick, pickLine, sayLine, spot });
  useDreamKit({ AGENTS, FX, Glow, HIT_MAT, Moments, View, addProp, onTick, pickLine, sayLine, spot });
  useLakeKit({ FX, HIT_MAT, addProp, alight, board, onTick, pickLine, ribbon, sayLine, spot });
  useForestKit({ Day, FX, HIT_MAT, View, addProp, onTick, pickLine, ribbon, sayLine, spot });
  useIslandKit({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot });
  useCliffsKit({ Day, FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot });
  useCloudsKit({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot });   // (the Cloud Kingdom, version 133)   // (the Sea Cliffs, version 127)
  useIceKit({ Day, FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot });
  useCavesKit({ FX, Glow, HIT_MAT, View, addProp, alight, board, onTick, pickLine, sayLine, spot });
  useIceHallKit({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot });
  useLagoonKit({ FX, HIT_MAT, View, addProp, onTick, pickLine, sayLine, spot });
  useDungeonKit({ Cam, FX, Glow, HIT_MAT, LIGHTS, RESIDENTS, SB, View, addCandles, addProp, addTorch, archFrameGeo, barrel, block, blockAt, crate, fillLine, flatCircle, onTick, pickLine, residentSay, residentTalking, sayLine, spot, world });
  // the Royal Wing and its ballroom (version 95)
  const wingKit = { AGENTS, CUR, Day, FX, Glow, HIT_MAT, SB, SIDES, Speech, View, addBanner, addCandles, addLight, addProp, addTorch, addWindow, applySchedule, archFrameGeo, ballroomArrive, block, blockCircle, blockRound, buildArmour, cornerTower, flatCircle, lookAt, onTick, pickLine, runnerGeo, sayLine, spot, stool, table, world };
  useBallroomKit(wingKit); useWingKit(wingKit);
  useVillageKit({ FX, Glow, HIT_MAT, View, WINDOW_MATS, addProp, flatCircle, onTick, pickLine, sayLine, spot });
  useInnKit({ FX, Glow, HIT_MAT, LIGHTS, View, addProp, addWindow, flatCircle, onTick, pickLine, sayLine, spot });
  useHideoutKit({ FX, Glow, HIT_MAT, LIGHTS, View, addProp, onTick, pickLine, sayLine, spot });
  useCragKit({ FX, Glow, HIT_MAT, View, WINDOW_MATS, addProp, addWindow, onTick, pickLine, roomProxy, sayLine, spot });
  useTowerKit({ FX, Glow, HIT_MAT, LIGHTS, View, addProp, addWindow, flatCircle, onTick, pickLine, sayLine, spot });
  useNestKit({ FX, Glow, HIT_MAT, LIGHTS, Moments, RESIDENTS, Speech, View, addProp, addWindow, archFrameGeo, fillLine, flatCircle, onTick, missions: MISSIONS, pickLine, residentSay, residentTalking, sayLine, spot, world });
}
