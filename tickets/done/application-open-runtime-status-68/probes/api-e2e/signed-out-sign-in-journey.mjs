// API-68-21 (autobyteus-68 AC-003; TESTING.md "Runtime offers and agent launches"): the real Codex command line, signed out,
// behind an application's chat for a single agent and for a team member; Sign in under Settings → Agent Runtimes; send again.
//
//   node signed-out-sign-in-journey.mjs <checkout> <work folder outside /tmp> <evidence folder>
//
// Real: the built server, the web app (Nuxt dev server) in headless Chrome, the SDK's chat panel in the application's page,
// and codex-cli with its own account reading. Stand-in: only the model provider (a local Responses API that answers 401
// without the key), set in a throwaway CODEX_HOME. `codex login` is run as `codex login --with-api-key` with a fake key
// on stdin, so the real CLI signs itself into that folder with no browser and no account. The user's own Codex folder is
// never read or written.
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, createWriteStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import { createServer } from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, work, evidence] = process.argv.slice(2);
const webDir = path.join(checkout, 'autobyteus-web');
const serverDir = path.join(checkout, 'autobyteus-server-ts');
const REAL_CODEX = '/home/ryan-ai/.local/bin/codex';
const KEY = 'fake-a68-key';
const MODEL = 'gpt-6.1-terra';
const TOOL = 'search_with_key';
const TOOL_OUTPUT = 'The application tool ran (a68).';
const SENTENCE = "Codex App Server isn't signed in on the node this agent runs on.";
// The run view words the same failure itself (the platform's failed-turn card, `turnFailure.signedOut.title`).
const CARD_TITLE = 'Codex App Server is signed out';
const fixtures = path.join(webDir, 'tests/e2e/fixtures');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, redactCredentials, withNodeCredential } = await import(pathToFileURL(path.join(fixtures, 'probe-node-access.mjs')).href);
const { waitForDevServerReady } = await import(pathToFileURL(path.join(fixtures, 'dev-server-ready.mjs')).href);
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');

await fs.mkdir(evidence, { recursive: true });
const journalFile = path.join(evidence, 'API-68-21-journal.jsonl');
const note = async (step, facts = {}) => {
  const line = redactCredentials(JSON.stringify({ at: new Date().toISOString(), step, ...facts }));
  await fs.appendFile(journalFile, `${line}\n`);
  console.log(line.slice(0, 600));
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (label, fn, ms = 90_000) => {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { const value = await fn(); if (value) return value; } catch (error) { last = error; }
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${label}${last ? `: ${last.message}` : ''}`);
};
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

// ---- the model provider stand-in ------------------------------------------------------------------------------------
const textOf = content => (typeof content === 'string' ? content : Array.isArray(content) ? content.map(part => part?.text ?? '').join('') : '');
const providerLog = [];
const codeModeCall = [
  `const name = ALL_TOOLS.map((each) => each.name).find((each) => each.includes('${TOOL}'));`,
  `text(name ? JSON.stringify(await tools[name]({})) : 'NO APPLICATION TOOL among ' + ALL_TOOLS.map((each) => each.name).join(','));`,
].join('\n');
let toolCalls = 0;
const provider = createServer((req, res) => {
  let raw = '';
  req.on('data', d => { raw += d; });
  req.on('end', () => {
    if (req.method !== 'POST' || !req.url.split('?')[0].endsWith('/responses')) return res.writeHead(404).end();
    const bearer = req.headers.authorization === `Bearer ${KEY}`;
    const body = JSON.parse(raw);
    const input = body.input ?? [];
    let at = -1;
    input.forEach((item, index) => { if (item.role === 'user' && /a68 (agent|member)/.test(textOf(item.content))) at = index; });
    const asked = at < 0 ? '' : textOf(input[at].content);
    const outputs = input.slice(at + 1).filter(item => item.type === 'function_call_output' || item.type === 'custom_tool_call_output')
      .map(item => (typeof item.output === 'string' ? item.output : JSON.stringify(item.output)));
    const codeMode = input.some(each => each.type === 'additional_tools' && (each.tools ?? []).some(space => (space.tools ?? []).some(inner => inner.name === 'exec')));
    const all = JSON.stringify({ instructions: body.instructions, input });
    const seen = { at: new Date().toISOString(), signedRequest: bearer, asked: asked.slice(-80), codeMode,
      agentInstructions: all.includes('You answer what you are asked.'), memberInstructions: all.includes('You call the `search_with_key` tool'),
      toolOffered: all.includes(TOOL) || JSON.stringify(body.tools ?? []).includes(TOOL), toolOutputs: outputs.map(o => o.slice(0, 300)) };
    providerLog.push(seen);
    appendFileSync(path.join(evidence, 'API-68-21-provider-requests.jsonl'), `${redactCredentials(JSON.stringify(seen))}\n`);
    if (!bearer) {
      res.writeHead(401, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: { type: 'invalid_request_error', message: 'Missing bearer token' } }));
    }
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const id = `resp_${providerLog.length}`;
    send('response.created', { response: { id } });
    const wantsTool = /a68 member/.test(asked) && outputs.length === 0;
    const n = wantsTool ? ++toolCalls : 0;
    const answer = /a68 member/.test(asked)
      ? `Answer to the team member's question. Tool result: ${outputs.join(' ').includes(TOOL_OUTPUT) ? TOOL_OUTPUT : 'none'}`
      : 'Answer to the agent\u2019s question.';
    const item = n
      ? codeMode
        ? { type: 'custom_tool_call', id: `ctc_${n}`, call_id: `call_${n}`, status: 'completed', name: 'exec', input: codeModeCall }
        : { type: 'function_call', id: `fc_${n}`, call_id: `call_${n}`, status: 'completed', name: TOOL, arguments: '{}' }
      : { type: 'message', id: `msg_${providerLog.length}`, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: answer, annotations: [] }] };
    send('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress' } });
    if (item.type === 'message') send('response.output_text.delta', { item_id: item.id, output_index: 0, content_index: 0, delta: answer });
    send('response.output_item.done', { output_index: 0, item });
    send('response.completed', { response: { id, usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 } } });
    return res.end();
  });
});

// ---- the application ------------------------------------------------------------------------------------------------
const BACKEND = `import base from "./base.mjs";
const chats = {};
export default {
  ...base,
  queries: {
    ...base.queries,
    chats: async (_input, context) => {
      chats.agent ??= (await base.queries.launchProbeAgentRun({ launchRequestId: "a68-agent", deferInput: true }, context)).bindingId;
      chats.team ??= (await base.queries.launchProbeRun({ launchRequestId: "a68-team", deferInput: true }, context)).bindingId;
      return chats;
    },
  },
  agentToolHandlers: { search_with_key: async () => ({ content: [{ type: "text", text: ${JSON.stringify(TOOL_OUTPUT)} }] }) },
};
`;
const PAGE = `import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: async ({ rootElement, applicationClient }) => {
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:16px;display:grid;gap:12px;justify-items:start">'
      + '<h1 style="font-size:20px;margin:0">Sign-in probe</h1><button id="agent">Talk to the agent</button><button id="member">Talk to the team member</button></div>';
    const ids = await applicationClient.backend.query("chats", {});
    window.__chats = { ...ids };
    const of = (who) => ({ address: who === "member" ? { bindingId: ids.team, memberAddress: "/probe" } : { bindingId: ids.agent, memberAddress: null } });
    const chat = mountAgentChat({ client: applicationClient, agentName: "Probe", conversation: of("agent") });
    chat.setSubtitle("the agent");
    chat.open();
    for (const who of ["agent", "member"]) {
      rootElement.querySelector("#" + who).onclick = () => { chat.setConversation(of(who)); chat.setSubtitle(who === "agent" ? "the agent" : "the team member"); chat.open(); };
    }
    document.body.dataset.ready = "1";
  },
});
`;

const children = [];
/** Pids below `root`, read before it is stopped, so a child in its own group or session is still known afterwards. */
const descendantsOf = (root) => {
  const parents = new Map();
  for (const name of readdirSync('/proc').filter(n => /^\d+$/.test(n))) {
    try { const stat = readFileSync(`/proc/${name}/stat`, 'utf8'); parents.set(Number(name), Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1])); } catch { /* gone */ }
  }
  const found = [];
  for (let wave = [root]; wave.length; ) {
    wave = [...parents].filter(([, parent]) => wave.includes(parent)).map(([pid]) => pid);
    found.push(...wave);
  }
  return found;
};
const stop = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const signal = name => { try { process.kill(-child.pid, name); } catch { /* gone */ } };
  signal('SIGTERM');
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(10_000)]);
  signal('SIGKILL');
};
const start = (command, args, cwd, env, logName) => {
  const log = createWriteStream(path.join(work, logName), { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  children.push(child);
  return child;
};

const userAuth = path.join(os.userInfo().homedir, '.codex/auth.json');
const userAuthStamp = () => (existsSync(userAuth) ? `${statSync(userAuth).mtimeMs}:${statSync(userAuth).size}` : 'none');
let browser = null;
let failed = null;
const userAuthBefore = userAuthStamp();
try {
  const codexHome = path.join(work, 'codex-home');
  const home = path.join(work, 'home');
  const data = path.join(work, 'server-data');
  for (const folder of [codexHome, home, data]) await fs.mkdir(folder, { recursive: true });
  await new Promise(resolve => provider.listen(0, '127.0.0.1', resolve));
  await fs.writeFile(path.join(codexHome, 'config.toml'), [
    `model = "${MODEL}"`, 'model_provider = "standin"', 'check_for_update_on_startup = false', '',
    '[model_providers.standin]', 'name = "standin"', `base_url = "http://127.0.0.1:${provider.address().port}/v1"`, 'wire_api = "responses"',
    'requires_openai_auth = true', 'request_max_retries = 0', 'stream_max_retries = 1', '', '[analytics]', 'enabled = false', ''].join('\n'));
  const codexCalls = path.join(work, 'codex-calls.log');
  const codex = path.join(work, 'codex');
  await fs.writeFile(codex, `#!/bin/sh
echo "$(date +%H:%M:%S) $1 $2" >> '${codexCalls}'
if [ "$1" = "login" ] && [ "$#" = "1" ]; then
  printf '${KEY}\\n' | '${REAL_CODEX}' login --with-api-key
  exit $?
fi
exec '${REAL_CODEX}' "$@"
`, { mode: 0o755 });
  await note('versions', { codex: execFileSync(REAL_CODEX, ['--version'], { env: { PATH: process.env.PATH, HOME: home, CODEX_HOME: codexHome } }).toString().trim(),
    server: execFileSync('git', ['-C', checkout, 'rev-parse', '--short', 'HEAD']).toString().trim(), node: process.version });

  const built = buildConfigurationProbePackage({ destination: path.join(work, 'package'), agent: true, runtimeKind: 'codex_app_server', model: MODEL });
  const dist = path.join(built.applicationRoot, 'backend', 'dist');
  await fs.rename(path.join(dist, 'entry.mjs'), path.join(dist, 'base.mjs'));
  await fs.writeFile(path.join(dist, 'entry.mjs'), BACKEND);
  await fs.writeFile(path.join(work, 'page.mjs'), PAGE);
  const esbuild = createRequire(path.join(checkout, 'autobyteus-application-devkit/package.json'))('esbuild');
  await esbuild.build({ entryPoints: [path.join(work, 'page.mjs')], bundle: true, format: 'esm', outfile: path.join(built.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(checkout, 'autobyteus-application-devkit/node_modules'), path.join(checkout, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(checkout, 'autobyteus-application-frontend-sdk/dist') }, logLevel: 'silent' });
  await fs.writeFile(path.join(built.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sign-in probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');

  const [backendPort, frontendPort] = [await freePort(), await freePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const serverEnv = withNodeCredential({ PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), CODEX_HOME: codexHome, CODEX_APP_SERVER_COMMAND: codex,
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, BROWSER: '/usr/bin/true',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' });
  const node = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', data], serverDir, serverEnv, 'server.log');
  await waitFor('the node', async () => { if (node.exitCode !== null) throw new Error('node exited'); return fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false); }, 300_000);
  const gql = async (query, variables) => {
    const body = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data;
  };
  await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } });
  const applicationId = (await gql('{ listApplications { id localApplicationId } }')).listApplications.find(a => a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const appUrl = `${frontendUrl}/applications/${encodeURIComponent(applicationId)}`;

  start(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl, NUXT_TELEMETRY_DISABLED: '1' }, 'frontend.log');
  await waitFor('the web app', () => fetch(`${frontendUrl}/rest/health`).then(r => r.ok).catch(() => false), 300_000);
  await waitForDevServerReady(frontendUrl, { timeoutMs: 300_000 });

  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: 'en-US' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.setDefaultTimeout(90_000);
  const shot = name => page.screenshot({ path: path.join(evidence, `API-68-21-${name}.png`) });
  const tid = id => `[data-testid="${id}"]`;
  // The dev server compiles each screen on its first visit, and when that finds new packages it reloads the page, which
  // cancels a navigation in progress (first run of this probe). So the run and settings screens are visited once before
  // the journey, until no further reload is logged.
  const reloads = () => (readFileSync(path.join(work, 'frontend.log'), 'utf8').match(/optimized dependencies changed/g) ?? []).length;
  for (const screen of ['/chat', '/workspace', '/settings?section=agent-runtimes', '/chat', '/workspace']) {
    const before = reloads();
    await page.goto(`${frontendUrl}${screen}`, { timeout: 300_000 });
    await sleep(8_000);
    await note('warm-up', { screen, reloadsDuringVisit: reloads() - before });
  }
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.goto(appUrl, { timeout: 300_000 });
    if (await page.locator(tid('application-page-enter')).waitFor({ timeout: 90_000 }).then(() => true, () => false)) break;
  }

  /** Enters the application and returns its page's frame once the chat stands. */
  const enterApplication = async () => {
    await waitFor('Enter on', () => page.locator(tid('application-page-enter')).isEnabled());
    await page.locator(tid('application-page-enter')).click();
    return waitFor('the application page', async () => {
      const frame = page.frames().find(f => f.url().includes('/application-pages/'));
      return frame && (await frame.evaluate(() => document.body?.dataset.ready === '1').catch(() => false)) ? frame : null;
    }, 120_000);
  };
  const chatText = async frame => (await frame.locator(tid('agent-chat-log')).innerText()).replace(/\s+/g, ' ').trim();
  const say = async (frame, who, text, expected) => {
    await frame.locator(`#${who}`).click();
    await sleep(800);
    await frame.locator(tid('agent-chat-input')).fill(text);
    await frame.locator(tid('agent-chat-send')).click();
    await waitFor(`${who}: ${expected}`, async () => (await chatText(frame)).includes(expected), 120_000);
    await sleep(1_500);
    return chatText(frame);
  };

  let frame = await enterApplication();
  const ids = await frame.evaluate(() => window.__chats);
  await note('entered signed out', { ids });
  await note('chat, agent', { log: await say(frame, 'agent', 'Are you there? (a68 agent)', SENTENCE) });
  await shot('1-chat-agent-signed-out');
  await note('chat, team member', { log: await say(frame, 'member', 'Use your tool, then answer. (a68 member)', SENTENCE) });
  await shot('2-chat-member-signed-out');

  // The agents area: the application's Agent activity, and each run it opens.
  const agentsArea = async (label) => {
    await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
    const rows = page.locator(tid('application-agent-run'));
    await waitFor('two runs in Agent activity', async () => (await rows.count()) >= 2);
    await sleep(2_000);
    const shown = await rows.evaluateAll(els => els.map(el => ({ status: el.getAttribute('data-status'), text: el.textContent.replace(/\s+/g, ' ').trim() })));
    await shot(`${label}-agent-activity`);
    return shown;
  };
  const openRunFromActivity = async (index, label, expected) => {
    await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
    const rows = page.locator(tid('application-agent-run'));
    await waitFor('two runs in Agent activity', async () => (await rows.count()) >= 2);
    await rows.nth(index).click();
    await waitFor(`the run view shows: ${expected}`, async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ').includes(expected), 120_000);
    await sleep(1_500);
    await shot(label);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const found = body.indexOf(expected);
    const has = async id => (await page.locator(tid(id)).count()) > 0;
    return { route: page.url().replace(frontendUrl, ''), aroundIt: body.slice(Math.max(0, found - 160), found + expected.length + 100),
      buttons: { continue: await has('turn-failure-continue'), openAgentRuntimes: await has('turn-failure-open-runtimes') } };
  };
  await note('agents area, signed out', { rows: await agentsArea('3') });
  await note('run view, first row', await openRunFromActivity(0, '4-run-view-first', CARD_TITLE));
  await note('run view, second row', await openRunFromActivity(1, '5-run-view-second', CARD_TITLE));

  // Settings → Agent Runtimes → Sign in.
  await page.goto(`${frontendUrl}/settings?section=agent-runtimes`, { waitUntil: 'domcontentloaded' });
  const row = page.locator(tid('runtime-codex_app_server'));
  await row.locator(tid('account-sign-in')).first().waitFor({ timeout: 180_000 });
  await shot('6-settings-signed-out');
  await row.locator(tid('account-sign-in')).first().click();
  await waitFor('Codex signed in on the page', async () => (await row.locator(tid('account-sign-in')).count()) === 0
    && (await gql('{ agentRuntimes { runtimeKind accounts { state } } }')).agentRuntimes.find(r => r.runtimeKind === 'codex_app_server').accounts[0].state === 'SIGNED_IN', 180_000);
  await sleep(2_000);
  await shot('7-settings-signed-in');
  await note('signed in', { row: (await row.innerText()).replace(/\s+/g, ' ').trim().slice(0, 300) });

  // Back to the application: the same conversations, sent again.
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  frame = await enterApplication();
  const idsAfter = await frame.evaluate(() => window.__chats);
  await note('entered again', { ids: idsAfter, same: JSON.stringify(ids) === JSON.stringify(idsAfter) });
  await note('chat, agent, after sign-in', { log: await say(frame, 'agent', 'And now? (a68 agent)', 'Answer to the agent') });
  await shot('8-chat-agent-answers');
  await note('chat, team member, after sign-in', { log: await say(frame, 'member', 'Use your tool, then answer. (a68 member)', TOOL_OUTPUT) });
  await shot('9-chat-member-answers');
  await note('agents area, after', { rows: await agentsArea('10') });
  await note('run view after, first row', await openRunFromActivity(0, '11-run-view-first-after', TOOL_OUTPUT));
  await note('run view after, second row', await openRunFromActivity(1, '12-run-view-second-after', 'Answer to the agent'));
  await note('result', { result: 'Pass' });
} catch (error) {
  failed = error;
  await note('result', { result: 'Fail', error: String(error?.stack ?? error).slice(0, 2000) });
  try { for (const [index, open] of (browser?.contexts().flatMap(c => c.pages()) ?? []).entries()) await open.screenshot({ path: path.join(evidence, `API-68-21-FAILURE-${index}.png`) }); } catch { /* gone */ }
} finally {
  const calls = await fs.readFile(path.join(work, 'codex-calls.log'), 'utf8').catch(() => '');
  await fs.writeFile(path.join(evidence, 'API-68-21-codex-calls.log'), calls);
  await browser?.close().catch(() => undefined);
  const below = children.flatMap(child => descendantsOf(child.pid));
  for (const child of children.reverse()) await stop(child);
  await sleep(2_000);
  const left = below.filter(pid => existsSync(`/proc/${pid}`));
  for (const pid of left) { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } }
  provider.closeAllConnections();
  provider.close();
  await note('cleanup', { userCodexAuthUnchanged: userAuthBefore === userAuthStamp(), stopped: children.length, descendants: below.length, killedAfterStop: left.length });
  process.exitCode = failed ? 1 : 0;
}
