#!/usr/bin/env node
// An entered application beside the navigation, in a real browser against a real node (autobyteus-732 AC-001…AC-007,
// AC-011; API/E2E).
//
// A probe-owned built node (own data root, the agent runtime scripted by `agy-failure-cli.mjs`) imports the configuration
// fixture package with a background job (`build-package.mjs` `job: true`: its worker counts, and `jobStatus` answers its
// pid, start time and count) and a page that starts the real frontend SDK (a counter, a text field and a scroll box that
// live only in that page, and a new load ID on every load). A probe-owned Nuxt dev server serves the web app; headless
// Chromium drives the user's journey:
//   FM-01 the application page: header with Enter, the app's agent by name ("comes with the app"), the default folder
//         `<app folder>/workspace`, no removed wording; an unsaved change disables Enter with "Save or cancel your
//         changes first."
//   FM-02 Enter: the app beside the navigation under the bar (name, Full screen, ⋯; no "Running" word); the app starts
//         one working and one done agent run: the bar says "1 agent working" and opens Agent activity (Working with what
//         it was asked, Done)
//   FM-03 leave to Agents: the page is kept hidden, the running row and the job continue; the running row brings back
//         the same page (same load, text, scroll, counter) and the same worker
//   FM-04 Settings and back from the left panel and from the strip: the same page, not reloaded
//   FM-05 Full screen: no navigation and no bar; its menu's "Back to AutoByteus" goes to the screen used before entering;
//         browser Back does the same; the worker is the same and its job continued
//   FM-06 ⋯ Reload page: a new page load, the same worker, the job continued
//   FM-07 a window reload on another screen: the running row is still there; it opens a new page on the same worker
//   FM-08 a second window of the node: the running row and the card's chip with Stop and Enter
//   FM-09 zh-CN: the bar, its menu and Agent activity in Chinese
//   FM-10 390 px: the strip stays, the bar is one line with the count as "● 1", the Full screen menu fits the window
//   FM-11 Stop: the dialog names the working agent; afterwards the page is closed, the running marks are gone in both
//         windows, the worker is stopped (a page query is refused), Agent activity reads Stopped and Done; Enter starts a
//         new worker and the saved setting is still there
// The probe fails on any console error or page error in its windows, except the ones with a stated cause (the 409 FM-11
// asserts after Stop, a favicon request; while warming up, the cold dev server's dependency re-optimization reload).
//
// Prerequisites: `pnpm -C autobyteus-server-ts build` and the application SDK packages built (`pnpm -C
// autobyteus-application-frontend-sdk build`). Test data only; the node keeps its own database vault.
// Run: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-web
//   test:e2e:application-full-mode -- --output-dir=<new folder>`
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential } from './fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-full-mode', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH) || undefined;
const timeoutMs = Number(arg('timeout-ms', '120000'));

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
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

// The app's page: the real SDK; a counter, a text field and a scroll box that live only in this page.
const PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement }) => {
    let count = 0;
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:32px"><h1 style="font-size:22px;margin:0 0 12px">Probe app</h1>'
      + '<button id="inc" style="padding:6px 14px">Count 0</button>'
      + '<p><input id="note" placeholder="Type here" style="padding:6px;width:280px"></p>'
      + '<div id="scroller" style="height:120px;width:300px;overflow:auto;border:1px solid #ccc">'
      + '<div style="height:2000px;background:linear-gradient(#fff,#cde)">Scroll box</div></div></div>';
    const button = rootElement.querySelector("#inc");
    button.onclick = () => { count += 1; button.textContent = "Count " + count; };
    window.__count = () => count;
    window.__loadId = Math.random().toString(36).slice(2);
    document.body.dataset.ready = "1";
  },
});
`;

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'application-full-mode-probe-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    // The app's team runs on the scripted Antigravity CLI: HOLD_TURN keeps a turn working, other text answers "OK".
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };

  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), job: true });
  const sourceFile = path.join(ownedRoot, 'probe-page.mjs');
  await fs.writeFile(sourceFile, PAGE_SOURCE);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');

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
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body === undefined ? {} : { 'content-type': 'application/json' }),
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications
    .find(app => app.localApplicationId === 'configuration-probe').id;
  evidence.applicationId = applicationId;
  const encodedId = encodeURIComponent(applicationId);
  /** A backend query as the app's page sends it, under its page path. */
  const pageQuery = async (name, input = {}) => {
    const page = await rest('GET', `/applications/${encodedId}/page`);
    if (page.status !== 200) return page;
    return rest('POST', `${page.body.pagePath}/backend/queries/${name}`, { input });
  };
  const worker = async () => (await pageQuery('jobStatus')).body?.result;
  const backendStatus = async () => (await rest('GET', `/applications/${encodedId}/backend/status`)).body;
  const activity = async () => (await graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId request status } }`, { id: applicationId })).applicationAgentActivity;
  const launch = async text => {
    const started = await pageQuery('launchProbeRun', { launchRequestId: `fm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text });
    assert(started.status === 200, `launch: ${JSON.stringify(started.body)}`);
    return started.body.result.teamRunId;
  };

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  }, Math.max(timeoutMs, 300000));

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  // The locale preference is the AutoByteus window's. An init script runs in every frame, and the application's sandboxed
  // iframe has no storage (reading `localStorage` throws there), so it sets the preference in the top window only.
  await context.addInitScript(() => {
    if (window !== window.top) return;
    if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en');
  });
  // Every window's console errors and page errors are collected; the probe fails on any without a stated cause (below).
  const watchErrors = (target, label) => {
    target.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`${label}console: ${message.text()}`); });
    target.on('pageerror', error => evidence.browserErrors.push(`${label}pageerror: ${error.message}`));
  };
  const page = await context.newPage();
  watchErrors(page, '');
  const shot = async (target, name) => target.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const visible = async (selector, on = page) => on.locator(selector).first().isVisible().catch(() => false);
  const appFrame = (on = page) => on.frames().find(frame => frame.url().includes('/application-pages/'));
  const agentsNav = () => page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first();
  const navigationShown = async () => agentsNav().isVisible().catch(() => false);
  const barText = async () => (await page.locator('[data-testid="application-full-mode-bar"]').innerText()).replace(/\s+/g, ' ').trim();
  const inApp = async () => page.url().includes('view=app') && visible('[data-testid="application-full-mode-bar"]');
  const readyFrame = async () => {
    const frame = await waitFor('the app page', async () => appFrame());
    await waitFor('the app page ready', async () => frame.evaluate(() => document.body.dataset.ready === '1'));
    return frame;
  };

  // Warm the cold dev server on every route the journey visits (a first visit can re-optimize and reload).
  for (const route of ['/applications', '/settings', '/workspace', '/agents', `/applications/${encodedId}`]) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  // Warm-up errors are kept in the evidence, apart from the journey's. The cold dev server's dependency re-optimization
  // (TESTING.md, Browser probes) answers a stale chunk with 504 "Outdated Optimize Dep" and the page reloads; only that
  // signature is accepted here, and any other warm-up error fails the probe.
  const OPTIMIZER_RELOAD = [
    /console: Failed to load resource: the server responded with a status of 504 \(Outdated Optimize Dep\)/,
    /console: TypeError: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
    /console: \[nuxt\] error caught during app initialization H3Error: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
  ];
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);
  const unexpectedWarmup = evidence.warmupBrowserErrors.filter(line => !OPTIMIZER_RELOAD.some(pattern => pattern.test(line)));
  assert(unexpectedWarmup.length === 0, `unexpected browser errors while warming up: ${JSON.stringify(unexpectedWarmup)}`);

  // FM-01 the application page.
  await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const enter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('Enter enabled', async () => enter.isEnabled());
  await waitFor('settings section', async () => visible('[data-testid="application-configuration-section"]'));
  const pageText = await page.locator('main').first().innerText();
  const removedWording = ['iframe host', 'runtime orchestration', 'manifest', 'execution resource', 'host-managed', 'loaded workspace', 'technical details', 'Enter application']
    .filter(word => pageText.toLowerCase().includes(word.toLowerCase()));
  const defaultFolder = (await page.locator('[data-testid="application-folder-default-path"]').first().textContent())?.trim();
  const agentsSection = await page.locator('[data-testid="application-agents-section"]').innerText();
  await page.fill('#application-configuration-greeting', 'kept through Stop');
  await waitFor('Enter disabled by the unsaved change', async () => enter.isDisabled());
  const unsavedReason = (await page.locator('[data-testid="application-page-entry-reason"]').innerText()).trim();
  await shot(page, 'FM-01-unsaved-change');
  await page.locator('[data-testid="application-configuration-save"]').click();
  await waitFor('saved, Enter enabled', async () => enter.isEnabled());
  await shot(page, 'FM-01-application-page');
  evidence.cases['FM-01'] = { removedWording, defaultFolder, agentsSection: agentsSection.split('\n').filter(Boolean), unsavedReason,
    chooser: await visible('[data-testid="application-slot-chooser"]'), stopBeforeRunning: await visible('[data-testid="application-page-stop"]') };
  assert(removedWording.length === 0, `removed wording on the page: ${removedWording}`);
  assert(defaultFolder?.endsWith('/applications/configuration-probe/workspace'), `default folder: ${defaultFolder}`);
  assert(/Probe Team/.test(agentsSection) && /comes with the app/i.test(agentsSection), `the app's team by name with its tag: ${agentsSection}`);
  assert(unsavedReason === 'Save or cancel your changes first.', `unsaved reason: ${unsavedReason}`);
  assert(!evidence.cases['FM-01'].chooser && !evidence.cases['FM-01'].stopBeforeRunning, 'no chooser, no Stop before the app runs');

  // FM-02 Enter; the app starts a working and a done run.
  await enter.click();
  await waitFor('entered', inApp);
  let frame = await readyFrame();
  await frame.click('#inc'); await frame.click('#inc');
  const firstWorker = await waitFor('the job answers', worker);
  const firstStartedAt = (await backendStatus()).startedAt;
  const doneRun = await launch('hello from the probe');
  await waitFor('the done run', async () => (await activity()).some(row => row.runId === doneRun && row.status === 'DONE'));
  const workingRun = await launch('HOLD_TURN look for leads');
  await waitFor('the bar counts 1 working agent', async () => (await barText()).includes('1 agent working'));
  const bar = await barText();
  await shot(page, 'FM-02-entered-working');
  await page.locator('[data-testid="application-full-mode-working"]').click();
  await waitFor('Agent activity panel', async () => visible('[data-testid="application-activity-panel"]'));
  const panel = await waitFor('Agent activity rows', async () => {
    const text = await page.locator('[data-testid="application-activity-panel"]').innerText();
    return /HOLD_TURN/.test(text) && /hello from the probe/.test(text) && text;
  });
  await shot(page, 'FM-02-agent-activity');
  await page.keyboard.press('Escape');
  await waitFor('panel closed', async () => !(await visible('[data-testid="application-activity-panel"]')));
  evidence.cases['FM-02'] = { bar, navigationShown: await navigationShown(), panel: panel.split('\n').filter(Boolean), worker: firstWorker, startedAt: firstStartedAt };
  assert(evidence.cases['FM-02'].navigationShown, 'the app beside the navigation');
  assert(!/\bRunning\b/.test(bar) && bar.includes('Configuration Probe'), `bar: ${bar}`);
  assert(/Working/.test(panel) && /HOLD_TURN look for leads/.test(panel) && /Done/.test(panel) && /hello from the probe/.test(panel), `Agent activity: ${panel}`);

  // FM-03 leave to Agents; return by the running row.
  await frame.fill('#note', 'kept while away');
  await frame.evaluate(() => { document.getElementById('scroller').scrollTop = 300; });
  const loadId = await frame.evaluate(() => window.__loadId);
  await agentsNav().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await sleep(1500);
  const host = page.locator('[data-testid="application-full-mode"]');
  const away = { hostHidden: (await host.getAttribute('class'))?.includes('invisible'), frameAttached: Boolean(appFrame()),
    runningRow: await visible('[data-test="running-application-row"]') };
  await shot(page, 'FM-03-left-to-agents');
  const ticksAway = (await worker()).ticks;
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('back in the app', inApp);
  const pageAsLeft = async () => ({ sameFrame: appFrame() === frame, sameLoad: await frame.evaluate(() => window.__loadId) === loadId,
    note: await frame.evaluate(() => document.getElementById('note').value), scrollTop: await frame.evaluate(() => document.getElementById('scroller').scrollTop),
    counter: await frame.evaluate(() => window.__count()) });
  const back = await pageAsLeft();
  const workerBack = await worker();
  evidence.cases['FM-03'] = { away, back, workerBack, ticksAway };
  assert(away.hostHidden && away.frameAttached && away.runningRow, `away: ${JSON.stringify(away)}`);
  assert(back.sameFrame && back.sameLoad && back.note === 'kept while away' && back.scrollTop === 300 && back.counter === 2, `back: ${JSON.stringify(back)}`);
  assert(workerBack.pid === firstWorker.pid && workerBack.ticks > firstWorker.ticks, 'the same worker, its job continued');

  // FM-04 Settings and back from the left panel and from the strip.
  const backFromSettings = async () => {
    await page.locator('[data-testid="settings-nav-back"]').click();
    await waitFor('left Settings', async () => new URL(page.url()).pathname !== '/settings');
    await page.locator('[data-test="running-application-row"]').first().click();
    await waitFor('back in the app', inApp);
    return pageAsLeft();
  };
  await page.locator('[data-test="app-left-panel-shell"] footer button').first().click();
  await waitFor('settings', async () => visible('[data-testid="settings-page-layout"]'));
  const fromPanel = { onSettingsFrameAttached: Boolean(appFrame()), back: await backFromSettings() };
  await page.locator('[data-test="app-left-panel-collapse"]').click();
  await waitFor('strip', async () => visible('[data-test="workspace-left-navigation-strip"] [data-nav-key="settings"]'));
  await page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="settings"]').click();
  await waitFor('settings', async () => visible('[data-testid="settings-page-layout"]'));
  const fromStrip = { onSettingsFrameAttached: Boolean(appFrame()), back: await backFromSettings() };
  evidence.cases['FM-04'] = { fromPanel, fromStrip };
  for (const [from, result] of Object.entries(evidence.cases['FM-04'])) {
    assert(result.onSettingsFrameAttached && result.back.sameFrame && result.back.sameLoad && result.back.note === 'kept while away', `${from}: ${JSON.stringify(result)}`);
  }
  await page.locator('[data-test="workspace-left-navigation-strip"] [data-test="app-left-panel-expand"], [data-test="app-left-panel-expand"]').first().click().catch(() => undefined);

  // FM-05 Full screen; Back to AutoByteus goes to the screen used before entering (here Agents); browser Back too.
  await agentsNav().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('entered from Agents', inApp);
  await page.locator('[data-testid="application-full-screen-toggle"]').click();
  await waitFor('full screen control', async () => visible('[data-testid="application-full-screen-trigger"]'));
  const fullScreen = { bar: await visible('[data-testid="application-full-mode-bar"]'), navigation: await navigationShown() };
  await shot(page, 'FM-05-full-screen');
  await page.locator('[data-testid="application-full-screen-trigger"]').click();
  await waitFor('full screen menu', async () => visible('[data-testid="application-full-screen-menu"]'));
  const fullScreenMenu = await page.locator('[data-testid="application-full-screen-menu"]').innerText();
  await page.locator('[data-testid="application-full-screen-back"]').click();
  await waitFor('left the app', async () => !page.url().includes('view=app'));
  const backTo = new URL(page.url()).pathname;
  await sleep(800);
  await shot(page, 'FM-05-back-to-autobyteus');
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('in the app again', inApp);
  const fullScreenAgain = await visible('[data-testid="application-full-screen-trigger"]');
  await page.goBack();
  await waitFor('browser Back left the app', async () => !page.url().includes('view=app'));
  const browserBackTo = new URL(page.url()).pathname;
  const workerAfterBack = await worker();
  evidence.cases['FM-05'] = { fullScreen, fullScreenMenu: fullScreenMenu.split('\n').filter(Boolean), backTo, fullScreenAgain, browserBackTo, workerAfterBack,
    startedAt: (await backendStatus()).startedAt };
  assert(!fullScreen.bar && !fullScreen.navigation, `full screen: ${JSON.stringify(fullScreen)}`);
  assert(/Exit full screen/.test(fullScreenMenu) && /Back to AutoByteus/.test(fullScreenMenu), `menu: ${fullScreenMenu}`);
  assert(backTo === '/agents', `Back to AutoByteus went to ${backTo}`);
  assert(!fullScreenAgain, 'the next Enter opens beside the navigation (Full screen is not remembered)');
  assert(browserBackTo === '/agents', `browser Back went to ${browserBackTo}`);
  assert(workerAfterBack.pid === firstWorker.pid && evidence.cases['FM-05'].startedAt === firstStartedAt, 'the same worker and backend start');

  // FM-06 ⋯ Reload page: a new load, the same worker.
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('in the app', inApp);
  const ticksBeforeReload = (await worker()).ticks;
  await page.locator('[data-testid="application-full-mode-menu-button"]').click();
  await page.getByRole('menuitem', { name: 'Reload page' }).click();
  await waitFor('a new load', async () => {
    const current = appFrame();
    return current && await current.evaluate(() => document.body.dataset.ready === '1' && window.__loadId).catch(() => false) && await current.evaluate(() => window.__loadId) !== loadId;
  });
  frame = appFrame();
  const reloaded = { newLoad: true, counter: await frame.evaluate(() => window.__count()), worker: await worker() };
  evidence.cases['FM-06'] = { ...reloaded, ticksBeforeReload };
  assert(reloaded.counter === 0 && reloaded.worker.pid === firstWorker.pid && reloaded.worker.ticks > ticksBeforeReload, `reload: ${JSON.stringify(reloaded)}`);

  // FM-07 a window reload on another screen: the running row stays; it opens a new page on the same worker.
  await agentsNav().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await page.reload({ waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('running row after a window reload', async () => visible('[data-test="running-application-row"]'));
  await shot(page, 'FM-07-after-window-reload');
  await page.locator('[data-test="running-application-row"]').first().click();
  await waitFor('in the app after the window reload', inApp);
  frame = await readyFrame();
  const afterWindowReload = { worker: await worker(), bar: await barText() };
  evidence.cases['FM-07'] = afterWindowReload;
  assert(afterWindowReload.worker.pid === firstWorker.pid && afterWindowReload.bar.includes('1 agent working'), `after window reload: ${JSON.stringify(afterWindowReload)}`);

  // FM-08 a second window of the node.
  const second = await context.newPage();
  watchErrors(second, 'second window ');
  await second.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('second window: running row', async () => visible('[data-test="running-application-row"]', second));
  await waitFor('second window: card chip', async () => visible('[data-testid="application-card"] [data-testid="application-running-chip"]', second));
  const card = await second.locator('[data-testid="application-card"]').first().innerText();
  evidence.cases['FM-08'] = { card: card.split('\n').filter(Boolean), cardStop: await visible('[data-testid="application-card-stop"]', second),
    cardEnter: await visible('[data-testid="application-card-enter"]', second) };
  await shot(second, 'FM-08-second-window');
  assert(evidence.cases['FM-08'].cardStop && evidence.cases['FM-08'].cardEnter, 'the card has Stop and Enter');

  // FM-09 zh-CN.
  const zh = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'UTC' });
  await attachToBrowserContext(zh);
  await zh.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
  const zhPage = await zh.newPage();
  watchErrors(zhPage, 'zh-CN window ');
  await zhPage.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('zh running row', async () => visible('[data-test="running-application-row"]', zhPage));
  await zhPage.locator('[data-test="running-application-row"]').first().click();
  await waitFor('zh in the app', async () => zhPage.url().includes('view=app') && visible('[data-testid="application-full-mode-bar"]', zhPage));
  await waitFor('zh bar count', async () => (await zhPage.locator('[data-testid="application-full-mode-bar"]').innerText()).includes('1 个智能体工作中'));
  const zhBar = (await zhPage.locator('[data-testid="application-full-mode-bar"]').innerText()).replace(/\s+/g, ' ');
  await zhPage.locator('[data-testid="application-full-mode-menu-button"]').click();
  const zhMenu = await zhPage.locator('[data-testid="application-full-mode-menu"]').innerText();
  await shot(zhPage, 'FM-09-zh-CN-menu');
  await zhPage.keyboard.press('Escape');
  await zhPage.locator('[data-testid="application-full-mode-working"]').click();
  await waitFor('zh activity', async () => visible('[data-testid="application-activity-panel"]', zhPage));
  const zhPanel = await waitFor('zh activity rows', async () => {
    const text = await zhPage.locator('[data-testid="application-activity-panel"]').innerText();
    return /HOLD_TURN/.test(text) && text;
  });
  await shot(zhPage, 'FM-09-zh-CN-agent-activity');
  evidence.cases['FM-09'] = { bar: zhBar, menu: zhMenu.split('\n').filter(Boolean), panel: zhPanel.split('\n').filter(Boolean) };
  assert(zhMenu.includes('重新加载页面') && !/Reload page|Configure|Stop application/.test(zhMenu), `zh menu: ${zhMenu}`);
  assert(!/\b(Working|Done|Agent activity)\b/.test(zhPanel), `zh panel: ${zhPanel}`);
  await zh.close();

  // FM-10 390 px.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1200);
  const barBox = await page.locator('[data-testid="application-full-mode-bar"]').boundingBox();
  const workingText = (await page.locator('[data-testid="application-full-mode-working"]').innerText()).replace(/\s+/g, ' ').trim();
  await shot(page, 'FM-10-390-bar');
  await page.locator('[data-testid="application-full-screen-toggle"]').click();
  await page.locator('[data-testid="application-full-screen-trigger"]').click();
  await waitFor('narrow full screen menu', async () => visible('[data-testid="application-full-screen-menu"]'));
  const menuBox = await page.locator('[data-testid="application-full-screen-menu"]').boundingBox();
  await shot(page, 'FM-10-390-full-screen-menu');
  await page.locator('[data-testid="application-full-screen-exit"]').click();
  await waitFor('bar back', async () => visible('[data-testid="application-full-mode-bar"]'));
  const strip = await visible('[data-test="workspace-left-navigation-strip"]');
  evidence.cases['FM-10'] = { barBox, workingText, menuBox, strip };
  assert(barBox && barBox.height <= 56, `the bar is one line: ${JSON.stringify(barBox)}`);
  assert(/●?\s*1$/.test(workingText) || workingText === '● 1' || workingText === '1', `the count at 390: "${workingText}"`);
  assert(menuBox && menuBox.x >= 0 && menuBox.x + menuBox.width <= 390 && menuBox.y + menuBox.height <= 844, `the menu fits: ${JSON.stringify(menuBox)}`);
  assert(strip, 'the strip stays at 390');
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(800);

  // FM-11 Stop.
  await page.locator('[data-testid="application-full-mode-menu-button"]').click();
  await page.locator('[data-testid="application-full-mode-stop"]').click();
  await waitFor('stop dialog', async () => visible('[data-testid="application-stop-body"]'));
  const stopBody = (await page.locator('[data-testid="application-stop-body"]').innerText()).trim();
  await sleep(600);
  await shot(page, 'FM-11-stop-dialog');
  await page.locator('[role="dialog"] button').last().click();
  await waitFor('left the app', async () => !page.url().includes('view=app'));
  await waitFor('no running mark', async () => !(await visible('[data-test="running-application-row"]')) && !(await visible('[data-test="strip-applications-running-dot"]')));
  await waitFor('second window: no running mark', async () => !(await visible('[data-test="running-application-row"]', second))
    && !(await visible('[data-testid="application-card"] [data-testid="application-running-chip"]', second)));
  const afterStop = {
    returnedTo: new URL(page.url()).pathname, frameGone: !appFrame(), status: await backendStatus(), pageQuery: (await pageQuery('jobStatus')).status,
    activity: await waitFor('Stopped and Done', async () => { const rows = await activity(); return rows.some(row => row.runId === workingRun && row.status === 'STOPPED') && rows; }),
  };
  await shot(page, 'FM-11-after-stop');
  await shot(second, 'FM-11-second-window-after-stop');
  assert(stopBody.includes('its working agent'), `the dialog names the working agent: ${stopBody}`);
  assert(afterStop.frameGone && afterStop.status.state === 'stopped' && afterStop.pageQuery !== 200, `after stop: ${JSON.stringify({ ...afterStop, activity: undefined })}`);
  assert(afterStop.activity.find(row => row.runId === doneRun)?.status === 'DONE', 'the done run stays Done');
  await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('Enter enabled after Stop', async () => enter.isEnabled());
  const greeting = await page.inputValue('#application-configuration-greeting');
  await enter.click();
  await waitFor('entered again', inApp);
  await readyFrame();
  const newWorker = await waitFor('a new worker', worker);
  evidence.cases['FM-11'] = { stopBody, afterStop, greeting, newWorker };
  assert(newWorker.pid !== firstWorker.pid && greeting === 'kept through Stop', `a new worker, the setting kept: ${JSON.stringify({ newWorker, greeting })}`);
  await second.close();

  // Expected, with their cause: FM-11 queries the stopped app's page backend and asserts its 409 (the browser logs the
  // failed load); a browser's favicon request may 404 on the dev server.
  const EXPECTED_BROWSER_ERRORS = [
    /console: Failed to load resource: the server responded with a status of 409/,
    /console: Failed to load resource: .*favicon/,
  ];
  const unexpected = evidence.browserErrors.filter(line => !EXPECTED_BROWSER_ERRORS.some(pattern => pattern.test(line)));
  evidence.unexpectedBrowserErrors = unexpected;
  assert(unexpected.length === 0, `unexpected browser errors: ${JSON.stringify(unexpected)}`);
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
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
