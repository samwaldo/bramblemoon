// Shared by the screenshot and test scripts: opens the game in headless Chromium.
// Playwright comes from this folder's node_modules if it is installed there, otherwise from the copy that the cloud
// sandbox already has (/opt/node-tools). The game loads three.js from vendor/three in the repo. Older copies of the
// game fetched it from a CDN the sandbox can't reach, so those requests are still answered from
// tools/node_modules/three (or THREE_DIR); that only matters when testing a version from before the split.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const ROOT = (process.env.THREE_DIR || new URL('./node_modules/three/', import.meta.url).pathname).replace(/\/?$/, '/');
const CHROME = process.env.CHROME || '/opt/pw-browsers/chromium';   // (CHROME=<path> for a machine whose Chromium lives elsewhere)

export async function openGame(url, { width = 1440, height = 900, dpr = 1, init = null, touch = false } = {}) {
  const browser = await pw.chromium.launch({ ...(fs.existsSync(CHROME) ? { executablePath: CHROME } : {}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +width, height: +height }, deviceScaleFactor: +dpr, ...(touch ? { hasTouch: true, isMobile: true } : {}) });   // (touch: as a tablet, so the game picks its lighter picture and taps work)
  await page.route('**/npm/three@0.169.0/**', (r) => {
    const rel = r.request().url().split('three@0.169.0/')[1];
    r.fulfill({ body: fs.readFileSync(ROOT + rel), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
  });
  await page.route('**fonts.g*/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  if (init) await page.addInitScript(init);
  await page.goto(/^https?:/.test(url) ? url : 'file://' + url);
  await page.waitForFunction(() => window.__castle, null, { timeout: 180000 });
  return { browser, page, errors };
}
