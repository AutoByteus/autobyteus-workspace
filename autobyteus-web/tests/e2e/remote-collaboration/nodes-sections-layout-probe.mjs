#!/usr/bin/env node
// autobyteus-661 F-PC-01: Manage Nodes' private- and local-network parts follow their card's width, not the window's.
// A fixture page (`fixtures/nodes-sections-layout.page.vue`, invented data, server calls stubbed) renders This node (not
// set up, a provider turned off, not on the network yet, joined), the access-code panel, Asking to pair (by address and over the network), the
// Controlled and Paired nodes cards (Pair by address, two outgoing requests), and both Found lists, in the app's layout.
// At an 800 px window (Default and Extra large, en and zh-CN) every part is stacked: no text of 40+ characters uses less
// than 40% of its card's width (API/E2E round 16's rule), nothing scrolls sideways; at 1440 px (Default, en) the same
// parts sit side by side again, nothing scrolls sideways. Screenshots of each state.
// autobyteus-736 (UI/UX spec own-vpn-736): the same rules for Your VPN's This node states (one VPN found, several, a
// different VPN, the VPN app off, no VPN, in use) and Found on your VPN, and the provider switch dialog both ways fits
// the window.
// Usage: node tests/e2e/remote-collaboration/nodes-sections-layout-probe.mjs [--output-dir=...] [--browser-executable=...]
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
const fixturePath = path.join(scriptDir, '../fixtures/nodes-sections-layout.page.vue');
const installedPagePath = path.join(webDir, 'pages/api-e2e-nodes-sections-layout.vue');
const routePath = '/api-e2e-nodes-sections-layout';
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(webDir, arg('output-dir', 'test-results/nodes-sections-layout'));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const MODES = ['setup', 'off', 'notReady', 'joined', 'vpnOffer', 'vpnSeveral', 'vpnChanged', 'vpnOff', 'noVpn', 'vpnInUse'];
/** Your VPN's This node line for each VPN mode (`private-network-card-<mode>`; in use: the switch row). */
const VPN_LINES = { vpnOffer: 'vpnOffer', vpnSeveral: 'vpnOffer', vpnChanged: 'vpnOffer', vpnOff: 'notReady', noVpn: 'setup' };
/** The parts that switch between stacked and side by side, by their scoped class. */
const SPLITS = ['pn-split', 'lnf-split', 'pba-split', 'ncp-split', 'vf-split'];

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', cases: [], failures: [], browserErrors: [] };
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
  const context = await browser.newContext({ viewport: { width: 800, height: 1200 }, locale: 'en-US', colorScheme: 'light' });
  await context.route('**/rest/health', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"ok"}' }));
  const page = await context.newPage();
  page.on('pageerror', (error) => evidence.browserErrors.push(error.message));
  const open = async ({ width, size, locale }) => {
    await page.setViewportSize({ width, height: 1200 });
    await page.evaluate(({ size, locale }) => {
      localStorage.setItem('autobyteus.display.app-font-size', size);
      localStorage.setItem('autobyteus.localization.preference-mode', locale);
    }, { size, locale }).catch(() => undefined);
    await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
    await page.waitForFunction(() => Boolean(window.__nodesSectionsProbe), null, { timeout: 240_000 });
  };
  // A cold dev server re-optimizes dependencies and reloads once: open, wait, open again.
  await open({ width: 800, size: 'default', locale: 'en' });
  await sleep(3_000);
  evidence.browserErrors = [];

  const runs = [];
  for (const size of ['default', 'extra-large']) for (const locale of ['en', 'zh-CN']) runs.push({ width: 800, size, locale });
  runs.push({ width: 1440, size: 'default', locale: 'en' });
  for (const run of runs) {
    await open(run);
    for (const mode of MODES) {
      await page.evaluate((m) => window.__nodesSectionsProbe.setMode(m), mode);
      await sleep(400);
      // The access-code panel shows its code (invented; stubbed) once made.
      if (await page.locator('[data-testid="node-code"]').count() === 0) {
        await page.locator('[data-testid="node-code-make"]').click();
        await page.locator('[data-testid="node-code"]').waitFor({ timeout: 10_000 });
      }
      await sleep(300);
      const measured = await page.evaluate((splits) => {
        const root = document.querySelector('[data-test="nodes-sections"]');
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
        const sections = [...root.querySelectorAll('section')];
        return {
          rootPx: rem,
          cardsRem: sections.map((s) => Math.round(s.getBoundingClientRect().width / rem * 10) / 10),
          sideways: document.scrollingElement.scrollWidth > document.scrollingElement.clientWidth + 1,
          squeezed: [...root.querySelectorAll('section p, section h4')].flatMap((el) => {
            const text = el.textContent.replace(/\s+/g, ' ').trim();
            const box = el.getBoundingClientRect();
            const cardBox = el.closest('section').getBoundingClientRect();
            return text.length >= 40 && box.width > 0 && box.width < 0.4 * cardBox.width
              ? [{ text: text.slice(0, 60), width: Math.round(box.width), card: Math.round(cardBox.width) }] : [];
          }),
          directions: Object.fromEntries(splits.map((cls) => [cls, [...new Set([...root.querySelectorAll(`.${cls}`)].map((el) => getComputedStyle(el).flexDirection))]])),
          // autobyteus-950: the two node lists are tables by their card's width (from 44rem), stacked below it: the rows' and
          // the outgoing requests' column counts, whether the headings show, and the paired list's card width.
          table: {
            cardRem: Math.round(root.querySelector('[data-testid="paired-list-card"]').clientWidth / rem * 10) / 10,
            requests: [...new Set([...root.querySelectorAll('.nl-request')].map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length))],
            rows: [...new Set([...root.querySelectorAll('.nr-grid')].map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length))],
            headings: [...root.querySelectorAll('.nl-columns')].map((el) => getComputedStyle(el).display !== 'none'),
          },
          addColumns: [...root.querySelectorAll('.anp-grid')].map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
          present: {
            setupLine: root.querySelectorAll('[data-testid^="private-network-card-"]').length,
            requests: root.querySelectorAll('[data-testid^="private-network-request-"]').length,
            foundPrivate: root.querySelectorAll('[data-testid^="private-network-found-"] ').length,
            foundLocal: root.querySelectorAll('[data-testid="local-network-found"] li').length,
            pairByAddress: root.querySelectorAll('.pba-split').length,
            accessCode: root.querySelectorAll('[data-testid="node-code"]').length,
            outgoing: root.querySelectorAll('.nl-request').length,
            rows: root.querySelectorAll('.nr-grid').length,
            vpnLine: [...root.querySelectorAll('[data-testid^="private-network-card-"]')].map((el) => el.dataset.testid),
            vpnOffers: root.querySelectorAll('[data-testid^="own-vpn-offer-"]').length,
            vpnUse: root.querySelectorAll('[data-testid="own-vpn-use"]').length,
            foundVpn: root.querySelectorAll('[data-testid="vpn-found"] li').length,
            switchLink: root.querySelectorAll('[data-testid="private-network-switch-provider"]').length,
          },
        };
      }, SPLITS);
      const name = `${run.width}-${run.size}-${run.locale}-${mode}`;
      const narrow = run.width === 800;
      const shown = Object.values(measured.directions).flat();
      const expectedDirection = narrow ? 'column' : 'row';
      const problems = [];
      if (measured.sideways) problems.push('scrolls sideways');
      // API/E2E round 16's rule, where the parts stack (an 800 px window); wide, a short label beside its buttons is the row layout.
      if (narrow && measured.squeezed.length) problems.push(`text squeezed beside a button: ${JSON.stringify(measured.squeezed)}`);
      if (shown.some((direction) => direction !== expectedDirection)) problems.push(`expected every part ${expectedDirection}: ${JSON.stringify(measured.directions)}`);
      const wideList = measured.table.cardRem >= 44;
      if (measured.present.rows !== 5) problems.push(`node rows missing: ${measured.present.rows}`);
      if (measured.table.requests.some((count) => count !== (wideList ? 5 : 1)) || measured.table.rows.some((count) => count !== (wideList ? 5 : 2))
        || measured.table.headings.some((shownHeading) => shownHeading !== wideList)) {
        problems.push(`node lists do not follow their card's width: ${JSON.stringify(measured.table)}`);
      }
      if (mode === 'joined' && (measured.present.requests < 2 || measured.present.foundLocal < 1 || measured.present.outgoing < 2 || measured.present.accessCode !== 1)) {
        problems.push(`joined: parts missing: ${JSON.stringify(measured.present)}`);
      }
      if (mode !== 'joined' && mode !== 'vpnInUse' && measured.present.setupLine !== 1) problems.push(`${mode}: no This node line: ${JSON.stringify(measured.present)}`);
      if (VPN_LINES[mode] && measured.present.vpnLine[0] !== `private-network-card-${VPN_LINES[mode]}`) problems.push(`${mode}: This node line ${JSON.stringify(measured.present.vpnLine)}`);
      if (mode === 'vpnOffer' && measured.present.vpnUse !== 1) problems.push('vpnOffer: no Use this network');
      if (mode === 'vpnSeveral' && measured.present.vpnOffers !== 2) problems.push(`vpnSeveral: ${measured.present.vpnOffers} VPN lines`);
      if (mode === 'vpnInUse' && (measured.present.foundVpn !== 2 || measured.present.setupLine !== 0 || measured.present.switchLink !== 1)) problems.push(`vpnInUse: parts: ${JSON.stringify(measured.present)}`);
      evidence.cases.push({ name, ...run, mode, result: problems.length ? 'Fail' : 'Pass', problems, ...measured });
      for (const problem of problems) evidence.failures.push(`${name}: ${problem}`);
      // Each section on its own (the panel scrolls inside the app's layout, so one screenshot would stop at the window).
      const sections = page.locator('[data-test="nodes-sections"] section');
      for (let index = 0; index < await sections.count(); index += 1) {
        const id = (await sections.nth(index).getAttribute('data-testid')) ?? `section-${index}`;
        await sections.nth(index).screenshot({ path: path.join(outputDir, `F-PC-01-${name}-${id}.png`) });
      }
    }
    // The switch dialog both ways (UIS-005): it fits the window, nothing scrolls sideways, Cancel closes it.
    for (const to of ['private-network-own-vpn', 'private-network-tailscale']) {
      await page.evaluate((target) => window.__nodesSectionsProbe.openSwitch(target), to);
      const dialog = page.locator('[data-testid="provider-switch-dialog"]');
      await dialog.waitFor({ timeout: 10_000 });
      await page.locator('[data-testid="provider-switch-changes"]').waitFor({ timeout: 10_000 });
      const box = await dialog.boundingBox();
      const viewport = page.viewportSize();
      const name = `${run.width}-${run.size}-${run.locale}-switch-to-${to}`;
      const choices = await page.locator('[data-testid="provider-switch-vpn-choice"] input[type="radio"]').count();
      const problems = [];
      if (!box || box.x < 0 || box.x + box.width > viewport.width || box.y < 0 || box.y + box.height > viewport.height) problems.push(`dialog outside the window: ${JSON.stringify(box)}`);
      if (await page.evaluate(() => document.scrollingElement.scrollWidth > document.scrollingElement.clientWidth + 1)) problems.push('scrolls sideways');
      if (to === 'private-network-own-vpn' && choices !== 2) problems.push(`${choices} VPN choices`);
      await page.screenshot({ path: path.join(outputDir, `UIS-005-${name}.png`) });
      await page.locator('[data-testid="provider-switch-dialog"] button:not([data-testid="provider-switch-confirm"])').last().click();
      await dialog.waitFor({ state: 'detached', timeout: 10_000 }).catch(() => problems.push('Cancel did not close it'));
      evidence.cases.push({ name, ...run, mode: `switch-${to}`, result: problems.length ? 'Fail' : 'Pass', problems, box });
      for (const problem of problems) evidence.failures.push(`${name}: ${problem}`);
    }
  }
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
  console.log(JSON.stringify({ result: evidence.result, failures: evidence.failures, cases: evidence.cases.map((entry) => `${entry.name}: ${entry.result}`) }, null, 1));
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
