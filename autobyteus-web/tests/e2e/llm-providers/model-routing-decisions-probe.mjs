#!/usr/bin/env node
// Model Routing with real routed data (autobyteus-32 API-14): two disposable backend nodes (`autobyteus-server-ts/dist/app.js`)
// on fresh data roots, a Nuxt frontend bound to the first ("alpha"), driven in headless Chrome. The runtime is the scripted
// AGY CLI (`autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`, `linked_skills`): a delegating run calls real tools
// with `CALL_TOOL:{…}`, and each node's Model Router is a real agent run on the same CLI that answers routing requests as the
// node's plan file says (real `propose_runtime_and_model`). No inference, no account, no network.
// Data, through public APIs: alpha has a Manager (no default) and a Studio Team (Lead with its own default, Writer with none);
// beta has Blank Slate (no default). Model Routing is on on both nodes, remote collaboration on, the nodes are peers. The
// Manager delegates the Studio Team (the router chooses for Writer) and, on beta, Blank Slate (beta's router chooses).
// Cases:
//   MRD-01 Setup: the router row (the app's model menu with the saved launch, autobyteus-313; no native select) and the
//          status line of a node whose router is active (AC-009);
//   MRD-02 Requests: real handling node, plus 45 days of synthetic records, two filters and Show more.
//   MRD-03 See, Talk, live inactivity precedence, rejected launch save and unavailable launch.
//   MRD-04 the Manager run's copies, each focused in the left tree: its own Settings show runtime, model, source and reason
//          for a routed member and the remote copy, neither with a decision link.
//   MRD-05 beta's window: its own Decisions list the copy alpha delegated, with no "Open run" (UXJ-008, VIS-011);
//   MRD-06 Simplified Chinese, including the latest failed request.
//   MRD-08 New chat `@`: with internal agents shown, the Model Router is never offered as a mention (DEL-F1); for the Manager
//          target the Daily Assistant is offered (autobyteus-455 AC-005);
//   MRD-07 no browser errors.
// Every case records Pass/Fail in <output-dir>/result.json with screenshots; owned processes and the temp root are removed.
// Prerequisite: a current server build (`pnpm -C autobyteus-server-ts build`).
// Usage: node tests/e2e/llm-providers/model-routing-decisions-probe.mjs [--output-dir=...] [--browser-executable=...]
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, ownerHeaders, ownerSocketUrl, pairNodes, probeNodeEnvironment } from '../fixtures/probe-node-access.mjs';

import { historyEntriesOfFrames } from '../helpers/history-entries.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const WebSocket = createRequire(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), 'autobyteus-server-ts', 'package.json'))('ws');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const agyCli = path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs');
const arg = (name, fallback) => { const v = process.argv.find((i) => i.startsWith(`--${name}=`)); return v ? v.slice(name.length + 3) : fallback; };
const outputDir = path.resolve(webDir, arg('output-dir', `test-results/model-routing-decisions-${Date.now()}`));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const AGY = 'antigravity_cli';
const MODEL = 'gemini-3.8-flash-low';
const ALT = 'alt-model';
/** autobyteus-313: Decisions name models as the model menu does: the catalog's label (the scripted CLI's model names) and the runtime's short name. */
const LABEL_OF = { [MODEL]: 'Gemini test', [ALT]: 'Retiring test model' };
const LABEL = { alpha: 'alpha-node', beta: 'beta-node' };
const REASON = { alpha: 'Writing goes to the alternate model.', beta: 'Beta keeps writing on the alternate model.' };
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', cases: {}, observations: {}, browserErrors: [], cleanup: {}, error: null };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const exited = (child) => child.exitCode !== null || child.signalCode !== null;
const choosePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const waitFor = async (label, check, ms = 60000, every = 300) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await check()) return; await sleep(every); } throw new Error(`Timed out: ${label}`); };
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log); child.once('close', () => log.end());
  return child;
};
const run = (command, args, cwd, env, logPath) => new Promise((resolve, reject) => {
  const child = start(command, args, cwd, env, logPath);
  child.once('close', (code) => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}; see ${logPath}`)));
});
const stop = async (child) => {
  if (!child) return 'not-started';
  for (const signal of ['SIGTERM', 'SIGKILL']) { if (exited(child)) break; try { process.kill(-child.pid, signal); } catch {} await Promise.race([new Promise((r) => child.once('close', r)), sleep(8000)]); }
  return exited(child) ? `terminated:${child.pid}` : `still running:${child.pid}`;
};
const scrubbedEnv = () => Object.fromEntries(['PATH', 'HOME', 'USER', 'LANG', 'TMPDIR', 'SHELL', 'COREPACK_HOME',
  'RAYON_NUM_THREADS', 'GOMAXPROCS', 'UV_THREADPOOL_SIZE'].flatMap(key => process.env[key] ? [[key, process.env[key]]] : []));
const seedRequests = async node => {
  const dir = path.join(node.dataRoot, 'model-routing');
  await fs.mkdir(dir, { recursive: true });
  const fixtures = [];
  const launch = { runtimeKind: AGY, llmModelIdentifier: MODEL };
  for (let day = 45; day > 0; day--) {
    const endedAt = new Date(Date.now() - day * 86400000).toISOString();
    const kind = day % 2 ? 'usage_limit' : 'start';
    const cancelled = day % 3 === 0;
    const agent = '/writer' + day;
    fixtures.push({ requestId: 'old_' + day, openedAt: endedAt, endedAt, kind, routerRunId: null, routerLaunch: launch,
      agents: [{ agent, agentDefinitionId: 'writer' + day }], subject: kind === 'usage_limit' ? { kind, from: launch }
        : { kind, taskKey: null, taskTitle: 'Draft ' + day, target: agent },
      outcome: cancelled ? 'cancelled' : 'answered', outcomeReason: cancelled ? { code: 'TURNED_OFF', detail: null } : null,
      choices: cancelled ? [] : [{ ...launch, agent, llmConfig: {}, reason: 'Can finish the draft.' }] });
  }
  await fs.writeFile(path.join(dir, 'router-requests_active.jsonl'), fixtures.map(row => JSON.stringify(row)).join('\n') + '\n');
  return fixtures.reverse();
};

const createNode = async (ownedRoot, name) => {
  const dataRoot = path.join(ownedRoot, name);
  for (const folder of ['db', 'logs', 'memory', 'temp_workspace', 'home', 'workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const port = await choosePort();
  const url = `http://127.0.0.1:${port}`;
  const planFile = path.join(dataRoot, 'router-plan.json');
  const env = { ...scrubbedEnv(), HOME: path.join(dataRoot, 'home'), BROWSER: '', AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '',
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url, LMSTUDIO_HOSTS: 'http://127.0.0.1:9', OLLAMA_HOSTS: 'http://127.0.0.1:9',
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    ANTIGRAVITY_CLI_COMMAND: agyCli, AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_EXTRA_MODELS: ALT, AGY_FAKE_ROUTER_PLAN: planFile, AGY_FAKE_ROUTER_LOG: path.join(dataRoot, 'router-log.jsonl'),
    CODEX_APP_SERVER_COMMAND: path.join(ownedRoot, 'missing', 'codex'), GROK_BUILD_COMMAND: path.join(ownedRoot, 'missing', 'grok'), ...probeNodeEnvironment() };
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${url}`].join('\n') + '\n');
  return { name, dataRoot, port, url, env, planFile, process: null, nodeId: null };
};
const startNode = async (node) => {
  node.process = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(node.port), '--data-dir', node.dataRoot], serverDir, node.env, path.join(outputDir, `${node.name}.log`));
  await waitFor(`${node.name} health`, async () => { if (exited(node.process)) throw new Error(`${node.name} exited`); return fetch(`${node.url}/rest/health`).then((r) => r.ok).catch(() => false); }, 120000);
  node.nodeId = (await (await fetch(`${node.url}/rest/remote-access/status`)).json()).nodeId;
};
const gql = async (node, query, variables = {}) => {
  const response = await fetch(`${node.url}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (!response.ok || body.errors?.length) throw new Error(`GraphQL failed: ${JSON.stringify(body.errors ?? body)}`);
  return body.data;
};
const definition = async (node, name, defaultLaunchConfig = null) => (await gql(node, 'mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
  { i: { name, role: 'assistant', description: `${name} (Model Routing UI probe)`, instructions: 'Follow the request.', toolNames: [], ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id;
const callTool = (name, args) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
/** The run calls one real tool (scripted AGY) and the probe reads its `CALLED:` result from the run's conversation. */
const calls = async (node, runId, name, args) => {
  const conversation = async () => JSON.stringify(historyEntriesOfFrames((await gql(node, 'query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}', { id: runId })).getRunProjection?.conversation ?? []) ?? []);
  const count = (text) => (text.match(/CALLED:/g) ?? []).length;
  const before = count(await conversation());
  const socket = new WebSocket(ownerSocketUrl(`ws://127.0.0.1:${node.port}/ws/agent/${runId}`));
  const frames = []; socket.on('message', (raw) => frames.push(JSON.parse(String(raw))));
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await waitFor('socket connected', () => frames.some((f) => f.type === 'CONNECTED'), 30000);
  const id = randomUUID();
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: runId, content: callTool(name, args), message_id: id, dedupe_key: id, command_id: randomUUID(), context_file_paths: [], image_urls: [] } }));
  let text = '';
  await waitFor(`${name} result`, async () => count(text = await conversation()) > before, 120000, 500);
  socket.close();
  const raw = text.split('CALLED:')[before + 1];
  return raw.slice(0, 2000);
};

let page;
const shot = async (name) => { await page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true }); };
const tid = (id) => `[data-testid="${id}"]`;
const dt = (id) => `[data-test="${id}"]`;
const textOf = async (selector) => (await page.locator(selector).first().innerText()).replace(/\s+/g, ' ').trim();
const kase = async (id, title, body) => {
  const t0 = Date.now();
  try { await body(); evidence.cases[id] = { title, result: 'Pass', ms: Date.now() - t0 }; }
  catch (error) { evidence.cases[id] = { title, result: 'Fail', ms: Date.now() - t0, error: error.message }; await shot(`${id}-failure`).catch(() => undefined); }
  console.log(`${evidence.cases[id].result} ${id} ${title}${evidence.cases[id].error ? `: ${evidence.cases[id].error}` : ''}`);
};
const bindWindow = (entryId, url) => page.evaluate(([id, base]) => {
  const pinia = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia;
  pinia._s.get('windowNodeContext').bindNodeContext(id, base);
}, [entryId, url]);

let ownedRoot, alpha, beta, frontend, browser;
try {
  await fs.mkdir(outputDir, { recursive: true });
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'mr-decisions-probe-')));
  const frontendPort = await choosePort();
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  alpha = await createNode(ownedRoot, 'alpha');
  alpha.env.AUTOBYTEUS_ALLOWED_ORIGINS = frontendUrl; // the node accepts its frontend's origin (autobyteus-416)
  beta = await createNode(ownedRoot, 'beta');
  beta.env.AUTOBYTEUS_ALLOWED_ORIGINS = frontendUrl; // the node accepts its frontend's origin (autobyteus-416)
  const fixtures = await seedRequests(alpha);
  alpha.env.AGY_FAKE_USAGE_FILE = path.join(alpha.dataRoot, 'usage.json');
  await fs.writeFile(alpha.planFile, JSON.stringify({ mode: 'valid', runtime: AGY, model: ALT, reason: REASON.alpha, readRuntimes: true }));
  await fs.writeFile(beta.planFile, JSON.stringify({ mode: 'valid', runtime: AGY, model: ALT, reason: REASON.beta, readRuntimes: true }));
  await Promise.all([startNode(alpha), startNode(beta)]);
  for (const node of [alpha, beta]) {
    await gql(node, 'mutation($r:String!,$m:String!){setModelRouterLaunch(runtimeKind:$r, llmModelIdentifier:$m)}', { r: AGY, m: MODEL });
    evidence.observations[`${node.name}Status`] = (await gql(node, 'mutation{setModelRoutingEnabled(enabled:true)}')).setModelRoutingEnabled;
  }
  // The receiving node may start immediately. Alpha keeps the default (ask).
  evidence.observations.betaStatus = (await gql(beta, 'mutation{setModelRoutingAutoApprove(enabled:true)}')).setModelRoutingAutoApprove;
  // The nodes pair by invite (autobyteus-437 DS-004).
  await pairNodes({ granter: { gql: (q, v) => gql(beta, q, v), address: beta.url }, asker: { gql: (q, v) => gql(alpha, q, v), address: alpha.url }, granterName: LABEL.beta, askerName: LABEL.alpha });
  const ids = {};
  ids.manager = await definition(alpha, 'Manager');
  ids.lead = await definition(alpha, 'Lead', { runtimeKind: AGY, llmModelIdentifier: MODEL, llmConfig: null });
  ids.writer = await definition(alpha, 'Writer');
  ids.team = (await gql(alpha, 'mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', { i: { name: 'Studio', description: 'Studio (Model Routing UI probe)',
    instructions: 'Work as a team.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: ids.lead, refScope: 'SHARED' }, { memberName: 'writer', ref: ids.writer, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  ids.blank = await definition(beta, 'Blank Slate');
  const created = (await gql(alpha, 'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: ids.manager,
    workspaceRootPath: path.join(alpha.dataRoot, 'workspace'), llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: AGY } })).createAgentRun;
  assert(created.success, created.message);
  ids.managerRun = created.runId;
  evidence.observations.localDelegation = await calls(alpha, ids.managerRun, 'delegate_task', { recipient_address: '/studio', description: 'Draft the launch announcement. Reply OK.' });
  evidence.observations.remoteDelegation = await calls(alpha, ids.managerRun, 'delegate_task', { node: LABEL.beta, recipient_address: '/blank_slate', description: 'Write the release note. Reply OK.' });
  assert(evidence.observations.localDelegation.includes('chosen by the Model Router'), `local delegation routed: ${evidence.observations.localDelegation}`);
  assert(evidence.observations.remoteDelegation.includes('chosen by the Model Router'), `remote delegation routed: ${evidence.observations.remoteDelegation}`);
  const list = async (node, filter = {}) => (await gql(node,
    'query($b:String,$k:String,$o:String){modelRoutingRequests(limit:12,before:$b,kind:$k,outcome:$o)}', filter)).modelRoutingRequests;
  const local = (await list(alpha)).requests[0];
  const remote = (await list(beta)).requests[0];
  assert(local.choices[0].reason === REASON.alpha && remote.choices[0].reason === REASON.beta, 'independent records');
  await fs.writeFile(alpha.planFile, JSON.stringify({ mode: 'throw' }));
  await calls(alpha, ids.managerRun, 'delegate_task', { recipient_address: '/writer', description: 'Handle a router failure.' });
  const failed = (await list(alpha)).requests[0];
  assert(failed.outcomeReason?.code === 'TURN_FAILED', 'last request failed: ' + JSON.stringify(failed));
  evidence.ids = { ...ids, failed: failed.requestId, router: failed.routerRunId };

  evidence.isolation = { tempRoot: ownedRoot, alpha: alpha.url, beta: beta.url, frontend: frontendUrl };
  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...scrubbedEnv(), NODE_ENV: 'development', BACKEND_NODE_BASE_URL: alpha.url }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return fetch(frontendUrl).then((r) => r.ok).catch(() => false); }, 240000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'Europe/Berlin' });
  // The window reaches both nodes directly (it switches to beta): the context carries the credential, as the desktop's
  // main process attaches each node's (fixtures/probe-node-access.mjs).
  await attachToBrowserContext(context);
  await context.addInitScript(origin => {
    // The restart case leaves Studio for about:blank, which has no localStorage.
    if (location.origin !== origin) return;
    const key = 'autobyteus.localization.preference-mode';
    if (!localStorage.getItem(key)) localStorage.setItem(key, 'en');
  }, frontendUrl);
  page = await context.newPage();
  page.on('pageerror', (e) => evidence.browserErrors.push(e.message));
  // Iconify reports a missing offline asset as console.error, not a page exception.
  page.on('console', message => {
    if (message.type() === 'error' && message.text().startsWith('[icons]')) evidence.browserErrors.push(message.text());
  });
  const openTab = async (tab) => {
    await page.goto(`${frontendUrl}/settings?section=model-routing&tab=${tab}`, { waitUntil: 'domcontentloaded' });
    await page.locator(tid(`model-routing-tab-${tab}`)).waitFor({ timeout: 120000 });
    await page.locator(tid(`model-routing-tab-${tab}`)).click();
    await sleep(1500);
  };
  // A cold Nuxt dev server re-optimizes dependencies and reloads once: warm it up before asserting (TESTING.md).
  await openTab('setup'); await sleep(6000);
  // Preload the conversation chunks too. Vite optimizes their editor/terminal imports on first navigation,
  // reloading the previous route while the deferred navigation is still in progress.
  await page.goto(`${frontendUrl}/chat?id=${ids.managerRun}`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('agent-workspace-surface').waitFor({ timeout: 120000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);

  await kase('MRD-01', 'Setup: the router row and the status of an active router', async () => {
    await openTab('setup');
    await page.locator(tid('model-routing-router-row')).waitFor({ timeout: 60000 });
    // autobyteus-313: the app's model menu shows the saved launch as "<model label> <short runtime name>".
    const trigger = page.locator(`${tid('model-routing-router-row')} [data-test="chat-model-trigger"]`);
    await trigger.waitFor({ timeout: 60000 });
    await waitFor('router model label', async () => !/choose/i.test(await trigger.innerText()), 30000);
    const launch = (await trigger.innerText()).replace(/\s+/g, ' ').trim();
    const nativeSelects = await page.locator(`${tid('model-routing-router-row')} select`).count();
    const status = await textOf(tid('model-routing-status')).catch(() => '');
    evidence.observations.setup = { launch, nativeSelects, status, switchChecked: await page.locator(tid('model-routing-switch')).getAttribute('aria-checked').catch(() => null) };
    assert(launch.endsWith('Antigravity CLI') && launch.length > 'Antigravity CLI'.length, `router launch shown in the model menu: ${launch}`);
    assert(nativeSelects === 0, `no native select in the router launch row (${nativeSelects})`);
    assert(evidence.observations.setup.switchChecked === 'true', `switch: ${evidence.observations.setup.switchChecked}`);
    assert(await page.getByTestId('model-routing-failure').isVisible() && /router failed/i.test(status), 'active, with latest failed request');
    // autobyteus-771: Model Routing and Auto-approve; the usage-limit switch is gone from the page and the status.
    const switches = await page.locator(`${tid('settings-model-routing-panel')} [role="switch"]`).count();
    const statusNow = (await gql(alpha, '{modelRoutingStatus}')).modelRoutingStatus;
    evidence.observations.routingControls = { switches, usageLimitRow: await page.locator(tid('model-routing-usage-limit-switch-row')).count(),
      statusKeys: Object.keys(statusNow) };
    assert(statusNow.autoApprove === false && await page.locator(tid('model-routing-auto-approve')).getAttribute('aria-checked') === 'false',
      'auto-approve off by default on Alpha');
    assert(switches === 2 && evidence.observations.routingControls.usageLimitRow === 0, `routing controls: ${JSON.stringify(evidence.observations.routingControls)}`);
    assert(!('usageLimitSwitchEnabled' in statusNow), `status without usageLimitSwitchEnabled: ${Object.keys(statusNow).join(', ')}`);
    const limit = page.locator(tid('model-routing-time-limit'));
    const minutes = await limit.locator('option').allTextContents();
    assert(minutes.length === 30 && minutes.every((value, i) => value === String(i + 1)), 'whole minute range 1–30');
    assert(await limit.inputValue() === '10' && statusNow.timeLimitMinutes === 10, 'default ten-minute limit');
    const readLimit = async node => (await gql(node, '{modelRoutingStatus}')).modelRoutingStatus.timeLimitMinutes;
    const peerBefore = await readLimit(beta);
    await limit.selectOption('20');
    await waitFor('time limit saved', async () => await readLimit(alpha) === 20, 20000);
    await openTab('setup');
    await waitFor('saved limit in the reopened panel', async () => await limit.inputValue() === '20', 20000);
    const peerAfter = await readLimit(beta);
    evidence.observations.timeLimit = { default: statusNow.timeLimitMinutes, reopened: await limit.inputValue(), peerBefore, peerAfter };
    assert(peerAfter === peerBefore, 'local time limit change did not affect the peer');
    await shot('MRD-01-time-limit');
    await limit.selectOption('10');
    await waitFor('default restored', async () => await readLimit(alpha) === 10, 20000);
    await shot('MRD-01-setup');
  });

  await kase('MRD-02', 'Requests, filtering and cursor paging through a 45-day history', async () => {
    await openTab('decisions');
    const idsIn = async () => page.locator('[data-request-id]').evaluateAll(rows => rows.map(row => row.dataset.requestId));
    const match = rows => waitFor('exact rows ' + rows.length,
      async () => JSON.stringify(await idsIn()) === JSON.stringify(rows.map(r => r.requestId)), 15000);
    const all = [failed, local, ...fixtures];
    const seen = [];
    let b = null;
    do {
      const current = await list(alpha, { b });
      seen.push(...current.requests);
      await match(all.slice(0, seen.length));
      b = current.nextBefore;
      if (b) await page.getByTestId('model-routing-decisions-more').click();
    } while (b && seen.length <= all.length);
    assert(JSON.stringify(seen.map(r => r.requestId)) === JSON.stringify(all.map(r => r.requestId)), 'newest first; no duplicates or losses');
    assert(!(await page.getByTestId('model-routing-decisions-more').count()), 'final page');
    await page.locator('#routing-request-' + local.requestId).click();
    const expanded = await textOf('[data-request-id="' + local.requestId + '"]');
    assert(expanded.includes(REASON.alpha) && !expanded.includes(REASON.beta), 'real router choice');
    const controls = page.getByTestId('model-routing-tab-control').locator('select');
    await controls.nth(0).selectOption('usage_limit');
    await match(fixtures.filter(r => r.kind === 'usage_limit').slice(0, 12));
    await controls.nth(1).selectOption('cancelled');
    const filtered = fixtures.filter(r => r.kind === 'usage_limit' && r.outcome === 'cancelled');
    await match(filtered);
    evidence.observations.decisions = { ordered: seen.map(r => r.requestId), filtered: await idsIn(), expanded };
    await shot('MRD-02-filtered');
    await page.getByTestId('model-routing-failure').locator('button').click();
    await match(all.slice(0, 12));
    await page.locator('#routing-request-' + failed.requestId + '[aria-expanded="true"]').waitFor();
    await shot('MRD-02-see');
    await page.locator('[data-request-id="' + failed.requestId + '"] a').click();
    await page.waitForURL(url => url.href.includes(failed.routerRunId));
  });
  await kase('MRD-03', 'Configuration, Talk, live block precedence and failed save', async () => {
    await openTab('runtimes');
    await page.getByTestId('agent-runtimes-now').waitFor();
    assert(await page.getByTestId('settings-model-routing-panel').getByRole('tab').count() === 3 && !await page.getByTestId('model-routing-tab-overview').count(), 'no overview');
    await openTab('setup');
    await page.getByTestId('model-routing-open-conversation').click();
    await page.waitForURL(url => url.href.includes(failed.routerRunId));
    const usage = alpha.env.AGY_FAKE_USAGE_FILE;
    await fs.writeFile(usage, JSON.stringify({ status: 'SUCCESS', response: '', usage: { total_tokens: 0 },
      command: { name: 'usage', data: { groups: [{ name: 'Editing', description: 'Models within this group: Gemini test',
        buckets: [{ id: 'weekly', name: 'Weekly', window: 'weekly', remaining_fraction: 0,
          reset_time: new Date(Date.now() + 3600000).toISOString() }] }] } } }));
    try {
      await openTab('setup');
      await page.locator('[data-status="MODEL_BLOCKED"]').waitFor();
      assert(!await page.getByTestId('model-routing-failure').count(), 'live block supersedes turn failure');
      await shot('MRD-03-blocked');
    } finally { await fs.rm(usage); }
    await openTab('setup');
    await page.getByTestId('model-routing-failure').waitFor();
    // Only the save is refused by the fixture, not the read or the model list.
    const refuse = route => route.request().postData()?.includes('mutation SetModelRouterLaunch')
      ? route.fulfill({ json: { errors: [{ message: 'Fixture refused launch' }] } }) : route.continue();
    await page.route('**/graphql', refuse);
    try {
      await page.locator(dt('chat-model-trigger')).first().click();
      await page.locator(dt('chat-model-search')).first().fill('Retiring');
      await page.locator(dt('chat-model-search-option-' + ALT)).first().click();
      await page.getByTestId('model-routing-error').waitFor();
      assert((await textOf(tid('model-routing-error'))).includes('Fixture refused launch'), 'failed save visible');
      assert((await gql(alpha, '{modelRoutingStatus}')).modelRoutingStatus.routerLaunch.llmModelIdentifier === MODEL, 'launch unchanged');
      await shot('MRD-03-refused');
    } finally { await page.unroute('**/graphql', refuse); }
  });

  await kase('MRD-04', 'The Manager run\'s copies, each in its own Settings: runtime, model, source and reason (local member and remote copy; autobyteus-366)', async () => {
    await page.goto(`${frontendUrl}/chat?id=${ids.managerRun}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="agent-workspace-surface"]').waitFor({ timeout: 120000 }); await sleep(2500);
    await page.locator(dt('workspace-header-edit-config')).click();
    await page.locator(dt('existing-run-settings')).waitFor({ timeout: 60000 }); await sleep(2000);
    // The run's Settings: its own card and the hint, no list of copies.
    const hub = { list: await page.locator(dt('run-delegated-launches')).count(), hint: await page.locator(dt('existing-run-copies-hint')).count() };
    assert(hub.list === 0 && hub.hint === 1, `the Manager's Settings: ${JSON.stringify(hub)}`);
    const tree = page.locator(`[data-test="workspace-agent-run-task-tree"][data-run-id="${ids.managerRun}"]`);
    const rowSelector = '[data-test="workspace-team-transient-execution-row"][data-agent-run-id]';
    for (let round = 0; round < 3; round += 1) {
      for (const toggle of await page.locator(dt('workspace-team-transient-disclosure')).all()) {
        const holder = toggle.locator('xpath=ancestor::*[@aria-expanded][1]');
        if (await holder.getAttribute('aria-expanded').catch(() => null) === 'false') await toggle.click().catch(() => {});
      }
      await sleep(600);
    }
    const agents = await tree.locator(rowSelector).evaluateAll((els) => els.map((el) => ({ id: el.dataset.agentRunId, address: el.dataset.memberAddress ?? null })));
    /** Focuses a copy in the left tree (Settings stay open) and reads its card. */
    const read = async (agent) => {
      await tree.locator(`[data-test="workspace-team-transient-execution-row"][data-agent-run-id="${agent.id}"]`).click(); await sleep(1500);
      await page.locator(dt('existing-run-subject-card')).waitFor({ timeout: 30000 });
      return page.evaluate((address) => {
        const card = document.querySelector('[data-test="existing-run-subject-card"]');
        const text = (s) => card.querySelector(`[data-test="${s}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
        return { address, source: card.getAttribute('data-source'), summary: text('run-subject-source') ?? '', reason: text('run-member-routing-reason'),
          viewDecision: Boolean(card.querySelector('[data-test="run-member-view-decision"]')),
          header: document.querySelector('[data-test="run-subject-header"]')?.innerText.replace(/\s+/g, ' ').trim() ?? '',
          controls: card.querySelectorAll('[data-test="chat-model-trigger"], input, select').length, text: card.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) };
      }, agent.address);
    };
    const pickAgent = (pattern) => agents.find((a) => pattern.test(a.address ?? ''));
    // The tree names a Team member by its address inside its Team (`/writer`), not under the Team's own address.
    const writer = pickAgent(/^\/writer$/) && await read(pickAgent(/^\/writer$/));
    const lead = pickAgent(/^\/lead$/) && await read(pickAgent(/^\/lead$/));
    const remote = pickAgent(/blank_slate/) && await read(pickAgent(/blank_slate/));
    evidence.observations.settingsCards = { hub, agents, writer, lead, remote };
    // Cards name the model by its display name (the scripted CLI calls alt-model "Retiring test model").
    assert(writer && writer.source === 'model_router' && /Model Router/.test(writer.summary) && (writer.reason ?? '').includes(REASON.alpha) && !writer.viewDecision && !/· writing/i.test(writer.summary), `writer card: ${JSON.stringify(writer)}`);
    assert(lead?.source === 'agent_default', `lead card: ${JSON.stringify(lead)}`);
    assert(remote && remote.source === 'model_router' && remote.header.includes(LABEL.beta) && /Model Router/.test(remote.summary) && (remote.reason ?? '').includes(REASON.beta)
      && !remote.viewDecision && remote.controls === 0, `remote card (read-only, with its node chip): ${JSON.stringify(remote)}`);
    await shot('MRD-04-run-settings');
  });

  await kase('MRD-05', 'beta\'s window: its own Decisions list the copy alpha delegated, without "Open run"', async () => {
    await openTab('decisions');
    await bindWindow('mr-probe-beta', beta.url); await sleep(2500);
    await openTab('decisions').catch(() => undefined);
    await bindWindow('mr-probe-beta', beta.url); await sleep(2500);
    await page.locator('#routing-request-' + remote.requestId).click();
    evidence.observations.betaDecisions = { page: await textOf(tid('model-routing-decisions')), node: await textOf(tid('model-routing-node')).catch(() => null) };
    assert(/blank[ _]slate/i.test(evidence.observations.betaDecisions.page) && evidence.observations.betaDecisions.page.includes(REASON.beta), `beta decisions: ${evidence.observations.betaDecisions.page}`);
    assert(!(await page.locator(tid('model-routing-decision-open-run')).count()), 'no Open run for a peer-started copy');
    assert(!evidence.observations.betaDecisions.page.includes(REASON.alpha), 'alpha\'s records are not on beta');
    await shot('MRD-05-beta-decisions');
    await bindWindow('mr-probe-alpha-again', alpha.url); await sleep(1500);
  });

  await kase('MRD-08', 'New chat `@`: with internal agents shown, the Model Router is listed among the agents but never offered as a mention (DEL-F1); the Daily Assistant is offered (autobyteus-455 AC-005)', async () => {
    await gql(alpha, 'mutation{ updateServerSetting(key: "AUTOBYTEUS_SHOW_INTERNAL_AGENTS", value: "true") }');
    try {
      const listed = (await gql(alpha, '{ agentDefinitions { id internal } }')).agentDefinitions;
      assert(listed.some((d) => d.id === 'autobyteus-model-router' && d.internal), 'the router is listed while internal agents are shown');
      await page.goto(`${frontendUrl}/chat`, { waitUntil: 'domcontentloaded' });
      await page.locator(dt('chat-new')).waitFor({ timeout: 120000 }); await sleep(1500);
      await page.locator(dt('run-target-switcher-trigger')).click();
      await page.locator(dt('run-target-switcher-search')).fill('Manager');
      await page.locator(dt(`run-target-switcher-option-${ids.manager}`)).click();
      await page.locator(dt('run-target-switcher-menu')).waitFor({ state: 'detached', timeout: 30000 });
      const input = page.locator(`${dt('chat-composer')} textarea`).first();
      await input.click(); await input.fill(''); await page.keyboard.type('@');
      await page.locator(dt('run-mention-menu')).waitFor({ timeout: 30000 });
      await waitFor('mention options', async () => (await page.locator(`${dt('run-mention-menu')} [data-test^="run-mention-option-"]`).count()) > 0, 30000);
      await sleep(500);
      const options = await page.locator(`${dt('run-mention-menu')} [data-test^="run-mention-option-"]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-test').replace('run-mention-option-', '')));
      await page.keyboard.type('Model'); await sleep(800);
      const filtered = await page.locator(`${dt('run-mention-menu')} [data-test^="run-mention-option-"]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-test').replace('run-mention-option-', '')));
      evidence.observations.newChatMentions = { options, filteredModel: filtered, menu: await textOf(dt('run-mention-menu')).catch(() => null) };
      await shot('MRD-08-new-chat-mentions');
      assert(options.includes(ids.writer), `a shared agent is offered (positive control): ${JSON.stringify(options)}`);
      // autobyteus-455 AC-005: for a target that is not the Daily Assistant, New chat offers the Daily Assistant like any shared agent.
      assert(options.includes('autobyteus-daily-assistant'), `the Daily Assistant is offered: ${JSON.stringify(options)}`);
      assert(!options.some((o) => o.includes('autobyteus-model-router')) && !filtered.some((o) => o.includes('autobyteus-model-router')), `the Model Router is never offered: ${JSON.stringify({ options, filtered })}`);
      await page.keyboard.press('Escape');
    } finally {
      await gql(alpha, 'mutation{ updateServerSetting(key: "AUTOBYTEUS_SHOW_INTERNAL_AGENTS", value: "false") }');
    }
  });

  await kase('MRD-06', 'Simplified Chinese: request list and latest failure', async () => {
    await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'));
    try {
      await openTab('decisions');
      await page.locator('#routing-request-' + failed.requestId).waitFor();
      const decisions = await textOf(tid('model-routing-decisions'));
      await shot('MRD-06-decisions-zh-CN');
      const failure = await textOf(tid('model-routing-failure'));
      evidence.observations.zh = { decisions, failure };
      for (const [name, text] of Object.entries({ decisions, failure })) {
        assert(/[一-鿿]/.test(text), `${name} has Chinese text`);
        assert(!/settings\.modelRouting\./.test(text), `${name} has no raw message keys`);
      }
    } finally { await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en')); }
  });

  await kase('MRD-09', 'Unavailable router model', async () => {
    // Set an offered model, then make it disappear on the next boot. Saving an absent model is refused.
    const launch = (await gql(alpha, 'mutation($m:String!){setModelRouterLaunch(runtimeKind:"antigravity_cli",llmModelIdentifier:$m)}',
      { m: ALT })).setModelRouterLaunch;
    assert(launch.active && !launch.lastFailedRequest, 'launch change clears last failure');
    await page.goto('about:blank');
    await stop(alpha.process);
    alpha.env.AGY_FAKE_EXTRA_MODELS = '';
    await startNode(alpha);
    await openTab('setup');
    await page.locator('[data-status="MODEL_NOT_OFFERED"]').waitFor();
    assert((await textOf(tid('model-routing-status'))).includes(ALT), 'missing model named');
    await shot('MRD-09-unavailable');
  });
  await kase('MRD-07', 'No browser errors', async () => { assert(evidence.browserErrors.length === 0, `browser errors: ${evidence.browserErrors.join(' | ')}`); });
  evidence.result = Object.values(evidence.cases).every((c) => c.result === 'Pass') ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = error.stack || String(error);
} finally {
  evidence.cleanup.browser = browser ? await browser.close().then(() => 'closed', (e) => e.message) : 'not-started';
  evidence.cleanup.frontend = await stop(frontend).catch((e) => e.message);
  evidence.cleanup.alpha = await stop(alpha?.process).catch((e) => e.message);
  evidence.cleanup.beta = await stop(beta?.process).catch((e) => e.message);
  if (ownedRoot) evidence.cleanup.tempRoot = await fs.rm(ownedRoot, { recursive: true, force: true }).then(() => 'removed', (e) => e.message);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  console.log(`Model Routing decisions probe: ${evidence.result}${evidence.error ? ` (${evidence.error.split('\n')[0]})` : ''} → ${outputDir}`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
