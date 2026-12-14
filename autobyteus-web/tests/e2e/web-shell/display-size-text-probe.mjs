#!/usr/bin/env node
// autobyteus-654 M: the desktop's small text follows Settings → Display size. Its classes are rem (`text-[0.625rem]`,
// `text-[0.6875rem]`, `text-[0.8125rem]`, once 10, 11 and 13 px), so at Default they measure exactly the old pixels and at
// Large and Extra Large they grow with the rest of the text (the root's 112.5 % and 125 %).
// A fixture page (`fixtures/display-size-text.page.vue`, invented data) renders the converted desktop components of the
// conversation, the Activity panel, the Memory page and Settings in the Nuxt dev app. For each preset the probe records
// the computed font size of every element with a converted class and screenshots each screen.
// Usage: node tests/e2e/web-shell/display-size-text-probe.mjs [--output-dir=...] [--browser-executable=...]
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, '../../..');
const fixturePath = path.join(scriptDir, '../fixtures/display-size-text.page.vue');
const installedPagePath = path.join(webDir, 'pages/api-e2e-display-size-text.vue');
const routePath = '/api-e2e-display-size-text';
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(webDir, arg('output-dir', 'test-results/display-size-text'));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);

/** The converted classes and the pixels each had at the 16 px root. */
const CLASSES = { 'text-[0.625rem]': 10, 'text-[0.6875rem]': 11, 'text-[0.8125rem]': 13 };
const PRESETS = { default: 1, large: 1.125, 'extra-large': 1.25 };
const SCREENS = ['conversation', 'activity', 'memory', 'settings'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', presets: {}, failures: [], browserErrors: [] };

await fs.mkdir(outputDir, { recursive: true });
let nuxt = null;
let browser = null;
let installed = false;
try {
  if (existsSync(installedPagePath)) throw new Error(`Refusing to overwrite ${installedPagePath}`);
  await fs.copyFile(fixturePath, installedPagePath);
  installed = true;
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const log = createWriteStream(path.join(outputDir, 'nuxt.log'));
  nuxt = spawn('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: webDir, detached: process.platform !== 'win32', env: { ...process.env, BACKEND_NODE_BASE_URL: 'http://127.0.0.1:65534' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  nuxt.stdout.pipe(log);
  nuxt.stderr.pipe(log);
  const deadline = Date.now() + 240_000;
  while (Date.now() < deadline) {
    try { if ((await fetch(`${baseUrl}${routePath}`)).ok) break; } catch { /* not yet */ }
    await sleep(1_000);
  }

  browser = await chromium.launch({ headless: true, executablePath });
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', colorScheme: 'light' });
  await context.route('**/rest/health', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"ok"}' }));
  const page = await context.newPage();
  page.on('pageerror', (error) => evidence.browserErrors.push(error.message));
  // A cold dev server re-optimizes dependencies and reloads once: open, wait, open again.
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
  await page.waitForFunction(() => Boolean(window.__displaySizeProbe), null, { timeout: 240_000 });
  await sleep(3_000);
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
  await page.waitForFunction(() => Boolean(window.__displaySizeProbe), null, { timeout: 240_000 });
  evidence.browserErrors = [];

  for (const [preset, scale] of Object.entries(PRESETS)) {
    await page.evaluate((id) => window.__displaySizeProbe.setPreset(id), preset);
    await page.locator('[data-test="display-size-preset"]').filter({ hasText: preset }).waitFor();
    await sleep(300);
    const measured = await page.evaluate((classes) => Object.fromEntries(Object.keys(classes).map((cls) => [cls,
      [...document.querySelectorAll('[data-test="display-size-probe"] *')].filter((el) => el.classList.contains(cls))
        .map((el) => Number.parseFloat(getComputedStyle(el).fontSize))])), CLASSES);
    const rootPx = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
    evidence.presets[preset] = { rootPx, measured: Object.fromEntries(Object.entries(measured).map(([cls, sizes]) => [cls, { count: sizes.length, sizes: [...new Set(sizes)] }])) };
    for (const [cls, sizes] of Object.entries(measured)) {
      const expected = CLASSES[cls] * scale;
      const wrong = sizes.filter((px) => Math.abs(px - expected) > 0.01);
      if (wrong.length) evidence.failures.push(`${preset}: ${cls} measured ${[...new Set(wrong)].join(', ')} px, expected ${expected} px`);
    }
    for (const screen of SCREENS) {
      await page.locator(`[data-test="screen-${screen}"]`).screenshot({ path: path.join(outputDir, `M-${screen}-${preset}.png`) });
    }
    await page.screenshot({ path: path.join(outputDir, `M-page-${preset}.png`), fullPage: true });
  }
  const counted = Object.values(evidence.presets.default?.measured ?? {}).reduce((sum, entry) => sum + entry.count, 0);
  if (counted < 5) evidence.failures.push(`only ${counted} converted elements rendered`);
  if (evidence.browserErrors.length) evidence.failures.push(`browser errors: ${evidence.browserErrors.join('; ')}`);
  evidence.result = evidence.failures.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.failures.push(error.stack || String(error));
} finally {
  await browser?.close().catch(() => undefined);
  if (nuxt?.pid) { try { process.kill(-nuxt.pid, 'SIGTERM'); } catch { /* gone */ } }
  if (installed) await fs.rm(installedPagePath, { force: true });
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify({ result: evidence.result, failures: evidence.failures, presets: evidence.presets }));
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
