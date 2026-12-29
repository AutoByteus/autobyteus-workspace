#!/usr/bin/env node
// Configure on the run settings card (autobyteus-774; AC-013, AC-014, AC-015, AC-017, AC-018), in a real browser against a
// real node. A probe-owned built node runs Codex App Server through the scripted Codex CLI
// (`autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs` linked as `codex`; models M1, M2, M3, each with
// Thinking "medium"); the same script is linked as `agy` and `grok` for Antigravity and Grok. It imports one application from a folder: a team slot (members writer and reviewer, team model M1)
// whose `application.json` entry still carries every retired key and a `supportedLaunchConfig` that allows nothing, and an
// agent slot. A Nuxt dev server serves Studio; headless Chrome opens the application's page as the owner. The application's
// next run is started through its own backend query (`launchProbeRun`) and read back from the node's team run record.
//
//   S01 (AC-018, AC-014, AC-015; autobyteus-68) Codex signed out: one name per agent or team, no tag, chooser or switch;
//       no readiness notice and Enter on (a runtime is asked only when an agent starts); the Model row is not locked.
//   S02 (AC-013, design walk a) member /writer Thinking, then the team's Model M2, Save: the stored row is the team's
//       model alone (writer followed it); the next run: every member on M2 with the model's defaults.
//   S03 (AC-013, design walk c; Reset) /writer saved with its own Thinking on M1; the app's team model becomes M3: the
//       panel shows /writer customized, reviewer following M3, no warning; the next run keeps /writer on M1 with its
//       Thinking. Model Reset on /writer, Save: /writer follows M3 in the stored row and in the next run.
//   S04 (AC-017) saved writer M2 and reviewer M2 + Thinking; the team becomes writer + editor: the panel shows writer
//       with its own model, editor following the team, no reviewer, no warning; the next run starts that way.
//   S05 (CR-005; autobyteus-68) the team set to Antigravity, then to Grok, each signed out on this node: no readiness
//       notice and no reason under Enter, which is on.
//   S06 (autobyteus-68 AC-004, AC-010) a saved choice the node can no longer read: the notice names the team, offers
//       Reset to defaults / Save and nothing else (no button or link in it), in English and in Chinese; Enter is off.
//       Reset to defaults: the notice goes and Enter is on.
//   S07 (autobyteus-68 AC-002) `codex` never answers: Enter is on within 1 s of the setup being shown, Enter opens the
//       application. (The page's run-settings pickers do read the runtime's model list; Enter does not wait for them.)
// "Not available for this model" (a model without Thinking): every scripted Codex model has Thinking, so
// RunSettingsCard.spec covers that row.
//
// Environment (TESTING.md Rule 2, QR-003): every child gets only PATH, TMPDIR, LANG, USER, LOGNAME, SHELL, a probe-owned
// HOME and the variables the probe names. Its own data folder, ports and temporary folder, removed at the end.
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree), Chrome.
// Run: `pnpm -C autobyteus-web test:e2e:application-setup-without-default-runtime -- --output-dir=<new folder>`.
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareOutputDir, probeOutputDir } from '../fixtures/probe-output-dir.mjs';
import { waitForDevServerReady } from '../fixtures/dev-server-ready.mjs';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, redactCredentials, withNodeCredential } from '../fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_TEAM_SLOT: TEAM_SLOT } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const FAKE_CLI = path.join(serverDir, 'tests/fixtures/agent-runtimes-fake-cli.mjs');

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'application-setup-without-default-runtime', arg('output-dir')));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));

const CODEX = 'codex_app_server';
const M1 = 'gpt-5.6-luna';
const M2 = 'gpt-774-m2';
const M3 = 'gpt-774-m3';
const MEDIUM = { reasoning_effort: 'medium' };
const APP_ID = 'run-settings-probe';
const AGY = 'antigravity_cli';
const AGY_MODEL = 'gemini-3.8-flash-low';
const GROK = 'grok_build';
const GROK_MODEL = 'grok-4.7';

const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', node: process.version, browserExecutable: executablePath || 'none',
  environment: {}, cases: {}, browserErrors: [], devServerWarmup: [], cleanup: {}, error: null,
};
const assert = (condition, message, detail) => {
  if (!condition) throw new Error(`${message}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`);
};
/** A cold `nuxt dev` may re-optimize its dependencies on the first page and fail that load ("504 Outdated Optimize Dep");
 * it is ready after a reload. The probe loads `/` until the main navigation shows; errors of that kind while it
 * warms up are kept in `evidence.devServerWarmup`, not counted as browser errors (as projects-left-navigation-probe does). */
const DEV_WARMUP_NOISE = /Outdated Optimize Dep|Failed to fetch dynamically imported module|error caught during app initialization/;
let warming = false;
let phase = 'setup';
const kase = async (id, title, fn) => {
  phase = id;
  const started = Date.now();
  evidence.cases[id] = { title, result: 'Started' };
  const facts = await fn();
  evidence.cases[id] = { title, result: 'Pass', ms: Date.now() - started, ...(facts ?? {}) };
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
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
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  return child;
};
const stop = async child => {
  if (!child) return 'not-started';
  const signal = name => { try { process.kill(-child.pid, name); } catch { child.kill(name); } };
  if (!exited(child)) { signal('SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]); }
  if (!exited(child)) { signal('SIGKILL'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
/** The environment of every child: an allowlist, never the probe's own environment (QR-003). */
const ALLOWED_INHERITED = ['PATH', 'TMPDIR', 'LANG', 'USER', 'LOGNAME', 'SHELL'];
const childEnv = (home, extra) => ({
  ...Object.fromEntries(ALLOWED_INHERITED.filter(key => process.env[key]).map(key => [key, process.env[key]])),
  HOME: home, ...extra,
});

let ownedRoot, backend, frontend, browser;
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the worktree server with pnpm -C autobyteus-server-ts build first');
  assert(executablePath, 'No Chrome found: pass --browser-executable');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-run-settings-probe-')));
  const home = path.join(ownedRoot, 'home');
  const dataRoot = path.join(ownedRoot, 'server-data');
  const fakeBin = path.join(ownedRoot, 'fake-bin');
  const fakeState = path.join(ownedRoot, 'fake-state');
  for (const folder of [home, fakeBin, fakeState, path.join(dataRoot, 'logs'), path.join(dataRoot, 'memory'), path.join(dataRoot, 'temp_workspace')]) await fs.mkdir(folder, { recursive: true });
  for (const name of ['codex', 'agy', 'grok']) await fs.symlink(FAKE_CLI, path.join(fakeBin, name));
  const fakeStateFile = (name, value) => fs.writeFile(path.join(fakeState, name), value);
  await fakeStateFile('codex-account', 'signedOut');
  await fakeStateFile('codex-models', [M1, M2, M3].join(','));
  await fakeStateFile('codex-turn', 'complete');
  await fakeStateFile('agy-account', 'signedOut');
  await fakeStateFile('grok-account', 'signedOut');

  // The application: a folder install, so an app update is a change of the folder and a Reload.
  const built = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), applicationId: APP_ID, runtimeKind: CODEX, model: M1, agent: true });
  const manifest = JSON.parse(await fs.readFile(built.manifestPath, 'utf8'));
  manifest.name = 'Run Settings Probe';
  manifest.executionResourceSlots = manifest.executionResourceSlots.map(slot => (slot.slotKey === TEAM_SLOT ? {
    ...slot, name: 'Drafting Team', description: 'Drafts and reviews.', required: true,
    allowedExecutionResourceKinds: ['AGENT_TEAM'], allowedExecutionResourceSources: ['bundle', 'shared'],
    supportedLaunchConfig: { AGENT_TEAM: { runtimeKind: false, llmModelIdentifier: false, llmConfig: false, workspaceRootPath: false } },
  } : slot));
  await fs.writeFile(built.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const teamRoot = path.join(built.applicationRoot, 'agent-teams', 'probe-team');
  /** The app's team as an app update leaves it: members `[memberName, agent folder]`, team model. */
  const setTeam = async ({ model, members }) => {
    await fs.rm(path.join(teamRoot, 'agents'), { recursive: true, force: true });
    for (const [, folder] of members) {
      const agentRoot = path.join(teamRoot, 'agents', folder);
      await fs.mkdir(agentRoot, { recursive: true });
      await fs.writeFile(path.join(agentRoot, 'agent.md'), `---\nname: ${folder}\ndescription: The ${folder}.\ncategory: Testing\nrole: ${folder}\n---\nYou answer what you are asked.\n`);
      await fs.writeFile(path.join(agentRoot, 'agent-config.json'), `${JSON.stringify({ toolNames: [], skillNames: [], defaultLaunchConfig: { runtimeKind: CODEX, llmModelIdentifier: M1 } }, null, 2)}\n`);
    }
    await fs.writeFile(path.join(teamRoot, 'team-config.json'), `${JSON.stringify({
      coordinatorMemberName: members[0][0],
      members: members.map(([memberName, folder]) => ({ memberName, ref: folder, refScope: 'team_local' })),
      handoffs: [], avatarUrl: null,
      defaultLaunchConfig: { runtimeKind: CODEX, llmModelIdentifier: model, llmConfig: null },
    }, null, 2)}\n`);
  };
  await setTeam({ model: M1, members: [['writer', 'writer'], ['reviewer', 'reviewer']] });

  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const backendEnv = withNodeCredential(childEnv(home, {
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    CODEX_APP_SERVER_COMMAND: path.join(fakeBin, 'codex'), FAKE_RUNTIME_STATE_DIR: fakeState,
    ANTIGRAVITY_CLI_COMMAND: path.join(fakeBin, 'agy'), GROK_BUILD_COMMAND: path.join(fakeBin, 'grok'),
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  }));
  evidence.environment.backend = { keys: Object.keys(backendEnv).sort(), home, dataRoot };
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, backendEnv, path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, 'GraphQL failed', body.errors);
    return body.data;
  };
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  };

  const imported = (await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } })).importApplicationPackage;
  // `importApplicationPackage` answers the node's package list; the installed application names its own package.
  const installedApp = (await graphql('{ listApplications { id localApplicationId packageId } }')).listApplications.find(app => app.localApplicationId === APP_ID);
  const applicationId = installedApp?.id;
  const packageId = installedApp?.packageId;
  assert(applicationId && packageId, 'the application was installed', installedApp);
  assert([].concat(imported).some(entry => entry.packageId === packageId), 'the import answered with its package', imported);
  const encodedId = encodeURIComponent(applicationId);
  const view = async () => {
    const response = await rest('GET', `/applications/${encodedId}/execution-resource-configurations`);
    assert(response.status === 200, 'view', response);
    return response.body;
  };
  const teamSlot = current => current.slots.find(slot => slot.slot.slotKey === TEAM_SLOT);
  const saved = async () => teamSlot(await view()).savedOverride?.launchOverride ?? null;
  const save = async launchOverride => {
    const response = await rest('PUT', `/applications/${encodedId}/execution-resource-configurations/${TEAM_SLOT}`, { launchOverride });
    assert(response.status === 200, 'save', response);
  };
  const resetSaved = async () => { await rest('DELETE', `/applications/${encodedId}/execution-resource-configurations/${TEAM_SLOT}`); };
  const reload = async () => { await graphql('mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }', { id: packageId }); };
  const leaves = async () => Object.fromEntries(teamSlot(await view()).effectiveConfiguration.leaves.map(leaf => [String(leaf.memberAddress).replace(/^\//, ''), leaf]));
  const identity = leaf => ({ memberAddress: leaf.memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId });
  /** The application's next run, as the node started it: each member's runtime, model and model settings. */
  const launch = async label => {
    const entered = await rest('POST', `/applications/${encodedId}/backend/ensure-ready`);
    assert(entered.status === 200, 'ensure-ready', entered);
    const pageInfo = await rest('GET', `/applications/${encodedId}/page`);
    const started = await rest('POST', `${pageInfo.body.pagePath}/backend/queries/launchProbeRun`, { input: { launchRequestId: `rsp-${randomBytes(4).toString('hex')}`, text: `hello from ${label}` } });
    assert(started.status === 200, 'launchProbeRun', started);
    const teamRunId = started.body.result.teamRunId;
    const record = await waitFor(`${label}: the team run record`, async () => (await graphql(
      'query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { teamRunId executionTree } }', { id: teamRunId })).getTeamRunResumeConfig?.executionTree ?? null);
    const tree = typeof record === 'string' ? JSON.parse(record) : record;
    return Object.fromEntries((tree.root_team?.members ?? []).map(member => [String(member.address).replace(/^\//, ''), {
      runtimeKind: member.launch_configuration?.runtime_kind ?? null,
      llmModelIdentifier: member.launch_configuration?.llm_model_identifier ?? null,
      llmConfig: member.launch_configuration?.llm_config ?? null,
    }]));
  };
  const same = (actual, expected) => JSON.stringify(actual) === JSON.stringify(expected);

  const frontendEnv = childEnv(home, { NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl, NUXT_TELEMETRY_DISABLED: '1' });
  evidence.environment.frontend = { keys: Object.keys(frontendEnv).sort(), home };
  frontend = start(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    frontendEnv, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  await waitForDevServerReady(frontendUrl, { timeoutMs });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  evidence.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror[${phase}]: ${error.message}`));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    if (warming && DEV_WARMUP_NOISE.test(message.text())) evidence.devServerWarmup.push(`console[${phase}]: ${message.text()}`);
    else evidence.browserErrors.push(`console[${phase}]: ${message.text()}`);
  });
  const tid = id => `[data-testid="${id}"]`;
  const sel = id => `[data-test="${id}"]`;
  const shot = async name => { await page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true }); };
  const text = async locator => (await locator.first().innerText()).replace(/\s+/g, ' ').trim();
  const teamCard = () => page.locator(sel(`run-settings-card-${TEAM_SLOT}`));
  const member = key => page.locator(`[data-test="run-member-/${key}"]`);
  const memberCard = key => member(key).locator(sel('run-member-detail'));
  const openConfigure = async () => {
    await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.locator(tid('application-team-run-settings')).waitFor({ timeout: timeoutMs });
    await teamCard().locator(sel('chat-model-trigger')).waitFor({ timeout: timeoutMs });
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);
  };
  const expand = async key => {
    if (await memberCard(key).count()) return;
    await member(key).locator(sel('run-member-toggle')).first().click();
    await memberCard(key).waitFor({ timeout: timeoutMs });
  };
  const MODEL_ROW = 'button[role="menuitemradio"][data-test^="chat-model-option-"]';
  /** Chooses runtime Codex and `model` in the Model menu opened from `scope` (as run-settings-live-probe does). */
  const chooseModel = async (scope, model) => {
    await scope.locator(sel('chat-model-trigger')).first().click();
    await page.locator(sel('chat-model-menu')).first().waitFor({ timeout: timeoutMs });
    const list = page.locator(sel(`chat-model-list-${CODEX}`));
    await page.locator(sel(`chat-runtime-${CODEX}`)).click({ timeout: timeoutMs });
    await list.locator(`${MODEL_ROW}${sel(`chat-model-option-${model}`)}`).click({ timeout: timeoutMs });
  };
  /** Sets Thinking from the scope's Thinking control; returns the options the menu offered. */
  const chooseThinking = async (scope, value) => {
    await scope.locator(sel('chat-thinking-trigger')).first().click();
    const menu = page.locator(sel('chat-thinking-menu')).first();
    await menu.waitFor({ timeout: timeoutMs });
    const offered = await menu.locator('[data-test^="chat-thinking-option-"]').evaluateAll(els => els.map(el => el.getAttribute('data-test')));
    const primary = menu.locator(sel(`chat-thinking-option-primary-${value}`));
    if (await primary.count()) await primary.first().click();
    else await menu.locator(`[data-test$="-${value}"]`).first().click();
    await page.keyboard.press('Escape').catch(() => undefined);
    await sleep(400);
    return offered;
  };
  const saveTeam = async () => {
    const button = page.locator(tid(`application-launch-setup-save-${TEAM_SLOT}`));
    await waitFor('Save enabled', async () => button.isEnabled());
    await button.click();
    await button.waitFor({ state: 'detached', timeout: timeoutMs });
  };
  const noWarnings = async () => page.locator(`${sel('run-member-launch-note')}, ${sel('run-member-note-count')}, ${sel('run-setting-model-unavailable')}`).count();

  const warmUp = async (target = page) => {
    warming = true;
    try {
      for (let attempt = 1; attempt <= 4; attempt += 1) {
        if (attempt === 1) await target.goto(`${frontendUrl}/`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
        else await target.reload({ waitUntil: 'domcontentloaded', timeout: timeoutMs });
        const ready = await target.locator('[data-test="app-left-panel-primary-nav"]:visible, [data-test="workspace-left-navigation-strip"]:visible').first().waitFor({ timeout: 45000 }).then(() => true).catch(() => false);
        evidence.devServerWarmup.push({ phase, attempt, ready });
        if (ready) return;
      }
      throw new Error('the dev server never served the workspace page');
    } finally { warming = false; }
  };
  await warmUp();

  await kase('S01', 'Codex signed out: one name per agent or team, no chooser, no notice and Enter on (AC-018, AC-014, AC-015; autobyteus-68)', async () => {
    await openConfigure();
    const names = await page.locator(tid('application-slot-resource')).allInnerTexts();
    assert(names.length === 2, 'one heading per agent or team', names);
    const panelText = await text(page.locator(tid('application-launch-setup-panel')));
    assert(!/Drafting Team|Drafts and reviews/.test(panelText), 'no job-name heading from the retired manifest keys', panelText.slice(0, 400));
    // No choice of WHICH agent or team: the Folder row's Default/Custom switch and the app's own configuration fields
    // are other rows and stay.
    const choosers = await page.locator(`${tid('application-launch-setup-panel')} select, ${tid('application-launch-setup-panel')} input[type="radio"], ${tid('application-launch-setup-panel')} [role="radiogroup"]`)
      .evaluateAll(els => els.filter(el => !el.closest('[data-testid="application-folder-row"], [data-testid^="application-configuration-field-"]'))
        .map(el => el.outerHTML.slice(0, 160)));
    assert(choosers.length === 0, 'no chooser or switch for the agent or team', choosers);
    assert(await teamCard().locator(sel('run-setting-locked')).count() === 0, 'nothing locked although supportedLaunchConfig allowed nothing (AC-015)');
    assert(await page.locator(tid('application-folder-row')).count() >= 1, 'the Folder row is offered (AC-015)');
    await waitFor('Enter on', async () => page.locator(tid('application-page-enter')).isEnabled());
    assert(await page.locator(tid('application-launch-readiness-notice')).count() === 0, 'no readiness notice with Codex signed out');
    assert(await page.locator(tid('application-page-entry-reason')).count() === 0, 'no reason under Enter');
    await shot('S01-signed-out');
    await fakeStateFile('codex-account', 'signedIn');
    return { names, choosers };
  });

  await kase('S02', 'Walk (a): /writer Thinking, then the team Model M2, Save: writer follows; the next run on M2 (AC-013)', async () => {
    await openConfigure();
    await expand('writer');
    const offered = await chooseThinking(memberCard('writer'), 'medium');
    await waitFor('writer customized', async () => (await member('writer').getAttribute('data-customized')) === 'true');
    await shot('S02-writer-thinking');
    await chooseModel(teamCard(), M2);
    await waitFor('the team on M2', async () => (await text(teamCard().locator(sel('chat-model-trigger')))).toUpperCase().includes(M2.toUpperCase()));
    const writerAfter = await member('writer').getAttribute('data-customized');
    assert(writerAfter === 'false', 'writer follows the team model change, its Thinking goes with the old model (W5)', writerAfter);
    await shot('S02-team-m2');
    await saveTeam();
    const stored = await saved();
    assert(stored?.defaults?.runtimeKind === CODEX && stored.defaults.llmModelIdentifier === M2 && !stored.defaults.llmConfig, 'team defaults: runtime and M2, no llmConfig (W1)', stored);
    assert((stored.memberProfiles ?? []).length === 0, 'no member entry (W6)', stored);
    const launched = await launch('S02');
    assert(same(launched, { writer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null }, reviewer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null } }), 'the next run', launched);
    return { thinkingOffered: offered, stored, launched };
  });

  await kase('S03', 'Walk (c): /writer saved with its own Thinking on M1; the app team model becomes M3; Reset (AC-013)', async () => {
    await resetSaved();
    const current = await leaves();
    await save({ kind: 'AGENT_TEAM', defaults: {}, memberProfiles: [{ ...identity(current.writer), runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: MEDIUM }] });
    await setTeam({ model: M3, members: [['writer', 'writer'], ['reviewer', 'reviewer']] });
    await reload();
    const launchedBefore = await launch('S03.afterUpdate');
    assert(same(launchedBefore, { writer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: MEDIUM }, reviewer: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null } }), 'writer keeps M1 with its Thinking, reviewer runs M3', launchedBefore);
    await openConfigure();
    assert((await text(teamCard().locator(sel('chat-model-trigger')))).toUpperCase().includes(M3.toUpperCase()), 'the team shows the app\'s new model M3');
    assert(await member('writer').getAttribute('data-customized') === 'true', 'writer is customized');
    assert(await member('reviewer').getAttribute('data-customized') === 'false', 'reviewer follows the team');
    const writerSummary = await text(member('writer').locator(sel('run-member-summary')));
    assert(await noWarnings() === 0, 'no warning');
    await shot('S03-after-update');
    // Reset on the team's Model returns it to the app's own value (a draft change, then Reset).
    await chooseModel(teamCard(), M2);
    await teamCard().locator(`${sel('run-setting-model')} ${sel('run-setting-reset')}`).click();
    await waitFor('the team back on M3', async () => (await text(teamCard().locator(sel('chat-model-trigger')))).toUpperCase().includes(M3.toUpperCase()));
    // Reset on /writer's Model: it follows M3 with M3's defaults.
    await expand('writer');
    await memberCard('writer').locator(`${sel('run-setting-model')} ${sel('run-setting-reset')}`).click();
    await waitFor('writer follows', async () => (await member('writer').getAttribute('data-customized')) === 'false');
    await shot('S03-writer-reset');
    await saveTeam();
    const stored = await saved();
    assert(!stored || (stored.memberProfiles ?? []).length === 0, 'no member entry after Reset', stored);
    const launchedAfter = await launch('S03.afterReset');
    assert(same(launchedAfter, { writer: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null }, reviewer: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null } }), 'writer follows M3 in the next run', launchedAfter);
    return { launchedBefore, writerSummary, stored, launchedAfter };
  });

  await kase('S04', 'The team becomes writer + editor: writer keeps its model, editor follows, no reviewer, no warning (AC-017)', async () => {
    await resetSaved();
    const current = await leaves();
    await save({ kind: 'AGENT_TEAM', defaults: {}, memberProfiles: [
      { ...identity(current.writer), runtimeKind: CODEX, llmModelIdentifier: M2 },
      { ...identity(current.reviewer), runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: MEDIUM },
    ] });
    await setTeam({ model: M3, members: [['writer', 'writer'], ['editor', 'editor']] });
    await reload();
    await openConfigure();
    const rows = await page.locator('[data-test^="run-member-/"]').evaluateAll(els => els.map(el => el.getAttribute('data-test')));
    assert(same(rows.sort(), ['run-member-/editor', 'run-member-/writer']), 'members writer and editor only', rows);
    assert(await member('writer').getAttribute('data-customized') === 'true', 'writer keeps its own model');
    assert(await member('editor').getAttribute('data-customized') === 'false', 'editor follows the team');
    assert(await noWarnings() === 0, 'no warning');
    await expand('writer');
    const writerModel = await text(memberCard('writer').locator(sel('chat-model-trigger')));
    assert(writerModel.toUpperCase().includes(M2.toUpperCase()), 'writer shows M2', writerModel);
    await shot('S04-realigned');
    const launched = await launch('S04');
    assert(same(launched, { writer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null }, editor: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null } }), 'the next run', launched);
    return { rows, writerModel, launched };
  });

  /** A running application is entered as it is (REQ-006): the owner stops it first, as they would to change how it runs. */
  const stopIfRunning = async () => {
    const stopButton = page.locator(tid('application-page-stop'));
    if (!await stopButton.isVisible().catch(() => false)) return;
    await stopButton.click();
    // Stop asks once (ApplicationStopDialog): its confirm is the dialog's last button (as application-full-mode-probe).
    await page.locator(tid('application-stop-body')).waitFor({ timeout: timeoutMs });
    await page.locator('[role="dialog"]').filter({ has: page.locator(tid('application-stop-body')) }).locator('button').last().click();
    await stopButton.waitFor({ state: 'detached', timeout: timeoutMs });
  };
  /** The page with the team on `runtimeKind`, signed out: nothing about the runtime, Enter on. */
  const signedOutPage = async (runtimeKind, label) => {
    await openConfigure();
    await stopIfRunning();
    await waitFor(`${label}: Enter on`, async () => page.locator(tid('application-page-enter')).isEnabled());
    const notices = await page.locator(tid('application-launch-readiness-notice')).count();
    const reasons = await page.locator(tid('application-page-entry-reason')).count();
    assert(notices === 0 && reasons === 0, `${label}: no notice and no reason under Enter while signed out`, { runtimeKind, notices, reasons });
    await shot(`S05-${label}-signed-out`);
    return { notices, reasons };
  };

  await kase('S05', 'The team on Antigravity, then on Grok, signed out: no notice, Enter on (CR-005; autobyteus-68)', async () => {
    await resetSaved();
    await save({ kind: 'AGENT_TEAM', defaults: { runtimeKind: AGY, llmModelIdentifier: AGY_MODEL }, memberProfiles: [] });
    const agy = await signedOutPage(AGY, 'antigravity');
    await save({ kind: 'AGENT_TEAM', defaults: { runtimeKind: GROK, llmModelIdentifier: GROK_MODEL }, memberProfiles: [] });
    const grok = await signedOutPage(GROK, 'grok');
    await resetSaved();
    return { antigravity: agy, grok };
  });

  await kase('S06', 'A saved choice the node can no longer read: the notice and its fix, English and Chinese; Reset opens Enter (autobyteus-68 AC-004, AC-010)', async () => {
    await resetSaved();
    await save({ kind: 'AGENT_TEAM', defaults: { runtimeKind: CODEX, llmModelIdentifier: M2 }, memberProfiles: [] });
    // As a row an unsupported writer left: a team slot whose saved profile is not a team's.
    const applications = path.join(dataRoot, 'applications');
    let changed = 0;
    for (const name of await fs.readdir(applications)) {
      const file = path.join(applications, name, 'db', 'platform.sqlite');
      if (!existsSync(file)) continue;
      const db = new DatabaseSync(file);
      db.exec('PRAGMA busy_timeout = 5000');
      if (db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name = '__autobyteus_resource_configurations'").get().n === 1) {
        changed += Number(db.prepare('UPDATE __autobyteus_resource_configurations SET launch_profile_json = ? WHERE slot_key = ?')
          .run(JSON.stringify({ kind: 'AGENT' }), TEAM_SLOT).changes);
      }
      db.close();
    }
    assert(changed === 1, 'one saved row was changed', changed);
    const current = await view();
    assert(current.readiness.status !== 'RUNNABLE' && current.readiness.issues.some(entry => entry.code === 'SAVED_OVERRIDE_MALFORMED'),
      'the node reads the saved row as malformed', current.readiness);

    const notice = page.locator(tid('application-launch-readiness-notice'));
    const read = async (target) => {
      const box = target.locator(tid('application-launch-readiness-notice'));
      await box.waitFor({ timeout: timeoutMs });
      return {
        text: await text(box),
        controls: await box.locator('a, button').count(),
        fixes: await box.locator('[data-fix]').evaluateAll(els => els.map(el => el.getAttribute('data-fix'))),
        enterDisabled: await target.locator(tid('application-page-enter')).isDisabled(),
        entryReason: await text(target.locator(tid('application-page-entry-reason'))),
      };
    };
    await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await notice.waitFor({ timeout: timeoutMs });
    await stopIfRunning();
    const english = await read(page);
    await shot('S06-saved-choice-en');

    const chinese = await (async () => {
      const zhContext = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'zh-CN', timezoneId: 'UTC' });
      await attachToBrowserContext(zhContext);
      await zhContext.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
      const zhPage = await zhContext.newPage();
      zhPage.on('pageerror', error => evidence.browserErrors.push(`pageerror[${phase} zh]: ${error.message}`));
      await zhPage.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      const result = await read(zhPage);
      await zhPage.screenshot({ path: path.join(outputDir, 'S06-saved-choice-zh.png'), fullPage: true });
      await zhContext.close();
      return result;
    })();

    for (const [language, seen] of Object.entries({ english, chinese })) {
      assert(seen.controls === 0 && same(seen.fixes, ['SAVED']), `${language}: the Reset fix, no button or link`, seen);
      assert(seen.enterDisabled, `${language}: Enter is off`, seen);
      assert(!/SAVED_OVERRIDE|HOST_|codex_app_server/.test(`${seen.text} ${seen.entryReason}`), `${language}: no identifier or code`, seen);
    }
    assert(/Your saved choice for .+ no longer works/.test(english.text), 'English says which saved choice no longer works', english);
    assert(/保存的选择已不适用/.test(chinese.text), 'Chinese says the saved choice no longer applies', chinese);

    await page.locator(tid(`application-launch-setup-package-reset-${TEAM_SLOT}`)).click();
    await notice.waitFor({ state: 'detached', timeout: timeoutMs });
    await waitFor('Enter on', async () => page.locator(tid('application-page-enter')).isEnabled());
    await shot('S06-after-reset');
    return { english, chinese };
  });

  await kase('S07', 'Codex never answers: Enter on within 1 s of the setup, Enter opens the application (autobyteus-68 AC-002)', async () => {
    // From here `codex` is a program that records its start and never answers.
    const silentStarts = path.join(ownedRoot, 'silent-starts.log');
    const silent = path.join(fakeBin, 'silent');
    await fs.writeFile(silent, `#!/bin/sh\necho "$$ $*" >> '${silentStarts}'\nexec sleep 600\n`, { mode: 0o755 });
    await fs.rm(path.join(fakeBin, 'codex'));
    await fs.symlink(silent, path.join(fakeBin, 'codex'));
    // The fixture first: the `codex` on the node's path now answers nothing.
    let answered = true;
    try { execFileSync(path.join(fakeBin, 'codex'), ['--version'], { timeout: 1_500, stdio: 'ignore' }); } catch (error) { answered = error.code !== 'ETIMEDOUT'; }
    assert(!answered, 'the stand-in codex never answers');
    await fs.rm(silentStarts, { force: true });
    await resetSaved();
    const shownAt = async (find) => (await page.waitForFunction(find, null, { polling: 'raf', timeout: timeoutMs })).jsonValue();
    await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const setupShown = await shownAt(() => (document.querySelector('[data-testid="application-team-run-settings"]') ? performance.now() : null));
    const enterOn = await shownAt(() => {
      const button = document.querySelector('[data-testid="application-page-enter"]');
      return button && !button.disabled ? performance.now() : null;
    });
    const enterOnAfterSetupMs = Math.round(enterOn - setupShown);
    assert(enterOnAfterSetupMs <= 1000, 'Enter is on within 1 s of the setup being shown', { enterOnAfterSetupMs });
    await shot('S07-silent-codex-enter-on');
    await page.locator(tid('application-page-enter')).click();
    await page.locator(tid('application-full-mode')).waitFor({ timeout: timeoutMs });
    await shot('S07-silent-codex-entered');
    // The page's run-settings pickers read the runtime's model list (outside this requirement): recorded, not asserted.
    // Enter did not wait for those reads, which this `codex` never answers.
    const pickerStarts = (await fs.readFile(silentStarts, 'utf8').catch(() => '')).split('\n').filter(Boolean).map(line => line.replace(/^\d+ /, ''));
    return { enterOnAfterSetupMs, silentCodexStartedByThePickers: pickerStarts };
  });

  phase = 'finish';
  evidence.unexpectedBrowserErrors = evidence.browserErrors;
  assert(evidence.browserErrors.length === 0, 'browser errors', evidence.browserErrors);
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = redactCredentials(error?.stack || String(error));
  evidence.failedPhase = phase;
  if (evidence.cases[phase]?.result === 'Started') evidence.cases[phase].result = 'Fail';
  process.stderr.write(`${evidence.error}\n`);
  try {
    const pages = browser ? browser.contexts().flatMap(item => item.pages()) : [];
    for (const [index, open] of pages.entries()) await open.screenshot({ path: path.join(outputDir, `FAILURE-${index}.png`), fullPage: true });
  } catch { /* the page is gone */ }
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (ownedRoot) {
    // The scripted Codex app-servers end with the node. One still running (its command names this probe's folder) is
    // the probe's own: it is stopped and reported.
    const pids = (await fs.readFile(path.join(ownedRoot, 'fake-state', 'codex-app-server.pids'), 'utf8').catch(() => '')).split(/\s+/).filter(Boolean);
    evidence.cleanup.fakeAppServers = { started: pids.length, leftRunning: [] };
    for (const pid of pids) {
      let command = '';
      try { command = execFileSync('ps', ['-o', 'command=', '-p', pid]).toString(); } catch { continue; }
      if (!command.includes(ownedRoot) && !command.includes(FAKE_CLI)) continue;
      evidence.cleanup.fakeAppServers.leftRunning.push(Number(pid));
      try { process.kill(Number(pid), 'SIGKILL'); } catch { /* gone meanwhile */ }
    }
    // A silent `codex` (S07) still waiting is the probe's own: its recorded pid is stopped.
    for (const line of (await fs.readFile(path.join(ownedRoot, 'silent-starts.log'), 'utf8').catch(() => '')).split('\n').filter(Boolean)) {
      const pid = Number(line.split(' ')[0]);
      const command = await fs.readFile(`/proc/${pid}/cmdline`, 'utf8').catch(() => '');
      if (command.startsWith('sleep\u0000600')) try { process.kill(pid, 'SIGKILL'); } catch { /* gone meanwhile */ }
    }
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 2)));
  for (const log of ['backend.log', 'frontend.log']) {
    const file = path.join(outputDir, log);
    if (existsSync(file)) await fs.writeFile(file, redactCredentials(await fs.readFile(file, 'utf8')));
  }
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
