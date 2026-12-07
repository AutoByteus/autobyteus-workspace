// Solution Designer reproduction (autobyteus-749): an entered application in an isolated desktop instance,
// driven over its control port (CDP) like a user. Test data only; never the user's app, data or nodes.
// Usage: node header-and-links-repro.mjs <repo root> <controlEndpoint> <outputDir>
// The test application's page has its own header (icon + the application's name, like Lead Radar and Proofline) and
// two links: a new-tab link (target=_blank, rel=noopener noreferrer, as Lead Radar renders its leads) and a plain link.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const [root, controlEndpoint, outputDir] = process.argv.slice(2);
const { chromium } = createRequire(path.join(root, 'autobyteus-web/package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(root, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evidence = { startedAt: new Date().toISOString(), steps: {}, consoleFromAppPage: [], newTargets: [], result: 'Incomplete', error: null };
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
    rootElement.innerHTML = '<header id="app-header" style="display:flex;align-items:center;gap:12px;padding:16px 24px;border-bottom:1px solid #e5e7eb;font:600 20px system-ui">'
      + '<span style="width:32px;height:32px;border-radius:8px;background:#4f46e5;display:inline-block"></span>Configuration Probe</header>'
      + '<div style="font:16px system-ui;padding:24px"><p><a id="newtab" href="https://example.com/lead-1" target="_blank" rel="noopener noreferrer">A lead (new-tab link)</a></p>'
      + '<p><a id="plain" href="https://example.com/plain">A plain link</a></p></div>';
    document.body.dataset.ready = "1";
  },
});
`;
await fs.mkdir(outputDir, { recursive: true });
let browser;
try {
  browser = await chromium.connectOverCDP(controlEndpoint);
  const cdp = await browser.newBrowserCDPSession();
  await cdp.send('Target.setDiscoverTargets', { discover: true });
  cdp.on('Target.targetCreated', ({ targetInfo }) => evidence.newTargets.push({ type: targetInfo.type, url: targetInfo.url, at: new Date().toISOString() }));
  const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().includes('/renderer/index.html'));
  assert(page, 'the instance window');
  page.on('console', m => { if (m.location()?.url?.includes('/application-pages/') || /sandbox|popup|new window/i.test(m.text())) evidence.consoleFromAppPage.push({ type: m.type(), text: m.text() }); });
  const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const visible = async sel => page.locator(sel).first().isVisible().catch(() => false);
  const appFrame = () => page.frames().find(f => f.url().includes('/application-pages/'));
  const backendUrl = process.env.ISO_BACKEND_URL;
  const call = (kind, a, b) => page.evaluate(async ([base, kind, a, b]) => {
    if (kind === 'gql') {
      const r = await fetch(`${base}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: a, variables: b ?? {} }) });
      return r.json();
    }
    const r = await fetch(`${base}/rest${a}`, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, [backendUrl, kind, a, b]);
  const go = async hash => {
    if (await page.evaluate(h => window.location.hash === h, hash)) { await page.evaluate(() => { window.location.hash = '#/agents'; }); await sleep(800); }
    await page.evaluate(h => { window.location.hash = h; }, hash); await sleep(1200);
  };
  evidence.steps.version = await page.evaluate(() => navigator.userAgent);
  // A fresh node has Applications off: turn it on in Settings, as a user would.
  await go('#/settings?section=applications');
  const off = await waitFor('applications section', async () => (await visible('[data-testid="applications-off-note"]')) ? 'off'
    : (await visible('[data-testid="applications-manager"]')) ? 'on' : null, 30000);
  if (off === 'off') {
    await page.locator('[data-testid="applications-off-link"]').click();
    const toggle = page.locator('[data-testid="applications-feature-toggle"]');
    await toggle.waitFor({ state: 'visible', timeout: 30000 });
    await toggle.click();
    await waitFor('Applications on', async () => /^\s*Enabled/.test(await page.locator('[data-testid="applications-feature-status"]').innerText()));
  }
  const pkgRoot = path.join(outputDir, '..', 'repro-package');
  const pkg = buildConfigurationProbePackage({ destination: pkgRoot });
  const sourceFile = path.join(outputDir, '..', 'repro-page.mjs');
  await fs.writeFile(sourceFile, PAGE_SOURCE);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
  const imported = await call('gql', 'mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  assert(!imported.errors || /already exists/.test(imported.errors[0]?.message ?? ''), `import: ${JSON.stringify(imported.errors)}`);
  const applicationId = (await call('gql', '{ listApplications { id localApplicationId } }')).data.listApplications.find(a => a.localApplicationId === 'configuration-probe').id;
  await go(`#/applications/${encodeURIComponent(applicationId)}`);
  const enter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('Enter enabled', () => enter.isEnabled());
  await enter.click();
  await waitFor('entered', () => visible('[data-testid="application-full-mode-bar"]'));
  const frame = await waitFor('app page', async () => { const f = appFrame(); return f && await f.evaluate(() => document.body.dataset.ready === '1') && f; });
  evidence.steps.iframeSandbox = await page.evaluate(() => document.querySelector('iframe[src*="/application-pages/"]')?.getAttribute('sandbox'));
  evidence.steps.header = {
    hostBarText: (await page.locator('[data-testid="application-full-mode-bar"]').innerText()).replace(/\s+/g, ' ').trim(),
    appHeaderText: await frame.evaluate(() => document.getElementById('app-header').innerText.trim()),
  };
  await shot('01-entered-two-headers');
  const frameUrlBefore = frame.url();
  const targetsBefore = evidence.newTargets.length;
  // A real click, as a user's (Playwright sends trusted mouse input through CDP).
  await frame.locator('#newtab').click();
  await sleep(3000);
  evidence.steps.newTabLinkClick = { newTargets: evidence.newTargets.slice(targetsBefore), frameUrlChanged: appFrame()?.url() !== frameUrlBefore };
  await shot('02-after-new-tab-link-click');
  const targetsBefore2 = evidence.newTargets.length;
  await frame.locator('#plain').click();
  await sleep(4000);
  const afterPlain = appFrame();
  evidence.steps.plainLinkClick = { newTargets: evidence.newTargets.slice(targetsBefore2), appFrameStillPresent: Boolean(afterPlain), frameUrlAfter: afterPlain ? afterPlain.url().replace(/\/application-pages\/[^/]+\/[^/]+/, '/application-pages/<id>/<token>') : null,
    iframeElementSrcHost: await page.evaluate(() => { const f = document.querySelector('iframe[title]'); try { return new URL(f?.src ?? '').pathname.split('/').slice(0, 2).join('/'); } catch { return null; } }) };
  await shot('03-after-plain-link-click');
  evidence.result = 'Done';
} catch (error) {
  evidence.error = error instanceof Error ? error.stack : String(error);
} finally {
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  await browser?.close().catch(() => undefined);
}
