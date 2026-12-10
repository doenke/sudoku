#!/usr/bin/env node
// Screenshots of the real board for every example of anleitung.html, light
// and dark: img/anleitung/<key>-hell.jpg and -dunkel.jpg.
// Needs Playwright with Chromium (pre-installed in the cloud sessions):
//   node tools/tutorial-shots.mjs [key ...]

import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLES } from '../js/ui/tutorial-examples.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'img/anleitung');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim();
  ({ chromium } = createRequire(join(globalRoot, 'noop.js'))('playwright'));
}

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

await mkdir(out, { recursive: true });
const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(EXAMPLES);
const browser = await chromium.launch();
for (const [scheme, suffix] of [['light', 'hell'], ['dark', 'dunkel']]) {
  const page = await browser.newPage({ viewport: { width: 400, height: 420 }, deviceScaleFactor: 2, colorScheme: scheme });
  page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  for (const key of keys) {
    await page.goto(`${base}/tools/tutorial-shot.html#${key}`);
    await page.reload();
    await page.waitForSelector('body[data-ready="1"]');
    await page.evaluate(() => document.fonts.ready);
    const [r0, r1] = await page.evaluate(() => window.crop);
    const box = await page.locator('#board').boundingBox();
    const cell = box.height / 9;
    const clip = { x: box.x - 2, y: box.y + r0 * cell - 2, width: box.width + 4, height: (r1 - r0 + 1) * cell + 4 };
    await page.screenshot({ path: join(out, `${key}-${suffix}.jpg`), type: 'jpeg', quality: 82, clip });
  }
  await page.close();
}
await browser.close();
server.close();
console.log(`${keys.length * 2} Screenshots in img/anleitung/`);
