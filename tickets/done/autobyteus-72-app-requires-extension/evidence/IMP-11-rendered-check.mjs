// Check: IMP-11. Commit: fa83edf982. Date: 2026-12-25. The command is in the lines below.
#!/usr/bin/env node
// autobyteus-72, the implementation's rendered check (not a durable probe). Two test-owned nodes (the built server), a
// signed stand-in extension catalog on loopback, the web dev server, headless Chrome with a stand-in for the desktop
// shell, and the fake Codex CLI. Run from a clean environment with umask 022:
//   node required-extensions-check.mjs --repo=<worktree> --output-dir=<new folder>
// Needs: pnpm -C autobyteus-server-ts build; pnpm -C applications/computer-desk build.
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
import { pathToFileURL } from 'node:url';

const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const repo = path.resolve(arg('repo'));
const out = path.resolve(arg('output-dir'));
await fs.mkdir(out, { recursive: true });
const web = path.join(repo, 'autobyteus-web');
const server = path.join(repo, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(web, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core');
const { create } = createRequire(path.join(server, 'package.json'))('tar');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(server, 'tests/fixtures/application-configuration/build-package.mjs')).href);

const observations = {};
const browserErrors = [];
const children = [];
const owned = await fs.mkdtemp(path.join(os.tmpdir(), 'ar72-'));
const installGate = path.join(owned, 'hold-install');
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = 90000) => {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { last = error; }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${description}${last ? `: ${last.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const start = (command, args, cwd, env, logName) => {
  const log = createWriteStream(path.join(out, logName), { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  children.push(child);
  return child;
};

// --- The stand-in catalog -----------------------------------------------------------------------------------------
const serverPart = `
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
export default {
  async install(ctx) {
    ctx.progress({ message: "Installing (check stand-in)", percent: 40 });
    while (existsSync(${JSON.stringify(installGate)})) await new Promise((r) => setTimeout(r, 200));
    await fs.writeFile(path.join(ctx.dir, "installed.txt"), "1");
  },
  async start() {},
  async status() { return { ready: true, message: "Ready." }; },
  async stop() {},
  actions: {},
};
`;
const describe = (id, name, extra = {}) => ({
  id, name, description: `${name}: a stand-in for this check.`, version: '1.0.0', contractVersion: 1, offeredOn: 'every-node',
  platforms: ['linux-x64'], ...extra,
});
const descriptions = [
  ...['one', 'two', 'three', 'four', 'five', 'six'].map((word, index) => describe(`filler-${word}`, `Filler ${index + 1}`)),
  describe('computer-engine', 'Computer Engine', { contractVersion: 4, provides: 'computer-engine', translations: { 'zh-CN': { name: '电脑引擎', description: '检查用替身。' } } }),
  describe('newer-thing', 'Newer Thing', { contractVersion: 99 }),
  describe('elsewhere-thing', 'Elsewhere Thing', { platforms: ['darwin-arm64'] }),
];
const startCatalog = async () => {
  const port = await choosePort();
  const base = `http://127.0.0.1:${port}`;
  const files = new Map();
  const entries = [];
  for (const description of descriptions) {
    const folder = path.join(owned, 'packages', description.id);
    const sources = { 'extension.json': JSON.stringify(description, null, 2), 'server/index.mjs': serverPart, 'ui/index.html': '<!doctype html><title>page</title><p>Stand-in settings page.</p>' };
    for (const [name, text] of Object.entries(sources)) {
      await fs.mkdir(path.dirname(path.join(folder, name)), { recursive: true });
      await fs.writeFile(path.join(folder, name), text);
    }
    const archive = path.join(owned, 'packages', `${description.id}.tar.gz`);
    await create({ gzip: true, file: archive, cwd: folder, portable: true }, Object.keys(sources));
    const bytes = await fs.readFile(archive);
    files.set(`${description.id}.tar.gz`, bytes);
    entries.push({ ...description, packageUrl: `${base}/${description.id}.tar.gz`, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  const keys = generateKeyPairSync('ed25519');
  const catalogBytes = Buffer.from(JSON.stringify({ extensions: entries }));
  files.set('extensions-catalog.json', catalogBytes);
  files.set('extensions-catalog.json.sig', Buffer.from(sign(null, catalogBytes, keys.privateKey).toString('base64')));
  const httpServer = http.createServer((request, response) => {
    const body = files.get(path.basename(new URL(request.url, base).pathname));
    if (!body) { response.statusCode = 404; response.end(); return; }
    response.end(body);
  });
  await new Promise(resolve => httpServer.listen(port, '127.0.0.1', resolve));
  return { httpServer, url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString() };
};

// --- Nodes and web ------------------------------------------------------------------------------------------------
const startNode = async (name, frontendUrl, catalog) => {
  const data = path.join(owned, name);
  for (const folder of ['logs', 'memory', 'temp_workspace', 'home', 'fake-bin', 'fake-state']) await fs.mkdir(path.join(data, folder), { recursive: true });
  await fs.symlink(path.join(server, 'tests/fixtures/agent-runtimes-fake-cli.mjs'), path.join(data, 'fake-bin', 'codex'));
  for (const [file, value] of Object.entries({ 'codex-account': 'signedIn', 'codex-turn': 'complete', 'codex-track-accounts': 'yes' })) {
    await fs.writeFile(path.join(data, 'fake-state', file), value);
  }
  const port = await choosePort();
  const url = `http://127.0.0.1:${port}`;
  const env = access.withNodeCredential({
    PATH: `${path.join(data, 'fake-bin')}:${process.env.PATH}`, HOME: path.join(data, 'home'), TMPDIR: process.env.TMPDIR, LANG: 'C.UTF-8',
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '',
    AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '', FAKE_RUNTIME_STATE_DIR: path.join(data, 'fake-state'),
    AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem,
  });
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${url}\n`);
  const child = start(process.execPath, [path.join(server, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], server, env, `${name}.log`);
  await waitFor(`${name} health`, async () => {
    if (child.exitCode !== null) throw new Error(`${name} exited ${child.exitCode}`);
    return fetch(`${url}/rest/health`).then(response => response.ok);
  }, 180000);
  const gql = async (query, variables) => {
    const response = await fetch(`${url}/graphql`, { method: 'POST', headers: access.ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  return { name, url, gql };
};
const install = (node, source) => node.gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source } });
const applicationIdOf = async (node, localId) => (await node.gql('{ listApplications { id localApplicationId } }')).listApplications.find(item => item.localApplicationId === localId).id;
const extensionState = async (node, id) => (await node.gql('{ extensions { extensions { id state enabled ready } } }')).extensions.extensions.find(item => item.id === id);

let browser;
try {
  const catalog = await startCatalog();
  const frontendPort = await choosePort();
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const here = await startNode('node-here', frontendUrl, catalog);
  const office = await startNode('node-office', frontendUrl, catalog);
  const desk = path.join(repo, 'applications/computer-desk/dist/importable-package');
  const several = buildConfigurationProbePackage({ destination: path.join(owned, 'several-package'), applicationId: 'several-needs' });
  const severalManifest = path.join(several.packageRoot, 'applications/several-needs/application.json');
  const manifest = JSON.parse(await fs.readFile(severalManifest, 'utf8'));
  await fs.writeFile(severalManifest, JSON.stringify({ ...manifest, name: 'Several Needs', requiredExtensions: ['computer-engine', 'newer-thing', 'elsewhere-thing'] }, null, 2));
  for (const source of [desk, several.packageRoot]) await install(here, source);
  await install(office, desk);
  const deskId = await applicationIdOf(here, 'computer-desk');
  const severalId = await applicationIdOf(here, 'several-needs');
  const officeDeskId = await applicationIdOf(office, 'computer-desk');

  const frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], web, {
    ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: here.url,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: access.probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
    AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl,
  }, 'frontend.log');
  await waitFor('frontend', async () => {
    if (frontend.exitCode !== null) throw new Error('frontend exited');
    return fetch(`${frontendUrl}/applications`).then(response => response.ok);
  }, 300000);

  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-features=IsolateSandboxedIframes'] });
  const nodes = [
    { id: 'embedded-local', name: 'Embedded Node', baseUrl: here.url, nodeType: 'embedded' },
    { id: 'node-office', name: 'Office Server', baseUrl: office.url, nodeType: 'remote' },
  ].map(node => ({ ...node, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
  const openWindow = async ({ mode = 'en', entryId = 'embedded-local', viewport = { width: 1280, height: 720 } } = {}) => {
    const context = await browser.newContext({ viewport });
    await access.attachToBrowserContext(context);
    await context.addInitScript(({ mode, nodes, entryId }) => {
      if (window !== window.top) return;
      localStorage.setItem('autobyteus.localization.preference-mode', mode);
      const boundUrl = nodes.find(node => node.id === entryId).baseUrl;
      const known = {
        getNodeRegistrySnapshot: async () => ({ version: 1, nodes }),
        getWindowContext: async () => ({ windowId: 1, entryId, nodeSharesThisComputer: entryId === 'embedded-local' }),
        checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: boundUrl, urls: {} }),
        getNodeAccessStates: async () => Object.fromEntries(nodes.map(node => [node.id, 'connected'])),
        getAppLocale: async () => mode,
      };
      window.electronAPI = new Proxy(known, {
        get: (target, key) => (key in target ? target[key] : (key.startsWith('on') ? () => () => undefined : async () => undefined)),
      });
    }, { mode, nodes, entryId });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    page.on('pageerror', error => browserErrors.push(`pageerror: ${error.message}`));
    page.on('console', message => { if (message.type() === 'error') browserErrors.push(`console: ${message.text().slice(0, 300)}`); });
    return { context, page };
  };

  const goto = async (page, route) => {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'domcontentloaded' });
  };
  const noticeBox = page => page.locator('[data-testid="application-required-extensions-notice"]').first();
  const readNotice = async (page) => {
    const box = noticeBox(page);
    if (!(await box.isVisible().catch(() => false))) return null;
    return {
      title: await box.locator('[data-testid="application-required-extensions-title"]').innerText(),
      lines: (await box.locator('[data-testid="application-required-extensions-line"]').allInnerTexts()).map(text => text.replace(/\s+/g, ' ')),
      links: await box.locator('a').evaluateAll(links => links.map(link => ({ text: link.innerText, to: link.getAttribute('href') }))),
      effect: await box.locator('[data-testid="application-required-extensions-effect"]').innerText(),
      checkAgain: await box.locator('[data-testid="application-required-extensions-check-again"]').count(),
    };
  };
  const waitNotice = async (page, description, test) => waitFor(description, async () => {
    const notice = await readNotice(page);
    return notice && test(notice) ? notice : null;
  });
  const shot = async (page, name) => { await sleep(600); await page.screenshot({ path: path.join(out, `${name}.png`) }); };
  const cardPlace = page => page.evaluate(() => {
    const card = document.getElementById('extension-title-computer-engine')?.closest('section');
    if (!card) return null;
    let scroller = card.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    const box = card.getBoundingClientRect();
    return { top: Math.round(box.top), height: Math.round(box.height), viewport: window.innerHeight, scrolled: Math.round(scroller ? scroller.scrollTop : window.scrollY) };
  });
  const scrollTop = page => page.evaluate(() => {
    let scroller = document.getElementById('extension-title-computer-engine').closest('section').parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    if (scroller) scroller.scrollTop = 0; else window.scrollTo(0, 0);
  });
  // Settings → Back → the workspace → Applications → the application's card: the way a user comes back (ASM-001).
  const wayBack = async (page, appName) => {
    await page.getByRole('button', { name: /^(Back|返回)/ }).first().click();
    await page.getByRole('button', { name: /^(Applications|应用)$/ }).or(page.getByRole('link', { name: /^(Applications|应用)$/ })).first().click();
    await page.locator('[data-testid="application-card"]').filter({ hasText: appName }).first().click();
  };

  // A cold dev server re-optimizes on first visits and reloads the page (TESTING.md, Browser probes): warm it.
  const warm = await openWindow();
  for (let round = 0; round < 2; round += 1) {
    for (const route of ['/applications', `/applications/${encodeURIComponent(deskId)}`, '/settings?section=extensions', '/settings?section=updates', '/workspace', '/nodes', '/applications']) {
      await warm.page.goto(`${frontendUrl}${route}`, { waitUntil: 'load' });
      await sleep(4000);
    }
  }
  await warm.context.close();
  browserErrors.length = 0;

  // 1. The page before entry, English and Chinese; nothing installed yet.
  const { page } = await openWindow();
  await goto(page, '/applications');
  await page.locator('[data-testid="application-card"]').first().waitFor();
  await goto(page, `/applications/${encodeURIComponent(deskId)}`);
  observations.notInstalledEn = await waitNotice(page, 'the notice', () => true);
  observations.enterEnabledWhileMissing = await waitFor('Enter enabled', () => page.locator('[data-testid="application-page-enter"]').isEnabled(), 30000).catch(() => false);
  await shot(page, '01-page-not-installed-en');
  const chinese = await openWindow({ mode: 'zh-CN' });
  await goto(chinese.page, `/applications/${encodeURIComponent(deskId)}`);
  observations.notInstalledZh = await waitNotice(chinese.page, 'the Chinese notice', () => true);
  await shot(chinese.page, '02-page-not-installed-zh');

  // 2. Several extensions, each in its state; an unsaved setting stays through Check again later.
  const severalWindow = await openWindow({ viewport: { width: 1280, height: 900 } });
  await goto(severalWindow.page, `/applications/${encodeURIComponent(severalId)}`);
  observations.severalEn = await waitNotice(severalWindow.page, 'several lines', notice => notice.lines.length === 3);
  await shot(severalWindow.page, '03-page-several-en');
  await goto(chinese.page, `/applications/${encodeURIComponent(severalId)}`);
  observations.severalZh = await waitNotice(chinese.page, 'several lines in Chinese', notice => notice.lines.length === 3);
  await shot(chinese.page, '04-page-several-zh');
  const greeting = severalWindow.page.locator('[data-testid="application-configuration-field-greeting"] input, input[data-testid="application-configuration-field-greeting"]').first();
  await greeting.fill('unsaved words');

  // 3. Entering works with the extension missing; the application's own page says it at Send.
  await page.locator('[data-testid="application-page-enter"]').click();
  const frame = page.frameLocator('iframe').first();
  const ask = frame.locator('textarea[name="text"]');
  await ask.waitFor();
  const askStatus = frame.locator('[data-ask-status]');
  const send = async () => {
    await ask.fill('Open example.com on a computer.');
    await frame.getByRole('button', { name: 'Send' }).click();
    return waitFor('the send answer', async () => {
      const text = (await askStatus.innerText()).trim();
      return text && text !== 'Sending…' ? text : null;
    });
  };
  observations.sendWhileNotInstalled = await send();
  await shot(page, '05-sample-send-not-installed');

  // 4. The Configure panel of the entered application, and its link to the card below the first screen.
  const openConfigure = async () => {
    await page.locator('[data-testid="application-controls-menu-button-row"], [data-testid="application-controls-menu-button"]').first().click();
    await page.locator('[data-testid="application-controls-configure"]').click();
    await page.locator('[data-testid="application-configure-panel"]').waitFor();
  };
  await openConfigure();
  observations.configurePanel = await waitNotice(page, 'the panel notice', () => true);
  observations.configurePanelNoticeIsFirst = await page.locator('[data-testid="application-launch-setup-panel"] > *').first().getAttribute('data-testid');
  await shot(page, '06-configure-panel');
  const visited = [];
  page.on('framenavigated', navigated => { if (navigated === page.mainFrame()) visited.push(navigated.url().replace(frontendUrl, '')); });
  await noticeBox(page).locator('a').first().click();
  await sleep(4000);
  observations.afterPanelLinkClick = { url: page.url().replace(frontendUrl, ''), visited: [...visited] };
  await shot(page, '06b-after-panel-link');
  await page.locator('[data-testid="extension-card-computer-engine"], #extension-title-computer-engine').first().waitFor({ timeout: 10000 });
  await sleep(1500);
  observations.settingsUrl = page.url().replace(frontendUrl, '');
  observations.cardInViewNotInstalled = await cardPlace(page);
  observations.installButtonInView = await page.locator('[data-testid="extension-install-computer-engine"]').isVisible();
  await shot(page, '07-settings-card-in-view');
  await scrollTop(page);
  await sleep(9000);
  observations.afterPollsWithoutScrolling = await cardPlace(page);
  await shot(page, '08-settings-after-polls');

  // 5. Installing (held): back through the application's own navigation.
  await fs.writeFile(installGate, 'hold');
  await page.locator('[data-testid="extension-install-computer-engine"]').click();
  await waitFor('installing', async () => (await extensionState(here, 'computer-engine')).state === 'installing');
  await wayBack(page, 'Computer Desk');
  await sleep(2500);
  observations.backWhileInstalling = { url: page.url().replace(frontendUrl, ''), panelOpen: await page.locator('[data-testid="application-configure-panel"]').isVisible().catch(() => false), notice: await readNotice(page) };
  await shot(page, '09a-back-from-settings');
  await page.locator('[data-testid="application-page-enter"]').click();
  await openConfigure();
  observations.noticeOnReturn = await waitNotice(page, 'a notice after return', () => true);
  await page.locator('[data-testid="application-required-extensions-check-again"]').first().click();
  observations.installing = await waitNotice(page, 'the not-ready line', notice => /isn.t ready/.test(notice.lines[0]));
  await shot(page, '09-configure-panel-installing');
  // Check again while it is still missing: the notice stays and the keyboard stays on the button.
  await page.locator('[data-testid="application-required-extensions-check-again"]').first().focus();
  await page.keyboard.press('Enter');
  await waitFor('Check again enabled', async () => page.locator('[data-testid="application-required-extensions-check-again"]').first().isEnabled());
  await page.waitForTimeout(300);
  observations.focusAfterCheckAgainStays = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  assert(observations.focusAfterCheckAgainStays === 'application-required-extensions-check-again', 'focus stays on Check again');

  // 6. Installed: Check again removes the notice without a reload; the unsaved setting of the other page stays.
  await fs.rm(installGate);
  await waitFor('installed', async () => { const item = await extensionState(here, 'computer-engine'); return item.state === 'installed' && item.ready; });
  await page.locator('[data-testid="application-required-extensions-check-again"]').first().click();
  await waitFor('no notice', async () => (await noticeBox(page).count()) === 0);
  observations.noticeAfterInstallAndCheckAgain = null;
  await severalWindow.page.bringToFront();
  await severalWindow.page.locator('[data-testid="application-required-extensions-check-again"]').click();
  observations.severalAfterInstall = await waitNotice(severalWindow.page, 'two lines', notice => notice.lines.length === 2);
  observations.unsavedSettingKept = await greeting.inputValue();
  await shot(severalWindow.page, '10-page-several-after-check-again');
  await page.bringToFront();
  await page.locator('[data-testid="application-configure-panel"]').waitFor();
  observations.focusAfterNoticeRemoved = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName);
  await page.keyboard.press('Escape');
  await page.locator('[data-testid="application-configure-panel"]').waitFor({ state: 'detached', timeout: 10000 });
  observations.escClosesPanelAfterNoticeRemoved = true;
  observations.sendWhenReady = await send();

  // 7. Turned off: the link opens Settings with the installed card's settings; turned on again, nothing is shown.
  await here.gql('mutation { setExtensionEnabled(id: "computer-engine", enabled: false) { id } }');
  const offWindow = await openWindow();
  await goto(offWindow.page, `/applications/${encodeURIComponent(severalId)}`);
  observations.off = await waitNotice(offWindow.page, 'the off line', notice => notice.lines.length === 3);
  await shot(offWindow.page, '11-page-turned-off');
  await noticeBox(offWindow.page).getByRole('link', { name: /Turn it on/ }).click();
  await offWindow.page.locator('#extension-title-computer-engine').waitFor();
  await sleep(1500);
  observations.cardInViewOff = await cardPlace(offWindow.page);
  await shot(offWindow.page, '12-settings-turned-off');
  await offWindow.page.locator('[data-testid="extension-switch-computer-engine"]').click();
  await waitFor('on again', async () => { const item = await extensionState(here, 'computer-engine'); return item.enabled && item.ready; });
  // A link to an installed extension (UC-008): its settings open and it comes into view.
  await goto(offWindow.page, '/settings?section=extensions&extension=computer-engine');
  await offWindow.page.locator('#extension-title-computer-engine').waitFor();
  await sleep(2500);
  observations.cardInViewInstalled = await cardPlace(offWindow.page);
  await shot(offWindow.page, '13-settings-installed-link');

  // 8. Another node's window names that node.
  const officeWindow = await openWindow({ entryId: 'node-office' });
  await goto(officeWindow.page, `/applications/${encodeURIComponent(officeDeskId)}`);
  observations.otherNode = await waitNotice(officeWindow.page, 'the other node notice', () => true);
  await shot(officeWindow.page, '14-other-node-en');
  const officeChinese = await openWindow({ mode: 'zh-CN', entryId: 'node-office' });
  await goto(officeChinese.page, `/applications/${encodeURIComponent(officeDeskId)}`);
  observations.otherNodeZh = await waitNotice(officeChinese.page, 'the other node notice in Chinese', () => true);
  await shot(officeChinese.page, '15-other-node-zh');
  await noticeBox(officeWindow.page).locator('a').first().click();
  await officeWindow.page.locator('#extension-title-computer-engine').waitFor();
  await sleep(1500);
  observations.cardInViewOtherNode = { ...(await cardPlace(officeWindow.page)), nodeLine: (await officeWindow.page.locator('[data-testid="extensions-node-line"]').innerText()).replace(/\s+/g, ' ') };
  await shot(officeWindow.page, '16-other-node-settings');

  // 9. A narrow desktop window.
  const narrow = await openWindow({ viewport: { width: 390, height: 844 } });
  await goto(narrow.page, `/applications/${encodeURIComponent(severalId)}`);
  observations.narrow = await waitNotice(narrow.page, 'the narrow notice', () => true);
  observations.narrowOverflow = await noticeBox(narrow.page).evaluate(box => ({ scrollWidth: box.scrollWidth, clientWidth: box.clientWidth, documentWidth: document.documentElement.scrollWidth }));
  await shot(narrow.page, '17-narrow-window');
  observations.result = 'completed';
} catch (error) {
  observations.result = 'failed';
  observations.error = access.redactCredentials(error.stack ?? String(error));
  if (browser) {
    let index = 0;
    for (const context of browser.contexts()) for (const open of context.pages()) await open.screenshot({ path: path.join(out, `failure-${index++}.png`) }).catch(() => undefined);
  }
} finally {
  await browser?.close().catch(() => undefined);
  for (const child of children) if (child.exitCode === null) { try { process.kill(-child.pid, 'SIGTERM'); } catch {} }
  await sleep(3000);
  for (const child of children) if (child.exitCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }
  observations.browserErrors = [...new Set(browserErrors)].map(access.redactCredentials).slice(0, 40);
  await fs.writeFile(path.join(out, 'observations.json'), `${JSON.stringify(observations, null, 2)}\n`);
  await fs.rm(owned, { recursive: true, force: true });
  console.log(access.redactCredentials(JSON.stringify(observations, null, 2)));
  process.exit(observations.result === 'completed' ? 0 : 1);
}
