// API-68-20 (autobyteus-68 AC-009): how long opening an application takes, on the build of one checkout.
//
//   node open-timing-before-after.mjs <checkout> <branch worktree> <output.json> <modes: now,slow,never>
//
// <checkout> supplies the server build, the web app (Nuxt dev server) and the phone bundle; the two test applications
// (teams on Codex) are built by the branch worktree's phone helper, so both builds open the very same packages.
// `codex` is the scripted Codex behind a wrapper that answers at once (now), 3 s after each start (slow) or never (never).
// For each mode: a fresh node imports the applications while Codex answers, is restarted with the mode in force, and then
//   phone (390×844, paired):  Applications list → tap → the application's page open and ready
//   desktop (Studio):         the application's page → Enter on → Enter → the application shown
// with the node's own requests (the setup view, and ensure-ready = the application's own program start) timed beside them.
// No account, no network, own folders and loopback ports; every process it starts, it stops.
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, branch, outputFile, modeList = 'now,slow,never'] = process.argv.slice(2);
const CAP_MS = 150_000;
const PHONE_HOST = '192.168.77.31';
const webDir = path.join(checkout, 'autobyteus-web');
const serverDir = path.join(checkout, 'autobyteus-server-ts');
const fixtures = path.join(webDir, 'tests/e2e/fixtures');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential } = await import(pathToFileURL(path.join(fixtures, 'probe-node-access.mjs')).href);
const { waitForDevServerReady } = await import(pathToFileURL(path.join(fixtures, 'dev-server-ready.mjs')).href);
const { importPhoneProbeApplications } = await import(pathToFileURL(path.join(branch, 'autobyteus-web/tests/e2e/phone/mobile-applications-781-cases.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'a68-timing-')));
const logs = path.join(path.dirname(outputFile), `${path.basename(outputFile, '.json')}-logs`);
await fs.mkdir(logs, { recursive: true });
const children = [];
const stop = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const signal = name => { try { process.kill(-child.pid, name); } catch { /* gone */ } };
  signal('SIGTERM');
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(10_000)]);
  signal('SIGKILL');
};
const start = (command, args, cwd, env, logName) => {
  const log = createWriteStream(path.join(logs, logName), { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  children.push(child);
  return child;
};

// `codex`: a wrapper that reads the mode at each start.
const bin = path.join(root, 'bin');
const real = path.join(root, 'real');
const state = path.join(root, 'state');
for (const folder of [bin, real, state]) await fs.mkdir(folder);
await fs.symlink(path.join(branch, 'autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs'), path.join(real, 'codex'));
const codex = path.join(bin, 'codex');
const starts = path.join(state, 'codex-starts.log');
await fs.writeFile(codex, `#!/bin/sh
mode=$(cat '${state}/mode')
echo "$$ $mode $*" >> '${starts}'
case "$mode" in
  never) exec sleep 600 ;;
  slow) sleep 3 ;;
esac
exec '${real}/codex' "$@"
`, { mode: 0o755 });
const setMode = mode => fs.writeFile(path.join(state, 'mode'), mode);
const startLines = () => fs.readFile(starts, 'utf8').then(t => t.split('\n').filter(Boolean), () => []);
await fs.writeFile(path.join(state, 'codex-account'), 'signedIn');

const result = { checkout: path.basename(checkout), startedAt: new Date().toISOString(), capMs: CAP_MS, modes: {} };
const save = () => fs.writeFile(outputFile, `${JSON.stringify(result, null, 2)}\n`);
let browser = null;
try {
  const frontendPort = await freePort();
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendPort = await freePort();
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const phoneOrigin = `http://${PHONE_HOST}:${backendPort}`;
  let frontend = null;
  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });

  for (const mode of modeList.split(',')) {
    const facts = result.modes[mode] = {};
    const data = path.join(root, mode, 'data');
    const home = path.join(root, mode, 'home');
    await fs.mkdir(data, { recursive: true });
    await fs.mkdir(home, { recursive: true });
    await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
    const env = withNodeCredential({ PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), APP_ENV: 'development',
      AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, CODEX_APP_SERVER_COMMAND: codex,
      FAKE_RUNTIME_STATE_DIR: state, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' });
    const startNode = async () => {
      const began = Date.now();
      const child = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', data],
        serverDir, env, `node-${mode}.log`);
      while (!await fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false)) {
        if (child.exitCode !== null) throw new Error(`node exited ${child.exitCode}`);
        if (Date.now() - began > 300_000) throw new Error('node did not start in 300 s');
        await sleep(250);
      }
      return { child, ms: Date.now() - began };
    };
    const gql = async (query, variables) => {
      const body = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
      if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
      return body.data;
    };
    const rest = async (method, route, body) => {
      const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
      return { status: response.status, body: await response.json().catch(() => null) };
    };

    // 1. Install while Codex answers.
    await setMode('now');
    let node = await startNode();
    const { app } = await importPhoneProbeApplications({ gql, packagesRoot: path.join(root, mode, 'packages'), linkUrl: `${backendUrl}/unused`,
      specs: [{ localId: 'open-phone', name: 'Open Phone', runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna' },
        { localId: 'open-desktop', name: 'Open Desktop', runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna' }] });
    if (!frontend) {
      frontend = start(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
        { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl, NUXT_TELEMETRY_DISABLED: '1' }, 'frontend.log');
      while (!await fetch(`${frontendUrl}/rest/health`).then(r => r.ok).catch(() => false)) await sleep(500);
      await waitForDevServerReady(frontendUrl, { timeoutMs: 300_000 });
    }
    const desktopContext = async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US' });
      await attachToBrowserContext(context);
      await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
      return context;
    };
    // Warm the dev server up: it compiles each screen on its first visit.
    {
      const context = await desktopContext();
      const page = await context.newPage();
      for (let attempt = 0; attempt < 6; attempt += 1) {
        await page.goto(`${frontendUrl}/applications/${encodeURIComponent(app['open-desktop'])}`, { timeout: 300_000 });
        if (await page.locator('[data-testid="application-team-run-settings"]').waitFor({ timeout: 90_000 }).then(() => true, () => false)) break;
      }
      await context.close();
    }
    await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
    await stop(node.child);

    // 2. Restart with the mode in force and measure.
    await setMode(mode);
    const startsBefore = (await startLines()).length;
    node = await startNode();
    facts.nodeStartMs = node.ms;
    const timed = (page, into) => {
      const begun = new Map();
      const name = url => (url.includes('execution-resource-configurations') ? 'setupView' : url.includes('/backend/ensure-ready') ? 'ensureReady' : null);
      page.on('request', (request) => { const n = name(request.url()); if (n && request.method() !== 'OPTIONS') begun.set(request, { n, at: Date.now() }); });
      const done = (request, status) => { const b = begun.get(request); if (b) { (into[b.n] ??= []).push({ ms: Date.now() - b.at, status }); begun.delete(request); } };
      page.on('requestfinished', async (request) => done(request, (await request.response())?.status() ?? null));
      page.on('requestfailed', request => done(request, 'failed'));
      return () => { for (const b of begun.values()) (into[b.n] ??= []).push({ ms: Date.now() - b.at, status: 'still open' }); };
    };
    const within = async (label, fn) => {
      try { return await fn(); } catch (error) { if (/Timeout/.test(String(error))) return `> ${CAP_MS} (${label} not reached)`; throw error; }
    };

    // Phone.
    {
      const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Timing Node', trustedPrivateHttpAcknowledged: true });
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
      const page = await context.newPage();
      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
      await page.locator('[data-testid="mobile-run-list"]').waitFor({ timeout: 60_000 });
      await page.locator('[data-testid="mobile-menu-button"]').click();
      await page.locator('[data-testid="mobile-menu-applications"]').click();
      const row = page.locator(`[data-testid="mobile-application-row-${app['open-phone']}"]`);
      await row.waitFor({ timeout: 60_000 });
      const phone = facts.phone = { requests: {} };
      const flush = timed(page, phone.requests);
      const tapped = await page.evaluate(() => performance.now());
      await row.click();
      phone.tapToPageOpenMs = await within('the application page', async () => Math.round(await (await page.waitForFunction(() => {
        const shown = document.querySelector('[data-testid="mobile-application-screen"]')?.getAttribute('data-state');
        return shown === 'open' ? performance.now() : null;
      }, null, { polling: 'raf', timeout: CAP_MS })).jsonValue() - tapped));
      phone.screenAtEnd = await page.evaluate(() => document.querySelector('[data-testid="mobile-application-screen"]')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 200) ?? null);
      await page.screenshot({ path: path.join(logs, `phone-${mode}.png`) });
      flush();
      await context.close();
    }
    // Desktop.
    {
      const context = await desktopContext();
      const page = await context.newPage();
      const desktop = facts.desktop = { requests: {} };
      const flush = timed(page, desktop.requests);
      const opened = Date.now();
      await page.goto(`${frontendUrl}/applications/${encodeURIComponent(app['open-desktop'])}`, { waitUntil: 'commit', timeout: CAP_MS });
      const at = find => page.waitForFunction(find, null, { polling: 'raf', timeout: CAP_MS }).then(handle => handle.jsonValue());
      desktop.pageToSetupShownMs = await within('the setup', async () => Math.round(await at(() => (document.querySelector('[data-testid="application-team-run-settings"]') ? performance.now() : null))));
      desktop.pageToEnterOnMs = await within('Enter on', async () => Math.round(await at(() => {
        const button = document.querySelector('[data-testid="application-page-enter"]');
        return button && !button.disabled ? performance.now() : null;
      })));
      await page.screenshot({ path: path.join(logs, `desktop-${mode}-enter.png`) });
      if (typeof desktop.pageToEnterOnMs === 'number') {
        const pressed = await page.evaluate(() => performance.now());
        await page.locator('[data-testid="application-page-enter"]').click();
        desktop.enterToApplicationMs = await within('the application', async () => Math.round(await at(() => (document.querySelector('[data-testid="application-full-mode"] iframe') ? performance.now() : null)) - pressed));
      }
      desktop.wallMs = Date.now() - opened;
      await page.screenshot({ path: path.join(logs, `desktop-${mode}-end.png`) });
      flush();
      await context.close();
    }
    facts.codexStartsInMeasuredRun = (await startLines()).slice(startsBefore).map(line => line.split(' ').slice(2).join(' '));
    await stop(node.child);
    await save();
    console.log(mode, JSON.stringify(facts));
  }
} finally {
  await browser?.close().catch(() => undefined);
  for (const child of children) await stop(child);
  // The never-answering stand-ins this run started.
  for (const line of await startLines()) {
    const pid = Number(line.split(' ')[0]);
    const command = await fs.readFile(`/proc/${pid}/cmdline`, 'utf8').catch(() => '');
    if (command.startsWith('sleep\u0000600')) process.kill(pid, 'SIGKILL');
  }
  result.finishedAt = new Date().toISOString();
  await save();
  if (root.startsWith(path.join(os.tmpdir(), 'a68-timing-'))) await fs.rm(root, { recursive: true, force: true });
}
