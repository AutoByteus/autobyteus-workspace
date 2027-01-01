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

  // ---- what the user sees and does ----
  const by = id => page.locator(`[data-test="${id}"]`);
  const menu = name => page.locator('[data-test="app-left-panel-primary-nav"]').getByText(name, { exact: true }).click();
  const field = () => by('chat-message-input');
  const send = () => by('chat-primary-action').click();
  const builderTab = () => page.getByRole('tab', { name: 'Builder' });
  const rowsBelow = () => by('builder-work-name').allInnerTexts();
  const workspaces = '[data-test="app-left-panel-run-history"]';
  /** Unfolds every closed folder and definition group under Workspaces, so that a run listed there has its row. */
  const unfoldWorkspaces = async () => {
    const closed = page.locator(['workspace-row', 'workspace-agent-row'].map(id => `${workspaces} [data-test="${id}"][aria-expanded="false"]`)
      .concat(`${workspaces} [data-test^="workspace-team-definition-row-"][aria-expanded="false"]`).join(', '));
    for (let clicks = 0; clicks < 30 && (await closed.count()) > 0; clicks += 1) { await closed.first().click(); await sleep(400); }
  };
  const inWorkspaces = async id => {
    await unfoldWorkspaces();
    return (await page.locator(`${workspaces} [data-test="workspace-team-row-${id}"], ${workspaces} [data-run-id="${id}"]`).count()) > 0;
  };
  /** The builder conversations the cases leave; ABP-007 looks for them under Workspaces next to a normal chat of their folder. */
  const builderRunIds = [];
  const subject = name => by('builder-list').locator('[data-test^="builder-subject-"]').filter({ hasText: name }).first();
  const ideas = () => page.locator('[data-test^="builder-idea-"]').allInnerTexts();
  const current = async () => (await by('builder-current').innerText()).trim();
  const newRun = async before => waitFor('a new run on the node', async () => (await runs()).find(run => !before.has(run.id)));
  const known = async () => new Set((await runs()).map(run => run.id));
  const openPage = async () => {
    const back = page.locator('[data-testid="settings-nav-back"]');
    if (await back.count()) await back.click();
    await menu('Agent Builder');
    await by('agent-builder-page').waitFor();
  };
  const importInSettings = async source => {
    const input = page.locator('[data-testid="agent-package-source-input"]');
    await input.fill(source);
    await page.locator('[data-testid="agent-package-import-button"]').click();
    await page.locator('[data-testid="agent-packages-success"]').waitFor();
  };
  const packageCount = async () => (await graphql('{ agentPackages { packageId } }')).agentPackages.length;

  const scenario = async (id, title, work) => {
    const record = { title, result: 'Fail', checks: {} };
    evidence.cases[id] = record;
    const check = (name, ok, detail) => {
      record.checks[name] = detail === undefined ? ok : { ok, detail };
      assert(ok, `${id} ${name}: ${JSON.stringify(detail ?? null)}`);
    };
    try {
      await work(check);
      record.result = 'Pass';
    } catch (error) {
      record.error = error.message.slice(0, 900);
    }
    await page.screenshot({ path: path.join(outputDir, `${id}.png`) }).catch(() => undefined);
    process.stdout.write(`${record.result} ${id} ${title}${record.error ? `: ${record.error.split('\n')[0]}` : ''}\n`);
  };

  await page.goto(`${frontendUrl}/agents`, { waitUntil: 'networkidle' });

  await scenario('ABP-001', 'no builder: the sentence, its two links, nothing installed', async check => {
    const before = await packageCount();
    await menu('Agent Builder');
    await by('builder-package').waitFor();
    check('the sentence names the package', (await by('builder-package').innerText()).includes('Agent Builder needs the AutoByteus agent package.'), await by('builder-package').innerText());
    check('its link is the GitHub page', (await by('autobyteus-package-github').getAttribute('href')) === PACKAGE_URL);
    check('no message field and no tab Builder', (await by('chat-composer').count()) === 0 && (await builderTab().count()) === 0);
    await by('autobyteus-package-settings').click();
    const input = page.locator('[data-testid="agent-package-source-input"]');
    await input.waitFor();
    await waitFor('the address filled in', async () => (await input.inputValue()) === PACKAGE_URL, 15000);
    await sleep(1500);
    check('nothing is installed', (await packageCount()) === before, await packageCount());
  });

  await scenario('ABP-002', 'the package imported in Settings: the page is ready without a reload', async check => {
    await importInSettings(teamPackage);
    await openPage();
    await by('chat-composer').waitFor();
    check('the builder is named below the title', (await current()).includes('Probe Builder Team'), await current());
    check('one builder: no choice', (await by('builder-choice').count()) === 0);
    await by('builder-list').waitFor();
    check('the tab Builder is open', (await builderTab().getAttribute('aria-selected')) === 'true');
    check('the tab Builder is first', (await page.getByRole('tab').first().innerText()).includes('Builder'), await page.getByRole('tab').allInnerTexts());
    const agents = await by('builder-list').innerText();
    check('the list holds his agents', agents.includes('Note Sorter') && agents.includes('Mail Helper'), agents.replace(/\s+/g, ' ').slice(0, 300));
    await by('builder-tab-team').click();
    check('the list holds his teams, the builder too', (await by('builder-list').innerText()).includes('Mail Desk') && (await by('builder-list').innerText()).includes('Probe Builder Team'));
    await by('builder-tab-agent').click();
    check('nothing has run', (await runs()).length === 0);
  });

  await scenario('ABP-003', 'sample sentences write into the field and never send', async check => {
    const create = await ideas();
    check('four sentences for creating', create.length === 4, create);
    await by('builder-ideas').locator('[data-test^="builder-idea-"]').nth(0).click();
    check('a click writes the sentence', (await field().inputValue()) === create[0].trim(), await field().inputValue());
    await by('builder-ideas').locator('[data-test^="builder-idea-"]').nth(1).click();
    check('another replaces the unchanged one', (await field().inputValue()) === create[1].trim(), await field().inputValue());
    await field().fill('For our sales calls.');
    await by('builder-ideas').locator('[data-test^="builder-idea-"]').nth(0).click();
    check('his words stay and the sentence is added below', (await field().inputValue()) === `For our sales calls.\n${create[0].trim()}`, await field().inputValue());
    await field().fill('');
    await subject('Note Sorter').click();
    const improve = await ideas();
    check('an agent in the field changes the sentences', (await by('builder-chip').innerText()).includes('Note Sorter') && JSON.stringify(improve) !== JSON.stringify(create), improve);
    await by('builder-chip-remove').click();
    check('taking it out brings them back', JSON.stringify(await ideas()) === JSON.stringify(create));
    check('nothing was sent', (await runs()).length === 0);
  });

  await scenario('ABP-004', 'an agent in the field, sent without typing, is listed below the menu item only', async check => {
    await subject('Note Sorter').click();
    check('the field is empty and can be sent', (await field().inputValue()) === '' && (await by('chat-primary-action').isEnabled()));
    const before = await known();
    await send();
    const improveRun = await newRun(before);
    check('the node records it as the Agent Builder\'s', improveRun.startedInAgentBuilder === true && improveRun.kind === 'team', improveRun);
    check('its title is the agent\'s name', improveRun.summary === 'Note Sorter', improveRun.summary);
    const order = 'Note Sorter: evaluate this agent, and improve it where you find a reason. Keep a new version only if I say yes.';
    await waitFor('the order in the conversation', async () => (await page.locator('[data-testid="team-workspace-surface"]').innerText()).includes(order));
    check('the builder is given the order', true, order);
    await waitFor('the row below the menu item', async () => (await rowsBelow()).includes('Note Sorter'), 20000);
    builderRunIds.push(improveRun.id);
    check('it is not under Workspaces', !(await inWorkspaces(improveRun.id)));
    check('a conversation has no tab Builder', (await builderTab().count()) === 0);
  });

  await scenario('ABP-005', 'two runtimes for the builder\'s members, and the conversation reopened after a reload', async check => {
    await openPage();
    await by('chat-composer').waitFor();
    await page.getByText('Customize members', { exact: true }).click();
    const reviewer = page.locator('[data-test="run-member-/reviewer"]');
    await reviewer.locator('[data-test="run-member-toggle"]').click();
    await reviewer.locator('[data-test="chat-model-trigger"]').click();
    await by('chat-runtime-autobyteus').last().click();
    await page.locator(`[data-test^="chat-model-option-${NATIVE_KEY}"]`).first().click();
    await by('run-member-settings-done').click();
    check('the page says the members differ', (await by('run-members-line').innerText()).includes('Not all members'), await by('run-members-line').innerText());
    const before = await known();
    await field().fill('I want an agent that sorts my notes');
    await send();
    const made = await newRun(before);
    const launches = async () => {
      const found = {};
      const walk = node => {
        if (!node || typeof node !== 'object') return;
        const launch = node.launch_configuration ?? node.launchConfiguration;
        const address = node.address ?? node.member_address ?? node.memberAddress;
        if (launch && address) found[address] = launch.runtime_kind ?? launch.runtimeKind;
        Object.values(node).forEach(walk);
      };
      walk(JSON.parse(await fs.readFile(path.join(dataRoot, 'memory', 'agent_teams', made.id, 'team_run_execution_tree.json'), 'utf8')));
      return found;
    };
    const started = await waitFor('the members\' launches', async () => { const found = await launches(); return found['/creator'] && found['/reviewer'] ? found : null; });
    check('each member has its own runtime', started['/creator'] === AGY && started['/reviewer'] === 'autobyteus', started);
    await page.reload({ waitUntil: 'networkidle' });
    await openPage();
    await waitFor('both rows after the reload', async () => (await rowsBelow()).length >= 2, 30000);
    await by('builder-work').filter({ hasText: 'I want an agent' }).first().locator('[data-test="builder-work-row"]').click();
    await page.locator('[data-testid="team-workspace-surface"]').waitFor();
    check('it opens from its row', (await page.locator('[data-testid="team-workspace-surface"]').innerText()).includes('I want an agent that sorts my notes'));
    check('after the reload the members keep their runtimes', JSON.stringify(await launches()) === JSON.stringify(started), await launches());
    builderRunIds.push(made.id);
    check('it is not under Workspaces', !(await inWorkspaces(made.id)));
  });

  await scenario('ABP-006', 'a second builder: a choice, ours chosen at first, the message goes to the chosen one', async check => {
    await openPage();
    await page.getByText('Settings', { exact: true }).first().click();
    await page.locator('[data-testid="settings-nav-agent-packages"]').click();
    await importInSettings(agentPackage);
    await openPage();
    await by('builder-choice').waitFor();
    check('the AutoByteus builder is chosen at first', (await current()).includes('Probe Builder Team'), await current());
    await by('builder-choice').click();
    const entries = await by('builder-choice-menu').getByRole('menuitemradio').allInnerTexts();
    check('both are named, ours first', entries.length === 2 && entries[0].includes('Probe Builder Team') && entries[1].includes('Second Builder'), entries);
    await by('builder-choice-menu').getByRole('menuitemradio').filter({ hasText: 'Second Builder' }).click();
    await waitFor('the chosen name', async () => (await current()).includes('Second Builder'), 15000);
    check('a single agent shows no line about members', (await by('run-members-line').count()) === 0);
    const before = await known();
    await field().fill('Say only hello.');
    await send();
    const made = await newRun(before);
    check('the message goes to the chosen one, as a conversation of the Agent Builder',
      made.kind === 'agent' && /second-builder/.test(made.definition) && made.startedInAgentBuilder === true, made);
    await waitFor('its row', async () => (await rowsBelow()).includes('Say only hello.'), 20000);
    builderRunIds.push(made.id);
    check('it is not under Workspaces', !(await inWorkspaces(made.id)));
    await openPage();
    await by('builder-choice').click();
    await by('builder-choice-menu').getByRole('menuitemradio').filter({ hasText: 'Probe Builder Team' }).click();
  });

  await scenario('ABP-007', 'a normal chat with the builder stays under Workspaces, the builder conversations of its folder do not', async check => {
    const builderTeam = (await graphql('{ agentTeamDefinitions { id name } }')).agentTeamDefinitions.find(team => team.name === 'Probe Builder Team');
    const members = { creator: 'probe-creator', reviewer: 'probe-reviewer' };
    const definitions = (await graphql('{ agentDefinitions { id } }')).agentDefinitions.map(definition => definition.id);
    // The folder the page's conversations ran in (its default, the temporary workspace).
    const launch = { runtimeKind: AGY, llmModelIdentifier: AGY_MODEL, autoExecuteTools: true, llmConfig: null, workspaceRootPath: path.join(dataRoot, 'temp_workspace') };
    const created = (await graphql('mutation($i: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $i) { success message teamRunId } }', { i: {
      teamDefinitionId: builderTeam.id, teamConfigs: [{ teamAddress: '/', ...launch }],
      memberConfigs: Object.entries(members).map(([memberName, id]) => ({ memberAddress: `/${memberName}`, agentDefinitionId: definitions.find(value => value.endsWith(id)), ...launch })),
    } })).createAgentTeamRun;
    check('the chat starts', created.success, created.message);
    await page.reload({ waitUntil: 'networkidle' });
    await waitFor('the chat under Workspaces', () => inWorkspaces(created.teamRunId), 30000);
    const listedBuilderRuns = [];
    for (const id of builderRunIds) if (await inWorkspaces(id)) listedBuilderRuns.push(id);
    check('none of the builder conversations of that folder is there', builderRunIds.length === 3 && listedBuilderRuns.length === 0, { builderRunIds, listedBuilderRuns });
    const listed = (await runs()).find(run => run.id === created.teamRunId);
    check('the node does not record it', listed.startedInAgentBuilder === false, listed);
    check('it has no row below Agent Builder', (await by('builder-work').evaluateAll((rows, id) => rows.every(row => row.dataset.runId !== id), created.teamRunId)));
  });

  await scenario('ABP-008', 'a working conversation is deleted from its row', async check => {
    await openPage();
    await by('chat-composer').waitFor();
    const before = await known();
    await field().fill('HOLD_TURN until I delete you');
    await send();
    const made = await newRun(before);
    const row = page.locator(`[data-test="builder-work"][data-run-id="${made.id}"]`);
    await row.waitFor();
    await waitFor('it works', async () => (await runs()).find(run => run.id === made.id)?.isActive === true);
    await row.hover();
    await row.locator('[data-test="builder-work-delete"]').click();
    await by('builder-delete-confirm').waitFor();
    const confirm = (await by('builder-delete-confirm').innerText()).trim();
    check('it works, so the question offers to stop and delete', confirm === 'Stop and delete', confirm);
    await by('builder-delete-confirm').click();
    await waitFor('the row gone', async () => (await row.count()) === 0);
    await waitFor('the page again', async () => (await by('agent-builder-page').count()) === 1, 20000);
    check('the page is the Agent Builder\'s main page', new URL(page.url()).pathname === '/agent-builder', page.url());
    check('the node no longer lists it', !(await runs()).some(run => run.id === made.id));
  });

  assert(Object.values(evidence.cases).every(entry => entry.result === 'Pass'), 'a case failed');
  assert(evidence.browserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.browserErrors.slice(0, 5))}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error.message;
} finally {
  await cleanup();
  await writeResult();
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
