#!/usr/bin/env node
// Settings → Applications on a real node (autobyteus-46; AC-001, AC-002, AC-004, AC-005, AC-006, AC-007, AC-009, AC-011,
// AC-013, AC-015): a probe-owned node started as the desktop's own node, a signed application listing and real package
// files served by a loopback HTTPS publisher (self-signed certificate the node trusts through NODE_EXTRA_CA_CERTS),
// a Nuxt dev server and headless Chromium. The journey the owner takes:
//   1. Applications off: the section says so and its link opens Server Settings → Basics;
//   2. Applications on: the cards of the listing with icon, name, version, publisher and Install; Install runs and the
//      card shows Installed with Remove; the application appears in the Applications page;
//   3. a higher listed version shows Update available; Update keeps the application (its saved configuration stays);
//   4. an update whose bytes do not match fails with the reason beside the card, and the installed version is kept;
//   5. an entry that needs an unknown contract says "Needs a newer AutoByteus" and offers no Install;
//   6. Remove asks first (secrets removed, data kept) and the card returns to Install;
//   7. a listing that cannot be reached, and one signed with another key, show their banners, no Install, and the
//      installed application with its Remove;
//   8. Install it yourself: a folder (Reload, Remove) and a file after a warning, with a replace confirmation;
//   9. (API/E2E, `check(...)`: recorded and reported together, they do not stop the journey) an installed application opens
//      from its card and from Applications (BRW-01); a file over 100 MiB shows the node's reason (BRW-02); a window that
//      holds a phone's credential shows the owner note, not the controls (BRW-03); the section in zh-CN has no raw keys
//      and the off link lands in Basics (BRW-04).
//
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree); `openssl` and a Chromium. Values are dummy only.
// Run: `pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<new folder>` (a fresh output folder).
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
import { prepareOutputDir, probeOutputDir } from './fixtures/probe-output-dir.mjs';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential } from './fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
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
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));

const APP_ID = 'configuration-probe';
const LISTING_ID = `acme/${APP_ID}`;
const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const BASE_FIELDS = [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello' }];
const V11_FIELDS = [...BASE_FIELDS, { key: 'closing', label: 'Closing line', kind: 'text', default: 'bye' }];
const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  browserExecutable: executablePath || 'playwright-default', cases: {}, checks: {}, softFailures: [], browserErrors: [], cleanup: {}, error: null,
};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
/** A check that is recorded and reported with the others instead of stopping the journey. */
const check = (id, condition, detail) => {
  evidence.checks[id] = { result: condition ? 'Pass' : 'Fail', detail };
  if (!condition) evidence.softFailures.push(`${id}: ${detail}`);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn) => {
  const deadline = Date.now() + timeoutMs;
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
  const log = createWriteStream(logPath);
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  return child;
};
const run = (command, args, cwd, env, logPath) => new Promise((resolve, reject) => {
  const child = start(command, args, cwd, env, logPath);
  child.once('error', reject);
  child.once('close', (code, signal) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}/${signal}; see ${logPath}`)));
});
const stop = async child => {
  if (!child) return 'not-started';
  const signal = name => { try { process.kill(-child.pid, name); } catch { child.kill(name); } };
  if (!exited(child)) { signal('SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]); }
  if (!exited(child)) { signal('SIGKILL'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

/** A package file of the fixture application, `applications/<id>/…` packed as one `.tar.gz` (design-spec C-2). */
const packFixture = async (ownedRoot, label, fields) => {
  const packageRoot = path.join(ownedRoot, `pkg-${label}`);
  buildConfigurationProbePackage({ destination: packageRoot, applicationId: APP_ID, fields });
  const archive = path.join(ownedRoot, `${label}.tar.gz`);
  await create({ gzip: true, file: archive, cwd: packageRoot, portable: true }, ['applications']);
  return { archive, bytes: await fs.readFile(archive), packageRoot };
};

let ownedRoot, backend, frontend, browser, publisherServer;
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the worktree server with pnpm -C autobyteus-server-ts build first');
  assert(executablePath, 'No Chromium found: pass --browser-executable');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-app-listing-probe-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const databasePath = path.join(dataRoot, 'db', 'app-listing-probe.db');
  await fs.mkdir(path.dirname(databasePath), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const databaseUrl = pathToFileURL(databasePath).href;
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };

  // The publisher: HTTPS on loopback with a self-signed certificate; a listing signed with the probe's own key.
  const tls = path.join(ownedRoot, 'tls');
  await fs.mkdir(tls);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
    '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });
  const keys = generateKeyPairSync('ed25519');
  const files = new Map();
  let reachable = true;
  publisherServer = https.createServer({ key: readFileSync(path.join(tls, 'key.pem')), cert: readFileSync(path.join(tls, 'cert.pem')) }, (request, response) => {
    const body = reachable ? files.get(request.url) : undefined;
    if (!body) { response.writeHead(reachable ? 404 : 503).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise(resolve => publisherServer.listen(0, '127.0.0.1', resolve));
  const publisherUrl = `https://127.0.0.1:${publisherServer.address().port}`;
  const publishPackage = (bytes, version, extra = {}) => {
    const name = `${APP_ID}-${version}.tar.gz`;
    files.set(`/${name}`, bytes);
    return { id: LISTING_ID, name: 'Configuration Probe', description: 'Takes a text and a secret, and answers with them.', publisher: 'Acme Labs', version, icon: ICON, requires: {}, packageUrl: `${publisherUrl}/${name}`, sha256: sha256(bytes), ...extra };
  };
  const publishListing = (entries, signWith = keys.privateKey) => {
    const bytes = Buffer.from(JSON.stringify({ applications: entries }));
    files.set('/applications-listing.json', bytes);
    files.set('/applications-listing.json.sig', Buffer.from(sign(null, bytes, signWith).toString('base64')));
  };
  const v10 = await packFixture(ownedRoot, 'v10', BASE_FIELDS);
  const v11 = await packFixture(ownedRoot, 'v11', V11_FIELDS);
  publishListing([publishPackage(v10.bytes, '1.0.0')]);

  const backendEnv = {
    ...process.env, APP_ENV: 'development', DB_TYPE: 'sqlite', DATABASE_URL: databaseUrl,
    AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_LOG_DIR: path.join(dataRoot, 'logs'),
    AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, AUTOBYTEUS_MEMORY_DIR: path.join(dataRoot, 'memory'),
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'),
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', 'DB_TYPE=sqlite', `DATABASE_URL=${databaseUrl}`, `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  await run('corepack', ['pnpm', '-C', serverDir, 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'],
    root, backendEnv, path.join(outputDir, 'database-migrate.log'));
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const setApplications = enabled => graphql('mutation($enabled: Boolean!) { setApplicationsEnabled(enabled: $enabled) { enabled } }', { enabled });
  const applicationIds = async () => (await graphql('{ listApplications { id localApplicationId } }')).listApplications;
  await setApplications(false);

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend readiness', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
  const test = id => `[data-testid="${id}"]`;
  const section = page.locator(test('applications-manager'));
  const shot = async name => { await page.screenshot({ path: path.join(outputDir, name) }); };
  const openSection = async () => {
    await page.goto(`${frontendUrl}/settings?section=applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.waitForSelector(test('applications-manager'), { timeout: timeoutMs });
  };
  const card = page.locator(test(`application-card-${LISTING_ID}`));
  const stateOf = async () => (await page.locator(test(`application-state-${LISTING_ID}`)).textContent()).trim();
  const text = async selector => (await page.locator(selector).innerText()).replace(/\s+/g, ' ').trim();

  // 1. Applications off: the note, and its link opens Server Settings → Basics
  await openSection();
  await page.waitForSelector(test('applications-off-note'), { timeout: timeoutMs });
  const offText = await text(test('applications-off-note'));
  assert(/Applications is off/.test(offText), `off note: ${offText}`);
  assert(await page.locator(test('application-self-install')).count() === 0, 'nothing to install while Applications is off');
  await shot('LST-01-off.png');
  await page.click(test('applications-off-link'));
  await page.waitForSelector(test('applications-feature-toggle'), { timeout: timeoutMs }).catch(() => undefined);
  const basics = await page.getByText('Basics').first().isVisible().catch(() => false);
  check('BRW-04a', basics, 'the off note link opens Server Settings → Basics');
  evidence.cases['LST-01'] = { result: 'Pass', offText, opensBasics: basics };
  await shot('LST-01b-server-settings.png');

  // 2. Applications on: the card, Install, the installed state
  await setApplications(true);
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  assert(await page.locator(test(`application-icon-${LISTING_ID}`)).getAttribute('src') === ICON, 'the icon of the listing');
  assert((await card.locator('h3').textContent()).trim() === 'Configuration Probe', 'name');
  assert((await page.locator(test(`application-version-${LISTING_ID}`)).textContent()).trim() === '1.0.0', 'version');
  assert((await text(test(`application-publisher-${LISTING_ID}`))) === 'by Acme Labs', 'publisher');
  assert(await stateOf() === 'Not installed', 'starts not installed');
  assert(await page.locator(test('application-self-install')).isVisible(), 'Install it yourself is below the cards');
  await shot('LST-02-listing.png');
  await page.click(test(`application-install-${LISTING_ID}`));
  await waitFor('Installed', async () => (await stateOf()) === 'Installed');
  assert(await page.locator(test(`application-remove-${LISTING_ID}`)).isVisible(), 'Remove appears');
  const installedApps = await applicationIds();
  const applicationId = installedApps.find(app => app.localApplicationId === APP_ID)?.id;
  assert(applicationId, 'the installed application appears in Applications');
  await shot('LST-03-installed.png');
  evidence.cases['LST-02'] = { result: 'Pass', applicationId };

  // BRW-01: the installed application can be opened (requirements: card actions "Install / Update / Remove / Open";
  // SCN-001 "installed → Open/setup"); it is in Applications and its setup page opens.
  const openControl = card.getByRole('button', { name: /^Open\b/ }).or(card.getByRole('link', { name: /^Open\b/ }));
  const cardActions = (await card.getByRole('button').allInnerTexts()).map(item => item.trim()).filter(Boolean);
  check('BRW-01a', await openControl.count() > 0, `the installed card offers Open; its buttons are: ${JSON.stringify(cardActions)}`);
  // CR-004: a disabled Open would pass the check above. The card's own Open is enabled and goes to the application's page.
  const openButton = page.locator(test(`application-open-${LISTING_ID}`));
  check('BRW-01a-enabled', await openButton.isEnabled(), 'the installed card\'s Open is enabled once the application is installed');
  await openButton.click();
  await page.waitForURL(`**/applications/${encodeURIComponent(applicationId)}`, { timeout: timeoutMs });
  await page.waitForSelector(test('application-configuration-section'), { timeout: timeoutMs });
  await page.waitForLoadState('networkidle', { timeout: timeoutMs }); // the setup page's own requests finish before the probe leaves it
  await shot('BRW-01-open-from-card.png');
  check('BRW-01a-click', true, `the card's Open goes to /applications/${encodeURIComponent(applicationId)} and its setup page opens`);
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  // BRW-05: after a full page reload the application catalog starts empty; the section reads it when it opens, and Open
  // is enabled once it is read (an owner who restarts the app and opens Settings → Applications)
  await page.reload({ waitUntil: 'domcontentloaded' });
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  await waitFor('Open enabled after a reload', async () => page.locator(test(`application-open-${LISTING_ID}`)).isEnabled());
  check('BRW-05a', true, 'after a full reload of the window, the installed card\'s Open is enabled');
  const appsPage = await context.newPage();
  await appsPage.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const appTile = appsPage.locator('h3', { hasText: 'Configuration Probe' });
  await appTile.waitFor({ timeout: timeoutMs });
  await appsPage.screenshot({ path: path.join(outputDir, 'BRW-01-applications-page.png') });
  await appTile.click();
  await appsPage.waitForURL(`**/applications/${encodeURIComponent(applicationId)}`, { timeout: timeoutMs });
  await appsPage.waitForSelector(test('application-configuration-section'), { timeout: timeoutMs });
  await appsPage.screenshot({ path: path.join(outputDir, 'BRW-01-setup-page.png') });
  check('BRW-01b', true, 'the installed application is in Applications and its setup page opens');
  await appsPage.close();

  // the application keeps what the owner saved across an update
  const save = async changes => (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/configuration`, {
    method: 'PUT', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ changes }),
  })).status;
  assert(await save([{ key: 'greeting', action: 'SET_VALUE', value: 'hola' }]) === 200, 'saved a value');

  // 3. a higher version: Update available, then Update
  publishListing([publishPackage(v11.bytes, '1.1.0')]);
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  const badge = await text(test(`application-update-badge-${LISTING_ID}`));
  assert(badge === '1.1.0 available', `update badge: ${badge}`);
  assert((await page.locator(test(`application-version-${LISTING_ID}`)).textContent()).trim() === '1.0.0', 'the installed version shows');
  await shot('LST-04-update-available.png');
  // a narrow window offers the same Update under the description, and the section does not overflow
  await page.setViewportSize({ width: 390, height: 900 });
  await page.locator(test(`application-update-narrow-${LISTING_ID}`)).waitFor({ state: 'visible', timeout: timeoutMs });
  assert(await page.locator(test(`application-update-${LISTING_ID}`)).isHidden(), 'one Update button at a time');
  const sectionBox = await section.boundingBox();
  assert(sectionBox.x + sectionBox.width <= 390 + 1, `the section fits a 390 px window: ${JSON.stringify(sectionBox)}`);
  await shot('LST-04b-narrow.png');
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.click(test(`application-update-${LISTING_ID}`));
  await waitFor('updated to 1.1.0', async () => (await page.locator(test(`application-version-${LISTING_ID}`)).textContent()).trim() === '1.1.0'
    && await page.locator(test(`application-update-badge-${LISTING_ID}`)).count() === 0);
  const view = await (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/configuration`, { headers: ownerHeaders() })).json();
  const states = Object.fromEntries(view.fields.map(entry => [entry.field.key, entry.state]));
  assert(states.greeting?.value === 'hola' && Object.keys(states).includes('closing'), `configuration kept and new field present: ${JSON.stringify(states)}`);
  assert((await applicationIds()).find(app => app.localApplicationId === APP_ID)?.id === applicationId, 'the application keeps its identity');
  await shot('LST-05-updated.png');
  evidence.cases['LST-03'] = { result: 'Pass', badge, kept: states.greeting.value };

  // 4. an update whose bytes do not match: the reason beside the card, the installed version kept
  publishListing([{ ...publishPackage(v11.bytes, '1.2.0'), sha256: '0'.repeat(64) }]);
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  await page.click(test(`application-update-${LISTING_ID}`));
  await page.waitForSelector(test(`application-failed-${LISTING_ID}`), { timeout: timeoutMs });
  const failure = await text(test(`application-failed-${LISTING_ID}`));
  assert(/does not match the application listing/.test(failure) && /Version 1\.1\.0 is still installed/.test(failure), `failure text: ${failure}`);
  assert(await stateOf() === 'Failed', 'the pill says Failed');
  assert((await page.locator(test(`application-version-${LISTING_ID}`)).textContent()).trim() === '1.1.0', 'installed version kept');
  await shot('LST-06-failed-update.png');
  evidence.cases['LST-04'] = { result: 'Pass', failure };

  // 5. an entry that needs a newer AutoByteus (not installed here: use a second entry)
  const otherId = 'acme/future-app';
  publishListing([
    { ...publishPackage(v11.bytes, '1.1.0') },
    { ...publishPackage(v10.bytes, '2.0.0'), id: otherId, name: 'Future App', requires: { manifestVersion: '99' } },
  ]);
  await openSection();
  await page.waitForSelector(test(`application-card-${otherId}`), { timeout: timeoutMs });
  assert((await page.locator(test(`application-state-${otherId}`)).textContent()).trim() === 'Needs a newer AutoByteus', 'needs-newer pill');
  assert(await page.locator(test(`application-install-${otherId}`)).count() === 0, 'no Install for an entry that needs a newer AutoByteus');
  await shot('LST-07-needs-newer.png');
  evidence.cases['LST-05'] = { result: 'Pass' };

  // BRW-05c: a listing that no longer holds the installed application: its card is rebuilt from the node's record and keeps Open
  publishListing([{ ...publishPackage(v10.bytes, '2.0.0'), id: otherId, name: 'Future App', requires: { manifestVersion: '99' } }]);
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  await waitFor('Open enabled on a card the listing no longer holds', async () => page.locator(test(`application-open-${LISTING_ID}`)).isEnabled());
  check('BRW-05c', await page.locator(test(`application-remove-${LISTING_ID}`)).isVisible(), 'a listing without the installed application still shows its card (from the node\'s record) with an enabled Open and Remove');
  await shot('BRW-05-record-only-card.png');
  publishListing([
    { ...publishPackage(v11.bytes, '1.1.0') },
    { ...publishPackage(v10.bytes, '2.0.0'), id: otherId, name: 'Future App', requires: { manifestVersion: '99' } },
  ]);

  // 7. unreachable and unverified listings (before Remove, so the installed application shows with its Remove)
  reachable = false;
  await openSection();
  await page.waitForSelector(test('applications-listing-offline'), { timeout: timeoutMs });
  assert(await page.locator(test(`application-remove-${LISTING_ID}`)).isVisible(), 'the installed application stays with Remove');
  // AC-006: installed applications open normally when the list cannot be reached: the record-only card has Open
  await waitFor('Open enabled while the list is unreachable', async () => page.locator(test(`application-open-${LISTING_ID}`)).isEnabled());
  check('BRW-05b', true, 'while the list cannot be reached, the installed card (from the node\'s own record) still has an enabled Open');
  assert(await page.locator(test(`application-install-${otherId}`)).count() === 0, 'no cards of the listing while unreachable');
  assert(await page.locator(test('application-self-install')).isVisible(), 'folder and file installs stay');
  await shot('LST-08-unreachable.png');
  reachable = true;
  publishListing([publishPackage(v11.bytes, '1.1.0')], generateKeyPairSync('ed25519').privateKey);
  await page.click(test('applications-listing-retry'));
  await page.waitForSelector(test('applications-listing-unverified'), { timeout: timeoutMs });
  assert(await page.locator(test(`application-update-${LISTING_ID}`)).count() === 0, 'no Update from an unverified listing');
  await shot('LST-09-unverified.png');
  evidence.cases['LST-07'] = { result: 'Pass' };
  publishListing([publishPackage(v11.bytes, '1.1.0')]);

  // 6. Remove asks first, then the card returns to Install and the vault holds nothing for it
  await openSection();
  await card.waitFor({ timeout: timeoutMs });
  await page.click(test(`application-remove-${LISTING_ID}`));
  await page.waitForSelector(test('application-remove-dialog'), { timeout: timeoutMs });
  const dialog = await text(test('application-remove-dialog'));
  assert(/Remove Configuration Probe\?/.test(dialog) && /secrets you saved for it are removed/.test(dialog) && /Its data is kept/.test(dialog), `remove dialog: ${dialog}`);
  await shot('LST-10-remove-confirmation.png');
  assert(await page.evaluate(() => document.activeElement?.textContent?.trim()) === 'Cancel', 'focus starts on Cancel, the safe choice');
  await page.keyboard.press('Escape');
  await page.locator(test('application-remove-dialog')).waitFor({ state: 'detached', timeout: timeoutMs });
  assert(await stateOf() === 'Installed', 'Escape cancels and removes nothing');
  await page.click(test(`application-remove-${LISTING_ID}`));
  await page.waitForSelector(test('application-remove-dialog'), { timeout: timeoutMs });
  await page.click(test('application-remove-confirm'));
  await waitFor('Not installed again', async () => (await stateOf()) === 'Not installed');
  assert(!(await applicationIds()).some(app => app.localApplicationId === APP_ID), 'the application left Applications');
  await shot('LST-11-removed.png');
  evidence.cases['LST-06'] = { result: 'Pass', dialog };

  // 8. Install it yourself: a folder
  await openSection();
  await page.waitForSelector(test('application-self-install'), { timeout: timeoutMs });
  const folderInstall = page.locator(test('application-folder-install'));
  assert(await folderInstall.isDisabled(), 'Install from folder needs a path');
  await page.fill(test('application-folder-input'), v10.packageRoot);
  await folderInstall.click();
  await page.waitForSelector(test('application-row-local_path'), { timeout: timeoutMs });
  const folderRow = await text(test('application-row-local_path'));
  assert(folderRow.includes(v10.packageRoot) && /Folder/.test(folderRow) && /Reload/.test(folderRow) && /Remove/.test(folderRow), `folder row: ${folderRow}`);
  await shot('LST-12-folder-installed.png');
  await page.getByRole('button', { name: 'Reload' }).click();
  await page.waitForSelector(test('application-self-done'), { timeout: timeoutMs });
  assert(/reloaded/.test(await text(test('application-self-done'))), 'reload confirmed');
  await page.locator('[data-testid^="application-row-remove-"]').first().click();
  await page.waitForSelector(test('application-remove-dialog'), { timeout: timeoutMs });
  assert(/Your folder is not changed/.test(await text(test('application-remove-dialog'))), 'a folder install says its folder is not changed');
  await page.click(test('application-remove-confirm'));
  await page.waitForSelector(test('application-self-empty'), { timeout: timeoutMs });
  evidence.cases['LST-08a'] = { result: 'Pass', folderRow };

  // 8b. a file: the warning, the install, then a second file of the same application asks before replacing
  const choose = async archive => { await page.setInputFiles(test('application-file-input'), archive); };
  await choose(v10.archive);
  await page.waitForSelector(test('application-file-warning'), { timeout: timeoutMs });
  const warning = await text(test('application-file-warning'));
  assert(/AutoByteus has not checked this application/.test(warning), `warning: ${warning}`);
  assert((await applicationIds()).every(app => app.localApplicationId !== APP_ID), 'nothing is installed before the owner agrees');
  await shot('LST-13-file-warning.png');
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-row-file'), { timeout: timeoutMs });
  assert((await applicationIds()).some(app => app.localApplicationId === APP_ID), 'the file installed the application');
  assert(/v10\.tar\.gz/.test(await text(test('application-row-file'))), 'the row names the file');
  await shot('LST-14-file-installed.png');
  await choose(v11.archive);
  await page.waitForSelector(test('application-file-warning'), { timeout: timeoutMs });
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-file-replace'), { timeout: timeoutMs });
  const replaceText = await text(test('application-file-replace'));
  assert(/Replace .+\?/.test(replaceText) && /data and configuration are kept/.test(replaceText), `replace text: ${replaceText}`);
  await shot('LST-15-file-replace.png');
  await page.click(test('application-file-replace-confirm'));
  await page.waitForSelector(test('application-self-done'), { timeout: timeoutMs });
  assert(/replaced/.test(await text(test('application-self-done'))), 'replace confirmed');
  assert(/v11\.tar\.gz/.test(await text(test('application-row-file'))), 'the row names the new file');
  evidence.cases['LST-08b'] = { result: 'Pass', warning, replaceText };

  // a refused file shows the node's reason and installs nothing new
  await fs.writeFile(path.join(ownedRoot, 'broken.tar.gz'), 'not an archive');
  await choose(path.join(ownedRoot, 'broken.tar.gz'));
  await page.waitForSelector(test('application-file-warning'), { timeout: timeoutMs });
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-self-error'), { timeout: timeoutMs });
  evidence.cases['LST-08c'] = { result: 'Pass', error: await text(test('application-self-error')) };
  await shot('LST-16-file-refused.png');

  // BRW-02: a file over 100 MiB: the section shows the node's reason (upload limit), not a generic network failure
  const huge = path.join(ownedRoot, 'huge.tar.gz');
  // Not zero bytes: the browser reports an upload body to the driver as a JSON string, and a zero byte takes six characters there
  await fs.writeFile(huge, Buffer.alloc(100 * 1024 * 1024 + 1, 65));
  await choose(huge);
  await page.waitForSelector(test('application-file-warning'), { timeout: timeoutMs });
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-self-error'), { timeout: timeoutMs });
  const hugeError = await text(test('application-self-error'));
  await shot('BRW-02-file-too-large.png');
  check('BRW-02', /100\s*MiB|too large|limit|size/i.test(hugeError), `a file over 100 MiB shows: ${JSON.stringify(hugeError)}`);
  await fs.rm(huge, { force: true });

  // BRW-03: a window that holds a phone's credential (a paired phone) gets the owner note and no controls
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  assert((await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'phone access on');
  const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'tailscale', serverBaseUrl: 'https://desktop.tailnet.ts.net/mobile', serverName: 'Probe Node' });
  const exchange = await rest('POST', '/remote-access/pairing-exchanges', { pairingCode: pairing.body.payload.pairingCode, serverBaseUrl: String(pairing.body.mobileUrl).split('?', 1)[0], deviceName: 'Probe Phone' });
  assert(exchange.status === 201 || exchange.status === 200, `pairing exchange: ${exchange.status}`);
  const phoneContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
  await phoneContext.setExtraHTTPHeaders({ authorization: `Bearer ${exchange.body.credential}` });
  await phoneContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const phonePage = await phoneContext.newPage();
  await phonePage.goto(`${frontendUrl}/settings?section=applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await phonePage.waitForSelector(test('applications-manager'), { timeout: timeoutMs });
  const noteShown = await phonePage.locator(test('applications-owner-note')).waitFor({ timeout: 30000 }).then(() => true, () => false);
  const phoneControls = await phonePage.locator('[data-testid^="application-install-"], [data-testid^="application-update-"], [data-testid^="application-remove-"], [data-testid="application-folder-install"], [data-testid="application-file-choose"]').count();
  await phonePage.screenshot({ path: path.join(outputDir, 'BRW-03-phone-window.png') });
  check('BRW-03', noteShown && phoneControls === 0, `phone credential: owner note shown=${noteShown}, install controls=${phoneControls}`);
  await phoneContext.close();

  // BRW-04: zh-CN: the section reads in Chinese, with no raw message keys
  const zhContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'zh-CN', timezoneId: 'UTC' });
  await attachToBrowserContext(zhContext);
  await zhContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
  const zhPage = await zhContext.newPage();
  await zhPage.goto(`${frontendUrl}/settings?section=applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await zhPage.waitForSelector(test(`application-card-${LISTING_ID}`), { timeout: timeoutMs });
  const zhText = (await zhPage.locator(test('applications-manager')).innerText()).replace(/\s+/g, ' ');
  await zhPage.screenshot({ path: path.join(outputDir, 'BRW-04-zh-cn.png') });
  check('BRW-04b', /安装应用程序/.test(zhText) && /未安装/.test(zhText) && /安装/.test(await zhPage.locator(test(`application-install-${LISTING_ID}`)).innerText()), `zh-CN section text: ${zhText.slice(0, 200)}`);
  check('BRW-04c', !/applicationsSettings\.|undefined|\{\{/.test(zhText), 'no raw message key or placeholder in the zh-CN section');
  await zhContext.close();

  // the only console errors are the refusals the probe provokes (a file that needs a replace confirmation, a broken file, a file over the limit)
  const unexpected = evidence.browserErrors.filter(item => !/^console: Failed to load resource: the server responded with a status of (409|400|413)/.test(item));
  check('BRW-console', unexpected.length === 0, `browser errors: ${unexpected.join(' | ') || 'none'}`);
  evidence.result = evidence.softFailures.length ? 'Fail' : 'Pass';
  await context.close();
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
  try { if (browser) { const pages = browser.contexts().flatMap(item => item.pages()); if (pages[0]) await pages[0].screenshot({ path: path.join(outputDir, 'FAILURE.png') }); } } catch { /* the page is gone */ }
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
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
