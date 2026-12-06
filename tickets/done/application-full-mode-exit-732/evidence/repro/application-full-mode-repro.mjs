#!/usr/bin/env node
// Reproduction probe for autobyteus-732 (Solution Designer, investigation; NOT a product test).
// What happens today when a user enters an application, leaves it to use AutoByteus, and enters again while the
// application's backend runs a job. Isolated: a probe-owned built node on its own temp data root and port, a probe-owned
// Nuxt dev server, headless Chromium, a test application (the configuration fixture with a job backend). Never the
// founder's app, data or nodes.
// Prerequisites: `pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-application-frontend-sdk build` (this worktree).
// Run (from the worktree root), under a clean environment:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     node tickets/in-progress/application-full-mode-exit-732/evidence/repro/application-full-mode-repro.mjs --output-dir=<new folder>
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential, redactCredentials } = access;
attachToProbeProcess();
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const { buildConfigurationProbePackage } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(root, 'tickets/in-progress/application-full-mode-exit-732/evidence/repro/out')));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));
const evidence = { startedAt: new Date().toISOString(), node: process.version, steps: {}, error: null };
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

// The test application's backend: one job that counts while it runs, in the worker's memory (as a real job would run in
// the application's backend). `jobStatus` answers with the worker's process id, so a restarted backend shows.
const JOB_BACKEND = `let job = null;
const status = () => ({ workerPid: process.pid, job: job && { startedAt: job.startedAt, ticks: job.ticks, elapsedMs: Date.now() - job.startedAt } });
export default {
  definitionContractVersion: '7',
  queries: {
    startJob: async () => { if (!job) { job = { startedAt: Date.now(), ticks: 0 }; job.timer = setInterval(() => { job.ticks += 1; }, 250); } return status(); },
    jobStatus: async () => status(),
  },
  agentToolHandlers: { search_with_key: async () => ({ content: [{ type: 'text', text: 'unused' }] }) },
};
`;
// The page: real frontend SDK; it shows the job and keeps a random page id, so a re-created page shows.
const PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
const pageId = Math.random().toString(36).slice(2, 10);
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: async ({ applicationClient, rootElement }) => {
    const status = () => applicationClient.backend.query("jobStatus");
    const startJob = () => applicationClient.backend.query("startJob");
    window.__probe = { pageId, status, startJob, typed: () => document.getElementById("draft").value };
    rootElement.innerHTML = '<header style="display:flex;justify-content:space-between;padding:16px 24px;border-bottom:1px solid #ddd;font-family:sans-serif"><b>Job Probe app</b><span>app header right side</span></header><div style="padding:24px;font-family:sans-serif"><p id="job">no job</p><textarea id="draft" placeholder="unsaved draft"></textarea></div>';
    const render = async () => { const s = await status(); document.getElementById("job").textContent = s.job ? "Job running: " + s.job.ticks + " ticks, worker " + s.workerPid : "No job, worker " + s.workerPid; };
    setInterval(render, 500); await render();
    document.body.dataset.ready = "1";
  },
});
`;

const visibleHostControls = page => page.evaluate(() => {
  const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  return {
    leftPanel: [...document.querySelectorAll('[data-test="app-left-panel-shell"]')].some(visible),
    leftStrip: [...document.querySelectorAll('[data-test="workspace-left-navigation-strip"]')].some(visible),
    buttons: [...document.querySelectorAll('button')].filter(visible).map(b => {
      const r = b.getBoundingClientRect();
      return { text: b.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), aria: b.getAttribute('aria-label'), box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] };
    }),
  };
});

let ownedRoot, backend, frontend, browser, failPage;
await fs.mkdir(outputDir, { recursive: true });
try {
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-732-repro-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = { ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace') };
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), applicationId: 'job-probe' });
  const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
  await fs.writeFile(pkg.manifestPath, JSON.stringify({ ...manifest, name: 'Job Probe' }, null, 2));
  await fs.writeFile(path.join(pkg.applicationRoot, 'backend/dist/entry.mjs'), JOB_BACKEND);
  const sourceFile = path.join(ownedRoot, 'page.mjs');
  await fs.writeFile(sourceFile, PAGE_SOURCE);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Job Probe</title></head><body style="margin:0;background:#fff"><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false));
  const graphql = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json());
  const imported = await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  evidence.steps.import = imported.errors ?? 'ok';
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).data.listApplications.find(a => a.localApplicationId === 'job-probe').id;
  const engineStatus = async () => (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/backend/status`, { headers: ownerHeaders() })).json();

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => fetch(`${frontendUrl}/applications`).then(r => r.ok).catch(() => false));

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  failPage = page;
  const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const appFrame = () => waitFor('app frame ready', async () => {
    const frame = page.frames().find(f => f.url().includes('/application-pages/'));
    return frame && (await frame.evaluate(() => document.body.dataset.ready === '1')) ? frame : null;
  });

  // 1. Applications list, then the application's setup page, then Enter.
  await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.getByText('Job Probe').first().waitFor({ timeout: timeoutMs });
  await shot('01-applications-list');
  await page.getByText('Job Probe').first().click();
  const enter = page.getByRole('button', { name: 'Enter application' });
  await waitFor('Enter enabled', async () => enter.isEnabled());
  evidence.steps.setupPage = { url: page.url(), engine: await engineStatus() };
  await shot('02-setup-page');
  if (process.argv.includes('--setup-only')) {
    await sleep(1500);
    await page.screenshot({ path: path.join(outputDir, 'S1-setup-page-full.png'), fullPage: true });
    const tech = page.getByRole('button', { name: 'Show technical details' }).first();
    if (await tech.count()) { await tech.click(); await sleep(300); await page.screenshot({ path: path.join(outputDir, 'S2-setup-technical-details.png'), fullPage: true }); }
    evidence.steps.setupText = (await page.locator('main').innerText()).slice(0, 8000);
    await enter.click();
    await appFrame();
    await page.getByTestId('application-immersive-trigger').click();
    await page.getByTestId('application-immersive-configure-toggle').click();
    await sleep(1500);
    await shot('S3-full-mode-configure-panel');
    evidence.steps.configurePanelText = (await page.getByTestId('application-immersive-control-panel').innerText()).slice(0, 6000);
    throw Object.assign(new Error('setup-only done'), { done: true });
  }
  await enter.click();
  let frame = await appFrame();
  await frame.evaluate(() => window.__probe.startJob());
  await frame.evaluate(() => { document.getElementById('draft').value = 'typed but not saved'; });
  await sleep(1500);
  const firstStatus = await frame.evaluate(() => window.__probe.status());
  const firstPageId = await frame.evaluate(() => window.__probe.pageId);
  evidence.steps.entered = { url: page.url(), status: firstStatus, pageId: firstPageId, engine: await engineStatus(), host: await visibleHostControls(page) };
  await shot('03-entered-full-mode-job-running');

  // 2. The only host control: the round trigger, then the panel with Exit.
  await page.getByTestId('application-immersive-trigger').click();
  evidence.steps.panelOpen = { host: await visibleHostControls(page) };
  await shot('04-host-controls-panel');
  await page.getByTestId('application-immersive-exit').click();
  await waitFor('left /applications/<id>', async () => !page.url().includes(encodeURIComponent(applicationId)) && !page.url().includes(applicationId));
  await sleep(500);
  evidence.steps.afterExit = { url: page.url(), engine: await engineStatus(), host: await visibleHostControls(page),
    iframes: await page.locator('iframe').count(), listText: (await page.locator('main').innerText()).slice(0, 600) };
  await shot('05-after-exit-applications-list');

  // 3. Use AutoByteus: open Agents from the normal navigation, wait a few seconds there.
  await page.goto(`${frontendUrl}/agents`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await sleep(3000);
  evidence.steps.usingAutoByteus = { url: page.url(), engine: await engineStatus(), host: await visibleHostControls(page) };
  await shot('06-using-autobyteus-agents');

  // 4. Enter again: Applications -> card -> setup page again -> Enter again.
  await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.getByText('Job Probe').first().click();
  await waitFor('Enter enabled again', async () => enter.isEnabled());
  evidence.steps.reentrySetupPage = { url: page.url(), phase: await page.getByTestId('application-setup-phase').count() > 0 ? 'setup page again' : 'other' };
  await shot('07-reentry-setup-page-again');
  await enter.click();
  frame = await appFrame();
  const secondStatus = await frame.evaluate(() => window.__probe.status());
  evidence.steps.reentered = { status: secondStatus, pageId: await frame.evaluate(() => window.__probe.pageId), draft: await frame.evaluate(() => window.__probe.typed()),
    engine: await engineStatus(), sameWorker: secondStatus.workerPid === firstStatus.workerPid,
    jobContinued: Boolean(secondStatus.job && firstStatus.job && secondStatus.job.startedAt === firstStatus.job.startedAt && secondStatus.job.ticks > firstStatus.job.ticks + 12) };
  await sleep(700);
  await shot('08-reentered-job-still-running');

  // 5. Reload application (panel): same worker?
  await page.getByTestId('application-immersive-trigger').click();
  await page.getByTestId('application-immersive-reload').click();
  await sleep(1000);
  frame = await appFrame();
  const thirdStatus = await frame.evaluate(() => window.__probe.status());
  evidence.steps.reload = { status: thirdStatus, sameWorker: thirdStatus.workerPid === firstStatus.workerPid, pageId: await frame.evaluate(() => window.__probe.pageId) };

  // 6. Browser back from full mode.
  await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
  await sleep(800);
  evidence.steps.browserBack = { url: page.url(), engine: await engineStatus() };
  evidence.result = 'Done';
} catch (error) {
  evidence.error = error?.done ? null : (error?.stack || String(error));
  if (!error?.done && failPage) { await failPage.screenshot({ path: path.join(outputDir, 'failure.png') }).catch(() => undefined); evidence.failureText = (await failPage.locator('body').innerText().catch(() => '')).slice(0, 2000); }
  if (evidence.error) process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(() => undefined);
  await stop(frontend);
  await stop(backend);
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).catch(() => undefined);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 2)));
  process.stdout.write(`${outputDir}/result.json\n`);
}
