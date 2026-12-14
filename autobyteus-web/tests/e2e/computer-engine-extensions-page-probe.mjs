#!/usr/bin/env node
// Settings → Extensions on a real node (autobyteus-27 item 5, API-15; AC-001, AC-013; DEC-016): a probe-owned node
// started as the desktop's own node, a development catalog signed with a throwaway key and served on loopback, the
// real Computer Engine package packed from the extensions repository, and its real server part (Lima, a Ubuntu
// cloud image, Docker; Linux x64 only here) driven through the real install/status/actions path with the three
// pinned files served from a probe-owned folder instead of the network (`AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS`;
// the SHA-256 check against each pin still runs on every byte). R2 corrupts its own copy of the Lima pin (the
// smallest of the three, and the first one `prepare()` downloads) to force a real, safe "Failed" install and prove
// AC-001 ("download or check fails → Failed with the reason, nothing half-installed") before restoring it and
// retrying for the real, successful install the rest of the cases need. No Electron: DEC-016's method is the real
// card, dialogs, bridge and installed package frame through sandboxed headless Chrome, both locales.
//
//   node tests/e2e/computer-engine-extensions-page-probe.mjs --extensions-repo=<AutoByteus/autobyteus-extensions checkout>
//     --downloads-cache=<folder with lima-2.3.1-Linux-x86_64.tar.gz, ubuntu-26.04-server-cloudimg-amd64-20261129.img,
//     docker-29.10.2-linux-x86_64.tgz, already verified against server/index.mjs's LINUX_X64_PINS>
//     [--work-dir=<folder on the cache's own filesystem, for a fast hard-link seed>] [--skip-server-build]
//     [--output-dir=<new folder>] [--browser-executable=<chrome>]
//
// Linux x64 only (the pinned file names and the corrupted-pin plan are specific to it; the real install still needs
// /dev/kvm, `limactl` and `qemu` reachable on this host, as earlier real installs in this ticket already used). The
// window is a browser window with a stand-in for the desktop shell (`window.electronAPI`), as `extensions-page-probe.mjs`
// uses for Voice Input (TESTING.md § Browser probes). Nothing under ~/.autobyteus is used; the virtual machine this
// creates lives entirely under the probe's own folder and is gone with it.
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFile, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareOutputDir, probeOutputDir } from './fixtures/probe-output-dir.mjs';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from './fixtures/probe-node-access.mjs';

attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const execFileAsync = promisify(execFile);
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'computer-engine-extensions-page', arg('output-dir')));
const extensionsRepo = arg('extensions-repo');
const downloadsCache = arg('downloads-cache');
const skipServerBuild = process.argv.includes('--skip-server-build');
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], refusedRequests: [], timings: {}, cleanup: {}, error: null,
};

const ID = 'computer-engine';
const LIMA_FILE = 'lima-2.3.1-Linux-x86_64.tar.gz';
const PIN_FILES = Object.freeze([LIMA_FILE, 'ubuntu-26.04-server-cloudimg-amd64-20261129.img', 'docker-29.10.2-linux-x86_64.tgz']);
const LIMA_SHA256 = '7689effbf7725295236084c620d8f6c53e3a5a8d262f14c92fd2e19459e51f13';

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = 30000) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { if (await fn()) return; } catch (error) { lastError = error; }
    await sleep(250);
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
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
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
  for (const signal of ['SIGTERM', 'SIGKILL']) {
    if (exited(child)) break;
    process.kill(-child.pid, signal);
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
const scrubbedEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('ENABLE_') && !key.startsWith('AUTOBYTEUS_')));

/**
 * The development catalog: the real computer-engine package, signed with a throwaway key, on loopback. No update
 * variant is needed here (API-15's scope is the card, dialogs, bridge and page, not Computer Engine's own update).
 */
const startCatalog = async (folder) => {
  const { packExtension } = await import(pathToFileURL(path.join(extensionsRepo, 'scripts', 'pack.mjs')).href);
  const { file, sha256, description } = await packExtension(ID, { outDir: folder });
  const port = await choosePort();
  const base = `http://127.0.0.1:${port}`;
  const keys = generateKeyPairSync('ed25519');
  const files = new Map([[path.basename(file), await fs.readFile(file)]]);
  const catalogBytes = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${base}/${path.basename(file)}`, sha256 }] }));
  files.set('extensions-catalog.json', catalogBytes);
  files.set('extensions-catalog.json.sig', Buffer.from(sign(null, catalogBytes, keys.privateKey).toString('base64')));
  const server = http.createServer((request, response) => {
    const body = files.get(path.basename(new URL(request.url, base).pathname));
    if (!body) { response.statusCode = 404; response.end(); return; }
    response.end(body);
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  evidence.catalog = { url: `${base}/extensions-catalog.json`, packageSha256: sha256 };
  return { server, url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString() };
};

/** A hard link when the cache and the probe's downloads folder share a filesystem (instant, no extra disk); a real copy otherwise. */
const linkOrCopy = async (sourcePath, targetPath) => {
  try { await fs.link(sourcePath, targetPath); } catch (error) {
    if (error.code !== 'EXDEV') throw error;
    await fs.copyFile(sourcePath, targetPath);
  }
};

/** The three pinned files Computer Engine's own `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` reads instead of the network.
 * R2 corrupts the Lima pin's own byte in this folder: it is always a real copy here, never a hard link, so that
 * corruption can never reach --downloads-cache's own file (which every other round of this ticket also reuses). */
const seedDownloads = async (folder) => {
  await fs.mkdir(folder, { recursive: true });
  for (const name of PIN_FILES) {
    assert(existsSync(path.join(downloadsCache, name)), `--downloads-cache is missing ${name}`);
    if (name === LIMA_FILE) await fs.copyFile(path.join(downloadsCache, name), path.join(folder, name));
    else await linkOrCopy(path.join(downloadsCache, name), path.join(folder, name));
  }
  const sha256 = createHash('sha256').update(await fs.readFile(path.join(folder, LIMA_FILE))).digest('hex');
  assert(sha256 === LIMA_SHA256, `the cached Lima pin does not match server/index.mjs's LINUX_X64_PINS (${sha256})`);
};

/** Flips one byte of the probe's own Lima-pin copy (not the cache): the next install of it fails its SHA-256 check. */
const corruptLimaPin = async (folder) => {
  const target = path.join(folder, LIMA_FILE);
  // Never flip a byte of a file this inode shares with --downloads-cache's own copy (DEC-033 safety: the cache is
  // this ticket's shared, reused scratch — seedDownloads() always real-copies this one file, never links it).
  assert((await fs.stat(target)).nlink === 1, `${target} must be this probe's own copy, not a link into --downloads-cache`);
  const handle = await fs.open(target, 'r+');
  try {
    const buffer = Buffer.alloc(1);
    await handle.read(buffer, 0, 1, 16);
    buffer[0] ^= 0xff;
    await handle.write(buffer, 0, 1, 16);
  } finally { await handle.close(); }
};

/** Restores the probe's own Lima-pin copy from the untouched cache (always a real copy, never a link), so the next
 * install succeeds for real without ever writing back into --downloads-cache's own file. */
const restoreLimaPin = async (folder) => fs.copyFile(path.join(downloadsCache, LIMA_FILE), path.join(folder, LIMA_FILE));

const createNode = async (ownedRoot, catalog, downloadsFolder) => {
  const dataRoot = path.join(ownedRoot, 'node');
  for (const folder of ['logs', 'memory', 'temp_workspace', 'home']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const port = await choosePort();
  const url = `http://127.0.0.1:${port}`;
  const env = {
    ...scrubbedEnv(), HOME: path.join(dataRoot, 'home'), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '',
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem,
    // Computer Engine reads this itself (server/index.mjs's download()) instead of fetching its pins from the network.
    AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: downloadsFolder,
  };
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${url}`].join('\n') + '\n');
  return { dataRoot, port, url, env, process: null };
};

let page;
const shot = async name => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true });
};
const text = async testId => (await page.locator(`[data-testid="${testId}"]`).first().innerText()).replace(/\s+/g, ' ').trim();
const kase = async (id, title, body) => {
  const started = Date.now();
  try {
    await body();
    evidence.cases[id] = { title, result: 'Pass', ms: Date.now() - started };
  } catch (error) {
    evidence.cases[id] = { title, result: 'Fail', ms: Date.now() - started, error: error.message };
    await shot(`${id}-failure`).catch(() => undefined);
  }
  console.log(`${evidence.cases[id].result} ${id} ${title}${evidence.cases[id].error ? `: ${evidence.cases[id].error}` : ''}`);
};

let ownedRoot, node, frontend, browser, catalog, downloadsFolder;
try {
  assert(extensionsRepo && existsSync(path.join(extensionsRepo, ID, 'extension.json')), '--extensions-repo must name an AutoByteus/autobyteus-extensions checkout');
  assert(downloadsCache && existsSync(downloadsCache), '--downloads-cache must name a folder with the three Linux x64 pins already verified this ticket');
  assert(process.platform === 'linux' && process.arch === 'x64', `this probe is Linux x64 only (running on ${process.platform}-${process.arch})`);
  if (!skipServerBuild) await run('corepack', ['pnpm', '-C', serverDir, 'build'], root, process.env, path.join(outputDir, 'server-build.log'));
  // A short prefix (CRR-001 F-1, server/index.mjs's checkSocketPaths): Computer Engine's own vm/<6 hex> short
  // folder, plus the longest Lima/Docker socket name, must stay under the platform's AF_UNIX path limit (108 on
  // Linux); a descriptive folder name here would overrun it on its own, regardless of --work-dir's own depth.
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(arg('work-dir', os.tmpdir()), 'ce15-')));
  downloadsFolder = path.join(ownedRoot, 'downloads');
  await seedDownloads(downloadsFolder);
  catalog = await startCatalog(path.join(ownedRoot, 'catalog'));
  const frontendPort = await choosePort();
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  node = await createNode(ownedRoot, catalog, downloadsFolder);
  node.env.AUTOBYTEUS_ALLOWED_ORIGINS = frontendUrl;
  node.process = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(node.port), '--data-dir', node.dataRoot],
    serverDir, withNodeCredential(node.env), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(node.process)) throw new Error(`backend exited ${node.process.exitCode}`);
    return fetch(`${node.url}/rest/health`).then(response => response.ok).catch(() => false);
  }, 120000);
  evidence.isolation = { workDir: ownedRoot, backend: node.url, frontend: frontendUrl, downloadsFolder };
  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...scrubbedEnv(), NODE_ENV: 'development', BACKEND_NODE_BASE_URL: node.url }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return fetch(frontendUrl).then(r => r.ok).catch(() => false); }, 240000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  evidence.browserVersion = browser.version();
  const openContext = async (locale, viewport) => {
    const context = await browser.newContext({ viewport, locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US', timezoneId: 'Europe/Berlin' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: frontendUrl });
    await attachToBrowserContext(context);
    await context.addInitScript(({ mode, nodeUrl }) => {
      if (window !== window.top) return; // the extension's sandboxed page has its own world
      localStorage.setItem('autobyteus.localization.preference-mode', mode);
      // The Extensions page is the desktop app's. This stands in for the desktop shell: the window is its own node's
      // window (the node reached through the dev proxy), the node is up, and every other shell call does nothing.
      const now = new Date().toISOString();
      const known = {
        getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: nodeUrl, nodeType: 'embedded', createdAt: now, updatedAt: now }] }),
        getWindowContext: async () => ({ windowId: 1, entryId: 'embedded-local' }),
        checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: nodeUrl, urls: {} }),
        getNodeAccessStates: async () => ({ 'embedded-local': 'connected' }),
        getAppLocale: async () => mode,
      };
      window.electronAPI = new Proxy(known, {
        get: (target, key) => (key in target ? target[key] : (key.startsWith('on') ? () => () => undefined : async () => undefined)),
      });
    }, { mode: locale, nodeUrl: frontendUrl });
    const opened = await context.newPage();
    opened.on('pageerror', e => evidence.browserErrors.push(e.message));
    opened.on('response', response => {
      if (response.url().includes('/rest/extensions/') && response.status() >= 400) evidence.refusedRequests.push(`${response.status()} ${response.url()}`);
    });
    return opened;
  };
  page = await openContext('en', { width: 1440, height: 900 });
  const openExtensions = async () => {
    await page.goto(`${frontendUrl}/settings?section=extensions`, { waitUntil: 'domcontentloaded' });
    await page.locator(`[data-testid="extension-card-${ID}"]`).waitFor({ state: 'visible', timeout: 120000 });
  };
  const card = () => text(`extension-state-${ID}`);

  await kase('R1', 'This computer\'s Extensions: Not installed, platform download cost and the Linux prerequisite named before Install (REQ-006, UC-002)', async () => {
    await openExtensions();
    assert((await text('extensions-node-line')).includes('this computer'), 'node line');
    assert(await card() === 'Not installed', `state ${await card()}`);
    const description = await text(`extension-card-${ID}`);
    assert(description.includes('0.90 GiB on Linux'), `download cost named: ${description}`);
    assert(description.includes('On Linux you need QEMU and KVM'), `Linux prerequisite named: ${description}`);
    assert(await page.locator('[data-testid="extensions-catalog-unverified"], [data-testid="extensions-catalog-offline"]').count() === 0, 'no catalog note');
    await shot('R1-not-installed');
  });

  await kase('R2', 'Install with a corrupted Lima pin: Failed with the exact SHA-256 reason, nothing half-installed (AC-001, part of AC-013)', async () => {
    await corruptLimaPin(downloadsFolder);
    await page.locator(`[data-testid="extension-install-${ID}"]`).click();
    await waitFor('installing', async () => await card() === 'Installing', 30000);
    await shot('R2-installing');
    await waitFor('failed', async () => await card() === 'Failed', 60000);
    const message = await text(`extension-failed-${ID}`);
    evidence.r2FailureMessage = message;
    assert(/Lima 2\.3\.1: the download does not match its SHA-256 pin; nothing was changed\./.test(message), `failure message: ${message}`);
    assert(await page.locator(`[data-testid="extension-reinstall-${ID}"]`).count() === 1, 'Install again offered');
    await shot('R2-failed');
    // Nothing half-installed: the extension's own log shows the download attempt, never the virtual machine step
    // that only runs after every pinned file has already been verified (server/index.mjs's prepare()/setUp()), and
    // neither the setup stamp nor the home folder setUp() creates exists on disk (ctx.dir = <data>/extensions/<id>/data).
    const log = await fs.readFile(path.join(node.dataRoot, 'extensions', ID, 'extension.log'), 'utf8');
    evidence.r2Log = log.trim().split('\n').slice(-6);
    assert(log.includes('downloading Lima 2.3.1'), `log shows the download attempt: ${log}`);
    assert(!log.includes('creating the virtual machine'), `no virtual machine step reached: ${log}`);
    const extensionDataDir = path.join(node.dataRoot, 'extensions', ID, 'data');
    assert(!existsSync(path.join(extensionDataDir, 'engine.json')), 'no setup stamp written: nothing was set up');
    assert(!existsSync(path.join(extensionDataDir, 'home')), 'no virtual-machine home folder created');
    const partials = (await fs.readdir(path.join(extensionDataDir, 'downloads')).catch(() => [])).filter(name => name.endsWith('.part'));
    assert(partials.length === 0, `no partial downloads left: ${partials.join(', ')}`);
    assert(!existsSync(path.join(extensionDataDir, 'downloads', LIMA_FILE)), 'the failed pin itself was never kept (fs.rename only runs after the hash check)');
  });

  await kase('R3', 'Install again with the pin restored: phase progression, no stuck Loading overlay, On and Stopped (AC-013, DEC-016)', async () => {
    await restoreLimaPin(downloadsFolder);
    const started = Date.now();
    await page.locator(`[data-testid="extension-reinstall-${ID}"]`).click();
    await waitFor('installing', async () => await card() === 'Installing', 30000);
    evidence.installPhases = [];
    await waitFor('download or setup phases', async () => {
      const progress = await page.locator(`[data-testid="extension-progress-${ID}"]`).innerText().catch(() => '');
      if (progress && !evidence.installPhases.includes(progress.trim())) evidence.installPhases.push(progress.trim());
      return progress.includes('Creating the virtual machine') || progress.includes('Installing Docker in the virtual machine');
    }, 300000);
    await shot('R3-installing');
    await waitFor('on', async () => await card() === 'On', 600000);
    evidence.timings.installSeconds = Math.round((Date.now() - started) / 1000);
    assert((await text(`extension-message-${ID}`)) === 'Stopped: starts when a computer starts', `message ${await text(`extension-message-${ID}`)}`);
    await shot('R3-installed-stopped');
  });

  const createKeptComputer = async (name) => {
    const response = await fetch(`${node.url}/rest/computers`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, kind: 'plain', folders: [] }),
    });
    assert(response.status === 201, `create ${name}: HTTP ${response.status}`);
    return response.json();
  };

  await kase('R4', 'Running vs Stopped: a real kept computer starts the virtual machine, the card follows it both ways (REQ-006)', async () => {
    const created = await createKeptComputer('api-15-probe');
    evidence.computerId = created.computerId;
    const startResponse = await fetch(`${node.url}/rest/computers/${created.computerId}/start`, { method: 'POST' });
    assert(startResponse.ok, `start: HTTP ${startResponse.status}`);
    await openExtensions();
    // The pill stays "On" the whole time (the engine answers ready in both Running and Stopped); the card's own
    // message line is where Running vs Stopped shows (server/index.mjs's TEXT.running / TEXT.stopped).
    await waitFor('running', async () => (await text(`extension-message-${ID}`)) === 'Running', 180000);
    assert(await card() === 'On', `pill stays On while the virtual machine runs: ${await card()}`);
    await shot('R4-running');
    const stopResponse = await fetch(`${node.url}/rest/computers/${created.computerId}/stop`, { method: 'POST' });
    assert(stopResponse.ok, `stop: HTTP ${stopResponse.status}`);
    // server/index.mjs's LIMITS gives the virtual machine up to stopGraceful (60s) then stopForced (10s), but a
    // real guest's own ACPI shutdown (systemd, Docker's own stop) adds real wall-clock on top of those per-call
    // budgets: round 2 (150s) still timed out, yet the next cases' own screenshot (taken ~15-20s later) showed
    // "Stopped" already reached, bounding real completion at roughly 150-165s. 150s was still short; this gives
    // real, confirmed margin above the observed window (R4 harness fix, round 3).
    await waitFor('stopped again', async () => (await text(`extension-message-${ID}`)) === 'Stopped: starts when a computer starts', 240000);
    await shot('R4-stopped-again');
  });

  await kase('R5', 'Package page: both sections load in the frame, height follows its resize contract, no stuck Loading overlay (AC-013)', async () => {
    await openExtensions();
    await page.locator(`[data-testid="extension-toggle-page-${ID}"]`).click();
    const frame = page.frameLocator(`[data-testid="extension-page-${ID}"] iframe`);
    await frame.getByText('How it works').waitFor({ timeout: 30000 });
    await frame.getByText('What it brought to this computer').waitFor({ timeout: 15000 });
    await waitFor('no stuck loading overlay', async () =>
      (await page.locator(`[data-testid="extension-page-${ID}"]`).getByText('Loading…').count()) === 0, 15000);
    const frameHeight = await page.locator(`[data-testid="extension-page-${ID}"] iframe`).evaluate(element => element.getBoundingClientRect().height);
    evidence.frameHeight = frameHeight;
    assert(frameHeight > 120, `frame resized to its page (${frameHeight})`);
    assert(evidence.refusedRequests.length === 0, `refused requests: ${evidence.refusedRequests.join(', ')}`);
    await shot('R5-page');
  });

  await kase('R6', 'Chinese app: translated card title and description; the package page still loads and resizes (its own content stays English by design)', async () => {
    const zh = await openContext('zh-CN', { width: 1440, height: 900 });
    const previous = page;
    page = zh;
    await openExtensions();
    assert((await page.locator(`#extension-title-${ID}`).innerText()).trim() === '计算机引擎', 'translated name');
    const description = await text(`extension-card-${ID}`);
    assert(description.includes('0.90 GiB') && description.includes('QEMU') && description.includes('KVM'), `translated description: ${description}`);
    await page.locator(`[data-testid="extension-toggle-page-${ID}"]`).click();
    const frame = page.frameLocator(`[data-testid="extension-page-${ID}"] iframe`);
    await frame.getByText('How it works').waitFor({ timeout: 30000 });
    const frameHeight = await page.locator(`[data-testid="extension-page-${ID}"] iframe`).evaluate(element => element.getBoundingClientRect().height);
    assert(frameHeight > 120, `zh-CN frame resized to its page (${frameHeight})`);
    await shot('R6-zh-page');
    await page.close();
    page = previous;
  });

  await kase('R7', 'Remove: the confirmation names the kept computer before confirming (UC-005, autobyteus-808 DS-016b), then Not installed and the extension folder gone', async () => {
    await openExtensions();
    await page.locator(`[data-testid="extension-log-${ID}"]`).click();
    await page.locator('[data-testid="extension-log-lines"]').waitFor({ timeout: 15000 });
    evidence.logExcerpt = (await text('extension-log-lines')).slice(0, 4000);
    await page.keyboard.press('Escape');
    await page.locator('[data-testid="extension-log-overlay"]').click({ position: { x: 5, y: 5 } }).catch(() => undefined);
    await page.locator(`[data-testid="extension-remove-${ID}"]`).click();
    await page.locator('[data-testid="extension-remove-dialog"]').waitFor({ timeout: 15000 });
    // keptNames (ExtensionDialogs.vue) reads managedComputersStore's own cached `computers.value`, populated by its
    // own refresh/observe path, not by my probe's direct REST calls in R4 — the store can still be catching up to
    // the real backend list the instant this dialog opens, so poll its text rather than reading it once (R7 harness
    // fix: round 2's failure was this known race, not a missing or wrongly removed computer — its own evidence.json
    // (`computersAfterRemove.computers: []`) already showed the computer really was forgotten correctly after Remove).
    let dialogText = '';
    await waitFor('the kept computer named in the dialog', async () => {
      dialogText = await text('extension-remove-dialog');
      return dialogText.includes('api-15-probe');
    }, 20000);
    evidence.removeDialogText = dialogText;
    assert(dialogText.includes('api-15-probe'), `the kept computer is named before confirming: ${dialogText}`);
    await shot('R7-remove-confirmation');
    await page.locator('[data-testid="extension-remove-confirm"]').click();
    await waitFor('not installed', async () => await card() === 'Not installed', 120000);
    assert(!existsSync(path.join(node.dataRoot, 'extensions', ID)), 'extension folder removed');
    // engineRemoved() (computer-manager.ts) runs fire-and-forget after Remove answers; poll for it to land.
    // GET /rest/computers answers a ComputersView ({computers, limits, firstDownload}), not a bare array
    // (confirmed from computer-manager.ts's list()) — R7 harness fix, round 2.
    await waitFor('the kept computer forgotten with the extension (DS-016b)', async () => {
      const remaining = await (await fetch(`${node.url}/rest/computers`)).json();
      evidence.computersAfterRemove = remaining;
      return !remaining.computers.some(item => item.computerId === evidence.computerId);
    }, 30000);
    await page.locator(`[data-testid="extension-install-${ID}"]`).waitFor({ timeout: 15000 });
    // AC-013's "no duplicate controls or obsolete roots": leave and reopen the page twice, then count.
    await openExtensions();
    await openExtensions();
    const cards = await page.locator(`[data-testid="extension-card-${ID}"]`).count();
    const installButtons = await page.locator(`[data-testid="extension-install-${ID}"]`).count();
    assert(cards === 1 && installButtons === 1, `exactly one card and one Install button for ${ID} after a repeat open/close (${cards}, ${installButtons})`);
    await shot('R7-not-installed');
  });

  evidence.result = Object.values(evidence.cases).every(entry => entry.result === 'Pass') && evidence.browserErrors.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = error.stack ?? String(error);
  console.error(error);
} finally {
  evidence.cleanup.browser = browser ? await browser.close().then(() => 'closed', e => `failed: ${e.message}`) : 'not-started';
  evidence.cleanup.frontend = await stop(frontend).catch(e => `failed: ${e.message}`);
  evidence.cleanup.backend = await stop(node?.process).catch(e => `failed: ${e.message}`);
  evidence.cleanup.catalog = catalog ? await new Promise(resolve => catalog.server.close(() => resolve('closed'))) : 'not-started';
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).then(() => { evidence.cleanup.workDir = 'removed'; }, e => { evidence.cleanup.workDir = `failed: ${e.message}`; });
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'evidence.json'), JSON.stringify(evidence, null, 2));
  console.log(`result ${evidence.result}; evidence ${path.join(outputDir, 'evidence.json')}`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
