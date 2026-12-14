#!/usr/bin/env node
// An application's outside links in the packaged desktop app (autobyteus-749, AC-003, AC-004, AC-006 and the header of
// AC-001 in the desktop window; API/E2E).
//
// The worktree's packaged app (`pnpm -C autobyteus-web build:electron:mac`, or the host's build script) is launched through
// the packaged harness's Playwright adapter (`scripts/electron-e2e/`): its own data root, its own embedded node and port,
// the account's real AutoByteus folders refused as data roots. In that app process only, the OS opener
// (`shell.openExternal`) is replaced by a recorder: the test seam AC-003 names, so nothing opens in a real browser and
// the founder's browser is never asked. Clicks on AutoByteus's own controls (the box's buttons) go through Electron's
// native input path (`webContents.sendInputEvent`, premises A-02 and P6). Clicks inside the application's page cannot:
// the window's page is `file:` and the app's page is `http:`, a different site, so the app's page is an out-of-process
// frame, and `sendInputEvent` delivers only to the main frame (measured: the point is the IFRAME, the frame's document
// gets no click). They go through Chromium's own input routing instead, Playwright's mouse (CDP), as a real mouse's
// clicks are routed into that frame. P6: a CDP click's activation can come back about 5 ms after it was consumed, so
// one open per click is read on the requests a single click makes at once (DL-03).
//   DL-01 Enter: nothing of AutoByteus above the page; the controls are the row ⋯ (or the strip tile); the menu's items
//   DL-02 a click on the new-tab link asks in AutoByteus's box; Open (after 500 ms) asks the OS once for exactly that
//         address, through `application-page:open-url`; the app's log says "Applications: opened a link for <id>" and
//         never holds the address; a plain link the same way, Cancel opens nothing
//   DL-03 "Don't ask again" with Open; then a link opens at once, and two requests on one click open one (the activation
//         is consumed in the desktop window: the denied `window.open('about:blank')`, A-14)
//   DL-04 a request 6 s after its click (a timer): refused
//   DL-05 the main process checks the scheme again: a `file:` address sent straight to the channel is refused and logged
//         as refused, and the OS is not asked
//   DL-06 Stop from the row ⋯
// Full screen in the packaged window is not driven (DEC-005: it would take over the user's display).
// The probe fails on any console error or page error of the window without a stated cause.
//
// Prerequisites: the packaged app built from this worktree (`electron-dist/`), the application SDK packages built
// (`pnpm -C autobyteus-application-sdk-contracts build`, `pnpm -C autobyteus-application-frontend-sdk build`).
// Run (scratch HOME; the window appears on the screen while it runs):
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-web
//   test:e2e:application-links-desktop -- --output-dir=<new folder>
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareElectronE2ELaunch } from '../../../scripts/electron-e2e/electronE2ELaunchPreparation.mjs';
import { launchPreparedElectronWithPlaywright } from '../../../scripts/electron-e2e/playwrightElectronProcessAdapter.mjs';

const require = createRequire(import.meta.url);
const { _electron } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-links-desktop', new Date().toISOString().replace(/[:.]/g, '-'))));
const timeoutMs = Number(arg('timeout-ms', '120000'));

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, opened: [], linkServerLog: [], browserErrors: [], logLines: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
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

const pageSource = linkBase => `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, openExternalLink }) => {
    rootElement.innerHTML = '<header style="display:flex;align-items:center;gap:12px;padding:16px 24px;border-bottom:1px solid #e5e7eb;font:600 20px system-ui">'
      + '<span style="width:32px;height:32px;border-radius:8px;background:#4f46e5;display:inline-block"></span>Configuration Probe</header>'
      + '<div style="font:16px system-ui;padding:24px;display:grid;gap:16px;justify-items:start">'
      + '<a id="newtab" href="${linkBase}/lead-1?q=founders&amp;ref=desktop" target="_blank" rel="noopener noreferrer">A lead (new-tab link)</a>'
      + '<a id="plain" href="${linkBase}/plain">A plain link</a>'
      + '<button id="twice" style="padding:6px 14px">Two links on one click</button>'
      + '<button id="later" style="padding:6px 14px">A link in 6 s</button></div>';
    rootElement.querySelector("#twice").onclick = () => { openExternalLink("${linkBase}/twice-a"); openExternalLink("${linkBase}/twice-b"); };
    rootElement.querySelector("#later").onclick = () => { setTimeout(() => openExternalLink("${linkBase}/later"), 6000); };
    document.body.dataset.ready = "1";
  },
});
`;

let session, ownedRoot, linkServer, dataRoot;
await fs.mkdir(outputDir, { recursive: true });
try {
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'application-links-desktop-')));
  const linkPort = await choosePort();
  const linkBase = `http://127.0.0.1:${linkPort}`;
  // The link target: nothing should ever reach it (the OS opener is recorded, not called).
  linkServer = http.createServer((request, response) => {
    evidence.linkServerLog.push({ at: new Date().toISOString(), method: request.method, path: request.url });
    response.writeHead(200, { 'content-type': 'text/plain' }).end('link target');
  });
  await new Promise(resolve => linkServer.listen(linkPort, '127.0.0.1', resolve));

  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package') });
  const sourceFile = path.join(ownedRoot, 'probe-page.mjs');
  await fs.writeFile(sourceFile, pageSource(linkBase));
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');

  // The packaged app: this worktree's build, or another checkout's (`--app-web-root=<its autobyteus-web>`), e.g. a fresh-start build.
  // The fixture's team runs on Antigravity, and since autobyteus-774 every agent or team an application lists is checked
  // for a signed-in runtime before Enter. The isolated app passes its embedded node only the baseline variables, PATH
  // among them, so the scripted AGY (`agy models` answers as a signed-in CLI) goes first on PATH as `agy`.
  const fakeBin = path.join(ownedRoot, 'fake-bin');
  await fs.mkdir(fakeBin, { recursive: true });
  await fs.symlink(path.join(root, 'autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs'), path.join(fakeBin, 'agy'));
  const prepared = await prepareElectronE2ELaunch({ build: false, webRoot: path.resolve(arg('app-web-root', webDir)),
    extraEnv: { PATH: `${fakeBin}${path.delimiter}${process.env.PATH ?? ''}` } });
  dataRoot = prepared.dataRoot;
  evidence.isolation = { executablePath: prepared.executablePath, dataRoot, port: prepared.port, tempRoot: ownedRoot, linkPort };
  session = await launchPreparedElectronWithPlaywright(prepared, _electron);
  const app = session.electronApplication;
  // The test seam (AC-003): in this app process only, the OS opener records instead of opening.
  await app.evaluate(({ shell }) => {
    globalThis.__openedExternal = [];
    shell.openExternal = async (url) => { globalThis.__openedExternal.push(String(url)); };
  });
  const opened = () => app.evaluate(() => globalThis.__openedExternal.slice());
  await session.waitUntilReady(240000);

  const page = await waitFor('the AutoByteus window', async () => {
    for (const candidate of app.windows()) {
      if (await candidate.evaluate(() => Boolean(document.querySelector('#__nuxt'))).catch(() => false)) return candidate;
    }
    return null;
  }, 180000);
  page.setDefaultTimeout(30000);
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  const pageUrl = page.url().split('#')[0];
  const shot = async name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const visible = async selector => page.locator(selector).first().isVisible().catch(() => false);
  const box = '[data-testid="application-link-confirm"]';

  /** A click on AutoByteus's own page through Electron's native input path, at a point of the window. */
  const nativeClick = async ({ x, y }) => app.evaluate(({ BrowserWindow }, { x, y, url }) => {
    const window = BrowserWindow.getAllWindows().find(candidate => candidate.webContents.getURL().split('#')[0] === url);
    if (!window) throw new Error('no AutoByteus window');
    const at = { x: Math.round(x), y: Math.round(y) };
    window.webContents.sendInputEvent({ type: 'mouseMove', ...at });
    window.webContents.sendInputEvent({ type: 'mouseDown', ...at, button: 'left', clickCount: 1 });
    window.webContents.sendInputEvent({ type: 'mouseUp', ...at, button: 'left', clickCount: 1 });
  }, { x, y, url: pageUrl });
  const centerOf = async locator => {
    const rect = await locator.boundingBox();
    assert(rect, 'element has no box');
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  };
  const nodeFetch = (method, route, body) => page.evaluate(async ({ method, route, body, base }) => {
    const response = await fetch(`${base}${route}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json().catch(() => null) };
  }, { method, route, body, base: prepared.clientBaseUrl });
  const graphql = async (query, variables) => {
    const answer = await nodeFetch('POST', '/graphql', { query, variables });
    assert(answer.status === 200 && !answer.body?.errors?.length, `GraphQL: ${JSON.stringify(answer.body?.errors ?? answer.status)}`);
    return answer.body.data;
  };

  // Test data on this instance's own node: the probe package imported (Applications is always on, autobyteus-774).
  await waitFor('the node answers the window', async () => (await nodeFetch('GET', '/rest/health')).status === 200);
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications.find(entry => entry.localApplicationId === 'configuration-probe').id;
  evidence.applicationId = applicationId;
  const encodedId = encodeURIComponent(applicationId);

  // DL-01 Enter.
  await page.evaluate(() => { location.hash = '#/agents'; });
  await sleep(800);
  await page.evaluate(id => { location.hash = `#/applications/${id}`; }, encodedId);
  const enter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('Enter enabled', async () => enter.isEnabled());
  await enter.click();
  const frame = await waitFor('the app page ready', async () => {
    const candidate = page.frames().find(item => item.url().includes('/application-pages/'));
    return candidate && await candidate.evaluate(() => document.body.dataset.ready === '1').catch(() => false) && candidate;
  });
  const rowButton = '[data-testid="application-controls-menu-button-row"]';
  const variant = await waitFor('the controls', async () => (await visible(rowButton)) ? 'row' : (await visible('[data-test="strip-shown-application"]')) ? 'strip' : null);
  const openMenu = async () => {
    await page.locator(variant === 'row' ? rowButton : '[data-test="strip-shown-application"]').first().click();
    await waitFor('the controls menu', () => visible(`[data-testid="application-controls-menu-${variant}"]`));
    return page.locator(`[data-testid="application-controls-menu-${variant}"] [role="menuitem"]`).evaluateAll(items => items.map(item => item.dataset.testid.replace('application-controls-', '')));
  };
  const mainBox = await page.locator('main').first().boundingBox();
  const keptPage = page.locator(`[data-testid="application-kept-page-${applicationId}"]`);
  const pageBox = await keptPage.boundingBox();
  evidence.cases['DL-01'] = { variant, oldBar: await page.locator('[data-testid="application-full-mode-bar"]').count(), pageTopOffset: pageBox.y - mainBox.y,
    sandbox: await keptPage.locator('iframe').getAttribute('sandbox'), window: await page.evaluate(() => ({ width: innerWidth, height: innerHeight })) };
  await shot('DL-01-entered');
  evidence.cases['DL-01'].menuItems = await openMenu();
  await shot('DL-01-menu');
  await page.keyboard.press('Escape');
  assert(evidence.cases['DL-01'].oldBar === 0 && evidence.cases['DL-01'].pageTopOffset === 0, `nothing above the page: ${JSON.stringify(evidence.cases['DL-01'])}`);
  assert(JSON.stringify(evidence.cases['DL-01'].menuItems) === JSON.stringify(['fullScreen', 'activity', 'configure', 'reload', 'stop']), 'menu items');
  assert(!/allow-popups|allow-top-navigation|allow-same-origin/.test(evidence.cases['DL-01'].sandbox ?? ''), 'the sandbox is unchanged');

  const clickInPage = async (selector, ms = 1200) => {
    const before = (await opened()).length;
    // Routed by Chromium into the app's out-of-process frame (see the header), at that point of the window.
    const { x, y } = await centerOf(frame.locator(selector));
    await page.mouse.click(x, y);
    await sleep(ms);
    const after = await opened();
    return { opens: after.slice(before), box: await visible(box) };
  };
  const pressBox = async testId => {
    await sleep(650); // past the box's 500 ms guard
    await nativeClick(await centerOf(page.locator(`[data-testid="${testId}"]`)));
    await waitFor('the box closed', async () => !(await visible(box)), 5000);
  };

  // DL-02 ask, Open; a plain link, Cancel.
  const asked = await clickInPage('#newtab', 400);
  await waitFor('the box', () => visible(box), 5000);
  const boxText = (await page.locator(box).innerText()).replace(/\s+/g, ' ').trim();
  await shot('DL-02-box');
  await pressBox('application-link-open');
  const afterOpen = await waitFor('one open', async () => { const list = await opened(); return list.length >= 1 && list; }, 5000);
  const plain = await clickInPage('#plain', 400);
  await waitFor('the box for the plain link', () => visible(box), 5000);
  await pressBox('application-link-cancel');
  await sleep(800);
  evidence.cases['DL-02'] = { asked, boxText, afterOpen, plain, afterCancel: await opened() };
  assert(asked.opens.length === 0 && asked.box, `asked first, nothing opened: ${JSON.stringify(asked)}`);
  assert(boxText.includes('Open link?') && boxText.includes(`${linkBase}/lead-1?q=founders&ref=desktop`), `box: ${boxText}`);
  assert(JSON.stringify(afterOpen) === JSON.stringify([`${linkBase}/lead-1?q=founders&ref=desktop`]), `Open asks the OS once: ${JSON.stringify(afterOpen)}`);
  assert(plain.opens.length === 0 && (await opened()).length === 1, 'the plain link asked; Cancel opened nothing');
  const frameUrlAfterPlain = frame.url();
  assert(frameUrlAfterPlain.includes('/application-pages/'), 'the app page stayed as it was');

  // DL-03 Don't ask again; then at once; two requests on one click open one.
  await sleep(3200); // the quiet period after a Cancel
  await clickInPage('#newtab', 400);
  await waitFor('the box', () => visible(box), 5000);
  await page.locator('[data-testid="application-link-dont-ask"]').check();
  await pressBox('application-link-open');
  await waitFor('trusted on the node', async () => (await nodeFetch('GET', `/rest/applications/${encodedId}/link-settings`)).body?.askBeforeOpening === false, 10000);
  const atOnce = await clickInPage('#newtab', 1200);
  const twice = await clickInPage('#twice', 1500);
  evidence.cases['DL-03'] = { atOnce, twice, all: await opened() };
  assert(atOnce.opens.length === 1 && !atOnce.box, `trusted: at once: ${JSON.stringify(atOnce)}`);
  assert(JSON.stringify(twice.opens) === JSON.stringify([`${linkBase}/twice-a`]), `one per click: ${JSON.stringify(twice)}`);

  // DL-04 a timer.
  const timer = await clickInPage('#later', 7500);
  evidence.cases['DL-04'] = timer;
  assert(timer.opens.length === 0 && !timer.box, `the timer's request refused: ${JSON.stringify(timer)}`);

  // DL-05 the main process's own scheme check (the renderer's checks bypassed on purpose).
  const before05 = (await opened()).length;
  const direct = await page.evaluate(id => window.electronAPI.openApplicationLink(id, 'file:///etc/hosts'), applicationId);
  const directJs = await page.evaluate(id => window.electronAPI.openApplicationLink(id, 'javascript:alert(1)'), applicationId);
  evidence.cases['DL-05'] = { direct, directJs, opensAfter: (await opened()).slice(before05) };
  assert(direct?.opened === false && directJs?.opened === false && evidence.cases['DL-05'].opensAfter.length === 0, `main refuses: ${JSON.stringify(evidence.cases['DL-05'])}`);

  // DL-06 Stop.
  await openMenu();
  await page.locator('[data-testid="application-controls-stop"]').click();
  await waitFor('the stop dialog', () => visible('[data-testid="application-stop-body"]'));
  await page.locator('[role="dialog"] button').last().click();
  await waitFor('stopped', async () => (await nodeFetch('GET', `/rest/applications/${encodedId}/backend/status`)).body?.state === 'stopped');
  evidence.cases['DL-06'] = { stopped: true };

  // The app's log: the opened and refused lines, and never an address.
  evidence.opened = await opened();
  const logFiles = [];
  const walk = async folder => {
    for (const entry of await fs.readdir(folder, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name.endsWith('.log')) logFiles.push(full);
    }
  };
  await walk(dataRoot);
  let addressLogged = false;
  for (const file of logFiles) {
    const text = await fs.readFile(file, 'utf8').catch(() => '');
    if (text.includes(`127.0.0.1:${linkPort}`)) addressLogged = true;
    for (const line of text.split('\n')) if (/Applications: (opened|refused|could not open) a link/.test(line)) evidence.logLines.push(line.replace(/^.*?(Applications:)/, '$1'));
  }
  evidence.logFiles = logFiles.map(file => path.relative(dataRoot, file));
  assert(!addressLogged, 'the link address is in the app log');
  // The main process logs the id the page sent, cut to its first 120 characters (externalLinkIpc.ts bounds that untrusted value).
  const loggedId = applicationId.slice(0, 120);
  assert(evidence.logLines.filter(line => line === `Applications: opened a link for ${loggedId}`).length === evidence.opened.length,
    `one "opened" line per open: ${JSON.stringify(evidence.logLines)}`);
  assert(evidence.logLines.filter(line => line === `Applications: refused a link for ${loggedId}: only http and https links open`).length === 2, 'two "refused" lines (DL-05)');
  assert(evidence.linkServerLog.length === 0, `nothing reached the link target: ${JSON.stringify(evidence.linkServerLog)}`);

  // Expected, with its cause: none so far.
  const EXPECTED = [];
  evidence.unexpectedBrowserErrors = evidence.browserErrors.filter(line => !EXPECTED.some(pattern => pattern.test(line)));
  assert(evidence.unexpectedBrowserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.unexpectedBrowserErrors)}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (session) {
    try { evidence.cleanup.session = await session.cleanup(); } catch (error) { evidence.cleanup.sessionError = error.message; }
  }
  if (linkServer) await new Promise(resolve => linkServer.close(resolve)).then(() => { evidence.cleanup.linkServer = 'closed'; });
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
