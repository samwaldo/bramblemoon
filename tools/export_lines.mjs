// Prints every spoken line in the game as JSON:
//   { role: { fixed: [...], templated: [...], expanded: [...] } }
// `expanded` is every text the game can produce from the templated lines, filled in exactly the way
// fillLine() does (friend short names, SLOT_WORD, room names), never using the speaker's own name.
// The lines, cast and rooms are plain data modules under src/content/, imported here directly.
// Usage: node tools/export_lines.mjs > lines.json
import { ROOMS, roomWord } from '../src/content/rooms.js';
import { DEFS } from '../src/content/cast.js';
import { QUESTS } from '../src/content/quests.js';
import { OUTINGS } from '../src/content/outings.js';
import { ADVENTURES } from '../src/content/adventures.js';
import { STORIES } from '../src/content/stories.js';
import { MORE_PAIRS, ADVENTURE_LINES, MISSION_LINES, KEEPSAKE_LINES, RIDE_LINES, DAY_LINES, FAVOURITE_LINES, OUTING_LINES, SLOT_WORD, LINES, PAIRS, SLEEPING_LINES, PORTRAIT_LINES, MOMENT_LINES, TEA_LINES, NARRATION, PLACE_LINES, WISH_LINES, WEATHER_LINES, BIRTHDAY_LINES, POTION_LINES, TREASURE_LINES, QUEST_LINES, MAP_LINES, PRESENT_LINES, SEASON_LINES, HIDE_LINES, STYLE_LINES } from '../src/content/lines.js';
const roles = {};
const add = (who, t) => { const r = roles[who] = roles[who] || { fixed: new Set(), templated: new Set() }; (/\{/.test(t) ? r.templated : r.fixed).add(t); };
for (const [id, L] of Object.entries(LINES)) for (const [k, v] of Object.entries(L)) (k === 'verb' ? Object.values(v).flat() : v).forEach((t) => add(id, t));
for (const [k, [a, b]] of Object.entries(PAIRS)) { const [x, y] = k.split('>'); add(x, a); add(y, b); }
for (const [k, list] of Object.entries(MORE_PAIRS)) { const [x, y] = k.split('>'); for (const [a, b] of list) { add(x, a); add(y, b); } }   // (version 147)
for (const id of Object.keys(LINES)) SLEEPING_LINES.forEach((t) => add(id, t));
for (const [id, a] of Object.entries(PORTRAIT_LINES)) a.forEach((t) => add(id, t));
NARRATION.flat().forEach((t) => add('narrator', t));
// every place (src/content/lines.js PLACE_LINES): friends' arrival lines, and every other list, spoken by the storyteller
// unless the place's `speakers` names someone else (Boo the ghost, Mr. Bones, the Magic Mirror)
for (const L of Object.values(PLACE_LINES)) {
  for (const [id, a] of Object.entries(L.arrive || {})) a.forEach((t) => add(id, t));
  for (const [k, v] of Object.entries(L)) if (Array.isArray(v)) v.forEach((t) => add((L.speakers && L.speakers[k]) || 'narrator', t));
}
// the Magic Mirror's wishes in the wardrobe
[...Object.values(WISH_LINES.ask), ...WISH_LINES.met, ...WISH_LINES.tiara].forEach((t) => add('mirror', t));
// the weather
Object.values(WEATHER_LINES).flat().forEach((t) => add('narrator', t));
// Moth's potions (version 109): the storyteller finds and names them, Moth has her say
[...Object.values(POTION_LINES.found), ...Object.values(POTION_LINES.where), ...POTION_LINES.first, ...POTION_LINES.empty, ...Object.values(POTION_LINES.made), ...POTION_LINES.fizzle, ...POTION_LINES.book].forEach((t) => add('narrator', t));
[...POTION_LINES.moth, ...POTION_LINES.mothFizzle].forEach((t) => add('moth', t));
[...Object.values(BIRTHDAY_LINES.announce), ...BIRTHDAY_LINES.cake].forEach((t) => add('narrator', t));   // (birthdays, version 115)
for (const [who, l] of Object.entries(BIRTHDAY_LINES.me)) l.forEach((t) => add(who, t));
for (const [who, w] of Object.entries(POTION_LINES.wish)) [...w.ask, ...w.thanks].forEach((t) => add(who, t));   // (wishes, version 112)
[...Object.values(POTION_LINES.recipe), ...POTION_LINES.granted].forEach((t) => add('narrator', t));
// the treasure hunt
[...TREASURE_LINES.found, ...TREASURE_LINES.all, ...TREASURE_LINES.all2, ...Object.values(TREASURE_LINES.hint)].forEach((t) => add('narrator', t));
// the little errands: each friend asks, reminds and thanks; the storyteller gives the hints
for (const q of QUESTS) { const L = QUEST_LINES[q.id]; [...L.ask, ...L.again, ...L.thanks].forEach((t) => add(q.giver, t)); add('narrator', L.hint); if (L.bring) add('narrator', L.bring); if (L.gift) add(q.giver, L.gift); (QUEST_LINES.call[q.giver] || QUEST_LINES.call.any).forEach((t) => add(q.giver, t)); }
[...QUEST_LINES.go, ...QUEST_LINES.wants, ...QUEST_LINES.you, QUEST_LINES.carry].forEach((t) => add('narrator', t));   // (version 97: errands done by one friend for another)
for (const d of DEFS) { const H = { ...QUEST_LINES.helper.any, ...(QUEST_LINES.helper[d.id] || {}) }; Object.values(H).flat().forEach((t) => add(d.id, t)); }
[...QUEST_LINES.all, ...QUEST_LINES.all2].forEach((t) => add('narrator', t));
// outings (version 124): each friend asks, waits and is glad in their own voice; the storyteller gives the hint
for (const o of OUTINGS) { const L = OUTING_LINES[o.id]; [...L.ask, ...(L.wait || []), ...L.done].forEach((t) => add(o.who, t)); add('narrator', L.hint); }
[...OUTING_LINES.offer, ...OUTING_LINES.yay, ...OUTING_LINES.slide].forEach((t) => add('narrator', t));
// Clementine's adventures (version 140)
{ const AL = ADVENTURE_LINES; [...AL.letter, ...AL.later, ...AL.needClem, ...AL.notYet, ...AL.yay, ...AL.next].forEach((t) => add('narrator', t)); AL.got.forEach((t) => add('clementine', t));
  for (const ad of ADVENTURES) { const L = AL[ad.id]; add('narrator', L.letter); L.hint.forEach((t) => add('narrator', t)); Object.values(L.found).forEach((t) => add('narrator', t));
    [...L.ask, ...L.remind, ...L.done].forEach((t) => add(ad.giver, t)); L.thanks.forEach((t) => add('clementine', t)); } }
Object.values(FAVOURITE_LINES).forEach((t) => add('narrator', t));
Object.values(RIDE_LINES).forEach((t) => add('narrator', t));
KEEPSAKE_LINES.new.forEach((t) => add('narrator', t));
MISSION_LINES.none.forEach((t) => add('narrator', t));   // (the mission board, version 132)   // (homes that grow, version 129)   // (getting about, version 128)
[...Object.values(DAY_LINES.announce), ...Object.values(DAY_LINES.treat), ...DAY_LINES.frog].forEach((t) => add('narrator', t));   // (days that are different, version 126)
for (const [k, who] of Object.entries({ market: 'mum', ball: 'julia', moon: 'moth', rain: 'clementine' })) DAY_LINES.fan[k].forEach((t) => add(who, t));   // (favourite things, version 125)
// the world map's places still to come
Object.values(MAP_LINES.soon).flat().forEach((t) => add('narrator', t));
MAP_LINES.explorer.forEach((t) => add('narrator', t));
// the daily present
[...PRESENT_LINES.today, ...PRESENT_LINES.opened].forEach((t) => add('narrator', t));
SEASON_LINES.winter.forEach((t) => add('narrator', t));
STYLE_LINES.home.forEach((t) => add('narrator', t));
// hide and seek: {name} and {room} are expanded below like every other templated line
Object.values(HIDE_LINES).flat().forEach((t) => add('narrator', t));
// the bedtime stories: every line of every page, the storyteller's and (version 99) the friends' own
for (const st of STORIES) for (const pg of st.pages) for (const s of pg.say) (typeof s === 'string' ? add('narrator', s) : add(s[0], s[1]));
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
