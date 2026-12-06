// Screenshot the atlas page headlessly: node tools/gallery-shot.mjs out.png [sectionId] [width] [height]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
// Playwright: installed next to the project (npm i -D playwright), or point PLAYWRIGHT_FROM at a folder that has it.
const require = createRequire(process.env.PLAYWRIGHT_FROM ? process.env.PLAYWRIGHT_FROM.replace(/\/?$/, '/') : import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [out, section = '', w = '1440', h = '900', base = 'http://localhost:8874/'] = process.argv.slice(2);
const lock = path.join(root, '.shots', '.lock');
for (;;) { try { fs.mkdirSync(lock); break; } catch (e) { try { if (Date.now() - fs.statSync(lock).mtimeMs > 120000) { fs.rmdirSync(lock); continue; } } catch (_) {} await new Promise(r => setTimeout(r, 250)); } }
process.on('exit', () => { try { fs.rmdirSync(lock); } catch (e) {} });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log('console:', m.text()); });
await page.goto(base);
await page.waitForTimeout(1200);
if (section) { await page.evaluate(id => { document.documentElement.style.scrollBehavior = 'auto'; const el = document.getElementById(id) || document.querySelector(id); el && el.scrollIntoView(); }, section); }
await page.waitForTimeout(4500);
await page.screenshot({ path: out });
await browser.close();
console.log('wrote', out);
