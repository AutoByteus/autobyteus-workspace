#!/usr/bin/env node
// Browser + server probe for Nodes → Manage Nodes with the approved sections (autobyteus-661 T-6: extensions-ui-516 and
// private-network-661; FU-661-02 rewrote it from one-nodes-tab's collaboration switch, removed in T-3). It drives a real
// browser against test-owned servers built from this worktree and keeps the window's full request log.
//
// Servers (`autobyteus-server-ts/dist/app.js`, each with its own temp data root and HOME, the probe's launch owner
// credential; fixtures/probe-node-access.mjs): alpha is the window's node. Before the page opens, the probe uses the
// servers' GraphQL to make what earlier use left behind:
// - beta: in this desktop's list (controlled) and paired with alpha (one click, with beta's grant);
// - gamma: in this desktop's list (controlled), not paired;
// - dave: someone else's node, paired by its request that alpha accepted (a peer only, not in the desktop's list);
// - carol: someone else's node asking alpha to pair (by address);
// - erin: someone else's node the page pairs with by address.
// The web app runs with `nuxt dev` against alpha (browser mode: no desktop shell, so no Open, no Needs connecting, no
// Controlled by and no Create access code; those are the desktop app's and are checked in the running app). The browser
// is Chrome through playwright-core.
//
// Cases:
// - MN-01 (UXJ-013, REQ-020): the sections in order (This node · Asking to pair · Controlled nodes · Paired nodes ·
//   Found on your local network; no Found on your private network without one), each node in exactly one.
// - MN-02 (UXJ-014, TR-011): Pair on gamma's row: one click, no dialog; both sides hold each other; "Paired".
// - MN-03 (UXJ-018, TR-019): Unpair beta: the confirmation below the row; both sides drop each other; beta stays in
//   Controlled nodes with Pair.
// - MN-04 (UXJ-015, TR-014): Accept carol's request: Asking to pair goes; carol is under Paired nodes, not controlled
//   (no Open, no Remove); both sides hold each other.
// - MN-05 (661 D-5): Pair by address with erin: "Waiting to be accepted on that node"; erin's owner accepts on erin; the row
//   becomes erin under Paired nodes.
// - MN-06 (UXJ-018, TR-020): Remove gamma: "Remove gamma from this AutoByteus?", in two lines what is lost and what
//   adding it again takes (autobyteus-950); gamma leaves the list and both sides drop each other. autobyteus-685 E3-1: every step done (the dialog
//   closes with no failed step), and neither node keeps any record of the other.
// - MN-E3-2 (autobyteus-685 E3-2): beta, started as a desktop app starts its server (AUTOBYTEUS_RELEASE_VERSION),
//   shows its version (tooltip "Server <version>") with no update button; gamma, with no version, "Unknown".
// - MN-07 (UIS-010): the Docker Guide's access-code command and the connect steps.
// - MN-08 (REQ-503): the window never asks another node for an offer; every offer query goes to alpha.
// - MN-P (autobyteus-950, the row's table): two window widths, three Display sizes, en and zh-CN: by the Nodes card's width
//   columns from 44rem (the cells under their headings), stacked below it; no sideways scroll; no sentence squeezed into a
//   narrow column beside a button (under 40% of its card's width; 661 F-PC-01); one Pair per unpaired controlled row
//   (661 UI-001).
// - MN-C2 (autobyteus-685 C-2 / 654 FU-005's coverage, on 661's add form): the add band lays out by the Controlled nodes
//   card's width (one column, two from 36rem, one line from 56rem) at every window width from 800 to 2560 px, three
//   Display sizes, en and zh-CN; nothing clipped or overflowing; each input shows its whole placeholder.
//
// Prerequisite: `pnpm -C autobyteus-server-ts build`. Run: `pnpm -C autobyteus-web test:e2e:remote-nodes-page`.
// `--output-dir=<dir>` keeps the evidence, `--browser-executable=<path>` selects Chrome. Takes about 2–3 minutes.
import { createWriteStream, existsSync, mkdtempSync, realpathSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, ownerHeaders, pairNodes, probeNodeEnvironment, redactCredentials } from '../fixtures/probe-node-access.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
const outputDir = path.resolve(webDir, arg('output-dir', 'test-results/remote-nodes-page'));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
// The window seeds the list as the released app stored it; autobyteus-290 SM-7 converts it to REGISTRY_KEY on load.
const RELEASED_REGISTRY_KEY = 'autobyteus.node_registry.v1';
const REGISTRY_KEY = 'autobyteus.node_registry';
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', node: process.version, browserExecutable: executablePath || 'playwright-default',
  servers: {}, cases: {}, requests: [], browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, timeoutMs = 60_000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { if (await fn()) return; } catch (error) { lastError = error; }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;

// A case stops at its first failed `assert`. A failed `expect` is recorded and the case goes on, so one wrong text does
// not hide the cases after it; the case and the run then fail.
let currentCase = null;
let expectations = [];
const expect = (condition, message) => { if (!condition) expectations.push(message); };
const runCase = async (id, fn) => {
  currentCase = id;
  expectations = [];
  const startedAt = Date.now();
  console.log(`[probe] ${id} started`);
  const details = await fn();
  evidence.cases[id] = { result: expectations.length ? 'Fail' : 'Pass', ms: Date.now() - startedAt, failedExpectations: expectations, ...details };
  console.log(`[probe] ${id} ${evidence.cases[id].result}${expectations.length ? `: ${expectations.join(' | ')}` : ''}`);
};

const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'remote-nodes-page-')));
const children = new Set();

/** One server process with its own data root and HOME. */
// The probe's frontend origin, chosen before any node starts: every node accepts it (autobyteus-416).
const frontendPort = await freePort();
const frontendUrl = `http://127.0.0.1:${frontendPort}`;

const startServer = async (name, port, extraEnv = {}) => {
  const dir = path.join(root, name);
  const dataDir = path.join(dir, 'data');
  const home = path.join(dir, 'home');
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(home, { recursive: true });
  const baseUrl = `http://127.0.0.1:${port}`;
  if (!existsSync(path.join(dataDir, '.env'))) {
    await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
  }
  const log = createWriteStream(path.join(outputDir, `server-${name}.log`), { flags: 'a' });
  const child = spawn(process.execPath, [appEntry, '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], {
    cwd: serverDir, stdio: ['ignore', 'pipe', 'pipe'],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'test', LOG_LEVEL: 'WARN',
      HTTP_ACCESS_LOG_MODE: 'off', AUTOBYTEUS_SERVER_HOST: baseUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, ...probeNodeEnvironment(), ...extraEnv } });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  children.add(child);
  await waitFor(`${name} health`, async () => {
    if (exited(child)) throw new Error(`${name} exited ${child.exitCode}`);
    return fetch(`${baseUrl}/rest/health`).then(response => response.ok).catch(() => false);
  }, 120_000);
  const nodeId = (await (await fetch(`${baseUrl}/rest/remote-access/status`)).json()).nodeId;
  const gql = async (query, variables) => {
    const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`${name}: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const server = { name, port, baseUrl, nodeId, dataDir, child, gql };
  evidence.servers[name] = { port, nodeId };
  return server;
};
const stopServer = async server => {
  const { child } = server;
  if (!exited(child)) {
    child.kill('SIGTERM');
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(10_000)]);
    if (!exited(child)) child.kill('SIGKILL');
  }
  children.delete(child);
};
const pair = (asker, granter, granterName, askerName) => pairNodes({ granter: { gql: granter.gql, address: granter.baseUrl },
  asker: { gql: asker.gql, address: asker.baseUrl }, granterName, askerName });
const PEER = 'nodeId name address paired relation'
const peersOf = async server => (await server.gql(`{ peerNodes { ${PEER} } }`)).peerNodes;
const holds = async (server, other) => (await peersOf(server)).some(peer => peer.nodeId === other.nodeId && peer.paired);
const pending = async server => (await server.gql('{ pendingPairRequests { id nodeId name address } }')).pendingPairRequests;
const askToPair = (asker, target, name) => asker.gql(
  'mutation($a:String!,$n:String,$id:String){ pairWithNode(address:$a, name:$n, nodeId:$id) { state requestId } }', { a: target.baseUrl, n: name, id: target.nodeId });
const accept = (server, id, name) => server.gql(`mutation($id:String!,$n:String){ acceptPairRequest(id:$id, name:$n) { ${PEER} } }`, { id, n: name });
const shareAgent = (server, name) => server.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
  { i: { name, role: 'assistant', description: `${name} on ${server.name}`, instructions: 'Help.', toolNames: [] } });

let frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(appEntry), 'Build the worktree server first: pnpm -C autobyteus-server-ts build');
  const names = ['alpha', 'beta', 'gamma', 'carol', 'dave', 'erin'];
  const ports = Object.fromEntries(await Promise.all(names.map(async name => [name, await freePort()])));
  // beta is started the way the desktop app starts its embedded server: with the app's release (autobyteus-685 E3-2).
  const DESKTOP_RELEASE = '9.9.9-probe';
  const extraEnvOf = { beta: { AUTOBYTEUS_RELEASE_VERSION: DESKTOP_RELEASE } };
  const servers = Object.fromEntries((await Promise.all(names.map(name => startServer(name, ports[name], extraEnvOf[name])))).map(server => [server.name, server]));
  const { alpha, beta, gamma, carol, dave, erin } = servers;

  // What earlier use left behind, made through the servers' own settings API as their windows would have made it.
  await shareAgent(beta, 'Copy Editor');
  await pair(alpha, beta, 'beta', 'Embedded Node');
  await askToPair(dave, alpha, 'Embedded Node');
  const daveRequest = (await pending(alpha)).find(request => request.nodeId === dave.nodeId);
  assert(daveRequest, 'dave asked alpha to pair');
  await accept(alpha, daveRequest.id, 'dave');
  await askToPair(carol, alpha, 'Embedded Node');
  assert((await pending(alpha)).some(request => request.nodeId === carol.nodeId), 'carol asks alpha to pair');

  // The browser's desktop list: this node, beta and gamma (the nodes this AutoByteus controls).
  const entry = (id, name, baseUrl, nodeType, nodeId) => ({ id, name, baseUrl, nodeType, ...(nodeId ? { nodeId } : {}),
    capabilities: { terminal: true, fileExplorerStreaming: true }, capabilityProbeState: 'ready', isSystem: nodeType === 'embedded',
    createdAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-01T10:00:00.000Z' });
  const seededRegistry = { version: 7, nodes: [
    entry('embedded-local', 'Embedded Node', alpha.baseUrl, 'embedded'),
    entry('remote-beta-entry', 'beta', beta.baseUrl, 'remote', beta.nodeId),
    entry('remote-gamma-entry', 'gamma', gamma.baseUrl, 'remote', gamma.nodeId),
  ] };

  // The web app against alpha.
  const frontendLog = createWriteStream(path.join(outputDir, 'frontend.log'));
  frontend = spawn('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], { cwd: webDir, detached: true,
    stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: alpha.baseUrl } });
  frontend.stdout.pipe(frontendLog); frontend.stderr.pipe(frontendLog);
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}`);
    return fetch(`${frontendUrl}/nodes?nodeTab=manage`).then(response => response.ok).catch(() => false);
  }, 240_000);

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(({ key, registry }) => {
    // English, unless a case asked for another language (MN-P: `probe-locale`).
    localStorage.setItem('autobyteus.localization.preference-mode', localStorage.getItem('probe-locale') ?? 'en');
    if (!localStorage.getItem('probe-seeded')) { localStorage.setItem(key, JSON.stringify(registry)); localStorage.setItem('probe-seeded', '1'); }
  }, { key: RELEASED_REGISTRY_KEY, registry: seededRegistry });
  const page = await context.newPage();
  // Warm the dev server (first compile) on the page itself.
  await page.goto(`${frontendUrl}/nodes?nodeTab=memorySync`, { waitUntil: 'networkidle', timeout: 240_000 });
  await page.locator('[data-testid="node-manager-panel-memorySync"]').waitFor({ state: 'visible', timeout: 120_000 });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
  const nodeHosts = {};
  for (const server of Object.values(servers)) {
    nodeHosts[`127.0.0.1:${server.port}`] = server.name;
    nodeHosts[`localhost:${server.port}`] = server.name;
  }
  page.on('request', request => {
    const url = new URL(request.url());
    const to = url.host === `127.0.0.1:${frontendPort}` ? (/^\/(graphql|rest)\b/.test(url.pathname) ? 'alpha' : null) : nodeHosts[url.host] ?? `other:${url.host}`;
    if (!to) return;
    let payload = null;
    try { payload = request.postDataJSON(); } catch { /* not JSON */ }
    evidence.requests.push({ at: Date.now(), to, via: url.host, path: url.pathname,
      op: payload?.operationName ?? (url.pathname.endsWith('/graphql') ? 'graphql?' : null), nodeId: payload?.variables?.nodeId ?? null });
  });
  const clean = value => value.trim().replace(/\s+/g, ' ');
  /** A locator's text, null when it is not there. An element removed between the count and the read (a row's "Checking…" line
   *  ends when its check settles) is not there either: the read does not wait 30 s for it (autobyteus-654, NP-02). */
  const text = async locator => {
    if (!(await locator.count())) return null;
    const value = await locator.first().innerText({ timeout: 2_000 }).catch(() => null);
    return value === null ? null : clean(value);
  };
  const row = key => page.locator(`[data-testid="node-row-${key}"]`);
  const keysIn = listId => page.locator(`[data-testid="${listId}"] [data-testid^="node-row-"]`)
    .evaluateAll(items => items.map(item => item.getAttribute('data-testid').slice('node-row-'.length)));
  const dialog = () => page.locator('[role="dialog"][data-testid^="node-change-dialog-"]');
  const registry = async () => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), REGISTRY_KEY);
  const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true });
  /** A request in Asking to pair, by the address it gave (a request names the asking node's own name, its computer's). */
  const requestAt = server => page.locator('[data-testid="private-network-requests"] li').filter({ hasText: `127.0.0.1:${server.port}` })
  const settled = async key => (await row(key).count()) === 1 && !/^Checking /.test((await text(page.locator(`[data-testid="node-line-${key}"]`))) ?? '');

  await runCase('MN-01', async () => {
    await page.goto(`${frontendUrl}/nodes?nodeTab=manage`, { waitUntil: 'networkidle', timeout: 120_000 });
    await page.locator('[data-testid="node-manager-panel-manage"]').waitFor({ state: 'visible', timeout: 60_000 });
    await waitFor('the rows settle', async () => (await settled(beta.nodeId)) && (await settled(gamma.nodeId)) && (await settled(dave.nodeId)), 40_000);
    await requestAt(carol).waitFor({ state: 'visible', timeout: 20_000 });
    const sections = await page.locator('[data-testid="node-manager-panel-manage"] > *').evaluateAll(items => items.map(item => item.getAttribute('data-testid')).filter(Boolean));
    const controlled = await keysIn('node-list');
    const paired = await keysIn('paired-list');
    const everyKey = [...controlled, ...paired];
    await shot('MN-01-sections');
    expect(JSON.stringify(sections) === JSON.stringify(['this-node-card', 'private-network-requests', 'node-list-card', 'paired-list-card', 'local-network-found-card']),
      `sections: ${sections}`);
    assert(controlled.includes(beta.nodeId) && controlled.includes(gamma.nodeId) && !controlled.includes(dave.nodeId), `controlled: ${controlled}`);
    assert(paired.includes(dave.nodeId) && !paired.includes(beta.nodeId), `paired: ${paired}`);
    expect(new Set(everyKey).size === everyKey.length, `each node once: ${everyKey}`);
    expect(await page.locator('[data-testid="private-network-found-card"]').count() === 0, 'no Found on your private network without one');
    expect(await page.locator(`[data-testid="node-paired-mark-${beta.nodeId}"]`).count() === 1, 'beta shows Paired');
    expect(await page.locator(`[data-testid="node-pair-${gamma.nodeId}"]`).count() === 1, 'gamma shows Pair');
    expect(await page.locator(`[data-testid="node-open-${dave.nodeId}"], [data-testid="node-remove-${dave.nodeId}"]`).count() === 0, 'dave: no Open, no Remove');
    expect(await page.locator('[data-testid="this-node-controllers"], [data-testid="this-node-control"]').count() === 0, 'browser: no owner actions');
    return { sections, controlled, paired };
  });

  await runCase('MN-02', async () => {
    await page.locator(`[data-testid="node-pair-${gamma.nodeId}"]`).click();
    const dialogShown = await dialog().count();
    await waitFor('gamma paired on both sides', async () => (await holds(alpha, gamma)) && (await holds(gamma, alpha)), 30_000);
    await waitFor('gamma shows Paired', async () => (await page.locator(`[data-testid="node-paired-mark-${gamma.nodeId}"]`).count()) === 1, 30_000);
    await shot('MN-02-gamma-paired');
    expect(dialogShown === 0, 'Pair asks no confirmation');
    return { dialogShown };
  });

  await runCase('MN-03', async () => {
    await page.locator(`[data-testid="node-unpair-${beta.nodeId}"]`).click();
    const confirmText = await text(page.locator(`[data-testid="node-unpair-confirm-${beta.nodeId}"]`));
    await page.locator(`[data-testid="node-unpair-yes-${beta.nodeId}"]`).click();
    await waitFor('beta unpaired on both sides', async () => !(await holds(alpha, beta)) && !(await holds(beta, alpha)), 30_000);
    await waitFor('beta shows Pair again', async () => (await page.locator(`[data-testid="node-pair-${beta.nodeId}"]`).count()) === 1, 30_000);
    await shot('MN-03-beta-unpaired');
    expect(confirmText?.startsWith('Unpair beta? Agents on the two nodes stop working together. You still control it and can pair it again.'), `confirm: ${confirmText}`);
    expect((await keysIn('node-list')).includes(beta.nodeId), 'beta stays under Controlled nodes');
    return { confirmText };
  });

  await runCase('MN-04', async () => {
    await requestAt(carol).locator('[data-testid^="private-network-accept-"]').click();
    await waitFor('carol paired on both sides', async () => (await holds(alpha, carol)) && (await holds(carol, alpha)), 30_000);
    await waitFor('carol under Paired nodes', async () => (await keysIn('paired-list')).includes(carol.nodeId), 30_000);
    await shot('MN-04-carol-accepted');
    expect(await page.locator('[data-testid="private-network-requests"]').count() === 0, 'Asking to pair is gone');
    expect(await page.locator(`[data-testid="node-open-${carol.nodeId}"], [data-testid="node-remove-${carol.nodeId}"]`).count() === 0, 'carol: no Open, no Remove');
    return {};
  });

  await runCase('MN-05', async () => {
    await page.locator('[data-testid="pair-by-address-input"]').fill(`127.0.0.1:${erin.port}`);
    await page.locator('[data-testid="pair-by-address-submit"]').click();
    const waitingRow = page.locator(`[data-testid="pair-request-127.0.0.1:${erin.port}"]`);
    await waitingRow.waitFor({ state: 'visible', timeout: 20_000 });
    const waiting = await text(waitingRow);
    let request;
    await waitFor('erin has the request', async () => { request = (await pending(erin)).find(entry => entry.nodeId === alpha.nodeId); return Boolean(request); }, 20_000);
    await accept(erin, request.id, 'Embedded Node');
    await waitFor('erin under Paired nodes', async () => (await keysIn('paired-list')).includes(erin.nodeId), 30_000);
    await shot('MN-05-erin-paired-by-address');
    expect(waiting?.includes('Waiting to be accepted on that node'), `waiting: ${waiting}`);
    expect(await holds(alpha, erin), 'alpha holds erin');
    expect(await waitingRow.count() === 0, 'the request row is gone');
    return { waiting };
  });

  // autobyteus-685 E3-2: a desktop app's node (beta, started with its app's release) shows its server version, with no
  // update button (it cannot update in place); a node with no version given (gamma) keeps "Unknown". The words that name
  // it the server's version are the cell's tooltip (autobyteus-950).
  await runCase('MN-E3-2', async () => {
    const versionOf = (key) => page.locator(`[data-testid="node-server-version-${key}"]`);
    await waitFor('the server cells', async () => (await versionOf(beta.nodeId).count()) > 0 && (await versionOf(gamma.nodeId).count()) > 0, 30_000);
    await waitFor("beta's version", async () => (await text(versionOf(beta.nodeId))) === DESKTOP_RELEASE, 20_000).catch(() => undefined);
    const cells = { beta: await text(versionOf(beta.nodeId)), gamma: await text(versionOf(gamma.nodeId)),
      betaTitle: await versionOf(beta.nodeId).getAttribute('title'),
      betaUpdateButton: await page.locator(`[data-testid="node-server-update-${beta.nodeId}"]`).count() };
    await row(beta.nodeId).scrollIntoViewIfNeeded();
    await shot('MN-E3-2-desktop-node-version');
    assert(cells.beta === DESKTOP_RELEASE && cells.betaTitle === `Server ${DESKTOP_RELEASE}`, `beta shows its server version: ${JSON.stringify(cells)}`);
    assert(cells.betaUpdateButton === 0, `no update button for a desktop app's node: ${JSON.stringify(cells)}`);
    assert(cells.gamma === 'Unknown', `a node with no version keeps the honest text: ${JSON.stringify(cells)}`);
    return cells;
  });

  await runCase('MN-06', async () => {
    await page.locator(`[data-testid="node-remove-${gamma.nodeId}"]`).click();
    await dialog().waitFor({ state: 'visible', timeout: 25_000 });
    const dialogText = await text(dialog());
    await shot('MN-06-remove-gamma');
    await page.locator('[data-testid="node-change-confirm"]').click();
    // autobyteus-685 E3-1: the removal ends with every step done (the dialog closes), never a failed step left open; a
    // failed run keeps the dialog with its summary, which is recorded.
    let failedSummary = null;
    await waitFor('the removal finished', async () => {
      if (await page.locator('[data-testid="node-change-partial"]').count()) { failedSummary = await text(dialog()); return true; }
      return (await dialog().count()) === 0 && (await row(gamma.nodeId).count()) === 0;
    }, 30_000);
    await shot('MN-06-after-remove');
    const recordOf = async (server, other) => (await peersOf(server)).some(peer => peer.nodeId === other.nodeId);
    const after = { alphaHasGamma: await holds(alpha, gamma), gammaHasAlpha: await holds(gamma, alpha),
      alphaRecordOfGamma: await recordOf(alpha, gamma), gammaRecordOfAlpha: await recordOf(gamma, alpha),
      entry: (await registry()).nodes.some(node => node.id === 'remote-gamma-entry'), failedSummary };
    assert(failedSummary === null, `every step done, no failed step (E3-1): ${failedSummary}`);
    assert(!after.alphaRecordOfGamma && !after.gammaRecordOfAlpha, `no record on either side (E3-1): ${JSON.stringify(after)}`);
    expect(dialogText?.includes('Remove gamma from this AutoByteus?'), `title: ${dialogText}`);
    expect(dialogText?.includes('You lose control of it, and the pairing ends.'), `what is lost: ${dialogText}`);
    expect(dialogText?.includes('To add it again, you need a new access code.'), `what adding it again takes: ${dialogText}`);
    assert(!after.alphaHasGamma && !after.gammaHasAlpha && !after.entry, `gamma after: ${JSON.stringify(after)}`);
    return { dialogText, after };
  });

  await runCase('MN-07', async () => {
    await page.goto(`${frontendUrl}/nodes?nodeTab=dockerGuide`, { waitUntil: 'networkidle', timeout: 120_000 });
    const guide = await text(page.locator('[data-testid="node-manager-panel-dockerGuide"]'));
    const steps = await page.locator('[data-testid="docker-guide-connect"] li').allInnerTexts();
    await shot('MN-07-docker-guide');
    expect(guide?.includes('autobyteus-docker access-code <node-name>'), 'the access-code command');
    expect(steps.length === 3 && steps[1].includes('Manage Nodes → Add node'), `steps: ${steps}`);
    expect(!guide?.includes('Add Remote Node'), 'no Add Remote Node');
    return { steps };
  });

  await runCase('MN-08', async () => {
    const offerHosts = [...new Set(evidence.requests.filter(entry => entry.op === 'GetPeerNodeOffer').map(entry => entry.to))];
    expect(offerHosts.every(host => host === 'alpha'), `offers only from alpha: ${offerHosts}`);
    return { offerHosts, totalRequests: evidence.requests.length };
  });

  // autobyteus-950 P (the row's table), on the rows the cases above left (both lists): the smallest and a very wide window,
  // the three Display sizes, English and Chinese. Asserted: from 44rem of the Nodes card the five columns, the pairing cell
  // under its heading, below it the stacked rows with no headings; never a sideways scroll; no text of 40+ characters using
  // less than 40% of its card's width (661 F-PC-01); exactly one Pair on each unpaired controlled row (661 UI-001).
  await runCase('MN-P', async () => {
    const original = page.viewportSize();
    const nodesUrl = `${frontendUrl}/nodes?nodeTab=manage`;
    const facts = [];
    try {
      for (const [widthName, width] of [['smallest', 800], ['very-wide', 2560]]) {
        for (const size of ['default', 'large', 'extra-large']) {
          for (const locale of ['en', 'zh-CN']) {
            await page.setViewportSize({ width, height: 1200 });
            await page.evaluate(({ size, locale }) => {
              localStorage.setItem('autobyteus.display.app-font-size', size);
              localStorage.setItem('probe-locale', locale);
            }, { size, locale });
            await page.goto(nodesUrl, { waitUntil: 'networkidle', timeout: 120_000 });
            await page.locator('[data-testid^="node-row-"]').first().waitFor({ timeout: 30_000 });
            await sleep(1_500);
            const measured = await page.evaluate(() => {
              const card = document.querySelector('.nodes-card');
              const grids = [...document.querySelectorAll('[data-testid^="node-row-"] .nr-grid')];
              return {
                cardRem: card ? card.getBoundingClientRect().width / Number.parseFloat(getComputedStyle(document.documentElement).fontSize) : null,
                tracks: [...new Set(grids.map((grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length))],
                rows: grids.length,
                headings: [...document.querySelectorAll('.nl-columns')].map((el) => getComputedStyle(el).display !== 'none'),
                // In the table the pairing (or agents) cell starts where its heading does, in both lists.
                offHeading: [...document.querySelectorAll('.nl-table')].flatMap((table) => {
                  const heading = table.querySelector('.nl-columns > :last-child');
                  if (!heading || getComputedStyle(heading.parentElement).display === 'none') return [];
                  return [...table.querySelectorAll('.nr-pairing')].map((cell) => Math.abs(cell.getBoundingClientRect().left - heading.getBoundingClientRect().left))
                    .filter((off) => off > 1);
                }),
                sideways: document.scrollingElement.scrollWidth > document.scrollingElement.clientWidth + 1,
                // autobyteus-661 UI-001: an unpaired controlled row has exactly one Pair (its own; the line has no second one).
                pairsPerUnpairedRow: [...document.querySelectorAll('[data-testid="node-list"] [data-testid^="node-row-"]')]
                  .filter((rowEl) => rowEl.querySelector('[data-testid^="node-pair-"]'))
                  .map((rowEl) => [...rowEl.querySelectorAll('button')].filter((button) => button.offsetParent !== null && ['Pair', '配对'].includes(button.textContent.trim())).length),
                // autobyteus-661 round 16 (F-PC-01): a sentence squeezed into a narrow column beside a button, as This
                // node's Private network line was at 800 px with Large text: any text of 40+ characters that wraps and
                // uses less than 40% of its card's width. (One line beside buttons in a wide card, such as a long node
                // name, is not squeezed: round 17 saw such lines at 1440 px.)
                squeezed: [...document.querySelectorAll('section p, section h4')].flatMap((el) => {
                  const text = el.textContent.replace(/\s+/g, ' ').trim();
                  const box = el.getBoundingClientRect();
                  const cardBox = el.closest('section').getBoundingClientRect();
                  const style = getComputedStyle(el);
                  const linePx = Number.parseFloat(style.lineHeight) || 1.2 * Number.parseFloat(style.fontSize);
                  const lines = Math.round(box.height / linePx);
                  return text.length >= 40 && box.width > 0 && lines >= 2 && box.width < 0.4 * cardBox.width
                    ? [{ text: text.slice(0, 60), width: Math.round(box.width), card: Math.round(cardBox.width), lines }] : [];
                }),
              };
            });
            const wide = measured.cardRem !== null && measured.cardRem >= 44;
            const expected = wide ? 5 : 2;
            const ok = measured.tracks.length === 1 && measured.tracks[0] === expected && !measured.sideways && measured.rows >= 3
              && measured.headings.length > 0 && measured.headings.every((shown) => shown === wide) && measured.offHeading.length === 0;
            facts.push({ widthName, size, locale, ...measured, wide, ok });
            expect(ok, `${widthName} ${size} ${locale}: ${JSON.stringify(measured)} expected ${expected} columns`);
            expect(measured.squeezed.length === 0, `${widthName} ${size} ${locale}: text squeezed beside a button: ${JSON.stringify(measured.squeezed)}`);
            expect(measured.pairsPerUnpairedRow.length > 0 && measured.pairsPerUnpairedRow.every((count) => count === 1),
              `${widthName} ${size} ${locale}: one Pair per unpaired controlled row (UI-001): ${JSON.stringify(measured.pairsPerUnpairedRow)}`);
            await shot(`MN-P-rows-${widthName}-${size}-${locale}`);
          }
        }
      }
    } finally {
      await page.evaluate(() => {
        localStorage.removeItem('autobyteus.display.app-font-size');
        localStorage.removeItem('probe-locale');
      });
      if (original) await page.setViewportSize(original);
      await page.goto(nodesUrl, { waitUntil: 'networkidle', timeout: 120_000 });
    }
    expect(facts.some((fact) => fact.wide) && facts.some((fact) => !fact.wide), `both layouts seen: ${JSON.stringify(facts.map((fact) => [fact.widthName, fact.cardRem]))}`);
    return { facts };
  });

  // autobyteus-685 C-2's coverage (654 FU-005, its NP-C2) on 661's add form (Address, Name, Access code, Add node; F-PC-01,
  // UI-001): the band lays out by the width of its size container (the Controlled nodes card), not the window's: one column
  // below 36rem, two from 36rem, one line from 56rem. Measured at every window width from 800 to 2560 px (40 px steps, the
  // container queries follow a resize), the three Display sizes, English and Chinese. Asserted at each: the column count
  // follows the container's width; nothing overflows or is clipped (the button's text, the band, the grid's children);
  // no sideways scroll; each input shows its whole placeholder, unless the band is one column (each input then takes the
  // band's whole width and cannot show more; recorded, as 685 recorded English at Extra Large). Screenshots of the band at
  // 800 and 2560 px and where each layout starts.
  await runCase('MN-C2', async () => {
    const original = page.viewportSize();
    const nodesUrl = `${frontendUrl}/nodes?nodeTab=manage`;
    const facts = [];
    const measure = () => page.evaluate(() => {
      const rootPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const form = document.querySelector('[data-testid="add-node-panel"]');
      const grid = form?.querySelector('[data-testid="add-node-grid"]');
      if (!form || !grid) return null;
      let container = grid.parentElement;
      while (container && getComputedStyle(container).containerType !== 'inline-size') container = container.parentElement;
      const contentPx = (el) => el.clientWidth - Number.parseFloat(getComputedStyle(el).paddingLeft) - Number.parseFloat(getComputedStyle(el).paddingRight);
      /** Whether an input's box shows its whole placeholder in the placeholder's own font. */
      const fits = (input) => {
        const probe = document.createElement('span');
        const style = getComputedStyle(input, '::placeholder');
        Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', font: style.font, letterSpacing: style.letterSpacing });
        probe.textContent = input.placeholder; document.body.append(probe);
        const text = probe.getBoundingClientRect().width; probe.remove();
        return { text: Math.round(text), box: Math.round(contentPx(input)), fits: text <= contentPx(input) + 0.5, width: Math.round(input.getBoundingClientRect().width) };
      };
      const gridBox = grid.getBoundingClientRect();
      const submit = form.querySelector('[data-testid="add-node-submit"]');
      const fields = Object.fromEntries(['address', 'name', 'code'].map((name) => [name, fits(form.querySelector(`[data-testid="add-node-${name}"]`))]));
      return {
        rootPx,
        containerTestId: container?.dataset.testid ?? null,
        containerRem: container ? +(contentPx(container) / rootPx).toFixed(2) : null,
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        gridPx: Math.round(gridBox.width),
        fields,
        clipped: [...grid.children].filter((child) => child.getBoundingClientRect().right > gridBox.right + 1).map((child) => child.dataset.testid ?? child.className),
        submitOverflows: submit.scrollWidth > submit.clientWidth + 1,
        bandOverflows: form.scrollWidth > form.clientWidth + 1 || grid.scrollWidth > grid.clientWidth + 1,
        sideways: document.scrollingElement.scrollWidth > document.scrollingElement.clientWidth + 1,
      };
    });
    const formShot = (name) => page.locator('[data-testid="add-node-panel"]').screenshot({ path: path.join(outputDir, `${name}.png`) });
    try {
      for (const size of ['default', 'large', 'extra-large']) {
        for (const locale of ['en', 'zh-CN']) {
          await page.setViewportSize({ width: 800, height: 1000 });
          await page.evaluate(({ size, locale }) => {
            localStorage.setItem('autobyteus.display.app-font-size', size);
            localStorage.setItem('probe-locale', locale);
          }, { size, locale });
          await page.goto(nodesUrl, { waitUntil: 'networkidle', timeout: 120_000 });
          await page.locator('[data-testid="add-node-grid"]').waitFor({ timeout: 30_000 });
          await sleep(1_200);
          let lastColumns = null;
          for (let width = 800; width <= 2560; width += 40) {
            await page.setViewportSize({ width, height: 1000 });
            await sleep(120);
            const m = await measure();
            const where = `${width}px ${size} ${locale}: ${JSON.stringify(m)}`;
            expect(m !== null, `the add band is shown: ${where}`);
            if (!m) continue;
            const expectedColumns = m.containerRem >= 56 ? 4 : m.containerRem >= 36 ? 2 : 1;
            const fieldsOk = Object.values(m.fields).every((field) => field.fits || (m.columns === 1 && Math.abs(field.width - m.gridPx) <= 1));
            const ok = m.containerTestId === 'node-list-card' && m.columns === expectedColumns && fieldsOk
              && m.clipped.length === 0 && !m.submitOverflows && !m.bandOverflows && !m.sideways;
            facts.push({ width, size, locale, ...m, expectedColumns, ok });
            expect(m.containerTestId === 'node-list-card', `the size container is the Controlled nodes card: ${where}`);
            expect(m.columns === expectedColumns, `columns follow the card's width (1 / 2 from 36rem / 4 from 56rem): ${where}`);
            expect(m.clipped.length === 0 && !m.submitOverflows && !m.bandOverflows && !m.sideways, `nothing clipped or overflowing, no sideways scroll: ${where}`);
            expect(fieldsOk, `each input shows its whole placeholder (or, one column, takes the whole width): ${where}`);
            if (width === 800 || width === 2560 || m.columns !== lastColumns) {
              await formShot(`MN-C2-add-node-${width}-${size}-${locale}-${m.columns}col`);
              if (width === 800 && size === 'extra-large') await shot(`MN-C2-nodes-page-${width}-${size}-${locale}`);
            }
            lastColumns = m.columns;
          }
        }
      }
    } finally {
      await page.evaluate(() => {
        localStorage.removeItem('autobyteus.display.app-font-size');
        localStorage.removeItem('probe-locale');
      });
      if (original) await page.setViewportSize(original);
      await page.goto(nodesUrl, { waitUntil: 'networkidle', timeout: 120_000 });
    }
    // Where each layout starts, per Display size and language (the first window width of each column count).
    const starts = {};
    for (const fact of facts) {
      const key = `${fact.size} ${fact.locale}`;
      starts[key] ??= {};
      starts[key][`${fact.columns}col`] ??= { width: fact.width, containerRem: fact.containerRem };
    }
    // One column is reached only where the card is narrower than 36rem; record it, require the other two everywhere.
    expect(Object.values(starts).every((entry) => entry['2col'] && entry['4col']), `two and four columns seen in every size and language: ${JSON.stringify(starts)}`);
    const recorded = facts.filter((fact) => fact.columns === 1 && Object.values(fact.fields).some((field) => !field.fits))
      .map((fact) => `${fact.width} ${fact.size} ${fact.locale}: ${Object.entries(fact.fields).filter(([, field]) => !field.fits).map(([name]) => name).join(',')}`);
    return { measured: facts.length, failed: facts.filter((fact) => !fact.ok).length, starts, oneColumnPlaceholderWiderThanBand: recorded, facts };
  });

  currentCase = null;
  const unexpectedErrors = evidence.browserErrors.filter(entry => !/favicon|DevTools|Failed to load resource|net::ERR_/.test(entry));
  evidence.unexpectedBrowserErrors = unexpectedErrors;
  assert(unexpectedErrors.length === 0, `browser errors: ${unexpectedErrors.join(' | ')}`);
  evidence.result = Object.values(evidence.cases).every(entry => entry.result === 'Pass') ? 'Pass' : 'Fail';
  if (evidence.result !== 'Pass') process.exitCode = 1;
} catch (error) {
  evidence.error = error instanceof Error ? error.stack ?? error.message : String(error);
  if (currentCase) evidence.cases[currentCase] = { result: 'Fail', error: evidence.error, failedExpectations: expectations };
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (frontend && !exited(frontend)) {
    try { process.kill(-frontend.pid, 'SIGTERM'); } catch { /* gone */ }
    await Promise.race([new Promise(resolve => frontend.once('close', resolve)), sleep(8_000)]);
    if (!exited(frontend)) { try { process.kill(-frontend.pid, 'SIGKILL'); } catch { /* gone */ } }
  }
  for (const child of [...children]) await stopServer({ child });
  await fs.rm(root, { recursive: true, force: true }).catch(() => undefined);
  evidence.cleanup = { frontendExited: !frontend || exited(frontend), serversLeft: children.size, rootRemoved: !existsSync(root) };
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'remote-nodes-page-probe.json'), `${redactCredentials(JSON.stringify(evidence, null, 2))}\n`);
  console.log(`remote-nodes-page probe: ${evidence.result}${evidence.error ? `\n${evidence.error}` : ''}`);
  process.exit(process.exitCode ?? 0);
}
