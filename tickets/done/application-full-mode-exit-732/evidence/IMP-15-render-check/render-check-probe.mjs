#!/usr/bin/env node
// autobyteus-732 implementation render check (not API/E2E sign-off): the entered application beside the navigation, in a
// real browser against a real node on a probe-owned temp data root (test data only).
//
// Stack (as autobyteus-web/tests/e2e/application-page-isolation-probe.mjs): a built node from this worktree, the
// configuration fixture package with a page that starts the real frontend SDK, a Nuxt dev server, headless Chromium with
// the owner credential. It walks: Applications list → application page → Enter → leave to Agents → return by the running
// row (same page, its state kept) → Full screen and back → Agent activity and Configure panels → Stop (dialog) → the
// return screen → Settings "Show application runs". DOM checks per step, screenshots for the handoff.
// Run: env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" node render-check-probe.mjs --output-dir=<new folder>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();
const { buildConfigurationProbePackage } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(here, new Date().toISOString().replace(/[:.]/g, '-'))));
const timeoutMs = 120000;
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', node: process.version, commit: arg('commit', null), steps: {}, browserErrors: [], error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn) => {
  const deadline = Date.now() + timeoutMs;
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
  if (!child || exited(child)) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
};

// The app's page: the real SDK; a counter whose value lives only in this page (it survives only if the page is kept).
const PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement }) => {
    let count = 0;
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:32px"><h1 style="font-size:22px;margin:0 0 12px">Probe app</h1>'
      + '<p>Counter kept in this page only.</p><button id="inc" style="padding:6px 14px">Count 0</button>'
      + '<p><input id="note" placeholder="Type here" style="padding:6px;width:280px"></p>'
      + '<div id="scroller" style="height:120px;width:300px;overflow:auto;border:1px solid #ccc">'
      + '<div style="height:2000px;background:linear-gradient(#fff,#cde)">Scroll box</div></div></div>';
    const button = rootElement.querySelector("#inc");
    button.onclick = () => { count += 1; button.textContent = "Count " + count; };
    window.__count = () => count;
    // A new value on every load of this page: the same value after a round trip means the page was not reloaded.
    window.__loadId = Math.random().toString(36).slice(2);
    document.body.dataset.ready = "1";
  },
});
`;

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
const shot = async (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
try {
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'render-check-732-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = { ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace') };
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package') });
  const sourceFile = path.join(ownedRoot, 'probe-page.mjs');
  await fs.writeFile(sourceFile, PAGE_SOURCE);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, access.withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false));
  const graphql = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST',
    headers: access.ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json()).data;
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications
    .find(app => app.localApplicationId === 'configuration-probe').id;
  evidence.applicationId = applicationId;

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    // The dev proxy adds the owner credential to what it forwards, sockets included (TESTING.md § Browser probes).
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: access.probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => fetch(`${frontendUrl}/applications`).then(r => r.ok).catch(() => false));

  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  await access.attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(message.text()); });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  const visible = async selector => page.locator(selector).first().isVisible().catch(() => false);
  const appFrame = () => page.frames().find(f => f.url().includes('/application-pages/'));
  // The navigation: the expanded left panel at this width (the icon strip in narrower layouts).
  const agentsNav = () => page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first();
  const navigationShown = async () => agentsNav().isVisible().catch(() => false);

  // Warm the cold dev server (dependency re-optimization reloads the first pages; a harness effect).
  // Every page the steps visit, so no chunk is re-optimized (and reloaded) while an app page is kept.
  for (const route of ['/applications', '/settings', '/workspace', '/agents', `/applications/${encodeURIComponent(applicationId)}`]) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  await page.goto(`${frontendUrl}/applications`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
  await sleep(4000);

  // A. Applications list.
  await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('application card', async () => visible('[data-testid="application-card"]'));
  evidence.steps.A_list = { cardRunningChip: await visible('[data-testid="application-card"] [data-testid="application-running-chip"]') };
  await shot(page, 'A-applications-list');

  // S0. Settings as it renders (SR-009 compares it before and after the move into the default layout).
  await page.goto(`${frontendUrl}/settings`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('settings', async () => visible('[data-testid="settings-page-layout"]'));
  await sleep(1200);
  await shot(page, 'S0-settings-1440');
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1200);
  await shot(page, 'S0-settings-390');
  await page.setViewportSize({ width: 1440, height: 900 });
  evidence.steps.S0_settings = { navigationShown: await navigationShown() };

  // B. The application page (VIS-002): header, Enter, the app's sections, the default folder path.
  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const enter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('Enter enabled', async () => enter.isEnabled());
  await waitFor('settings section', async () => visible('[data-testid="application-configuration-section"]'));
  const defaultFolder = await page.locator('[data-testid="application-folder-default-path"]').first().textContent().catch(() => null);
  evidence.steps.B_page = {
    header: (await page.locator('[data-testid="application-page-header"]').innerText()).split('\n').filter(Boolean),
    agentsSection: await visible('[data-testid="application-agents-section"]'),
    settingsSection: await visible('[data-testid="application-configuration-section"]'),
    stopShown: await visible('[data-testid="application-page-stop"]'),
    defaultFolder: defaultFolder?.trim() ?? null,
    technicalDetailsGone: !(await page.getByText('technical details', { exact: false }).count()),
  };
  assert(evidence.steps.B_page.defaultFolder?.endsWith(`/applications/configuration-probe/workspace`), `default folder: ${defaultFolder}`);
  assert(!evidence.steps.B_page.stopShown, 'no Stop before the app runs');
  await sleep(1500);
  await waitFor('Enter enabled after the model lists load', async () => enter.isEnabled());
  await shot(page, 'B-application-page');
  await page.locator('[data-testid="application-page-header"]').screenshot({ path: path.join(outputDir, 'B-application-page-header.png') });

  // C. Enter: the app beside the navigation, with the bar; the strip dot; the running row.
  await enter.click();
  await waitFor('entered route', async () => page.url().includes('view=app'));
  await waitFor('bar', async () => visible('[data-testid="application-full-mode-bar"]'));
  const frame = await waitFor('app frame', async () => appFrame());
  await waitFor('page ready', async () => frame.evaluate(() => document.body.dataset.ready === '1'));
  await frame.click('#inc'); await frame.click('#inc');
  assert(await frame.evaluate(() => window.__count()) === 2, 'counter at 2');
  await waitFor('strip dot or running row', async () => (await visible('[data-test="strip-applications-running-dot"]')) || (await visible('[data-test="running-application-row"]')));
  evidence.steps.C_entered = {
    url: page.url().replace(frontendUrl, ''),
    barName: await page.locator('[data-testid="application-full-mode-name"]').innerText(),
    stripDot: await visible('[data-test="strip-applications-running-dot"]'),
    runningRow: await visible('[data-test="running-application-row"]'),
    navigationVisible: await navigationShown(),
  };
  await shot(page, 'C-entered-beside-navigation');

  // D. Leave to Agents: the app keeps running; its page stays mounted, hidden.
  await agentsNav().click();
  await waitFor('agents route', async () => new URL(page.url()).pathname === '/agents');
  await sleep(800);
  const host = page.locator('[data-testid="application-full-mode"]');
  evidence.steps.D_left = {
    hostHidden: (await host.getAttribute('class')).includes('invisible'),
    hostInert: (await host.getAttribute('inert')) !== null,
    frameStillAttached: Boolean(appFrame()),
    stripDot: await visible('[data-test="strip-applications-running-dot"]'),
    runningRow: await visible('[data-test="running-application-row"]'),
  };
  assert(evidence.steps.D_left.hostHidden && evidence.steps.D_left.frameStillAttached, 'kept page hidden, still attached');
  await shot(page, 'D-left-to-agents');

  // E. Return as left: the running row (or the strip's Applications then the card's Enter).
  if (await visible('[data-test="running-application-row"]')) await page.locator('[data-test="running-application-row"]').first().click();
  else {
    await page.locator('[data-nav-key="applications"]').first().click();
    await page.locator('[data-testid="application-card-enter"]').first().click();
  }
  await waitFor('back in the app', async () => page.url().includes('view=app') && visible('[data-testid="application-full-mode-bar"]'));
  evidence.steps.E_returned = { sameFrame: appFrame() === frame, counter: await frame.evaluate(() => window.__count()) };
  assert(evidence.steps.E_returned.counter === 2, 'the page kept its state');
  await shot(page, 'E-returned-same-state');

  // S. Settings and back (SR-009, CR-001): from the left panel, then from the strip. The same page, not reloaded: same
  // frame, same launch, same load, the typed text and the scroll kept.
  const launchOf = (f) => new URL(f.url()).search;
  await frame.fill('#note', 'kept across Settings');
  await frame.evaluate(() => { document.getElementById('scroller').scrollTop = 300; });
  const before = { loadId: await frame.evaluate(() => window.__loadId), launch: launchOf(frame) };
  const pageAsLeft = async () => ({
    sameFrame: appFrame() === frame,
    sameLaunch: Boolean(appFrame()) && launchOf(appFrame()) === before.launch,
    sameLoad: await frame.evaluate(() => window.__loadId) === before.loadId,
    note: await frame.evaluate(() => document.getElementById('note').value),
    scrollTop: await frame.evaluate(() => document.getElementById('scroller').scrollTop),
    counter: await frame.evaluate(() => window.__count()),
  });
  const backToTheApp = async () => {
    await page.locator('[data-testid="settings-nav-back"]').click();
    await waitFor('left Settings', async () => new URL(page.url()).pathname !== '/settings');
    await page.locator('[data-test="running-application-row"]').first().click();
    await waitFor('back in the app', async () => page.url().includes('view=app') && visible('[data-testid="application-full-mode-bar"]'));
  };
  const onSettings = async () => {
    await waitFor('settings route', async () => new URL(page.url()).pathname === '/settings');
    await waitFor('settings shown', async () => visible('[data-testid="settings-page-layout"]'));
    await sleep(600);
    const host = page.locator('[data-testid="application-full-mode"]');
    const hostPresent = (await host.count()) > 0;
    return {
      navigationShown: await navigationShown(),
      hostPresent,
      hostHidden: hostPresent && (await host.getAttribute('class')).includes('invisible'),
      hostInert: hostPresent && (await host.getAttribute('inert')) !== null,
      frameStillAttached: Boolean(appFrame()),
    };
  };
  evidence.steps.S_settingsRoundTrip = {};
  await page.locator('[data-test="app-left-panel-shell"] footer button').first().click();
  evidence.steps.S_settingsRoundTrip.leftPanel = { onSettings: await onSettings() };
  assert(evidence.steps.S_settingsRoundTrip.leftPanel.onSettings.frameStillAttached, 'left panel: the app page was closed on Settings');
  await shot(page, 'S1-settings-with-app-kept');
  await backToTheApp();
  evidence.steps.S_settingsRoundTrip.leftPanel.back = await pageAsLeft();
  await page.locator('[data-test="app-left-panel-collapse"]').click();
  await waitFor('strip', async () => visible('[data-test="workspace-left-navigation-strip"] [data-nav-key="settings"]'));
  await page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="settings"]').click();
  evidence.steps.S_settingsRoundTrip.strip = { onSettings: await onSettings() };
  await backToTheApp();
  evidence.steps.S_settingsRoundTrip.strip.back = await pageAsLeft();
  await shot(page, 'S2-back-in-the-app');
  for (const [from, result] of Object.entries(evidence.steps.S_settingsRoundTrip)) {
    const back = result.back;
    assert(back.sameFrame && back.sameLaunch && back.sameLoad, `${from}: the same page, not reloaded`);
    assert(back.note === 'kept across Settings' && back.scrollTop === 300 && back.counter === 2, `${from}: text, scroll and counter kept`);
    assert(!result.onSettings.navigationShown && result.onSettings.hostHidden && result.onSettings.frameStillAttached, `${from}: Settings without navigation, the page kept`);
  }

  // F. Full screen: no bar, no navigation; one floating control; back beside the navigation.
  await page.locator('[data-testid="application-full-screen-toggle"]').click();
  await waitFor('full screen control', async () => visible('[data-testid="application-full-screen-trigger"]'));
  evidence.steps.F_fullScreen = { bar: await visible('[data-testid="application-full-mode-bar"]'), navigation: await navigationShown() };
  await shot(page, 'F-full-screen');
  await page.locator('[data-testid="application-full-screen-trigger"]').click();
  await waitFor('full screen menu', async () => visible('[data-testid="application-full-screen-menu"]'));
  await shot(page, 'F-full-screen-menu');
  await page.locator('[data-testid="application-full-screen-exit"]').click();
  await waitFor('bar back', async () => visible('[data-testid="application-full-mode-bar"]'));
  evidence.steps.F_fullScreen.exitedNavigation = await navigationShown();

  // G. Agent activity and Configure in a side panel over the app; Esc closes.
  await page.locator('[data-testid="application-full-mode-menu-button"]').click();
  await page.locator('[data-testid="application-full-mode-activity"]').click();
  await waitFor('activity panel', async () => visible('[data-testid="application-activity-panel"]'));
  evidence.steps.G_panels = { activity: (await page.locator('[data-testid="application-activity-panel"]').innerText()).split('\n').filter(Boolean) };
  await shot(page, 'G-agent-activity-panel');
  await page.keyboard.press('Escape');
  await waitFor('activity closed', async () => !(await visible('[data-testid="application-activity-panel"]')));
  await page.locator('[data-testid="application-full-mode-menu-button"]').click();
  await page.getByRole('menuitem', { name: 'Configure' }).click();
  await waitFor('configure panel', async () => visible('[data-testid="application-configure-panel"]'));
  await sleep(800);
  await shot(page, 'G-configure-panel');
  await page.keyboard.press('Escape');
  await waitFor('configure closed', async () => !(await visible('[data-testid="application-configure-panel"]')));

  // H. Stop asks once; confirming closes the page and returns to the screen used before entering.
  await page.locator('[data-testid="application-full-mode-menu-button"]').click();
  await page.locator('[data-testid="application-full-mode-stop"]').click();
  await waitFor('stop dialog', async () => visible('[data-testid="application-stop-body"]'));
  evidence.steps.H_stop = { body: await page.locator('[data-testid="application-stop-body"]').innerText() };
  await sleep(600); // the dialog's fade-in
  await shot(page, 'H-stop-dialog');
  await page.locator('[role="dialog"] button').last().click();
  await waitFor('left the app', async () => !page.url().includes('view=app'));
  await waitFor('no running mark', async () => !(await visible('[data-test="strip-applications-running-dot"]')) && !(await visible('[data-test="running-application-row"]')));
  evidence.steps.H_stop.returnedTo = new URL(page.url()).pathname;
  evidence.steps.H_stop.frameGone = !appFrame();
  const status = await (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/backend/status`, { headers: access.ownerHeaders() }).catch(() => null))?.json?.().catch(() => null);
  evidence.steps.H_stop.backendStatus = status;
  await shot(page, 'H-after-stop');

  // I. The page of the stopped app: Enter again, no Stop.
  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('page header', async () => visible('[data-testid="application-page-header"]'));
  evidence.steps.I_stoppedPage = { stopShown: await visible('[data-testid="application-page-stop"]'), chip: await visible('[data-testid="application-running-chip"]') };

  // J. Settings: "Show application runs".
  await page.goto(`${frontendUrl}/settings?section=server-settings`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const toggle = page.locator('[data-testid="show-application-runs-toggle"]');
  await waitFor('show runs switch', async () => toggle.isVisible());
  await toggle.scrollIntoViewIfNeeded();
  evidence.steps.J_settings = { checked: await toggle.getAttribute('aria-checked') };
  await page.locator('[data-testid="applications-feature-toggle-card"]').screenshot({ path: path.join(outputDir, 'J-settings-applications-card.png') });

  // K. Narrow window: the bar and the app page at 768.
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitFor('page header', async () => visible('[data-testid="application-page-header"]'));
  await sleep(800);
  await shot(page, 'K-application-page-768');

  evidence.result = evidence.browserErrors.length ? 'Pass with browser errors (see browserErrors)' : 'Pass';
} catch (error) {
  evidence.error = error?.stack ?? String(error);
} finally {
  await browser?.close().catch(() => undefined);
  await stop(frontend);
  await stop(backend);
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).catch(() => undefined);
  evidence.cleanup = { ownedRootRemoved: ownedRoot ? !(await fs.stat(ownedRoot).catch(() => null)) : true };
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'render-check.json'), `${access.redactCredentials ? access.redactCredentials(JSON.stringify(evidence, null, 2)) : JSON.stringify(evidence, null, 2)}\n`);
  console.log(`${evidence.result}: ${outputDir}`);
  if (evidence.error) console.log(evidence.error);
}
