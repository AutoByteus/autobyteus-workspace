#!/usr/bin/env node
// TICKET PROBE (autobyteus-69, API/E2E, case API-11): how long an open run the list does not hold can show a stale
// status after the node is back. An application's working agent is open and not listed; the node is killed (SIGKILL: the
// page is told nothing), stays down for --down seconds (long enough for the stream's reconnect to reach its 30 s step),
// and starts again. Measured from the node answering health: when the view first shows what the node then holds.
// With --shown, "Show application runs" is on, so the list holds the run: the unchanged path, for comparison.
// A measurement: it records and asserts nothing. Same owned stack and access as the durable probe
// autobyteus-web/tests/e2e/run-history/unlisted-open-run-probe.mjs; no model, account or key.
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder> [--down=90] [--shown]
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const downSeconds = Number(arg('down', '90'));
const executablePath = arg('browser-executable', '/usr/bin/google-chrome');
const shownInList = process.argv.includes('--shown');

const evidence = { startedAt: new Date().toISOString(), downSeconds, shownInList, samples: [], sockets: [], browserErrors: 0, cleanup: {}, error: null };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const exited = child => child.exitCode !== null || child.signalCode !== null;
const waitFor = async (label, fn, ms = 120000) => {
  const deadline = Date.now() + ms; let last;
  while (Date.now() < deadline) { try { const value = await fn(); if (value) return value; } catch (error) { last = error; } await sleep(250); }
  throw new Error(`Timed out waiting for ${label}${last ? `: ${last.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => { const s = net.createServer(); s.once('error', reject); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const start = (command, args, cwd, env, logPath) => { const log = createWriteStream(logPath); const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); child.stdout.pipe(log); child.stderr.pipe(log); return child; };
const stop = async (child, signal = 'SIGTERM') => {
  if (!child) return 'not-started';
  if (!exited(child)) process.kill(-child.pid, signal);
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { process.kill(-child.pid, 'SIGKILL'); await sleep(1000); }
  return exited(child) ? 'stopped' : `STILL RUNNING ${child.pid}`;
};

let ownedRoot, backend, frontend, browser;
const stopAll = async () => {
  await browser?.close().catch(() => undefined);
  evidence.cleanup = { frontend: await stop(frontend), backend: await stop(backend) };
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true });
};
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await stopAll(); process.exit(130); });

await fs.mkdir(outputDir, { recursive: true });
try {
  if (!existsSync(path.join(serverDir, 'dist/app.js'))) throw new Error('Build the server first.');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab69o-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`, frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const startBackend = logName => start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot], serverDir,
    withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
      AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'),
      RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' }), path.join(ownedRoot, logName));
  const healthy = () => waitFor('backend health', async () => (await fetch(`${backendUrl}/rest/health`)).ok, 240000);
  backend = startBackend('backend.log');
  await healthy();
  const graphql = async (query, variables) => {
    const body = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const rest = async (method, route, body) => { const r = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body && JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), agent: true });
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  if (shownInList) await graphql('mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }');
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications.find(a => a.localApplicationId === 'configuration-probe').id;
  const encodedId = encodeURIComponent(applicationId);
  await rest('POST', `/applications/${encodedId}/backend/ensure-ready`);
  const pageQuery = async (name, input) => {
    const page = await rest('GET', `/applications/${encodedId}/page`);
    return (await rest('POST', `${page.body.pagePath}/backend/queries/${name}`, { input })).body.result;
  };
  /** What the node holds for the run: whether it is live, and the application's word for it. */
  const nodeHolds = async runId => ({
    live: (await graphql('query($id: String!) { getAgentRunResumeConfig(runId: $id) { isActive } }', { id: runId })).getAgentRunResumeConfig.isActive,
    activity: (await graphql('query($id: String!) { applicationAgentActivity(applicationId: $id) { runId status } }', { id: applicationId })).applicationAgentActivity.find(row => row.runId === runId)?.status ?? null,
  });

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL, AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(ownedRoot, 'frontend.log'));
  await waitFor('frontend', async () => (await fetch(`${frontendUrl}/applications`)).ok, 300000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top && !localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors += 1; });
  let clock = Date.now();
  page.on('websocket', ws => {
    const where = new URL(ws.url()).pathname; if (!where.startsWith('/ws/agent/')) return;
    ws.on('framereceived', () => undefined);
    evidence.sockets.push({ t: Math.round((Date.now() - clock) / 1000), event: 'open' });
    ws.on('close', () => evidence.sockets.push({ t: Math.round((Date.now() - clock) / 1000), event: 'close' }));
  });
  for (const route of ['/applications', `/applications/${encodedId}`, '/workspace']) { await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: 120000 }).catch(() => undefined); await sleep(1500); }

  const { agentRunId: runId } = await pageQuery('launchProbeAgentRun', { launchRequestId: `ab69o-${Date.now()}`, text: 'HOLD_TURN outage' });
  await waitFor('working', async () => (await nodeHolds(runId)).activity === 'WORKING');
  await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded' });
  const row = page.locator(`[data-testid="application-agent-run"][data-run-id="${runId}"]`);
  await row.waitFor({ timeout: 120000 }); clock = Date.now(); evidence.sockets = []; await row.click();
  const shown = () => page.evaluate(() => document.querySelector("[data-testid='agent-workspace-surface'] [title^='Agent Status:']")?.getAttribute('title')?.replace('Agent Status: ', '') ?? null);
  await waitFor('Running', async () => await shown() === 'Running');
  await sleep(12000);
  const note = (phase, extra = {}) => evidence.samples.push({ t: Math.round((Date.now() - clock) / 1000), phase, ...extra });
  const listed = async () => (await graphql('{ listWorkspaceRunHistory(limitPerAgent: 6) { agentDefinitions { runs { runId } } } }'))
    .listWorkspaceRunHistory.flatMap(g => g.agentDefinitions).flatMap(a => a.runs).some(r => r.runId === runId);
  evidence.listedByTheNode = await listed();
  const spinningCards = () => page.locator("[data-testid='agent-workspace-surface'] .animate-spin").count();
  note('before', { shown: await shown() });

  await stop(backend, 'SIGKILL');
  note('node killed');
  for (let i = 0; i < downSeconds; i += 5) { await sleep(5000); note('down', { shown: await shown() }); }
  backend = startBackend('backend-restarted.log');
  await healthy();
  const backAt = Date.now();
  note('node healthy again', { shown: await shown() });
  await rest('POST', `/applications/${encodedId}/backend/ensure-ready`);
  const wordOf = holds => !holds.live ? 'Offline' : holds.activity === 'WORKING' ? 'Running' : 'Idle';
  let matchedAfter = null;
  for (let i = 0; i < 90; i += 1) {
    const [view, holds] = [await shown(), await nodeHolds(runId).catch(() => null)];
    note('after', { shown: view, node: holds, spinners: await spinningCards() });
    if (holds && view === wordOf(holds)) { matchedAfter ??= Math.round((Date.now() - backAt) / 100) / 10; } else matchedAfter = null;
    if (matchedAfter !== null && (Date.now() - backAt) / 1000 - matchedAfter > 25) break;
    await sleep(1000);
  }
  evidence.secondsFromHealthyToTheNodesState = matchedAfter;
  await page.screenshot({ path: path.join(outputDir, 'API-11.png') });
} catch (error) {
  evidence.error = error.stack;
  console.error(error);
} finally {
  await stopAll();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 1)).split(root).join('<repo>').split(os.homedir()).join('~'));
  console.log(JSON.stringify({ secondsFromHealthyToTheNodesState: evidence.secondsFromHealthyToTheNodesState, error: evidence.error, cleanup: evidence.cleanup }));
}
