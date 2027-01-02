#!/usr/bin/env node
// The Applications page on a real node (autobyteus-774; AC-001..AC-010): a probe-owned node started as the desktop's own
// node, with the retired `ENABLE_APPLICATIONS=false` line in its data folder's `.env`; a signed application list and real
// package files served by a loopback HTTPS publisher (a self-signed certificate the node trusts through
// NODE_EXTRA_CA_CERTS); a Nuxt dev server and headless Chrome. The journey the owner takes, one case each:
//   P01 start: the `.env` line is gone, writing it is refused, no application process, no list fetch (AC-008, AC-010);
//   P02 Applications in the navigation; the page as owner: Available from the list, one list fetch (AC-001, AC-010);
//       an entry that needs a newer AutoByteus has no Install;
//   P03 Install from the list: Installed, Open goes into the ready app; Info (AC-002);
//       a second owner window follows the change without a reload (autobyteus-1083, AC-014, AC-016);
//   P04 Update to x: the new version, saved configuration kept; a failed update keeps the version and says so (AC-003);
//   P05 the list without the installed version: needs a newer AutoByteus, then no longer in the list (AC-003);
//   P06 the list cannot be reached / is not verified: banners, Try again, installed cards still open (AC-001);
//   P07 Remove… asks first (Cancel focused, Escape cancels), then the app leaves and its data folder stays (AC-004);
//   P08 a file by its path (autobyteus-940): one field, no file button and no Browse…; the warning, Cancel, Install; the
//       same app again → Replace; the Replace question of an app that runs says that replacing stops it (en, zh-CN) and
//       replacing leaves it stopped (autobyteus-87); a refused file shows the reason and keeps the path;
//   P09 a folder by its path: a missing path shows the reason, Install, Reload in ⋯, Remove says the folder is not changed;
//   P10 Settings: no Applications section, `?section=applications` opens the default section, Basics has
//       Show application runs and it switches (AC-009);
//   P11 a phone's credential in a browser: the installed apps open, the owner note, no owner controls (AC-007);
//   P12 a desktop window bound to a node that needs connecting: the owner note names the node and the window sends
//       no owner request (AC-007; design DS-001);
//   P13 zh-CN: the page and the install dialog read in Chinese with no raw message keys;
//   P14 a restart with `ENABLE_APPLICATIONS=true` in `.env`: the line is removed, the page still opens (AC-008);
//   P15 a folder app that can no longer be used after Reload: its open page names it and says why (the detail for the
//       owner only), and shows the app again after the repair and Reinstall (autobyteus-1083, AC-015).
// A built-in application still offers Settings (1083 AC-016): the node ships none, so ApplicationCard.spec covers it.
//
// Environment (TESTING.md Rule 2, QR-003): every child gets only PATH, TMPDIR, LANG, USER, LOGNAME, SHELL, a probe-owned
// HOME and the variables the probe names; nothing the user's AutoByteus set. Its own data folder, ports and temporary
// folder, removed at the end. Values are dummy only; credentials never go to evidence.
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree); `openssl` and Chrome.
// Run: `pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<new folder> [--browser-executable=<chrome>]`.
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareOutputDir, probeOutputDir } from '../fixtures/probe-output-dir.mjs';
import { waitForDevServerReady } from '../fixtures/dev-server-ready.mjs';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, redactCredentials, withNodeCredential } from '../fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const { create } = createRequire(path.join(serverDir, 'package.json'))('tar');
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'application-listing', arg('output-dir')));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));

const LISTED = { id: 'listed-probe', listingId: 'acme/listed-probe', name: 'Listed Probe' };
const FILED = { id: 'file-probe', name: 'File Probe' };
const FOLDER = { id: 'folder-probe', name: 'Folder Probe' };
const FUTURE = { listingId: 'acme/future-app', name: 'Future App' };
const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const BASE_FIELDS = [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello' }];
const V11_FIELDS = [...BASE_FIELDS, { key: 'closing', label: 'Closing line', kind: 'text', default: 'bye' }];
// The refusals the probe provokes over HTTP (an owner read from a phone's credential). The node's refusals of an install
// by path are GraphQL answers, which the browser does not report.
/** A cold `nuxt dev` may re-optimize its dependencies on the first page and fail that load ("504 Outdated Optimize Dep");
 * it is ready after a reload. The probe loads `/` until the main navigation shows; errors of that kind while it
 * warms up are kept in `evidence.devServerWarmup`, not counted as browser errors (as projects-left-navigation-probe does). */
const DEV_WARMUP_NOISE = /Outdated Optimize Dep|Failed to fetch dynamically imported module|error caught during app initialization/;
let warming = false;
const PROVOKED_REFUSAL = /^console\[P11\][^:]*: Failed to load resource: the server responded with a status of (400|401|403|404|409|422)/;
/** P14 restarts the node on purpose: the open window's sockets are refused until it is back. */
const RESTART_SOCKETS = /^console\[P14\][^:]*: WebSocket connection to 'ws:\/\/127\.0\.0\.1:\d+\/ws\/[a-z/-]+' failed: Error in connection establishment: net::ERR_CONNECTION_REFUSED$/;
const OWNER_READS = /\b(applicationListing|applicationPackages|installApplicationFromListing|importApplicationPackage|GetApplicationListing|GetApplicationPackages)\b/;

const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  browserExecutable: executablePath || 'none', environment: {}, cases: {}, browserErrors: [], devServerWarmup: [], productFindings: [], cleanup: {}, error: null,
};
const assert = (condition, message, detail) => {
  if (!condition) throw new Error(`${message}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`);
};
let phase = 'setup';
const kase = async (id, title, fn) => {
  phase = id;
  const started = Date.now();
  evidence.cases[id] = { title, result: 'Started' };
  const facts = await fn();
  evidence.cases[id] = { title, result: 'Pass', ms: Date.now() - started, ...(facts ?? {}) };
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  return child;
};
const stop = async child => {
  if (!child) return 'not-started';
  const signal = name => { try { process.kill(-child.pid, name); } catch { child.kill(name); } };
  if (!exited(child)) { signal('SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]); }
  if (!exited(child)) { signal('SIGKILL'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
/** The environment of every child: an allowlist, never the probe's own environment (QR-003). */
const ALLOWED_INHERITED = ['PATH', 'TMPDIR', 'LANG', 'USER', 'LOGNAME', 'SHELL'];
const childEnv = (home, extra) => ({
  ...Object.fromEntries(ALLOWED_INHERITED.filter(key => process.env[key]).map(key => [key, process.env[key]])),
  HOME: home, ...extra,
});
const describeEnv = env => Object.keys(env).sort();

/** A package of a fixture application named `name` (`applications/<id>/…`), also packed as one `.tar.gz`. */
const buildPackage = async (ownedRoot, label, { id, name, fields }) => {
  const packageRoot = path.join(ownedRoot, `pkg-${label}`);
  const { manifestPath } = buildConfigurationProbePackage({ destination: packageRoot, applicationId: id, fields });
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  await fs.writeFile(manifestPath, `${JSON.stringify({ ...manifest, name }, null, 2)}\n`);
  const archive = path.join(ownedRoot, `${label}.tar.gz`);
  await create({ gzip: true, file: archive, cwd: packageRoot, portable: true }, ['applications']);
  return { archive, bytes: await fs.readFile(archive), packageRoot };
};

let ownedRoot, backend, frontend, browser, publisherServer;
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the worktree server with pnpm -C autobyteus-server-ts build first');
  assert(executablePath, 'No Chrome found: pass --browser-executable');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-app-page-probe-')));
  const home = path.join(ownedRoot, 'home');
  const dataRoot = path.join(ownedRoot, 'server-data');
  await fs.mkdir(home);
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };

  // The publisher: HTTPS on loopback with a self-signed certificate; a list signed with the probe's own key.
  const tls = path.join(ownedRoot, 'tls');
  await fs.mkdir(tls);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
    '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });
  const keys = generateKeyPairSync('ed25519');
  const files = new Map();
  const listFetches = [];
  let reachable = true;
  publisherServer = https.createServer({ key: readFileSync(path.join(tls, 'key.pem')), cert: readFileSync(path.join(tls, 'cert.pem')) }, (request, response) => {
    if (request.url === '/applications-listing.json') listFetches.push({ at: new Date().toISOString(), phase });
    const body = reachable ? files.get(request.url) : undefined;
    if (!body) { response.writeHead(reachable ? 404 : 503).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise(resolve => publisherServer.listen(0, '127.0.0.1', resolve));
  const publisherUrl = `https://127.0.0.1:${publisherServer.address().port}`;
  const entry = (bytes, version, extra = {}) => {
    const name = `${(extra.id ?? LISTED.listingId).replace('/', '-')}-${version}.tar.gz`;
    files.set(`/${name}`, bytes);
    return { id: LISTED.listingId, name: LISTED.name, description: 'Takes a text and a secret, and answers with them.', publisher: 'Acme Labs', version, icon: ICON, requires: {}, packageUrl: `${publisherUrl}/${name}`, sha256: sha256(bytes), ...extra };
  };
  const publishList = (entries, signWith = keys.privateKey) => {
    const bytes = Buffer.from(JSON.stringify({ applications: entries }));
    files.set('/applications-listing.json', bytes);
    files.set('/applications-listing.json.sig', Buffer.from(sign(null, bytes, signWith).toString('base64')));
  };
  const v10 = await buildPackage(ownedRoot, 'listed-v10', { ...LISTED, fields: BASE_FIELDS });
  const v11 = await buildPackage(ownedRoot, 'listed-v11', { ...LISTED, fields: V11_FIELDS });
  const fileV1 = await buildPackage(ownedRoot, 'file-v1', { ...FILED, fields: BASE_FIELDS });
  const fileV2 = await buildPackage(ownedRoot, 'file-v2', { ...FILED, fields: V11_FIELDS });
  const folder = await buildPackage(ownedRoot, 'folder', { ...FOLDER, fields: BASE_FIELDS });
  const future = () => entry(v10.bytes, '2.0.0', { id: FUTURE.listingId, name: FUTURE.name, requires: { manifestVersion: '99' } });
  publishList([entry(v10.bytes, '1.0.0'), future()]);

  // The node: the desktop's own node, with the retired Applications line in its `.env` (AC-008).
  const envFile = path.join(dataRoot, '.env');
  for (const folderName of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folderName), { recursive: true });
  await fs.writeFile(envFile, ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`, 'ENABLE_APPLICATIONS=false'].join('\n') + '\n');
  const backendEnv = childEnv(home, {
    APP_ENV: 'development',
    AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'),
    OLLAMA_HOSTS: 'http://127.0.0.1:9',
    LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  });
  evidence.environment.backend = { keys: describeEnv(withNodeCredential(backendEnv)), home, dataRoot, note: 'allowlist + named; the launch owner credential is the probe\'s own' };
  const startBackend = async () => {
    backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
      serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
    await waitFor('backend health', async () => {
      if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
      return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
    });
  };
  await startBackend();
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, 'GraphQL failed', body.errors);
    return body.data;
  };
  const installedApps = async () => (await graphql('{ listApplications { id localApplicationId name packageId } }')).listApplications;
  const appOf = async localId => (await installedApps()).find(app => app.localApplicationId === localId) ?? null;
  const childProcesses = () => execFileSync('ps', ['-A', '-o', 'pid=,ppid=,command=']).toString().split('\n')
    .map(line => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
    .filter(match => Number(match[2]) === backend.pid).map(match => redactCredentials(match[3]).slice(0, 200));

  await kase('P01', 'Start: the retired line is removed, writing it is refused, no application process, no list fetch (AC-008, AC-010)', async () => {
    await sleep(5000); // the node settles; nothing may fetch the list or start an application in this time
    const envText = await fs.readFile(envFile, 'utf8');
    assert(!/ENABLE_APPLICATIONS/.test(envText), 'the .env line is removed at start', envText);
    const write = (await graphql('mutation { updateServerSetting(key: "ENABLE_APPLICATIONS", value: "true") }')).updateServerSetting;
    // The node's retired-setting rule throws "has been retired and cannot be set" (`app-config.ts`); the settings
    // mutation answers it with its generic refusal.
    assert(/REJECTED|retired/i.test(write) && !/updated successfully/i.test(write), 'writing the retired setting is refused', write);
    const settingKeys = (await graphql('{ getServerSettings { key } }')).getServerSettings.map(item => item.key);
    assert(!settingKeys.includes('ENABLE_APPLICATIONS'), 'the settings do not list it', settingKeys);
    assert(!/ENABLE_APPLICATIONS/.test(await fs.readFile(envFile, 'utf8')), 'the refused write left .env without it');
    const children = childProcesses();
    assert(!children.some(command => /application/i.test(command)), 'no application process at start', children);
    assert(listFetches.length === 0, 'no list fetch at start', listFetches);
    return { envAfterStart: envText.split('\n').filter(Boolean).map(line => line.split('=')[0]), refusedWrite: write, backendChildren: children, listFetches: listFetches.length };
  });

  const frontendEnv = childEnv(home, { NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl, NUXT_TELEMETRY_DISABLED: '1' });
  evidence.environment.frontend = { keys: describeEnv(frontendEnv), home };
  frontend = start(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    frontendEnv, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  await waitForDevServerReady(frontendUrl, { timeoutMs });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  evidence.browserVersion = browser.version();
  const watch = (target, label) => {
    target.on('pageerror', error => evidence.browserErrors.push(`pageerror[${phase}]${label}: ${error.message}`));
    target.on('console', message => {
      if (message.type() !== 'error') return;
      if (warming && DEV_WARMUP_NOISE.test(message.text())) evidence.devServerWarmup.push(`console[${phase}]${label}: ${message.text()}`);
      else evidence.browserErrors.push(`console[${phase}]${label}: ${message.text()}`);
    });
  };
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  watch(page, '');
  const t = id => `[data-testid="${id}"]`;
  const shot = async (name, target = page) => { await target.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true }); };
  const text = async (selector, target = page) => (await target.locator(selector).first().innerText()).replace(/\s+/g, ' ').trim();
  const installedCard = (name, target = page) => target.locator(t('application-card')).filter({ has: target.locator('h3', { hasText: new RegExp(`^${name}$`) }) });
  const availableCard = (listingId, target = page) => target.locator(`${t('application-available-card')}[data-listing-id="${listingId}"]`);
  const openPage = async (target = page) => {
    await target.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await target.locator(`${t('applications-installed')}, ${t('applications-available')}`).first().waitFor({ timeout: timeoutMs });
  };
  const waitForListRead = async (target = page) => target.locator(`${t('application-available-card')}, ${t('applications-listing-offline')}, ${t('applications-listing-unverified')}, ${t('applications-all-installed')}, ${t('applications-listing-empty')}`).first().waitFor({ timeout: timeoutMs });
  // The fixture packages have defaults for every field. Open goes directly into a ready app.
  const expectOpen = async (target, id) => {
    await target.waitForURL(url => url.pathname === '/applications/' + encodeURIComponent(id)
      && url.searchParams.get('view') === 'app', { timeout: timeoutMs });
    await target.locator(t('application-full-mode') + ' iframe').first().waitFor({ timeout: timeoutMs });
  };
  const openMenu = async (card, target = page) => {
    await card.locator(t('application-card-menu-button')).click();
    const menu = target.locator(t('application-card-menu'));
    await menu.waitFor({ timeout: timeoutMs });
    assert(await menu.getByRole('menuitem').first().innerText() === 'Settings', 'Settings comes first');
  };
  const checkReaderMenu = async target => {
    await openMenu(installedCard(FILED.name, target), target);
    const menu = target.locator(t('application-card-menu'));
    assert(await menu.getByRole('menuitem').count() === 1, 'only Settings is offered without owner rights');
    await target.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden', timeout: timeoutMs });
  };
  const markOf = card => card.locator(t('application-card-mark')).innerText().catch(() => '');

  const warmUp = async (target = page) => {
    warming = true;
    try {
      for (let attempt = 1; attempt <= 4; attempt += 1) {
        if (attempt === 1) await target.goto(`${frontendUrl}/`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
        else await target.reload({ waitUntil: 'domcontentloaded', timeout: timeoutMs });
        const ready = await target.locator('[data-test="app-left-panel-primary-nav"]:visible, [data-test="workspace-left-navigation-strip"]:visible').first().waitFor({ timeout: 45000 }).then(() => true).catch(() => false);
        evidence.devServerWarmup.push({ phase, attempt, ready });
        if (ready) return;
      }
      throw new Error('the dev server never served the workspace page');
    } finally { warming = false; }
  };

  await kase('P02', 'Applications in the navigation; the page as owner: Available from the list, one list fetch (AC-001, AC-010)', async () => {
    // Warm the dev server on the workspace page, which shows the main navigation (the left panel, or its strip when
    // collapsed) and does not open the Applications page store (no list fetch). Settings has its own layout without it.
    await warmUp();
    const nav = page.locator('[data-test="app-left-panel-primary-nav"]').getByRole('button', { name: 'Applications', exact: true })
      .or(page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="applications"]'));
    await nav.first().waitFor({ timeout: timeoutMs });
    assert(listFetches.length === 0, 'opening another page fetched no list', listFetches);
    await nav.first().click();
    await page.waitForURL('**/applications', { timeout: timeoutMs });
    await page.locator(t('applications-available')).waitFor({ timeout: timeoutMs });
    await availableCard(LISTED.listingId).waitFor({ timeout: timeoutMs });
    assert(await page.locator(t('applications-nothing-installed')).count() === 0, 'with something to install, the Installed section waits for an install');
    const meta = await text(t('application-available-meta'), availableCard(LISTED.listingId));
    assert(/1\.0\.0/.test(meta) && /Acme Labs/.test(meta), 'the Available card shows version and publisher', meta);
    const futureCard = availableCard(FUTURE.listingId);
    assert(await futureCard.locator(t('application-available-needs-newer')).isVisible(), 'an entry that needs a newer AutoByteus says so');
    assert(await futureCard.locator(t('application-available-install')).count() === 0, 'and has no Install');
    assert(await page.locator(t('applications-install-your-own')).isVisible(), 'Install from file or folder is in the toolbar');
    await sleep(1500);
    assert(listFetches.length === 1, 'one list fetch when the owner opens the page', listFetches);
    await shot('P02-page-available');
    return { meta, listFetchesAfterOpen: listFetches.length };
  });

  let listedId;
  await kase('P03', 'Install from the list: Installed, Open goes into the ready app; Info (AC-002)', async () => {
    const observer = await context.newPage();
    watch(observer, '(second owner)');
    await openPage(observer);
    const offer = availableCard(LISTED.listingId, observer);
    await offer.waitFor({ timeout: timeoutMs });
    await availableCard(LISTED.listingId).locator(t('application-available-install')).click();
    const card = installedCard(LISTED.name);
    await card.waitFor({ timeout: timeoutMs });
    // The catalog alone can show a card. Its version, menu and the offer also depend on
    // the owner lists. Check the passive window before interacting with it.
    const otherCard = installedCard(LISTED.name, observer);
    await offer.waitFor({ state: 'detached', timeout: 5000 });
    const source = otherCard.locator(t('application-card-source'));
    await source.waitFor({ timeout: 5000 });
    const observedVersion = await source.innerText();
    assert(observedVersion.includes('1.0.0'), 'second window shows the installed version', observedVersion);
    await openMenu(otherCard, observer);
    assert(await observer.locator(t('application-card-remove')).isVisible(), 'second owner can remove the app');
    await observer.close();
    await waitFor('Installed mark', async () => (await markOf(card)).includes('Installed'));
    assert(await availableCard(LISTED.listingId).count() === 0, 'the card left Available');
    assert((await text(t('application-card-source'), card)).includes('1.0.0'), 'the installed card shows the version');
    listedId = (await appOf(LISTED.id))?.id;
    assert(listedId, 'the node lists the installed application');
    await shot('P03-installed');
    await openMenu(card);
    await page.locator(t('application-card-info')).click();
    await page.locator(t('application-info-dialog')).waitFor({ timeout: timeoutMs });
    const info = await text(t('application-info-rows'));
    assert(/1\.0\.0/.test(info) && /Acme Labs/.test(info), 'Info shows version and publisher', info);
    await shot('P03-info');
    await page.locator(t('application-info-overlay')).click({ position: { x: 5, y: 5 } });
    await page.locator(t('application-info-dialog')).waitFor({ state: 'detached', timeout: timeoutMs });
    await card.locator(t('application-card-open-button')).click();
    await expectOpen(page, listedId);
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);
    await shot('P03-open');
    return { applicationId: listedId, info, observedVersion };
  });

  const save = async (applicationId, changes) => (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/configuration`, {
    method: 'PUT', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ changes }),
  })).status;
  const configuration = async applicationId => {
    const view = await (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/configuration`, { headers: ownerHeaders() })).json();
    return Object.fromEntries(view.fields.map(item => [item.field.key, item.state]));
  };

  await kase('P04', 'Update to x: the new version, saved configuration kept; a failed update keeps the version (AC-003)', async () => {
    assert(await save(listedId, [{ key: 'greeting', action: 'SET_VALUE', value: 'hola' }]) === 200, 'saved a value');
    publishList([entry(v11.bytes, '1.1.0'), future()]);
    await openPage();
    const card = installedCard(LISTED.name);
    await card.locator(t('application-card-update')).waitFor({ timeout: timeoutMs });
    const label = await card.locator(t('application-card-update')).getAttribute('aria-label');
    assert(label === 'Update to 1.1.0', 'Update to x', label);
    await shot('P04-update-available');
    await card.locator(t('application-card-update')).click();
    await waitFor('version 1.1.0', async () => (await text(t('application-card-source'), card)).includes('1.1.0') && await card.locator(t('application-card-update')).count() === 0);
    const states = await configuration(listedId);
    assert(states.greeting?.value === 'hola' && 'closing' in states, 'configuration kept and the new field present', states);
    assert((await appOf(LISTED.id))?.id === listedId, 'the application keeps its identity');
    await shot('P04-updated');

    publishList([{ ...entry(v11.bytes, '1.2.0'), sha256: '0'.repeat(64) }, future()]);
    await page.locator(t('applications-refresh')).click();
    await card.locator(t('application-card-update')).waitFor({ timeout: timeoutMs });
    await card.locator(t('application-card-update')).click();
    await card.locator(t('application-card-failed')).waitFor({ timeout: timeoutMs });
    const failure = await text(t('application-card-failed'), card);
    assert(/Version 1\.1\.0 is still installed\./.test(failure), 'the still-installed line', failure);
    assert((await text(t('application-card-source'), card)).includes('1.1.0'), 'the installed version is kept');
    await shot('P04-failed-update');
    return { kept: states.greeting.value, failure };
  });

  await kase('P05', 'The list without the installed version: needs a newer AutoByteus, then no longer in the list (AC-003)', async () => {
    publishList([{ ...entry(v11.bytes, '2.0.0'), requires: { manifestVersion: '99' } }, future()]);
    await openPage();
    const card = installedCard(LISTED.name);
    await card.locator(t('application-card-update-needs-newer')).waitFor({ timeout: timeoutMs });
    const needsNewer = await text(t('application-card-update-needs-newer'), card);
    assert(needsNewer === 'Version 2.0.0 needs a newer AutoByteus.', 'update needs newer', needsNewer);
    assert(await card.locator(t('application-card-update')).count() === 0, 'no Update for it');
    await shot('P05-update-needs-newer');
    publishList([future()]);
    await page.locator(t('applications-refresh')).click();
    await card.locator(t('application-card-not-listed')).waitFor({ timeout: timeoutMs });
    const notListed = await text(t('application-card-not-listed'), card);
    await shot('P05-not-listed');
    publishList([entry(v11.bytes, '1.1.0'), future()]);
    return { needsNewer, notListed };
  });

  await kase('P06', 'The list cannot be reached / is not verified: banners, Try again, installed cards still open (AC-001)', async () => {
    reachable = false;
    await openPage();
    await page.locator(t('applications-listing-offline')).waitFor({ timeout: timeoutMs });
    const offline = await text(t('applications-listing-offline'));
    assert(/Cannot reach the list of applications/.test(offline), 'offline banner', offline);
    assert(await page.locator(t('application-available-card')).count() === 0, 'no Available cards');
    assert(await installedCard(LISTED.name).isVisible(), 'the installed application stays');
    assert(await page.locator(t('applications-install-your-own')).isVisible(), 'file and folder installs stay');
    await shot('P06-unreachable');
    reachable = true;
    publishList([entry(v11.bytes, '1.2.0'), future()], generateKeyPairSync('ed25519').privateKey);
    await page.locator(t('applications-listing-retry')).click();
    await page.locator(t('applications-listing-unverified')).waitFor({ timeout: timeoutMs });
    const unverified = await text(t('applications-listing-unverified'));
    assert(await installedCard(LISTED.name).locator(t('application-card-update')).count() === 0, 'no Update from an unverified list');
    await shot('P06-unverified');
    await installedCard(LISTED.name).getByRole('button', { name: new RegExp(LISTED.name) }).first().click();
    await expectOpen(page, listedId);
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);
    publishList([entry(v11.bytes, '1.1.0'), future()]);
    return { offline, unverified };
  });

  await kase('P07', 'Remove… asks first, then the app leaves and its data folder stays (AC-004)', async () => {
    const before = await fs.readdir(path.join(dataRoot, 'applications'));
    const dataFolders = before.filter(name => existsSync(path.join(dataRoot, 'applications', name, 'db', 'platform.sqlite')));
    assert(dataFolders.length >= 1, 'the saved configuration made a data folder', before);
    await openPage();
    await waitForListRead();
    const card = installedCard(LISTED.name);
    await openMenu(card);
    await page.locator(t('application-card-remove')).click();
    await page.locator(t('application-remove-dialog')).waitFor({ timeout: timeoutMs });
    const dialog = await text(t('application-remove-dialog'));
    assert(/Remove Listed Probe\?/.test(dialog) && /saved secrets leave this node\. Its data is kept\./.test(dialog), 'the dialog says the data is kept', dialog);
    assert(await page.evaluate(() => document.activeElement?.textContent?.trim()) === 'Cancel', 'focus starts on Cancel');
    await shot('P07-remove-dialog');
    await page.keyboard.press('Escape');
    await page.locator(t('application-remove-dialog')).waitFor({ state: 'detached', timeout: timeoutMs });
    assert(await appOf(LISTED.id), 'Escape removed nothing');
    await openMenu(card);
    await page.locator(t('application-card-remove')).click();
    await page.locator(t('application-remove-confirm')).click();
    await card.waitFor({ state: 'detached', timeout: timeoutMs });
    await availableCard(LISTED.listingId).waitFor({ timeout: timeoutMs });
    assert(!(await appOf(LISTED.id)), 'the application left the node');
    const kept = dataFolders.filter(name => existsSync(path.join(dataRoot, 'applications', name, 'db', 'platform.sqlite')));
    assert(kept.length === dataFolders.length, 'the data folder stays', { dataFolders, kept });
    await shot('P07-removed');
    return { dialog, dataFoldersKept: kept };
  });

  const openInstallDialog = async () => {
    await page.locator(t('applications-install-your-own')).click();
    await page.locator(t('application-install-dialog')).waitFor({ timeout: timeoutMs });
  };

  const installDialog = () => page.locator(t('application-install-dialog'));
  const pathField = () => page.locator(t('application-path-input'));
  const installByPath = async source => {
    await pathField().fill(source);
    await page.locator(t('application-path-install')).click();
  };
  const focused = () => page.evaluate(() => {
    const active = document.activeElement;
    return { tag: active?.tagName ?? null, testid: active?.getAttribute('data-testid') ?? null, insideDialog: Boolean(active?.closest('[data-testid="application-install-dialog"]')) };
  });

  await kase('P08', 'A file by its path: one field; the warning, Cancel, Install, the same app → Replace; a refused file shows the reason', async () => {
    await openPage();
    await openInstallDialog();
    const label = (await installDialog().locator('label').innerText()).trim();
    assert(/^Absolute path on \S/.test(label), 'the field names the node', label);
    assert(await installDialog().locator('input').count() === 1 && await installDialog().locator('input[type="file"]').count() === 0, 'one field and no file input');
    const buttons = (await installDialog().locator('button').allInnerTexts()).map(item => item.trim()).filter(Boolean);
    assert(buttons.length === 1 && buttons[0] === 'Install', 'no file button and no Browse…', buttons);
    await shot('P08-path-field');
    await installByPath(fileV1.archive);
    await page.locator(t('application-file-warning')).waitFor({ timeout: timeoutMs });
    const warning = await text(t('application-file-warning'));
    assert(/Not checked by AutoByteus/.test(warning) && /file-v1\.tar\.gz is not from the list/.test(warning), 'the warning', warning);
    assert(!(await appOf(FILED.id)), 'nothing is installed before the owner agrees');
    const focusAtWarning = await focused();
    assert(focusAtWarning.insideDialog, 'the focus stays in the dialog at the warning', focusAtWarning);
    await shot('P08-file-warning');
    await page.locator(t('application-file-cancel')).click();
    assert(await pathField().inputValue() === fileV1.archive, 'Cancel returns to the field with the path');
    assert(!(await appOf(FILED.id)), 'Cancel installed nothing');
    await page.locator(t('application-path-install')).click();
    await page.locator(t('application-file-install')).click();
    await installDialog().waitFor({ state: 'detached', timeout: timeoutMs });
    const card = installedCard(FILED.name);
    await waitFor('Installed mark', async () => (await markOf(card)).includes('Installed'));
    assert(await text(t('application-card-source'), card) === 'From a file', 'the card says From a file');
    assert(existsSync(fileV1.archive), 'the file stays where it was');
    await shot('P08-file-installed');

    await openInstallDialog();
    await installByPath(fileV2.archive);
    await page.locator(t('application-file-install')).click();
    await page.locator(t('application-file-replace')).waitFor({ timeout: timeoutMs });
    const replace = await text(t('application-file-replace'));
    assert(/Replace File Probe\?/.test(replace) && /Its data and settings are kept\./.test(replace), 'replace confirmation', replace);
    assert(await page.locator(t('application-file-replace-stops')).count() === 0, 'nothing about a stop while it does not run', replace);
    await shot('P08-file-replace');

    // autobyteus-87 (DEC-006): entered while the question is open, the app runs, and the question says replacing stops it.
    const engine = `${backendUrl}/rest/applications/${encodeURIComponent((await appOf(FILED.id)).id)}/backend`;
    const entered = await (await fetch(`${engine}/ensure-ready`, { method: 'POST', headers: ownerHeaders() })).json();
    assert(entered.state === 'ready', 'File Probe runs', entered);
    await page.locator(t('application-file-replace-stops')).waitFor({ timeout: timeoutMs });
    const stops = await text(t('application-file-replace-stops'));
    assert(stops === 'It is running. Replacing it stops it and its agents. It starts again the next time you open it.', 'the stop sentence', stops);
    await shot('P08-file-replace-running');
    await page.setViewportSize({ width: 760, height: 900 });
    await shot('P08-file-replace-running-narrow');
    await page.setViewportSize({ width: 1280, height: 1000 });

    const zhWindow = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'zh-CN', timezoneId: 'UTC' });
    await attachToBrowserContext(zhWindow);
    await zhWindow.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
    const zhAsk = await zhWindow.newPage();
    watch(zhAsk, '(zh-CN replace)');
    await openPage(zhAsk);
    await zhAsk.locator(t('applications-install-your-own')).click();
    await zhAsk.locator(t('application-path-input')).fill(fileV2.archive);
    await zhAsk.locator(t('application-path-install')).click();
    await zhAsk.locator(t('application-file-install')).click();
    await zhAsk.locator(t('application-file-replace-stops')).waitFor({ timeout: timeoutMs });
    const zhStops = await text(t('application-file-replace-stops'), zhAsk);
    assert(zhStops === '它正在运行。替换会停止它和它的智能体。下次打开时它会重新启动。', 'the stop sentence in Chinese', zhStops);
    await shot('P08-file-replace-running-zh-cn', zhAsk);
    await zhWindow.close();

    await page.locator(t('application-file-replace-confirm')).click();
    await installDialog().waitFor({ state: 'detached', timeout: timeoutMs });
    const afterReplace = await (await fetch(`${engine}/status`, { headers: ownerHeaders() })).json();
    assert(afterReplace.state === 'stopped', 'replaced, it stays stopped', afterReplace);
    // UXJ-003 / TR-007: the card says "✓ Replaced". A wrong mark is recorded as a product finding and the probe goes on,
    // so the cases after it still run; the probe's result is Fail while a finding stands.
    const replacedMark = await waitFor('Replaced mark', async () => (await markOf(card)).includes('Replaced'), 20000).then(() => true).catch(() => false);
    if (!replacedMark) {
      evidence.productFindings.push({ case: 'P08', expected: 'the card marked "Replaced" after Replace (UXJ-003, TR-007)', observed: await markOf(card) });
      await shot('P08-after-replace-mark');
    }
    const fileId = (await appOf(FILED.id))?.id;
    assert(fileId && 'closing' in await configuration(fileId), 'the replaced file is the new version');

    const broken = path.join(ownedRoot, 'broken.tar.gz');
    await fs.writeFile(broken, 'not an archive');
    await openInstallDialog();
    await installByPath(broken);
    await page.locator(t('application-file-install')).click();
    await page.locator(t('application-install-error')).waitFor({ timeout: timeoutMs });
    const refused = await text(t('application-install-error'));
    assert(refused.length > 0, 'the node\'s reason shows');
    assert(await pathField().inputValue() === broken, 'the path stays');
    await shot('P08-file-refused');
    // UI spec: "Dialogs: Esc closes (not while installing)". The warning that held the pressed Install is gone, so focus
    // returns to the field; a dialog Esc does not close is a product finding, closed with ✕.
    const focusAfterRefusal = await focused();
    assert(focusAfterRefusal.testid === 'application-path-input', 'the focus returns to the field', focusAfterRefusal);
    await page.keyboard.press('Escape');
    const escClosed = await installDialog().waitFor({ state: 'detached', timeout: 5000 }).then(() => true).catch(() => false);
    if (!escClosed) {
      evidence.productFindings.push({ case: 'P08', expected: 'Esc closes the install dialog after a refused file (UI spec: Dialogs: Esc closes)', observed: { escClosed, focusAfterRefusal } });
      await page.locator(`${t('application-install-dialog')} header button`).click();
      await installDialog().waitFor({ state: 'detached', timeout: timeoutMs });
    }
    return { label, warning, replace, stops, zhStops, replacedMark, refused, focusAtWarning, focusAfterRefusal, escClosed };
  });

  await kase('P09', 'A folder by its path: a missing path shows the reason, Install, Reload in ⋯, Remove says the folder is not changed', async () => {
    await openInstallDialog();
    const missing = path.join(ownedRoot, 'no-such-folder');
    await installByPath(missing);
    await page.locator(t('application-install-error')).waitFor({ timeout: timeoutMs });
    const badPath = await text(t('application-install-error'));
    assert(badPath === `There is no file or folder at ${missing} on this node.`, 'the reason names the path', badPath);
    assert(await pathField().inputValue() === missing, 'the path stays');
    const focusAfterRefusal = await focused();
    assert(focusAfterRefusal.testid === 'application-path-input', 'the focus stays on the field', focusAfterRefusal);
    await shot('P09-bad-path');
    await installByPath(folder.packageRoot);
    await installDialog().waitFor({ state: 'detached', timeout: timeoutMs });
    const card = installedCard(FOLDER.name);
    await card.waitFor({ timeout: timeoutMs });
    assert(await text(t('application-card-source'), card) === 'From a folder', 'the card says From a folder');
    await openMenu(card);
    await page.locator(t('application-card-reload')).click();
    await waitFor('Reloaded mark', async () => (await markOf(card)).includes('Reloaded'));
    await shot('P09-reloaded');
    await openMenu(card);
    await page.locator(t('application-card-remove')).click();
    const dialog = await text(t('application-remove-dialog'));
    assert(/Your folder is not changed\./.test(dialog), 'a folder remove says the folder is not changed', dialog);
    await page.locator(t('application-remove-confirm')).click();
    await card.waitFor({ state: 'detached', timeout: timeoutMs });
    assert(existsSync(path.join(folder.packageRoot, 'applications', FOLDER.id, 'application.json')), 'the folder is still there');
    return { badPath, dialog };
  });

  await kase('P10', 'Settings: no Applications section; ?section=applications opens the default; Show application runs switches (AC-009)', async () => {
    const activeNav = async () => page.locator(`${t('settings-page-navigation')} button.bg-gray-100`).first().innerText().catch(() => '');
    await page.goto(`${frontendUrl}/settings`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.locator(t('settings-page-navigation')).waitFor({ timeout: timeoutMs });
    await sleep(1000);
    const navText = await text(t('settings-page-navigation'));
    assert(!/Applications/.test(navText), 'no Applications in Settings', navText);
    const defaultSection = await activeNav();
    await page.goto(`${frontendUrl}/settings?section=applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.locator(t('settings-page-navigation')).waitFor({ timeout: timeoutMs });
    await sleep(1000);
    const openedSection = await activeNav();
    assert(defaultSection && openedSection === defaultSection, '?section=applications opens the default section', { defaultSection, openedSection });
    assert(await page.locator('[data-testid="applications-manager"]').count() === 0, 'no applications manager');
    await shot('P10-section-applications');
    await page.locator(t('settings-nav-server-settings')).click();
    const toggle = page.locator(t('show-application-runs-toggle'));
    await toggle.waitFor({ timeout: timeoutMs });
    assert(await page.locator('[data-testid="applications-feature-toggle"]').count() === 0, 'no Applications switch in Basics');
    const cardText = await text(t('application-runs-card'));
    const before = await toggle.getAttribute('aria-checked');
    await toggle.click();
    await waitFor('the switch changed', async () => (await toggle.getAttribute('aria-checked')) !== before);
    const stored = await waitFor('the node stored the switch', async () => {
      const value = (await graphql('{ getServerSettings { key value } }')).getServerSettings.find(item => item.key === 'AUTOBYTEUS_SHOW_APPLICATION_RUNS')?.value;
      return value === (before === 'true' ? 'false' : 'true') ? value : null;
    }, 30000);
    await shot('P10-basics');
    await toggle.click();
    await waitFor('the switch back', async () => (await toggle.getAttribute('aria-checked')) === before);
    return { defaultSection, openedSection, cardText, before, stored };
  });

  // A phone's credential: pair a phone as the Remote Access page does.
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  const phoneCredential = async () => {
    assert((await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'phone access on');
    const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'tailscale', serverBaseUrl: 'https://desktop.tailnet.ts.net/mobile', serverName: 'Probe Node' });
    const exchange = await rest('POST', '/remote-access/pairing-exchanges', { pairingCode: pairing.body.payload.pairingCode, serverBaseUrl: String(pairing.body.mobileUrl).split('?', 1)[0], deviceName: 'Probe Phone' });
    assert(exchange.status === 201 || exchange.status === 200, 'pairing exchange', exchange.status);
    return exchange.body.credential;
  };
  const recordRequests = target => {
    const seen = [];
    target.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('/graphql')) {
        let operation;
        try { operation = JSON.parse(request.postData() || '{}').operationName; } catch { operation = undefined; }
        seen.push(`graphql ${operation ?? (request.postData() || '').slice(0, 80)}`);
      } else if (url.pathname.startsWith('/rest/')) seen.push(`${request.method()} ${url.pathname}`);
    });
    return seen;
  };
  const ownerControls = '[data-testid="applications-install-your-own"], [data-testid="applications-available"], [data-testid="application-card-update"], [data-testid="application-card-source"]';
  let credential;

  await kase('P11', 'A phone\'s credential in a browser: installed apps open, the owner note, no owner controls (AC-007)', async () => {
    credential = await phoneCredential();
    const phoneContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
    await phoneContext.setExtraHTTPHeaders({ authorization: `Bearer ${credential}` });
    await phoneContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
    const phonePage = await phoneContext.newPage();
    watch(phonePage, '(phone)');
    const requests = recordRequests(phonePage);
    await phonePage.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await phonePage.locator(t('applications-owner-note')).waitFor({ timeout: timeoutMs });
    await installedCard(FILED.name, phonePage).waitFor({ timeout: timeoutMs });
    const note = await text(t('applications-owner-note'), phonePage);
    assert(/does not control/.test(note) && /Connect it in Nodes/.test(note), 'the owner note', note);
    const controls = await phonePage.locator(ownerControls).count();
    assert(controls === 0, 'no owner controls', controls);
    await checkReaderMenu(phonePage);
    await shot('P11-phone-window', phonePage);
    const fileId = (await appOf(FILED.id)).id;
    await installedCard(FILED.name, phonePage).getByRole('button', { name: new RegExp(FILED.name) }).first().click();
    await expectOpen(phonePage, fileId);
    await phoneContext.close();
    return { note, ownerControls: controls, ownerReadsRefused: requests.filter(item => OWNER_READS.test(item)) };
  });

  await kase('P12', 'A desktop window bound to a node that needs connecting: the owner note names the node, no owner request (AC-007, DS-001)', async () => {
    const remoteContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
    // The window reads with a non-owner credential (it stands in for what the node lets a not-connected window read).
    await remoteContext.setExtraHTTPHeaders({ authorization: `Bearer ${credential}` });
    await remoteContext.addInitScript(({ nodeUrl }) => {
      if (window !== window.top) return;
      localStorage.setItem('autobyteus.localization.preference-mode', 'en');
      // The desktop shell, standing in: this window is bound to the remote entry "Studio Node", whose connection the
      // desktop does not hold (needs_connecting). Every other shell call does nothing.
      const now = new Date().toISOString();
      const known = {
        getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [
          { id: 'embedded-local', name: 'Embedded Node', baseUrl: nodeUrl, nodeType: 'embedded', createdAt: now, updatedAt: now },
          { id: 'studio-node', name: 'Studio Node', baseUrl: nodeUrl, nodeType: 'remote', createdAt: now, updatedAt: now },
        ] }),
        getWindowContext: async () => ({ windowId: 2, entryId: 'studio-node' }),
        checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: nodeUrl, urls: {} }),
        getNodeAccessStates: async () => ({ 'embedded-local': 'connected', 'studio-node': 'needs_connecting' }),
        getAppLocale: async () => 'en',
      };
      window.electronAPI = new Proxy(known, {
        get: (target, key) => (key in target ? target[key] : (String(key).startsWith('on') ? () => () => undefined : async () => undefined)),
      });
    }, { nodeUrl: frontendUrl });
    const remotePage = await remoteContext.newPage();
    watch(remotePage, '(needs-connecting)');
    const requests = recordRequests(remotePage);
    await remotePage.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await remotePage.locator(t('applications-owner-note')).waitFor({ timeout: timeoutMs });
    await installedCard(FILED.name, remotePage).waitFor({ timeout: timeoutMs });
    await remotePage.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);
    await sleep(1500);
    const note = await text(t('applications-owner-note'), remotePage);
    assert(note.startsWith('This AutoByteus does not control Studio Node yet.'), 'the note names the node', note);
    const controls = await remotePage.locator(ownerControls).count();
    assert(controls === 0, 'no owner controls', controls);
    const ownerRequests = requests.filter(item => OWNER_READS.test(item));
    assert(ownerRequests.length === 0, 'no owner request from a window that needs connecting', ownerRequests);
    await checkReaderMenu(remotePage);
    await shot('P12-needs-connecting', remotePage);
    await remoteContext.close();
    return { note, ownerControls: controls, requests };
  });

  await kase('P13', 'zh-CN: the page reads in Chinese with no raw message keys', async () => {
    const zhContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'zh-CN', timezoneId: 'UTC' });
    await attachToBrowserContext(zhContext);
    await zhContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
    const zhPage = await zhContext.newPage();
    watch(zhPage, '(zh-CN)');
    await openPage(zhPage);
    await availableCard(LISTED.listingId, zhPage).waitFor({ timeout: timeoutMs });
    const zhText = (await zhPage.locator('main').first().innerText()).replace(/\s+/g, ' ');
    await shot('P13-zh-cn', zhPage);
    assert(/从文件或文件夹安装/.test(zhText) && /已安装/.test(zhText) && /可安装/.test(zhText), 'zh-CN texts', zhText.slice(0, 300));
    assert(!/applicationsPage\.|applications\.pages\.|\{\{/.test(zhText), 'no raw key or placeholder', zhText.slice(0, 300));
    await zhPage.locator(t('applications-install-your-own')).click();
    const zhInstall = zhPage.locator(t('application-install-dialog'));
    await zhInstall.waitFor({ timeout: timeoutMs });
    const zhDialog = (await zhInstall.innerText()).replace(/\s+/g, ' ');
    const zhPlaceholder = await zhInstall.locator('input').getAttribute('placeholder');
    await shot('P13-zh-cn-install', zhPage);
    assert(/上的绝对路径/.test(zhDialog) && /文件夹就地使用/.test(zhDialog) && /文件夹/.test(zhPlaceholder ?? ''), 'zh-CN dialog texts', { zhDialog, zhPlaceholder });
    assert(!/applicationsPage\.|\{\{/.test(zhDialog), 'no raw key or placeholder in the dialog', zhDialog);
    await zhContext.close();
    return { sample: zhText.slice(0, 200), dialog: zhDialog, placeholder: zhPlaceholder };
  });

  await kase('P14', 'A restart with ENABLE_APPLICATIONS=true in .env: the line is removed, the page opens (AC-008)', async () => {
    evidence.cleanup.firstBackend = await stop(backend);
    await fs.appendFile(envFile, 'ENABLE_APPLICATIONS=true\n');
    await startBackend();
    const envText = await fs.readFile(envFile, 'utf8');
    assert(!/ENABLE_APPLICATIONS/.test(envText), 'the .env line is removed at start', envText);
    await waitForDevServerReady(frontendUrl, { timeoutMs });
    await openPage();
    await installedCard(FILED.name).waitFor({ timeout: timeoutMs });
    await shot('P14-after-restart');
    return { envAfterStart: envText.split('\n').filter(Boolean).map(line => line.split('=')[0]) };
  });

  await kase('P15', 'A folder app that can no longer be used: its open page names it and says why, and follows the repair (autobyteus-1083, AC-015)', async () => {
    await openPage();
    await openInstallDialog();
    await installByPath(folder.packageRoot);
    await installDialog().waitFor({ state: 'detached', timeout: timeoutMs });
    const card = installedCard(FOLDER.name);
    await card.waitFor({ timeout: timeoutMs });
    const appAddress = `${frontendUrl}/applications/${encodeURIComponent((await appOf(FOLDER.id)).id)}`;
    const refusal = target => target.locator(`${t('application-setup-phase')} [role="alert"]`);
    const refusalText = async target => (await refusal(target).innerText()).replace(/\s+/g, ' ').trim();

    const openAppPage = await context.newPage();
    watch(openAppPage, '(app page)');
    await openAppPage.goto(appAddress, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await openAppPage.locator(t('application-page-header')).waitFor({ timeout: timeoutMs });
    assert(await refusal(openAppPage).count() === 0, 'no refusal while the app can be used');

    // The maker's change cannot be used: the team the app starts does not exist. Reload on the card reads the folder.
    const manifestFile = path.join(folder.packageRoot, 'applications', FOLDER.id, 'application.json');
    const healthy = await fs.readFile(manifestFile, 'utf8');
    const manifest = JSON.parse(healthy);
    manifest.executionResourceSlots[0].defaultExecutionResourceRef.localId = 'missing-team';
    await fs.writeFile(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
    await openMenu(card);
    await page.locator(t('application-card-reload')).click();
    const refusedCard = page.locator(t('application-unavailable-card')).filter({ hasText: FOLDER.name });
    await refusedCard.waitFor({ timeout: timeoutMs });

    // The open page follows on its own: name, reason and, for the owner, the node's detail.
    await refusal(openAppPage).waitFor({ timeout: 5000 });
    const ownerText = await refusalText(openAppPage);
    assert(ownerText.startsWith(`${FOLDER.name} Its files are damaged.`), 'the page names the app and says why', ownerText);
    assert(ownerText.includes('missing-team'), 'the owner sees the node\'s detail', ownerText);
    await shot('P15-refused-owner', openAppPage);

    // A reader who follows the same address gets the name and the reason, not the detail.
    const readerContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
    await readerContext.setExtraHTTPHeaders({ authorization: `Bearer ${credential}` });
    await readerContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
    const reader = await readerContext.newPage();
    watch(reader, '(reader app page)');
    await reader.goto(appAddress, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await refusal(reader).waitFor({ timeout: timeoutMs });
    const readerText = await refusalText(reader);
    assert(readerText === `${FOLDER.name} Its files are damaged.`, 'a reader gets the name and the reason only', readerText);
    await shot('P15-refused-reader', reader);
    await readerContext.close();

    // Repaired, then Reinstall on the card: the same open page shows the app again.
    await fs.writeFile(manifestFile, healthy);
    await page.locator(t('application-unavailable-reinstall')).click();
    await card.waitFor({ timeout: timeoutMs });
    await refusal(openAppPage).waitFor({ state: 'detached', timeout: 5000 });
    await openAppPage.locator(t('application-page-header')).waitFor({ timeout: 5000 });
    await shot('P15-repaired', openAppPage);
    await openAppPage.close();

    await openMenu(card);
    await page.locator(t('application-card-remove')).click();
    await page.locator(t('application-remove-confirm')).click();
    await card.waitFor({ state: 'detached', timeout: timeoutMs });
    return { ownerText, readerText };
  });

  phase = 'finish';
  evidence.listFetches = listFetches;
  const unexpected = evidence.browserErrors.filter(item => !PROVOKED_REFUSAL.test(item) && !RESTART_SOCKETS.test(item));
  evidence.unexpectedBrowserErrors = unexpected;
  assert(unexpected.length === 0 && evidence.productFindings.length === 0, 'browser errors or product findings',
    { unexpected, productFindings: evidence.productFindings });
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = redactCredentials(error?.stack || String(error));
  evidence.failedPhase = phase;
  if (evidence.cases[phase]?.result === 'Started') evidence.cases[phase].result = 'Fail';
  process.stderr.write(`${evidence.error}\n`);
  try {
    const pages = browser ? browser.contexts().flatMap(item => item.pages()) : [];
    for (const [index, open] of pages.entries()) await open.screenshot({ path: path.join(outputDir, `FAILURE-${index}.png`), fullPage: true });
  } catch { /* the page is gone */ }
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (publisherServer) await new Promise(resolve => publisherServer.close(resolve));
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 2)));
  for (const log of ['backend.log', 'frontend.log']) {
    const file = path.join(outputDir, log);
    if (existsSync(file)) await fs.writeFile(file, redactCredentials(await fs.readFile(file, 'utf8')));
  }
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
