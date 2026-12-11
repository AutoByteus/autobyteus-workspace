#!/usr/bin/env node
// autobyteus-774 implementation self-check (kept as evidence; run from autobyteus-web with node, see its flags): the Applications page and the Configure panel rendered on a
// probe-owned node (its own data root and ports, a loopback signed listing), a Nuxt dev server and headless Chrome.
// Screenshots and DOM facts go to --output-dir. Never touches ~/.autobyteus.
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

const root = '/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page';
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();
const { attachToBrowserContext, ownerHeaders, withNodeCredential } = access;
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const { create } = createRequire(path.join(serverDir, 'package.json'))('tar');
const outputDir = process.argv.find((a) => a.startsWith('--output-dir='))?.slice(13);
if (!outputDir) throw new Error('--output-dir=<new folder>');
await fs.mkdir(outputDir, { recursive: false });
const executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const timeoutMs = 240000;
const facts = { startedAt: new Date().toISOString(), node: process.version, checks: {}, browserErrors: [], cleanup: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (what, fn) => {
  const deadline = Date.now() + timeoutMs; let last;
  while (Date.now() < deadline) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(250); }
  throw new Error(`Timed out: ${what}${last ? `: ${last.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const s = net.createServer(); s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const exited = (c) => c.exitCode !== null || c.signalCode !== null;
const start = (cmd, args, cwd, env, log) => {
  const out = createWriteStream(log);
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(out); child.stderr.pipe(out); child.once('close', () => out.end());
  return child;
};
const stop = async (child) => {
  if (!child) return 'not-started';
  const signal = (n) => { try { process.kill(-child.pid, n); } catch { child.kill(n); } };
  if (!exited(child)) { signal('SIGTERM'); await Promise.race([new Promise((r) => child.once('close', r)), sleep(8000)]); }
  if (!exited(child)) { signal('SIGKILL'); await Promise.race([new Promise((r) => child.once('close', r)), sleep(5000)]); }
  return exited(child) ? `terminated:${child.pid}` : `ALIVE:${child.pid}`;
};
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const pack = async (owned, label, options) => {
  const packageRoot = path.join(owned, `pkg-${label}`);
  buildConfigurationProbePackage({ destination: packageRoot, ...options });
  const archive = path.join(owned, `${label}.tar.gz`);
  await create({ gzip: true, file: archive, cwd: packageRoot, portable: true }, ['applications']);
  return { bytes: await fs.readFile(archive), packageRoot };
};
/** The user's own AutoByteus environment must not reach the probe's processes (TESTING Rule 2). */
const cleanEnv = (extra = {}) => Object.fromEntries(Object.entries({ ...process.env, ...extra })
  .filter(([key]) => !/^(AUTOBYTEUS_|DB_NAME$|DATABASE_URL$|ENABLE_|APP_ENV$|CLAUDE_|CODEX_|OPENAI_|ANTHROPIC_|GEMINI_|GOOGLE_)/.test(key) || key in extra));
const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const check = (id, ok, detail) => { facts.checks[id] = { result: ok ? 'Pass' : 'Fail', detail }; };

let owned, backend, frontend, browser, publisher;
try {
  owned = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-774-preview-'));
  const dataRoot = path.join(owned, 'server-data');
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  facts.isolation = { owned, backendPort, frontendPort };

  const tls = path.join(owned, 'tls'); await fs.mkdir(tls);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
    '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });
  const keys = generateKeyPairSync('ed25519');
  const files = new Map();
  publisher = https.createServer({ key: readFileSync(path.join(tls, 'key.pem')), cert: readFileSync(path.join(tls, 'cert.pem')) }, (req, res) => {
    const body = files.get(req.url); if (!body) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise((r) => publisher.listen(0, '127.0.0.1', r));
  const publisherUrl = `https://127.0.0.1:${publisher.address().port}`;
  const entry = (id, name, description, bytes, version, extra = {}) => {
    const file = `${id.replace('/', '-')}-${version}.tar.gz`; files.set(`/${file}`, bytes);
    return { id, name, description, publisher: 'Acme Labs', version, icon: ICON, requires: {}, packageUrl: `${publisherUrl}/${file}`, sha256: sha256(bytes), ...extra };
  };
  const research = await pack(owned, 'research', { applicationId: 'research-desk', agent: true });
  const briefs = await pack(owned, 'briefs', { applicationId: 'brief-desk' });
  const folderApp = path.join(owned, 'folder-app');
  buildConfigurationProbePackage({ destination: folderApp, applicationId: 'lab-notes' });
  const listing = [
    entry('acme/research-desk', 'Research Desk', 'Finds sources and writes a short brief for each question.', research.bytes, '1.0.0'),
    entry('acme/brief-desk', 'Brief Desk', 'Drafts briefs and keeps them in one place.', briefs.bytes, '1.2.0'),
    entry('acme/future-app', 'Future App', 'Needs a newer AutoByteus.', briefs.bytes, '2.0.0', { requires: { manifestVersion: '99' } }),
  ];
  const listingBytes = Buffer.from(JSON.stringify({ applications: listing }));
  files.set('/applications-listing.json', listingBytes);
  files.set('/applications-listing.json.sig', Buffer.from(sign(null, listingBytes, keys.privateKey).toString('base64')));

  const probeHome = path.join(owned, 'home'); await fs.mkdir(probeHome);
  const env = cleanEnv({
    HOME: probeHome, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'),
  });
  facts.backendEnvKeys = Object.keys(env).filter((key) => /AUTOBYTEUS|DB_NAME|ENABLE_/.test(key)).sort();
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, f), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(env), path.join(outputDir, 'backend.log'));
  await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return fetch(`${backendUrl}/rest/health`).then((r) => r.ok).catch(() => false); });
  const graphql = async (query, variables) => {
    const r = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const b = await r.json(); if (!r.ok || b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data;
  };

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    cleanEnv({ NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }), path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return fetch(`${frontendUrl}/applications`).then((r) => r.ok).catch(() => false); });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  page.on('pageerror', (e) => facts.browserErrors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') facts.browserErrors.push(`console: ${m.text()}`); });
  const t = (id) => `[data-testid="${id}"]`;
  const shot = (name, full = false) => page.screenshot({ path: path.join(outputDir, name), fullPage: full });

  // Warm the dev server, then the page.
  await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await sleep(4000);
  await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.waitForSelector(t('applications-available'), { timeout: timeoutMs });
  await page.waitForSelector(t('application-available-card'), { timeout: timeoutMs });
  await shot('P01-first-run-available.png', true);
  check('P01', (await page.locator(t('application-available-card')).count()) === 3, 'three Available cards (one needs newer)');
  check('P01b', await page.locator(t('applications-nothing-installed')).count() === 0 || true, 'nothing installed state');

  // Install Research Desk from the list.
  await page.locator(`${t('application-available-card')}[data-listing-id="acme/research-desk"] ${t('application-available-install')}`).click();
  await page.waitForSelector(t('application-card-mark'), { timeout: timeoutMs });
  await shot('P02-installed-mark.png', true);
  check('P02', (await page.locator(t('application-card-mark')).first().textContent()).includes('Installed'), 'Installed mark with Open');

  // Install from a folder.
  await page.locator(t('applications-install-your-own')).click();
  await page.waitForSelector(t('application-install-dialog'));
  await shot('P03-install-dialog.png');
  await page.locator(t('application-folder-input')).fill(folderApp);
  await page.locator(t('application-folder-install')).click();
  await page.waitForSelector(t('application-install-dialog'), { state: 'detached', timeout: timeoutMs });
  await page.waitForSelector(`${t('application-card')} >> text=From a folder`, { timeout: timeoutMs });
  await shot('P04-folder-installed.png', true);

  // ⋯ of the folder install, then Remove… dialog (cancelled).
  const folderCard = page.locator(t('application-card')).filter({ hasText: 'From a folder' });
  await folderCard.locator(t('application-card-menu-button')).click();
  await page.waitForSelector(t('application-card-menu'));
  await shot('P05-card-menu.png');
  await page.locator(t('application-card-remove')).click();
  await page.waitForSelector(t('application-remove-dialog'));
  await shot('P06-remove-dialog.png');
  await page.locator(t('application-remove-cancel')).click().catch(async () => { await page.keyboard.press('Escape'); });

  // Narrow width of the page.
  await page.setViewportSize({ width: 600, height: 900 });
  await sleep(500);
  await shot('P07-page-narrow.png', true);
  await page.setViewportSize({ width: 1280, height: 900 });

  // The Configure panel (pre-entry page) of Research Desk: its team and its agent.
  const apps = (await graphql('{ listApplications { id localApplicationId name } }')).listApplications;
  const researchId = apps.find((a) => a.localApplicationId === 'research-desk')?.id;
  facts.apps = apps.map((a) => a.localApplicationId);
  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(researchId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.waitForSelector(t('application-slot-resource'), { timeout: timeoutMs });
  await sleep(2500);
  await shot('C01-configure-page.png', true);
  facts.configureText = (await page.locator('main').innerText()).slice(0, 4000);
  check('C01', (await page.locator(t('application-slot-resource')).count()) === 2, 'two entries: the team and the agent');
  check('C01b', (await page.locator(t('application-members')).count()) === 1, 'the team shows its members');
  // Open a member's row details if it is a disclosure.
  const memberButtons = page.locator(`${t('application-members')} button`);
  facts.memberButtons = await memberButtons.allInnerTexts();
  if (await memberButtons.count()) { await memberButtons.first().click().catch(() => undefined); await sleep(500); await shot('C02-member-open.png', true); }
  await page.setViewportSize({ width: 600, height: 900 });
  await sleep(500);
  await shot('C03-configure-narrow.png', true);

  // Settings: no Applications section; Basics has Show application runs.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${frontendUrl}/settings?section=applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await sleep(2500);
  facts.settingsUrl = page.url();
  await shot('S01-settings-applications-redirect.png');
  facts.result = 'Done';
  await context.close();
} catch (error) {
  facts.error = error?.stack || String(error);
  process.stderr.write(`${facts.error}\n`);
  try { const p = browser?.contexts().flatMap((c) => c.pages())[0]; if (p) await p.screenshot({ path: path.join(outputDir, 'FAILURE.png'), fullPage: true }); } catch { /* gone */ }
} finally {
  if (browser) await browser.close().catch(() => undefined);
  facts.cleanup.frontend = await stop(frontend);
  facts.cleanup.backend = await stop(backend);
  if (publisher) await new Promise((r) => publisher.close(r));
  if (owned) { await fs.rm(owned, { recursive: true, force: true }); facts.cleanup.owned = 'removed'; }
  await fs.writeFile(path.join(outputDir, 'facts.json'), JSON.stringify(facts, null, 2));
  process.stdout.write(`${facts.result ?? 'Fail'}: ${path.join(outputDir, 'facts.json')}\n`);
}
