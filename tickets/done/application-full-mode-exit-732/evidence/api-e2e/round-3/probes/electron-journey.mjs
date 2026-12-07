// API/E2E temporary driver (autobyteus-732 API-40, AC-008 / ASM-001): the entered application in an isolated desktop
// instance (Electron) of this build, driven over its control port (CDP) like a user. Test data only.
// Usage: node electron-journey.mjs <repo root> <controlEndpoint> <outputDir> <phase: main|after-restart> [applicationId]
// Phase main: import the job fixture package with an SDK page that counts every second; Enter; type and scroll; leave
// to Agents for more than 60 s; return by the running row (the same page, its timer kept running while hidden, the same
// worker); Settings from the left panel and from the strip and back; Reload page (a new load, the same worker); Stop.
// Phase after-restart: the app is still stopped after the instance restart; Enter starts a new worker.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const [root, controlEndpoint, outputDir, phase, knownApplicationId] = process.argv.slice(2);
const { chromium } = createRequire(path.join(root, 'autobyteus-web/package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(root, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evidence = { phase, startedAt: new Date().toISOString(), steps: {}, result: 'Fail', error: null };
const assert = (c, m) => { if (!c) throw new Error(m); };
const waitFor = async (label, fn, ms = 120000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(300); }
  throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`);
};
const PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement }) => {
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:32px"><h1 style="font-size:22px">Probe app</h1>'
      + '<p>Seconds counted in this page: <b id="secs">0</b></p><p><input id="note" style="padding:6px;width:280px"></p>'
      + '<div id="scroller" style="height:120px;width:300px;overflow:auto;border:1px solid #ccc"><div style="height:2000px">Scroll box</div></div></div>';
    let seconds = 0;
    setInterval(() => { seconds += 1; rootElement.querySelector("#secs").textContent = String(seconds); }, 1000);
    window.__seconds = () => seconds;
    window.__loadId = Math.random().toString(36).slice(2);
    document.body.dataset.ready = "1";
  },
});
`;
await fs.mkdir(outputDir, { recursive: true });
let browser;
try {
  browser = await chromium.connectOverCDP(controlEndpoint);
  const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().includes('/renderer/index.html'));
  assert(page, 'the instance window');
  const shot = name => page.screenshot({ path: path.join(outputDir, `${phase}-${name}.png`) });
  const visible = async sel => page.locator(sel).first().isVisible().catch(() => false);
  const appFrame = () => page.frames().find(f => f.url().includes('/application-pages/'));
  const inApp = async () => visible('[data-testid="application-full-mode-bar"]');
  // Requests from the window carry the node credential; the driver never reads it.
  const backendUrl = process.env.ISO_BACKEND_URL;
  const call = (kind, a, b) => page.evaluate(async ([base, kind, a, b]) => {
    if (kind === 'gql') {
      const r = await fetch(`${base}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: a, variables: b ?? {} }) });
      return r.json();
    }
    const r = await fetch(`${base}/rest${a}`, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, [backendUrl, kind, a, b]);
  // Same-hash assignments do not navigate: pass through another route first.
  const go = async hash => {
    if (await page.evaluate(h => window.location.hash === h, hash)) { await page.evaluate(() => { window.location.hash = '#/agents'; }); await sleep(800); }
    await page.evaluate(h => { window.location.hash = h; }, hash); await sleep(1200);
  };
  let applicationId = knownApplicationId;
  const enc = () => encodeURIComponent(applicationId);
  const worker = async () => {
    const pageInfo = await call('rest', `/applications/${enc()}/page`);
    if (pageInfo.status !== 200) return { refused: pageInfo.status };
    return (await call('rest', `${pageInfo.body.pagePath}/backend/queries/jobStatus`, { input: {} })).body?.result;
  };
  const status = async () => (await call('rest', `/applications/${enc()}/backend/status`)).body;

  if (phase === 'main') {
    // A fresh node has Applications off: the user turns it on in Settings (the Applications section's note links to the toggle).
    await go('#/settings?section=applications');
    const off = await waitFor('applications section', async () => (await visible('[data-testid="applications-off-note"]')) ? 'off'
      : (await visible('[data-testid="applications-manager"]')) ? 'on' : null, 30000);
    if (off === 'off') {
      await page.locator('[data-testid="applications-off-link"]').click();
      const toggle = page.locator('[data-testid="applications-feature-toggle"]');
      await toggle.waitFor({ state: 'visible', timeout: 30000 });
      await toggle.click();
      await waitFor('Applications on', async () => /^\s*Enabled/.test(await page.locator('[data-testid="applications-feature-status"]').innerText()));
      evidence.steps.applicationsTurnedOn = true;
      await shot('00-applications-on');
    }
    const pkgRoot = path.join(outputDir, '..', 'electron-package');
    const pkg = buildConfigurationProbePackage({ destination: pkgRoot, job: true });
    const sourceFile = path.join(outputDir, '..', 'electron-probe-page.mjs');
    await fs.writeFile(sourceFile, PAGE_SOURCE);
    await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
      nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
      alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
    await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
      '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
    const imported = await call('gql', 'mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
      { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
    // A rerun on the same instance finds the package from the first attempt.
    assert(!imported.errors || /already exists/.test(imported.errors[0]?.message ?? ''), `import: ${JSON.stringify(imported.errors)}`);
    evidence.steps.importedNow = !imported.errors;
    applicationId = (await call('gql', '{ listApplications { id localApplicationId } }')).data.listApplications.find(a => a.localApplicationId === 'configuration-probe').id;
    evidence.applicationId = applicationId;

    // Enter from the application page.
    await go(`#/applications/${enc()}`);
    const enter = page.locator('[data-testid="application-page-enter"]');
    await waitFor('Enter enabled', () => enter.isEnabled());
    await enter.click();
    await waitFor('entered', inApp);
    let frame = await waitFor('app page', async () => { const f = appFrame(); return f && await f.evaluate(() => document.body.dataset.ready === '1') && f; });
    await frame.fill('#note', 'typed in Electron');
    await frame.evaluate(() => { document.getElementById('scroller').scrollTop = 300; });
    const first = { loadId: await frame.evaluate(() => window.__loadId), seconds: await frame.evaluate(() => window.__seconds()), worker: await waitFor('job', worker), startedAt: (await status()).startedAt };
    evidence.steps.entered = first;
    await shot('01-entered');

    // Use AutoByteus for more than 60 s: Agents.
    await page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click();
    await waitFor('agents', async () => page.url().includes('/agents'));
    await shot('02-agents-app-running');
    const awayMs = 65000;
    await sleep(awayMs);
    await page.locator('[data-test="running-application-row"]').first().click();
    await waitFor('back in the app', inApp);
    const back = { sameFrame: appFrame() === frame, loadId: await frame.evaluate(() => window.__loadId), note: await frame.evaluate(() => document.getElementById('note').value),
      scrollTop: await frame.evaluate(() => document.getElementById('scroller').scrollTop), seconds: await frame.evaluate(() => window.__seconds()), worker: await worker(), startedAt: (await status()).startedAt };
    evidence.steps.returnedAfter65s = { ...back, secondsCountedWhileHidden: back.seconds - first.seconds };
    await shot('03-returned');
    assert(back.sameFrame && back.loadId === first.loadId && back.note === 'typed in Electron' && back.scrollTop === 300, `page as left: ${JSON.stringify(back)}`);
    assert(back.seconds - first.seconds >= 60, `the hidden page's timer kept running: ${back.seconds - first.seconds} s`);
    assert(back.worker.pid === first.worker.pid && back.worker.ticks > first.worker.ticks && back.startedAt === first.startedAt, 'the same worker; its job continued');

    // Settings from the left panel and from the strip, and back.
    const settingsRoundTrip = async (open) => {
      await open();
      await waitFor('settings', () => visible('[data-testid="settings-page-layout"]'));
      const attached = Boolean(appFrame());
      await page.locator('[data-testid="settings-nav-back"]').click();
      await waitFor('left settings', async () => !page.url().includes('/settings'));
      // With the panel collapsed the running row is in the navigation drawer, which the strip's Applications icon opens.
      if (!(await visible('[data-test="running-application-row"]'))) {
        await page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="applications"]').click().catch(() => undefined);
        await sleep(500);
      }
      await waitFor('running row', () => visible('[data-test="running-application-row"]'));
      await page.locator('[data-test="running-application-row"]').first().click();
      await waitFor('back in the app', inApp);
      return { attachedOnSettings: attached, sameLoad: await frame.evaluate(() => window.__loadId) === first.loadId, note: await frame.evaluate(() => document.getElementById('note').value) };
    };
    evidence.steps.settingsFromLeftPanel = await settingsRoundTrip(() => page.locator('[data-test="app-left-panel-shell"] footer button').first().click());
    await page.locator('[data-test="app-left-panel-collapse"]').click();
    await waitFor('strip', () => visible('[data-test="workspace-left-navigation-strip"] [data-nav-key="settings"]'));
    evidence.steps.settingsFromStrip = await settingsRoundTrip(async () => {
      const strip = page.locator('[data-test="workspace-left-navigation-strip"]');
      evidence.steps.stripActivation = await strip.getAttribute('data-strip-activation');
      await strip.locator('[data-nav-key="settings"]').click();
      // A window too narrow for the docked panel: the strip opens the navigation drawer; its Settings navigates.
      if (evidence.steps.stripActivation === 'open-drawer') {
        await sleep(500);
        await shot('04a-strip-drawer');
        await page.locator('[data-test="app-left-navigation-drawer"] footer button:visible').first().click();
      }
    });
    for (const key of ['settingsFromLeftPanel', 'settingsFromStrip']) {
      const s = evidence.steps[key];
      assert(s.attachedOnSettings && s.sameLoad && s.note === 'typed in Electron', `${key}: ${JSON.stringify(s)}`);
    }
    await shot('04-after-settings');

    // ⋯ Reload page: a new load on the same worker.
    await page.locator('[data-testid="application-full-mode-menu-button"]').click();
    await page.getByRole('menuitem', { name: 'Reload page' }).click();
    frame = await waitFor('a new load', async () => { const f = appFrame(); return f && await f.evaluate(id => document.body.dataset.ready === '1' && window.__loadId !== id, first.loadId).catch(() => false) && f; });
    evidence.steps.reloadPage = { newLoad: true, worker: await worker() };
    assert(evidence.steps.reloadPage.worker.pid === first.worker.pid, 'Reload page keeps the worker');

    // Stop.
    await page.locator('[data-testid="application-full-mode-menu-button"]').click();
    await page.locator('[data-testid="application-full-mode-stop"]').click();
    await waitFor('stop dialog', () => visible('[data-testid="application-stop-body"]'));
    await sleep(600);
    await shot('05-stop-dialog');
    await page.locator('[role="dialog"] button').last().click();
    await waitFor('left the app', async () => !(await inApp()));
    await waitFor('no running row', async () => !(await visible('[data-test="running-application-row"]')));
    evidence.steps.stopped = { status: await status(), pageQuery: await worker(), frameGone: !appFrame() };
    await shot('06-after-stop');
    assert(evidence.steps.stopped.status.state === 'stopped' && evidence.steps.stopped.frameGone, `after Stop: ${JSON.stringify(evidence.steps.stopped)}`);
    evidence.firstWorkerPid = first.worker.pid;
  } else {
    // After the instance restart: still stopped; Enter starts a new worker.
    await waitFor('backend answers', async () => (await status())?.applicationId);
    const before = await status();
    await go(`#/applications/${enc()}`);
    await waitFor('page header', () => visible('[data-testid="application-page-header"]'));
    const marks = { runningRow: await visible('[data-test="running-application-row"]'), chip: await visible('[data-testid="application-running-chip"]') };
    const enter = page.locator('[data-testid="application-page-enter"]');
    await waitFor('Enter enabled', () => enter.isEnabled());
    await enter.click();
    await waitFor('entered', inApp);
    await waitFor('app page', async () => { const f = appFrame(); return f && await f.evaluate(() => document.body.dataset.ready === '1'); });
    const newWorker = await waitFor('job', worker);
    evidence.steps.afterRestart = { statusBeforeEnter: before, marks, newWorker };
    await shot('07-entered-after-restart');
    assert(before.state === 'stopped' && !marks.runningRow && !marks.chip, `still stopped after restart: ${JSON.stringify({ before, marks })}`);
    assert(newWorker.pid, 'a new worker after Enter');
    // Leave the instance as found: stop the app again.
    await page.locator('[data-testid="application-full-mode-menu-button"]').click();
    await page.locator('[data-testid="application-full-mode-stop"]').click();
    await waitFor('stop dialog', () => visible('[data-testid="application-stop-body"]'));
    await page.locator('[role="dialog"] button').last().click();
    await waitFor('stopped', async () => (await status()).state === 'stopped');
  }
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error?.stack ?? String(error);
} finally {
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, `${phase}-result.json`), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`${evidence.result} ${phase}${evidence.applicationId ? ` ${evidence.applicationId}` : ''}`);
  if (evidence.error) console.log(evidence.error);
  await browser?.close().catch(() => undefined); // connectOverCDP: close() disconnects; the instance keeps running
}
