#!/usr/bin/env node
// Current-worktree packaged Electron regression; graphical macOS/Linux + pnpm dependencies.
// Builds by default. --skip-build requires this worktree's source-current packaged artifact.
// The saved Team copy's GraphQL reads and initial metadata failure are controlled; later
// metadata HTTP, real Markdown action/lazy monitor/shell/Files, preload/main/bytes are real.
// No model/credentials/user app/data. Device metrics cases are renderer emulation, NOT OS resize.
// pnpm test:e2e:event-monitor-file-preview [--skip-build] [--output-dir <fresh-dir>] [--ledger-file <file>]
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { historyFramesOf, routeAgentStreams } from '../fixtures/agent-stream-emulation.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core'), ts = require('typescript');
const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
if (process.getuid?.() === 0) throw new Error('Permission-error case requires a non-root account');
const output = path.resolve(webRoot, arg('output-dir', 'test-results/event-monitor-file-preview'));
await fs.mkdir(output, { recursive: true });
const evidencePath = path.join(output, 'evidence.json'), ledgerFile = arg('ledger-file');
try { await fs.access(evidencePath); throw new Error(`Refusing existing evidence: ${evidencePath}`); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const evidence = { startedAt: new Date().toISOString(), platform: `${process.platform}-${process.arch}`,
  boundaries: 'GraphQL saved Team copy (its own Team run) fixture + initial metadata failure; subsequent metadata/registration HTTP, native IPC/bytes, production renderer/shell real. Responsive device metrics explicitly emulated.',
  cases: {}, requests: [], pageErrors: [], cleanup: {} };
const save = () => fs.writeFile(evidencePath, JSON.stringify(evidence, null, 2) + '\n');
const ledger = async (id, event) => { if (ledgerFile) await fs.appendFile(path.resolve(ledgerFile), `\n- ${new Date().toISOString()} ${id}: ${event}; ${evidencePath}.\n`); };
async function run(id, title, action) {
  const record = evidence.cases[id] = { title, result: 'Started' }; await save(); await ledger(id, 'Started');
  try { record.details = await action(); record.result = 'Pass'; }
  catch (error) {
    record.result = 'Fail'; record.error = error.stack;
    if (page && id !== 'N-008') {
      try { record.failureState = await state(); await screenshot(`failed-${id}`); }
      catch (observationError) { record.observationError = String(observationError); }
    }
    throw error;
  }
  finally { record.finishedAt = new Date().toISOString(); await save(); await ledger(id, record.result); }
}
async function cli(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(webRoot, 'scripts/isolated-app/cli.mjs'), ...args], { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', value => { stdout += value; }); child.stderr.on('data', value => { stderr += value; });
    child.once('error', reject); child.once('close', async code => {
      try {
        await fs.writeFile(path.join(output, `${args[0]}.log`), stderr);
        const payload = JSON.parse(stdout); await fs.writeFile(path.join(output, `${args[0]}.json`), JSON.stringify(payload, null, 2) + '\n');
        assert.equal(code, 0, JSON.stringify(payload)); assert.equal(payload.ok, true); resolve(payload.result);
      } catch (error) { reject(error); }
    });
  });
}
/**
 * A web test-support module, run here: each TypeScript file is transpiled and its `~/` imports are resolved to the web
 * package (the fixture imports `~/test-support/runTreeFixtures`; the vm has no require of its own: autobyteus-546 A13).
 */
const loadWebModule = (file, cache = new Map()) => {
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} }; cache.set(file, module);
  const requireWeb = (specifier) => {
    if (!specifier.startsWith('~/')) throw new Error(`The fixture imports '${specifier}', which this probe does not load`);
    return loadWebModule(path.join(webRoot, specifier.slice(2)) + (specifier.endsWith('.ts') ? '' : '.ts'), cache);
  };
  const source = readFileSync(file, 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports, require: requireWeb });
  return module.exports;
};
let fixture, instance, browser, page, session, rootA, rootB, rootC;
let metadataEnabled = false, holdRoot = null;
/** The instances listed before this probe's start: any other one is this probe's, also while its start is running. */
let listedBefore = null;
/** Stops this probe's instance, or every instance its start created when the start has not answered yet. */
const stopOwnedInstances = async () => {
  if (instance) { await cli(['stop', instance.instanceId]).catch(() => undefined); return; }
  if (!listedBefore) return;
  for (const entry of (await cli(['list'])).instances) if (!listedBefore.has(entry.instanceId)) await cli(['stop', entry.instanceId]).catch(() => undefined);
};
// An interrupted probe (Ctrl-C, a runner's SIGTERM) stops its instance too, not only the normal and failing exits
// (autobyteus-546 A13; AC-006: a forced crash leaves no instance).
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  void stopOwnedInstances().finally(() => process.exit(signal === 'SIGINT' ? 130 : 143));
});
const pendingMetadata = new Set();
const scope = `preview-${Date.now()}`;
const selectedId = 'agent-task-lead';
const markdown = '# NATIVE SELECTED B PROOF\n\nReal native file bytes; incidental read-only preview.\n';
let files;
const opOf = body => body.operationName || /(?:query|mutation)\s+(\w+)/.exec(body.query)?.[1];
const state = () => page.evaluate(() => {
  // Read-only evidence, never setup by mutating private stores.
  const pinia = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia;
  const target = pinia._s.get('activeContext')?.activeWorkspaceTarget, store = pinia._s.get('fileExplorer');
  const id = target?.context.config.workspaceId, viewer = document.querySelector('#contentViewer');
  const tab = document.querySelector('[data-event-monitor-active-file-tab="true"]');
  return { url: location.href, width: innerWidth, height: innerHeight,
    target: { runId: target?.context.state.runId, root: target?.workspaceRootPath, id, metadata: target?.context.config.workspaceMetadata },
    preview: id ? store.getActiveFileData(id) : null, files: id ? store.getOpenFiles(id) : [],
    visible: !!viewer && viewer.getBoundingClientRect().width > 0 && viewer.getBoundingClientRect().height > 0,
    text: viewer?.innerText, alert: viewer?.querySelector('[role="alert"]')?.innerText,
    drawer: !!document.querySelector('[data-test="workspace-right-tool-drawer"]'),
    dock: !!document.querySelector('[data-test="workspace-right-panel"]'),
    tabFocused: !!tab && document.activeElement === tab,
    focusText: document.activeElement?.textContent, otherNode: document.body.innerText.includes('where this run runs') };
});
const waitState = async predicate => {
  const until = Date.now() + 30000; let last;
  while (Date.now() < until) { last = await state(); if (predicate(last)) return last; await page.waitForTimeout(50); }
  throw new Error(`State timeout: ${JSON.stringify(last)}`);
};
const link = label => page.getByText(label, { exact: true });
const activate = async (label, options = {}) => {
  await link(label).click();
  let result = await waitState(s => s.visible && !s.preview?.isLoading && (options.error ? s.preview?.error === options.error : s.text?.includes(options.content || 'NATIVE SELECTED B PROOF')));
  assert.equal(result.target.runId, selectedId); assert.equal(result.otherNode, false); assert.equal(result.preview.accessIntent.readOnly, true);
  if (options.error) { assert(result.alert); assert(!result.alert.includes('where this run runs')); }
  else {
    // The link handler focuses the tab one task after the Files panel is revealed, so the content can show one poll
    // earlier: wait for the focus (a state timeout fails the case) and record how long it took.
    const shownAt = Date.now();
    result = await waitState(s => s.tabFocused); result.focusAfterContentMs = Date.now() - shownAt;
  }
  return result;
};
/**
 * The selected agent is a member of a Team copy an Org's director delegated. Since autobyteus-461 a copy is a run of its
 * own and opens as its own Team run, as its tree row's open target does (`workspaceExecutionKind=team`: the Team's resume
 * config, then its member's projection; autobyteus-546 REQ-015). One copy per scope: `scope` reveals B, `-pending` holds C.
 */
const copyOf = (scopeId) => `${scopeId}-team-copy`;
const openCopy = async (scopeId, agentRunId = selectedId) => {
  const teamRunId = copyOf(scopeId);
  await page.evaluate(({ teamRunId, agentRunId }) => {
    location.hash = `/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${teamRunId}&workspaceExecutionAgentRunId=${agentRunId}`;
  }, { teamRunId, agentRunId });
  // The app takes the link off the URL once it has opened it: the opened agent is the sign.
  return waitState(s => s.target.runId === agentRunId);
};
async function screenshot(name) { await page.screenshot({ path: path.join(output, `${name}.png`) }); }
try {
  await run('N-001', 'owned packaged launch and passive selected missing metadata', async () => {
    fixture = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-file-preview-proof-'));
    rootA = path.join(fixture, 'A'); rootB = path.join(fixture, 'B'); rootC = path.join(fixture, 'C');
    for (const root of [rootA, rootB, rootC]) await fs.mkdir(root);
    files = Object.fromEntries(['brief', 'user', 'missing', 'directory', 'unreadable'].map(name => [name, path.join(rootB, `${name}.md`)]));
    await fs.writeFile(files.brief, markdown); await fs.writeFile(files.user, '# SECOND OWNED TAB\n'); await fs.mkdir(files.directory);
    await fs.writeFile(files.unreadable, 'PERMISSION SECRET MUST NOT LEAK'); await fs.chmod(files.unreadable, 0);
    await fs.writeFile(path.join(rootA, 'private.md'), 'OUTSIDE A SECRET MUST NOT LEAK');
    await fs.writeFile(path.join(rootC, 'brief.md'), '# C MUST NOT REVEAL\n');
    evidence.fixture = fixture;
    // A start that fails after creating its instance leaves one the probe never learned the id of: stop every instance
    // that was not there before (autobyteus-546 A13).
    listedBefore = new Set((await cli(['list'])).instances.map(entry => entry.instanceId));
    try { instance = await cli(['start', process.argv.includes('--skip-build') ? '--from-worktree' : '--build']); }
    catch (error) { await stopOwnedInstances(); throw error; }
    evidence.instance = instance;
    const appAsar = path.resolve(instance.executablePath, '../../Resources/app.asar');
    evidence.appAsarSha256 = createHash('sha256').update(await fs.readFile(appAsar)).digest('hex');
    browser = await chromium.connectOverCDP(instance.controlEndpoint);
    page = browser.contexts()[0].pages().find(p => p.url().includes('/renderer/index.html')); assert(page);
    evidence.engine = await browser.version(); page.on('pageerror', error => evidence.pageErrors.push(String(error)));
    session = await page.context().newCDPSession(page);
    const org = loadWebModule(path.join(webRoot, 'services/agentOrgExecution/__tests__/taskBearingOrgFixture.ts'));
    /**
     * The copy's own Team run as its records have it: the fixture's recorded copy of the Org's `/team` (its members' run ids
     * and the launch snapshot it started from), addressed from its own root, in this scope's folder (B, or C when pending).
     */
    const recordedCopy = org.taskBearingRecordedTree().rootOrg.taskExecutions.find(execution => execution.teamRunId === 'team-task');
    const ownAddress = (address) => address.slice(recordedCopy.address.length) || '/';
    const copyRoot = (teamRunId) => teamRunId === copyOf(`${scope}-pending`) ? rootC : rootB;
    const copyLaunch = (launch, root) => ({ runtime_kind: launch.runtimeKind, llm_model_identifier: launch.llmModelIdentifier,
      llm_config: launch.llmConfig, auto_execute_tools: launch.autoExecuteTools, workspace_root_path: root });
    const copyTree = (teamRunId) => ({ created_at: recordedCopy.startedAt, archived_at: null, application_binding: null, handoffs: [],
      root_team: { address: '/', team_definition_id: recordedCopy.source.teamDefinitionId, team_definition_name: 'Restored Team', team_run_id: teamRunId,
        coordinator_address: ownAddress(recordedCopy.source.coordinatorAddress),
        default_launch_configuration: copyLaunch(recordedCopy.source.defaultLaunchConfiguration, copyRoot(teamRunId)),
        members: recordedCopy.source.members.map(member => ({ kind: 'configured_agent', address: ownAddress(member.address),
          agent_definition_id: member.agentDefinitionId, role: null, description: null,
          agent_run_id: recordedCopy.members.find(run => run.address === member.address).agentRunId, platform_agent_run_id: null,
          launch_configuration: copyLaunch(member.launchConfiguration, copyRoot(teamRunId)) })) } });
    const isCopy = (teamRunId) => [copyOf(scope), copyOf(`${scope}-pending`)].includes(teamRunId);
    /** The selected agent's saved conversation: the file links each case opens. */
    const selectedConversation = (pending) => [{ kind: 'message', role: 'assistant', ts: 1791309600,
      content: pending ? `[Open pending](${path.join(rootC, 'brief.md')})` : Object.entries(files).map(([name, file]) => `[${{ brief: 'Open brief', user: 'Open user tab', missing: 'Missing file', directory: 'Directory file', unreadable: 'Unreadable file' }[name]}](${file})`).join('\n\n') }];
    await page.route('**/graphql', async route => {
      if (route.request().method() !== 'POST') return route.continue();
      const body = route.request().postDataJSON(), op = opOf(body), variables = body.variables || {};
      evidence.requests.push({ op, variables, metadataEnabled });
      let response;
      if (op === 'GetTeamRunResumeConfig' && isCopy(variables.teamRunId)) {
        response = { data: { getTeamRunResumeConfig: { teamRunId: variables.teamRunId, displayName: 'Restored Team', isActive: false,
          executionTree: copyTree(variables.teamRunId), modelConfigEditability: { editable: true, reason: null },
          liveSequenceId: null, baseChangeSequence: 0, lastMessageChangeSequence: null } } };
      }
      if (op === 'GetTeamMemberFileChanges' && isCopy(variables.teamRunId)) response = { data: { getTeamMemberFileChanges: [] } };
      if (op === 'GetWorkspaceMetadata' && !metadataEnabled) response = { errors: [{ message: 'Controlled initial metadata unavailable' }], data: null };
      if (op === 'GetWorkspaceMetadata' && metadataEnabled && variables.rootPath === holdRoot) {
        let release; const held = new Promise(resolve => { release = resolve; });
        pendingMetadata.add(release); await held; pendingMetadata.delete(release);
      }
      if (op === 'GetRunFileChanges') response = { data: { getRunFileChanges: [] } };
      if (response) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response) });
      return route.continue();
    });
    // A copy member's saved conversation is its own stream's snapshot (autobyteus-688 C-6); the node's other streams are real.
    evidence.memberStreams = await routeAgentStreams(page, ({ socket, agentRunId, root }) => {
      if (!root || root.kind !== 'agent_team' || !isCopy(root.runId)) return 'passthrough';
      const entries = agentRunId === selectedId ? selectedConversation(root.runId === copyOf(`${scope}-pending`)) : [];
      socket.connected();
      socket.snapshot(historyFramesOf(agentRunId, entries.map((entry) => ({ role: entry.role, content: entry.content, ts: entry.ts }))));
    });
    // A WebSocket route takes effect in a page loaded after it (the app's window was loaded at launch): reload the renderer.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$pinia), null, { timeout: 120000 });
    await openCopy(scope); await link('Open brief').waitFor(); await page.waitForTimeout(300);
    assert(evidence.memberStreams.some(stream => stream.agentRunId === selectedId && isCopy(stream.root?.runId)),
      'the selected member\'s conversation came from its own stream in the copy (C-6)');
    const result = await state(); assert.equal(result.target.root, rootB); assert.equal(result.target.id, null); assert.equal(result.target.metadata, null);
    assert.equal(result.visible, false); assert.equal(result.files.length, 0); return result;
  });
  await run('N-002', 'one real file action recovers selected B and reveals native read-only content', async () => {
    metadataEnabled = true;
    const result = await activate('Open brief'); assert.equal(result.target.root, rootB); assert(result.target.id); assert.equal(result.drawer, true);
    assert(evidence.requests.some(r => r.op === 'GetWorkspaceMetadata' && r.variables.rootPath === rootB && r.metadataEnabled));
    await screenshot('first-native-activation'); return result;
  });
  await run('N-003', 'full metadata/reopen/dedupe/other tab/readOnly/focus', async () => {
    await page.keyboard.press('Meta+s'); await page.waitForTimeout(100);
    await page.keyboard.press('Escape'); let result = await waitState(s => !s.visible);
    assert(result.focusText?.includes('Open brief'));
    await page.keyboard.press('Enter'); await waitState(s => s.visible && s.tabFocused);
    await page.keyboard.press('Escape'); await activate('Open user tab', { content: 'SECOND OWNED TAB' });
    await page.keyboard.press('Escape'); result = await activate('Open brief');
    assert.equal(result.files.length, 2); assert.equal(new Set(result.files).size, 2);
    assert.equal(await page.locator('#contentViewer').getByRole('button', { name: /^(Edit|Save)$/ }).count(), 0);
    await screenshot('readonly-deduped'); return result;
  });
  await run('N-004', 'native missing/non-regular errors visible without strip click', async () => {
    const results = [];
    for (const [label, code] of [['Missing file', 'unavailable'], ['Directory file', 'not-regular-file'], ['Unreadable file', 'unreadable']]) {
      await page.keyboard.press('Escape'); results.push(await activate(label, { error: `local-file-preview:${code}` }));
      await screenshot(label.toLowerCase().replaceAll(' ', '-'));
      assert(!results.at(-1).text?.includes('PERMISSION SECRET MUST NOT LEAK'));
    } return results;
  });
  await run('N-005', 'emulated narrow/short drawer and fitting hidden-to-dock', async () => {
    const results = [];
    for (const [width, height, dock] of [[650, 700, false], [1440, 450, false], [1600, 900, true]]) {
      await page.keyboard.press('Escape');
      await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await waitState(s => s.width === width && s.height === height);
      if (dock) {
        await page.locator('[data-test="right-side-panel-toggle"]').click(); await waitState(s => !s.dock);
      }
      const result = await activate('Open brief'); assert.equal(result.dock, dock); assert.equal(result.drawer, !dock); results.push(result);
    }
    await screenshot('emulated-wide-redock'); await session.send('Emulation.clearDeviceMetricsOverride'); return results;
  });
  await run('N-009', 'real public workspace-relative content and out-of-root denial', async () => {
    const workspaceId = (await state()).target.id;
    const query = 'query GetFileContent($workspaceId: String!, $filePath: String!) { fileContent(workspaceId: $workspaceId, filePath: $filePath) }';
    // Read through the app window: the desktop's main process attaches its node credential there (autobyteus-437, NA-1).
    const read = async filePath => {
      const response = await page.evaluate(async ({ url, body }) => {
        const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(10000) });
        return { status: r.status, json: await r.json() };
      }, { url: instance.graphqlUrl, body: JSON.stringify({ operationName: 'GetFileContent', query, variables: { workspaceId, filePath } }) });
      assert.equal(response.status, 200); return response.json;
    };
    const inside = await read('brief.md'); assert.equal(inside.data?.fileContent, markdown); assert(!inside.errors);
    const outside = await read('../A/private.md');
    evidence.workspaceContentHttp = { workspaceId, inside, outside }; await save();
    // A refusal is a GraphQL error with its code, never text (autobyteus-579).
    assert.equal(outside.data?.fileContent ?? null, null);
    assert.match(outside.errors?.[0]?.message ?? '', /Access denied: File is outside the workspace/);
    assert.equal(outside.errors?.[0]?.extensions?.code, 'WORKSPACE_ACCESS_REFUSED');
    assert(!JSON.stringify(outside).includes('OUTSIDE A SECRET MUST NOT LEAK'));
    return { workspaceId, inside, outside };
  });
  await run('N-006', 'pending exact-source metadata cannot reveal after normal member navigation', async () => {
    metadataEnabled = false; await openCopy(`${scope}-pending`); await link('Open pending').waitFor();
    const before = await state(); assert.equal(before.target.id, null);
    metadataEnabled = true; holdRoot = rootC; await link('Open pending').click();
    const until = Date.now() + 10000;
    while (!pendingMetadata.size && Date.now() < until) await page.waitForTimeout(50);
    assert(pendingMetadata.size > 0, 'No held metadata query from explicit activation');
    await openCopy(`${scope}-pending`, 'agent-task-worker');
    for (const release of pendingMetadata) release(); holdRoot = null;
    await page.waitForTimeout(500); const result = await state();
    assert.equal(result.target.runId, 'agent-task-worker'); assert.equal(result.visible, false);
    assert(!result.text?.includes('C MUST NOT REVEAL')); return { before, after: result };
  });
  await run('N-007', 'no page errors/write requests/owned file mutations', async () => {
    assert.deepEqual(evidence.pageErrors, []);
    assert.equal(evidence.requests.filter(r => /WriteFile|SaveFile/i.test(r.op || '')).length, 0);
    assert.equal(await fs.readFile(files.brief, 'utf8'), markdown);
    assert.equal(await fs.readFile(files.user, 'utf8'), '# SECOND OWNED TAB\n');
    return { pageErrors: evidence.pageErrors, writeRequests: 0, bytesUnchanged: true };
  });
} catch (error) { evidence.failure = error.stack; process.exitCode = 1; }
finally {
  try {
    await run('N-008', 'owned resources cleaned and ports released', async () => {
      for (const release of pendingMetadata) release(); holdRoot = null;
      const errors = [];
      const attempt = async action => { try { await action(); } catch (error) { errors.push(error); } };
      await attempt(async () => { if (page) await page.unrouteAll({ behavior: 'wait' }); });
      await attempt(async () => { if (session) await session.detach(); });
      await attempt(async () => { if (browser) await browser.close(); });
      await attempt(async () => {
        if (!instance) return;
        const stop = await cli(['stop', instance.instanceId]); evidence.cleanup.stop = stop;
        assert.equal(stop.controlPortReleased, true); assert.equal(stop.serverPortReleased, true);
        assert.equal(stop.dataRootRemoved, true);
      });
      await attempt(async () => { if (fixture) { await fs.rm(fixture, { recursive: true, force: true }); evidence.cleanup.fixtureRemoved = true; } });
      await attempt(async () => {
        evidence.cleanup.instances = await cli(['list']);
        assert(!evidence.cleanup.instances.instances.some(entry => entry.instanceId === instance?.instanceId));
      });
      if (errors.length) throw new AggregateError(errors, 'Owned cleanup incomplete');
      return evidence.cleanup;
    });
  } catch (error) { evidence.cleanupError = error.stack; process.exitCode = 1; }
  evidence.finishedAt = new Date().toISOString(); await save();
}
console.log(JSON.stringify({ ok: !process.exitCode, evidence: evidencePath, cases: Object.fromEntries(Object.entries(evidence.cases).map(([id, record]) => [id, record.result])), cleanup: evidence.cleanup }));
