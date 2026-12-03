#!/usr/bin/env node
// Run from autobyteus-web: node tests/e2e/task-agent-sibling-sidebar-probe.mjs
// Optional: --output-dir <path> --browser-executable <path> --ledger <absolute path>.
// Production selection and member streams, emulated GraphQL and `/ws/agent` (autobyteus-688 C-6, DEC-016);
// temporary Nuxt route and owned browser/process are always removed in finally.

import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { routeTaskWorkerBoundaries } from './fixtures/task-worker-boundaries.mjs';
import { historyFramesOf, routeAgentStreams, streamEvidence } from './fixtures/agent-stream-emulation.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, '../..');
const fixturePath = path.join(scriptDir, 'fixtures/task-agent-sibling-sidebar.page.vue');
const installedPagePath = path.join(webDir, 'pages/api-e2e-task-agent-sibling-sidebar.vue');
const routePath = '/api-e2e-task-agent-sibling-sidebar';

const getArg = (name, fallback = undefined) => {
  const inline = process.argv.find((argument) => argument.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] && !process.argv[index + 1].startsWith('--')
    ? process.argv[index + 1]
    : fallback;
};
const timeoutMs = Number(getArg('timeout-ms', '90000'));

// Rows removed by a collapse leave the tree with the 200 ms `tree-row` transition (aria-hidden and inert at
// once; see components/workspace/history/treeRowLeave.css). Absence is asserted once that leave has settled.
const LEAVE_SETTLE_MS = 1500;
const afterLeave = async (predicate) => {
  const deadline = Date.now() + LEAVE_SETTLE_MS;
  while (Date.now() < deadline) {
    if (await predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return Boolean(await predicate());
};
const outputDir = path.resolve(webDir, getArg('output-dir', 'test-results/task-agent-sibling-sidebar'));
const explicitPort = getArg('port');
const browserExecutableArg = getArg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH);
const browserCandidates = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
const executablePath = browserExecutableArg || browserCandidates.find((candidate) => existsSync(candidate));
const evidence = {
  startedAt: new Date().toISOString(),
  platform: `${process.platform}-${process.arch}`,
  node: process.version,
  browserExecutable: executablePath || 'playwright-default',
  fixturePath,
  scenarios: {},
  graphQlOperations: [],
  streams: [],
  browserEvents: [],
  cleanup: {},
  failures: [],
};
const assert = (condition, message, details = undefined) => {
  if (!condition) {
    const error = new Error(message);
    error.details = details;
    throw error;
  }
};
const ledgerPath = getArg('ledger');
const checkpoint = async () => {
  await fs.writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
};
const scenario = async (id, description, run) => {
  const startedAt = new Date().toISOString();
  try {
    const details = await run();
    evidence.scenarios[id] = { result: 'Pass', description, startedAt, details };
    await checkpoint();
    if (ledgerPath) await fs.appendFile(ledgerPath, `\n## Browser checkpoint ${id}\nPass — ${description}. Evidence: ${evidencePath} (${id}).\n`);
    return details;
  } catch (error) {
    const failure = {
      id, description, message: error instanceof Error ? error.message : String(error),
      details: error?.details, stack: error instanceof Error ? error.stack : undefined,
    };
    evidence.scenarios[id] = { result: 'Fail', description, startedAt, failure };
    evidence.failures.push(failure);
    await checkpoint();
    if (ledgerPath) await fs.appendFile(ledgerPath, `\n## Browser checkpoint ${id}\nFail — ${failure.message}. Evidence: ${evidencePath}.\n`);
    throw error;
  }
};
const choosePort = async () => explicitPort ? Number(explicitPort) : await new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    server.close((error) => error ? reject(error) : resolve(port));
  });
});
const childExited = (child) => !child || child.exitCode !== null || child.signalCode !== null;
const waitForChildExit = async (child, timeout) => childExited(child) ? true : await new Promise((resolve) => {
  const finish = (exited) => { clearTimeout(timer); child.off('exit', onExit); resolve(exited); };
  const onExit = () => finish(true);
  const timer = setTimeout(() => finish(childExited(child)), timeout);
  child.once('exit', onExit);
});
const stopOwnedProcess = async (child) => {
  if (!child) return { status: 'not-started' };
  const details = { pid: child.pid, exitCode: child.exitCode, signalCode: child.signalCode };
  if (!childExited(child)) {
    if (process.platform === 'win32') child.kill('SIGTERM'); else process.kill(-child.pid, 'SIGTERM');
    if (!await waitForChildExit(child, 10000)) {
      if (process.platform === 'win32') child.kill('SIGKILL'); else process.kill(-child.pid, 'SIGKILL');
      assert(await waitForChildExit(child, 5000), 'Owned Nuxt process did not stop after SIGKILL', details);
    }
  }
  return { status: 'terminated', ...details, finalExitCode: child.exitCode, finalSignalCode: child.signalCode };
};
const waitFor = async (label, predicate, timeout = timeoutMs) => {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await predicate();
      if (value) return value;
    } catch (error) { lastError = error; }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`Timed out waiting for ${label}${lastError ? `: ${lastError.message}` : ''}`);
};
const state = (page) => page.evaluate(() => window.__siblingSidebarProbe.state());
const graphQlData = (operationName, query, variables = {}) => {
  if (operationName === 'GetAgentDefinitions' || query.includes('agentDefinitions')) return { agentDefinitions: [] };
  if (operationName === 'GetAgentTeamDefinitions' || query.includes('agentTeamDefinitions')) return { agentTeamDefinitions: [] };
  if (operationName === 'GetApplicationsCapability' || query.includes('applicationsCapability')) {
    return { applicationsCapability: { enabled: false, scope: 'BOUND_NODE', settingKey: 'ENABLE_APPLICATIONS', source: 'INITIALIZED_EMPTY_CATALOG' } };
  }
  if (operationName === 'GetAllWorkspaces' || query.includes('workspaces')) return { workspaces: [] };
  if (operationName === 'GetServerSettings' || query.includes('serverSettings')) return { serverSettings: [] };
  // The opened run's Files tab reads its file changes (added after this probe); the fixture runs have none.
  if (operationName === 'GetRunFileChanges' || query.includes('getRunFileChanges')) return { getRunFileChanges: [] };
  // Baseline fix (autobyteus-290 API/E2E): a Team member's file changes are read since autobyteus-278 (`580e1cac5b`).
  if (operationName === 'GetTeamMemberFileChanges' || query.includes('getTeamMemberFileChanges')) return { getTeamMemberFileChanges: [] };
  // Baseline fix (autobyteus-674, before 688): the window reads the person's profile; no picture here.
  if (operationName === 'GetPersonProfile' || query.includes('personProfile')) return { personProfile: { avatarUrl: null } };
  // A delegated run opens as its own run (autobyteus-461 rule 2): its resume config, then its own stream.
  if (operationName === 'GetAgentRunResumeConfig' || query.includes('getAgentRunResumeConfig')) {
    return { getAgentRunResumeConfig: { runId: variables.runId, displayName: null, isActive: false,
      metadataConfig: { agentDefinitionId: 'sibling-worker-definition', workspaceRootPath: '/sibling-fixture', llmModelIdentifier: 'sibling-model',
        llmConfig: null, autoExecuteTools: false, runtimeKind: 'autobyteus',
        runtimeReference: { runtimeKind: 'autobyteus', sessionId: null, threadId: null, metadata: null } },
      modelConfigEditability: { editable: false, reason: null } } };
  }
  return {};
};

await fs.mkdir(outputDir, { recursive: true });
const evidencePath = path.join(outputDir, 'evidence.json');
const nuxtLogPath = path.join(outputDir, 'nuxt.log');
const screenshot = async (name) => page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true });
// DEC-016: a member's open succeeds at its stream's first snapshot. The Worker member's first open is refused
// (AGENT_NOT_FOUND); on its Retry the snapshot is held after CONNECTED, so the open is still loading until it arrives.
let refuseWorker = true;
let holdWorkerSnapshot = true;
const SNAPSHOT_DELAY_MS = 150;
const HELD_SNAPSHOT_MS = 1500;
let streams = [];
let fixtureInstalled = false;
let nuxtProcess;
let nuxtLog;
let browser;
let context;
let page;
let result = 'Pass';

try {
  assert(existsSync(fixturePath), `Fixture does not exist: ${fixturePath}`);
  assert(!existsSync(installedPagePath), `Refusing to overwrite existing page: ${installedPagePath}`);
  assert(executablePath, 'No Chrome/Chromium executable found; pass --browser-executable');
  await fs.copyFile(fixturePath, installedPagePath);
  fixtureInstalled = true;
  const port = await choosePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  evidence.port = port;
  evidence.baseUrl = baseUrl;
  nuxtLog = createWriteStream(nuxtLogPath, { flags: 'w' });
  nuxtProcess = spawn('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: webDir,
    detached: process.platform !== 'win32',
    env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1', BACKEND_NODE_BASE_URL: 'http://127.0.0.1:65534' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  nuxtProcess.stdout.pipe(nuxtLog);
  nuxtProcess.stderr.pipe(nuxtLog);
  await waitFor('Nuxt fixture route', async () => {
    if (childExited(nuxtProcess)) throw new Error(`Nuxt exited before readiness: ${nuxtProcess.exitCode}/${nuxtProcess.signalCode}`);
    return (await fetch(`${baseUrl}${routePath}`)).ok;
  });

  browser = await chromium.launch({ headless: true, executablePath });
  evidence.browserVersion = browser.version();
  context = await browser.newContext({ viewport: { width: 1440, height: 960 }, locale: 'en-US', colorScheme: 'light' });
  page = await context.newPage();
  page.setDefaultTimeout(timeoutMs);
  page.on('console', (message) => evidence.browserEvents.push({ type: `console:${message.type()}`, text: message.text() }));
  page.on('pageerror', (error) => evidence.browserEvents.push({ type: 'pageerror', text: error.message }));
  page.on('requestfailed', (request) => evidence.browserEvents.push({
    type: 'requestfailed', text: `${request.method()} ${request.url()} ${request.failure()?.errorText || ''}`,
  }));
  await page.route('**/rest/health', async (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: '{"status":"ok"}',
  }));
  await page.route('**/graphql', async (route) => {
    const request = route.request();
    let payload = {};
    try { payload = request.postDataJSON?.() ?? {}; } catch { payload = {}; }
    const operationName = typeof payload.operationName === 'string' ? payload.operationName : '';
    const query = typeof payload.query === 'string' ? payload.query : '';
    const variables = payload.variables ?? {};
    evidence.graphQlOperations.push(operationName || query.slice(0, 60));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: graphQlData(operationName, query, variables) }),
    });
  });

  // A run's conversation is its own stream's snapshot (C-1); a Team member's names its root (C-6).
  streams = await routeAgentStreams(page, ({ socket, agentRunId }) => {
    if (agentRunId === 'sibling-worker' && refuseWorker) {
      refuseWorker = false;
      setTimeout(() => socket.refuse(), SNAPSHOT_DELAY_MS);
      return;
    }
    const held = agentRunId === 'sibling-worker' && holdWorkerSnapshot;
    if (held) holdWorkerSnapshot = false;
    socket.connected();
    setTimeout(() => socket.snapshot(historyFramesOf(agentRunId, [
      { role: 'user', content: `Request ${agentRunId}`, ts: 1788177600 },
      { role: 'assistant', content: `CONVERSATION_${agentRunId}`, ts: 1788177630 },
    ])), held ? HELD_SNAPSHOT_MS : SNAPSHOT_DELAY_MS);
  });
  // delegated-copy-task-locator: Task-worker rows read their Task and retain the Projects feed.
  await routeTaskWorkerBoundaries(page);
  // The definitions change feed the Workspaces shell opens; the fixture has no backend (baseline fix).
  await page.routeWebSocket(/\/ws\/agent-package-definitions(\?|$)/, (ws) => ws.send(JSON.stringify({ type: 'connected' })));
  // Baseline fix (before 688): the window follows run statuses on /ws/run-status since autobyteus-461 SR-082; none here.
  await page.routeWebSocket(/\/ws\/run-status(\?|$)/, () => undefined);
  // Baseline fix (autobyteus-290 API/E2E): the window opens the update-notifications stream since autobyteus-210.
  await page.routeWebSocket(/\/ws\/update-notifications(\?|$)/, () => undefined);
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.locator('[data-test="sibling-sidebar-probe"]').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__siblingSidebarProbe));
  // Vite may perform a one-time dependency optimization reload when a newly
  // installed fixture imports production components not yet warmed in this
  // process. The visible control above proves the reloaded fixture is ready;
  // record only events from the actual validation window.
  evidence.browserEvents = [];

  const worker = page.locator('[role="treeitem"][data-row-kind="stable_member"][data-member-address="/Worker"]');
  const taskA = page.locator('[role="treeitem"][data-agent-run-id="sibling-task-a"]');
  const taskB = page.locator('[role="treeitem"][data-agent-run-id="sibling-task-b"]');
  const outer = page.locator('[data-test="workspace-team-row-sibling-root"]');
  // A delegated row shows its own run in the Team's view (SR-084, rule 2); otherwise the Team's focused member.
  const isShown = (current, id) => current.delegated ? current.delegated === id : current.focus === id;
  const selectedConversation = async (id) => {
    await waitFor(`exact ${id} shown`, async () => isShown(await state(page), id))
      .catch(async (error) => { error.details = { state: await state(page).catch(() => null) }; throw error; });
    await page.getByText(`CONVERSATION_${id}`, { exact: true }).waitFor();
    assert(await page.locator('[role="treeitem"][aria-selected="true"]').count() === 1, 'Selection highlight is not unique');
  };
  const streamOf = (id, from = 0) => streams.slice(from).find((stream) => stream.agentRunId === id);
  await scenario('SIBLING-001', 'Sibling tasks under their delegator; mouse/keyboard exact own-run conversations; a member open refused with Retry, then loading until its first snapshot (DEC-016)', async () => {
    await taskA.waitFor({ state: 'visible' });
    await taskB.waitFor({ state: 'visible' });
    evidence.treeRows = await page.locator('[role="treeitem"]').evaluateAll(rows => rows.map(el => ({
      level: el.getAttribute('aria-level'), run: el.getAttribute('data-agent-run-id'), kind: el.getAttribute('data-row-kind'),
      delegated: el.getAttribute('data-delegated-run-kind'), address: el.getAttribute('data-member-address'),
      expanded: el.getAttribute('aria-expanded'), label: el.getAttribute('aria-label'), x: el.getBoundingClientRect().x,
      padding: getComputedStyle(el).paddingLeft })));
    await checkpoint();
    // autobyteus-461 SR-084: the runs a member delegated are its children in the run tree; the task Agents are siblings
    // of each other under the reviewer that started them (this probe's sibling layout predates that tree).
    const reviewer = page.locator('[role="treeitem"][data-row-kind="stable_member"][data-member-address="/Reviewer"]');
    assert(await worker.getAttribute('aria-level') === '1' && await reviewer.getAttribute('aria-level') === '1', 'Member depth wrong', evidence.treeRows);
    assert(await taskA.getAttribute('aria-level') === '2' && await taskB.getAttribute('aria-level') === '2', 'Tasks are not siblings under their delegator', evidence.treeRows);
    assert(await reviewer.getAttribute('aria-expanded') === 'true', 'The delegator does not disclose its tasks', evidence.treeRows);
    assert(await worker.getAttribute('aria-expanded') === null, 'Worker has phantom disclosure');
    assert((await taskA.getAttribute('aria-label')).includes('Started by reviewer'), 'Delegated row lost its delegator line');
    const layout = await Promise.all([taskA, taskB, worker].map(row => row.evaluate(el => ({
      x: el.getBoundingClientRect().x, padding: getComputedStyle(el).paddingLeft, label: el.getAttribute('aria-label'),
    }))));
    assert(layout[0].x === layout[1].x && layout[0].padding === layout[1].padding, 'Sibling tasks do not share visual indentation', layout);
    assert(parseFloat(layout[0].padding) > parseFloat(layout[2].padding), 'Tasks are not indented under their delegator', layout);
    const initial = await state(page);
    // The Team's own members are its rows; the runs they delegated are the tree's rows under them (SR-084).
    assert(initial.rows.map(row => row.agent).join('|') === 'sibling-worker|sibling-reviewer', 'Member order changed', initial);
    const treeOrder = evidence.treeRows.map(row => row.run ?? `${row.delegated ?? row.kind}:${row.address}`).join('|');
    assert(treeOrder === 'stable_member:/Worker|stable_member:/Reviewer|sibling-task-a|sibling-task-b|task_team:/Research', 'Sibling order changed', { treeOrder, initial });
    assert(initial.taskAncestors.length === 0, 'Task retains regular Agent ancestor', initial);
    await screenshot('initial-siblings');
    // Delegated runs: exact own runs, each from its own stream with no root (autobyteus-461 rule 2, C-1).
    await taskA.focus();
    await page.keyboard.press('Enter');
    await selectedConversation('sibling-task-a');
    assert(await taskA.getAttribute('aria-selected') === 'true', 'Task A not selected');
    await taskB.click();
    await selectedConversation('sibling-task-b');
    assert(await taskB.getAttribute('aria-selected') === 'true', 'Task B not selected');
    assert(await page.getByText('CONVERSATION_sibling-task-a', { exact: true }).count() === 0, 'Task A conversation leaked into task B');
    const ownRuns = ['sibling-task-a', 'sibling-task-b'].map((id) => streamOf(id));
    assert(ownRuns.every((stream) => stream && stream.root === null), 'A delegated run opened as a member stream', streamEvidence(streams));

    // DEC-016: the Worker member's open is refused before its first snapshot: an error with Retry, the earlier selection kept.
    await worker.focus();
    await page.keyboard.press('Space');
    await waitFor('worker refused', async () => streamOf('sibling-worker')?.events.includes('AGENT_NOT_FOUND'));
    await waitFor('worker open error', async () => (await state(page)).attempts['sibling-worker']?.state === 'error', 10000)
      .catch(async (error) => { error.details = { state: await state(page), streams: streamEvidence(streams) }; throw error; });
    const refused = await state(page);
    assert(isShown(refused, 'sibling-task-b'), 'A refused member open moved the selection (DEC-016)', refused);
    assert(await page.getByText('CONVERSATION_sibling-task-b', { exact: true }).count() === 1, 'The earlier conversation is not kept after a refused open (DEC-016)', refused);
    await worker.getByRole('alert').waitFor();
    await screenshot('retry-error');
    // Its Retry: loading, with the earlier selection, from CONNECTED until the first snapshot (DEC-016's success point).
    const fromRetry = streams.length;
    await worker.getByRole('button', { name: /retry/i }).click();
    await waitFor('worker stream bound', async () => streamOf('sibling-worker', fromRetry)?.events.includes('CONNECTED'));
    const beforeSnapshot = { ...(await state(page)), busy: await worker.getAttribute('aria-busy'),
      snapshotSent: streamOf('sibling-worker', fromRetry).events.includes('AGENT_STREAM_SNAPSHOT') };
    assert(!beforeSnapshot.snapshotSent, 'probe timing: the snapshot was already sent', beforeSnapshot);
    assert(beforeSnapshot.busy === 'true', 'The member open is not loading before its first snapshot (DEC-016)', beforeSnapshot);
    assert(isShown(beforeSnapshot, 'sibling-task-b'), 'The member open committed before its stream\'s first snapshot (DEC-016)', beforeSnapshot);
    await selectedConversation('sibling-worker');
    assert(await worker.getAttribute('aria-selected') === 'true', 'Configured Agent not selected');
    assert(await page.getByText('CONVERSATION_sibling-task-b', { exact: true }).count() === 0, 'Task conversation leaked into regular Agent');
    evidence.streams = streamEvidence(streams);
    const opened = streams.map(s => s.agentRunId).filter(id => id !== 'sibling-reviewer').join('|');
    assert(opened === 'sibling-task-a|sibling-task-b|sibling-worker|sibling-worker', 'Incorrect exact-ID stream sequence', evidence.streams);
    const workerStreams = streams.filter(s => s.agentRunId === 'sibling-worker');
    assert(workerStreams.every(s => s.root?.kind === 'agent_team' && s.root?.runId === 'sibling-root'), 'The Team member\'s stream does not name its root (C-6)', evidence.streams);
    assert(!evidence.graphQlOperations.some(op => /RunProjection/i.test(op)), 'A removed projection query was sent', evidence.graphQlOperations);
    await page.evaluate(() => window.__siblingSidebarProbe.narrow());
    assert(await page.locator('[data-test="sidebar"]').evaluate(el => el.getBoundingClientRect().width) === 260, 'Narrow sidebar not applied');
    await screenshot('narrow-selected');
    return { initial, layout, refused, beforeSnapshot, final: await state(page), streams: streamEvidence(streams) };
  });

  await scenario('SIBLING-004', 'After a successful open, a lost connection is the stream\'s reconnection: no error, the focus and conversation kept (DEC-016)', async () => {
    const from = streams.length;
    const shown = streams.filter(s => s.agentRunId === 'sibling-worker').at(-1);
    shown.socket.drop();
    await waitFor('worker stream reopened with a snapshot', async () => streamOf('sibling-worker', from)?.events.includes('AGENT_STREAM_SNAPSHOT'), 30000);
    await page.getByText('CONVERSATION_sibling-worker', { exact: true }).waitFor();
    const after = await state(page);
    assert(after.focus === 'sibling-worker', 'A lost connection moved the focus', after);
    assert(after.attempts['sibling-worker']?.state !== 'error' && await worker.getByRole('alert').count() === 0, 'A lost connection shows as a failed open', after);
    assert(await page.getByText('CONVERSATION_sibling-worker', { exact: true }).count() === 1, 'The reconnection\'s snapshot duplicated the conversation', after);
    return { after, streams: streamEvidence(streams.slice(from)) };
  });

  await scenario('SIBLING-002', 'Task-Team containment and actual ancestor auto-reveal; outer collapse preserves siblings', async () => {
    const nested = page.locator('[role="treeitem"][data-agent-run-id="sibling-nested-task"]');
    assert(await nested.count() === 0, 'Task-Team descendant escaped collapsed actual containers');
    await page.evaluate(() => window.__siblingSidebarProbe.revealNested());
    await nested.waitFor({ state: 'visible' });
    const current = await state(page);
    assert(current.ancestors.join('|') === 'team:sibling-task-team', 'Wrong actual Team ancestry', current);
    // In the run tree (SR-084) the task Team is the reviewer's child; its member and the member's task Agent nest under it.
    const teamRow = page.locator('[data-delegated-run-kind="task_team"]');
    const member = page.locator('[data-delegated-run-kind="task_team_child"][data-member-address="/Research/Analyst"]');
    const levels = { team: Number(await teamRow.getAttribute('aria-level')), member: Number(await member.getAttribute('aria-level')),
      nested: Number(await nested.getAttribute('aria-level')), memberExpanded: await member.getAttribute('aria-expanded') };
    assert(levels.member === levels.team + 1 && levels.nested === levels.member + 1, 'Nested task Agent escaped task-Team depth', levels);
    assert(levels.memberExpanded === 'true', 'The task-Team member does not disclose its task Agent', levels);
    await teamRow.getByRole('button').click();
    assert(await afterLeave(async () => await nested.count() === 0), 'Task-Team collapse does not hide descendants');
    await teamRow.getByRole('button').click();
    await nested.waitFor({ state: 'visible' });
    await nested.click();
    await selectedConversation('sibling-nested-task');
    await screenshot('task-team-containment');
    await outer.click();
    assert(await afterLeave(async () => await page.locator('[role="treeitem"]').count() === 0), 'Outer Team collapse left rows visible');
    await outer.click();
    await taskA.waitFor({ state: 'visible' });
    await taskB.waitFor({ state: 'visible' });
    await nested.waitFor({ state: 'visible' });
    return { final: await state(page) };
  });

  await scenario('SIBLING-003', 'Retained delegated execution reload uses exact conversation; no-delegation list unchanged', async () => {
    await page.goto(`${baseUrl}${routePath}?mode=retained`, { waitUntil: 'domcontentloaded' });
    await taskA.waitFor({ state: 'visible' });
    await taskB.waitFor({ state: 'visible' });
    assert((await state(page)).mode === 'retained', 'Retained mode not loaded');
    // The 461 run tree (as in SIBLING-001): a retained task is still its delegator's child.
    assert(await taskA.getAttribute('aria-level') === '2', 'Retained sibling depth changed');
    assert(/\boffline\b/i.test(await taskA.getAttribute('aria-label')), 'Retained delegated row is not offline', { label: await taskA.getAttribute('aria-label') });
    await taskA.click();
    await selectedConversation('sibling-task-a');
    await screenshot('retained-selected');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await taskB.waitFor({ state: 'visible' });
    await taskB.focus();
    await page.keyboard.press('Enter');
    await selectedConversation('sibling-task-b');
    const retained = await state(page);
    await page.goto(`${baseUrl}${routePath}?mode=empty`, { waitUntil: 'domcontentloaded' });
    await worker.waitFor({ state: 'visible' });
    assert(await page.locator('[role="treeitem"]').count() === 2, 'No-task regular list changed');
    assert(await page.locator('[data-delegated-run-kind]').count() === 0, 'No-task list synthesized transient rows');
    await worker.click();
    await selectedConversation('sibling-worker');
    return { retained, empty: await state(page) };
  });
  const browserErrors = evidence.browserEvents.filter(event => event.type === 'pageerror'
    // The injected refusal of the Worker's first open (and the selection's own line for it) are expected.
    || (event.type === 'console:error' && !/AgentRun 'sibling-worker' could not be opened|Agent run 'sibling-worker' not found/.test(event.text)));
  assert(browserErrors.length === 0, 'Unexpected browser error', browserErrors);
} catch (error) {
  result = 'Fail';
  if (page) {
    evidence.failureDom = await page.locator('body').innerText().catch(() => 'unavailable');
    await screenshot('failure').catch(() => {});
  }
  if (!evidence.failures.some((failure) => failure.message === error.message)) {
    evidence.failures.push({
      id: 'HARNESS', description: 'Run task Agent sibling sidebar browser probe',
      message: error instanceof Error ? error.message : String(error), details: error?.details,
      stack: error instanceof Error ? error.stack : undefined,
    });
  }
} finally {
  try { await context?.close(); evidence.cleanup.browserContext = context ? 'closed' : 'not-started'; }
  catch (error) { result = 'Fail'; evidence.cleanup.browserContext = `failed: ${error.message}`; }
  try { await browser?.close(); evidence.cleanup.browser = browser ? 'closed' : 'not-started'; }
  catch (error) { result = 'Fail'; evidence.cleanup.browser = `failed: ${error.message}`; }
  try { evidence.cleanup.nuxt = await stopOwnedProcess(nuxtProcess); }
  catch (error) { result = 'Fail'; evidence.cleanup.nuxt = `failed: ${error.message}`; }
  try { if (nuxtLog) await new Promise((resolve) => nuxtLog.end(resolve)); evidence.cleanup.nuxtLog = 'closed'; }
  catch (error) { result = 'Fail'; evidence.cleanup.nuxtLog = `failed: ${error.message}`; }
  try {
    if (fixtureInstalled) await fs.rm(installedPagePath, { force: true });
    evidence.cleanup.installedFixture = fixtureInstalled ? 'removed' : 'not-installed';
  } catch (error) { result = 'Fail'; evidence.cleanup.installedFixture = `failed: ${error.message}`; }
  evidence.streams = streamEvidence(streams);
  evidence.result = result;
  evidence.finishedAt = new Date().toISOString();
  evidence.artifacts = {
    evidencePath, nuxtLogPath, outputDir,
  };
  await fs.writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
}

if (result === 'Pass') process.stdout.write(`Task Agent sibling sidebar browser probe passed. Evidence: ${evidencePath}\n`);
else {
  process.stderr.write(`Task Agent sibling sidebar browser probe failed. See ${evidencePath}\n`);
  process.exitCode = 1;
}
