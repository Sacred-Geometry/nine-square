// Share card: node tools/make-card.mjs  (needs the `playwright` package and a Chromium it can launch, as tools/smoke.mjs).
// Opens the page itself, shows the finished sheet (lengths, golden ruler and golden rectangles on), moves that drawing into a
// 1200 × 630 card beside the
// title and saves og-image.png at twice that size, 2400 × 1260, so previews stay sharp. No byline (the credit stays in
// the page, README and JSON-LD). After the card changes, raise the ?v= on og:image and twitter:image in index.html.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* fall through */ }
  if (process.env.PLAYWRIGHT_MODULE) return createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
  throw new Error('Cannot find the playwright package (npm install playwright, or set PLAYWRIGHT_MODULE).');
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' });
page.on('pageerror', (e) => console.error(e.message));
await page.route('https://site.test/**', (r) => {
  let u = new URL(r.request().url()).pathname;
  if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
});
await page.goto('https://site.test/#recipe');
await page.waitForSelector('#figure .shape', { state: 'attached' });
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  const fig = document.getElementById('figure');
  const card = document.createElement('div');
  card.id = 'og-card';
  card.innerHTML = `
    <div class="og-words">
      <p class="og-eyebrow">Sacred Geometry · Nine Square</p>
      <h1 class="og-title">A Golden Ruler: nine squares, one circle</h1>
      <p class="og-value">x² + y² = 10</p>
      <p class="og-line">Abundant golden-section cuts: φ², φ and 1 displayed along both edges.</p>
    </div>
    <div class="og-figure"></div>`;
  const style = document.createElement('style');
  style.textContent = `
    html, body { overflow: hidden !important; }
    #og-card { position: fixed; inset: 0; z-index: 99999; width: 1200px; height: 630px; background: #f7f3ea; display: grid; grid-template-columns: 500px 560px; gap: 40px; align-items: center; padding: 0 36px 0 64px; box-sizing: border-box; }
    .og-eyebrow { font: 700 20px/1.3 var(--sans); letter-spacing: 0.14em; text-transform: uppercase; color: #9a6a17; margin: 0 0 26px; }
    .og-title { font: 700 58px/1.12 var(--serif); margin: 0 0 30px; color: #1f2f4d; }
    .og-value { font: 36px/1.2 var(--serif); color: #a8741a; margin: 0 0 20px; }
    .og-line { font: 24px/1.45 var(--serif); color: #4a5468; margin: 0; }
    .og-figure { width: 560px; height: 490px; background: #fffdf8; border-radius: 14px; box-shadow: 0 1px 3px rgba(31, 47, 77, 0.08); overflow: hidden; }
    .og-figure #figure { width: 560px !important; height: 490px !important; max-width: none !important; aspect-ratio: auto !important; border: 0 !important; background: transparent !important; }`;
  document.head.appendChild(style);
  document.body.appendChild(card);
  card.querySelector('.og-figure').appendChild(fig);
  await new Promise((r) => setTimeout(r, 300));
  document.getElementById('zoom-fit')?.click();
  await new Promise((r) => setTimeout(r, 600));
  await document.fonts.ready;
});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(root, 'og-image.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log('og-image.png  2400 × 1260');
