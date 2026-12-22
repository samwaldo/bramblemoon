// Places: the castle, the dungeon, the Secret Tower, and later the ballroom, the village, the forest, Unicorn Island.
//
// A place is a self-contained piece of the world. Every place lives in the same 3D scene, each on its own plot of
// ground a long way from the others (PLOT units apart along x), and only the place the camera is in is drawn. So a
// friend's position alone says which place they are in (placeOf). Everything the rest of the game needs to know about
// a place is on its record here: where the camera sits, how it is lit, how friends get in and out (its portal), where
// they can stand, what its button says. Adding a place means one definePlace() and one build function; nothing else
// in the game should need to know its name.
//
//   definePlace({
//     id, name,
//     parent,     the place its way in starts from (default the castle; the inn's is the village, version 37)
//     floor,      -1 below the castle, 0 level with it, 1 above: picks the going-down or going-up sound and camera glide
//     x,          centre of its plot (left out: the next free plot)
//     camera:     { home: [x, y, z], zoom, min, max, bounds: [x0, x1, z0, z1] }   zoom is a fraction of the castle's view
//     labelAt:    [x, y, z] where the room label floats while you are there
//     button:     { icon, label, go, back }   the camera button; left out, the place has no button
//     key:        keyboard shortcut for the button
//     light:      fixed lighting for this place, the same at any time of day (left out, for a place outdoors: the
//                 castle's time-of-day lighting, with the sun moved over to this place's plot): { sun, sunI, sky, ground, hemiI, amb, exposure, fog, env } for the lights and
//                 { top, bot, lift, gain, sat, con, vig, bl, bt } for the backdrop, colour grade and bloom
//     narration:  lines the storyteller picks from on the first visit
//     entrance(x, z): true where a click in its parent (the castle, or the village for the inn) means this place
//     overlay(mat, castleGroup): adds the room-highlight shapes (on the parent's side too: PLACES[parent].group)
//     onArrive(friend): a friend has just arrived; return true if it said something
//     music:      a mood for the music while the camera is here (see AudioSys.MOODS; left out: the time of day's)
//     models:     names of the files in assets/models this place needs; they are loaded when the game starts
//     build():    builds the place (called once, when the world is built)
//     joined:     true for a place that is part of its parent's ground, not a plot of its own (version 45: the village,
//                 down the road from the castle). It is drawn with its parent, the camera pans there without a
//                 curtain, and its way in is the road itself, with no jump. `area(x, z)` says where it is; give it an
//                 x (and z, the offset of its own north-south coordinates) on the parent's ground.
//     ground(x, z): the height of the ground where friends walk, in world units (version 117: the witch's crag, a hill
//                 friends climb). Friends are drawn that high; where they are in the game's own reckoning stays level.
//     walk(a, b): the steps from a to b inside the place (version 117: up the crag's winding path), instead of the
//                 open-floor walk below
//     flatten:    true to merge the place's plain-coloured pieces into a few meshes once it is built (version 48: the
//                 garden and the paddock). Anything that moves must then be in a group marked userData.keep (props
//                 are kept already). Not for a place whose walls sink: they must stay groups of their own.
//   })
// A walls entry may carry near(goal, view): it then sinks only while that says the camera is close (the outer wall).
// The build function fills in: group (everything drawn there), walls (that sink when they face the camera: { group, n, k, deco }), posts
// ([x, z, radius] obstacles), hub and wander (open points on the floor), and
//   portal: { outside, castleSide, arrive, placeSide, foot }
//     outside     the point in the parent (the castle, mostly) where the way in starts
//     castleSide  the steps from there to the doorway (points on the parent's plot); a step whose point has `hop`
//                 set is a jump through a door in a wall rather than a walk (version 100: the ballroom's balcony doors)
//     arrive      where the friend appears on the place's own plot
//     placeSide   the steps from there down (or up) to the floor
//     foot        the first point on the open floor (make it placeSide's last point too: a route walks on from the
//                 last step in, and leaves by walking to the foot)
import { clamp, pick, rand } from './util.js';

const PLOT = 100;
const PLACES = {}, PLACE_LIST = [];

function definePlace(def) {
  if (PLACES[def.id]) throw new Error('place defined twice: ' + def.id);
  const taken = PLACE_LIST.map((p) => p.x);
  let x = def.x;
  if (def.id === 'castle') x = 0;
  else if (x == null) { x = 2 * PLOT; while (taken.includes(x)) x += PLOT; }
  const place = {
    name: def.id, floor: 0, parent: 'castle', group: null, walls: [], posts: [], wander: [], hub: null, portal: null,
    joined: false, area: null, ground: null, walk: null, z: 0, camera: null, labelAt: null, button: null, key: null, light: null, narration: null, entrance: null, overlay: null, onArrive: null, music: null, build: null, flatten: false,
    ...def, x,
  };
  PLACES[place.id] = place; PLACE_LIST.push(place);
  return place;
}
// the place and every place it sits in, out to the castle (the inn: inn, village, castle)
const placeChain = (p) => { const out = [p]; while (out[out.length - 1].id !== 'castle') out.push(PLACES[out[out.length - 1].parent || 'castle']); return out; };
// which place a point is in: a joined place by its area (so give z), any other by its plot, from x alone
const placeOf = (x, z) => {
  if (z != null) for (const p of PLACE_LIST) if (p.joined && p.area && p.area(x, z)) return p.id;
  for (const p of PLACE_LIST) if (p.id !== 'castle' && !p.joined && Math.abs(x - p.x) < PLOT / 2) return p.id;
  return 'castle';
};
const placeAt = (x, z) => PLACES[placeOf(x, z)];
// which view a point is seen in: a joined place is seen in its parent's (the village with the castle)
const viewOf = (x, z) => { let p = PLACES[placeOf(x, z)]; while (p.joined) p = PLACES[p.parent || 'castle']; return p.id; };
const viewOfPlace = (id) => { let p = PLACES[id]; while (p && p.joined) p = PLACES[p.parent || 'castle']; return p ? p.id : 'castle'; };

// ---------- walking about inside a place ----------
// A place's floor is open apart from a few round obstacles (posts): go straight, or by way of one open point. A post is
// as big as the thing itself, so a way past keeps BODY clear of it as well (version 142: friends' middles went round the
// bed or the market stall while their arms and skirts went through it).
const BODY = 0.25;
function segPointDist(ax, az, bx, bz, px, pz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
  return Math.hypot(ax + dx * t - px, az + dz * t - pz);
}
function openFloorWalk(a, b, place) {
  // (a spot inside a post's margin, like a stool at the inn's table, is reached as long as the way gets no nearer the post than
  // the spot itself: straight in, never across the table)
  const clear = (p, q) => place.posts.every(([x, z, r]) => segPointDist(p.x, p.z, q.x, q.z, x, z) > Math.min(r + BODY, Math.hypot(p.x - x, p.z - z) - 0.05, Math.hypot(q.x - x, q.z - z) - 0.05));
  if (clear(a, b)) return [{ p: b.clone() }];
  let via = place.hub, best = 1e9;
  for (const w of [place.hub, ...place.wander]) { const d = a.distanceTo(w) + w.distanceTo(b); if (d < best && clear(a, w) && clear(w, b)) { best = d; via = w; } }
  if (best < 1e9) return [{ p: via.clone() }, { p: b.clone() }];
  // (version 142) no one open point sees both ends: the shortest way through several of them, if there is one
  const N = [a, place.hub, ...place.wander, b], n = N.length, dist = new Array(n).fill(1e9), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
  dist[0] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < 1e9 && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || u === n - 1) break; done[u] = true;
    for (let v = 1; v < n; v++) if (!done[v] && v !== u) { const d = dist[u] + N[u].distanceTo(N[v]); if (d < dist[v] && clear(N[u], N[v])) { dist[v] = d; prev[v] = u; } }
  }
  if (prev[n - 1] < 0) return [{ p: place.hub.clone() }, { p: b.clone() }];   // (no way round at all: by the middle, as before)
  const out = []; for (let v = n - 1; v > 0; v = prev[v]) out.unshift({ p: N[v].clone() });
  return out;
}
// somewhere to stand when every named spot in the place is busy; `taken(point)` says whether someone is already there
function openFloorWander(place, room, taken) {
  const free = place.wander.filter((p) => !taken(p));
  const p = pick(free.length ? free : place.wander).clone();
  return { room, pos: p, face: rand(-Math.PI, Math.PI), verbs: ['idle'], sp: 'hqf', level: 0, hop: 0, approach: p.clone(), temp: true };
}

// a place with a path or a hill walks its own way (version 117)
const placeWalk = (a, b, place) => (place.walk ? place.walk(a, b) : openFloorWalk(a, b, place));
// the height of the ground friends stand on (0 but on a hill: version 117)
const groundAt = (x, z) => { const p = PLACES[placeOf(x, z)]; return p && p.ground ? p.ground(x, z) : 0; };

// ---------- getting in and out ----------
// The waypoints between a place's door in the castle and the foot of its floor. They are marked `transit` so a new
// order never strands a friend halfway, and the one that jumps between the two plots is marked `warp`.
function portalIn(place) {
  const P = place.portal, out = [];
  for (const p of P.castleSide) out.push({ p: p.clone(), transit: true, ...(p.hop ? { warp: true } : {}) });   // (a `hop` is a step through a door in a wall: version 100)
  out.push({ p: P.arrive.clone(), warp: !place.joined, transit: true });   // (a joined place is walked into: no jump)
  for (const p of P.placeSide) out.push({ p: p.clone(), transit: true });
  return out;
}
function portalOut(place) {
  const P = place.portal, out = [];
  for (let i = P.placeSide.length - 1; i >= 0; i--) if (P.placeSide[i].distanceTo(P.foot) > 0.01) out.push({ p: P.placeSide[i].clone(), transit: true });
  out.push({ p: P.arrive.clone(), transit: true });
  for (let i = P.castleSide.length - 1; i >= 0; i--) out.push({ p: P.castleSide[i].clone(), transit: true, ...((i === P.castleSide.length - 1 && !place.joined) || (P.castleSide[i + 1] && P.castleSide[i + 1].hop) ? { warp: true } : {}) });
  out.push({ p: P.outside.clone(), ...(P.castleSide[0] && P.castleSide[0].hop ? { warp: true } : {}) });
  return out;
}

export { PLACES, PLACE_LIST, PLOT, definePlace, groundAt, openFloorWalk, placeWalk, openFloorWander, placeAt, placeChain, placeOf, portalIn, portalOut, viewOf, viewOfPlace };
