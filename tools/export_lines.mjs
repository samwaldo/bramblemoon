// Prints every spoken line in the game as JSON:
//   { role: { fixed: [...], templated: [...], expanded: [...] } }
// `expanded` is every text the game can produce from the templated lines, filled in exactly the way
// fillLine() does (friend short names, SLOT_WORD, room names), never using the speaker's own name.
// The lines, cast and rooms are plain data modules under src/content/, imported here directly.
// Usage: node tools/export_lines.mjs > lines.json
import { ROOMS, roomWord } from '../src/content/rooms.js';
import { DEFS } from '../src/content/cast.js';
import { SLOT_WORD, LINES, PAIRS, SLEEPING_LINES, PORTRAIT_LINES, DUNGEON_LINES, NEST_LINES, MOMENT_LINES, TEA_LINES, NARRATION, BALLROOM_LINES, VILLAGE_LINES, INN_LINES, HIDEOUT_LINES } from '../src/content/lines.js';
const roles = {};
const add = (who, t) => { const r = roles[who] = roles[who] || { fixed: new Set(), templated: new Set() }; (/\{/.test(t) ? r.templated : r.fixed).add(t); };
for (const [id, L] of Object.entries(LINES)) for (const [k, v] of Object.entries(L)) (k === 'verb' ? Object.values(v).flat() : v).forEach((t) => add(id, t));
for (const [k, [a, b]] of Object.entries(PAIRS)) { const [x, y] = k.split('>'); add(x, a); add(y, b); }
for (const id of Object.keys(LINES)) SLEEPING_LINES.forEach((t) => add(id, t));
for (const [id, a] of Object.entries(PORTRAIT_LINES)) a.forEach((t) => add(id, t));
NARRATION.flat().forEach((t) => add('narrator', t));
// the dungeon: friends' arrival lines, Boo the ghost, Mr. Bones and the storyteller
for (const [id, a] of Object.entries(DUNGEON_LINES.arrive)) a.forEach((t) => add(id, t));
[...DUNGEON_LINES.ghost, ...DUNGEON_LINES.ghostHi].forEach((t) => add('ghost', t));
[...DUNGEON_LINES.bones, ...DUNGEON_LINES.bonesDoor].forEach((t) => add('bones', t));
DUNGEON_LINES.narrator.forEach((t) => add('narrator', t));
// the Secret Tower: friends' arrival lines, the Magic Mirror and the storyteller
for (const [id, a] of Object.entries(NEST_LINES.arrive)) a.forEach((t) => add(id, t));
[...NEST_LINES.mirror, ...NEST_LINES.mirrorHi].forEach((t) => add('mirror', t));
[...NEST_LINES.dollhouse, ...NEST_LINES.narrator].forEach((t) => add('narrator', t));
// the ballroom: friends' arrival lines and the storyteller
for (const [id, a] of Object.entries(BALLROOM_LINES.arrive)) a.forEach((t) => add(id, t));
[...BALLROOM_LINES.narrator, ...BALLROOM_LINES.ball, ...BALLROOM_LINES.over].forEach((t) => add('narrator', t));
// the village: friends' arrival lines, the storyteller and the people who live there
for (const [id, a] of Object.entries(VILLAGE_LINES.arrive)) a.forEach((t) => add(id, t));
VILLAGE_LINES.narrator.forEach((t) => add('narrator', t));
// inside the inn: friends' arrival lines and the storyteller
for (const [id, a] of Object.entries(INN_LINES.arrive)) a.forEach((t) => add(id, t));
INN_LINES.narrator.forEach((t) => add('narrator', t));
// Moth's hideout: friends' arrival lines and the storyteller
for (const [id, a] of Object.entries(HIDEOUT_LINES.arrive)) a.forEach((t) => add(id, t));
HIDEOUT_LINES.narrator.forEach((t) => add('narrator', t));
// kindness Moments: every line is [who, text]
for (const m of Object.values(MOMENT_LINES)) for (const [who, t] of Object.values(m)) add(who, t);
// the tea party: the storyteller, each host's welcome and toast
TEA_LINES.end.forEach((t) => add('narrator', t));
Object.values(TEA_LINES.host).forEach((t) => add('clementine', t));
for (const k of ['welcome', 'cheers']) for (const [id, a] of Object.entries(TEA_LINES[k])) a.forEach((t) => add(id, t));
const out = {};
for (const [id, r] of Object.entries(roles)) {
  const names = DEFS.filter((d) => d.id !== id).map((d) => d.short), expanded = new Set();
  for (const t of r.templated) {
    let vars = [t];
    const fill = (tok, vals) => { vars = vars.flatMap((v) => (v.includes(tok) ? vals.map((x) => v.replace(tok, x)) : [v])); };
    fill('{name}', names); fill('{tod}', SLOT_WORD); fill('{room}', Object.keys(ROOMS).map(roomWord));
    vars.forEach((v) => expanded.add(v));
  }
  out[id] = { fixed: [...r.fixed], templated: [...r.templated], expanded: [...expanded] };
}
process.stdout.write(JSON.stringify(out, null, 1));
