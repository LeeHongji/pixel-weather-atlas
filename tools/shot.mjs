// Screenshot posters headlessly.
//   node tools/shot.mjs <out.png> <query> [<query> ...]
// Each query is a poster.html query string, e.g. "city=venice&format=phone&sky=signature".
// One query -> one screenshot at device size. Several -> a contact sheet, side by side.
// Console errors are printed so a broken scene shows up immediately.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
// Playwright: installed next to the project (npm i -D playwright), or point PLAYWRIGHT_FROM at a folder that has it.
const require = createRequire(process.env.PLAYWRIGHT_FROM ? process.env.PLAYWRIGHT_FROM.replace(/\/?$/, '/') : import.meta.url);
const { chromium } = require('playwright');

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [out, ...queries] = process.argv.slice(2);
if (!out || !queries.length) { console.error('usage: node tools/shot.mjs out.png "city=venice&format=phone" ...'); process.exit(1); }

// one Chrome at a time across every process that calls this script (parallel agents share the machine)
const lock = path.join(root, '.shots', '.lock');
for (let waited = 0; ; waited += 250) {
  try { fs.mkdirSync(lock); break; } catch (e) {
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 120000) { fs.rmdirSync(lock); continue; } } catch (_) { /* gone */ }
    await new Promise(r => setTimeout(r, 250));
  }
}
const release = () => { try { fs.rmdirSync(lock); } catch (e) { /* already released */ } };
process.on('exit', release);
const tag = process.pid;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const shots = [];
for (const q of queries) {
  const fmt = /format=web/.test(q) ? 'web' : 'phone';
  const vp = fmt === 'web' ? { width: 1440, height: 810 } : { width: 390, height: 844 };
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: fmt === 'web' ? 1 : 2 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + q + '] ' + m.type() + ': ' + m.text()); });
  page.on('pageerror', e => console.log('[' + q + '] pageerror: ' + e.message));
  const url = 'file://' + root + '/poster.html?embed=1&' + q;
  const t0 = Date.now();
  await page.goto(url);
  await page.waitForTimeout(/wait=(\d+)/.test(q) ? +RegExp.$1 : 2600);
  const p = path.join(root, '.shots', 'tmp-' + tag + '-' + shots.length + '.png');
  if (/scene=1/.test(q)) {
    // the raw scene canvas (sky composited behind it), for judging pixels
    const data = await page.evaluate(() => {
      const sc = document.getElementById('scene'), sk = document.getElementById('sky');
      const c = document.createElement('canvas'); c.width = sc.width; c.height = sc.height;
      const g = c.getContext('2d'), bg = getComputedStyle(document.getElementById('poster')).backgroundImage;
      g.fillStyle = '#6a8fb0'; g.fillRect(0, 0, c.width, c.height);
      const m = /rgb\(([^)]+)\)/.exec(bg); if (m) { g.fillStyle = 'rgb(' + m[1] + ')'; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(sc, 0, 0);
      return c.toDataURL('image/png');
    });
    fs.writeFileSync(p, Buffer.from(data.split(',')[1], 'base64'));
    shots.push({ p, vp: { width: 384, height: 320 }, q });
  } else {
    await page.screenshot({ path: p });
    shots.push({ p, vp, q });
  }
  const bake = await page.evaluate(() => window.__pw ? 'ok' : 'no __pw');
  console.log(q, '->', bake, (Date.now() - t0) + 'ms');
  await page.close();
}
if (shots.length === 1 && !/scene=1/.test(shots[0].q)) fs.renameSync(shots[0].p, out);
else {
  // contact sheet: all shots scaled to a common height, side by side
  const H = 844;
  const cells = shots.map(s => ({ ...s, w: Math.round(s.vp.width * H / s.vp.height) }));
  const W = cells.reduce((a, c) => a + c.w + 12, 12);
  const html = '<html><body style="margin:0;background:#222;display:flex;gap:12px;padding:12px">' +
    cells.map(c => '<div style="color:#aaa;font:12px sans-serif"><img src="file://' + c.p + '" style="image-rendering:pixelated;width:' + c.w + 'px;height:' + H + 'px;display:block"><div>' + c.q + '</div></div>').join('') + '</body></html>';
  const sheet = path.join(root, '.shots', 'sheet-' + tag + '.html');
  fs.writeFileSync(sheet, html);
  const page = await browser.newPage({ viewport: { width: W, height: H + 44 } });
  await page.goto('file://' + sheet);
  await page.waitForTimeout(300);
  await page.screenshot({ path: out });
  for (const c of cells) fs.unlinkSync(c.p);
  fs.unlinkSync(sheet);
}
await browser.close();
release();
console.log('wrote', out);
