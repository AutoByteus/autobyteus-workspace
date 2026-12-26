// autobyteus-97 API-20 (UC-010, AC-011, DEC-006): what a person sees in Studio web when a turn of an AutoByteus-runtime
// agent cannot save its memory, and when they write again. Built server, the web app's production (static) build, Google
// Chrome, a scripted model (LM Studio shape); messages are typed into the real composer. The same file runs on the base
// build of the server as the control. The web build has the node's address built in, so build it for the port you pass:
//   NODE_ENV=production BACKEND_NODE_BASE_URL=http://127.0.0.1:<port> (and each BACKEND_*_BASE_URL / *_WS_ENDPOINT) \
//   pnpm -C autobyteus-web exec nuxt build          # output: autobyteus-web/dist/public
// Command (clean environment; server and autobyteus-ts built):
//   node .../probes/web-native-failure.mjs <evidence folder> <name> <web build folder> <node port>
// It records every observation and ends with RESULT PASS or RESULT FAIL; each wait also ends on time-out.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [evidenceDir, name, webBuild, nodePort] = process.argv.slice(2);
if (!evidenceDir || !name || !webBuild || !nodePort) throw new Error('usage: web-native-failure.mjs <evidence folder> <name> <web build folder> <node port>');
if (!fs.existsSync(path.join(webBuild, 'index.html'))) throw new Error(`no web build in ${webBuild}`);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../..');
const webDir = path.join(REPO, 'autobyteus-web');
const serverDir = path.join(REPO, 'autobyteus-server-ts');
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const { attachToBrowserContext, ownerHeaders, probeNodeEnvironment, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);

const logFile = path.join(evidenceDir, `${name}.log`);
fs.writeFileSync(logFile, `# ${name}: ${new Date().toISOString()}\n`);
const say = (line) => { const text = redactCredentials(line); console.log(text); fs.appendFileSync(logFile, `${text}\n`); };
const failed = [];
const check = (label, ok, detail) => { say(`${ok ? 'PASS' : 'FAIL'} ${label}${detail === undefined ? '' : ` :: ${JSON.stringify(detail)?.slice(0, 500)}`}`); if (!ok) failed.push(label); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** Waits for a truthy value; gives `null` when the time is over. */
const soon = async (read, ms = 30_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const value = await Promise.resolve().then(read).catch(() => null);
    if (value) return value;
    await sleep(200);
  }
  return null;
};
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

/** A model that answers `done <id>` to `AFT:say#<id>`, and holds the answer of `AFT:hold#<id>` until released. */
const startModel = async () => {
  const requests = [];
  const holding = new Map();
  const held = new Set();
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ models: [{ key: 'ab97-web', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    const textOf = (content) => typeof content === 'string' ? content : Array.isArray(content) ? content.map((part) => part?.text ?? '').join('') : '';
    const user = textOf((body.messages ?? []).filter((message) => message.role === 'user').at(-1)?.content);
    const [, what, id] = [...user.matchAll(/AFT:(\w+)#([\w-]+)/g)].at(-1) ?? [];
    requests.push({ what, id });
    if (what === 'hold' && !held.has(id)) { held.add(id); await new Promise((resolve) => holding.set(id, resolve)); }
    const chunk = (delta, finish) => `data: ${JSON.stringify({ id: `w-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    return res.end(`${chunk({ role: 'assistant', content: `done ${id ?? 'other'}` }, null)}${chunk({}, 'stop')}data: [DONE]\n\n`);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`, requests, holding,
    close: () => { for (const release of holding.values()) release(); server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); },
  };
};

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ab97-web-native-')));
const [dataDir, workspaceDir, home] = ['data', 'workspace', 'home'].map((each) => path.join(root, each));
for (const dir of [dataDir, workspaceDir, home, evidenceDir]) fs.mkdirSync(dir, { recursive: true });
const [serverPort, frontendPort] = [Number(nodePort), await freePort()];
const baseUrl = `http://127.0.0.1:${serverPort}`;
const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const lockedDirs = [];
let model, server, frontend, browser;

/** Serves the static web build; a path that is no file gets the app's page (the router's job). */
const serveWeb = () => new Promise((resolve) => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
  const site = createServer((req, res) => {
    const wanted = path.join(webBuild, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const file = wanted.startsWith(webBuild) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(webBuild, 'index.html');
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  site.listen(frontendPort, '127.0.0.1', () => resolve(site));
});

const restoreMemory = () => { for (const [dir, mode] of lockedDirs.splice(0)) fs.chmodSync(dir, mode); };
const stopGroup = async (child, signal = 'SIGTERM') => {
  if (!child) return;
  const alive = () => { try { process.kill(-child.pid, 0); return true; } catch { return false; } };
  if (alive()) process.kill(-child.pid, signal);
  if (!await soon(() => !alive(), 20_000) && alive()) process.kill(-child.pid, 'SIGKILL');
};
let cleaned = false;
const cleanUp = async () => {
  if (cleaned) return;
  cleaned = true;
  restoreMemory();
  await browser?.close().catch(() => {});
  if (frontend) { frontend.closeAllConnections(); await new Promise((resolve) => frontend.close(resolve)); }
  await stopGroup(server);
  await model?.close();
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
};
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await cleanUp(); process.exit(1); });

try {
  model = await startModel();
  fs.writeFileSync(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\nLMSTUDIO_HOSTS=${model.origin}\n`);
  const serverLog = fs.openSync(path.join(root, 'server.log'), 'a');
  server = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(serverPort), '--data-dir', dataDir], {
    cwd: serverDir, detached: true, stdio: ['ignore', serverLog, serverLog],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), APP_ENV: 'test', LOG_LEVEL: 'WARN', HTTP_ACCESS_LOG_MODE: 'off',
      AUTOBYTEUS_SERVER_HOST: baseUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, LMSTUDIO_HOSTS: model.origin, OLLAMA_HOSTS: 'http://127.0.0.1:9', ...probeNodeEnvironment() } });
  if (!await soon(() => fetch(`${baseUrl}/rest/health`).then((response) => response.ok), 120_000)) throw new Error('server not ready');
  const gql = async (query, variables) => {
    const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data;
  };
  const listed = async () => (await gql('query { providerModelCatalogSnapshots(runtimeKind: "autobyteus") { llmModels { modelIdentifier } } }'))
    .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((each) => each.modelIdentifier)).find((each) => each.startsWith('ab97-web'));
  let modelId = await soon(listed, 20_000);
  if (!modelId) {
    await gql('mutation { reloadProviderModelCatalog(providerId: "LMSTUDIO", runtimeKind: "autobyteus") { __typename } }');
    modelId = await soon(listed, 20_000);
  }
  if (!modelId) throw new Error('the scripted model is not listed');
  const definitionId = (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
    { i: { name: 'Note Keeper', role: 'assistant', description: 'Answers (autobyteus-97 probe)', instructions: 'Help.', toolNames: [],
      defaultLaunchConfig: { runtimeKind: 'autobyteus', llmModelIdentifier: modelId, llmConfig: null } } })).createAgentDefinition.id;
  const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
    { i: { agentDefinitionId: definitionId, workspaceRootPath: workspaceDir, autoExecuteTools: true, runtimeKind: 'autobyteus', llmModelIdentifier: modelId } })).createAgentRun;
  if (!created.success) throw new Error(created.message);
  const runId = created.runId;
  say(`node ready, AutoByteus agent run ${runId}`);

  frontend = await serveWeb();
  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript((origin) => { if (location.origin === origin) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); }, frontendUrl);
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  const surface = '[data-testid="agent-workspace-surface"]';
  const status = () => page.locator(`${surface} [title^="Agent Status: "]`).first().getAttribute('title', { timeout: 2_000 })
    .then((title) => title.replace('Agent Status: ', '')).catch(() => null);
  const cards = () => page.locator('[data-testid="turn-failure-card"]').evaluateAll((list) => list.map((card) => ({
    title: card.querySelector('[data-testid="turn-failure-title"]')?.textContent.trim() ?? null,
    text: card.innerText.replace(/\s+/g, ' ').trim() })));
  const conversation = () => page.locator('[data-testid="agent-event-monitor"]').first().innerText({ timeout: 2_000 }).then((text) => text.replace(/\s+/g, ' ')).catch(() => '');
  const shot = (step) => page.screenshot({ path: path.join(evidenceDir, `${name}-${step}.png`) });
  const openRun = async () => {
    await page.goto(`${frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
    const workspaceRow = page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
    await workspaceRow.waitFor({ timeout: 180_000 });
    if (await workspaceRow.getAttribute('aria-expanded') !== 'true') await workspaceRow.locator('button').first().click();
    const agentRow = page.locator('[data-test="workspace-agent-row"]', { hasText: 'Note Keeper' }).first();
    await agentRow.waitFor({ timeout: 60_000 });
    if (await agentRow.getAttribute('aria-expanded') !== 'true') await agentRow.click();
    const runRow = page.locator(`[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`).first();
    await runRow.waitFor({ timeout: 60_000 });
    await runRow.click();
    await page.locator(`${surface} textarea`).first().waitFor({ timeout: 60_000 });
    await sleep(1_000);
  };
  const send = async (text) => {
    await page.locator(`${surface} textarea`).first().fill(text);
    const button = page.locator(`${surface} button[aria-label="Send message"]`).first();
    if (!await button.click({ timeout: 10_000 }).then(() => true, () => false)) {
      say(`no Send button to press for "${text}" (status ${await status()}); pressing Enter in the composer`);
      await page.locator(`${surface} textarea`).first().press('Enter');
    }
  };
  const settled = async () => { const now = await status(); return now && !/error|running|working|processing|thinking|initializ/i.test(now) ? now : null; };
  await openRun();

  await send('AFT:say#hello');
  check('1 the first message is answered', Boolean(await soon(async () => (await conversation()).includes('done hello'), 60_000)));
  check('1 status is at rest after it', Boolean(await soon(settled)), await status());

  await send('AFT:hold#lost');
  if (!await soon(() => model.holding.has('lost'), 60_000)) throw new Error('the model never got the second message');
  const memory = path.join(dataDir, 'memory', 'agents', runId);
  for (const relative of ['.', ...fs.readdirSync(memory, { recursive: true })]) {
    const dir = path.join(memory, String(relative));
    const stat = fs.statSync(dir);
    if (stat.isDirectory()) { lockedDirs.push([dir, stat.mode & 0o7777]); fs.chmodSync(dir, 0o555); }
  }
  let refused = null;
  try { fs.writeFileSync(path.join(memory, 'ab97-probe'), 'x'); } catch (error) { refused = error.code; }
  if (!['EACCES', 'EPERM'].includes(refused)) throw new Error(`the memory folder is still writable: ${refused}`);
  say(`memory folder made unwritable (${lockedDirs.length} folders; a write gives ${refused}); releasing the model's answer`);
  model.holding.get('lost')();
  await soon(async () => (await cards()).length > 0, 30_000);
  await soon(async () => /error/i.test(await status() ?? ''), 10_000);
  await sleep(1_500);
  const atFailure = { status: await status(), cards: await cards() };
  say(`after the failed turn: ${JSON.stringify(atFailure)}`);
  await shot('2-failed');
  check('2 the conversation shows one failed turn', atFailure.cards.length === 1, atFailure.cards);
  check('2 the failed turn names the reason', /EACCES|EPERM|permission denied/i.test(JSON.stringify(atFailure.cards)), atFailure.cards);
  check('2 the status is Error (not working)', /error/i.test(atFailure.status ?? ''), atFailure.status);

  restoreMemory();
  say('memory folder writable again');
  await send('AFT:say#after');
  const answered = await soon(async () => (await conversation()).includes('done after'), 45_000);
  await sleep(1_500);
  check('3 the next message reaches the model', model.requests.some((each) => each.id === 'after'), model.requests.map((each) => each.id));
  check('3 the next message is answered', Boolean(answered), (await conversation()).slice(-300));
  check('3 status is at rest, no error left', Boolean(await soon(settled, 20_000)), await status());
  check('3 still one failed turn shown', (await cards()).length === 1, await cards());
  await shot('3-after');

  await openRun();
  say(`after a reload of the page (recorded, not asserted): ${JSON.stringify({ status: await status(), cards: (await cards()).length, hasReply: (await conversation()).includes('done after') })}`);
  say(`page errors: ${JSON.stringify(pageErrors).slice(0, 600)}`);
} catch (error) {
  say(`ERROR ${error.stack ?? error}`);
  failed.push('script error');
} finally {
  await cleanUp();
  say('browser, static web server, node and scripted model stopped; scratch removed');
}
say(failed.length ? `RESULT FAIL (${failed.length}): ${failed.join(' | ')}` : 'RESULT PASS');
process.exit(failed.length ? 1 : 0);
