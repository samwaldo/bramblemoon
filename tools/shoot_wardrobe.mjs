// Renders the pictures on the wardrobe's gown cards (version 43): every character who dresses up in every gown, full
// body, from the wardrobe's own preview (Atelier.snapshot), into assets/wardrobe/<id>-<gown>.webp. Gowns whose model is
// not built yet are skipped. Run it after adding or changing a gown model.
// Setup as shoot.mjs (npm install in tools/, serve the repo), then:
//   node tools/shoot_wardrobe.mjs http://localhost:8768/index.html [only=clementine-4,julia-0]
import fs from 'fs';
import { openGame } from './browser.mjs';
const [,, url, only = ''] = process.argv;
const want = only.replace(/^only=/, '').split(',').filter(Boolean);
const { browser: b, page: p } = await openGame(url, { width: 800, height: 600 });
await p.evaluate(() => { const c = window.__castle; c.Post.shed = () => false; document.getElementById('gateBtn').click(); c.sim(1, 1 / 10, true); });
fs.mkdirSync('assets/wardrobe', { recursive: true });
const jobs = await p.evaluate(() => { const c = window.__castle; return c.Atelier.jobs(); });
for (const [who, k, file] of jobs) {
  const name = `${who}-${k}`; if (want.length && !want.includes(name)) continue;
  const ok = await fetch(new URL(`assets/models/${file}.glb`, url)).then((r) => r.ok).catch(() => false);
  if (!ok) { console.log('no model yet:', name); continue; }
  const data = await p.evaluate(([who, k]) => window.__castle.Atelier.snapshot(who, k), [who, k]);
  if (!data) { console.log('failed:', name); continue; }
  fs.writeFileSync(`assets/wardrobe/${name}.webp`, Buffer.from(data.split(',')[1], 'base64'));
  console.log('wrote', name);
}
await b.close();
