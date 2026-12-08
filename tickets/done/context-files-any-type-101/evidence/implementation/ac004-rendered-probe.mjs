// AC-004 rendered check (autobyteus-101, SR-002): the web app against a probe-owned built server, headless Chrome.
// Cases (desktop width 1440 px, then 390 px):
//   UI-01 the composer: app.log, x.patch and x.zip picked in the chat composer attach (no refusal line); each shows an
//         icon and its name. Opening x.patch shows its text in the in-app viewer; opening x.zip downloads x.zip.
//   UI-02 a sent message with app.log, x.patch and x.zip: each is a chip with its name. Opening app.log shows its text in
//         the viewer (read with the window's credential); opening x.zip downloads x.zip, with no viewer tab for it.
//   UI-03 the same page narrowed to 390 px: the chips show; x.zip downloads.
// Stack: `autobyteus-server-ts/dist/app.js` (explicit environment, synthetic root /tmp/imp101-ui, the scripted AGY CLI, no
// model), `nuxt dev` (explicit environment), Chrome through playwright-core with the probe's owner credential.
// Run: env -i PATH="$PATH" HOME=/tmp TMPDIR=/tmp node <this file> <worktree> <output-dir>
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const [worktree, outputDir] = process.argv.slice(2);
if (!worktree || !outputDir) throw new Error('usage: probe <worktree> <output-dir>');
const ROOT = '/tmp/imp101-ui';
if (ROOT.includes('/.autobyteus') || ROOT.startsWith(path.join(os.homedir(), '.autobyteus'))) throw new Error('refusing a root under ~/.autobyteus');
if (existsSync(ROOT)) throw new Error(`${ROOT} exists; remove it first (this probe owns it)`);
const webDir = path.join(worktree, 'autobyteus-web');
const serverDir = path.join(worktree, 'autobyteus-server-ts');
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const access = await import(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs'));
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', cases: {}, browserErrors: [], cleanup: {} };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assert = (condition, message, details) => { if (!condition) throw Object.assign(new Error(message), { details }); };
const waitFor = async (what, fn, ms = 60_000) => {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) { try { const value = await fn(); if (value) return value; } catch (error) { last = error; } await sleep(200); }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});
const FILES = {
  'app.log': '2026-12-08T09:00:00Z INFO LOG-MARKER-101 started\n2026-12-08T09:00:01Z ERROR boom\n',
  'x.patch': 'diff --git a/a.txt b/a.txt\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-old\n+PATCH-MARKER-101\n',
  'x.zip': 'PK\u0003\u0004 not really a zip, ZIP-MARKER-101\n',
};
const children = [];
const stop = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  await Promise.race([new Promise((resolve) => child.once('close', resolve)), sleep(15_000)]);
  if (child.exitCode === null && child.signalCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
};
let browser = null;

try {
  const dataDir = path.join(ROOT, 'data');
  const workspace = path.join(ROOT, 'workspace');
  const sources = path.join(ROOT, 'sources');
  for (const dir of [dataDir, workspace, sources, path.join(ROOT, 'home'), outputDir]) await fs.mkdir(dir, { recursive: true });
  for (const [name, text] of Object.entries(FILES)) await fs.writeFile(path.join(sources, name), text);
  const [serverPort, frontendPort] = [await freePort(), await freePort()];
  const base = `http://127.0.0.1:${serverPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${base}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
  const serverEnv = { PATH: process.env.PATH, HOME: path.join(ROOT, 'home'), TMPDIR: ROOT, APP_ENV: 'test', LOG_LEVEL: 'WARN',
    AUTOBYTEUS_SERVER_HOST: base, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'),
    AGY_FAKE_CASE: 'runtime_error', ...access.probeNodeEnvironment() };
  const serverLog = createWriteStream(path.join(outputDir, 'server.log'));
  const server = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(serverPort), '--data-dir', dataDir],
    { cwd: serverDir, env: serverEnv, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(server);
  server.stdout.pipe(serverLog); server.stderr.pipe(serverLog);
  await waitFor('server health', () => fetch(`${base}/rest/health`, { headers: access.ownerHeaders() }).then((r) => r.ok), 120_000);
  evidence.serverEnvironmentKeys = Object.keys(serverEnv).sort();

  const gql = async (query, variables) => {
    const body = await (await fetch(`${base}/graphql`, { method: 'POST', headers: access.ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    assert(!body.errors?.length, JSON.stringify(body.errors));
    return body.data;
  };
  const launch = { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null };
  const definition = (await gql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }',
    { input: { name: 'Imp101 Chips', role: 'assistant', description: 'AC-004 probe', instructions: 'Answer briefly.', category: 'imp101', toolNames: [], defaultLaunchConfig: launch } })).createAgentDefinition;
  const created = (await gql('mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }',
    { input: { agentDefinitionId: definition.id, workspaceRootPath: workspace, ...launch, autoExecuteTools: true } })).createAgentRun;
  assert(created.success, created.message);
  const runId = created.runId;

  // A sent message with the three files, uploaded, finalized and sent as the web does.
  const draftOwner = { kind: 'agent_draft', draftRunId: runId };
  const drafts = [];
  for (const [name, text] of Object.entries(FILES)) {
    const form = new FormData();
    form.set('owner', JSON.stringify(draftOwner));
    form.set('file', new Blob([text], { type: 'application/octet-stream' }), name);
    const response = await fetch(`${base}/rest/context-files/upload`, { method: 'POST', headers: access.ownerHeaders(), body: form });
    const answer = await response.text();
    assert(response.status === 200, `upload ${name}`, answer);
    drafts.push(JSON.parse(answer));
  }
  const finalized = await (await fetch(`${base}/rest/context-files/finalize`, { method: 'POST', headers: access.ownerHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({ draftOwner, finalOwner: { kind: 'agent_final', runId }, attachments: drafts }) })).json();
  const socket = new WebSocket(access.ownerSocketUrl(`${base.replace('http', 'ws')}/ws/agent/${runId}`));
  const frames = [];
  socket.onmessage = (event) => { try { frames.push(JSON.parse(String(event.data))); } catch { /* ignore */ } };
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  await waitFor('CONNECTED', () => frames.some((f) => f.type === 'CONNECTED'));
  const messageId = `imp101-${randomUUID()}`;
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: messageId, dedupe_key: `agent_run_input:imp101:${messageId}`, agent_run_id: runId,
    content: 'IMP101-MESSAGE: what failed?', context_file_paths: finalized.attachments.map((a) => a.locator), image_urls: [] } }));
  const accepted = await waitFor('the message accepted', () => frames.find((f) => f.type === 'AGENT_COMMAND_ACK' && f.payload?.message_id === messageId), 60_000)
    .catch((error) => { throw Object.assign(error, { details: frames.map((f) => f.type) }); });
  assert(accepted.payload.accepted === true, 'the message was not accepted', accepted.payload);
  await sleep(3_000);
  socket.close();

  const frontendLog = createWriteStream(path.join(outputDir, 'frontend.log'));
  const frontend = spawn(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)],
    { cwd: webDir, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH, HOME: path.join(ROOT, 'home'), TMPDIR: ROOT, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: base } });
  children.push(frontend);
  frontend.stdout.pipe(frontendLog); frontend.stderr.pipe(frontendLog);
  await waitFor('frontend', () => fetch(frontendUrl).then((r) => r.ok), 300_000);

  browser = await chromium.launch({ headless: true, executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const openPage = async (width, height) => {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-US', timezoneId: 'UTC', acceptDownloads: true });
    await access.attachToBrowserContext(context);
    await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    const page = await context.newPage();
    page.on('pageerror', (error) => evidence.browserErrors.push(`${width}px pageerror: ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') evidence.browserErrors.push(`${width}px console: ${message.text().slice(0, 300)}`); });
    // A cold dev server re-optimizes dependencies and reloads (TESTING.md): reload until the workspace tree renders.
    const workspaceRow = page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
    for (let attempt = 1; ; attempt += 1) {
      await page.goto(`${frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 300_000 });
      try { await workspaceRow.waitFor({ timeout: 90_000 }); break; } catch (error) { if (attempt >= 5) throw error; }
    }
    evidence.warmupErrors = [...evidence.browserErrors];
    evidence.browserErrors.length = 0;
    if (await workspaceRow.getAttribute('aria-expanded') !== 'true') await workspaceRow.locator('button').first().click();
    const agentRow = page.locator('[data-test="workspace-agent-row"]', { hasText: 'Imp101 Chips' }).first();
    await agentRow.waitFor({ timeout: 60_000 });
    if (await agentRow.getAttribute('aria-expanded') !== 'true') await agentRow.click();
    const runRow = page.locator(`[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`).first();
    await runRow.waitFor({ timeout: 60_000 });
    await runRow.click();
    await page.getByText('IMP101-MESSAGE: what failed?').first().waitFor({ timeout: 120_000 });
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const bodyHas = (page, marker) => page.evaluate((m) => document.body.innerText.includes(m), marker);
  const runCase = async (id, fn) => {
    try { evidence.cases[id] = { result: 'Pass', ...(await fn()) }; }
    catch (error) { evidence.cases[id] = { result: 'Fail', error: error.message, details: error.details ?? null }; }
    console.log(`${id}: ${evidence.cases[id].result}${evidence.cases[id].error ? ` (${evidence.cases[id].error})` : ''}`);
  };
  const messageChip = (page, name) => page.locator('button.message-attachment-chip', { hasText: name }).first();
  const expectDownload = async (page, click, name) => {
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), click()]);
    const saved = path.join(outputDir, `downloaded-${download.suggestedFilename()}`);
    await download.saveAs(saved);
    assert(download.suggestedFilename() === name, `download name ${download.suggestedFilename()}`);
    const bytes = await fs.readFile(saved, 'utf8');
    await fs.rm(saved);
    assert(bytes === FILES[name], 'downloaded bytes differ');
    return download.suggestedFilename();
  };

  const desktop = await openPage(1440, 1000);
  await runCase('UI-02', async () => {
    const names = [];
    for (const name of Object.keys(FILES)) { await messageChip(desktop, name).waitFor({ timeout: 30_000 }); names.push(name); }
    await shot(desktop, 'UI-02-message-chips-1440');
    await messageChip(desktop, 'app.log').click();
    await waitFor('app.log text in the viewer', () => bodyHas(desktop, 'LOG-MARKER-101'), 30_000);
    await shot(desktop, 'UI-02-app-log-in-viewer-1440');
    const downloaded = await expectDownload(desktop, () => messageChip(desktop, 'x.zip').click(), 'x.zip');
    await sleep(1_000);
    assert(!(await bodyHas(desktop, 'ZIP-MARKER-101')), 'x.zip content shown in a viewer');
    return { chips: names, viewerShowsLog: true, downloaded };
  });

  await runCase('UI-01', async () => {
    const input = desktop.locator('[data-file-drop-target="true"] input[type="file"]').first();
    await input.setInputFiles(Object.keys(FILES).map((name) => path.join(sources, name)));
    const list = desktop.locator('#context-file-list li');
    await waitFor('three composer items uploaded', async () => (await list.count()) === 3
      && (await desktop.locator('[data-testid="context-file-upload-progress"]').count()) === 0, 60_000);
    const items = await list.evaluateAll((rows) => rows.map((row) => ({ name: row.querySelector('button[title]')?.getAttribute('title'), hasIcon: Boolean(row.querySelector('svg')) })));
    const refusals = await desktop.locator('[role="alert"]').allInnerTexts();
    await shot(desktop, 'UI-01-composer-items-1440');
    assert(items.every((item) => item.hasIcon) && items.map((i) => i.name).sort().join() === 'app.log,x.patch,x.zip', 'composer items', items);
    assert(refusals.every((text) => !/attach|type|support/i.test(text)), 'a refusal line shows', refusals);
    await list.locator('button[title="x.patch"]').click();
    await waitFor('x.patch text in the viewer', () => bodyHas(desktop, 'PATCH-MARKER-101'), 30_000);
    await shot(desktop, 'UI-01-patch-in-viewer-1440');
    const downloaded = await expectDownload(desktop, () => list.locator('button[title="x.zip"]').click(), 'x.zip');
    return { items, refusals, viewerShowsPatch: true, downloaded };
  });

  // The same page narrowed to a phone's width (the run stays selected; a fresh narrow page hides the workspace tree).
  await desktop.setViewportSize({ width: 390, height: 844 });
  await sleep(1_500);
  const narrow = desktop;
  await runCase('UI-03', async () => {
    for (const name of Object.keys(FILES)) await messageChip(narrow, name).waitFor({ state: 'visible', timeout: 30_000 });
    await shot(narrow, 'UI-03-message-chips-390');
    const downloaded = await expectDownload(narrow, () => messageChip(narrow, 'x.zip').click(), 'x.zip');
    return { downloaded };
  });
  evidence.result = Object.values(evidence.cases).every((c) => c.result === 'Pass') ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = { message: error.message, details: error.details ?? null, stack: error.stack };
} finally {
  if (browser) await browser.close().catch(() => undefined);
  for (const child of children.reverse()) await stop(child);
  await fs.rm(ROOT, { recursive: true, force: true });
  evidence.cleanup = { rootRemoved: !existsSync(ROOT), processesStopped: children.every((c) => c.exitCode !== null || c.signalCode !== null) };
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'ac004-rendered-probe.json'), `${access.redactCredentials(JSON.stringify(evidence, null, 2))}\n`);
  console.log(`AC-004 rendered ${evidence.result}${evidence.error ? `: ${evidence.error.message}` : ''}; cleanup ${JSON.stringify(evidence.cleanup)}`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
