#!/usr/bin/env node
// autobyteus-738 IMP-07 (AC-011, SR-002): the desktop composer at a desktop width (1440 x 900) is unchanged: 15 px, the
// mention mirror with the same metrics, and a screenshot to compare before/after. The same composer under a root that sets
// `--composer-font-size: 1rem` (as /mobile) is 16 px with its mirror at the same metrics. Ticket evidence: copies
// IMP-07-composer-width.page.vue into autobyteus-web/pages/ while it runs and removes it after.
// Usage (from autobyteus-web): node <this> --label=before|after --output-dir=<dir>
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const webDir = process.cwd();
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const label = arg('label');
const outputDir = path.resolve(arg('output-dir'));
const installed = path.join(webDir, 'pages/ticket-738-composer-width.vue');
const executablePath = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

const result = { label, startedAt: new Date().toISOString(), composers: {}, browserErrors: [] };
let nuxt = null;
let browser = null;
await fs.mkdir(outputDir, { recursive: true });
if (existsSync(installed)) throw new Error(`Refusing to overwrite ${installed}`);
await fs.copyFile(path.join(here, 'IMP-07-composer-width.page.vue'), installed);
try {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const log = createWriteStream(path.join(outputDir, `IMP-07-${label}-nuxt.log`));
  nuxt = spawn('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: webDir, detached: true, env: { ...process.env, BACKEND_NODE_BASE_URL: 'http://127.0.0.1:65534' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  nuxt.stdout.pipe(log);
  nuxt.stderr.pipe(log);
  const deadline = Date.now() + 300_000;
  while (Date.now() < deadline) {
    try { if ((await fetch(`${base}/ticket-738-composer-width`)).ok) break; } catch { /* not yet */ }
    await sleep(1_000);
  }
  browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-US', colorScheme: 'light' });
  page.on('pageerror', (error) => result.browserErrors.push(error.message));
  const open = async () => {
    await page.goto(`${base}/ticket-738-composer-width`, { waitUntil: 'domcontentloaded', timeout: 300_000 });
    await page.waitForFunction(() => Boolean(window.__ticket738Composer) && document.querySelectorAll('.mention-highlight').length === 2, null, { timeout: 300_000 });
  };
  // A cold dev server re-optimizes dependencies and reloads once.
  await open();
  await sleep(3_000);
  await open();
  await sleep(500);
  for (const which of ['desktop', 'mobile-root']) {
    result.composers[which] = await page.evaluate((which) => {
      const root = document.querySelector(`[data-probe="${which}"]`);
      const textarea = root.querySelector('textarea');
      const mirror = root.querySelector('.mention-mirror');
      const keys = ['fontSize', 'lineHeight', 'fontFamily', 'letterSpacing', 'whiteSpace', 'overflowWrap', 'tabSize'];
      const pick = (element) => Object.fromEntries(keys.map((key) => [key, getComputedStyle(element)[key]]));
      const a = pick(textarea);
      const b = pick(mirror);
      const highlight = root.querySelector('.mention-highlight').getBoundingClientRect();
      return { textarea: a, mirror: b, sameMetrics: keys.every((key) => a[key] === b[key]),
        textareaPadding: getComputedStyle(textarea).padding, mirrorPadding: getComputedStyle(mirror.parentElement).padding || getComputedStyle(mirror).padding,
        highlight: { x: highlight.x, y: highlight.y, width: highlight.width, height: highlight.height } };
    }, which);
    await page.locator(`[data-probe="${which}"] > div`).screenshot({ path: path.join(outputDir, `IMP-07-${label}-${which}-composer.png`) });
  }
  await page.screenshot({ path: path.join(outputDir, `IMP-07-${label}-page-1440.png`) });
} finally {
  await browser?.close().catch(() => undefined);
  if (nuxt?.pid) { try { process.kill(-nuxt.pid, 'SIGTERM'); } catch { /* gone */ } }
  await fs.rm(installed, { force: true });
  result.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, `IMP-07-${label}-result.json`), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}
