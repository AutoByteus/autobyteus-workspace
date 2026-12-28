#!/usr/bin/env node
// The application header and outside links in a real browser against a real node (autobyteus-749, REQ-001…REQ-007,
// AC-001…AC-006; API/E2E; from the implementation's probe, kept as durable coverage).
// Hidden: headless Chromium only (A-12), a probe-owned built node and data root, a probe-owned Nuxt dev server and a
// probe-owned link-target server on 127.0.0.1 that records each request's method and path. Test data only; never the
// founder's apps, data or nodes, and nothing opens in a real browser.
//
// The test application's page (the current SDK) has its own header (icon and name, like Lead Radar), a new-tab link and
// a plain link to the link-target server, a link to its own second page, a button that asks for two links on one click,
// one that asks 6 s later (no click by then), a loop that asks every 700 ms, and buttons that post event L by hand (as a
// page written to misbehave would) with a `javascript:`, `file:` or `data:` address, or AutoByteus's own address.
//   HL-01 Enter: nothing of AutoByteus above the page; the shown row is bold with one ⋯; the menu's items; the page's
//         sandbox is unchanged (no popups, no top navigation)
//   HL-02 Agent activity and Configure from the menu (Configure ends with Links, "Ask before opening" on)
//   HL-03 Full screen: the document's own full screen, no navigation, the page focused; its end returns focus to ⋯
//         (in a browser that refuses full screen, such as Google Chrome without a window, a stand-in: fixtures/full-screen.mjs)
//   HL-04 a click on the new-tab link: the host sees the click's activation; the box (name, address, bold site); Open
//         after 500 ms opens one tab at the link-target server, and the activation is consumed
//   HL-05 Cancel: the next requests are refused for 3 s; two Cancels in a row: refused for the rest of the visit; the
//         navigation and Stop stay reachable
//   HL-06 a request 6 s after the click (a timer): refused
//   HL-07 a looping page: refused while hidden (the user elsewhere); back in it, one box, Cancel, no trap
//   HL-08 "Don't ask again" with Open: trusted on the node; the next link opens at once; two requests on one click open one tab
//   HL-09 the Links section shows "Ask before opening" off; turning it on asks again
//   HL-10 collapsed panel: the strip tile under Applications opens the menu with the app's name
//   HL-11 390 px: the strip tile and the drawer's row ⋯; an action closes the drawer
//   HL-13 an application built with an SDK from before autobyteus-749 (the newest `application-sdk-v*` tag whose source
//         sends no link request, or --released-sdk-ref): it loads and works; its new-tab link stays blocked as before that
//         change (no tab, no box, no request to the host)
//   HL-14 hand-posted requests on a click: `javascript:`, `file:`, `data:`, the window's own address and the node's
//         address are refused (the host receives each; no box, no tab, no request at the link target); a normal link
//         right after asks (the refusals were not a quiet period)
//   HL-15 a link to the app's own second page opens inside the app: no request to the host, no box, the frame navigates
//   HL-12 Stop from the row menu
// The probe fails on any console error or page error without a stated cause (a favicon request; the sandbox's report of
// blocking HL-13's older-SDK link; while warming up, the cold dev server's dependency re-optimization reload).
//
// Prerequisites: the server built (`pnpm -C autobyteus-server-ts build`) and the application SDK packages built
// (`pnpm -C autobyteus-application-sdk-contracts build`, `pnpm -C autobyteus-application-frontend-sdk build`); git, for
// that older SDK's source.
// Run: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-web
//   test:e2e:application-header-and-links -- --output-dir=<new folder>`
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const root = path.resolve(arg('root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')));
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-header-and-links', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH) || undefined;
const SDK_SOURCES = ['autobyteus-application-frontend-sdk/src', 'autobyteus-application-sdk-contracts/src'];
/** Whether the SDK at a ref sends an application's link requests to the host (since autobyteus-749). */
const sendsLinkRequests = ref => {
  try { execFileSync('git', ['-C', root, 'grep', '--quiet', '--fixed-strings', 'ui.open-link', ref, '--', ...SDK_SOURCES]); return true; }
  catch (error) { if (error.status === 1) return false; throw error; }
};
/** An SDK from before autobyteus-749: the newest released one that sends no link request, unless a ref is given. */
const olderSdkRef = arg('released-sdk-ref', '') || execFileSync('git', ['-C', root, 'tag', '--list', 'application-sdk-v*', '--sort=-v:refname'], { encoding: 'utf8' })
  .split('\n').map(tag => tag.trim()).filter(Boolean).find(tag => !sendsLinkRequests(tag));
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { provideFullScreen } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/full-screen.mjs')).href);
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const timeoutMs = Number(arg('timeout-ms', '120000'));

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, linkServerLog: [], browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(150);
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
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  return child;
};
const stop = async child => {
  if (!child) return 'not-started';
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); } }
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } await sleep(1000); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};

const pageSource = (linkBase, windowOrigin) => `
import { startApplication } from "@autobyteus/application-frontend-sdk";
// Event L posted by hand, as a page written to misbehave would: the launch hints are in the page's own address.
const postByHand = (url) => {
  const hints = new URLSearchParams(location.search);
  window.parent.postMessage({ channel: "autobyteus.application.host", contractVersion: "4", eventName: "autobyteus.application.ui.open-link",
    payload: { applicationId: hints.get("autobyteusApplicationId"), iframeLaunchId: hints.get("autobyteusIframeLaunchId"), url } }, hints.get("autobyteusHostOrigin"));
};
const CRAFTED = { "c-js": "javascript:alert(1)", "c-file": "file:///etc/hosts", "c-data": "data:text/html,<p>x</p>",
  "c-window": "${windowOrigin}/applications", "c-node": () => window.__nodeAddress };
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, openExternalLink }) => {
    rootElement.innerHTML = '<header id="app-header" style="display:flex;align-items:center;gap:12px;padding:16px 24px;border-bottom:1px solid #e5e7eb;font:600 20px system-ui">'
      + '<span style="width:32px;height:32px;border-radius:8px;background:#4f46e5;display:inline-block"></span>Configuration Probe</header>'
      + '<div style="font:16px system-ui;padding:24px;display:grid;gap:12px;justify-items:start">'
      + '<a id="newtab" href="${linkBase}/lead-1?q=founders&amp;ref=probe" target="_blank" rel="noopener noreferrer">A lead (new-tab link)</a>'
      + '<a id="plain" href="${linkBase}/plain">A plain link</a>'
      + '<a id="inapp" href="./second.html">Its own second page</a>'
      + Object.keys(CRAFTED).map((id) => '<button id="' + id + '">' + id + '</button>').join('')
      + '<button id="twice">Two links on one click</button>'
      + '<button id="later">A link in 6 s</button>'
      + '<button id="loop">Start asking in a loop</button><button id="stoploop">Stop the loop</button></div>';
    let loop = null;
    rootElement.querySelector("#twice").onclick = () => { openExternalLink("${linkBase}/twice-a"); openExternalLink("${linkBase}/twice-b"); };
    rootElement.querySelector("#later").onclick = () => { setTimeout(() => openExternalLink("${linkBase}/later"), 6000); };
    rootElement.querySelector("#loop").onclick = () => { loop = loop || setInterval(() => openExternalLink("${linkBase}/loop"), 700); };
    rootElement.querySelector("#stoploop").onclick = () => { clearInterval(loop); loop = null; };
    for (const [id, url] of Object.entries(CRAFTED)) rootElement.querySelector("#" + id).onclick = () => postByHand(typeof url === "function" ? url() : url);
    document.body.dataset.ready = "1";
  },
});
`;

// An application built with an SDK from before autobyteus-749: the same shape of page, a new-tab link.
const olderSdkPageSource = linkBase => `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement }) => {
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:24px;display:grid;gap:12px;justify-items:start"><h1 id="older-sdk">Older SDK app</h1>'
      + '<a id="newtab" href="${linkBase}/older-sdk-newtab" target="_blank" rel="noopener noreferrer">A new-tab link</a></div>';
    document.body.dataset.ready = "1";
  },
});
`;

let ownedRoot, backend, frontend, browser, linkServer;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'header-and-links-probe-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort, linkPort] = await Promise.all([choosePort(), choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const linkBase = `http://127.0.0.1:${linkPort}`;
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort, linkPort };

  // The link target: records each request's method and path (never its headers).
  linkServer = http.createServer((request, response) => {
    evidence.linkServerLog.push({ at: new Date().toISOString(), method: request.method, path: request.url });
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><title>Link target</title><p>Link target</p>');
  });
  await new Promise(resolve => linkServer.listen(linkPort, '127.0.0.1', resolve));
  const linkHits = () => evidence.linkServerLog.filter(line => line.path !== '/favicon.ico').map(line => line.path);

  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package') });
  const sourceFile = path.join(ownedRoot, 'probe-page.mjs');
  await fs.writeFile(sourceFile, pageSource(linkBase, frontendUrl));
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'second.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Second</title></head><body><p id="second">Its own second page</p></body></html>\n');

  // That SDK's source (contracts and frontend SDK) at its tag, bundled from TypeScript as an app's build would.
  assert(olderSdkRef, 'no released application SDK from before autobyteus-749 (tag application-sdk-v*); pass --released-sdk-ref=<ref>');
  evidence.olderSdkRef = olderSdkRef;
  const olderSdkRoot = path.join(ownedRoot, 'older-sdk');
  await fs.mkdir(olderSdkRoot, { recursive: true });
  const archive = execFileSync('git', ['-C', root, 'archive', '--format=tar', olderSdkRef, ...SDK_SOURCES], { maxBuffer: 64 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', olderSdkRoot], { input: archive });
  const olderSdkPkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'older-sdk-package'), applicationId: 'links-older-sdk' });
  const olderSdkSource = path.join(ownedRoot, 'older-sdk-page.mjs');
  await fs.writeFile(olderSdkSource, olderSdkPageSource(linkBase));
  await esbuild.build({ entryPoints: [olderSdkSource], bundle: true, format: 'esm', outfile: path.join(olderSdkPkg.applicationRoot, 'ui', 'app.js'), tsconfigRaw: {},
    alias: { '@autobyteus/application-frontend-sdk': path.join(olderSdkRoot, 'autobyteus-application-frontend-sdk/src/index.ts'),
      '@autobyteus/application-sdk-contracts': path.join(olderSdkRoot, 'autobyteus-application-sdk-contracts/src/index.ts') }, logLevel: 'silent' });
  await fs.writeFile(path.join(olderSdkPkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Older SDK</title></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
  evidence.olderSdkBundleHasOpenLink = (await fs.readFile(path.join(olderSdkPkg.applicationRoot, 'ui', 'app.js'), 'utf8')).includes('ui.open-link');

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
  const rest = async (method, route) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders() });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: olderSdkPkg.packageRoot } });
  const listed = (await graphql('{ listApplications { id localApplicationId } }')).listApplications;
  const applicationId = listed.find(app => app.localApplicationId === 'configuration-probe').id;
  const olderSdkApplicationId = listed.find(app => app.localApplicationId === 'links-older-sdk').id;
  evidence.applicationId = applicationId;
  evidence.olderSdkApplicationId = olderSdkApplicationId;
  const encodedId = encodeURIComponent(applicationId);
  const linkSettings = async () => (await rest('GET', `/applications/${encodedId}/link-settings`)).body;

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  }, 300000);

  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  evidence.fullScreen = await provideFullScreen(browser, context);
  await context.addInitScript(() => {
    if (window !== window.top) return;
    if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en');
    // Instrumentation: the window's activation right before and right after each window.open AutoByteus makes. A
    // CDP-synthesized mouse click activates the window again about 5 ms later (a probe-input artifact: on the native input
    // path the consumption holds, evidence/premise6), so consumption is read at the moment of the open.
    const open = window.open;
    window.__opens = [];
    window.open = function (...args) {
      const before = navigator.userActivation.isActive;
      const opened = open.apply(this, args);
      window.__opens.push({ url: String(args[0]), features: args[2] ?? null, before, after: navigator.userActivation.isActive });
      return opened;
    };
  });
  const page = await context.newPage();
  const openedTabs = [];
  context.on('page', tab => { if (tab !== page) openedTabs.push(tab); });
  const linkRequests = [];
  page.on('console', message => {
    if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`);
    if (/received open-link event/.test(message.text())) linkRequests.push(message.text());
    // The host must not log a link's address. The browser's own report of the sandbox blocking HL-13's older-SDK link
    // names it, and is not the host's.
    if (message.text().includes(`127.0.0.1:${linkPort}`) && !/^Blocked opening '.*' in a new window because the request was made in a sandboxed frame/.test(message.text())) {
      evidence.linkUrlLogged = (evidence.linkUrlLogged ?? 0) + 1;
    }
  });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  const shot = async name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const visible = async (selector, on = page) => on.locator(selector).first().isVisible().catch(() => false);
  const appFrame = (id = applicationId) => page.frames().find(frame => frame.url().includes(`/application-pages/${encodeURIComponent(id)}/`) || frame.url().includes(`/application-pages/${id}/`));
  const box = '[data-testid="application-link-confirm"]';
  const hostActivation = () => page.evaluate(() => navigator.userActivation.isActive);
  const openMenu = async (variant = 'row') => {
    await page.locator(variant === 'row' ? '[data-testid="application-controls-menu-button-row"]' : '[data-test="strip-shown-application"]').first().click();
    await waitFor(`${variant} menu`, () => visible(`[data-testid="application-controls-menu-${variant}"]`));
    return page.locator(`[data-testid="application-controls-menu-${variant}"] [role="menuitem"]`).evaluateAll(items => items.map(item => item.dataset.testid.replace('application-controls-', '')));
  };
  const readyFrame = async (id = applicationId) => {
    const frame = await waitFor('the app page', async () => appFrame(id));
    await waitFor('the app page ready', async () => frame.evaluate(() => document.body.dataset.ready === '1'));
    return frame;
  };
  /** A real click in the app's page (trusted input through the browser), then what came of it within `ms`. */
  const clickInPage = async (frame, selector, ms = 1500) => {
    const requestsBefore = linkRequests.length;
    const tabsBefore = openedTabs.length;
    await frame.click(selector);
    const activationAfterClick = await hostActivation();
    await sleep(ms);
    return { requests: linkRequests.length - requestsBefore, tabs: openedTabs.length - tabsBefore, box: await visible(box), activationAfterClick };
  };

  for (const route of ['/applications', '/agents', `/applications/${encodedId}`]) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  // Warm-up errors are kept apart; only the cold dev server's dependency re-optimization reload (TESTING.md, Browser
  // probes) is accepted there.
  const OPTIMIZER_RELOAD = [
    /console: Failed to load resource: the server responded with a status of 504 \(Outdated Optimize Dep\)/,
    /console: TypeError: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
    /console: \[nuxt\] error caught during app initialization H3Error: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
  ];
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);
  const unexpectedWarmup = evidence.warmupBrowserErrors.filter(line => !OPTIMIZER_RELOAD.some(pattern => pattern.test(line)));
  assert(unexpectedWarmup.length === 0, `unexpected browser errors while warming up: ${JSON.stringify(unexpectedWarmup)}`);

  // HL-01 Enter.
  await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const enter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('Enter enabled', async () => enter.isEnabled());
  await enter.click();
  let frame = await readyFrame();
  await waitFor('the row with its ⋯', () => visible('[data-testid="application-controls-menu-button-row"]'));
  const mainBox = await page.locator('main').first().boundingBox();
  const pageBox = await page.locator(`[data-testid="application-kept-page-${applicationId}"]`).boundingBox();
  const shownRow = page.locator('[data-test="running-application-row-shown"]');
  evidence.cases['HL-01'] = {
    oldBar: await page.locator('[data-testid="application-full-mode-bar"]').count(),
    pageTopOffset: pageBox.y - mainBox.y,
    rowText: (await shownRow.innerText()).replace(/\s+/g, ' ').trim(),
    rowBold: await shownRow.locator('[data-test="running-application-row"]').evaluate(el => getComputedStyle(el).fontWeight),
    rowStatus: await shownRow.locator('[data-test="running-application-row"]').getAttribute('data-status'),
    sandbox: await page.locator(`[data-testid="application-kept-page-${applicationId}"] iframe`).getAttribute('sandbox'),
  };
  await shot('HL-01-entered');
  evidence.cases['HL-01'].menuItems = await openMenu('row');
  await shot('HL-01-row-menu');
  await page.keyboard.press('Escape');
  evidence.cases['HL-01'].focusAfterEsc = await page.evaluate(() => document.activeElement?.dataset.testid);
  assert(evidence.cases['HL-01'].oldBar === 0 && evidence.cases['HL-01'].pageTopOffset === 0, `nothing above the page: ${JSON.stringify(evidence.cases['HL-01'])}`);
  assert(Number(evidence.cases['HL-01'].rowBold) >= 600 && evidence.cases['HL-01'].rowStatus === 'running', 'the shown row: bold, running');
  assert(typeof evidence.cases['HL-01'].sandbox === 'string' && !/allow-popups|allow-top-navigation|allow-same-origin/.test(evidence.cases['HL-01'].sandbox),
    `the page's sandbox is unchanged: ${evidence.cases['HL-01'].sandbox}`);
  assert(JSON.stringify(evidence.cases['HL-01'].menuItems) === JSON.stringify(['fullScreen', 'activity', 'configure', 'reload', 'stop']), 'menu items');
  assert(evidence.cases['HL-01'].focusAfterEsc === 'application-controls-menu-button-row', 'Esc returns focus to ⋯');

  // HL-02 side panels.
  await openMenu('row');
  await page.locator('[data-testid="application-controls-activity"]').click();
  await waitFor('Agent activity panel', () => visible('[data-testid="application-activity-panel"]'));
  await shot('HL-02-agent-activity');
  await page.keyboard.press('Escape');
  await waitFor('panel closed', async () => !(await visible('[data-testid="application-activity-panel"]')));
  await openMenu('row');
  await page.locator('[data-testid="application-controls-configure"]').click();
  await waitFor('Configure panel', () => visible('[data-testid="application-configure-panel"]'));
  const links = page.locator('[data-testid="application-configure-panel"] [data-testid="application-links-section"]');
  await waitFor('Links section', () => links.isVisible());
  await links.scrollIntoViewIfNeeded();
  await shot('HL-02-configure-links');
  evidence.cases['HL-02'] = { askSwitch: await links.locator('[role="switch"]').getAttribute('aria-checked') };
  await page.keyboard.press('Escape');
  await waitFor('panel closed', async () => !(await visible('[data-testid="application-configure-panel"]')));
  assert(evidence.cases['HL-02'].askSwitch === 'true', 'Ask before opening is on by default');

  // HL-03 Full screen.
  await openMenu('row');
  await page.locator('[data-testid="application-controls-fullScreen"]').click();
  await waitFor('full screen', () => page.evaluate(() => document.fullscreenElement === document.documentElement));
  await sleep(500);
  const inFull = { navigation: await visible('[data-test="app-left-panel-shell"]') || await visible('[data-test="workspace-left-navigation-strip"]'),
    focus: await page.evaluate(() => document.activeElement?.tagName), escNote: await visible('[data-testid="application-full-screen-esc-note"]') };
  await shot('HL-03-full-screen');
  await page.evaluate(() => document.exitFullscreen());
  await waitFor('left full screen', async () => !(await page.evaluate(() => document.fullscreenElement)) && visible('[data-test="app-left-panel-shell"]'));
  await sleep(300);
  evidence.cases['HL-03'] = { inFull, focusAfter: await page.evaluate(() => document.activeElement?.dataset.testid) };
  assert(!inFull.navigation && inFull.focus === 'IFRAME' && !inFull.escNote, `in Full screen: ${JSON.stringify(inFull)}`);
  assert(evidence.cases['HL-03'].focusAfter === 'application-controls-menu-button-row', 'focus back on ⋯');

  // HL-04 ask, then Open.
  const ask = await clickInPage(frame, '#newtab', 300);
  await waitFor('the box', () => visible(box));
  const boxShownAt = Date.now();
  const boxText = (await page.locator(box).innerText()).replace(/\s+/g, ' ').trim();
  const address = await page.locator('[data-testid="application-link-address"]').innerText();
  const site = await page.locator('[data-testid="application-link-host"]').innerText();
  const focusInBox = await page.evaluate(() => document.activeElement?.dataset.testid);
  await shot('HL-04-box');
  await sleep(Math.max(0, 650 - (Date.now() - boxShownAt)));
  const tabsBeforeOpen = openedTabs.length;
  await page.locator('[data-testid="application-link-open"]').click();
  await waitFor('one tab', async () => openedTabs.length === tabsBeforeOpen + 1);
  const openRecord = await page.evaluate(() => window.__opens.at(-1));
  const activationLater = await hostActivation();
  await waitFor('the link target hit', async () => linkHits().includes('/lead-1?q=founders&ref=probe'));
  evidence.cases['HL-04'] = { ask, boxText, address, site, focusInBox, openRecord, activationLaterCdpArtifact: activationLater, tabUrl: openedTabs.at(-1).url(),
    tabOpener: await openedTabs.at(-1).evaluate(() => window.opener === null), hits: linkHits() };
  await openedTabs.at(-1).close();
  assert(ask.requests === 1 && ask.activationAfterClick === true, `the request arrived with the click's activation: ${JSON.stringify(ask)}`);
  assert(boxText.includes('Open link?') && boxText.includes('Configuration Probe') && address === `${linkBase}/lead-1?q=founders&ref=probe` && site === `127.0.0.1:${linkPort}`, `box: ${boxText}`);
  assert(focusInBox === 'application-link-open' && openRecord.before === true && openRecord.after === false && openRecord.features === 'noopener,noreferrer'
    && evidence.cases['HL-04'].tabOpener, `open: ${JSON.stringify(evidence.cases['HL-04'])}`);

  // HL-05 Cancel and the quiet period.
  const cancelOnce = async () => {
    await waitFor('the box', () => visible(box));
    await page.locator('[data-testid="application-link-cancel"]').click();
    await waitFor('box closed', async () => !(await visible(box)));
  };
  await clickInPage(frame, '#plain', 200);
  await shot('HL-05-box-plain-link');
  await cancelOnce();
  const quiet1 = await clickInPage(frame, '#plain', 1000);
  await sleep(2300);
  const afterQuiet = await clickInPage(frame, '#plain', 500);
  await cancelOnce();
  await sleep(3200);
  const visitQuiet = await clickInPage(frame, '#plain', 1000);
  const stopReachable = (await openMenu('row')).includes('stop');
  await page.keyboard.press('Escape');
  evidence.cases['HL-05'] = { quiet1, afterQuiet, visitQuiet, stopReachable, hits: linkHits() };
  assert(quiet1.requests === 1 && !quiet1.box && quiet1.tabs === 0, `refused within 3 s: ${JSON.stringify(quiet1)}`);
  assert(afterQuiet.box, 'asks again after 3 s');
  assert(visitQuiet.requests === 1 && !visitQuiet.box && visitQuiet.tabs === 0, `refused for the visit: ${JSON.stringify(visitQuiet)}`);
  assert(stopReachable && !linkHits().includes('/plain'), 'Stop reachable; the plain link never opened');

  // A new visit: leave and come back by the running row.
  await page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('back in the app', async () => page.url().includes('view=app'));
  frame = await readyFrame();
  await sleep(3200);

  // HL-06 a request 6 s after its click.
  const timer = await clickInPage(frame, '#later', 7500);
  evidence.cases['HL-06'] = timer;
  assert(timer.requests === 1 && !timer.box && timer.tabs === 0 && !linkHits().includes('/later'), `the timer's request refused: ${JSON.stringify(timer)}`);

  // HL-07 a looping page.
  const loopStart = await clickInPage(frame, '#loop', 1500);
  await shot('HL-07-loop-box');
  await cancelOnce();
  const requestsBeforeAway = linkRequests.length;
  await page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await page.locator('main').first().click({ position: { x: 400, y: 300 } }).catch(() => undefined);
  await sleep(2500);
  const away = { requests: linkRequests.length - requestsBeforeAway, box: await visible(box), tabs: openedTabs.length };
  await shot('HL-07-away-while-looping');
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('back in the app', async () => page.url().includes('view=app'));
  const backBox = await waitFor('one box back in the app', () => visible(box), 5000).catch(() => false);
  if (backBox) await cancelOnce();
  frame = await readyFrame();
  await sleep(300);
  await clickInPage(frame, '#stoploop', 300);
  if (await visible(box)) await cancelOnce();
  const navigationReachable = await visible('[data-testid="application-controls-menu-button-row"]');
  evidence.cases['HL-07'] = { loopStart, away, backBox, navigationReachable, hits: linkHits() };
  assert(loopStart.box, 'the loop asks once after the click');
  assert(away.requests > 0 && !away.box && !linkHits().includes('/loop'), `refused while hidden: ${JSON.stringify(away)}`);
  assert(navigationReachable, 'no trap');

  // HL-08 Don't ask again with Open; trusted links open at once, one per click.
  await sleep(3200);
  await page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('back in the app', async () => page.url().includes('view=app'));
  frame = await readyFrame();
  await sleep(3200);
  await clickInPage(frame, '#newtab', 200);
  await waitFor('the box', () => visible(box));
  await page.locator('[data-testid="application-link-dont-ask"]').check();
  await shot('HL-08-dont-ask-again');
  await sleep(650);
  let tabs = openedTabs.length;
  await page.locator('[data-testid="application-link-open"]').click();
  await waitFor('one tab', async () => openedTabs.length === tabs + 1);
  await openedTabs.at(-1).close();
  const trusted = await waitFor('trusted on the node', async () => (await linkSettings())?.askBeforeOpening === false && linkSettings());
  const atOnce = await clickInPage(frame, '#newtab', 1500);
  await openedTabs.at(-1)?.close();
  const twice = await clickInPage(frame, '#twice', 1500);
  await openedTabs.at(-1)?.close();
  evidence.cases['HL-08'] = { trusted, atOnce, twice, hits: linkHits() };
  assert(atOnce.tabs === 1 && !atOnce.box, `trusted: at once: ${JSON.stringify(atOnce)}`);
  assert(twice.requests === 2 && twice.tabs === 1 && linkHits().includes('/twice-a') && !linkHits().includes('/twice-b'), `one per click: ${JSON.stringify(twice)}`);

  // HL-09 the Links section.
  await openMenu('row');
  await page.locator('[data-testid="application-controls-configure"]').click();
  const linksSwitch = page.locator('[data-testid="application-configure-panel"] [data-testid="application-links-ask-switch"]');
  await waitFor('switch off', async () => (await linksSwitch.getAttribute('aria-checked')) === 'false');
  await linksSwitch.scrollIntoViewIfNeeded();
  await shot('HL-09-links-off');
  await linksSwitch.click();
  await waitFor('switch on and saved', async () => (await linksSwitch.getAttribute('aria-checked')) === 'true' && !(await linksSwitch.isDisabled()));
  const settingsAfter = await linkSettings();
  // The switch keeps the focus through its save, so Esc still closes the panel (732's panel, kept by REQ-001).
  const focusAfterToggle = await page.evaluate(() => {
    const active = document.activeElement;
    return { testId: active?.getAttribute('data-testid') ?? active?.tagName ?? null, inPanel: Boolean(active?.closest('[data-testid="application-configure-panel"]')) };
  });
  evidence.cases['HL-09'] = { settingsAfter, focusAfterToggle };
  assert(focusAfterToggle.inPanel, `the focus left the Configure panel after the switch saved (Esc cannot close it): ${JSON.stringify(focusAfterToggle)}`);
  await page.keyboard.press('Escape');
  await waitFor('panel closed', async () => !(await visible('[data-testid="application-configure-panel"]')));
  await sleep(300);
  const asksAgain = await clickInPage(frame, '#newtab', 800);
  await cancelOnce();
  evidence.cases['HL-09'] = { settingsAfter, focusAfterToggle, asksAgain };
  assert(settingsAfter.askBeforeOpening === true && asksAgain.box && asksAgain.tabs === 0, `asks again: ${JSON.stringify(evidence.cases['HL-09'])}`);

  // HL-10 collapsed panel: the strip tile.
  await page.locator('[data-test="app-left-panel-collapse"]').click();
  await waitFor('strip tile', () => visible('[data-test="strip-shown-application"]'));
  const stripOrder = await page.locator('[data-test="workspace-left-navigation-strip"] button').evaluateAll(buttons => buttons.map(b => b.dataset.navKey || b.dataset.test || ''));
  const stripItems = await openMenu('strip');
  // The menu's head: the icon tile (its initials, "CP") and the name, before the items.
  const stripMenuText = (await page.locator('[data-testid="application-controls-menu-strip"] > div').first().innerText()).replace(/\s+/g, ' ').trim();
  await shot('HL-10-strip-menu');
  await page.keyboard.press('Escape');
  evidence.cases['HL-10'] = { stripOrder, stripItems, stripMenuText, focusAfterEsc: await page.evaluate(() => document.activeElement?.dataset.test) };
  assert(stripOrder.indexOf('strip-shown-application') === stripOrder.indexOf('applications') + 1, `tile under Applications: ${stripOrder}`);
  assert(stripMenuText.includes('Configuration Probe') && stripItems.length === 5, 'strip menu with the name');
  await page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="applications"]').click().catch(() => undefined);

  // HL-11 390 px.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1000);
  await page.goto(`${frontendUrl}/applications/${encodedId}?view=app`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
  await readyFrame();
  await waitFor('narrow strip tile', () => visible('[data-test="strip-shown-application"]'));
  await shot('HL-11-390-strip');
  await page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="applications"]').click();
  await waitFor('drawer', () => visible('[data-test="app-left-navigation-drawer"]'));
  const drawerDots = await visible('[data-test="app-left-navigation-drawer"] [data-testid="application-controls-menu-button-row"]');
  await shot('HL-11-390-drawer');
  evidence.cases['HL-11'] = { drawerDots };
  assert(drawerDots, 'the drawer row has ⋯');
  await page.locator('[data-test="app-left-navigation-drawer"] [data-testid="application-controls-menu-button-row"]').click();
  await page.locator('[data-testid="application-controls-activity"]').click();
  await waitFor('panel, drawer closed', async () => visible('[data-testid="application-activity-panel"]') && !(await visible('[data-test="app-left-navigation-drawer"]')));
  await shot('HL-11-390-activity');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(800);

  // HL-13 an application built with an SDK from before autobyteus-749: it loads and works; its link stays blocked as before.
  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(olderSdkApplicationId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const olderSdkEnter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('older-SDK app: Enter enabled', async () => olderSdkEnter.isEnabled());
  await olderSdkEnter.click();
  const olderSdkFrame = await readyFrame(olderSdkApplicationId);
  const olderSdkHeading = await olderSdkFrame.evaluate(() => document.getElementById('older-sdk')?.textContent);
  const hitsBeforeOlderSdk = linkHits().length;
  const olderSdkClick = await clickInPage(olderSdkFrame, '#newtab', 1500);
  await shot('HL-13-older-sdk-app');
  evidence.cases['HL-13'] = { olderSdkRef, bundleHasOpenLink: evidence.olderSdkBundleHasOpenLink, olderSdkHeading, olderSdkClick,
    newHits: linkHits().slice(hitsBeforeOlderSdk), framePath: new URL(olderSdkFrame.url()).pathname.replace(/\/[^/]+\/[^/]+\/$/, '/…/') };
  assert(olderSdkHeading === 'Older SDK app', 'the older-SDK app loads and starts');
  assert(!evidence.olderSdkBundleHasOpenLink, 'an SDK from before autobyteus-749 sends no event L');
  assert(olderSdkClick.requests === 0 && olderSdkClick.tabs === 0 && !olderSdkClick.box && evidence.cases['HL-13'].newHits.length === 0,
    `its link stays blocked: ${JSON.stringify(evidence.cases['HL-13'])}`);

  // HL-14 hand-posted requests: refused by address before anything else; a normal link right after asks.
  await page.locator(`[data-test="running-application-row"][data-application-id="${applicationId}"]`).click();
  await waitFor('back in the first app', async () => visible(`[data-testid="application-kept-page-${applicationId}"]`));
  frame = await readyFrame();
  // The node's address as this window uses it (its bound REST endpoint); a page could learn it from its own requests.
  const nodeAddress = await page.evaluate(() => {
    const store = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('windowNodeContext');
    return `${new URL(store.getBoundEndpoints().rest).origin}/rest/health`;
  });
  await frame.evaluate(address => { window.__nodeAddress = address; }, nodeAddress);
  await sleep(3200);
  const crafted = {};
  for (const id of ['c-js', 'c-file', 'c-data', 'c-window', 'c-node']) crafted[id] = await clickInPage(frame, `#${id}`, 700);
  const control = await clickInPage(frame, '#newtab', 800);
  await shot('HL-14-control-box');
  if (await visible(box)) await cancelOnce();
  evidence.cases['HL-14'] = { nodeAddressOrigin: new URL(nodeAddress).origin, windowOrigin: frontendUrl, crafted, control, hits: linkHits() };
  for (const [id, result] of Object.entries(crafted)) {
    assert(result.requests === 1 && result.activationAfterClick && !result.box && result.tabs === 0, `${id} refused: ${JSON.stringify(result)}`);
  }
  assert(control.box && control.tabs === 0, `a normal link right after asks: ${JSON.stringify(control)}`);

  // HL-15 a link to the app's own page stays inside the app.
  await sleep(3200);
  const inApp = await clickInPage(frame, '#inapp', 300);
  await waitFor('the frame shows its second page', async () => (appFrame()?.url() ?? '').includes('/second.html'));
  evidence.cases['HL-15'] = { ...inApp, frameShowsSecondPage: true, tabsTotal: openedTabs.length };
  assert(inApp.requests === 0 && !inApp.box && inApp.tabs === 0, `an in-app link stays inside: ${JSON.stringify(inApp)}`);
  await shot('HL-15-in-app-link');

  // HL-12 Stop from the menu.
  const stopFrom = await visible('[data-testid="application-controls-menu-button-row"]') ? 'row' : 'strip';
  await openMenu(stopFrom);
  await page.locator('[data-testid="application-controls-stop"]').click();
  await waitFor('stop dialog', () => visible('[data-testid="application-stop-body"]'));
  await shot('HL-12-stop-dialog');
  await page.locator('[role="dialog"] button').last().click();
  await waitFor('left the app', async () => !page.url().includes('view=app'));
  await waitFor('no running row for the stopped app', async () => !(await visible(`[data-test="running-application-row"][data-application-id="${applicationId}"]`)));
  evidence.cases['HL-12'] = { stopFrom, returnedTo: new URL(page.url()).pathname };

  // Expected, with their causes: a browser's favicon request may 404 on the dev server; HL-13's click on the older-SDK
  // app's new-tab link is blocked by the page's sandbox (no allow-popups), as before 749. The browser reports that block
  // at least once (it repeats the report when the page is left); nothing was opened.
  const SANDBOX_BLOCKED_OLDER_SDK_LINK = /console: Blocked opening 'http:\/\/127\.0\.0\.1:\d+\/older-sdk-newtab' in a new window because the request was made in a sandboxed frame whose 'allow-popups' permission is not set\./;
  const EXPECTED = [/console: Failed to load resource: .*favicon/, SANDBOX_BLOCKED_OLDER_SDK_LINK];
  evidence.sandboxBlockedOlderSdkLink = evidence.browserErrors.filter(line => SANDBOX_BLOCKED_OLDER_SDK_LINK.test(line)).length;
  assert(evidence.sandboxBlockedOlderSdkLink >= 1, 'the sandbox blocked the older-SDK link');
  assert(!linkHits().includes('/older-sdk-newtab'), 'the older-SDK link opened nothing');
  evidence.unexpectedBrowserErrors = evidence.browserErrors.filter(line => !EXPECTED.some(pattern => pattern.test(line)));
  assert(evidence.unexpectedBrowserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.unexpectedBrowserErrors)}`);
  evidence.linkRequestsSeen = linkRequests.length;
  assert(!evidence.linkUrlLogged, 'the host logged a link URL');
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (linkServer) await new Promise(resolve => linkServer.close(resolve)).then(() => { evidence.cleanup.linkServer = 'closed'; });
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${evidence.result} (full screen: ${evidence.fullScreen}): ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
