#!/usr/bin/env node
// TICKET PROBE (autobyteus-98, API/E2E: API-20 to API-29): Configure switches the conversations of an application, seen
// in the real web app. A test-owned built node, the Nuxt dev web app, Chrome, and the configuration fixture application
// with a page that mounts the SDK's ready-made chat on one conversation. Two runtimes, no account and no outside request:
// A = the scripted Antigravity CLI (two models), B = AutoByteus over a stand-in OpenAI-compatible endpoint.
// Adapted from the autobyteus-86 ticket probes. Invented content only.
// Round 2, each run only when named in --cases:
//   --sdk=<folder with node_modules of the released SDK> --cases=API-45   the page is bundled with the published package
//   --cases=API-46                                                        run with the base server swapped into dist
//   --update --cases=API-47,API-48                                        two package versions; the update goes through the page
// Run (server built first), from the repository root:
//   env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<folder> [--cases=API-20,…] [--keep]
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const webDir = path.join(root, 'autobyteus-web'), serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const wanted = arg('cases', '');
const sdkDir = arg('sdk', '');
const updateMode = process.argv.includes('--update');
const A = 'gemini-3.8-flash-low', C = 'second-test-model';
const evidence = { startedAt: new Date().toISOString(), commit: arg('commit', ''), steps: {}, checks: [], browserErrors: [], error: null };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (label, fn, ms = 60000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(200); } throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`); };
const choosePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const exited = c => c.exitCode !== null || c.signalCode !== null;
const start = (cmd, args, cwd, env, log) => { const out = createWriteStream(log, { flags: 'a' }); const c = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.pipe(out); c.stderr.pipe(out); return c; };
const stop = async c => { if (!c || exited(c)) return 'stopped'; try { process.kill(-c.pid, 'SIGTERM'); } catch {} for (let i = 0; i < 150 && !exited(c); i += 1) await sleep(100); if (!exited(c)) { try { process.kill(-c.pid, 'SIGKILL'); } catch {} await sleep(1000); } return exited(c) ? 'stopped' : `STILL RUNNING ${c.pid}`; };

// --- Runtime B: a stand-in for LM Studio. "SLOW<n>" answers after n s; "FAIL_TURN" answers HTTP 400.
const standIn = { requests: [] };
const textOf = content => typeof content === 'string' ? content : Array.isArray(content) ? content.map(p => p?.text ?? '').join('\n') : JSON.stringify(content ?? null);
const standInServer = http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: [{ key: 'second-runtime-model', max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
    return;
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  const messages = body.messages ?? [];
  const lastUser = textOf(messages.filter(m => m.role === 'user').at(-1)?.content ?? '');
  const marker = [...lastUser.matchAll(/\bQ\d+[a-z]?\b/g)].at(-1)?.[0] ?? '?';
  standIn.requests.push({ at: Date.now(), model: body.model, marker, lastUser, all: messages.map(m => textOf(m.content)).join('\n') });
  if (lastUser.includes('FAIL_TURN')) { res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: { message: 'The stand-in refuses this turn.', type: 'invalid_request_error' } })); return; }
  const slow = /SLOW(\d+)/.exec(lastUser);
  await sleep(slow ? Number(slow[1]) * 1000 : 700);
  const chunk = (delta, finish) => ({ id: `standin-${standIn.requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: `Answer from runtime B to ${marker}.` }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
});

const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
startApplication({ rootElement: document.getElementById("app"), onBootstrapped: async ({ rootElement, applicationClient }) => {
  rootElement.innerHTML = '<h1 style="font:600 20px system-ui;padding:24px">Garden notes</h1>';
  const { bindingId, memberAddress } = await applicationClient.backend.query("theConversation", {});
  mountAgentChat({ client: applicationClient, agentName: "Helper", conversation: { address: { bindingId, memberAddress: memberAddress ?? null } } });
  document.body.dataset.ready = "1";
} });`;
// The fixture backend, plus: the page's one conversation, what the backend was told about runs, and an idle wait.
const ENTRY = `
import base from "./one-conversation-base.mjs";
const told = [];
let shows = "agent";
let shownMember = "/probe";
const tell = (family) => async (envelope) => { told.push({ family, bindingId: envelope.event.binding?.bindingId ?? null }); };
export default { ...base,
  eventHandlers: { runStarted: tell("RUN_STARTED"), runFailed: tell("RUN_FAILED"), runTerminated: tell("RUN_TERMINATED"), runOrphaned: tell("RUN_ORPHANED") },
  queries: { ...base.queries,
    showTheTeam: async (input) => { shows = "team"; shownMember = input?.member ?? "/probe"; return { shows }; },
    reopen: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }),
    sayProbe: async (input, context) => { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; },
    theConversation: async (_input, context) => {
      if (shows === "team") {
        const [team] = (await context.agentExecution.list()).filter((b) => b.launchRequestId.startsWith("team-") && b.status !== "ORPHANED");
        return { bindingId: team.bindingId, memberAddress: shownMember };
      }
      const [own] = (await context.agentExecution.list()).filter((b) => b.launchRequestId.startsWith("only-") && b.status !== "ORPHANED");
      if (own) return { bindingId: own.bindingId };
      return base.queries.launchProbeAgentRun({ launchRequestId: "only-" + Date.now(), deferInput: true }, context);
    },
    told: async () => ({ told }),
    bindings: async (_input, context) => ({ bindings: (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, launchRequestId: b.launchRequestId, status: b.status, agentRunId: b.runtime?.agentRunId ?? null })) }),
  } };`;
// A scripted turn that ends at once can finish before "input accepted" reaches the page: write its result a little later.
// A conversation whose folder is named `no-start` cannot get a new scripted run (the case of a runtime that fails to start).
const cliScript = fake => `#!/usr/bin/env node
import fs from 'node:fs';
const flag = process.env.PROBE_NO_START_FILE;
if (flag && fs.existsSync(flag) && !['models', '--version', 'login', '-p'].includes(process.argv[2]) && process.argv.join(' ').includes('no-start')) {
  process.stdout.write(JSON.stringify({ event: 'result', result: { status: 'ERROR', error: 'the scripted program could not start in this folder' } }) + '\\n');
  process.exit(1);
}
const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) => { if (!String(chunk).includes('"event":"result"')) return write(chunk, ...rest); setTimeout(() => write(chunk, ...rest), 700); return true; };
await import(${JSON.stringify(fake)});
`;

let owned, backend, frontend, browser, currentPage;
await fs.mkdir(outputDir, { recursive: true });
const save = async () => {
  let text = redactCredentials(JSON.stringify(evidence, null, 1));
  if (owned) text = text.split(owned).join('<test-data>');
  await fs.writeFile(path.join(outputDir, 'result.json'), text.split(os.homedir()).join('~'));
};
const check = async (caseId, name, ok, found) => {
  evidence.checks.push({ case: caseId, name, result: ok ? 'Pass' : 'Fail', found });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${caseId} ${name}${ok ? '' : ` :: ${JSON.stringify(found)?.slice(0, 700)}`}`);
  await save();
};
try {
  owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab98b-')));
  const data = path.join(owned, 'server-data');
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(data, f), { recursive: true });
  const folderDir = async name => { const d = path.join(owned, name); await fs.mkdir(d, { recursive: true }); return d; };
  const argvLog = path.join(owned, 'argv.jsonl'), noStartFlag = path.join(owned, 'no-start.flag');
  const cli = path.join(owned, 'agy.mjs');
  await fs.writeFile(cli, cliScript(path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs')), { mode: 0o755 });
  // Errors the node prints keep their inner causes (an AggregateError is cut off at Node's default depth).
  const depth = path.join(owned, 'inspect-depth.mjs');
  await fs.writeFile(depth, "import util from 'node:util';\nutil.inspect.defaultOptions.depth = 8;\n");
  await new Promise(resolve => standInServer.listen(0, '127.0.0.1', resolve));
  const standInOrigin = `http://127.0.0.1:${standInServer.address().port}`;
  const [bp, fp] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${bp}`, frontendUrl = `http://127.0.0.1:${fp}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const sdkSource = sdkDir ? path.join(path.resolve(sdkDir), 'node_modules/@autobyteus/application-frontend-sdk/dist') : path.join(root, 'autobyteus-application-frontend-sdk/src');
  const buildApp = async (destination, members) => {
  const pkg = buildConfigurationProbePackage({ destination, agent: true });
  const teamRoot = path.join(pkg.applicationRoot, 'agent-teams', 'probe-team');
  const teamConfig = JSON.parse(await fs.readFile(path.join(teamRoot, 'team-config.json'), 'utf8'));
  for (const [member, agent] of members) {
    teamConfig.members.push({ memberName: member, ref: agent, refScope: 'team_local' });
    const agentDir = path.join(teamRoot, 'agents', agent);
    await fs.cp(path.join(teamRoot, 'agents', 'probe'), agentDir, { recursive: true });
    const definition = path.join(agentDir, 'agent.md');
    await fs.writeFile(definition, (await fs.readFile(definition, 'utf8')).replace(/^name: .*$/m, `name: ${agent} agent`));
    // An agent that joins at an update gets a default of its own (model C), so that "on its own default", "on the Save"
    // (A) and "on the conversation's first launch" (B) are three different models.
    if (agent !== 'helper') {
      const config = path.join(agentDir, 'agent-config.json');
      await fs.writeFile(config, JSON.stringify({ ...JSON.parse(await fs.readFile(config, 'utf8')), defaultLaunchConfig: { runtimeKind: 'antigravity_cli', llmModelIdentifier: C } }, null, 2));
    }
  }
  if (members.length) await fs.writeFile(path.join(teamRoot, 'team-config.json'), JSON.stringify(teamConfig, null, 2));
  const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
  await fs.writeFile(pkg.manifestPath, JSON.stringify({ ...manifest, name: 'Garden Notes' }, null, 2));
  const bundlePath = path.join(pkg.applicationRoot, 'backend/bundle.json');
  const bundle = JSON.parse(await fs.readFile(bundlePath, 'utf8'));
  bundle.supportedExposures.eventHandlers = true;
  await fs.writeFile(bundlePath, JSON.stringify(bundle, null, 2));
  const distDir = path.join(pkg.applicationRoot, 'backend/dist');
  await fs.rename(path.join(distDir, 'entry.mjs'), path.join(distDir, 'one-conversation-base.mjs'));
  await fs.writeFile(path.join(distDir, 'entry.mjs'), ENTRY);
  await fs.writeFile(path.join(owned, 'page.mjs'), PAGE);
  await esbuild.build({ entryPoints: [path.join(owned, 'page.mjs')], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui/app.js'), tsconfigRaw: {}, logLevel: 'error',
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')], alias: { '@autobyteus/application-frontend-sdk': sdkSource } });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui/index.html'), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>');
  const built = await fs.readFile(path.join(pkg.applicationRoot, 'ui/app.js'), 'utf8');
  evidence.sdk = { bundledFrom: sdkDir ? 'the published npm package' : 'the worktree source', version: JSON.parse(await fs.readFile(path.join(sdkSource, '..', 'package.json'), 'utf8')).version, followsAfterPick: built.includes('followSwitched') };
  return pkg;
  };
  const versions = {};
  let pkg;
  if (updateMode) {
    const tar = createRequire(path.join(serverDir, 'package.json'))('tar');
    for (const [name, members] of [['before', [['helper', 'helper']]], ['after', [['helper', 'newcomer'], ['checker', 'checker']]]]) {
      const version = await buildApp(path.join(owned, name), members);
      versions[name] = path.join(owned, `garden-notes-${name}.tar.gz`);
      await tar.create({ file: versions[name], gzip: true, cwd: version.packageRoot, portable: true }, ['applications']);
    }
  } else {
    pkg = await buildApp(path.join(owned, 'package'), []);
  }

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(bp), '--data-dir', data], serverDir,
    withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'),
      ANTIGRAVITY_CLI_COMMAND: cli, RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_ARGV_LOG: argvLog, AGY_FAKE_EXTRA_MODELS: C, PROBE_NO_START_FILE: noStartFlag,
      OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: standInOrigin, AUTOBYTEUS_SHOW_APPLICATION_RUNS: 'true', NODE_OPTIONS: `--import ${pathToFileURL(depth).href}` }), path.join(outputDir, 'backend.log'));
  await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 420000);
  const graphql = async (query, variables) => { const b = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data; };
  const restRaw = async (method, route, body) => { const r = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  await graphql('mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}', { p: 'LMSTUDIO', r: 'autobyteus' });
  const B = (await graphql('query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}', { r: 'autobyteus' }))
    .providerModelCatalogSnapshots.flatMap(x => x.llmModels.map(m => m.modelIdentifier)).find(id => id.startsWith('second-runtime-model'));
  if (!B) throw new Error('the stand-in model is not listed');
  evidence.models = { A: `antigravity_cli ${A}`, C: `antigravity_cli ${C}`, B: `autobyteus ${B.replace(/@127\.0\.0\.1:\d+/, '@<stand-in>')}` };
  const install = (source, replace = false) => graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source, ...(updateMode ? { acceptUncheckedFile: true, replace } : {}) } });
  await install(updateMode ? versions.before : pkg.packageRoot);
  const applicationId = (await graphql('{ listApplications { id } }')).listApplications[0].id, encoded = encodeURIComponent(applicationId);
  if ((await restRaw('POST', `/applications/${encoded}/backend/ensure-ready`)).status !== 200) throw new Error('ensure-ready failed');
  const pagePath = async () => (await restRaw('GET', `/applications/${encoded}/page`)).body.pagePath;
  const q = async (name, input) => { const r = await restRaw('POST', `${await pagePath()}/backend/queries/${name}`, { input }); if (r.status !== 200) throw new Error(`${name}: ${r.status} ${JSON.stringify(r.body)}`); return r.body.result; };

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(fp)], webDir, { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL, AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return (await fetch(`${frontendUrl}/applications`)).ok; }, 600000);
  browser = await chromium.launch({ headless: true, executablePath: arg('browser-executable', '/usr/bin/google-chrome'), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const newPage = async (locale = 'en') => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: locale === 'en' ? 'en-US' : 'zh-CN', timezoneId: 'UTC' });
    await attachToBrowserContext(context);
    await context.addInitScript(mode => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', mode); }, locale);
    const p = await context.newPage();
    p.on('pageerror', e => evidence.browserErrors.push(e.message));
    // The application page's sockets: when each opened and closed. Never the address (it carries the page's grant).
    p.on('websocket', ws => {
      if (!ws.url().includes('/application-pages/')) return;
      const socket = (evidence.sockets ??= []).length + 1;
      const entry = { socket, opened: new Date().toISOString().slice(11, 23), closed: null };
      evidence.sockets.push(entry);
      ws.on('close', () => { entry.closed = new Date().toISOString().slice(11, 23); });
    });
    return p;
  };
  const page = await newPage();
  currentPage = page;
  for (const r of ['/applications', '/workspace', `/applications/${encoded}`]) { await page.goto(`${frontendUrl}${r}`, { waitUntil: 'networkidle', timeout: 180000 }).catch(() => undefined); await sleep(1500); }

  // --- what the node stores and what the programs were started with ---
  const runsDir = path.join(data, 'memory', 'agents');
  const runs = async () => {
    const found = {};
    for (const id of await fs.readdir(runsDir).catch(() => [])) {
      const record = JSON.parse(await fs.readFile(path.join(runsDir, id, 'run_metadata.json'), 'utf8').catch(() => 'null'));
      if (record) found[id] = { runtimeKind: record.runtimeKind, model: record.llmModelIdentifier === B ? 'B' : record.llmModelIdentifier === A ? 'A' : record.llmModelIdentifier === C ? 'C' : record.llmModelIdentifier, folder: path.basename(record.workspaceRootPath ?? '') };
    }
    return found;
  };
  const launches = async () => (await fs.readFile(argvLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(l => { const { argv } = JSON.parse(l); const of = name => argv[argv.indexOf(name) + 1]; return { model: of('--model'), folder: path.basename(of('--add-dir') ?? '') }; });
  const told = async () => (await q('told', {})).told;
  const askedB = marker => standIn.requests.filter(r => r.marker === marker);
  const saved = async () => (await restRaw('GET', `/applications/${encoded}/execution-resource-configurations`)).body.slots.find(s => s.slot.slotKey === 'probeAgent')?.savedOverride?.launchOverride ?? null;

  // --- the page ---
  let frame; const chat = id => frame.locator(`[data-testid="${id}"]`);
  const enter = async (p = page) => {
    await p.goto(`${frontendUrl}/applications/${encoded}`, { waitUntil: 'domcontentloaded' });
    await waitFor('enter', async () => { const b = p.getByRole('button', { name: /^(Enter|进入)$/ }); if (await b.isVisible() && await b.isEnabled()) await b.click(); frame = p.frames().find(f => f.url().includes('/application-pages/')); return frame && await frame.evaluate(() => document.body.dataset.ready === '1'); }, 180000);
    await chat('agent-chat-launcher').click(); await chat('agent-chat-input').waitFor();
  };
  const header = async () => (await chat('agent-chat-model').innerText()).replace(/\s+/g, ' ').trim();
  const transcript = async () => (await frame.locator('body').innerText()).replace(/\s+/g, ' ');
  const notices = async () => chat('agent-chat-notice').count();
  const HEADER = { A: /Gemini test/i, C: /Retiring test model|second-test-model/i, B: /second-runtime-model/i };
  const headerIs = (key, ms = 45000) => waitFor(`the header to name ${key}`, async () => HEADER[key].test(await header()), ms);
  const idle = () => waitFor('the chat to be at rest', async () => { const c = await chat('agent-chat-model').getAttribute('class'); return c && !c.includes('static'); }, 90000);
  const count = async text => (await transcript()).split(text).length - 1;
  /** Types in the chat. The scripted CLI (A, C) echoes an ECHO_INPUT message; the stand-in (B) answers by marker. */
  const type = async text => { await chat('agent-chat-input').fill(text); await chat('agent-chat-input').press('Enter'); };
  const sayA = async marker => { await type(`${marker} ECHO_INPUT`); await waitFor(`the answer to ${marker}`, async () => (await count(`${marker} ECHO_INPUT`)) >= 2, 90000); await idle(); };
  const sayB = async (marker, extra = '') => { await type(`${marker} ${extra}`.trim()); await waitFor(`the answer to ${marker}`, async () => (await count(`Answer from runtime B to ${marker}.`)) >= 1, 90000); await idle(); };

  const panel = () => page.locator('[data-testid="application-launch-setup-panel"]');
  const slot = () => page.locator('[data-testid="application-launch-setup-slot"]').last();
  const openConfigure = async () => {
    if (await panel().isVisible().catch(() => false)) return;
    await page.locator('[data-testid="application-controls-menu-button-row"]').first().click();
    await page.locator('[data-testid="application-controls-configure"]').click();
    await panel().waitFor();
    await waitFor('agent card', () => page.locator('[data-testid="application-agents-section"]').isVisible());
    await sleep(1000);
  };
  // By its close button: Escape reaches the drawer only while focus is inside it. The chat is looked at once it is gone.
  const drawer = () => page.locator('[data-testid="application-configure-panel"]');
  const closeConfigure = async () => {
    if (!(await drawer().isVisible().catch(() => false))) return;
    await drawer().getByRole('button', { name: /close|关闭/i }).first().click();
    await drawer().waitFor({ state: 'detached', timeout: 15000 });
    await sleep(300);
  };
  const runtimeOf = { A: 'antigravity_cli', C: 'antigravity_cli', B: 'autobyteus' };
  const modelId = { A, C, B };
  const choose = async key => {
    await slot().locator('[data-test="chat-model-trigger"]').first().click();
    await page.locator('[data-test="chat-model-menu"]').first().waitFor(); await sleep(400);
    await page.locator(`[data-test="chat-runtime-${runtimeOf[key]}"]`).first().click({ timeout: 30000 });
    await page.locator(`[data-test="chat-model-option-${modelId[key]}"]`).first().click({ timeout: 30000 }); await sleep(800);
  };
  const message = () => page.locator('[data-testid="application-launch-setup-message-probeAgent"]');
  const shownMessage = async () => (await message().count()) ? await message().innerText() : '';
  const pressSave = async () => {
    const before = await shownMessage();
    await page.locator('[data-testid="application-launch-setup-save-probeAgent"]').click();
    await waitFor('the Save message', async () => { const now = await message().innerText(); return now && (now !== before || !(await page.locator('[data-testid="application-launch-setup-save-probeAgent"]').isVisible())); }, 90000);
    await sleep(500);
    return (await message().innerText()).replace(/\s+/g, ' ').trim();
  };
  const messageColour = async () => (await message().getAttribute('class')).includes('amber') ? 'amber' : 'green';
  const saveModel = async (key, shot) => { await openConfigure(); await choose(key); const text = await pressSave(); if (shot) await page.screenshot({ path: path.join(outputDir, `${shot}.png`) }); await closeConfigure(); return text; };
  const reset = async () => {
    await openConfigure();
    const before = await shownMessage();
    await page.locator('[data-testid="application-launch-setup-package-reset-probeAgent"]').click();
    await waitFor('the Reset message', async () => { const now = await message().innerText(); return now && now !== before && /Defaults restored|已恢复/.test(now); }, 90000);
    await sleep(500);
    const text = (await message().innerText()).replace(/\s+/g, ' ').trim();
    await closeConfigure();
    return text;
  };
  const step = async (caseId, fn) => {
    if (wanted && !wanted.split(',').includes(caseId)) return;
    console.log(`--- ${caseId} ${new Date().toISOString().slice(11, 19)}`);
    const record = evidence.steps[caseId] = {};
    try { await fn(record); }
    catch (error) {
      record.error = String(error.stack ?? error).slice(0, 1500);
      await currentPage.screenshot({ path: path.join(outputDir, `${caseId}-error.png`) }).catch(() => undefined);
      record.chatAtError = frame ? (await transcript().catch(() => '')).slice(-900) : null;
      await check(caseId, 'the case ran to its end', false, record.error);
      await closeConfigure().catch(() => undefined);
    }
    await save();
  };

  // What the node itself says the conversation runs on (the chat's header is what the page shows of it).
  const serverModel = async bindingId => {
    const model = (await restRaw('GET', `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}?version=2`)).body.model;
    return JSON.parse(JSON.stringify(model ?? null).replace(/@127\.0\.0\.1:\d+/g, '@<stand-in>'));
  };
  const openSockets = () => (evidence.sockets ?? []).filter(entry => !entry.closed).length;
  /** Each case starts alone: Configure on the application's own choice, the conversation on `key`, a chat loaded after that. */
  const fresh = async key => {
    await fs.rm(noStartFlag, { force: true });
    await enter();
    if ((await saved()) !== null) await reset();
    if (key !== 'A') await saveModel(key);
    await waitFor(`the conversation on ${key}`, async () => (await runs())[oldRun].model === key, 90000);
    await enter();
    await headerIs(key); await idle();
  };

  await enter();
  const [only] = (await q('bindings', {})).bindings;
  const X = only.bindingId;
  await sayA('Q1');
  const [oldRun] = Object.keys(await runs());
  const nameOfX = () => oldRun;
  const stateOfX = async () => (await runs())[nameOfX()];

  await step('API-20', async r => {
    r.before = { header: await header(), run: await stateOfX() };
    await openConfigure();
    r.sentence = (await page.locator('[data-testid="application-new-conversations-note"]').allInnerTexts()).map(t => t.replace(/\s+/g, ' '));
    await choose('B'); r.message = await pressSave(); r.colour = await messageColour();
    const savedAt = Date.now();
    await page.screenshot({ path: path.join(outputDir, 'API-20-configure-after-save.png') });
    await closeConfigure();
    await headerIs('B');
    r.headerAfterSave = await header(); r.headerSecondsAfterSave = Math.round((Date.now() - savedAt) / 1000);
    r.noticesAfterSave = await notices();
    await page.screenshot({ path: path.join(outputDir, 'API-20-header-after-save.png') });
    await check('API-20', 'Configure says the one conversation switched', r.message === 'Saved. 1 conversation switched.' && r.colour === 'green', { message: r.message, colour: r.colour });
    await check('API-20', 'REQ-005 sentence shown once', r.sentence.length === 1 && r.sentence[0] === 'New conversations start with the runtime, model and folder set here. When you save another runtime or model, the conversations you already have switch to it and continue; an agent that is working finishes first. A model you pick in a chat is saved here too. Existing conversations keep their folder.', r.sentence);
    await check('API-20', 'the open chat header names B without a reload (AC-001)', HEADER.B.test(r.headerAfterSave), { header: r.headerAfterSave, before: r.before.header });
    // AC-014: nothing typed in the chat; the application's backend gives the agent work.
    await q('sendProbeInput', { bindingId: X, text: 'Q2 work from the application' });
    await waitFor('the backend turn in the open chat', async () => (await count('Answer from runtime B to Q2.')) >= 1, 60000);
    const answerAt = Date.now();
    await waitFor('the application message in the open chat', async () => (await count('Q2 work from the application')) >= 1, 30000).catch(() => undefined);
    r.backendTurnShown = { message: await count('Q2 work from the application'), answer: await count('Answer from runtime B to Q2.'), messageAfterAnswerMs: Date.now() - answerAt };
    await page.screenshot({ path: path.join(outputDir, 'API-20-backend-turn.png') });
    await check('API-20', 'work given by the application shows live in the open chat (AC-014)', r.backendTurnShown.message >= 1 && r.backendTurnShown.answer === 1, r.backendTurnShown);
    await idle();
    await sayB('Q3');
    r.after = { run: await stateOfX(), runs: Object.keys(await runs()).length, notices: await notices(), header: await header() };
    const q2 = askedB('Q2')[0];
    r.handOver = Boolean(q2 && /runtime hand-over/.test(q2.all));
    r.noticeText = r.after.notices ? (await chat('agent-chat-notice').first().innerText()).replace(/\s+/g, ' ') : null;
    await page.screenshot({ path: path.join(outputDir, 'API-20-after-messages.png') });
    await check('API-20', 'same conversation, answered by B with the hand-over (AC-001)', r.after.runs === 1 && r.after.run.runtimeKind === 'autobyteus' && r.after.run.model === 'B' && r.handOver && askedB('Q3').length === 1 && (await count('Q1 ECHO_INPUT')) >= 2, { after: r.after, handOver: r.handOver });
    await check('API-20', '"Agent runtime changed" is in the chat (AC-001)', /Agent runtime changed/.test(r.noticeText ?? ''), r.noticeText);
    r.told = await told();
    await check('API-38', 'the backend was told of one start and no end (AC-009) after API-20', r.told.filter(e => e.family === 'RUN_STARTED').length === 1 && r.told.every(e => e.family === 'RUN_STARTED'), r.told);
  });

  await step('API-25', async r => {
    await fresh('B');
    r.message = await reset();
    await headerIs('A');
    r.header = await header();
    await sayA('Q4');
    r.run = await stateOfX(); r.saved = await saved();
    await check('API-25', 'Reset switches the conversation back to the application model (AC-011)', r.message === 'Defaults restored. 1 conversation switched.' && r.run.runtimeKind === 'antigravity_cli' && r.run.model === 'A' && r.saved === null, r);
  });

  await step('API-24', async r => {
    const other = await folderDir('other-folder');
    await fresh('A');
    r.before = { run: await stateOfX(), launches: (await launches()).length, notices: await notices(), header: await header() };
    await openConfigure();
    await slot().locator('[data-testid="application-folder-custom-tab"]').click();
    await slot().locator('[data-testid="application-folder-custom-path"]').fill(other); await sleep(600);
    r.message = await pressSave();
    await closeConfigure();
    await sleep(6000);
    r.after = { run: await stateOfX(), launches: (await launches()).length, notices: await notices(), header: await header() };
    await sayA('Q5');
    r.afterMessage = { run: await stateOfX(), lastLaunch: (await launches()).at(-1) };
    await check('API-24', 'a folder alone switches nothing and restarts nothing (AC-005)', r.message === 'Saved.' && JSON.stringify(r.after) === JSON.stringify(r.before) && r.afterMessage.run.folder === r.before.run.folder && r.afterMessage.lastLaunch.folder === r.before.run.folder, r);
    await reset();
  });

  const pick = async () => {
    await idle(); await chat('agent-chat-model').click();
    await chat('agent-chat-picker-model').waitFor({ timeout: 90000 }); await chat('agent-chat-picker-model').click();
    await chat('agent-chat-picker-models').locator(`[data-focus-key*=":option:antigravity_cli:${C}"]`).first().click();
    await chat('agent-chat-picker-submit').click();
    await headerIs('C', 90000);
  };

  await step('API-23', async r => {
    await fresh('A');
    // A second conversation of the same agent, started by the application.
    const Y = (await q('launchProbeAgentRun', { launchRequestId: `second-${Date.now()}`, text: 'Q6 ECHO_INPUT' })).agentRunId;
    await waitFor('the second conversation', async () => (await runs())[Y], 90000);
    await sleep(5000);
    const look = async () => {
      await openConfigure();
      const trigger = (await slot().locator('[data-test="chat-model-trigger"]').first().innerText()).replace(/\s+/g, ' ').trim();
      await closeConfigure();
      return { header: await header(), configure: trigger, saved: (await saved())?.llmModelIdentifier === B ? 'B' : (await saved())?.llmModelIdentifier, X: (await runs())[oldRun].model, Y: (await runs())[Y].model };
    };
    await pick();
    await waitFor('the other conversation to follow', async () => (await runs())[Y].model === 'C', 60000);
    r.picked = await look();
    await page.screenshot({ path: path.join(outputDir, 'API-23-picked-C.png') });
    r.socketsAfterPick = openSockets();
    const saveB = await saveModel('B', 'API-23-saved-B');
    await waitFor('both conversations on B', async () => { const all = await runs(); return all[oldRun].model === 'B' && all[Y].model === 'B'; }, 60000);
    const followed = await headerIs('B', 45000).then(() => true, () => false);
    await page.screenshot({ path: path.join(outputDir, 'API-23-open-chat-after-save-B.png') });
    r.savedB = { message: saveB, ...(await look()), openChatFollowed: followed, notices: await notices(), server: await serverModel(X), openSockets: openSockets() };
    // What brings the open chat up to date: its next message.
    await sayB('Q22');
    r.afterNextMessage = { header: await header(), notices: await notices(), openSockets: openSockets() };
    await pick();
    await waitFor('the other conversation to follow again', async () => (await runs())[Y].model === 'C', 60000);
    r.pickedAgain = await look();
    const third = (await q('launchProbeAgentRun', { launchRequestId: `third-${Date.now()}`, text: 'Q7 ECHO_INPUT' })).agentRunId;
    await waitFor('the third conversation', async () => (await runs())[third], 90000);
    r.newConversation = (await runs())[third];
    await check('API-23', 'a pick shows in Configure and the other conversation follows (AC-012)', HEADER.C.test(r.picked.configure) && r.picked.saved === C && r.picked.X === 'C' && r.picked.Y === 'C', r.picked);
    await check('API-23', 'then Save B: Configure and both conversations on B (AC-004)', /second-runtime-model/i.test(r.savedB.configure) && r.savedB.X === 'B' && r.savedB.Y === 'B' && /2 conversations switched/.test(r.savedB.message), r.savedB);
    await check('API-23', 'then Save B: the open chat header names B without a reload (AC-001, AC-004, REQ-007)', r.savedB.openChatFollowed, r.savedB);
    await check('API-23', 'picking C again: C again everywhere (AC-004)', HEADER.C.test(r.pickedAgain.configure) && r.pickedAgain.saved === C && r.pickedAgain.X === 'C' && r.pickedAgain.Y === 'C' && HEADER.C.test(r.pickedAgain.header), r.pickedAgain);
    await check('API-23', 'a new conversation starts on the pick (AC-012)', r.newConversation?.model === 'C', r.newConversation);
  });

  const onB = async () => { if ((await runs())[oldRun].model !== 'B') { await saveModel('B'); } await headerIs('B'); await idle(); };

  await step('API-23c', async r => {
    // Control for API-23: the same two changes of model, both made in Configure; the chat stays as loaded.
    await fresh('A');
    r.socketsAtStart = openSockets();
    await saveModel('C'); await headerIs('C');
    r.first = { header: await header(), openSockets: openSockets() };
    const message = await saveModel('B');
    const followed = await headerIs('B', 45000).then(() => true, () => false);
    r.second = { message, openChatFollowed: followed, header: await header(), notices: await notices(), openSockets: openSockets() };
    await q('sendProbeInput', { bindingId: X, text: 'Q24 work from the application' });
    r.applicationWorkShown = await waitFor('the application turn in the open chat', async () => (await count('Answer from runtime B to Q24.')) >= 1, 45000).then(() => true, () => false);
    await check('API-23c', 'two changes made in Configure both reach the open chat, and application work shows live (control)', followed && r.applicationWorkShown, r);
  });

  await step('API-23b', async r => {
    // A pick in the chat and nothing else; then the application gives the same agent work.
    await fresh('A');
    r.socketsAtStart = openSockets();
    await pick(); await idle();
    await sleep(3000);
    r.afterPick = { header: await header(), openSockets: openSockets(), server: await serverModel(X) };
    await q('sendProbeInput', { bindingId: X, text: 'Q23 ECHO_INPUT' });
    r.applicationWorkShown = await waitFor('the application turn in the open chat', async () => (await count('Q23 ECHO_INPUT')) >= 2, 45000).then(() => true, () => false);
    await page.screenshot({ path: path.join(outputDir, 'API-23b-application-work-after-pick.png') });
    r.shownNow = { occurrences: await count('Q23 ECHO_INPUT'), openSockets: openSockets() };
    await enter();
    r.afterReload = { occurrences: await waitFor('the stored turn', async () => (await count('Q23 ECHO_INPUT')) >= 2, 45000).then(() => count('Q23 ECHO_INPUT'), () => 0), header: await header() };
    await check('API-23b', 'after a pick in the chat, work given by the application shows live in the open chat (REQ-007, AC-014)', r.applicationWorkShown, r);
  });

  await step('API-21', async r => {
    await fresh('B');
    r.conversations = Object.keys(await runs()).length;
    await type('Q8 SLOW45');
    await waitFor('the slow turn at the model', () => askedB('Q8').length === 1, 60000);
    await openConfigure(); await choose('A'); r.message = await pressSave(); r.colour = await messageColour();
    r.savedSecondsIntoTheTurn = Math.round((Date.now() - askedB('Q8')[0].at) / 1000);
    await page.screenshot({ path: path.join(outputDir, 'API-21-configure-while-working.png') });
    await closeConfigure();
    r.whileWorking = { header: await header(), run: await stateOfX(), answered: await count('Answer from runtime B to Q8.') };
    await waitFor('the running answer', async () => (await count('Answer from runtime B to Q8.')) >= 1, 60000);
    const answeredAt = Date.now();
    await headerIs('A', 60000);
    r.switchedSecondsAfterAnswer = Math.round((Date.now() - answeredAt) / 1000);
    await page.screenshot({ path: path.join(outputDir, 'API-21-after-the-answer.png') });
    await idle();
    await sayA('Q9');
    r.after = { header: await header(), run: await stateOfX() };
    const others = r.conversations - 1;
    const expected = `Saved.${others ? ` ${others === 1 ? '1 conversation switched.' : `${others} conversations switched.`}` : ''} 1 conversation switches when its agent has finished.`;
    await check('API-21', 'Configure says one waits (REQ-006)', r.message === expected, { message: r.message, expected });
    await check('API-21', 'the running answer completes on the old model (AC-003)', HEADER.B.test(r.whileWorking.header) && r.whileWorking.run.model === 'B' && r.whileWorking.answered === 0 && askedB('Q8').length === 1, r.whileWorking);
    await check('API-21', 'the switch follows by itself and the next message is on the new model (AC-003)', r.after.run.model === 'A' && HEADER.A.test(r.after.header), r);
  });

  await step('API-29', async r => {
    await fresh('B');
    r.noticesBefore = await notices();
    await type('Q10 SLOW45');
    await waitFor('the slow turn at the model', () => askedB('Q10').length === 1, 60000);
    r.first = await saveModel('A');
    r.second = await saveModel('B', 'API-29-saved-back');
    r.savedBackSecondsIntoTheTurn = Math.round((Date.now() - askedB('Q10')[0].at) / 1000);
    r.waitingOver = await stateOfX();
    await waitFor('the running answer', async () => (await count('Answer from runtime B to Q10.')) >= 1, 60000);
    await idle(); await sleep(8000);
    r.after = { header: await header(), run: await stateOfX(), notices: await notices() };
    await sayB('Q11');
    r.handOver = /runtime hand-over/.test(askedB('Q11')[0]?.lastUser ?? '');
    await check('API-29', 'a Save taken back while the agent works switches nothing for it', /switches when its agent has finished/.test(r.first) && !/switches when|switch when/.test(r.second) && r.after.run.model === 'B' && HEADER.B.test(r.after.header) && r.after.notices === r.noticesBefore && !r.handOver, r);
  });

  await step('API-28', async r => {
    await fresh('A');
    const seconds = 40;
    await type(`Q12 BACKGROUND_STEP:{"seconds":${seconds},"exitCode":0,"label":"sync"}`);
    const startedAt = Date.now();
    await sleep(6000);
    await openConfigure(); await choose('B'); r.message = await pressSave();
    r.savedSecondsSinceSend = Math.round((Date.now() - startedAt) / 1000);
    await page.screenshot({ path: path.join(outputDir, 'API-28-configure-background.png') });
    await closeConfigure();
    await sleep(8000);
    r.whileTaskRuns = { secondsSinceSend: Math.round((Date.now() - startedAt) / 1000), header: await header(), run: await stateOfX(), headerStatic: (await chat('agent-chat-model').getAttribute('class')).includes('static') };
    await headerIs('B', 120000);
    r.switchedSecondsSinceSend = Math.round((Date.now() - startedAt) / 1000);
    r.run = await stateOfX();
    await sayB('Q13');
    await page.screenshot({ path: path.join(outputDir, 'API-28-after.png') });
    await check('API-28', 'Configure says one waits while a background task runs', /1 conversation switches when its agent has finished\./.test(r.message), r.message);
    await check('API-28', 'it is not switched while the task runs, and switches by itself after it', r.whileTaskRuns.run.model === 'A' && HEADER.A.test(r.whileTaskRuns.header) && r.switchedSecondsSinceSend >= seconds && r.run.model === 'B', r);
  });

  await step('API-27', async r => {
    await fresh('B');
    await type('Q14 FAIL_TURN');
    await waitFor('the failed turn in the chat', async () => (await frame.locator('[data-testid="agent-chat-turn-failure"]').count()) >= 1, 60000);
    await sleep(3000);
    r.failed = { bindings: (await q('bindings', {})).bindings.filter(b => b.bindingId === X).map(b => b.status), header: await header() };
    r.openSinceBefore = { message: await saveModel('A', 'API-27-save-after-failure') };
    await headerIs('A'); await idle();
    await sayA('Q15');
    Object.assign(r.openSinceBefore, { run: await stateOfX(), bindings: (await q('bindings', {})).bindings.filter(b => b.bindingId === X).map(b => b.status) });
    await check('API-27', 'chat open since before the failure: switched, header A, the next message answered (AC-015)', r.failed.bindings[0] === 'FAILED' && r.openSinceBefore.run.model === 'A' && r.openSinceBefore.bindings[0] === 'ATTACHED', r);
    // The same with the chat opened after the failure.
    await onB();
    await type('Q16 FAIL_TURN');
    await waitFor('the second failed turn', () => askedB('Q16').length >= 1, 60000);
    await waitFor('FAILED', async () => (await q('bindings', {})).bindings.find(b => b.bindingId === X)?.status === 'FAILED', 60000);
    await sleep(3000);
    await enter();
    r.openedAfter = { headerBefore: await header(), inputEnabled: await chat('agent-chat-input').isEnabled() };
    r.openedAfter.message = await saveModel('A');
    await headerIs('A'); await idle();
    await sayA('Q17');
    Object.assign(r.openedAfter, { header: await header(), run: await stateOfX() });
    await page.screenshot({ path: path.join(outputDir, 'API-27-opened-after.png') });
    await check('API-27', 'chat opened after the failure: switched, header A, the next message answered (AC-015)', r.openedAfter.inputEnabled && r.openedAfter.run.model === 'A' && HEADER.A.test(r.openedAfter.header), r.openedAfter);
    r.told = await told();
    await check('API-38', 'no run end told after the failures and switches (AC-009)', r.told.every(e => e.family === 'RUN_STARTED' || e.family === 'RUN_FAILED'), r.told.reduce((m, e) => ({ ...m, [e.family]: (m[e.family] ?? 0) + 1 }), {}));
  });

  await step('API-22', async r => {
    // A conversation whose folder cannot get a new scripted run, started on B; the chat's own conversation is on B too.
    const bad = await folderDir('no-start');
    await fresh('A');
    await openConfigure(); await choose('B');
    await slot().locator('[data-testid="application-folder-custom-tab"]').click();
    await slot().locator('[data-testid="application-folder-custom-path"]').fill(bad); await sleep(600);
    r.setup = await pressSave(); await closeConfigure();
    await headerIs('B'); await idle();
    const { agentRunId: Z, bindingId: zBindingId } = await q('launchProbeAgentRun', { launchRequestId: `bad-${Date.now()}`, text: 'Q18' });
    await waitFor('the conversation in the folder', () => askedB('Q18').length === 1, 90000);
    await sleep(3000);
    await fs.writeFile(noStartFlag, '1');
    await openConfigure(); await choose('A'); r.message = await pressSave(); r.colour = await messageColour();
    await page.screenshot({ path: path.join(outputDir, 'API-22-configure-one-refused.png') });
    await closeConfigure();
    await headerIs('A');
    const all = await runs();
    r.stored = { X: all[oldRun].model, Z: all[Z].model, others: Object.entries(all).filter(([id]) => id !== oldRun && id !== Z).map(([, v]) => v.model) };
    await q('sendProbeInput', { bindingId: zBindingId, text: 'Q19 to the one that could not switch' });
    await waitFor('the answer on the old model', () => askedB('Q19').length === 1, 90000);
    await sleep(3000);
    r.afterMessage = { Z: (await runs())[Z].model, status: (await q('bindings', {})).bindings.find(b => b.bindingId === zBindingId)?.status };
    await sayA('Q20');
    const n = r.stored.others.length + 1;
    await check('API-22', 'Configure names one failure with its reason, amber, and counts the others (AC-006)', r.colour === 'amber' && r.message.includes(`${n} conversation${n === 1 ? '' : 's'} switched.`) && /1 conversation could not switch: .+\. It is tried again with its next message\./.test(r.message), { message: r.message, colour: r.colour, expectedSwitched: n });
    await check('API-22', 'the others switched and the failed one still answers on its old model (AC-006)', r.stored.X === 'A' && r.stored.Z === 'B' && r.stored.others.every(m => m === 'A') && r.afterMessage.Z === 'B', { stored: r.stored, after: r.afterMessage });
    await fs.rm(noStartFlag);
    await q('sendProbeInput', { bindingId: zBindingId, text: 'Q21 ECHO_INPUT' });
    await sleep(12000);
    r.triedAgain = (await runs())[Z].model;
    await check('API-22', 'it is tried again with its next message and switches once it can start', r.triedAgain === 'A', r.triedAgain);
    await reset();
  });

  await step('API-20-zh', async r => {
    // AC-010 in Chinese, on the computer.
    const zh = await newPage('zh-CN');
    currentPage = zh;
    await zh.goto(`${frontendUrl}/applications/${encoded}`, { waitUntil: 'domcontentloaded' });
    const zhPanel = zh.locator('[data-testid="application-launch-setup-panel"]');
    await waitFor('the application page', async () => zhPanel.isVisible() || (await zh.locator('[data-testid="application-controls-menu-button-row"]').first().isVisible()), 120000).catch(() => undefined);
    if (!(await zhPanel.isVisible().catch(() => false))) {
      await zh.locator('[data-testid="application-controls-menu-button-row"]').first().click();
      await zh.locator('[data-testid="application-controls-configure"]').click();
    }
    await zhPanel.waitFor(); await sleep(1500);
    r.sentence = (await zh.locator('[data-testid="application-new-conversations-note"]').allInnerTexts()).map(t => t.replace(/\s+/g, ''));
    const zhSlot = zh.locator('[data-testid="application-launch-setup-slot"]').last();
    const current = (await runs())[oldRun].model;
    const key = current === 'B' ? 'A' : 'B';
    await zhSlot.locator('[data-test="chat-model-trigger"]').first().click();
    await zh.locator('[data-test="chat-model-menu"]').first().waitFor(); await sleep(400);
    await zh.locator(`[data-test="chat-runtime-${runtimeOf[key]}"]`).first().click();
    await zh.locator(`[data-test="chat-model-option-${modelId[key]}"]`).first().click(); await sleep(800);
    await zh.locator('[data-testid="application-launch-setup-save-probeAgent"]').click();
    await waitFor('the message', async () => (await zh.locator('[data-testid="application-launch-setup-message-probeAgent"]').innerText()).length > 0, 90000);
    await sleep(800);
    r.message = (await zh.locator('[data-testid="application-launch-setup-message-probeAgent"]').innerText()).trim();
    r.conversations = Object.keys(await runs()).length;
    await zh.screenshot({ path: path.join(outputDir, 'API-20-zh-configure.png') });
    await check('API-20', 'Chinese: REQ-005 sentence (AC-010)', r.sentence.length === 1 && r.sentence[0] === '新对话使用此处设置的运行时、模型和文件夹。保存其他运行时或模型后，已有的对话会切换过去并继续；正在工作的智能体会先完成手头的工作。在聊天中选择的模型也会保存到这里。已有的对话保留各自的文件夹。', r.sentence);
    await check('API-20', 'Chinese: message of a real Save (AC-010)', r.message === `已保存。${r.conversations} 个对话已切换。`, { message: r.message, conversations: r.conversations });
    await zh.context().close(); currentPage = page;
  });

  // API-42: one member's chat of the application's Team. The Team is put on A over the API and started by the
  // application (setup); every change after that is made in Configure or in the chat.
  await step('API-42', async r => {
    const member = '/probe';
    const teamRoute = `/applications/${encoded}/execution-resource-configurations`;
    const put = await restRaw('PUT', `${teamRoute}/probeTeam`, { launchOverride: { kind: 'AGENT_TEAM', defaults: { runtimeKind: 'antigravity_cli', llmModelIdentifier: A, llmConfig: null }, memberProfiles: [] } });
    r.setup = put.status;
    const T = (await q('launchProbeRun', { launchRequestId: `team-${Date.now()}`, text: 'Q30 ECHO_INPUT' })).bindingId;
    await q('showTheTeam', {});
    const memberModel = async () => (await restRaw('GET', `${await pagePath()}/agent-conversations/${encodeURIComponent(T)}?version=2&member=${encodeURIComponent(member)}`)).body.model?.llmModelIdentifier;
    const named = id => id === B ? 'B' : id === A ? 'A' : id === C ? 'C' : id;
    const teamSaved = async () => {
      const o = (await restRaw('GET', teamRoute)).body.slots.find(entry => entry.slot.slotKey === 'probeTeam')?.savedOverride?.launchOverride;
      return o ? { team: named(o.defaults?.llmModelIdentifier), members: (o.memberProfiles ?? []).map(m => ({ member: m.memberRouteKey ?? m.memberName ?? m.memberAddress, model: named(m.llmModelIdentifier) })) } : null;
    };
    await enter();
    await headerIs('A'); await idle();
    await waitFor('the first turn of the member', async () => (await count('Q30 ECHO_INPUT')) >= 2, 90000);
    r.start = { header: await header(), server: named(await memberModel()), saved: await teamSaved() };
    const teamSlot = () => page.locator('[data-testid="application-launch-setup-slot"]').filter({ has: page.locator('[data-testid="application-team-run-settings"]') });
    const teamMessage = () => page.locator('[data-testid="application-launch-setup-message-probeTeam"]');
    const chooseIn = async (within, key) => {
      await within.locator('[data-test="chat-model-trigger"]').filter({ visible: true }).first().click();
      await page.locator('[data-test="chat-model-menu"]').first().waitFor(); await sleep(400);
      await page.locator(`[data-test="chat-runtime-${runtimeOf[key]}"]`).first().click({ timeout: 30000 });
      await page.locator(`[data-test="chat-model-option-${modelId[key]}"]`).first().click({ timeout: 30000 }); await sleep(800);
    };
    const saveTeam = async () => {
      const before = (await teamMessage().count()) ? await teamMessage().innerText() : '';
      await page.locator('[data-testid="application-launch-setup-save-probeTeam"]').click();
      await waitFor('the Team Save message', async () => { const now = await teamMessage().innerText(); return now && (now !== before || !(await page.locator('[data-testid="application-launch-setup-save-probeTeam"]').isVisible())); }, 90000);
      await sleep(500);
      return (await teamMessage().innerText()).replace(/\s+/g, ' ').trim();
    };
    // (a) Save another model for the Team, the member's chat open.
    await openConfigure();
    await chooseIn(teamSlot().locator('[data-testid="application-team-run-settings"]'), 'B');
    const savedMessage = await saveTeam();
    await closeConfigure();
    const followed = await headerIs('B').then(() => true, () => false);
    r.savedForTeam = { message: savedMessage, openChatFollowed: followed, header: await header(), server: named(await memberModel()), openSockets: openSockets() };
    await page.screenshot({ path: path.join(outputDir, 'API-42-member-chat-after-team-save.png') });
    await sayB('Q31');
    r.savedForTeam.notices = await notices();
    await check('API-42', "a Save for the Team: the member's open chat header names B without a reload, and its next message is answered by B (AC-001, AC-002, REQ-007)",
      followed && r.savedForTeam.server === 'B' && askedB('Q31').length === 1 && /1 conversation switched/.test(savedMessage), r.savedForTeam);
    await check('API-42', '"Agent runtime changed" shows for the member with its next message (REQ-007)', r.savedForTeam.notices >= 1, r.savedForTeam);
    // (b) Pick in the member's chat.
    await pick();
    await sleep(3000);
    r.picked = { header: await header(), server: named(await memberModel()), saved: await teamSaved(), openSockets: openSockets() };
    await check('API-42', "a pick in the member's chat is saved in Configure for that member (AC-012)",
      r.picked.server === 'C' && r.picked.saved?.team === 'B' && r.picked.saved.members.length === 1 && r.picked.saved.members[0].model === 'C', r.picked);
    // (c) Save again: the member back to B, in the member's row of Configure.
    await openConfigure();
    await teamSlot().locator('[data-test="run-member-toggle"]').first().click();
    await teamSlot().locator('[data-test="run-member-detail"]').first().waitFor();
    await page.screenshot({ path: path.join(outputDir, 'API-42-member-row-after-pick.png') });
    await chooseIn(teamSlot().locator('[data-test="run-member-detail"]').first(), 'B');
    const againMessage = await saveTeam();
    await closeConfigure();
    const followedAgain = await headerIs('B').then(() => true, () => false);
    const marker = 'Answer from runtime B to Q32.';
    await q('sayProbe', { bindingId: T, memberAddress: member, text: 'Q32 work from the application' });
    await waitFor('the application work in the member chat', async () => (await count(marker)) >= 1, 45000).catch(() => undefined);
    r.savedAgain = { message: againMessage, openChatFollowed: followedAgain, header: await header(), server: named(await memberModel()), applicationWorkShown: (await count(marker)) >= 1, openSockets: openSockets() };
    await page.screenshot({ path: path.join(outputDir, 'API-42-member-chat-after-second-save.png') });
    await check('API-42', "after the pick a further Save reaches the member's open chat, and application work shows live (REQ-007, AC-014)",
      followedAgain && r.savedAgain.server === 'B' && r.savedAgain.applicationWorkShown, r.savedAgain);
  });


  // --- round 2 ---
  const extra = async (caseId, fn) => { if (wanted.split(',').includes(caseId)) await step(caseId, fn); };
  const conversationOf = async (bindingId, member = null) => (await restRaw('GET', `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}?version=2${member ? `&member=${encodeURIComponent(member)}` : ''}`)).body;
  const shows = (text, ms = 45000) => waitFor(`the chat to show ${text}`, async () => (await count(text)) >= 2, ms).then(() => true, () => false);

  await extra('API-45', async r => {
    r.sdk = evidence.sdk;
    await fresh('A');
    await sayA('Q70');
    // The chat's connection is the newest one; earlier page loads leave entries that never report a close.
    r.socketsBeforePick = evidence.sockets.length;
    await pick(); await idle(); await sleep(3000);
    r.afterPick = { header: await header(), chatConnectionClosed: Boolean(evidence.sockets[r.socketsBeforePick - 1].closed), newConnections: evidence.sockets.length - r.socketsBeforePick,
      run: (await stateOfX()).model, saved: (await saved())?.llmModelIdentifier };
    await q('sendProbeInput', { bindingId: X, text: 'Q71 ECHO_INPUT' });
    r.shownWithoutAMessage = await shows('Q71 ECHO_INPUT', 20000);
    await page.screenshot({ path: path.join(outputDir, 'API-45-released-chat-after-pick.png') });
    await sayA('Q72');
    r.afterNextMessage = { missedWorkShown: (await count('Q71 ECHO_INPUT')) >= 2, header: await header(), newConnections: evidence.sockets.length - r.socketsBeforePick };
    r.saveAfter = await saveModel('B');
    r.followedSave = await headerIs('B').then(() => true, () => false);
    // The other way back to it: the chat opened again.
    await fresh('A');
    const second = evidence.sockets.length;
    await pick(); await idle(); await sleep(3000);
    r.secondPick = { chatConnectionClosed: Boolean(evidence.sockets[second - 1].closed), newConnections: evidence.sockets.length - second };
    await q('sendProbeInput', { bindingId: X, text: 'Q73 ECHO_INPUT' });
    r.shownBeforeReopen = await shows('Q73 ECHO_INPUT', 15000);
    await enter();
    r.reopened = { shown: await shows('Q73 ECHO_INPUT'), header: await header() };
    r.told = await told();
    await page.screenshot({ path: path.join(outputDir, 'API-45-released-chat-reopened.png') });
    await check('API-45', 'control: the published 0.7.0 chat is under test, with no connection after a pick', !r.sdk.followsAfterPick && r.sdk.version === '0.7.0' && r.afterPick.chatConnectionClosed && r.afterPick.newConnections === 0 && r.shownWithoutAMessage === false && r.secondPick.chatConnectionClosed && r.secondPick.newConnections === 0 && r.shownBeforeReopen === false, r);
    await check('API-45', 'a pick works with the released SDK: the conversation runs on it and Configure saved it', r.afterPick.run === 'C' && r.afterPick.saved === C && HEADER.C.test(r.afterPick.header), r.afterPick);
    await check('API-45', 'from the next message the chat shows what it missed and follows a Save again (AC-017, REQ-007 exception)', r.afterNextMessage.missedWorkShown && HEADER.C.test(r.afterNextMessage.header) && r.followedSave, r);
    await check('API-45', 'opened again, the chat shows the work and the saved model (AC-017)', r.reopened.shown && HEADER.C.test(r.reopened.header), r.reopened);
    await check('API-45', 'no browser error, and the backend was told of no end of a run (AC-009, AC-017)', evidence.browserErrors.length === 0 && r.told.every(e => e.family === 'RUN_STARTED'), { errors: evidence.browserErrors, told: r.told });
  });

  await extra('API-46', async r => {
    r.sdk = evidence.sdk;
    await enter(); await headerIs('A'); await idle();
    r.before = { run: (await stateOfX()).model, ended: (await conversationOf(X)).ended, openSockets: openSockets() };
    await pick(); await idle(); await sleep(3000);
    r.afterPick = { header: await header(), run: (await stateOfX()).model, ended: (await conversationOf(X)).ended, openSockets: openSockets(), saved: await saved(),
      bindings: (await q('bindings', {})).bindings.map(b => b.status), told: (await told()).map(e => e.family) };
    await page.screenshot({ path: path.join(outputDir, 'API-46-older-node-after-pick.png') });
    await sayA('Q75');
    r.afterNextMessage = { header: await header(), run: (await stateOfX()).model, openSockets: openSockets() };
    await q('sendProbeInput', { bindingId: X, text: 'Q76 ECHO_INPUT' });
    r.workShownAfterwards = await shows('Q76 ECHO_INPUT');
    await check('API-46', 'control: the node is the one from before this ticket (a pick ends the run and Configure is not changed)', r.sdk.followsAfterPick && r.afterPick.ended === true && r.afterPick.saved === null && r.afterPick.told.includes('RUN_TERMINATED'), r.afterPick);
    await check('API-46', 'the new chat works on it: the pick holds, the next message is answered and the chat follows again (AC-017)', r.afterPick.run === 'C' && r.afterNextMessage.run === 'C' && HEADER.C.test(r.afterNextMessage.header) && r.workShownAfterwards, r);
    await check('API-46', 'no browser error (AC-017)', evidence.browserErrors.length === 0, evidence.browserErrors);
  });

  // --- the update through the application's page (API-47, API-48) ---
  const teamRoute = `/applications/${encoded}/execution-resource-configurations`;
  const named = id => id === B ? 'B' : id === A ? 'A' : id === C ? 'C' : id;
  const teamSlot = () => page.locator('[data-testid="application-launch-setup-slot"]').filter({ has: page.locator('[data-testid="application-team-run-settings"]') });
  const teamMessage = () => page.locator('[data-testid="application-launch-setup-message-probeTeam"]');
  const saveTeamInConfigure = async (key, shot) => {
    await openConfigure();
    await teamSlot().locator('[data-testid="application-team-run-settings"]').locator('[data-test="chat-model-trigger"]').filter({ visible: true }).first().click();
    await page.locator('[data-test="chat-model-menu"]').first().waitFor(); await sleep(400);
    await page.locator(`[data-test="chat-runtime-${runtimeOf[key]}"]`).first().click({ timeout: 30000 });
    await page.locator(`[data-test="chat-model-option-${modelId[key]}"]`).first().click({ timeout: 30000 }); await sleep(800);
    const before = (await teamMessage().count()) ? await teamMessage().innerText() : '';
    await page.locator('[data-testid="application-launch-setup-save-probeTeam"]').click();
    await waitFor('the Team Save message', async () => { const now = await teamMessage().innerText(); return now && (now !== before || !(await page.locator('[data-testid="application-launch-setup-save-probeTeam"]').isVisible())); }, 90000);
    await sleep(500);
    const text = (await teamMessage().innerText()).replace(/\s+/g, ' ').trim();
    if (shot) await page.screenshot({ path: path.join(outputDir, `${shot}.png`) });
    await closeConfigure();
    return text;
  };
  const putTeam = async key => (await restRaw('PUT', `${teamRoute}/probeTeam`, { launchOverride: { kind: 'AGENT_TEAM', defaults: { runtimeKind: runtimeOf[key], llmModelIdentifier: modelId[key], llmConfig: null }, memberProfiles: [] } })).status;
  /** Applications > Install your own > the path of the newer file > the node's questions > Replace. */
  const updateThroughThePage = async (file, shot) => {
    await page.goto(`${frontendUrl}/applications`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="applications-install-your-own"]').click();
    await page.locator('[data-testid="application-path-input"]').fill(file);
    await page.locator('[data-testid="application-path-install"]').click();
    const asked = [];
    for (let turn = 0; turn < 4; turn += 1) {
      const next = await waitFor('the node\'s question, or the dialog to close', async () => {
        if (!(await page.locator('[data-testid="application-install-dialog"]').count())) return 'closed';
        const problem = page.locator('[data-testid="application-install-error"]');
        if (await problem.count()) return `error: ${await problem.innerText()}`;
        if (!asked.includes('replace') && await page.locator('[data-testid="application-file-replace-confirm"]').isEnabled().catch(() => false)) return 'replace';
        if (!asked.includes('unchecked') && await page.locator('[data-testid="application-file-install"]').isEnabled().catch(() => false)) return 'unchecked';
        return null;
      }, 180000);
      if (next === 'closed') return asked;
      if (next.startsWith('error')) throw new Error(next);
      asked.push(next);
      if (next === 'replace') {
        if (await page.locator('[data-testid="application-file-replace-stops"]').count()) asked.push('says it stops the application');
        if (shot) await page.screenshot({ path: path.join(outputDir, `${shot}.png`) });
        await page.locator('[data-testid="application-file-replace-confirm"]').click();
      } else {
        await page.locator('[data-testid="application-file-install"]').click();
      }
    }
    throw new Error(`the dialog did not close: ${asked.join(', ')}`);
  };
  const say = (bindingId, memberAddress, text) => q('sayProbe', { bindingId, memberAddress, text });
  const answeredB = marker => waitFor(`runtime B to be asked for ${marker}`, async () => askedB(marker).length > 0, 90000);
  const memberSees = async (bindingId, member) => {
    const page1 = await conversationOf(bindingId, member);
    return { model: named(page1.model?.llmModelIdentifier), working: page1.working, ended: page1.ended, notices: (page1.entries ?? []).filter(e => e.kind === 'NOTICE').map(e => e.notice) };
  };
  const answeredBy = async (bindingId, member, marker) => {
    await say(bindingId, member, `${marker} ECHO_INPUT`);
    const after = await waitFor(`${member} to answer ${marker}`, async () => {
      const page1 = await conversationOf(bindingId, member);
      const at = (page1.entries ?? []).findIndex(e => e.kind === 'USER_MESSAGE' && e.text.includes(marker));
      const reply = at < 0 ? null : page1.entries.slice(at + 1).find(e => e.kind === 'AGENT_TEXT' || e.kind === 'TURN_FAILURE');
      return !page1.working && reply ? reply : null;
    }, 120000);
    const request = askedB(marker)[0];
    return { ...(await memberSees(bindingId, member)), reply: String(after.text ?? after.message).slice(0, 120), askedRuntimeB: Boolean(request), handOver: request ? /runtime hand-over/.test(request.all) : null };
  };
  const startTeam = async (label, marker) => {
    const bindingId = (await q('launchProbeRun', { launchRequestId: `team-${label}-${Date.now()}`, text: `${marker} go` })).bindingId;
    await answeredB(marker);
    await waitFor('the lead to be at rest', async () => !(await conversationOf(bindingId, '/probe')).working, 90000);
    return bindingId;
  };
  const rowsOfTeam = async () => (await q('bindings', {})).bindings.filter(b => b.launchRequestId.startsWith('team-'));

  await extra('API-47', async r => {
    await putTeam('B');
    const T = await startTeam('47', 'Q90');
    await say(T, '/helper', 'Q91 go'); await answeredB('Q91');
    await waitFor('the helper to be at rest', async () => !(await conversationOf(T, '/helper')).working, 90000);
    await say(T, '/probe', 'Q92 SLOW120'); await say(T, '/helper', 'Q93 SLOW120');
    await answeredB('Q92'); await answeredB('Q93');
    await enter();
    r.working = { probe: await memberSees(T, '/probe'), helper: await memberSees(T, '/helper') };
    r.message = await saveTeamInConfigure('A', 'API-47-configure-while-the-team-works');
    r.afterSave = { probe: await memberSees(T, '/probe'), helper: await memberSees(T, '/helper') };
    r.asked = await updateThroughThePage(versions.after, 'API-47-replace-dialog');
    await enter();
    r.reopened = await q('reopen', { bindingId: T });
    r.members = (await q('bindings', {})).bindings.find(b => b.bindingId === T)?.status;
    r.probe = await answeredBy(T, '/probe', 'Q94');
    r.helper = await answeredBy(T, '/helper', 'Q95');
    await q('showTheTeam', { member: '/helper' }); await enter();
    r.helperChat = { header: await header(), notices: await notices() };
    await page.screenshot({ path: path.join(outputDir, 'API-47-new-member-chat.png') });
    await check('API-47', 'the team works on the old model while the Save waits', r.working.probe.working && r.working.helper.working && /1 conversation switches when its agent has finished\./.test(r.message) && r.afterSave.probe.model === 'B' && r.afterSave.helper.model === 'B', { message: r.message, working: r.working, afterSave: r.afterSave });
    await check('API-47', 'after the update through the page, the unchanged member answers on the saved model (AC-018)', r.probe.model === 'A' && r.probe.reply.startsWith('ECHO:'), r.probe);
    await check('API-47', 'the agent that replaced a member starts as any member that joins, on its own default: not on that Save, with no switch row and no hand-over (AC-018)', r.helper.model === 'C' && !/runtime hand-over/.test(r.helper.reply) && r.helper.notices.length === 0 && r.helperChat.notices === 0, { helper: r.helper, chat: r.helperChat });
    await check('API-47', 'no browser error', evidence.browserErrors.length === 0, evidence.browserErrors);
  });

  await extra('API-48', async r => {
    for (const row of await rowsOfTeam()) await q('deleteProbeBinding', { bindingId: row.bindingId });
    await install(versions.before, true); // setup: back to the first version
    await restRaw('POST', `/applications/${encoded}/backend/ensure-ready`);
    await putTeam('B');
    const T = await startTeam('48', 'Q96');
    await say(T, '/helper', 'Q97 go'); await answeredB('Q97');
    await waitFor('the helper to be at rest', async () => !(await conversationOf(T, '/helper')).working, 90000);
    await q('stopProbeBinding', { bindingId: T });
    r.ended = (await conversationOf(T, '/probe')).ended;
    r.asked = await updateThroughThePage(versions.after);
    await enter();
    r.beforeSave = (await rowsOfTeam()).map(b => b.status);
    r.message = await saveTeamInConfigure('A', 'API-48-configure-save-for-the-ended-team');
    r.reopened = await q('reopen', { bindingId: T });
    r.probe = await answeredBy(T, '/probe', 'Q98');
    r.helper = await answeredBy(T, '/helper', 'Q99');
    r.checker = await answeredBy(T, '/checker', 'Q100');
    await q('showTheTeam', { member: '/helper' }); await enter();
    r.helperChat = { header: await header() };
    await page.screenshot({ path: path.join(outputDir, 'API-48-new-member-chat.png') });
    await check('API-48', 'an ended conversation of the team: Configure says it switched (AC-019)', r.ended === true && r.message === 'Saved. 1 conversation switched.', { ended: r.ended, message: r.message, beforeSave: r.beforeSave });
    await check('API-48', 'continued, the unchanged, the replaced and the added member all answer on the saved model (AC-019)', [r.probe, r.helper, r.checker].every(m => m.model === 'A' && m.reply.startsWith('ECHO:') && !m.askedRuntimeB) && HEADER.A.test(r.helperChat.header), r);
    await check('API-48', 'no browser error', evidence.browserErrors.length === 0, evidence.browserErrors);
  });

  if (process.argv.includes('--keep')) {
    console.log(`KEEPING: node ${backendUrl} web ${frontendUrl} application ${encoded}; create ${path.join(owned, 'stop')} to end`);
    await fs.writeFile(path.join(outputDir, 'kept.json'), JSON.stringify({ backendUrl, frontendUrl, encoded, owned }));
    while (!existsSync(path.join(owned, 'stop'))) await sleep(1000);
  }
} catch (e) { evidence.error = String(e.stack ?? e); console.error(e); await currentPage?.screenshot({ path: path.join(outputDir, 'error.png') }).catch(() => undefined); }
finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup = { frontend: await stop(frontend), backend: await stop(backend) };
  standInServer.closeAllConnections(); standInServer.close();
  await save();
  if (owned && /\/ab98b-[A-Za-z0-9]{6}$/.test(owned)) await fs.rm(owned, { recursive: true, force: true });
  const failed = evidence.checks.filter(entry => entry.result === 'Fail');
  console.log(`checks: ${evidence.checks.length - failed.length} passed, ${failed.length} failed${failed.length ? `: ${failed.map(entry => `${entry.case} ${entry.name}`).join('; ')}` : ''}${evidence.error ? '; SCRIPT ERROR' : ''}`);
  if (failed.length || evidence.error) process.exitCode = 1;
}
