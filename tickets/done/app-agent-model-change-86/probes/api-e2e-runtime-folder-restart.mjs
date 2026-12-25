#!/usr/bin/env node
// TICKET PROBE (autobyteus-86, API/E2E, API-10): is what Configure's sentence says true when more than the model changes?
// "New conversations start with the model and folder set here. Conversations you already have keep theirs. If a chat shows
// its model at the top, you can change it there."
// Real built node + Nuxt dev web app + Chrome; the fixture application (build-package.mjs) with a page that mounts the
// SDK's ready-made chat on its one conversation (as probes/configure-existing-conversation.mjs does). Two runtimes, no
// account and no outside request: the scripted Antigravity CLI (runtime A) and the AutoByteus runtime over a stand-in
// OpenAI-compatible endpoint in LMSTUDIO_HOSTS (runtime B).
//   R1 a message on A, in the default folder
//   R2 Configure: runtime B and a custom folder, Save
//   R3 the same conversation: still A, still the default folder
//   R4 the node stopped and started again (as quitting and reopening AutoByteus): the same conversation, still A and folder
//   R5 a new conversation: B, in the custom folder
//   R6 the chat header's picker: switch the old conversation to B; it runs on B, keeps its folder; Configure unchanged
// Ground truth: each run's run_metadata.json, the CLI's launch arguments and the stand-in's requests.
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web'), serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const A = 'gemini-3.8-flash-low';
const SENTENCE = 'New conversations start with the model and folder set here. Conversations you already have keep theirs. If a chat shows its model at the top, you can change it there.';
const evidence = { startedAt: new Date().toISOString(), cases: {}, checks: [], browserErrors: [], error: null };
const check = (name, ok, found) => { evidence.checks.push({ name, result: ok ? 'Pass' : 'Fail', ...(ok ? {} : { found }) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (label, fn, ms = 60000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(150); } throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`); };
const choosePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const exited = c => c.exitCode !== null || c.signalCode !== null;
const start = (cmd, args, cwd, env, log) => { const out = createWriteStream(log, { flags: 'a' }); const c = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.pipe(out); c.stderr.pipe(out); return c; };
const stop = async c => { if (!c || exited(c)) return 'stopped'; try { process.kill(-c.pid, 'SIGTERM'); } catch {} for (let i = 0; i < 150 && !exited(c); i += 1) await sleep(100); if (!exited(c)) { try { process.kill(-c.pid, 'SIGKILL'); } catch {} await sleep(1000); } return exited(c) ? 'stopped' : `STILL RUNNING ${c.pid}`; };

/** Runtime B: a stand-in for LM Studio. The model list on GET, a streamed chat completion on POST, after 700 ms. */
const standIn = { requests: [] };
const standInServer = http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: [{ key: 'second-runtime-model', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    return;
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  const content = m => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content ?? null));
  standIn.requests.push({ model: body.model, lastUser: content((body.messages ?? []).filter(m => m.role === 'user').at(-1) ?? { content: '' }),
    system: (body.messages ?? []).filter(m => m.role === 'system').map(content).join('\n') });
  const chunk = (delta, finish) => ({ id: `standin-${standIn.requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  await sleep(700);
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: `Reply from the second runtime ${standIn.requests.length}.` }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
});

const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
startApplication({ rootElement: document.getElementById("app"), onBootstrapped: async ({ rootElement, applicationClient }) => {
  rootElement.innerHTML = '<h1 style="font:600 20px system-ui;padding:24px">Garden notes</h1>';
  const { bindingId } = await applicationClient.backend.query("theConversation", {});
  mountAgentChat({ client: applicationClient, agentName: "Helper", conversation: { address: { bindingId, memberAddress: null } } });
  document.body.dataset.ready = "1";
} });`;
const ENTRY = `
import base from "./one-conversation-base.mjs";
export default { ...base, queries: { ...base.queries, theConversation: async (_input, context) => {
  const [own] = (await context.agentExecution.list()).filter((b) => b.launchRequestId.startsWith("only-") && b.status !== "ORPHANED");
  if (own) return { bindingId: own.bindingId };
  return base.queries.launchProbeAgentRun({ launchRequestId: "only-" + Date.now(), deferInput: true }, context);
} } };`;
// A scripted turn that ends at once can finish before "input accepted" reaches the page: write its result a little later.
const PACE = `const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) => { if (!String(chunk).includes('"event":"result"')) return write(chunk, ...rest); setTimeout(() => write(chunk, ...rest), 700); return true; };`;

let owned, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab86r-')));
  const data = path.join(owned, 'server-data');
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(data, f), { recursive: true });
  const customFolder = path.join(owned, 'seed-catalogue');
  await fs.mkdir(customFolder);
  const argvLog = path.join(owned, 'argv.jsonl');
  const cli = path.join(owned, 'agy.mjs');
  await fs.writeFile(cli, `#!/usr/bin/env node\n${PACE}\nawait import(${JSON.stringify(path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'))});\n`, { mode: 0o755 });
  await new Promise(resolve => standInServer.listen(0, '127.0.0.1', resolve));
  const standInOrigin = `http://127.0.0.1:${standInServer.address().port}`;
  const [bp, fp] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${bp}`, frontendUrl = `http://127.0.0.1:${fp}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const pkg = buildConfigurationProbePackage({ destination: path.join(owned, 'package'), agent: true });
  const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
  await fs.writeFile(pkg.manifestPath, JSON.stringify({ ...manifest, name: 'Garden Notes' }, null, 2));
  const distDir = path.join(pkg.applicationRoot, 'backend/dist');
  await fs.rename(path.join(distDir, 'entry.mjs'), path.join(distDir, 'one-conversation-base.mjs'));
  await fs.writeFile(path.join(distDir, 'entry.mjs'), ENTRY);
  await fs.writeFile(path.join(owned, 'page.mjs'), PAGE);
  await esbuild.build({ entryPoints: [path.join(owned, 'page.mjs')], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui/app.js'), tsconfigRaw: {}, logLevel: 'error',
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')], alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/src') } });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui/index.html'), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>');

  const startNode = async () => {
    backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(bp), '--data-dir', data], serverDir,
      withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'),
        ANTIGRAVITY_CLI_COMMAND: cli, RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_ARGV_LOG: argvLog, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: standInOrigin }), path.join(outputDir, 'backend.log'));
    await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
  };
  await startNode();
  const graphql = async (query, variables) => { const b = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data; };
  const rest = async (method, route, body) => (await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), ...(body ? { body: JSON.stringify(body) } : {}) })).json();
  const listNative = async () => {
    await graphql('mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}', { p: 'LMSTUDIO', r: 'autobyteus' });
    return (await graphql('query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}', { r: 'autobyteus' })).providerModelCatalogSnapshots.flatMap(x => x.llmModels.map(m => m.modelIdentifier));
  };
  const B = (await listNative()).find(id => id.startsWith('second-runtime-model'));
  if (!B) throw new Error('the stand-in model is not listed');
  evidence.models = { A: `antigravity_cli ${A}`, B: `autobyteus ${B}` };

  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id } }')).listApplications[0].id, encoded = encodeURIComponent(applicationId);
  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(fp)], webDir, { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL, AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return (await fetch(`${frontendUrl}/applications`)).ok; }, 300000);
  browser = await chromium.launch({ headless: true, executablePath: arg('browser-executable', '/usr/bin/google-chrome'), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('pageerror', e => evidence.browserErrors.push(e.message));
  for (const r of ['/applications', '/workspace', `/applications/${encoded}`]) { await page.goto(`${frontendUrl}${r}`, { waitUntil: 'networkidle', timeout: 120000 }).catch(() => undefined); await sleep(1500); }

  const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const launches = async () => (await fs.readFile(argvLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(l => { const { argv } = JSON.parse(l); const of = name => argv[argv.indexOf(name) + 1]; return { model: of('--model'), folder: of('--add-dir') }; });
  const runsDir = path.join(data, 'memory', 'agents');
  /** Every agent run's own record on the node. */
  const runs = async () => {
    const found = {};
    for (const id of await fs.readdir(runsDir).catch(() => [])) {
      const record = JSON.parse(await fs.readFile(path.join(runsDir, id, 'run_metadata.json'), 'utf8').catch(() => 'null'));
      if (record) found[id] = { runtimeKind: record.runtimeKind, model: record.llmModelIdentifier, folder: record.workspaceRootPath };
    }
    return found;
  };
  const askedStandIn = text => standIn.requests.filter(r => r.lastUser.includes(text));
  let frame; const chat = id => frame.locator(`[data-testid="${id}"]`);
  const enter = async () => {
    await page.goto(`${frontendUrl}/applications/${encoded}`, { waitUntil: 'domcontentloaded' });
    await waitFor('enter', async () => { const b = page.getByRole('button', { name: 'Enter', exact: true }); if (await b.isVisible() && await b.isEnabled()) await b.click(); frame = page.frames().find(f => f.url().includes('/application-pages/')); return frame && frame.evaluate(() => document.body.dataset.ready === '1'); }, 120000);
    await chat('agent-chat-launcher').click(); await chat('agent-chat-input').waitFor();
  };
  const header = async () => (await chat('agent-chat-model').innerText()).replace(/\s+/g, ' ');
  const transcript = async () => (await frame.locator('body').innerText()).replace(/\s+/g, ' ');
  /**
   * Sends in the chat and waits until this turn's own reply shows and the turn is over. `reply` null: the scripted CLI
   * echoes the message (ECHO_INPUT), so the text then shows twice; otherwise one more `reply` than before the send. A
   * stored history that loads late cannot satisfy the first, and the second is used only on a chat already loaded.
   */
  const say = async (text, reply = null) => {
    const count = async wanted => (await transcript()).split(wanted).length - 1;
    const before = reply ? await count(reply) : 0;
    await chat('agent-chat-input').fill(text); await chat('agent-chat-input').press('Enter'); await sleep(2000);
    await waitFor(`a reply to "${text}"`, async () => (reply ? (await count(reply)) > before : (await count(text)) >= 2), 90000);
    await waitFor('the turn ended', async () => { const c = await chat('agent-chat-model').getAttribute('class'); return c && !c.includes('static'); }, 60000);
  };
  const REPLY_B = 'Reply from the second runtime';
  const slot = () => page.locator('[data-testid="application-launch-setup-slot"]').last();
  const configure = async () => { await page.locator('[data-testid="application-controls-menu-button-row"]').first().click(); await page.locator('[data-testid="application-controls-configure"]').click(); await page.locator('[data-testid="application-launch-setup-panel"]').waitFor(); await waitFor('agent card', () => page.locator('[data-testid="application-agents-section"]').isVisible()); await sleep(800); };
  const saved = async () => (await rest('GET', `/applications/${encoded}/execution-resource-configurations`)).slots.find(s => s.slot.slotKey === 'probeAgent')?.savedOverride?.launchOverride ?? null;

  // R1
  await enter();
  await say('First question. ECHO_INPUT');
  const [oldRun] = Object.keys(await runs());
  const first = (await runs())[oldRun];
  evidence.cases.R1 = { run: first, header: await header(), launches: await launches(), standInRequests: standIn.requests.length };
  await shot('R1-first-message');
  check('R1 the first message runs on runtime A in the default folder', first.runtimeKind === 'antigravity_cli' && first.model === A && first.folder !== customFolder && evidence.cases.R1.launches.length === 1 && evidence.cases.R1.launches[0].folder === first.folder, evidence.cases.R1);

  // R2
  await configure();
  await slot().locator('[data-test="chat-model-trigger"]').first().click();
  await page.locator('[data-test="chat-model-menu"]').first().waitFor(); await sleep(500);
  await page.locator('[data-test="chat-runtime-autobyteus"]').first().click({ timeout: 15000 });
  await page.locator(`[data-test="chat-model-option-${B}"]`).first().click({ timeout: 15000 }); await sleep(800);
  await slot().locator('[data-testid="application-folder-custom-tab"]').click();
  await slot().locator('[data-testid="application-folder-custom-path"]').fill(customFolder); await sleep(500);
  const sentenceWithChange = await page.locator('[data-testid="application-new-conversations-note"]').allInnerTexts();
  await shot('R2-before-save');
  await page.locator('[data-testid^="application-launch-setup-save-probeAgent"]').click(); await waitFor('saved', async () => (await slot().innerText()).includes('Saved.'));
  await shot('R2-after-save');
  evidence.cases.R2 = { saved: await saved(), sentence: sentenceWithChange, sentenceAfterSave: await page.locator('[data-testid="application-new-conversations-note"]').allInnerTexts() };
  check('R2 Configure holds runtime B and the custom folder, with the sentence shown once', evidence.cases.R2.saved?.runtimeKind === 'autobyteus' && evidence.cases.R2.saved?.llmModelIdentifier === B && evidence.cases.R2.saved?.workspaceRootPath === customFolder
    && [evidence.cases.R2.sentence, evidence.cases.R2.sentenceAfterSave].every(found => found.length === 1 && found[0].replace(/\s+/g, ' ') === SENTENCE), evidence.cases.R2);
  await page.keyboard.press('Escape'); await sleep(800);

  // R3
  await say('Second question, after Configure. ECHO_INPUT');
  evidence.cases.R3 = { run: (await runs())[oldRun], runs: Object.keys(await runs()).length, header: await header(), launches: await launches(), standInRequests: standIn.requests.length };
  await shot('R3-same-conversation');
  check('R3 the existing conversation keeps runtime A, its model and its folder', JSON.stringify(evidence.cases.R3.run) === JSON.stringify(first) && evidence.cases.R3.runs === 1 && evidence.cases.R3.standInRequests === 0 && evidence.cases.R3.header.includes('Gemini test'), evidence.cases.R3);

  // R4
  const launchesBefore = (await launches()).length;
  evidence.cases.R4 = { nodeStopped: await stop(backend) };
  await startNode();
  await listNative();
  await enter();
  evidence.cases.R4.headerOnReopen = await header();
  await waitFor('the stored conversation', async () => (await transcript()).includes('Second question, after Configure.'), 60000);
  await say('Third question, after restarting. ECHO_INPUT');
  Object.assign(evidence.cases.R4, { run: (await runs())[oldRun], runs: Object.keys(await runs()).length, header: await header(), launchesSinceRestart: (await launches()).slice(launchesBefore), standInRequests: standIn.requests.length });
  await shot('R4-after-restart');
  check('R4 after a restart the same conversation runs on runtime A, its model, in its folder', JSON.stringify(evidence.cases.R4.run) === JSON.stringify(first) && evidence.cases.R4.runs === 1 && evidence.cases.R4.standInRequests === 0
    && evidence.cases.R4.launchesSinceRestart.length === 1 && evidence.cases.R4.launchesSinceRestart[0].model === A && evidence.cases.R4.launchesSinceRestart[0].folder === first.folder && evidence.cases.R4.header.includes('Gemini test'), evidence.cases.R4);

  // R5
  const pagePath = (await rest('GET', `/applications/${encoded}/page`)).pagePath;
  await fetch(`${backendUrl}/rest${pagePath}/backend/queries/launchProbeAgentRun`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ input: { launchRequestId: 'new-1', text: 'A new conversation.' } }) });
  await waitFor('the new conversation asked runtime B', () => askedStandIn('A new conversation.').length > 0, 90000);
  const afterNew = await runs();
  const newRun = Object.keys(afterNew).find(id => id !== oldRun);
  evidence.cases.R5 = { run: afterNew[newRun], runs: Object.keys(afterNew).length, asked: askedStandIn('A new conversation.').map(r => ({ model: r.model, systemNamesCustomFolder: r.system.includes(customFolder) })) };
  check('R5 a new conversation starts on runtime B, its model, in the folder set in Configure', evidence.cases.R5.run?.runtimeKind === 'autobyteus' && evidence.cases.R5.run.model === B && evidence.cases.R5.run.folder === customFolder
    && evidence.cases.R5.runs === 2 && evidence.cases.R5.asked.length === 1, evidence.cases.R5);

  // R6
  await enter();
  evidence.cases.R6 = { headerBefore: await header() };
  await chat('agent-chat-model').click();
  await chat('agent-chat-picker-model').waitFor({ timeout: 60000 }); await chat('agent-chat-picker-model').click();
  await chat('agent-chat-picker-models').locator('[data-focus-key*=":option:autobyteus:"]').first().click();
  await shot('R6-picker');
  await chat('agent-chat-picker-submit').click(); await waitFor('switched', async () => (await header()).includes('AutoByteus'), 90000);
  evidence.cases.R6.headerAfterSwitch = await header();
  await waitFor('the stored conversation', async () => (await transcript()).includes('Third question, after restarting.'), 60000);
  await say('Fourth question, after the switch in the chat.', REPLY_B);
  Object.assign(evidence.cases.R6, { run: (await runs())[oldRun], runs: Object.keys(await runs()).length, header: await header(), savedInConfigure: await saved(),
    asked: askedStandIn('Fourth question').map(r => ({ model: r.model, systemNamesItsOwnFolder: r.system.includes(first.folder), systemNamesCustomFolder: r.system.includes(customFolder) })),
    earlierMessagesStillShown: (await transcript()).includes('Third question, after restarting.') });
  await shot('R6-after-switch');
  check('R6 switched in its chat, the old conversation runs on runtime B and keeps its folder; Configure is unchanged', evidence.cases.R6.run.runtimeKind === 'autobyteus' && evidence.cases.R6.run.model === B && evidence.cases.R6.run.folder === first.folder
    && evidence.cases.R6.runs === 2 && evidence.cases.R6.asked.length === 1 && !evidence.cases.R6.asked[0].systemNamesCustomFolder && evidence.cases.R6.earlierMessagesStillShown
    && evidence.cases.R6.savedInConfigure?.workspaceRootPath === customFolder && evidence.cases.R6.savedInConfigure?.llmModelIdentifier === B, evidence.cases.R6);
} catch (e) { evidence.error = e.stack; console.error(e); for (const p of browser?.contexts().flatMap(c => c.pages()) ?? []) await p.screenshot({ path: path.join(outputDir, 'error.png') }).catch(() => undefined); }
finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup = { frontend: await stop(frontend), backend: await stop(backend) };
  standInServer.closeAllConnections(); standInServer.close();
  let text = redactCredentials(JSON.stringify(evidence, null, 1));
  if (owned) { text = text.split(owned).join('<test-data>'); await fs.rm(owned, { recursive: true, force: true }); }
  await fs.writeFile(path.join(outputDir, 'result.json'), text.split(os.homedir()).join('~'));
  const failed = evidence.checks.filter(entry => entry.result === 'Fail');
  console.log(`checks: ${evidence.checks.length - failed.length} passed, ${failed.length} failed${failed.length ? `: ${failed.map(entry => entry.name).join('; ')}` : ''}`);
  if (failed.length || evidence.error) process.exitCode = 1;
}
