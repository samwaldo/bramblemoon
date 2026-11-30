// Raised ground friends can climb to (version 122, Sam: "more of it: the island's waterfall cliff to climb, the Dream
// Room's cloud terraces walked on rather than hopped to"). A place on an open floor (src/engine/places.js) can have
// `climbs`: each a way up (a stair, a ramp, a path of stepping stones) from its foot on the floor to a raised top.
//   { path: [V3, ...]   the way up, from the foot on the floor to the edge of the top (world x and z; y is its height)
//     top: { x, z, r, y }   the raised part: a round top of radius r at height y
//     width               how wide the way up is (default 1.2) }
// `climbing(place, climbs)` gives the place a `ground(x, z)` (the height friends stand at: the way up rises along its
// path, the top is level) and a `walk(a, b)` (the floor as before, round its posts; to go up, walk to the foot, up the
// path and across the top; down the same way). Spots on a top are made as usual, at their x and z: the friend is lifted to
// the top's height by `ground`. Nothing else needs to know.
import { openFloorWalk } from './places.js';

const near = (p, top) => Math.hypot(p.x - top.x, p.z - top.z) <= top.r;
// the nearest point of a polyline to (x, z): [distance, height there, how far along (0..1)]
function onPath(path, x, z) {
  let best = [1e9, 0, 0], total = 0; const lens = [];
  for (let i = 0; i < path.length - 1; i++) { lens.push(Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z)); total += lens[i]; }
  let run = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)) : 0;
    const d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    if (d < best[0]) best = [d, a.y + (b.y - a.y) * t, (run + lens[i] * t) / (total || 1)];
    run += lens[i];
  }
  return best;
}
function climbing(place, climbs) {
  place.climbs = climbs;
  const partOf = (p) => { for (let i = 0; i < climbs.length; i++) if (near(p, climbs[i].top)) return i; return -1; };
  place.ground = (x, z) => {
    let h = 0;
    for (const c of climbs) {
      if (Math.hypot(x - c.top.x, z - c.top.z) <= c.top.r + 0.05) h = Math.max(h, c.top.y);
      const [d, y] = onPath(c.path, x, z); if (d <= (c.width || 1.2) / 2) h = Math.max(h, y);
    }
    return h;
  };
  const up = (c) => c.path.map((p) => ({ p: p.clone().setY(0) }));
  const down = (c) => up(c).reverse();
  place.walk = (a, b) => {
    const from = partOf(a), to = partOf(b);
    if (from === to) return from < 0 ? openFloorWalk(a, b, place) : [{ p: b.clone() }];
    const out = [];
    let cur = a;
    if (from >= 0) { out.push(...down(climbs[from])); cur = climbs[from].path[0]; }
    if (to >= 0) { const foot = climbs[to].path[0].clone().setY(0); out.push(...openFloorWalk(cur, foot, place), ...up(climbs[to]).slice(1)); }
    else out.push(...openFloorWalk(cur, b, place));
    if (to >= 0) out.push({ p: b.clone() });
    return out;
  };
  return place;
}

export { climbing };
