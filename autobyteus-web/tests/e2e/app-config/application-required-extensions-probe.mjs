#!/usr/bin/env node
// An application that requires an extension, as the desktop user meets it (autobyteus-72, AC-003 to AC-007, AC-010).
//
// A probe-owned built node (own data root) reads a signed stand-in extension catalog on loopback through the developer
// override and imports the configuration fixture twice: once requiring `computer-engine` and an extension offered on no
// computer of this kind, once requiring nothing. A probe-owned Nuxt dev server serves the web app; headless Chromium
// drives the window, with a stand-in for the desktop shell's `window.electronAPI`:
//   a. the configuration page says which extensions are missing and why, in English and Chinese, links only where
//      something can be done, and Open stays enabled; the other application shows nothing;
//   b. the link opens Settings → Extensions with the card in view (without the link it is below the first screen);
//   c. Install, back to the application while it installs ("isn't ready yet"), then Check again: the line goes, the
//      unsaved setting stays; a poll of the Extensions page does not move the user's scroll position;
//   d. turned off: the entered application's Settings panel says so first; Check again keeps the keyboard focus, a
//      failed Check again keeps the notice and says so, and Esc closes the panel;
//   e. the panel's link brings the installed card into view; turned on there, nothing is left to do for it, and a
//      link to the running engine still brings its Shared folders into view;
//   f. when the status cannot be read, the page is as without the feature: no notice, no error, Open enabled;
//   g. an extension this AutoByteus is too old for says so and links to updating it; a window of another node names
//      that node, links as on this computer, and sends updating to its Nodes page.
//
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree). Values are dummy only.
// Run: `pnpm -C autobyteus-web test:e2e:application-required-extensions -- --output-dir=<new folder>`.
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, redactCredentials, withNodeCredential } from '../fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const { create: createTar } = createRequire(path.join(serverDir, 'package.json'))('tar');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-required-extensions', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));
const VIEWPORT = { width: 1280, height: 720 };

const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], expectedBrowserErrors: [], cleanup: {}, error: null,
};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const same = (actual, expected, what) => assert(JSON.stringify(actual) === JSON.stringify(expected), `${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { if (error.final) throw error; lastError = error; }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const final = message => Object.assign(new Error(message), { final: true });
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const children = [];
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath);
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  children.push(child);
  return child;
};
const signalGroup = (child, name) => { try { process.kill(-child.pid, name); } catch { child.kill(name); } };
const stop = async child => {
  if (!child) return 'not-started';
  if (!exited(child)) { signalGroup(child, 'SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]); }
  if (!exited(child)) { signalGroup(child, 'SIGKILL'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};

let ownedRoot;
// The node and the web server run in their own process groups: an interrupted probe takes them with it.
for (const name of ['SIGINT', 'SIGTERM']) {
  process.once(name, () => {
    for (const child of children) if (!exited(child)) signalGroup(child, 'SIGKILL');
    process.exit(130);
  });
}

/** A signed catalog of stand-in extensions on loopback. `install` of each waits while `holdFile` exists. */
const startCatalog = async (holdFile) => {
  const serverPart = `
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
export default {
  async install(ctx) {
    ctx.progress({ message: "Installing (probe stand-in)", percent: 40 });
    const deadline = Date.now() + 300000;
    while (existsSync(${JSON.stringify(holdFile)})) {
      if (Date.now() > deadline) throw new Error("the probe never released the install");
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    await fs.writeFile(path.join(ctx.dir, "installed.txt"), "1");
  },
  async start() {},
  async status() { return { ready: true, message: "Ready." }; },
  async stop() {},
  actions: {},
};
`;
  const platform = `${process.platform}-${process.arch}`;
  const describe = (id, name, extra = {}) => ({
    id, name, description: `${name}: a stand-in of this probe.`, version: '1.0.0', contractVersion: 1,
    offeredOn: 'every-node', platforms: [platform], ...extra,
  });
  // The fillers put the Computer Engine's card below the first screen of the Extensions page.
  const descriptions = [
    ...[1, 2, 3, 4, 5, 6].map(index => describe(`filler-${index}`, `Filler ${index}`)),
    describe('computer-engine', 'Computer Engine', { contractVersion: 4, provides: 'computer-engine', translations: { 'zh-CN': { name: '电脑引擎', description: '探针用替身。' } } }),
    describe('elsewhere-thing', 'Elsewhere Thing', { platforms: ['plan9-mips'] }),
    // A contract version no AutoByteus knows yet.
    describe('newer-thing', 'Newer Thing', { contractVersion: 99 }),
  ];
  const port = await choosePort();
  const base = `http://127.0.0.1:${port}`;
  const files = new Map();
  const entries = [];
  for (const description of descriptions) {
    const folder = path.join(ownedRoot, 'catalog', description.id);
    const sources = {
      'extension.json': JSON.stringify(description, null, 2), 'server/index.mjs': serverPart,
      'ui/index.html': '<!doctype html><title>page</title><p>Stand-in settings page.</p>',
    };
    for (const [name, text] of Object.entries(sources)) {
      await fs.mkdir(path.dirname(path.join(folder, name)), { recursive: true });
      await fs.writeFile(path.join(folder, name), text);
    }
    const archive = path.join(ownedRoot, 'catalog', `${description.id}.tar.gz`);
    await createTar({ gzip: true, file: archive, cwd: folder, portable: true }, Object.keys(sources));
    const bytes = await fs.readFile(archive);
    files.set(`/${description.id}.tar.gz`, bytes);
    entries.push({ ...description, packageUrl: `${base}/${description.id}.tar.gz`, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  const keys = generateKeyPairSync('ed25519');
  const catalog = Buffer.from(JSON.stringify({ extensions: entries }));
  files.set('/extensions-catalog.json', catalog);
  files.set('/extensions-catalog.json.sig', Buffer.from(sign(null, catalog, keys.privateKey).toString('base64')));
  const server = http.createServer((request, response) => {
    const body = files.get(new URL(request.url, base).pathname);
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return { server, url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString() };
};

let catalog, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the worktree server with pnpm -C autobyteus-server-ts build first');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-required-extensions-probe-'));
  const holdFile = path.join(ownedRoot, 'hold-install');
  catalog = await startCatalog(holdFile);
  const dataRoot = path.join(ownedRoot, 'server-data');
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  for (const folder of ['logs', 'memory', 'temp_workspace', 'home']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');
  const backendEnv = {
    ...process.env, APP_ENV: 'development', HOME: path.join(dataRoot, 'home'),
    AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem,
    // The fixture's team runs on Antigravity CLI: the suites' stand-in makes it available, so only the extensions are missing.
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), AGY_FAKE_CASE: 'linked_skills',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };

  // The applications: the configuration fixture, once requiring two extensions and once requiring none.
  const packageFor = async (applicationId, name, extra) => {
    const built = buildConfigurationProbePackage({ destination: path.join(ownedRoot, `package-${applicationId}`), applicationId });
    const manifest = JSON.parse(await fs.readFile(built.manifestPath, 'utf8'));
    await fs.writeFile(built.manifestPath, JSON.stringify({ ...manifest, name, ...extra }, null, 2));
    return built.packageRoot;
  };
  const requiringPackage = await packageFor('requires-engine', 'Requires Engine', { requiredExtensions: ['computer-engine', 'elsewhere-thing'] });
  const plainPackage = await packageFor('plain-probe', 'Plain Probe', {});
  const newerPackage = await packageFor('requires-newer', 'Requires Newer', { requiredExtensions: ['newer-thing'] });

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw final(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok);
  });
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  for (const source of [requiringPackage, plainPackage, newerPackage]) {
    await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source } });
  }
  const applications = (await graphql('{ listApplications { id localApplicationId } }')).listApplications;
  const requiringId = applications.find(item => item.localApplicationId === 'requires-engine').id;
  const plainId = applications.find(item => item.localApplicationId === 'plain-probe').id;
  const newerId = applications.find(item => item.localApplicationId === 'requires-newer').id;
  const engine = async () => (await graphql('{ extensions { extensions { id state enabled ready failureMessage } } }')).extensions.extensions.find(item => item.id === 'computer-engine');
  const engineReady = () => waitFor('the engine stand-in ready', async () => {
    const item = await engine();
    if (item.state === 'failed') throw final(`install failed: ${item.failureMessage}`);
    return item.state === 'installed' && item.enabled && item.ready;
  });

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, {
    ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
    AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl,
  }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend readiness', async () => {
    if (exited(frontend)) throw final(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok);
  });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const nodes = [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: backendUrl, nodeType: 'embedded', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  // Another node, as this desktop lists it (the same test node behind it: only the window's words and links depend on it).
  const SECOND_NODE = { ...nodes[0], id: 'second-node', name: 'Second Node', nodeType: 'remote' };
  /** A desktop window of this computer's node, or `secondNode`'s. `expectErrors`: what a case provokes is collected apart. */
  const openWindow = async ({ mode = 'en', expectErrors = false, secondNode = false } = {}) => {
    const context = await browser.newContext({ viewport: VIEWPORT, locale: mode === 'en' ? 'en-US' : mode });
    await attachToBrowserContext(context);
    await context.addInitScript(({ mode, nodes, backendUrl, entryId }) => {
      if (window !== window.top) return;
      localStorage.setItem('autobyteus.localization.preference-mode', mode);
      const shell = {
        getNodeRegistrySnapshot: async () => ({ version: 1, nodes }),
        getWindowContext: async () => ({ windowId: 1, entryId, nodeSharesThisComputer: entryId === 'embedded-local' }),
        checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: backendUrl, urls: {} }),
        getNodeAccessStates: async () => ({ [entryId]: 'connected' }),
        getAppLocale: async () => mode,
        // No updater in the stand-in: without this the window raises update error toasts over the page.
        getAppUpdateState: async () => ({ status: 'disabled', currentVersion: '0.0.0', message: '', checkedAt: null }),
      };
      window.electronAPI = new Proxy(shell, {
        get: (target, key) => (key in target ? target[key] : (String(key).startsWith('on') ? () => () => undefined : async () => undefined)),
      });
    }, { mode, nodes: secondNode ? [...nodes, SECOND_NODE] : nodes, backendUrl, entryId: secondNode ? SECOND_NODE.id : 'embedded-local' });
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);
    const errors = expectErrors ? evidence.expectedBrowserErrors : evidence.browserErrors;
    page.on('pageerror', error => errors.push(redactCredentials(`pageerror: ${error.message}`)));
    page.on('console', message => { if (message.type() === 'error') errors.push(redactCredentials(`console: ${message.text().slice(0, 300)}`)); });
    return { context, page };
  };

  const test = id => `[data-testid="${id}"]`;
  const goto = (page, route) => page.goto(`${frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const applicationRoute = id => `/applications/${encodeURIComponent(id)}`;
  const statusAnswered = (page, id) => page.waitForResponse(response => response.url().endsWith(`/rest/applications/${encodeURIComponent(id)}/required-extensions`), { timeout: timeoutMs });
  const noticeBox = page => page.locator(test('application-required-extensions-notice')).filter({ visible: true }).first();
  /** The notice as one snapshot: it re-renders while a case reads it. `null` when none is shown. */
  const readNotice = page => page.evaluate(() => {
    const box = [...document.querySelectorAll('[data-testid="application-required-extensions-notice"]')].find(element => element.checkVisibility());
    if (!box) return null;
    const words = element => element.innerText.replace(/\s+/g, ' ').trim();
    const all = id => [...box.querySelectorAll(`[data-testid="${id}"]`)];
    return {
      title: words(all('application-required-extensions-title')[0]),
      lines: all('application-required-extensions-line').map(words),
      links: [...box.querySelectorAll('a')].map(link => link.getAttribute('href')),
      effect: words(all('application-required-extensions-effect')[0]),
      checkAgain: all('application-required-extensions-check-again').length,
    };
  });
  const waitNotice = (page, description, accept = () => true) => waitFor(description, async () => {
    const notice = await readNotice(page);
    return notice && accept(notice) ? notice : null;
  });
  const checkAgain = page => noticeBox(page).locator(test('application-required-extensions-check-again'));
  const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`), animations: 'disabled' });
  /** Where the Computer Engine card (and its Shared folders) sit in the window, and how far the page is scrolled. */
  const places = page => page.evaluate(() => {
    const card = document.getElementById('extension-title-computer-engine')?.closest('section');
    if (!card) return null;
    let scroller = card.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    const top = element => (element ? Math.round(element.getBoundingClientRect().top) : null);
    return {
      cardTop: top(card), cardBottom: card ? Math.round(card.getBoundingClientRect().bottom) : null,
      sharedFoldersTop: top(document.getElementById('shared-folders')),
      viewport: window.innerHeight, scrolled: Math.round(scroller ? scroller.scrollTop : window.scrollY),
    };
  });
  /** The whole card: near the end of the list the page cannot scroll it to the top. */
  const cardInView = at => at.cardTop >= 0 && at.cardBottom <= VIEWPORT.height;
  const headingInView = top => top !== null && top >= 0 && top < VIEWPORT.height / 2;
  /** Back from Settings the way a user goes: Back, Applications, Settings in the card menu. */
  const backToApplication = async (page) => {
    await page.getByRole('button', { name: /^Back/ }).first().click();
    await page.getByRole('button', { name: 'Applications', exact: true }).or(page.getByRole('link', { name: 'Applications', exact: true })).first().click();
    const card = page.locator(test('application-card')).filter({ hasText: 'Requires Engine' }).first();
    await card.locator(test('application-card-menu-button')).click();
    await page.locator(test('application-card-settings')).click();
  };
  const openSettings = async (page) => {
    await page.locator(test('application-controls-menu-button-row')).click();
    await page.getByRole('menuitem', { name: 'Settings' }).click();
    await page.locator(test('application-configure-panel')).waitFor();
  };

  // A cold dev server re-optimizes dependencies on first visits and reloads the page: warm every route first.
  const warm = await openWindow({ expectErrors: true });
  for (let round = 0; round < 2; round += 1) {
    for (const route of ['/applications', applicationRoute(requiringId), '/settings?section=extensions', '/workspace', '/applications']) {
      await warm.page.goto(`${frontendUrl}${route}`, { waitUntil: 'load', timeout: timeoutMs });
      await warm.page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
    }
  }
  await warm.context.close();
  evidence.expectedBrowserErrors.length = 0;

  // a. the configuration page before entry
  const { page } = await openWindow();
  await goto(page, applicationRoute(requiringId));
  const first = await waitNotice(page, 'the notice');
  same(first.title, 'Requires Engine needs Computer Engine and Elsewhere Thing', 'title');
  same(first.lines, [
    'Computer Engine isn\'t installed on this computer. Install it in Settings → Extensions',
    'Elsewhere Thing isn\'t available on this computer.',
  ], 'lines');
  same(first.links, ['/settings?section=extensions&extension=computer-engine'], 'only what can be fixed has a link');
  same(first.effect, 'You can still use the rest of Requires Engine.', 'effect');
  assert(first.checkAgain === 1, 'Check again is offered');
  await waitFor('Open enabled', () => page.locator(test('application-page-enter')).isEnabled());
  await shot(page, 'API-10-a-page-not-installed');
  const chinese = await openWindow({ mode: 'zh-CN' });
  await goto(chinese.page, applicationRoute(requiringId));
  const translated = await waitNotice(chinese.page, 'the Chinese notice');
  assert(translated.title.includes('电脑引擎') && translated.lines.length === 2 && !/isn't|Install/.test(translated.lines.join('')), `Chinese words: ${JSON.stringify(translated)}`);
  await shot(chinese.page, 'API-10-a-page-not-installed-zh');
  const plainAnswer = statusAnswered(page, plainId);
  await goto(page, applicationRoute(plainId));
  same((await (await plainAnswer).json()).requiredExtensions, [], 'an application without the key');
  await page.locator(test('application-configuration-section')).waitFor();
  assert(await page.locator(test('application-required-extensions-notice')).count() === 0, 'no notice without the key');
  evidence.cases['API-10a'] = { result: 'Pass', english: first, chinese: translated, plainApplicationNotices: 0 };

  // b. the card is below the first screen; the notice's link brings it into view
  await goto(page, '/settings?section=extensions');
  await page.locator('#extension-title-computer-engine').waitFor();
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
  const withoutLink = await places(page);
  assert(withoutLink.cardTop > VIEWPORT.height && withoutLink.scrolled === 0, `the card starts below the first screen: ${JSON.stringify(withoutLink)}`);
  await goto(page, applicationRoute(requiringId));
  await waitNotice(page, 'the notice again');
  await noticeBox(page).locator('a').first().click();
  await page.waitForURL(url => url.searchParams.get('extension') === 'computer-engine');
  const afterLink = await waitFor('the card in view', async () => { const at = await places(page); return at && cardInView(at) && at.scrolled > 0 ? at : null; }, 30_000);
  await page.locator(test('extension-install-computer-engine')).waitFor({ state: 'visible' });
  await shot(page, 'API-10-b-settings-card-in-view');
  evidence.cases['API-10b'] = { result: 'Pass', withoutLink, afterLink };

  // c. install, look at the application while it installs, then Check again
  await fs.writeFile(holdFile, 'hold');
  await page.locator(test('extension-install-computer-engine')).click();
  await waitFor('installing', async () => (await engine()).state === 'installing');
  // The page polls while it installs; a poll must not scroll a user who has moved away from the card.
  await page.evaluate(() => {
    let scroller = document.getElementById('extension-title-computer-engine').closest('section').parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    if (scroller) scroller.scrollTop = 0; else window.scrollTo(0, 0);
  });
  for (let poll = 0; poll < 2; poll += 1) {
    await page.waitForResponse(response => response.url().endsWith('/graphql') && (response.request().postData() ?? '').includes('extensions'), { timeout: timeoutMs });
  }
  const afterPolls = await places(page);
  assert(afterPolls.scrolled === 0, `a poll moved the page: ${JSON.stringify(afterPolls)}`);
  await backToApplication(page);
  const installing = await waitNotice(page, 'the not-ready line', notice => notice.lines.length === 2);
  same(installing.lines[0], 'Computer Engine isn\'t ready yet. See it in Settings → Extensions', 'while installing');
  await shot(page, 'API-10-c-installing');
  await page.fill('#application-configuration-greeting', 'unsaved words');
  await fs.rm(holdFile);
  await engineReady();
  await checkAgain(page).click();
  const installed = await waitNotice(page, 'only the unavailable line', notice => notice.lines.length === 1);
  same(installed.title, 'Requires Engine needs Elsewhere Thing', 'title after install');
  assert(installed.checkAgain === 0 && installed.links.length === 0, `nothing left to do or check: ${JSON.stringify(installed)}`);
  same(await page.inputValue('#application-configuration-greeting'), 'unsaved words', 'the unsaved setting after Check again');
  await shot(page, 'API-10-c-after-check-again');
  evidence.cases['API-10c'] = { result: 'Pass', afterPolls, installing, installed, unsavedSettingKept: true };

  // d. turned off: the Settings panel of the entered application
  await graphql('mutation { setExtensionEnabled(id: "computer-engine", enabled: false) { id } }');
  const panelWindow = await openWindow({ expectErrors: false });
  const panelPage = panelWindow.page;
  await goto(panelPage, applicationRoute(requiringId));
  await waitNotice(panelPage, 'the off line on the page', notice => /turned off/.test(notice.lines[0]));
  await panelPage.locator(test('application-page-enter')).click();
  await openSettings(panelPage);
  const off = await waitNotice(panelPage, 'the panel notice', notice => /turned off/.test(notice.lines[0]));
  same(off.lines[0], 'Computer Engine is turned off. Turn it on in Settings → Extensions', 'turned off');
  same(await panelPage.locator(`${test('application-launch-setup-panel')} > *`).first().getAttribute('data-testid'), 'application-required-extensions-notice', 'the notice comes first in the panel');
  // Nothing is blocked: the panel's own settings load beneath the notice.
  await panelPage.locator(`${test('application-launch-setup-panel')} ${test('application-launch-setup-slot')}`).first().waitFor({ state: 'visible' });
  await shot(panelPage, 'API-10-d-panel-turned-off');
  const answered = statusAnswered(panelPage, requiringId);
  await checkAgain(panelPage).focus();
  await panelPage.keyboard.press('Enter');
  await answered;
  await waitFor('Check again enabled', () => checkAgain(panelPage).isEnabled());
  await waitFor('the focus back on Check again', async () => (await panelPage.evaluate(() => document.activeElement?.getAttribute('data-testid'))) === 'application-required-extensions-check-again', 10_000);
  // A Check again that cannot reach the node. The failed request is this case's own doing.
  const errorsBefore = evidence.browserErrors.length;
  await panelPage.route('**/required-extensions', route => route.abort());
  await checkAgain(panelPage).click();
  await noticeBox(panelPage).locator(test('application-required-extensions-check-failed')).waitFor();
  const kept = await readNotice(panelPage);
  same(kept.lines, off.lines, 'a failed Check again keeps the notice');
  await panelPage.unroute('**/required-extensions');
  evidence.expectedBrowserErrors.push(...evidence.browserErrors.splice(errorsBefore));
  await checkAgain(panelPage).focus();
  await panelPage.keyboard.press('Escape');
  await panelPage.locator(test('application-configure-panel')).waitFor({ state: 'detached', timeout: 30_000 });
  evidence.cases['API-10d'] = { result: 'Pass', off, focusStaysOnCheckAgain: true, failedCheckKeepsNotice: true, escClosesPanel: true };

  // e. the panel's link to the installed card; turned on there, nothing is left to do for it
  await openSettings(panelPage);
  await waitNotice(panelPage, 'the panel notice again');
  await noticeBox(panelPage).locator('a').first().click();
  await panelPage.waitForURL(url => url.searchParams.get('extension') === 'computer-engine');
  const offCard = await waitFor('the turned-off card in view', async () => { const at = await places(panelPage); return at && cardInView(at) ? at : null; }, 30_000);
  assert(offCard.sharedFoldersTop === null, `no Shared folders while off: ${JSON.stringify(offCard)}`);
  await shot(panelPage, 'API-10-e-turned-off-card-in-view');
  await panelPage.locator(test('extension-switch-computer-engine')).click();
  await engineReady();
  await backToApplication(panelPage);
  const done = await waitNotice(panelPage, 'the last line', notice => notice.lines.length === 1);
  same(done.title, 'Requires Engine needs Elsewhere Thing', 'title once the engine is on again');
  // A link that names the Computer Engine while it is on means its Shared folders (an existing kind of link).
  await goto(panelPage, '/settings?section=extensions&extension=computer-engine');
  const shared = await waitFor('Shared folders in view', async () => { const at = await places(panelPage); return at && headingInView(at.sharedFoldersTop) ? at : null; }, 30_000);
  await shot(panelPage, 'API-10-e-shared-folders-in-view');
  evidence.cases['API-10e'] = { result: 'Pass', offCard, after: done, sharedFolders: shared };

  // f. the status cannot be read
  const blind = await openWindow({ expectErrors: true });
  await blind.context.route('**/required-extensions', route => route.abort());
  const failed = blind.page.waitForEvent('requestfailed', request => request.url().endsWith('/required-extensions'));
  await goto(blind.page, applicationRoute(requiringId));
  await failed;
  await blind.page.locator(test('application-configuration-section')).waitFor();
  await waitFor('Open enabled without the status', () => blind.page.locator(test('application-page-enter')).isEnabled());
  assert(await blind.page.locator(test('application-required-extensions-notice')).count() === 0, 'no notice when the status cannot be read');
  assert(await blind.page.getByRole('alert').filter({ visible: true }).count() === 0, 'no error box when the status cannot be read');
  await shot(blind.page, 'API-10-f-status-unreadable');
  evidence.cases['API-10f'] = { result: 'Pass', notices: 0, alerts: 0, enterEnabled: true };

  // g. too old for an extension, and another node's window
  const current = await openWindow();
  await goto(current.page, applicationRoute(newerId));
  const tooOld = await waitNotice(current.page, 'the newer-version notice');
  same(tooOld.title, 'Requires Newer needs Newer Thing', 'title');
  same(tooOld.lines, ['Newer Thing needs a newer AutoByteus. Update AutoByteus'], 'needs a newer AutoByteus');
  same(tooOld.links, ['/settings?section=updates'], 'this computer updates itself');
  await waitFor('Open enabled although this AutoByteus is too old for the extension', () => current.page.locator(test('application-page-enter')).isEnabled());
  await shot(current.page, 'API-10-g-needs-newer');
  await noticeBox(current.page).locator('a').first().click();
  await current.page.waitForURL(url => url.searchParams.get('section') === 'updates');
  await graphql('mutation { setExtensionEnabled(id: "computer-engine", enabled: false) { id } }');
  const other = await openWindow({ secondNode: true });
  await goto(other.page, applicationRoute(requiringId));
  const named = await waitNotice(other.page, 'the other node notice', notice => /Second Node/.test(notice.lines[0]));
  same(named.lines, [
    'Computer Engine is turned off on Second Node. Turn it on in Settings → Extensions',
    "Elsewhere Thing isn't available on Second Node.",
  ], 'the node is named');
  same(named.links, ['/settings?section=extensions&extension=computer-engine'], 'links as on this computer');
  await waitFor('Open enabled on the other node', () => other.page.locator(test('application-page-enter')).isEnabled());
  await shot(other.page, 'API-10-g-second-node');
  await goto(other.page, applicationRoute(newerId));
  const tooOldThere = await waitNotice(other.page, 'the newer-version notice of the other node', notice => /Second Node/.test(notice.lines[0]));
  same(tooOldThere.lines, ['Newer Thing needs a newer AutoByteus on Second Node. Update AutoByteus'], 'needs a newer AutoByteus there');
  same(tooOldThere.links, ['/nodes'], 'another node is updated from Nodes');
  evidence.cases['API-10g'] = { result: 'Pass', tooOld, named, tooOldThere };

  evidence.browserErrors = [...new Set(evidence.browserErrors)];
  assert(evidence.browserErrors.length === 0, `browser errors: ${evidence.browserErrors.join(' | ')}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = redactCredentials(error?.stack || String(error));
  process.stderr.write(`${evidence.error}\n`);
  if (browser) {
    let index = 0;
    for (const context of browser.contexts()) {
      for (const open of context.pages()) await open.screenshot({ path: path.join(outputDir, `failure-${index++}.png`) }).catch(() => undefined);
    }
  }
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (catalog) await new Promise(resolve => { catalog.server.closeAllConnections(); catalog.server.close(resolve); });
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
