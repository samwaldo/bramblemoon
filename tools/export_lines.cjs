// Prints every spoken line in index.html as JSON: { role: { fixed: [...], templated: [...] } }.
// Usage: node tools/export_lines.cjs > lines.json
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const grab = (start, end) => { const i = src.indexOf(start); if (i < 0) throw new Error('missing ' + start); return src.slice(i, src.indexOf(end, i) + end.length); };
const code = [grab('const LINES = {', '\n};'), grab('LINES.julia = {', '\n};'), grab('LINES.clementine = {', '\n};'), grab('const PAIRS = {', '\n};'), grab('const PORTRAIT_LINES = {', '\n};'), grab('const NARRATION = [', '\n];')].join('\n');
const { LINES, PAIRS, PORTRAIT_LINES, NARRATION } = new Function(code + '\nreturn { LINES, PAIRS, PORTRAIT_LINES, NARRATION };')();
const roles = {};
const add = (who, t) => { const r = roles[who] = roles[who] || { fixed: new Set(), templated: new Set() }; (/\{/.test(t) ? r.templated : r.fixed).add(t); };
for (const [id, L] of Object.entries(LINES)) for (const [k, v] of Object.entries(L)) (k === 'verb' ? Object.values(v).flat() : v).forEach((t) => add(id, t));
for (const [k, [a, b]] of Object.entries(PAIRS)) { const [x, y] = k.split('>'); add(x, a); add(y, b); }
for (const [id, a] of Object.entries(PORTRAIT_LINES)) a.forEach((t) => add(id, t));
NARRATION.flat().forEach((t) => add('narrator', t));
const out = {}; for (const [id, r] of Object.entries(roles)) out[id] = { fixed: [...r.fixed], templated: [...r.templated] };
process.stdout.write(JSON.stringify(out, null, 1));
