#!/usr/bin/env node
// TICKET PROBE (autobyteus-69, Solution Designer): the status an open run shows in the workspace while it works.
// Real built node + Nuxt dev web app + Chrome; the test-owned fixture application (build-package.mjs `agent: true`); the
// scripted Antigravity CLI (`HOLD_TURN` keeps a turn working; other text answers "OK"). No model, account or key.
//   R1 an application's single agent, opened from Agent activity, sampled each second for --seconds
//   R2 an application's team, the same
//   R3 an application's idle single agent, open longer than one list refresh, then given a new input by the application:
//      does the open view follow it?
//   R4 control: the user's own working run, the 7th newest of its agent in its folder (outside the 6-run list window)
//   R5 control: the user's own working run inside the list window
//   R6 as R1 with "Show application runs" on
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder> [--seconds=20]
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
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab69-')));
  const dataRoot = path.join(ownedRoot, 'server-data'); const folder = path.join(ownedRoot, 'user-folder');
  for (const f of [path.join(dataRoot, 'logs'), path.join(dataRoot, 'memory'), path.join(dataRoot, 'temp_workspace'), folder]) await fs.mkdir(f, { recursive: true });
  const [backendPort, frontendPort] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`, frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot], serverDir,
    withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
      AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'),
      RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' }), path.join(ownedRoot, 'backend.log'));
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
    console.log(id, c.error ?? JSON.stringify(c.samples?.map(s => `${s.s}s ${s.shown}/${s.truth}`)), JSON.stringify(c.sockets ?? []));
  };
  const appAgent = async text => (await pageQuery('launchProbeAgentRun', { launchRequestId: launchId(), text }));

  await run('R1', async () => {
    const { agentRunId } = await appAgent('HOLD_TURN single agent');
    await waitFor('working', async () => await activityOf(agentRunId) === 'WORKING');
    await openFromActivity(agentRunId);
    return { samples: await watch('R1', () => activityOf(agentRunId)), sockets };
  });
  await run('R2', async () => {
    const { teamRunId } = await pageQuery('launchProbeRun', { launchRequestId: launchId(), text: 'HOLD_TURN team' });
    await waitFor('working', async () => await activityOf(teamRunId) === 'WORKING');
    await openFromActivity(teamRunId);
    return { samples: await watch('R2', () => activityOf(teamRunId)), sockets };
  });
  await run('R3', async () => {
    const { agentRunId, bindingId } = await appAgent('first input');
    await waitFor('done', async () => await activityOf(agentRunId) === 'DONE');
    await openFromActivity(agentRunId);
    const samples = await watch('R3', () => activityOf(agentRunId));
    await pageQuery('sendProbeInput', { bindingId, text: 'HOLD_TURN second input marker' });
    await waitFor('working again', async () => await activityOf(agentRunId) === 'WORKING');
    await sleep(4000);
    return { samples, afterSecondInput: { shown: await statusShown(), truth: await activityOf(agentRunId), markerInView: (await page.locator('[data-testid="agent-workspace-surface"]').innerText()).includes('second input marker') }, sockets };
  });
  // The user's own runs: one agent, one folder; the first run works, then six newer ones push it out of the list window.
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
  const listing = async (runId, limit) => (await graphql(`{ listWorkspaceRunHistory(limitPerAgent: ${limit}) { agentDefinitions { runs { runId status isActive } } } }`)).listWorkspaceRunHistory.flatMap(g => g.agentDefinitions).flatMap(a => a.runs).find(r => r.runId === runId) ?? null;
  const userTruth = runId => async () => (await listing(runId, null))?.status ?? null;
  let oldRun = null;
  await run('R5', async () => {
    oldRun = await userRun('HOLD_TURN user run'); await waitFor('running', async () => await userTruth(oldRun)() === 'running');
    sockets = []; await page.goto(`${frontendUrl}/chat?id=${oldRun}`, { waitUntil: 'domcontentloaded' });
    return { listed: Boolean(await listing(oldRun, 6)), samples: await watch('R5', userTruth(oldRun)), sockets };
  });
  await run('R4', async () => {
    oldRun ??= await userRun('HOLD_TURN user run'); await waitFor('running', async () => await userTruth(oldRun)() === 'running');
    for (let i = 0; i < 6; i += 1) await userRun(`newer ${i}`);
    sockets = []; await page.goto(`${frontendUrl}/chat?id=${oldRun}`, { waitUntil: 'domcontentloaded' });
    return { listed: Boolean(await listing(oldRun, 6)), samples: await watch('R4', userTruth(oldRun)), sockets };
  });
  await run('R6', async () => {
    await setShown(true);
    const { agentRunId } = await appAgent('HOLD_TURN shown application run');
    await waitFor('working', async () => await activityOf(agentRunId) === 'WORKING');
    await openFromActivity(agentRunId);
    return { listed: await listing(agentRunId, 6), samples: await watch('R6', () => activityOf(agentRunId)), sockets };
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
