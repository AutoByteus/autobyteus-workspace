#!/usr/bin/env node
// What an open run shows while the Workspaces run list does not hold it (autobyteus-69 AC-001…AC-008; API/E2E).
//
// The web app reads the run list every 5 s. An application's runs are not in it while "Show application runs" is off (the
// default), and it holds only the newest six runs of an agent. An open run that is missing from it keeps its status and
// its live stream; a listed run that has stopped is still cleaned up.
//
// A probe-owned built node (own data root, the agent runtime scripted by `agy-failure-cli.mjs`: `HOLD_TURN` keeps a turn
// working, other text answers "OK"; no model, account or key) imports the configuration fixture application; a probe-owned
// Nuxt dev server serves the web app; headless Chromium does what the user does. "Stays" means: on every sample, one a
// second, until the page has read the run list four more times and at least 20 s have passed.
//   UOR-001 an application's single agent, opened from Agent activity: Idle stays; the application's next input shows and
//           Running stays; left and opened again: Running stays; the application ends the run: Offline stays; the ended
//           run opened again: Offline stays
//   UOR-002 an application's working team: header, team row and member row stay Running; the page's team stream is closed
//           and refused: they keep Running; the application ends the team meanwhile; the page connects again: they read
//           Offline, and it stays (the stream's recovery may already have read that from the node while refused)
//   UOR-003 the user's own run, pushed out of the list by six newer runs: Idle stays; a follow-up typed in its view shows
//           and Running stays; ended from outside the page: Offline stays
//   UOR-004 a listed run ended from outside the page: Offline, the page closes its stream, and it stays
//   UOR-005 an application run the list does not hold, ended with its row's Stop button: Offline stays
//   UOR-006 an application run open in the page while the user stops the application on the Applications page: Offline
//           stays. It runs last: it stops the application.
// The probe fails on any page error and any console error. Accepted: the two lines the browser and the web app log for
// each refused team socket, only while UOR-002 refuses it; while warming up, the cold dev server's dependency
// re-optimization reload.
//
// Prerequisites: `pnpm -C autobyteus-server-ts build`, the web app's dependencies, Chrome or Chromium (Playwright's own,
// or `--browser-executable`). About 8 minutes.
// Test data only; the node keeps its own database vault.
// Run: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-web
//   test:e2e:unlisted-open-run --output-dir=<new folder> [--cases=UOR-001,UOR-004] [--browser-executable=<path>]`
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  attachToBrowserContext, attachToProbeProcess, ownerHeaders, ownerSocketUrl, probeNodeEnvironment, redactCredentials, withNodeCredential,
} from '../fixtures/probe-node-access.mjs';
import { prepareOutputDir, probeOutputDir } from '../fixtures/probe-output-dir.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'unlisted-open-run', arg('output-dir')));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH || undefined);
const timeoutMs = Number(arg('timeout-ms', '120000'));
const onlyCases = arg('cases', '').split(',').filter(Boolean);
/** "Past the point" (the ticket's requirements): four list reads and at least 20 s. */
const READS_TO_STAY = 4;
const SECONDS_TO_STAY = 20;

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], refusedSocketErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---- owned processes: everything this probe starts is stopped on success, failure and Ctrl+C ----
let ownedRoot, backend, frontend, browser, interrupted = null, cleaningUp = null;
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  assert(!interrupted, `interrupted by ${interrupted}`);
  const log = createWriteStream(logPath);
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  return child;
};
const signalGroup = (child, signal) => { try { process.kill(-child.pid, signal); } catch { child.kill(signal); } };
const stop = async child => {
  if (!child) return 'not-started';
  if (!exited(child)) signalGroup(child, 'SIGTERM');
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { signalGroup(child, 'SIGKILL'); await sleep(1000); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
const cleanup = () => cleaningUp ??= (async () => {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
})();
const writeResult = async () => {
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(`${JSON.stringify(evidence, null, 2)}\n`).split(root).join('<repo>').split(os.homedir()).join('~'));
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
};
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  process.once(signal, async () => {
    interrupted = signal; evidence.error = `interrupted by ${signal}`; evidence.result = 'Fail';
    await cleanup(); await writeResult(); process.exit(code);
  });
}

/** Waits for `fn` to answer truthy. Ends at once when an owned process has exited or the probe is interrupted. */
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    assert(!interrupted, `interrupted by ${interrupted}`);
    for (const [name, child] of [['backend', backend], ['frontend', frontend]]) {
      assert(!child || !exited(child), `${name} exited ${child?.exitCode}/${child?.signalCode} while waiting for ${description}`);
    }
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

try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'unlisted-open-run-probe-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const userFolder = path.join(ownedRoot, 'user-folder');
  for (const folder of [path.join(dataRoot, 'logs'), path.join(dataRoot, 'memory'), path.join(dataRoot, 'temp_workspace'), userFolder]) {
    await fs.mkdir(folder, { recursive: true });
  }
  const [backendPort, frontendPort, refusedPort] = [await choosePort(), await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const refusedSocketUrl = `ws://127.0.0.1:${refusedPort}/refused`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  evidence.isolation = { backendPort, frontendPort };

  const application = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), agent: true });
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => (await fetch(`${backendUrl}/rest/health`)).ok, 240000);

  // ---- what the probe itself asks the node ----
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
    { input: { sourceKind: 'LOCAL_PATH', source: application.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications
    .find(app => app.localApplicationId === 'configuration-probe').id;
  const encodedId = encodeURIComponent(applicationId);
  assert((await rest('POST', `/applications/${encodedId}/backend/ensure-ready`)).status === 200, 'the application backend did not start');
  /** A backend query as the application's page sends it: how the application starts, feeds and ends its runs. */
  const appQuery = async (name, input) => {
    const page = await rest('GET', `/applications/${encodedId}/page`);
    assert(page.status === 200, `application page: ${page.status}`);
    const reply = await rest('POST', `${page.body.pagePath}/backend/queries/${name}`, { input });
    assert(reply.status === 200, `${name}: ${reply.status} ${JSON.stringify(reply.body)}`);
    return reply.body.result;
  };
  let sequence = 0;
  const nextId = () => `uor-${Date.now()}-${sequence += 1}`;
  const activityOf = async runId => (await graphql('query($id: String!) { applicationAgentActivity(applicationId: $id) { runId status } }', { id: applicationId }))
    .applicationAgentActivity.find(row => row.runId === runId)?.status ?? null;
  const appAgentRun = text => appQuery('launchProbeAgentRun', { launchRequestId: nextId(), text });

  const userAgent = (await graphql('mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }',
    { i: { name: 'Probe User Agent', role: 'User', description: 'User agent', instructions: 'Answer.', category: 'test' } })).createAgentDefinition.id;
  /** The node's own status of a user run (the complete history, which holds every run). */
  const nodeRun = async runId => (await graphql('{ listWorkspaceRunHistory(limitPerAgent: null) { agentDefinitions { runs { runId status isActive } } } }'))
    .listWorkspaceRunHistory.flatMap(group => group.agentDefinitions).flatMap(agent => agent.runs).find(run => run.runId === runId) ?? null;
  /** Starts a user run of the user's own agent in the user's folder with its first message. */
  const userRun = async text => {
    const created = (await graphql('mutation($i: CreateAgentRunInput!) { createAgentRun(input: $i) { success message runId } }', { i: {
      agentDefinitionId: userAgent, workspaceRootPath: userFolder, llmModelIdentifier: 'gemini-3.8-flash-low', autoExecuteTools: true, runtimeKind: 'antigravity_cli',
    } })).createAgentRun;
    assert(created.success, `createAgentRun: ${created.message}`);
    const socket = new WebSocket(ownerSocketUrl(`${backendUrl.replace('http', 'ws')}/ws/agent/${created.runId}`));
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('the run socket did not open')); });
    const id = nextId();
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: created.runId, content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: `agent_run_input:${id}` } }));
    const expected = text.startsWith('HOLD_TURN') ? 'running' : 'idle';
    await waitFor(`the user run ${expected}`, async () => (await nodeRun(created.runId))?.status === expected);
    socket.close();
    return created.runId;
  };
  const endRun = async runId => {
    const ended = (await graphql('mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }', { id: runId })).terminateAgentRun;
    assert(ended.success, `terminateAgentRun: ${ended.message}`);
  };

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => (await fetch(`${frontendUrl}/applications`)).ok, 300000);

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'],
    handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  // UOR-002's loss of the team stream, only when the page asks for it: the open team socket is closed by the case and the
  // page's reconnects go to a port nothing listens on. (Stopping the node would end the run; cutting the network would
  // reload the dev page.)
  await context.addInitScript(refused => {
    const Native = window.WebSocket;
    window.__teamSockets = [];
    window.WebSocket = class extends Native {
      constructor(url, protocols) {
        const team = String(url).includes('/ws/agent-team/');
        super(team && window.__refuseTeamSocket ? refused : url, protocols);
        if (team) window.__teamSockets.push({ socket: this, url: String(url) });
      }
    };
  }, refusedSocketUrl);
  await context.addInitScript(() => {
    if (window === window.top && !localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en');
  });
  const page = await context.newPage();
  /** Set while UOR-002 refuses the team stream: only then are the lines of a refused attempt accepted. */
  let refusingTeamSocket = false;
  const REFUSED_SOCKET_LINES = [
    new RegExp(`^console: WebSocket connection to '${refusedSocketUrl.replaceAll('.', '\\.')}' failed`),
    /^console: Team WebSocket error: Error: WebSocket error/,
  ];
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const line = `console: ${message.text()}`;
    if (refusingTeamSocket && REFUSED_SOCKET_LINES.some(pattern => pattern.test(line))) evidence.refusedSocketErrors.push(line.split('\n')[0]);
    else evidence.browserErrors.push(line);
  });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  /** Every run list read the page made (the 5 s refresh and any other), with its answer. */
  const listReads = [];
  page.on('response', async response => {
    const request = response.request();
    if (request.method() !== 'POST' || !request.postData()?.includes('ListWorkspaceRunHistory')) return;
    const body = await response.text().catch(() => null);
    if (body !== null) listReads.push(body);
  });
  /** Which single-run streams the page opened and closed. */
  const runSockets = [];
  page.on('websocket', socket => {
    const where = new URL(socket.url()).pathname;
    if (!where.startsWith('/ws/agent/')) return;
    const entry = { runId: decodeURIComponent(where.slice('/ws/agent/'.length)), closed: false };
    runSockets.push(entry);
    socket.on('close', () => { entry.closed = true; });
  });
  const openStreamsOf = runId => runSockets.filter(entry => entry.runId === runId && !entry.closed).length;

  // Warm the cold dev server on every route the journeys visit (a first visit can re-optimize and reload).
  for (const route of ['/applications', `/applications/${encodedId}`, '/workspace', '/chat', '/agents']) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  const OPTIMIZER_RELOAD = [
    /console: Failed to load resource: the server responded with a status of 504 \(Outdated Optimize Dep\)/,
    /console: TypeError: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
    /console: \[nuxt\] error caught during app initialization H3Error: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
  ];
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);
  const unexpectedWarmup = evidence.warmupBrowserErrors.filter(line => !OPTIMIZER_RELOAD.some(pattern => pattern.test(line)));
  assert(unexpectedWarmup.length === 0, `unexpected browser errors while warming up: ${JSON.stringify(unexpectedWarmup)}`);

  // ---- what the user sees ----
  const HEADER = "[data-testid='agent-workspace-surface'] [title^='Agent Status:'], [data-testid='team-workspace-surface'] [title^='Agent Status:']";
  const headerStatus = () => page.evaluate(selector => document.querySelector(selector)?.getAttribute('title')?.replace('Agent Status: ', '') ?? null, HEADER);
  /** The status a row's dot in the Workspaces list shows, by the dot's color (`agentActivityPresentation`). */
  const dotStatus = rowSelector => page.evaluate(selector => {
    const colors = { 'bg-blue-500': 'Running', 'bg-green-500': 'Idle', 'bg-gray-400': 'Offline', 'bg-amber-500': 'Initializing', 'bg-red-500': 'Error' };
    const row = document.querySelector(selector);
    for (const element of row?.querySelectorAll('span') ?? []) {
      const color = Object.keys(colors).find(name => element.classList.contains(name));
      if (color) return colors[color];
    }
    return null;
  }, rowSelector);
  const agentRow = runId => `[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`;
  const agentShown = runId => async () => ({ header: await headerStatus(), row: await dotStatus(agentRow(runId)) });
  const bothRead = status => ({ header: status, row: status });
  const teamShown = teamRunId => async () => ({
    header: await headerStatus(),
    team: await page.evaluate(id => document.querySelector(`[data-test="workspace-team-row-${id}"] [data-test="team-aggregate-status-dot"]`)?.getAttribute('data-status') ?? null, teamRunId),
    member: await dotStatus(`[data-row-kind="stable_member"][data-team-run-id="${teamRunId}"]`),
  });
  const conversation = () => page.locator("[data-testid='agent-workspace-surface']").first().innerText();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /** Waits until the view reads `expected`. */
  const reads = async (what, read, expected, ms = 60000) => {
    let last = null;
    await waitFor(`${what}: ${JSON.stringify(expected)}`, async () => { last = await read(); return same(last, expected); }, ms)
      .catch(error => { throw new Error(`${error.message} (shown ${JSON.stringify(last)})`); });
  };
  /**
   * The view reads `expected` and keeps reading it past the point. With `notListed`, none of those list reads holds that
   * run; with `listed`, each holds it.
   */
  const stays = async (what, read, expected, { notListed, listed } = {}) => {
    await reads(what, read, expected);
    const from = listReads.length;
    const startedAt = Date.now();
    const seconds = () => Math.round((Date.now() - startedAt) / 1000);
    const check = async () => {
      const shown = await read();
      assert(same(shown, expected), `${what}: did not stay ${JSON.stringify(expected)}; read ${JSON.stringify(shown)} after ${seconds()} s and ${listReads.length - from} list reads`);
    };
    while (listReads.length - from < READS_TO_STAY || seconds() < SECONDS_TO_STAY) {
      assert(seconds() < 90, `${what}: the page read the run list ${listReads.length - from} times in ${seconds()} s, ${READS_TO_STAY} expected`);
      await check();
      await sleep(1000);
    }
    await sleep(1500); // the last answer is applied after it arrives
    await check();
    const during = listReads.slice(from);
    if (notListed) assert(during.every(body => !body.includes(notListed)), `${what}: precondition: the run list held the run`);
    if (listed) assert(during.every(body => body.includes(listed)), `${what}: precondition: the run list did not hold the run`);
    return { shown: expected, seconds: seconds(), listReads: during.length };
  };

  // ---- what the user does ----
  /** Opens a run from the application's page: Agent activity, the run's row. A fresh page load: no run of before is open. */
  const openFromActivity = async runId => {
    await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const row = page.locator(`[data-testid="application-agent-run"][data-run-id="${runId}"]`);
    await row.waitFor({ timeout: timeoutMs });
    await row.click();
  };
  /** In-app navigation, as a click in the page: no reload, the page's open runs stay. */
  const goInApp = async route => {
    await page.evaluate(to => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), route);
    await waitFor(`the route ${route}`, async () => new URL(page.url()).pathname === route);
    await sleep(1000);
  };
  /** Back to the application's page and into the run again, without a reload. */
  const leaveAndReopen = async runId => {
    await page.evaluate(() => { window.__samePage = true; });
    await goInApp('/agents');
    await sleep(8000); // longer than one list refresh away from the run
    await goInApp(`/applications/${encodedId}`);
    const row = page.locator(`[data-testid="application-agent-run"][data-run-id="${runId}"]`);
    await row.waitFor({ timeout: timeoutMs });
    await row.click();
    await waitFor('the run view again', headerStatus);
    assert(await page.evaluate(() => window.__samePage === true), 'the page was reloaded on the way back');
  };

  const runCase = async (id, fn) => {
    if (onlyCases.length && !onlyCases.includes(id)) return;
    const startedAt = Date.now();
    const details = {};
    process.stdout.write(`${id} started\n`);
    try {
      await fn(details);
      evidence.cases[id] = { result: 'Pass', seconds: Math.round((Date.now() - startedAt) / 1000), ...details };
    } catch (error) {
      if (interrupted) throw error;
      evidence.cases[id] = { result: 'Fail', seconds: Math.round((Date.now() - startedAt) / 1000), error: error.message, ...details };
    }
    await page.screenshot({ path: path.join(outputDir, `${id}.png`) });
    process.stdout.write(`${id} ${evidence.cases[id].result} (${evidence.cases[id].seconds} s)${evidence.cases[id].error ? `: ${evidence.cases[id].error}` : ''}\n`);
    await page.evaluate(() => { window.__refuseTeamSocket = false; }).catch(() => undefined);
    refusingTeamSocket = false;
  };

  await runCase('UOR-001', async details => {
    const { agentRunId: runId, bindingId } = await appAgentRun('first input of UOR-001');
    await waitFor('the first input done', async () => await activityOf(runId) === 'DONE');
    await openFromActivity(runId);
    details.idle = await stays('the idle run', agentShown(runId), bothRead('Idle'), { notListed: runId });
    await appQuery('sendProbeInput', { bindingId, text: 'HOLD_TURN second input of UOR-001' });
    await reads('the second input', agentShown(runId), bothRead('Running'));
    await waitFor('the second input in the view', async () => (await conversation()).includes('second input of UOR-001'), 30000);
    details.running = await stays('the working run', agentShown(runId), bothRead('Running'), { notListed: runId });
    await leaveAndReopen(runId);
    details.reopened = await stays('the working run opened again', agentShown(runId), bothRead('Running'), { notListed: runId });
    await appQuery('stopProbeBinding', { bindingId });
    details.stopped = await stays('the run the application ended', agentShown(runId), bothRead('Offline'), { notListed: runId });
    await leaveAndReopen(runId);
    details.endedReopened = await stays('the ended run opened again', agentShown(runId), bothRead('Offline'), { notListed: runId });
    details.stillReadable = (await conversation()).includes('second input of UOR-001');
    assert(details.stillReadable, 'the ended run is not readable');
  });

  await runCase('UOR-002', async details => {
    const { teamRunId, bindingId } = await appQuery('launchProbeRun', { launchRequestId: nextId(), text: 'HOLD_TURN team of UOR-002' });
    await waitFor('the team working', async () => await activityOf(teamRunId) === 'WORKING');
    await openFromActivity(teamRunId);
    const shown = teamShown(teamRunId);
    const running = { header: 'Running', team: 'running', member: 'Running' };
    const offline = { header: 'Offline', team: 'offline', member: 'Offline' };
    details.running = await stays('the working team', shown, running, { notListed: teamRunId });
    const openTeamSockets = () => page.evaluate(id => window.__teamSockets.filter(entry => entry.url.includes(id) && entry.socket.readyState === 1).length, teamRunId);
    refusingTeamSocket = true;
    details.closedByCase = await page.evaluate(id => {
      window.__refuseTeamSocket = true;
      const open = window.__teamSockets.filter(entry => entry.url.includes(id) && entry.socket.readyState === 1);
      open.forEach(entry => entry.socket.close(4000));
      return open.length;
    }, teamRunId);
    assert(details.closedByCase === 1, `one team stream was open: ${details.closedByCase}`);
    details.withoutStream = await stays('the team without its stream', shown, running, { notListed: teamRunId });
    assert(await openTeamSockets() === 0, 'precondition: the team stream was open again');
    await appQuery('stopProbeBinding', { bindingId });
    await waitFor('the node holds the team stopped', async () => await activityOf(teamRunId) === 'STOPPED');
    details.shownBeforeReconnect = await shown();
    assert(await openTeamSockets() === 0, 'precondition: the team stream was open again');
    assert(evidence.refusedSocketErrors.length > 0, 'precondition: the page did not try to connect while refused');
    await page.evaluate(() => { window.__refuseTeamSocket = false; });
    await waitFor('the team stream open again', async () => await openTeamSockets() === 1);
    refusingTeamSocket = false;
    await reads('the team once its stream is back', shown, offline);
    details.reconnected = await stays('the ended team', shown, offline, { notListed: teamRunId });
  });

  await runCase('UOR-003', async details => {
    const runId = await userRun('first task of UOR-003');
    await page.goto(`${frontendUrl}/chat?id=${runId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await reads('the opened run', headerStatus, 'Idle');
    for (let i = 1; i <= 6; i += 1) await userRun(`newer task ${i} of UOR-003`);
    await waitFor('the list no longer holds the run', async () => listReads.length > 0 && !listReads.at(-1).includes(runId), 30000);
    // Its row in the Workspaces list comes and goes with the list; the view's header and stream are the run's.
    details.idle = await stays('the idle run outside the list', headerStatus, 'Idle', { notListed: runId });
    assert(openStreamsOf(runId) === 1, `its stream is open: ${openStreamsOf(runId)}`);
    const composer = page.locator("[data-testid='agent-workspace-surface'] textarea").last();
    const send = page.locator('button[aria-label="Send message"]').last();
    await waitFor('Send enabled', async () => { await composer.fill('HOLD_TURN follow-up of UOR-003'); await sleep(200); return send.isEnabled(); });
    await send.click();
    await reads('the follow-up', headerStatus, 'Running');
    await waitFor('the follow-up in the view', async () => (await conversation()).includes('follow-up of UOR-003'), 30000);
    details.running = await stays('the working run outside the list', headerStatus, 'Running', { notListed: runId });
    await endRun(runId);
    details.ended = await stays('the run ended from outside', headerStatus, 'Offline', { notListed: runId });
  });

  await runCase('UOR-004', async details => {
    const runId = await userRun('only task of UOR-004');
    await page.goto(`${frontendUrl}/chat?id=${runId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    details.listed = await stays('the listed run', headerStatus, 'Idle', { listed: runId });
    assert(openStreamsOf(runId) === 1, `its stream is open: ${openStreamsOf(runId)}`);
    await endRun(runId);
    await waitFor('the page closes the stream of the stopped run', async () => openStreamsOf(runId) === 0, 30000);
    details.ended = await stays('the listed run that stopped', headerStatus, 'Offline', { listed: runId });
    assert(openStreamsOf(runId) === 0, `no stream of the stopped run is open: ${openStreamsOf(runId)}`);
  });

  await runCase('UOR-005', async details => {
    const { agentRunId: runId } = await appAgentRun('HOLD_TURN run of UOR-005');
    await waitFor('the run working', async () => await activityOf(runId) === 'WORKING');
    await openFromActivity(runId);
    details.running = await stays('the working run', agentShown(runId), bothRead('Running'), { notListed: runId });
    await page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).click();
    details.stopped = await stays('the run the user stopped', agentShown(runId), bothRead('Offline'), { notListed: runId });
    details.node = await activityOf(runId);
    assert(details.node === 'STOPPED', `the node holds the run stopped: ${details.node}`);
  });

  await runCase('UOR-006', async details => {
    const { agentRunId: runId } = await appAgentRun('HOLD_TURN run of UOR-006');
    await waitFor('the run working', async () => await activityOf(runId) === 'WORKING');
    await openFromActivity(runId);
    details.running = await stays('the working run', agentShown(runId), bothRead('Running'), { notListed: runId });
    await goInApp('/applications');
    await page.locator('[data-testid="application-card-stop"]').click();
    await page.locator('[data-testid="application-stop-body"]').waitFor({ timeout: 30000 });
    await page.locator('[role="dialog"] button').last().click();
    await waitFor('the node holds the run stopped', async () => await activityOf(runId) === 'STOPPED');
    await reads('its row on the Applications page', () => dotStatus(agentRow(runId)), 'Offline');
    await page.evaluate(() => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.back());
    await waitFor('the run view again', headerStatus);
    details.stopped = await stays('the run of the stopped application', agentShown(runId), bothRead('Offline'), { notListed: runId });
  });

  const failed = Object.entries(evidence.cases).filter(([, entry]) => entry.result !== 'Pass').map(([id]) => id);
  assert(Object.keys(evidence.cases).length > 0, `no case matches --cases=${onlyCases}`);
  assert(failed.length === 0, `failed cases: ${failed.join(', ')}`);
  assert(evidence.browserErrors.length === 0, `unexpected browser errors: ${JSON.stringify(evidence.browserErrors)}`);
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error ??= error?.stack || String(error);
  process.stderr.write(`${redactCredentials(evidence.error)}\n`);
} finally {
  if (!interrupted) {
    await cleanup();
    await writeResult();
    if (evidence.result !== 'Pass') process.exitCode = 1;
  }
}
