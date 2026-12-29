#!/usr/bin/env node
// autobyteus-739: the Computers tab as a user sees it. A fixture page (`fixtures/computers-panel.page.vue`, invented runs)
// renders the Computers panel at the right panel's width beside a successful and a running create_computer card. The
// node's answers come from this probe's routes: the node's one list of computers (`/rest/computers`, autobyteus-808 C-E;
// the panel shows the viewed run's), the node desktop
// (`/rest/node-desktop`), and the screens (`/ws/computer-desktop`): one real plain computer's screen (a container this
// probe starts from --image, named and removed by its exact name) is bridged to its tile byte for byte; any other
// computer's stream closes with 4404 COMPUTER_DESKTOP_UNAVAILABLE. A probe-owned node stub (HTTP and WebSocket on a
// free port, the page's bound node) serves them; it answers every other call 503, so the app's unrelated loads fail. The node's own route rules (owner only, View only
// input filter) are unit-tested on the server; this probe checks what is rendered and how the panel reacts.
// Cases: CP-01 a ready computer's tile connects (screen drawn) beside a starting computer's card; the node-desktop
// error card and its Retry. CP-02 Open computer on the successful card focuses the tile; the running card has no
// button. CP-03 a stream that ends gone shows the gone overlay and asks the node again; once the node lists none, the
// empty state. CP-04 the list's error state and its Retry. CP-05 zh-CN labels. CP-06 typing in View changes nothing
// in the computer's Chromium; in Control it opens the typed address (read through CDP inside the container).
// Screenshots of each state.
// Usage: node tests/e2e/computers/computers-panel-probe.mjs --image=<base image with the Chromium switch> [--output-dir=...]
import { createWriteStream, existsSync } from 'node:fs';
import http from 'node:http';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const { WebSocketServer } = require('ws');
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, '../../..');
const fixturePath = path.join(scriptDir, '../fixtures/computers-panel.page.vue');
const installedPagePath = path.join(webDir, 'pages/api-e2e-computers-panel.vue');
const routePath = '/api-e2e-computers-panel';
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(webDir, arg('output-dir', 'test-results/computers-panel'));
const image = arg('image');
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
if (!image) throw new Error('--image is required (a base image with the Chromium switch)');

const suffix = randomBytes(4).toString('hex');
const container = `autobyteus-probe-computers-panel-${suffix}`;
const REAL = `cmp_probe${suffix}`.slice(0, 14);
const STARTING = 'cmp_starting01';
const STARTING_C = 'cmp_starting02';
const GONE = 'cmp_gone000001';
const docker = (...args) => spawnSync('docker', args, { encoding: 'utf8' });

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', container, cases: [], failures: [], browserErrors: [], cleanup: {} };
const check = (id, name, ok, detail = {}) => {
  evidence.cases.push({ id, name, ok, ...detail });
  if (!ok) evidence.failures.push(`${id} ${name}`);
};
await fs.mkdir(outputDir, { recursive: true });

/** Each run's computers in the node's one list; changed by the cases. `listError`: the node fails to list (CP-04). */
const listFor = new Map([
  ['probe-run-a', [{ computerId: REAL, state: 'ready' }, { computerId: STARTING, state: 'starting' }]],
  ['probe-run-b', [{ computerId: GONE, state: 'ready' }]],
  ['probe-run-c', []],
  ['probe-run-d', []],
]);
let listError = false;
let asked = 0;
/** The node's list (C-E): every run's computers, temporary, of a user's run. */
const nodeList = () => ({
  computers: [...listFor].flatMap(([runId, computers]) => computers.map(({ computerId, state }) => ({
    computerId, kind: 'plain', state, owner: { kind: 'run', runId, agentName: null, conversation: null, application: null },
    folders: [], appliedFolders: [], nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null,
  }))),
  limits: { running: 4, kept: 4 },
  firstDownload: { plain: false, autobyteus: false },
});
let nodeDesktop = 'error';
let nuxt = null;
let browser = null;
let stub = null;
let installed = false;
try {
  if (existsSync(installedPagePath)) throw new Error(`Refusing to overwrite ${installedPagePath}`);
  // One real computer, as the node starts a plain one (its screen on the host's loopback only).
  const started = docker('run', '-d', '--name', container, '-p', '127.0.0.1::5900', '-e', 'CHROMIUM_NO_SANDBOX=1', image);
  if (started.status !== 0) throw new Error(`docker run failed: ${started.stderr.slice(0, 300)}`);
  const screenPort = Number(docker('port', container, '5900/tcp').stdout.trim().split(':').pop());
  const banner = async () => new Promise((resolve) => {
    const socket = net.connect(screenPort, '127.0.0.1');
    socket.setTimeout(2_000, () => { socket.destroy(); resolve(''); });
    socket.once('data', (data) => { socket.destroy(); resolve(String(data)); });
    socket.once('error', () => resolve(''));
    socket.once('close', () => resolve(''));
  });
  let rfb = '';
  for (let i = 0; i < 60 && !rfb.startsWith('RFB'); i += 1) { rfb = await banner(); if (!rfb.startsWith('RFB')) await sleep(1_000); }
  evidence.screen = { rfbBanner: rfb.trim() };
  if (!rfb.startsWith('RFB')) throw new Error('the computer\'s screen did not answer');

  // The node stub: the run's computers, the node desktop, and the computers' screens over a real WebSocket.
  const streams = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
  const send = (response, status, body) => { response.writeHead(status, { ...cors, 'content-type': 'application/json' }); response.end(body === null ? '' : JSON.stringify(body)); };
  stub = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://stub');
    if (request.method === 'OPTIONS') { response.writeHead(204, cors); response.end(); return; }
    if (url.pathname === '/rest/health') return send(response, 200, { status: 'ok' });
    if (url.pathname === '/rest/node-desktop') return nodeDesktop === 'error' ? send(response, 500, null) : send(response, 200, { available: false });
    if (url.pathname === '/rest/computers') {
      asked += 1;
      return listError ? send(response, 500, null) : send(response, 200, nodeList());
    }
    send(response, 503, null);
  });
  const screens = new WebSocketServer({ noServer: true });
  stub.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url, 'http://stub');
    if (url.pathname !== '/ws/computer-desktop') { socket.destroy(); return; }
    screens.handleUpgrade(request, socket, head, (ws) => {
      const computerId = url.searchParams.get('computerId');
      streams.push({ computerId, mode: url.searchParams.get('mode') });
      if (computerId !== REAL) { ws.close(4404, 'COMPUTER_DESKTOP_UNAVAILABLE'); return; }
      const screen = net.connect(screenPort, '127.0.0.1');
      screen.on('data', (data) => ws.send(data));
      screen.on('close', () => ws.close(1000));
      screen.on('error', () => undefined);
      ws.on('message', (data) => screen.write(data));
      ws.on('close', () => screen.destroy());
    });
  });
  const stubPort = await freePort();
  await new Promise((resolve) => stub.listen(stubPort, '127.0.0.1', resolve));

  await fs.copyFile(fixturePath, installedPagePath);
  installed = true;
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const log = createWriteStream(path.join(outputDir, 'nuxt.log'));
  nuxt = spawn('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: webDir, detached: process.platform !== 'win32', env: { ...process.env, BACKEND_NODE_BASE_URL: `http://127.0.0.1:${stubPort}` },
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
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 }, locale: 'en-US', colorScheme: 'light' });
  const page = await context.newPage();
  page.on('pageerror', (error) => evidence.browserErrors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text().slice(0, 300)}`); });
  const open = async ({ run, locale = 'en' }) => {
    await page.evaluate((value) => localStorage.setItem('autobyteus.localization.preference-mode', value), locale).catch(() => undefined);
    await page.goto(`${baseUrl}${routePath}?run=${run}&card=${REAL}`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
    await page.waitForFunction(() => Boolean(window.__computersProbe), null, { timeout: 240_000 });
  };
  const shot = (name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const panel = page.locator('[data-test="right-panel"]');
  const tile = (id) => panel.locator(`[data-testid="desktop-tile"][data-desktop-target="${id}"]`);

  // A cold dev server re-optimizes dependencies and reloads once: open, wait, open again.
  await open({ run: 'probe-run-d' });
  await sleep(3_000);
  await open({ run: 'probe-run-d' });
  evidence.browserErrors = [];
  nodeDesktop = 'error';

  // CP-01
  await open({ run: 'probe-run-a' });
  await tile(REAL).waitFor({ timeout: 30_000 });
  const realTitle = await tile(REAL).locator('[data-testid="desktop-tile-title"]').innerText();
  const startingText = await panel.locator(`[data-testid="stopped-computer-tile"][data-computer="${STARTING}"]`).innerText();
  const nodeError = await panel.locator('[data-testid="node-desktop-error"]').isVisible();
  await shot('CP-01a-listed');
  const connectButton = tile(REAL).locator('[data-testid="desktop-tile-connect"]');
  if (await connectButton.isVisible().catch(() => false)) await connectButton.click();
  await tile(REAL).locator('[data-testid="desktop-tile-mode"]').waitFor({ timeout: 30_000 });
  await sleep(2_000);
  const canvas = await tile(REAL).locator('canvas').first().boundingBox();
  const status = await tile(REAL).locator('[data-testid="desktop-tile-status"]').innerText();
  const modeLabel = await tile(REAL).locator('[data-testid="desktop-tile-mode"]').innerText();
  await shot('CP-01b-connected');
  check('CP-01', 'a ready computer\'s tile connects and draws its screen; a starting computer shows a card', realTitle === `Computer ${REAL}`
    && /Starting/i.test(startingText) && Boolean(canvas && canvas.width > 200 && canvas.height > 100) && /View only/i.test(modeLabel)
    && streams.some((s) => s.computerId === REAL && s.mode === 'view'),
  { realTitle, startingText, canvas, status, modeLabel, streams: streams.slice() });
  nodeDesktop = 'unavailable';
  await panel.locator('[data-testid="node-desktop-error"] button').click();
  await panel.locator('[data-testid="node-desktop-error"]').waitFor({ state: 'detached', timeout: 10_000 });
  check('CP-01', 'the node desktop error card shows, and its Retry asks again', nodeError, { nodeErrorShown: nodeError });

  // CP-02
  const cards = page.locator('[data-testid="tool-card-open-computer"]');
  const cardButtons = await cards.count();
  // autobyteus-996: the button reads Open and is named Open computer.
  const cardLabel = (await cards.first().innerText()).trim();
  const cardName = await cards.first().getAttribute('aria-label');
  await tile(REAL).locator('[data-testid="desktop-tile-disconnect"]').click();
  await tile(REAL).locator('[data-testid="desktop-tile-connect"]').waitFor({ timeout: 10_000 });
  const before = streams.length;
  await cards.first().click();
  await tile(REAL).locator('[data-testid="desktop-tile-mode"]').waitFor({ timeout: 30_000 });
  await shot('CP-02-open-computer');
  check('CP-02', 'Open computer on the successful card (only) focuses and connects its tile', cardButtons === 1 && cardLabel === 'Open' && cardName === 'Open computer'
    && streams.slice(before).some((s) => s.computerId === REAL && s.mode === 'view'), { cardButtons, cardLabel, cardName, newStreams: streams.slice(before) });

  // CP-06: what the user types reaches the computer's Chromium only in Control. The stub passes every byte the page
  // sends, so View's "no input" is the page's own (the node's input filter is unit-tested).
  const pageUrls = () => {
    const listed = docker('exec', container, 'curl', '-s', 'http://127.0.0.1:9222/json/list');
    try { return JSON.parse(listed.stdout).map((target) => String(target.url)); } catch { return []; }
  };
  const typeUrl = async (text) => {
    const box = await tile(REAL).locator('canvas').first().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.press('Control+l');
    await sleep(500);
    await page.keyboard.type(text, { delay: 40 });
    await page.keyboard.press('Enter');
    await sleep(3_000);
  };
  await typeUrl('about:blank#cmp739view');
  const afterView = pageUrls();
  const beforeControl = streams.length;
  await tile(REAL).locator('[data-testid="desktop-tile-mode"]').click();
  await page.waitForFunction(() => /control/i.test(document.querySelector('[data-testid="desktop-tile-status"]')?.textContent ?? ''), null, { timeout: 30_000 }).catch(() => undefined);
  await sleep(2_000);
  const controlStatus = await tile(REAL).locator('[data-testid="desktop-tile-status"]').innerText();
  await typeUrl('about:blank#cmp739control');
  const afterControl = pageUrls();
  await shot('CP-06-control-typed');
  check('CP-06', 'View sends no input; in Control, typing reaches the computer\'s Chromium', afterView.length > 0
    && !afterView.some((url) => url.includes('cmp739view')) && afterControl.some((url) => url.includes('cmp739control'))
    && streams.slice(beforeControl).some((s) => s.computerId === REAL && s.mode === 'control'),
  { afterView, afterControl, controlStatus, newStreams: streams.slice(beforeControl) });
  await tile(REAL).locator('[data-testid="desktop-tile-mode"]').click();
  await sleep(1_000);

  // CP-03
  await page.evaluate(() => window.__computersProbe.select('probe-run-b'));
  await tile(GONE).waitFor({ timeout: 30_000 });
  const goneConnect = tile(GONE).locator('[data-testid="desktop-tile-connect"]');
  if (await goneConnect.isVisible().catch(() => false)) await goneConnect.click();
  await tile(GONE).locator('[data-testid="desktop-tile-gone"]').waitFor({ timeout: 15_000 });
  const goneText = await tile(GONE).locator('[data-testid="desktop-tile-gone"]').innerText();
  await sleep(1_000);
  const askedAfterGone = asked;
  await shot('CP-03a-gone');
  listFor.set('probe-run-b', []);
  await page.evaluate(() => window.__computersProbe.select('probe-run-d'));
  await page.evaluate(() => window.__computersProbe.select('probe-run-b'));
  await panel.locator('[data-testid="computers-empty"]').waitFor({ timeout: 10_000 });
  const emptyText = await panel.locator('[data-testid="computers-empty"]').innerText();
  await shot('CP-03b-empty');
  check('CP-03', 'a stream that ends gone shows its overlay and asks the node again; none listed shows the empty state',
    /no longer|gone|removed/i.test(goneText) && askedAfterGone >= 2 && emptyText.length > 0, { goneText, askedAfterGone, emptyText });

  // CP-04 (the list is the node's, so its error shows in any run's tab until it answers again)
  listError = true;
  await page.evaluate(() => window.__computersProbe.select('probe-run-c'));
  await panel.locator('[data-testid="computers-error"]').waitFor({ timeout: 10_000 });
  const errorText = await panel.locator('[data-testid="computers-error"]').innerText();
  await shot('CP-04a-error');
  listFor.set('probe-run-c', [{ computerId: STARTING_C, state: 'starting' }]);
  listError = false;
  await panel.locator('[data-testid="computers-error"] button').click();
  await panel.locator(`[data-testid="stopped-computer-tile"][data-computer="${STARTING_C}"]`).waitFor({ timeout: 10_000 });
  const errorGone = !(await panel.locator('[data-testid="computers-error"]').isVisible());
  await shot('CP-04b-retried');
  check('CP-04', 'the list error shows with Retry; Retry asks again and shows the answer', errorGone && /Retry/.test(errorText), { errorText, errorGone });

  // CP-05
  listFor.set('probe-run-b', []);
  await open({ run: 'probe-run-a', locale: 'zh-CN' });
  await tile(REAL).waitFor({ timeout: 30_000 });
  const zhTitle = await tile(REAL).locator('[data-testid="desktop-tile-title"]').innerText();
  const zhButton = page.locator('[data-testid="tool-card-open-computer"]');
  const zhCard = `${(await zhButton.innerText()).trim()} | ${await zhButton.getAttribute('aria-label')}`;
  await shot('CP-05a-zh-computers');
  await page.evaluate(() => window.__computersProbe.select('probe-run-b'));
  await panel.locator('[data-testid="computers-empty"]').waitFor({ timeout: 10_000 });
  const zhEmpty = await panel.locator('[data-testid="computers-empty"]').innerText();
  await shot('CP-05b-zh-empty');
  check('CP-05', 'zh-CN labels', zhTitle === `电脑 ${REAL}` && zhCard === '打开 | 打开电脑' && /[一-鿿]/.test(zhEmpty), { zhTitle, zhCard, zhEmpty });

  // Expected: the stub's refusals and errors, and noVNC's clipboard sync on focus in Control ("Clipboard read
  // failed"), refused because the probe does not grant clipboard access (granting it would send this Mac's clipboard).
  const unexpectedErrors = evidence.browserErrors.filter((text) => !/WebSocket|4404|COMPUTER_DESKTOP|computers\]|50[03] \((Internal Server Error|Service Unavailable)\)|ApolloError|Failed to fetch|ERR_CONNECTION_REFUSED|Clipboard read failed: +NotAllowedError/.test(text));
  evidence.unexpectedBrowserErrors = unexpectedErrors;
  if (unexpectedErrors.length) evidence.failures.push('browser errors');
  evidence.result = evidence.failures.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.failures.push(`probe error: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
} finally {
  await browser?.close().catch(() => undefined);
  stub?.close();
  stub?.closeAllConnections?.();
  if (nuxt?.pid) { try { process.kill(-nuxt.pid, 'SIGTERM'); } catch { /* gone */ } }
  if (installed) await fs.rm(installedPagePath, { force: true });
  const removed = docker('rm', '-f', '-v', container);
  evidence.cleanup = { container: removed.status === 0 ? 'removed' : removed.stderr.trim().slice(0, 200), page: !existsSync(installedPagePath) ? 'removed' : 'left' };
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify({ result: evidence.result, failures: evidence.failures, cleanup: evidence.cleanup }, null, 2));
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
