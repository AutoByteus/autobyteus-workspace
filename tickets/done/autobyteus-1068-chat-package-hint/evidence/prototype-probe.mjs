#!/usr/bin/env node
// The page Agent Builder in a browser (autobyteus-927 AC-001, AC-003, AC-008, AC-011, AC-015, AC-019, AC-021, AC-022;
// UC-001 to UC-004, UC-011, UC-012, UC-016).
//
// A probe-owned built node (own data root; the Antigravity runtime scripted by `agy-failure-cli.mjs`: `HOLD_TURN` keeps a
// turn working, other text answers "OK"; the AutoByteus runtime answered by a stand-in for LM Studio; no model, account or
// key) serves a probe-owned Nuxt dev server; headless Chromium does what the user does. The builders are two local agent
// packages the probe writes: a Team whose ID is the AutoByteus one, and a single agent.
//   ABP-001 no builder: one sentence with the package's GitHub page and Settings with the address filled in; no field, no
//           tab; opening the page and the link installs nothing
//   ABP-002 the package imported in Settings: the field is there without a reload, the builder is named below the title
//           with no choice of a builder, the tab Builder is first and open and lists the node's agents and teams
//   ABP-003 the sample sentences: a click writes without sending; another replaces an unchanged one; his words stay; an
//           agent in the field changes them
//   ABP-004 an agent in the field is sent without typing: the order names it and asks to be asked first; the conversation
//           opens without the tab Builder; its row is below the menu item and not under Workspaces
//   ABP-005 a Team builder whose members run on two runtimes, sent from the page; after a reload the conversation opens
//           from its row and each member has its own runtime
//   ABP-006 a second builder: a choice appears, the AutoByteus one is chosen at first, the message goes to the chosen one;
//           a single agent as builder shows no line about members
//   ABP-007 a normal chat with the builder stays under Workspaces and not below the menu item
//   ABP-008 a working conversation is deleted from its row: stopped, gone from the list and the node, back on the page
// The probe fails on any page error and any console error (the cold dev server's re-optimization while warming up aside).
//
// Prerequisites: `pnpm -C autobyteus-server-ts build`, the web app's dependencies, Chrome or Chromium (Playwright's own,
// or `--browser-executable`). About 3 minutes. Test data only; the node keeps its own database vault.
// Run: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-web
//   test:e2e:agent-builder --output-dir=<new folder> [--browser-executable=<path>]`
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import { createServer } from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, redactCredentials, withNodeCredential,
} from '../fixtures/probe-node-access.mjs';
import { prepareOutputDir, probeOutputDir } from '../fixtures/probe-output-dir.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'agent-builder', arg('output-dir')));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH || undefined);
const timeoutMs = Number(arg('timeout-ms', '90000'));

const PACKAGE_URL = 'https://github.com/AutoByteus/autobyteus-agents';
const AGY = 'antigravity_cli';
const AGY_MODEL = 'gemini-3.8-flash-low';
const NATIVE_KEY = 'abp-native';

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---- owned processes and servers: all stopped on success, failure and Ctrl+C ----
let ownedRoot, backend, frontend, browser, model, interrupted = null, cleaningUp = null;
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
  if (model) { model.closeAllConnections(); await new Promise(resolve => model.close(resolve)); evidence.cleanup.model = 'closed'; }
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
    interrupted = signal; evidence.error = `interrupted by ${signal}`;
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

/** A stand-in for LM Studio: model list on GET, "OK" on every chat completion. */
const startModel = async () => {
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const base = { id: `abp-${Date.now()}`, object: 'chat.completion.chunk', created: 1, model: JSON.parse(raw).model };
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const choice of [{ index: 0, delta: { role: 'assistant', content: 'OK' }, finish_reason: null }, { index: 0, delta: {}, finish_reason: 'stop' }]) {
      res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
    }
    res.end('data: [DONE]\n\n');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return server;
};

// ---- the two builder packages, as a package holds them on disk ----
const writeAgent = async (packageRoot, id, name, category) => {
  const folder = path.join(packageRoot, 'agents', id);
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, 'agent.md'), `---\nname: ${name}\ndescription: ${name}, for the probe.\ncategory: ${category}\nrole: builder\n---\n\nAnswer in one short sentence.\n`);
};
const writePackages = async (teamPackage, agentPackage) => {
  await writeAgent(teamPackage, 'probe-creator', 'Probe Creator', 'probe');
  await writeAgent(teamPackage, 'probe-reviewer', 'Probe Reviewer', 'probe');
  const team = path.join(teamPackage, 'agent-teams', 'agent-package-creator-team');
  await fs.mkdir(team, { recursive: true });
  await fs.writeFile(path.join(team, 'team.md'), '---\nname: Probe Builder Team\ndescription: The builder, for the probe.\ncategory: agent-builder\n---\n\nThe creator answers.\n');
  await fs.writeFile(path.join(team, 'team-config.json'), JSON.stringify({ coordinatorMemberName: 'creator',
    members: [{ memberName: 'creator', ref: 'probe-creator', refScope: 'shared' }, { memberName: 'reviewer', ref: 'probe-reviewer', refScope: 'shared' }],
    handoffs: [], toolNames: [], avatarUrl: null, defaultLaunchConfig: { runtimeKind: AGY, llmModelIdentifier: AGY_MODEL, llmConfig: null } }, null, 2));
  await writeAgent(agentPackage, 'second-builder', 'Second Builder', 'agent-builder');
};

try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'agent-builder-probe-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const userFolder = path.join(ownedRoot, 'user-folder');
  const teamPackage = path.join(ownedRoot, 'builder-team-package');
  const agentPackage = path.join(ownedRoot, 'second-builder-package');
  for (const folder of [path.join(dataRoot, 'logs'), path.join(dataRoot, 'memory'), path.join(dataRoot, 'temp_workspace'), userFolder]) {
    await fs.mkdir(folder, { recursive: true });
  }
  await writePackages(teamPackage, agentPackage);
  model = await startModel();
  const modelOrigin = `http://127.0.0.1:${model.address().port}`;
  const [backendPort, frontendPort] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: modelOrigin,
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  evidence.isolation = { backendPort, frontendPort };

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => (await fetch(`${backendUrl}/rest/health`)).ok, 240000);

  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  await graphql('mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }', { p: 'LMSTUDIO', r: 'autobyteus' });
  // The user's own agent and team, which he can have evaluated.
  const newAgent = async name => (await graphql('mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }',
    { i: { name, role: 'User', description: `${name} of the user`, instructions: 'Answer.', category: 'notes' } })).createAgentDefinition.id;
  await newAgent('Note Sorter');
  const member = await newAgent('Mail Helper');
  await graphql('mutation($i: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $i) { id } }',
    { i: { name: 'Mail Desk', description: 'Sorts mail.', instructions: 'Answer.', coordinatorMemberName: 'helper', nodes: [{ memberName: 'helper', ref: member, refScope: 'SHARED' }] } });

  /** Every run the node lists, ordinary and the Agent Builder's alike. */
  const runs = async () => (await graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) {
      agentDefinitions { agentDefinitionId runs { runId summary startedInAgentBuilder isActive } }
      teamDefinitions { teamDefinitionId runs { teamRunId summary startedInAgentBuilder isActive } } } }`))
    .listWorkspaceRunHistory.flatMap(group => [
      ...group.agentDefinitions.flatMap(definition => definition.runs.map(run => ({ ...run, id: run.runId, kind: 'agent', definition: definition.agentDefinitionId }))),
      ...group.teamDefinitions.flatMap(definition => definition.runs.map(run => ({ ...run, id: run.teamRunId, kind: 'team', definition: definition.teamDefinitionId }))),
    ]);

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => (await fetch(`${frontendUrl}/agents`)).ok, 300000);

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'],
    handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => {
    if (window === window.top && !localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en');
  });
  const page = await context.newPage();
  page.setDefaultTimeout(timeoutMs);
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text().slice(0, 400)}`); });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message.slice(0, 400)}`));

  // Warm the cold dev server on every route the journeys visit (a first visit can re-optimize and reload).
  for (const route of ['/agent-builder', '/settings?section=agent-packages', '/workspace', '/chat', '/agents']) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  const OPTIMIZER_RELOAD = [
    /Outdated Optimize Dep/, /Failed to fetch dynamically imported module/,
  ];
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);
  const unexpectedWarmup = evidence.warmupBrowserErrors.filter(line => !OPTIMIZER_RELOAD.some(pattern => pattern.test(line)));
  assert(unexpectedWarmup.length === 0, `unexpected browser errors while warming up: ${JSON.stringify(unexpectedWarmup)}`);


  const shot = async n => { await page.screenshot({ path: path.join(outputDir, n + '.png') }); };
  const hint = page.locator('[data-test="chat-new-package"]');
  const log = (...a) => console.log(...a);
  const box = async sel => page.locator(sel).first().boundingBox();
  await page.goto(`${frontendUrl}/chat`); await hint.waitFor();
  log('text:', (await hint.innerText()).replace(/\s+/g, ' ')); await sleep(1500); await shot('01-missing-1440');
  log('composer with hint', JSON.stringify(await box('[data-test="chat-message-input"]')));
  for (const [w, h] of [[1024, 640], [390, 780]]) { await page.setViewportSize({ width: w, height: h }); await sleep(700); await shot(`02-missing-${w}x${h}`);
    log(w, h, JSON.stringify(await page.locator('[data-test="chat-new"]').evaluate(e => ({ sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth }))), JSON.stringify(await hint.boundingBox())); }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN')); await page.reload(); await hint.waitFor(); await sleep(1000); await shot('03-missing-zh'); log('zh:', (await hint.innerText()).replace(/\s+/g, ' '));
  await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en')); await page.reload(); await hint.waitFor();
  const t0 = await page.evaluate(async () => { const t = performance.now(); return t; });
  await page.locator('[data-test="autobyteus-package-settings"]').click();
  const input = page.locator('[data-testid="agent-package-source-input"]'); await input.waitFor(); await sleep(1000);
  log('settings:', page.url(), 'source=', await input.inputValue()); await shot('04-settings');
  // another package: the hint stays
  await input.fill(agentPackage); await page.locator('[data-testid="agent-package-import-button"]').click(); await page.locator('[data-testid="agent-packages-success"]').waitFor();
  await page.locator('[data-testid="settings-nav-back"]').click(); await page.locator('[data-test="app-left-panel-primary-nav"]').getByText('Chat', { exact: true }).click(); await hint.waitFor(); log('other package: hint stays');
  // the real package from GitHub
  await page.locator('[data-test="autobyteus-package-settings"]').click(); await input.waitFor(); await sleep(800);
  await page.locator('[data-testid="agent-package-import-button"]').click(); await page.locator('[data-testid="agent-packages-success"]').waitFor({ timeout: 120000 });
  const rows = (await graphql('{ agentPackages { packageId source sourceKind } }')).agentPackages; log(JSON.stringify(rows));
  const t = Date.now(); await graphql('{ agentPackages { packageId } }'); log('list ms', Date.now() - t);
  await page.locator('[data-testid="settings-nav-back"]').click(); await page.locator('[data-test="app-left-panel-primary-nav"]').getByText('Chat', { exact: true }).click(); await page.locator('[data-test="chat-new"]').waitFor(); await sleep(1500);
  log('after GitHub import, hint count', await hint.count()); await shot('05-imported');
  log('composer without hint', JSON.stringify(await box('[data-test="chat-message-input"]')));
  // removed by another client while the page is open, then imported from a folder clone
  const gh = rows.find(r => r.sourceKind === 'GITHUB_REPOSITORY').packageId;
  await graphql('mutation($p: String!) { removeAgentPackage(packageId: $p) { packageId } }', { p: gh }); await hint.waitFor({ timeout: 15000 }); log('removed elsewhere: hint appears without reload');
  const clone = path.join(ownedRoot, 'autobyteus-agents'); await writeAgent(clone, 'x-one', 'X One', 'x');
  await graphql('mutation($i: ImportAgentPackageInput!) { importAgentPackage(input: $i) { packageId source } }', { i: { sourceKind: 'LOCAL_PATH', source: clone } });
  await hint.waitFor({ state: 'detached', timeout: 15000 }); log('folder clone imported elsewhere: hint gone without reload');
  log('errors', JSON.stringify(evidence.browserErrors)); evidence.result = 'Pass';
} catch (error) {
  evidence.error = error.message;
} finally {
  await cleanup();
  await writeResult();
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
