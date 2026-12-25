#!/usr/bin/env node
// TICKET PROBE (autobyteus-69, implementation): what app-run-status-repro.mjs does not run. Same stack and access as there
// (real built node + Nuxt dev web app + Chrome + the test-owned fixture application with the scripted Antigravity CLI).
//   R7  an application's working agent, open and unlisted, is ended from outside the page (the terminate mutation the
//       row's Stop uses): does the view read Offline, from the run's own stream?
//   R8  leave the view and open the run again in the same page session (client-side navigation, no reload)
//   R9  the node restarts while an unlisted run is open: does the view come to the run's real status?
//   R10 an application's working team whose stream is down for longer than two list refreshes (the browser's team
//       socket is closed and reconnects are refused), then restored
//   R11 the node restarts while the user's own unlisted run is open, and holds it stopped afterwards: nothing but the
//       reconnected stream can turn the view Offline
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder> [--only=R7,R10]
// It records and asserts nothing.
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
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, ownerSocketUrl, probeNodeEnvironment, withNodeCredential, redactCredentials } = access;
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const seconds = Number(arg('seconds', '20'));
const only = arg('only', '').split(',').filter(Boolean);
const executablePath = arg('browser-executable', '/usr/bin/google-chrome');

const evidence = { startedAt: new Date().toISOString(), seconds, cases: {}, browserErrors: [], cleanup: {}, error: null };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (label, fn, ms = 120000) => {
  const deadline = Date.now() + ms; let last;
  while (Date.now() < deadline) { try { const value = await fn(); if (value) return value; } catch (error) { last = error; } await sleep(250); }
  throw new Error(`Timed out waiting for ${label}${last ? `: ${last.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => { const s = net.createServer(); s.once('error', reject); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => { const log = createWriteStream(logPath); const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); child.stdout.pipe(log); child.stderr.pipe(log); return child; };
const stop = async child => {
  if (!child) return 'not-started';
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); } }
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } await sleep(1000); }
  return exited(child) ? 'stopped' : `STILL RUNNING ${child.pid}`;
};

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  if (!existsSync(path.join(serverDir, 'dist/app.js'))) throw new Error('Build the server first.');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab69b-')));
  const dataRoot = path.join(ownedRoot, 'server-data'); const folder = path.join(ownedRoot, 'user-folder');
  for (const f of [path.join(dataRoot, 'logs'), path.join(dataRoot, 'memory'), path.join(dataRoot, 'temp_workspace'), folder]) await fs.mkdir(f, { recursive: true });
  const [backendPort, frontendPort] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`, frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const startBackend = logName => start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot], serverDir,
    withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
      AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'),
      RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' }), path.join(ownedRoot, logName));
  backend = startBackend('backend.log');
  await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
  const graphql = async (query, variables) => {
    const body = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const rest = async (method, route, body) => { const r = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body && JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), agent: true });
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications.find(a => a.localApplicationId === 'configuration-probe').id;
  const encodedId = encodeURIComponent(applicationId);
  await rest('POST', `/applications/${encodedId}/backend/ensure-ready`);
  const pageQuery = async (name, input) => {
    const page = await rest('GET', `/applications/${encodedId}/page`);
    const reply = await rest('POST', `${page.body.pagePath}/backend/queries/${name}`, { input });
    if (reply.status !== 200) throw new Error(`${name}: ${reply.status} ${JSON.stringify(reply.body)}`);
    return reply.body.result;
  };
  const launchId = () => `ab69-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const activity = async () => (await graphql('query($id: String!) { applicationAgentActivity(applicationId: $id) { runId status } }', { id: applicationId })).applicationAgentActivity;
  const activityOf = async runId => (await activity()).find(row => row.runId === runId)?.status ?? null;
  const setShown = on => graphql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "${on}") }`);

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL, AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(ownedRoot, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return (await fetch(`${frontendUrl}/applications`)).ok; }, 300000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  const deadPort = await choosePort();
  await context.addInitScript(port => {
    const Native = window.WebSocket;
    window.__teamSockets = [];
    window.WebSocket = class extends Native {
      constructor(url, protocols) {
        const team = String(url).includes('/ws/agent-team/');
        super(team && window.__blockTeamSocket ? `ws://127.0.0.1:${port}/blocked` : url, protocols);
        if (team) window.__teamSockets.push(this);
      }
    };
  }, deadPort);
  await context.addInitScript(() => { if (window === window.top && !localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('pageerror', error => evidence.browserErrors.push(error.message));
  let clock = Date.now(); let sockets = [];
  page.on('websocket', ws => {
    const where = new URL(ws.url()).pathname; if (!/\/ws\/agent/.test(where)) return;
    sockets.push({ t: Date.now() - clock, event: 'open', where }); ws.on('close', () => sockets.push({ t: Date.now() - clock, event: 'close', where }));
  });
  for (const route of ['/applications', `/applications/${encodedId}`, '/workspace', '/chat', '/agents']) { await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: 120000 }).catch(() => undefined); await sleep(1500); }

  const statusShown = () => page.evaluate(() => document.querySelector("[data-testid='agent-workspace-surface'] [title^='Agent Status:'], [data-testid='team-workspace-surface'] [title^='Agent Status:']")?.getAttribute('title')?.replace('Agent Status: ', '') ?? null);
  const watch = async (id, truth) => {
    await waitFor(`${id}: the run view`, statusShown);
    clock = Date.now(); const samples = [];
    for (let i = 0; i <= seconds; i += 1) { samples.push({ s: i, shown: await statusShown(), truth: await truth() }); await sleep(1000); }
    return samples;
  };
  /** Opened as the user does: the application's page, Agent activity, the run's row. */
  const openFromActivity = async runId => {
    await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded' });
    const row = page.locator(`[data-testid="application-agent-run"][data-run-id="${runId}"]`);
    await row.waitFor({ timeout: 120000 }); sockets = []; clock = Date.now(); await row.click();
  };
  const run = async (id, fn) => {
    if (only.length && !only.includes(id)) return;
    try { evidence.cases[id] = await fn(); } catch (error) { evidence.cases[id] = { error: error.message }; }
    await page.screenshot({ path: path.join(outputDir, `${id}.png`) });
    const c = evidence.cases[id];
    const line = list => list?.map(s => `${s.s}s ${s.shown}/${s.truth ?? '-'}`).join(', ');
    console.log(id, c.error ?? ['samples', 'afterEnd', 'reopened', 'whileDown', 'afterRestart', 'down', 'restored'].filter(k => c[k]).map(k => `\n  ${k}: ${line(c[k])}`).join(''));
  };
  const appAgent = async text => (await pageQuery('launchProbeAgentRun', { launchRequestId: launchId(), text }));

  const shownNow = () => statusShown();
  const sample = async (count, truth) => {
    const samples = [];
    for (let i = 0; i < count; i += 1) { samples.push({ s: i, shown: await shownNow(), truth: await truth() }); await sleep(1000); }
    return samples;
  };
  /** In-app navigation, as a click in the page: no reload, the page's open runs stay. */
  const goInApp = route => page.evaluate(to => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), route);
  const listed = async runId => (await graphql('{ listWorkspaceRunHistory(limitPerAgent: 6) { agentDefinitions { runs { runId } } } }'))
    .listWorkspaceRunHistory.flatMap(g => g.agentDefinitions).flatMap(a => a.runs).some(r => r.runId === runId);
  const openWorking = async text => {
    const { agentRunId } = await appAgent(text);
    await waitFor('working', async () => await activityOf(agentRunId) === 'WORKING');
    await openFromActivity(agentRunId);
    return agentRunId;
  };

  await run('R7', async () => {
    const runId = await openWorking('HOLD_TURN ends while open');
    const samples = await watch('R7', () => activityOf(runId));
    const inList = await listed(runId);
    const ended = await graphql('mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }', { id: runId });
    const afterEnd = await sample(10, () => activityOf(runId));
    return { listed: inList, samples, ended: ended.terminateAgentRun, afterEnd, sockets };
  });
  await run('R8', async () => {
    const runId = await openWorking('HOLD_TURN leave and reopen');
    const samples = await watch('R8', () => activityOf(runId));
    await page.evaluate(() => { window.__samePageSession = true; });
    await goInApp('/agents');
    await sleep(8000);
    await goInApp(`/applications/${encodedId}`);
    const row = page.locator(`[data-testid="application-agent-run"][data-run-id="${runId}"]`);
    await row.waitFor({ timeout: 120000 }); await row.click();
    await waitFor('R8: the run view again', statusShown);
    const reopened = await sample(20, () => activityOf(runId));
    return { listed: await listed(runId), samePageSession: await page.evaluate(() => window.__samePageSession === true), samples, reopened, sockets };
  });
  await run('R9', async () => {
    const runId = await openWorking('HOLD_TURN node restart');
    const samples = await sample(8, () => activityOf(runId));
    const stoppedAs = await stop(backend);
    const whileDown = [];
    for (let i = 0; i < 6; i += 1) { whileDown.push({ s: i, shown: await shownNow() }); await sleep(1000); }
    backend = startBackend('backend-restarted.log');
    await waitFor('backend again', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
    await rest('POST', `/applications/${encodedId}/backend/ensure-ready`);
    const afterRestart = await sample(30, () => activityOf(runId).catch(() => null));
    // Whether the restarted node holds the run live (Idle, Running) or stopped (Offline).
    const nodeAfter = (await graphql('query($id: String!) { getAgentRunResumeConfig(runId: $id) { isActive } }', { id: runId })).getAgentRunResumeConfig;
    return { listed: await listed(runId), samples, stoppedAs, whileDown, afterRestart, nodeAfter, sockets };
  });
  await run('R10', async () => {
    const { teamRunId } = await pageQuery('launchProbeRun', { launchRequestId: launchId(), text: 'HOLD_TURN team stream down' });
    await waitFor('working', async () => await activityOf(teamRunId) === 'WORKING');
    await openFromActivity(teamRunId);
    const samples = await watch('R10', () => activityOf(teamRunId));
    const closed = await page.evaluate(() => { window.__blockTeamSocket = true; const open = window.__teamSockets.filter(s => s.readyState === 1); open.forEach(s => s.close(4000)); return open.length; });
    const down = await sample(20, () => activityOf(teamRunId));
    const openWhileDown = await page.evaluate(() => window.__teamSockets.filter(s => s.readyState === 1).length);
    await page.evaluate(() => { window.__blockTeamSocket = false; });
    const restored = await sample(20, () => activityOf(teamRunId));
    const openAfter = await page.evaluate(() => window.__teamSockets.filter(s => s.readyState === 1).length);
    return { closed, samples, down, openWhileDown, restored, openAfter, sockets };
  });
  await run('R11', async () => {
    const definition = (await graphql('mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }', { i: { name: 'Probe User Agent', role: 'User', description: 'User agent', instructions: 'Answer.', category: 'test' } })).createAgentDefinition.id;
    const userRun = async text => {
      const created = (await graphql('mutation($i: CreateAgentRunInput!) { createAgentRun(input: $i) { success message runId } }', { i: { agentDefinitionId: definition, workspaceRootPath: folder, llmModelIdentifier: 'gemini-3.8-flash-low', autoExecuteTools: true, runtimeKind: 'antigravity_cli' } })).createAgentRun;
      if (!created.success) throw new Error(created.message);
      const socket = new WebSocket(ownerSocketUrl(`${backendUrl.replace('http', 'ws')}/ws/agent/${created.runId}`));
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      const id = launchId();
      socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: created.runId, content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: `agent_run_input:${id}` } }));
      await sleep(1500); socket.close(); return created.runId;
    };
    const statusOnNode = async runId => (await graphql('{ listWorkspaceRunHistory(limitPerAgent: null) { agentDefinitions { runs { runId status } } } }'))
      .listWorkspaceRunHistory.flatMap(g => g.agentDefinitions).flatMap(a => a.runs).find(r => r.runId === runId)?.status ?? null;
    const runId = await userRun('HOLD_TURN old user run');
    await waitFor('running', async () => await statusOnNode(runId) === 'running');
    for (let i = 0; i < 6; i += 1) await userRun(`newer ${i}`);
    await page.goto(`${frontendUrl}/chat?id=${runId}`, { waitUntil: 'domcontentloaded' });
    const samples = await watch('R11', () => statusOnNode(runId));
    const inList = await listed(runId);
    const stoppedAs = await stop(backend);
    backend = startBackend('backend-restarted-r11.log');
    await waitFor('backend again', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
    const afterRestart = await sample(30, () => statusOnNode(runId).catch(() => null));
    const nodeAfter = (await graphql('query($id: String!) { getAgentRunResumeConfig(runId: $id) { isActive } }', { id: runId })).getAgentRunResumeConfig;
    return { listed: inList, samples, stoppedAs, afterRestart, nodeAfter, sockets };
  });
} catch (error) {
  evidence.error = error.stack;
  console.error(error);
} finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup = { frontend: await stop(frontend), backend: await stop(backend) };
  if (evidence.error && ownedRoot) for (const f of ['backend.log', 'frontend.log']) console.error((await fs.readFile(path.join(ownedRoot, f), 'utf8').catch(() => '')).slice(-2500));
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true });
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 1)).split(os.homedir()).join('~'));
}
