#!/usr/bin/env node
// IMP-29 | autobyteus-816 IR-005 | SR-009a | 2026-12-13 | macOS arm64, Node 22 | see IMP-29-render.log for commit and load.
// Isolated Nuxt preview, not API/E2E sign-off. A disposable node has a mixed folder, file and listed installs.
// A loopback HTTPS publisher signs a test list offering acme/lead-radar 1.2.0 (a runnable package). The page is opened in
// headless Chrome through a Nuxt dev server with the launch owner credential; then a window without it reads the node.
// Run from autobyteus-web: node <this file> --output-dir=<folder>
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
import { pathToFileURL } from 'node:url';

const webDir = process.cwd();
const fixtures = path.join(webDir, 'tests/e2e/fixtures');
const { waitForDevServerReady } = await import(pathToFileURL(path.join(fixtures, 'dev-server-ready.mjs')).href);
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential } = await import(pathToFileURL(path.join(fixtures, 'probe-node-access.mjs')).href);
attachToProbeProcess();
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const { create } = createRequire(path.join(serverDir, 'package.json'))('tar');
const outputDir = path.resolve(process.argv.find(arg => arg.startsWith('--output-dir='))?.slice(13) ?? 'render-check-output');
await fs.mkdir(outputDir, { recursive: true });
const executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const timeoutMs = 180000;
const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const results = [];
const browserErrors = [];

// DEC-008: inspect the rendered colors, not just class names. All inspected text here has opaque RGB ink and ground.
const inspectContrast = async (target, phone = false) => target.evaluate((root, phone) => {
  const luminance = rgb => {
    const [r, g, b] = rgb.match(/\d+/g).map(channel => {
      const v = Number(channel) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const textContrast = (selector, minimum = 4.5) => {
    const element = root.querySelector(selector);
    const ink = getComputedStyle(element).color;
    let ground;
    for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor);
      if (style.opacity !== '1' || style.filter !== 'none') throw new Error('Dimming around ' + selector);
      if (!ground && style.backgroundColor !== 'rgba(0, 0, 0, 0)') ground = style.backgroundColor;
    }
    const [dark, light] = [ink, ground].map(luminance).sort((a, b) => a - b);
    const ratio = (light + 0.05) / (dark + 0.05);
    if (!(ratio >= minimum)) throw new Error(selector + ' contrast ' + ratio);
    return { ink, ground, ratio: ratio.toFixed(3) };
  };
  const dots = () => textContrast('[data-testid="application-card-menu-button"]', 3);
  if (root.dataset.testid === 'application-card') return { menu: dots() };
  const tile = getComputedStyle(root.querySelector('span[aria-hidden="true"]'));
  if (phone ? tile.opacity !== '0.6' || tile.filter !== 'grayscale(1)' : tile.opacity !== '1' || tile.backgroundColor !== 'rgb(226, 232, 240)') throw new Error('Icon not greyed');
  const icon = { filter: tile.filter, opacity: tile.opacity, background: tile.backgroundColor };
  if (phone) return {
    icon, name: textContrast('.truncate'), reason: textContrast('[data-testid="mobile-unavailable-application-reason"]'),
  };
  return {
    icon, name: textContrast('h3'), version: textContrast('[data-testid="application-unavailable-version"]'),
    info: textContrast('[data-testid="application-unavailable-why"]', 3), update: textContrast('[data-testid="application-unavailable-update"]'),
    menu: dots(), shadow: getComputedStyle(root).boxShadow,
  };
}, phone);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (condition, message, detail) => { if (!condition) throw new Error(`${message}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`); };
const waitFor = async (description, fn) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) { try { const value = await fn(); if (value) return value; } catch { /* retry */ } await sleep(250); }
  throw new Error(`Timed out waiting for ${description}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer(); socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log); child.once('close', () => log.end());
  return child;
};
const stop = async child => {
  if (!child) return;
  const signal = name => { try { process.kill(-child.pid, name); } catch { child.kill(name); } };
  if (!exited(child)) { signal('SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]); }
  if (!exited(child)) { signal('SIGKILL'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]); }
};
const childEnv = (home, extra) => ({
  ...Object.fromEntries(['PATH', 'TMPDIR', 'LANG', 'USER', 'LOGNAME', 'SHELL', 'GOMAXPROCS', 'UV_THREADPOOL_SIZE', 'RAYON_NUM_THREADS'].filter(key => process.env[key]).map(key => [key, process.env[key]])),
  HOME: home, ...extra,
});
const kase = async (id, title, fn) => {
  try { results.push({ id, title, status: 'pass', detail: await fn() }); }
  catch (error) { results.push({ id, title, status: 'fail', error: error.message }); }
};
const buildPackage = async (root, label, { id, name, change }) => {
  const packageRoot = path.join(root, `pkg-${label}`);
  const { manifestPath } = buildConfigurationProbePackage({ destination: packageRoot, applicationId: id, fields: [] });
  const manifest = { ...JSON.parse(await fs.readFile(manifestPath, 'utf8')), name };
  await fs.writeFile(manifestPath, `${JSON.stringify(change ? change(manifest) : manifest, null, 2)}\n`);
  return { packageRoot, manifestPath };
};

const fixture = path.join(webDir, 'pages/preview-816.vue');
let ownedRoot, backend, frontend, browser, publisher, wroteFixture;
try {
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-816-render-')));
  const home = path.join(ownedRoot, 'home');
  const dataRoot = path.join(ownedRoot, 'server-data');
  await fs.mkdir(home);
  for (const folder of ['logs', 'memory', 'temp_workspace', 'application-packages']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;

  // Installs.
  const lead = await buildPackage(ownedRoot, 'lead-110', { id: 'lead-radar', name: 'Lead Radar', change: m => ({ ...m, ui: { ...m.ui, frontendSdkContractVersion: '6' } }) });
  const drafts = await buildPackage(ownedRoot, 'drafts', { id: 'drafts-probe', name: 'Drafts Probe', change: m => ({ ...m, manifestVersion: '4' }) });
  const broken = await buildPackage(ownedRoot, 'broken', { id: 'broken-probe', name: 'Broken Probe' });
  await fs.writeFile(broken.manifestPath, '{ not json');
  const folder = await buildPackage(ownedRoot, 'folder', { id: 'folder-probe', name: 'Folder Probe' });
  await fs.cp(path.join(folder.packageRoot, 'applications'), path.join(broken.packageRoot, 'applications'), { recursive: true });
  const repair = await buildPackage(ownedRoot, 'inbox', { id: 'inbox', name: 'Inbox Sorter' });
  const clean = path.join(ownedRoot, 'inbox.tar.gz');
  await create({ gzip: true, file: clean, cwd: repair.packageRoot, portable: true }, ['applications']);
  const cleanBytes = await fs.readFile(clean);
  await fs.writeFile(repair.manifestPath, '{ broken');
  const future = await buildPackage(ownedRoot, 'future', { id: 'pulse', name: 'Pulse Board', change: m => ({ ...m, manifestVersion: '6' }) });
  const old = await buildPackage(ownedRoot, 'old', { id: 'ledger', name: 'Draft Ledger', change: m => ({ ...m, manifestVersion: '4' }) });
  const now = new Date().toISOString();
  await fs.writeFile(path.join(dataRoot, 'application-packages', 'registry.json'), JSON.stringify([
    { packageId: 'application-listing:acme/lead-radar', rootPath: lead.packageRoot, sourceKind: 'LISTING', listingId: 'acme/lead-radar', name: 'Lead Radar', version: '1.1.0', createdAt: now, updatedAt: now },
    ...[[repair, 'inbox', 'Inbox Sorter'], [old, 'ledger', 'Draft Ledger'], [future, 'pulse', 'Pulse Board']].map(([pkg, id, name]) =>
      ({ packageId: 'application-listing:acme/' + id, rootPath: pkg.packageRoot, sourceKind: 'LISTING', listingId: 'acme/' + id,
        name, version: '1.0.0', createdAt: now, updatedAt: now })),
    { packageId: 'application-file:drafts-probe', rootPath: drafts.packageRoot, sourceKind: 'FILE', fileName: 'drafts-probe-0.9.0.tar.gz', createdAt: now, updatedAt: now },
  ], null, 2));

  // The publisher: Lead Radar 1.2.0, a runnable package.
  const v12 = await buildPackage(ownedRoot, 'lead-120', { id: 'lead-radar', name: 'Lead Radar' });
  const archive = path.join(ownedRoot, 'lead-radar-1.2.0.tar.gz');
  await create({ gzip: true, file: archive, cwd: v12.packageRoot, portable: true }, ['applications']);
  const archiveBytes = await fs.readFile(archive);
  const tls = path.join(ownedRoot, 'tls');
  await fs.mkdir(tls);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
    '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore' });
  const keys = generateKeyPairSync('ed25519');
  const files = new Map();
  publisher = https.createServer({ key: readFileSync(path.join(tls, 'key.pem')), cert: readFileSync(path.join(tls, 'cert.pem')) }, async (request, response) => {
    const body = files.get(request.url);
    if (request.url.endsWith('.tar.gz')) await sleep(900);
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise(resolve => publisher.listen(0, '127.0.0.1', resolve));
  const publisherUrl = `https://127.0.0.1:${publisher.address().port}`;
  files.set('/lead-radar-1.2.0.tar.gz', archiveBytes);
  files.set('/inbox.tar.gz', cleanBytes);
  const entry = (id, name, requires = {}, minimumAutoByteus = null) => ({
    id: 'acme/' + id, name, description: name + ' preview.', publisher: 'Acme Labs', version: '1.0.0', icon: ICON,
    requires, minimumAutoByteus, packageUrl: publisherUrl + '/' + id + '.tar.gz', sha256: 'a'.repeat(64),
  });
  const list = Buffer.from(JSON.stringify({ applications: [
    { ...entry('lead-radar', 'Lead Radar'), version: '1.2.0',
      packageUrl: publisherUrl + '/lead-radar-1.2.0.tar.gz', sha256: createHash('sha256').update(archiveBytes).digest('hex') },
    { ...entry('inbox', 'Inbox Sorter'), sha256: createHash('sha256').update(cleanBytes).digest('hex') },
    entry('ledger', 'Draft Ledger', { manifestVersion: '4' }, '1.5.16-beta.9'),
    entry('pulse', 'Pulse Board', { manifestVersion: '6' }, '1.5.17'),
    entry('quill', 'Quill Ledger', { manifestVersion: '6' }, '9.9.9'),
    entry('notes', 'Field Notes', { frontendSdkContractVersion: '6' }, '1.5.16-beta.9'),
    entry('extra', 'Tide Planner', { newKey: '1' }, 'bad'),
  ] }));
  files.set('/applications-listing.json', list);
  files.set('/applications-listing.json.sig', Buffer.from(sign(null, list, keys.privateKey).toString('base64')));

  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');
  const backendEnv = childEnv(home, {
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: broken.packageRoot,
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  });
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false); });
  const graphql = async (query, headers = ownerHeaders({ 'content-type': 'application/json' })) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers, body: JSON.stringify({ query }) });
    return response.json();
  };
  const UNAVAILABLE = '{ listUnavailableApplications { applicationId packageId name installedVersion sourceKind removable listingId fileName refusal detail } listApplications { name packageId } }';

  await kase('R01', 'The node lists the refused applications, joined with their registry entries (owner)', async () => {
    const body = await graphql(UNAVAILABLE);
    assert(!body.errors, 'no errors', body.errors);
    const rows = body.data.listUnavailableApplications.map(({ detail, ...row }) => ({ ...row, detail: detail ? 'present' : null }));
    assert(JSON.stringify(rows.map(row => [row.name, row.sourceKind, row.refusal, row.removable])) === JSON.stringify([
      ['broken-probe', 'LOCAL_PATH', 'INVALID', true], ['Draft Ledger', 'LISTING', 'MADE_FOR_OLDER_AUTOBYTEUS', true],
      ['Drafts Probe', 'FILE', 'MADE_FOR_OLDER_AUTOBYTEUS', true], ['Inbox Sorter', 'LISTING', 'INVALID', true],
      ['Lead Radar', 'LISTING', 'MADE_FOR_OLDER_AUTOBYTEUS', true], ['Pulse Board', 'LISTING', 'NEEDS_NEWER_AUTOBYTEUS', true],
    ]), 'six refused installs by name', rows);
    const listing = (await graphql('{ applicationListing(refresh: true) { status items { listingId version installedVersion updateAvailable needsNewerAutoByteus madeForOlderAutoByteus minimumAutoByteus } } }')).data?.applicationListing;
    const field = listing.items.find(i => i.listingId === 'acme/notes');
    assert(field.madeForOlderAutoByteus && !field.needsNewerAutoByteus && field.minimumAutoByteus === null, 'older listing direction');
    return { unavailable: rows, runnable: body.data.listApplications.map(app => app.name), listing };
  });

  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  let phoneCredential;
  const ownerRows = (await graphql(UNAVAILABLE)).data.listUnavailableApplications;
  await kase('R02', 'A paired phone\'s credential reads the same list, with no node message', async () => {
    assert((await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'phone access on');
    const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'tailscale', serverBaseUrl: 'https://desktop.tailnet.ts.net/mobile', serverName: 'Render Node' });
    const exchange = await rest('POST', '/remote-access/pairing-exchanges', { pairingCode: pairing.body.payload.pairingCode, serverBaseUrl: String(pairing.body.mobileUrl).split('?', 1)[0], deviceName: 'Render Phone' });
    assert(exchange.status === 201 || exchange.status === 200, 'pairing exchange', exchange.status);
    phoneCredential = exchange.body.credential;
    const body = await graphql(UNAVAILABLE, { 'content-type': 'application/json', authorization: `Bearer ${phoneCredential}` });
    assert(!body.errors, 'no errors', body.errors?.map(e => e.extensions?.code ?? e.message));
    const rows = body.data.listUnavailableApplications;
    assert(rows.length === 6 && rows.every(row => row.detail === null), 'six rows, detail null', rows.map(row => [row.name, row.detail]));
    assert(rows.every((row, i) => row.applicationId === ownerRows[i].applicationId && row.packageId === ownerRows[i].packageId),
      'SR-004: canonical IDs identical for phone and owner');
    assert(ownerRows.every(row => row.detail), 'owner has diagnostic text');
    return { canonicalIdsEqual: true, rows: rows.map(row => [row.name, row.refusal, row.sourceKind, row.detail]) };
  });

  // Render the product screen within a Nuxt preview route. The phone shell itself is tested downstream.
  await fs.writeFile(fixture, `<script setup lang="ts">
import MobileApplicationsScreen from '~/components/mobile/applications/MobileApplicationsScreen.vue'
definePageMeta({ layout: false })
const opened = ref('')
</script>
<template>
  <div :data-preview-opened="opened">
    <MobileApplicationsScreen node-name="Preview" :connected="true" :in-pane="false" @open="opened = $event" />
  </div>
</template>`, { flag: 'wx' });
  wroteFixture = true;
  frontend = start(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    childEnv(home, { NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl, NUXT_TELEMETRY_DISABLED: '1' }), path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return fetch(`${frontendUrl}/rest/health`).then(r => r.ok).catch(() => false); });
  await waitForDevServerReady(frontendUrl, { timeoutMs });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage', '--renderer-process-limit=3'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 1100 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('pageerror', error => browserErrors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') browserErrors.push(`console: ${message.text()}`); });
  const t = id => `[data-testid="${id}"]`;
  const card = name => page.locator(t('application-unavailable-card')).filter({ has: page.locator('h3', { hasText: new RegExp(`^${name}$`) }) });
  const text = async locator => (await locator.first().innerText()).replace(/\s+/g, ' ').trim();
  const openPage = async () => {
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      if (await page.locator(t('applications-installed')).waitFor({ timeout: 45000 }).then(() => true).catch(() => false)) return attempt;
    }
    throw new Error('the page never opened');
  };

  await kase('R03', 'Desktop owner window: every card with its words; the listing install offers Update to 1.2.0', async () => {
    const attempts = await openPage();
    await card('Lead Radar').waitFor({ timeout: timeoutMs });
    await page.locator(`${t('application-available-card')}, ${t('applications-listing-offline')}, ${t('applications-listing-unverified')}, ${t('applications-all-installed')}, ${t('applications-listing-empty')}, ${t('applications-listing-error')}`).first().waitFor({ timeout: timeoutMs });
    await sleep(1500);
    await page.screenshot({ path: path.join(outputDir, 'R03-desktop-owner-first.png'), fullPage: true });
    const leadNow = await text(card('Lead Radar'));
    const listNow = await text(page.locator(t('applications-available'))).catch(() => '(no Available section)');
    assert(await card('Lead Radar').locator(t('application-unavailable-update')).count() === 1, 'Lead Radar offers Update', { leadNow, listNow });
    const names = await page.locator(`${t('applications-installed')} h3`).allInnerTexts();
    const screenshot = name => page.screenshot({ path: path.join(outputDir, name + '.png'), fullPage: true });
    const check = async (name, action, words) => {
      const current = card(name);
      const buttons = current.locator('.border-t button');
      assert(await buttons.count() === (action ? 1 : 0), 'exactly the actionable footer ' + name);
      if (action) assert((await text(buttons)).replaceAll(' ', '') === action.replaceAll(' ', ''), 'action ' + name, await text(buttons));
      const info = current.locator(t('application-unavailable-why'));
      await info.hover();
      const tooltip = page.getByRole('tooltip');
      await tooltip.waitFor();
      await info.click();
      await page.mouse.move(2, 2);
      await sleep(230);
      const message = (await tooltip.locator('p').allInnerTexts()).slice(0, -1);
      assert(JSON.stringify(message) === JSON.stringify(words), 'reason ' + name, message);
      assert(await tooltip.locator('[lang=en]').count() === 1, 'owner diagnostic');
      await screenshot('R03-' + name.replaceAll(' ', '-'));
      await page.keyboard.press('Escape');
      await tooltip.waitFor({ state: 'hidden' });
      return { name, action, message };
    };
    assert(names.length === 7 && names.join() === [...names].sort((a,b) => a.localeCompare(b)).join(), 'mixed installed order', names);
    const lead = card('Lead Radar');
    assert(await text(lead.locator(t('application-unavailable-version'))) === '1.1.0', 'bare version');
    const available = await text(page.locator(t('applications-available')));
    for (const phrase of ['Needs AutoByteus 9.9.9+', 'Made for an older AutoByteus', 'Needs a newer AutoByteus']) assert(available.includes(phrase), phrase, available);
    assert(await page.locator(t('application-available-install')).count() === 0, 'no incompatible install');
    assert(await page.locator(t('application-unavailable-card')).locator('img, details').count() === 0, 'neutral tiles, no details');
    const contrast = await inspectContrast(lead);
    const working = await inspectContrast(page.locator(t('application-card')).first());
    const menuButton = lead.locator(t('application-card-menu-button'));
    await menuButton.hover();
    await sleep(300);
    const hover = await menuButton.evaluate(el => getComputedStyle(el).backgroundColor);
    assert(hover === 'rgb(226, 232, 240)', 'slate-200 hover', hover);
    await screenshot('R03-desktop-owner');
    const popovers = [];
    popovers.push(await check('Lead Radar', 'Update 1.2.0', ['Made for an older AutoByteus.']));
    popovers.push(await check('Draft Ledger', '', ['Made for an older AutoByteus.', 'No new version yet.']));
    popovers.push(await check('Inbox Sorter', 'Reinstall', ['Its files are damaged.']));
    popovers.push(await check('Pulse Board', 'Update AutoByteus 1.5.17+', ['Needs AutoByteus 1.5.17+.']));
    await card('Drafts Probe').locator(t('application-unavailable-reinstall')).click();
    await page.locator(t('application-file-choose')).waitFor();
    assert(await page.locator(t('application-file-choose')).evaluate(el => el === document.activeElement), 'file choice focus');
    await screenshot('R03-file');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1024, height: 900 });
    await screenshot('R03-narrow');
    await page.setViewportSize({ width: 1280, height: 1100 });
    return { attempts, names, popovers, available, contrast, working, hover };
  });

  for (const [id, locale, reason] of [
    ['R07', 'en-US', 'Its files are damaged.'],
    ['R09', 'zh-CN', '文件已损坏。'],
  ]) await kase(id, `MobileApplicationsScreen at 390x844, paired phone (${locale}); tap refused apps`, async () => {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale,
      extraHTTPHeaders: { authorization: `Bearer ${phoneCredential}` } });
    try {
      if (locale === 'zh-CN') await mobile.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'));
      const screen = await mobile.newPage();
      screen.on('pageerror', error => browserErrors.push(`pageerror(mobile): ${error.message}`));
      screen.on('console', message => { if (message.type() === 'error') browserErrors.push(`console(mobile): ${message.text()}`); });
      await screen.goto(`${frontendUrl}/preview-816`, { waitUntil: 'domcontentloaded' });
      const list = screen.locator(t('mobile-applications-list'));
      const row = list.locator('li').filter({ hasText: 'Lead Radar' });
      await row.waitFor({ timeout: 35000 });
      const rows = await list.locator('li').allInnerTexts();
      assert(rows.length === 7 && rows[0].includes('Folder Probe'), 'runnable then refused', rows);
      if (locale === 'en-US') assert((await text(row)).includes('Made for an older AutoByteus.'), 'phone reason', rows);
      const damaged = list.locator('li').filter({ hasText: 'broken-probe' });
      assert(await text(damaged.locator(t('mobile-unavailable-application-reason'))) === reason, 'invalid files reason', rows);
      assert(!rows.join().includes('computer') && !rows.join().includes('电脑'), 'no desktop instructions');
      await damaged.tap();
      assert(await row.locator('button').count() === 0, 'not a button');
      await row.tap();
      assert(await screen.locator('[data-preview-opened]').getAttribute('data-preview-opened') === '', 'no open event');
      assert(await screen.locator(t('mobile-applications-scroll')).evaluate(el => el.scrollWidth <= el.clientWidth), 'no horizontal overflow');
      await screen.screenshot({ path: path.join(outputDir, id + '-mobile.png') });
      return { rows, opened: false, overflow: false, contrast: await inspectContrast(row, true) };
    } finally { await mobile.close(); }
  });

  await kase('R04', 'Update to 1.2.0: Updating…, then Lead Radar is a normal card with the same package id', async () => {
    await card('Lead Radar').locator(t('application-unavailable-update')).click();
    const busy = await card('Lead Radar').locator(t('application-unavailable-busy')).innerText({ timeout: 5000 }).catch(() => '(update finished before the busy state was read)');
    await page.locator(t('application-card')).filter({ has: page.locator('h3', { hasText: /^Lead Radar$/ }) }).waitFor({ timeout: timeoutMs });
    assert(await card('Lead Radar').count() === 0, 'no refused card left for Lead Radar');
    const body = await graphql(UNAVAILABLE);
    const leadApp = body.data.listApplications.find(app => app.name === 'Lead Radar');
    assert(leadApp?.packageId === 'application-listing:acme/lead-radar', 'same package id', leadApp);
    await page.screenshot({ path: path.join(outputDir, 'R04-after-update.png'), fullPage: true });
    return { busy, leadApp, stillRefused: body.data.listUnavailableApplications.map(row => row.name) };
  });

  await kase('R05', 'zh-CN: the refused cards read in Chinese with no raw message keys', async () => {
    const zhContext = await browser.newContext({ viewport: { width: 1280, height: 1100 }, locale: 'zh-CN', timezoneId: 'UTC' });
    await attachToBrowserContext(zhContext);
    await zhContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
    const zhPage = await zhContext.newPage();
    zhPage.on('pageerror', error => browserErrors.push(`pageerror(zh): ${error.message}`));
    await zhPage.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const drafts = zhPage.locator(t('application-unavailable-card')).filter({ has: zhPage.locator('h3', { hasText: /^Drafts Probe$/ }) });
    await drafts.waitFor({ timeout: timeoutMs });
    const all = await text(zhPage.locator(t('applications-installed')));
    assert(!/applicationsPage\./.test(all), 'no raw keys', all);
    const draftsText = await text(drafts);
    assert(/重新安装/.test(draftsText) && /文件/.test(draftsText), 'Drafts Probe in Chinese', draftsText);
    const damaged = zhPage.locator(t('application-unavailable-card')).filter({ hasText: 'broken-probe' });
    await damaged.locator(t('application-unavailable-why')).click();
    const reason = await text(zhPage.getByRole('tooltip').locator('p'));
    assert(reason === '文件已损坏。', 'zh-CN owner popover', reason);
    await zhPage.screenshot({ path: path.join(outputDir, 'R05-zh.png'), fullPage: true });
    await zhContext.close();
    return { drafts: draftsText, invalid: reason };
  });

  await kase('R06', 'A non-owner sees only the reason and why there is no action', async () => {
    assert(phoneCredential, 'R02 paired a phone');
    const phoneContext = await browser.newContext({ viewport: { width: 1280, height: 1100 }, locale: 'en-US', timezoneId: 'UTC' });
    await phoneContext.setExtraHTTPHeaders({ authorization: `Bearer ${phoneCredential}` });
    await phoneContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
    const phonePage = await phoneContext.newPage();
    const phoneErrors = [];
    phonePage.on('pageerror', error => phoneErrors.push(`pageerror: ${error.message}`));
    phonePage.on('console', message => { if (message.type() === 'error') phoneErrors.push(`console: ${message.text()}`); });
    await phonePage.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const cards = phonePage.locator(t('application-unavailable-card'));
    await phonePage.locator(t('applications-owner-note')).waitFor({ timeout: timeoutMs });
    await cards.first().waitFor({ timeout: timeoutMs });
    const texts = (await cards.allInnerTexts()).map(value => value.replace(/\s+/g, ' ').trim());
    assert(texts.length === 5 && await cards.locator('button').count() === 5, 'only info buttons', texts);
    await cards.first().locator(t('application-unavailable-why')).click();
    const why = await text(phonePage.getByRole('tooltip'));
    assert(why.includes("Only the node's owner can fix it.") && await phonePage.locator('[role=tooltip] [lang=en]').count() === 0, 'no detail', why);
    assert(await cards.locator(t('application-unavailable-version')).count() === 0, 'no subtitle');
    await phonePage.screenshot({ path: path.join(outputDir, 'R06-not-owner.png'), fullPage: true });
    await phoneContext.close();
    // The owner reads the phone does not make (the page's own) are refused as expected; anything else is a finding.
    assert(!phoneErrors.length, 'no non-owner browser errors', phoneErrors);
    return { texts, browserErrorsOfThisWindow: phoneErrors };
  });
  await kase('R10', 'Same-version listing repair in place', async () => {
    const target = card('Inbox Sorter');
    await target.locator(t('application-unavailable-reinstall')).click();
    const busy = await text(target.locator(t('application-unavailable-busy')));
    await page.screenshot({ path: path.join(outputDir, 'R10-busy.png') });
    assert(busy === 'Reinstalling…', 'busy', busy);
    await page.locator(t('application-card')).filter({ hasText: 'Inbox Sorter' }).waitFor({ timeout: 20000 });
    const app = (await graphql(UNAVAILABLE)).data.listApplications.find(row => row.name === 'Inbox Sorter');
    assert(app?.packageId === 'application-listing:acme/inbox', 'same package');
    await page.screenshot({ path: path.join(outputDir, 'R10-repaired.png') });
    return { busy, app };
  });
  await kase('R08', 'The owner removes the mixed folder from its refused card', async () => {
    const folderId = ownerRows.find(row => row.name === 'broken-probe').packageId;
    await card('broken-probe').locator(t('application-card-menu-button')).click();
    await page.locator(t('application-card-remove')).click();
    const dialog = await text(page.locator(t('application-remove-dialog')));
    assert(dialog.includes('Folder Probe') && dialog.includes('broken-probe'), 'both names in confirmation', dialog);
    await page.screenshot({ path: path.join(outputDir, 'R08-remove.png') });
    await page.locator(t('application-remove-confirm')).click();
    await card('broken-probe').waitFor({ state: 'detached', timeout: 15000 });
    const data = (await graphql(UNAVAILABLE)).data;
    const all = [...data.listApplications, ...data.listUnavailableApplications];
    assert(!all.some(app => app.packageId === folderId) && all.some(app => app.name === 'Lead Radar'), 'only the target install removed');
    assert(existsSync(broken.manifestPath), 'folder stays on disk');
    return { dialog, remaining: all.map(app => app.name), folderPreserved: true };
  });
  await kase('R11', 'Update AutoByteus opens the host recovery route', async () => {
    await card('Pulse Board').locator(t('application-unavailable-updateAutoByteus')).click();
    await page.waitForURL(/(settings[?]section=updates|nodes)$/, { timeout: 25000 });
    const route = new URL(page.url());
    await sleep(700);
    await page.screenshot({ path: path.join(outputDir, 'R11-route.png') });
    return { route: route.pathname + route.search };
  });
} catch (error) {
  results.push({ id: 'setup', status: 'fail', error: error.stack ?? String(error) });
} finally {
  await browser?.close().catch(() => undefined);
  await stop(frontend);
  if (wroteFixture) await fs.unlink(fixture);
  await stop(backend);
  await new Promise(resolve => (publisher ? publisher.close(resolve) : resolve()));
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true });
  const failed = results.filter(result => result.status !== 'pass');
  await fs.writeFile(path.join(outputDir, 'render-check.json'), `${JSON.stringify({ results, browserErrors }, null, 2)}\n`);
  console.log(JSON.stringify({ results: results.map(r => `${r.id} ${r.status}${r.error ? `: ${r.error.split('\n')[0]}` : ''}`), browserErrors: browserErrors.length }, null, 2));
  process.exitCode = failed.length || browserErrors.length ? 1 : 0;
}
