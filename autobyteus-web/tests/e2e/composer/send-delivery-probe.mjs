#!/usr/bin/env node
// A message the user sends is never lost silently, in the real desktop renderer against a real node (autobyteus-540
// REQ-001…REQ-004, AC-002…AC-004, QR-001), and the message box sends to a working run without stopping it
// (autobyteus-925 REQ-011, AC-015).
//
// Stack (probe-owned, removed in `finally`): a built node (`autobyteus-server-ts/dist/app.js`) on a temp data root and HOME,
// with the scripted Antigravity CLI (`tests/fixtures/agy-failure-cli.mjs`: `HOLD_TURN` keeps a turn running until it is
// stopped, any other text is answered at once; a Stop ends the turn and the AGY program, not the run, autobyteus-925),
// `nuxt dev` (the desktop renderer) and fresh headless Chrome. Every `/ws/` socket of the page passes through the probe's
// wire (`fixtures/stop-generation-wire.mjs`): it logs each message and Stop with the node's answers and each snapshot's
// `input_state`, and can drop the page's whole path, lose a message on the way, or drop the path right after a message
// reached the node. No model, no keys. Messages are the user's own: typed in the composer and sent with its button.
//
// Cases (a standalone agent run, `agent`, and a Team member, `team`: the Team's coordinator, which the Team view focuses):
//   SDD-01 (agent), SDD-02 (team)  AC-002, REQ-001  `--rounds` times: the page's path drops and comes back, and the user
//          sends at once: the message leaves only after the node bound the new stream (after its `CONNECTED`; a Team
//          after its tree snapshot), the turn starts, no `SESSION_NOT_READY`, no notice. Each round ends with a Stop, so
//          the next message also goes to a run whose AGY program the Stop ended.
//   SDD-03 (agent)  AC-003  The message reached a live run's node and the path dropped before its answer: after the
//          rebind (its snapshot carries the run's input state) the message shows once, no notice, the box is empty.
//   SDD-04 (agent)  AC-003 (queued)  Another window starts a turn while this page, on a slower downlink, still shows the run
//          idle; the user sends; the node queues the message (its turn runs) and the path drops before the answer: the
//          rebind's snapshot carries the run's queued input, the message shows once, no notice.
//   SDD-05 (agent)  AC-003, AC-004 (a)  The message is lost on the way to a live run (active, idle): text (a), the message
//          gone from the conversation, its text back in the box, the run's status unchanged.
//   SDD-06 (agent)  AC-003, AC-004 (b)  The message is lost on the way to a terminated run (the node cannot say
//          its queued input): text (b), the text back in the box.
//   SDD-07 (agent)  AC-004 (a)  The path is down when the user sends: after the 10 s wait, text (a), the message gone, the
//          text back, the status the one before the loss, and Send enabled (autobyteus-541 AC-004).
//   SDD-13 (agent)  autobyteus-541 AC-004: the path down for 15 s and no send: the run's shown status stays the one before
//          the loss (a history refresh puts no Initializing on it); Send stays enabled.
//   SDD-08 (team)   AC-004 (b)  A Team member's message lost on the way: text (b), the text back, the member's status
//          unchanged.
//   SDD-09 (team)   AC-004 (a)  The path is down when the user sends to a Team member: the Team's 10 s wait ends with
//          text (a), the message gone, the text back; the status the one before the loss, Send enabled right after the
//          loss and after the notice (autobyteus-541 AC-004).
//   SDD-12 (team)   autobyteus-541 AC-004: the path down for 15 s and no send: the member's shown status stays the one
//          before the loss (no Initializing).
//   SDD-16 (team)   autobyteus-541 CRR-001 C-2: an in-app execution link to another member (what a Project Task's link pushes)
//          while an automatic recovery's hydration runs (its checkpoint read held 2.5 s): that member stays focused after
//          the commit.
//   SDD-17 (team)   autobyteus-541 AC-003: the user selects another member in the run tree while the recovery's hydration runs:
//          the reselect joins the recovery (no failed attempt) and the member the user chose is focused after the commit.
//   SDD-14 (team)   autobyteus-541 AC-001: a real gap: another window's message to the member, the wire withholding the
//          frame before its idle status (`fixtures/team-stream-gap.mjs`). With no reselect the page replaces its Team stream
//          within one attempt (≤ 3 s), shows the member's status as the node has it (Idle) and the other window's message,
//          shows no notice, and a message sent right after starts its turn on the new stream.
//   SDD-15 (team)   autobyteus-541 AC-002: the same gap with the node unreachable for the recovery's reads (its checkpoint
//          queries refused): a message sent meanwhile waits 10 s and comes back with text (a); the fifth failed attempt
//          shows "Live updates could not recover automatically…"; once the reads pass again, the next attempt recovers
//          and the notice goes.
//   SDD-10 (agent)  REQ-003, UC-001  A new run's first message with the path down: text (a), the text back; with the path
//          back, sending again starts the turn on the same new run.
//   SDD-11 (agent)  AC-003 (b), design residual  The message reached the node for a terminated run and the path
//          dropped before the answer: the rebind's snapshot comes before the run is active (no input state), so text (b)
//          and the text back; the node then runs the message and it shows once.
//   SDD-18 (agent), SDD-19 (team)  autobyteus-925 AC-015, REQ-011: the run works (a held turn). Empty box: Stop, and Enter
//          does nothing. Text typed: Send; Enter sends one message, the button a second; no Stop is sent, the box is empty
//          after each, the run stays Running and each message shows once. The button with an empty box then sends one Stop.
//   SDD-20 (agent)  autobyteus-925 AC-016, REQ-008, REQ-010: two messages wait for the held turn's end (this runtime
//          reads them only then) and the user presses Stop: each is shown once and answered, in the order sent, and the
//          run ends Idle without an error.
// Every notice is checked for run ids and internal words (`SESSION_NOT_READY`, stream, session, socket).
//
// Prerequisites: `pnpm -C autobyteus-server-ts build`; Chrome.
// Run: `pnpm -C autobyteus-web test:e2e:send-delivery --output-dir <fresh dir>` [--rounds 20] [--cases SDD-01,…]
//      [--browser-executable <path>]. About 10 minutes.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, ownerSocketUrl, redactCredentials, withNodeCredential } from '../fixtures/probe-node-access.mjs';
import { probeOutputDir, prepareOutputDir } from '../fixtures/probe-output-dir.mjs';
import { waitRunSocketReady } from '../fixtures/run-socket-ready.mjs';
import { createStopWire } from '../fixtures/stop-generation-wire.mjs';
import { makeTeamStreamGap, refuseTeamRecoveryReads, teamStreamGap, waitForTeamStreamReplacement } from '../fixtures/team-stream-gap.mjs';

attachToProbeProcess();
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const NodeWebSocket = require('ws');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'send-delivery', arg('output-dir')));
const rounds = Number(arg('rounds', '20'));
const selected = arg('cases') ? new Set(arg('cases').split(',')) : null;
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const TEXT_A = 'Your message was not sent: not connected to the node. It is back in the message box; send it again.';
const TEXT_B = 'The connection to the node was lost while sending. Your message is back in the message box; if it does not appear in the conversation, send it again.';
const STOP = 'Stop generation';
const STOPPING = 'Stopping…';
const SEND = 'Send message';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (label, predicate, ms = 30_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await predicate(); if (v) return v; } catch (e) { last = e; } await sleep(50); }
  throw new Error(`Timed out: ${label}${last ? ` (${last.message})` : ''}`);
};
const assert = (condition, message, details) => { if (!condition) throw Object.assign(new Error(message), { details }); };
const freePort = () => new Promise((resolve, reject) => { const s = net.createServer(); s.once('error', reject); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const exited = (c) => !c || c.exitCode !== null || c.signalCode !== null;
const stopGroup = async (child) => { if (exited(child)) return 'not running'; process.kill(-child.pid, 'SIGTERM'); try { await until('exit', () => exited(child), 15_000); return 'stopped'; } catch { process.kill(-child.pid, 'SIGKILL'); return 'killed'; } };
const segment = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const slug = (name) => segment(name).replace(/_/g, '-');
/** Words a notice must not contain (REQ-004, QR-001): a run id or an internal word. */
const internalWords = (text, runIds) => [/SESSION_NOT_READY/, /\bstream\b/i, /\bsession\b/i, /\bsocket\b/i, /AgentRun/]
  .filter((word) => word.test(text)).map(String).concat(runIds.filter((id) => id && text.includes(id)).map((id) => `run id ${id}`));

const stack = { dataRoot: '', backendUrl: '', frontendUrl: '', backend: null, frontend: null };
const evidence = { startedAt: new Date().toISOString(), node: process.version, rounds, result: 'Fail', cases: {}, browserErrors: [], cleanup: {} };
const wire = createStopWire();
const spawnLogged = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(outputDir, `${name}.log`), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.output = '';
  const take = (d) => { child.output += d; log.write(redactCredentials(String(d))); };
  child.stdout.on('data', take); child.stderr.on('data', take);
  return child;
};
const gql = async (query, variables = {}) => {
  const response = await fetch(`${stack.backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
  const body = await response.json(); if (!response.ok || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body)); return body.data;
};
const saveEvidence = () => fsp.writeFile(path.join(outputDir, 'evidence.json'), `${redactCredentials(JSON.stringify(evidence, null, 2))}\n`);

/** Another window's message on the run's own stream, as a second client sends it; resolves with the node's answer. */
const otherWindowSend = async (runId, content) => {
  const route = `agent/${runId}`;
  const socket = new NodeWebSocket(ownerSocketUrl(`${stack.backendUrl.replace(/^http/, 'ws')}/ws/${route}`));
  const frames = [];
  socket.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))); } catch { /* not JSON */ } });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  try {
    await waitRunSocketReady(frames, route);
    const id = randomUUID();
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content, message_id: id, dedupe_key: id, context_file_paths: [], image_urls: [] } }));
    const ack = await until('the other window\'s message answered', () => frames.find((f) => f.type === 'AGENT_COMMAND_ACK' && f.payload?.message_id === id), 30_000);
    await until('its turn running', () => frames.some((f) => JSON.stringify(f).includes('sleep 600 # HOLD_TURN')), 30_000);
    return { state: ack.payload.state ?? (ack.payload.accepted ? 'accepted' : 'rejected') };
  } finally { socket.close(); }
};

let browser; let page;
const runCase = async (id, fn) => {
  if (selected && !selected.has(id)) return;
  const started = Date.now();
  console.log(`[send-delivery] ${id} …`);
  try {
    evidence.cases[id] = { result: 'Pass', ...(await fn()), seconds: Math.round((Date.now() - started) / 1000) };
  } catch (error) {
    evidence.cases[id] = { result: 'Fail', error: error.message, details: error.details ?? null, seconds: Math.round((Date.now() - started) / 1000) };
    await page?.screenshot({ path: path.join(outputDir, `${id}-failure.png`) }).catch(() => undefined);
  } finally {
    if (wire.down) wire.up();
    wire.reset();
  }
  console.log(`[send-delivery] ${id} ${evidence.cases[id].result}${evidence.cases[id].error ? `: ${evidence.cases[id].error}` : ''}`);
  await saveEvidence();
};

try {
  stack.dataRoot = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'send-delivery-')));
  for (const dir of ['db', 'logs', 'memory', 'temp_workspace', 'workspace', 'home']) await fsp.mkdir(path.join(stack.dataRoot, dir));
  const backendPort = await freePort(); const frontendPort = await freePort();
  stack.backendUrl = `http://127.0.0.1:${backendPort}`; stack.frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = { APP_ENV: 'development',
    AUTOBYTEUS_SERVER_HOST: stack.backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(stack.dataRoot, 'temp_workspace') };
  await fsp.writeFile(path.join(stack.dataRoot, '.env'), `${Object.entries(backendEnv).map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
  stack.backend = spawnLogged(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', stack.dataRoot], serverDir,
    withNodeCredential({ PATH: process.env.PATH, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), HOME: path.join(stack.dataRoot, 'home'), ...backendEnv,
      ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), AGY_FAKE_CASE: 'linked_skills' }), 'backend');
  await until('backend health', async () => { if (exited(stack.backend)) throw new Error('backend exited'); return fetch(`${stack.backendUrl}/rest/health`).then((r) => r.ok).catch(() => false); }, 180_000);
  const ws = `ws://127.0.0.1:${backendPort}`;
  stack.frontend = spawnLogged('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AUTOBYTEUS_'))), NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1',
      BACKEND_NODE_BASE_URL: stack.backendUrl, BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
      BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await until('frontend', async () => { if (exited(stack.frontend)) throw new Error('Nuxt exited'); return (await fetch(stack.frontendUrl)).ok; }, 240_000);

  // Data, through the public API.
  const workspace = path.join(stack.dataRoot, 'workspace');
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } }).catch(() => undefined);
  const tag = randomUUID().slice(0, 4);
  const names = { agent: `Sender ${tag}`, lead: `Send Lead ${tag}`, mate: `Send Mate ${tag}`, team: `Send Team ${tag}` };
  // Each agent's own default launch is the scripted AGY, so a run the user starts from the tree (SDD-10) runs on it too.
  const agy = { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null };
  const def = async (name) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'assistant', description: name, instructions: 'Follow the request.', toolNames: [], defaultLaunchConfig: agy } })).createAgentDefinition.id;
  const ids = { agent: await def(names.agent), lead: await def(names.lead), mate: await def(names.mate) };
  ids.team = (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: { name: names.team, description: names.team,
    instructions: 'Work together.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: ids.lead, refScope: 'SHARED' }, { memberName: 'mate', ref: ids.mate, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const config = { workspaceRootPath: workspace, llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' };
  const run = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: ids.agent, ...config } })).createAgentRun;
  assert(run.success, run.message);
  const team = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: { teamDefinitionId: ids.team,
    teamConfigs: [{ teamAddress: '/', ...config }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: ids.lead, ...config }, { memberAddress: '/mate', agentDefinitionId: ids.mate, ...config }] } })).createAgentTeamRun;
  assert(team.success, team.message);
  const tree = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: team.teamRunId })).getTeamRunResumeConfig.executionTree;
  const leadRunId = tree.root_team.members.find((m) => m.address === '/lead').agent_run_id;
  const targets = {
    agent: { kind: 'agent', runId: run.runId, path: `/ws/agent/${run.runId}`, runIds: [run.runId] },
    team: { kind: 'team', teamRunId: team.teamRunId, agentRunId: leadRunId, path: `/ws/agent-team/${team.teamRunId}`, runIds: [team.teamRunId, leadRunId] },
  };
  evidence.runs = { agent: run.runId, team: team.teamRunId, lead: leadRunId };

  // The browser: the desktop window, every socket to its node through the wire.
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  await context.routeWebSocket((url) => url.port === String(backendPort) && url.pathname.startsWith('/ws/'), (route) => {
    const queued = [];
    let upstream = null;
    const link = wire.link({ url: route.url(), sendToPage: (m) => route.send(m), sendToNode: (m) => { if (upstream?.readyState === 1) upstream.send(m); else queued.push(m); },
      closePage: (code, reason) => route.close({ code, reason }), closeNode: () => upstream?.terminate() });
    if (!link) { route.close({ code: 1011, reason: 'path down' }); return; }
    upstream = new NodeWebSocket(route.url(), { headers: ownerHeaders({ origin: stack.frontendUrl }) });
    upstream.on('open', () => { for (const m of queued.splice(0)) upstream.send(m); });
    upstream.on('message', (data, isBinary) => { if (isBinary) { try { route.send(data); } catch { /* closed */ } } else link.fromNode(String(data)); });
    upstream.on('close', (code, reason) => {
      if (link.closed) return;
      link.closedByEnd('node');
      const sendable = code >= 1000 && code < 5000 && ![1005, 1006, 1015].includes(code);
      try { route.close(sendable ? { code, reason: String(reason) } : { code: 1011, reason: 'node closed' }); } catch { /* closed */ }
    });
    upstream.on('error', () => { if (!link.closed) { link.closedByEnd('node (error)'); try { route.close({ code: 1011, reason: 'node error' }); } catch { /* closed */ } } });
    route.onMessage((m) => link.fromPage(m));
    route.onClose(() => { link.closedByEnd('page'); upstream?.close(); });
  });
  page = await context.newPage();
  page.on('pageerror', (e) => evidence.browserErrors.push(`pageerror: ${e.message}`));
  const consoleLog = fs.createWriteStream(path.join(outputDir, 'console.log'));
  const consoleLines = [];
  page.on('console', (m) => consoleLines.push(m.text()));
  page.on('console', (m) => consoleLog.write(`${new Date().toISOString()} ${m.type()} ${redactCredentials(m.text()).slice(0, 600)}\n`));
  // A cold Nuxt dev server may reload once for dependency optimization; a not-delivered send logs its detail on purpose.
  page.on('console', (m) => { if (m.type() === 'error' && !/Outdated Optimize Dep|dynamically imported module|error caught during app initialization|Failed to load resource|Error sending user input/.test(m.text())) evidence.browserErrors.push(redactCredentials(m.text())); });
  await page.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'networkidle', timeout: 240_000 });
  await sleep(3000);
  await page.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'networkidle', timeout: 240_000 });
  await until('workspace row', async () => (await page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).count()) >= 1, 60_000);
  await page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first().click();

  const SCOPE = '[data-test="workspace-center-pane"]';
  const textarea = () => page.locator(`${SCOPE} textarea`).last();
  const primary = () => page.locator(`${SCOPE} button[aria-label="${SEND}"], ${SCOPE} button[aria-label="${STOP}"], ${SCOPE} button[aria-label="${STOPPING}"]`).last();
  const label = () => primary().getAttribute('aria-label').catch(() => null);
  const open = async (target) => {
    if (target.kind === 'agent') {
      const runRow = page.locator(`[data-test="workspace-agent-run-row"][data-run-id="${target.runId}"]`).first();
      if (!(await runRow.isVisible().catch(() => false))) await page.locator('[data-test="workspace-agent-row"]', { hasText: names.agent }).first().click();
      await runRow.click();
    } else {
      const teamRow = page.locator(`[data-test="workspace-team-row-${target.teamRunId}"]`).first();
      if (!(await teamRow.isVisible().catch(() => false))) await page.locator(`[data-test="workspace-team-definition-row-${slug(names.team)}"]`).first().click();
      await teamRow.click();
    }
    await until('composer', async () => (await textarea().count()) >= 1, 30_000);
    await sleep(1500);
  };
  /** The view: its header (name and status), the notice, the box's text, and how often `marker` shows in the conversation. */
  const view = (marker) => page.evaluate(({ scope, marker }) => {
    const root = document.querySelector(scope);
    const lines = (root?.innerText ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
    const notice = document.querySelector('[data-test="message-not-delivered"]');
    const areas = [...(root?.querySelectorAll('textarea') ?? [])];
    let count = 0;
    if (root && marker) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement?.closest('textarea')) continue;
        if (node.textContent.includes(marker)) count += 1;
      }
    }
    return { head: lines.slice(0, 3), status: lines[2] ?? null, notice: notice ? { certainty: notice.querySelector('[data-certainty]')?.getAttribute('data-certainty') ?? null,
      text: notice.querySelector('[data-test="message-not-delivered-text"]')?.textContent?.trim() ?? null } : null,
    draft: areas.at(-1)?.value ?? null, count };
  }, { scope: SCOPE, marker });
  /** The conversation's turns as shown: who speaks, what the turn reads, and whether it still waits ("Queued"). */
  const turns = () => page.evaluate((scope) => [...document.querySelectorAll(`${scope} .conv-turn`)].map((turn) => ({
    user: turn.classList.contains('conv-turn-user'), text: turn.innerText.replace(/\s+/g, ' ').trim(), waiting: Boolean(turn.querySelector('[role="status"]')),
  })), SCOPE);
  const typeAndSend = async (text) => {
    await until('Send enabled', async () => { await textarea().fill(text); await sleep(150); return (await label()) === SEND && primary().isEnabled(); }, 60_000);
    await primary().click();
  };
  /** A held turn started (the scripted AGY's held step reached the page) and Stop is offered. */
  const held = (since) => until('the held turn', async () => wire.holds.some((h) => h.at >= since) && (await label()) === STOP && primary().isEnabled(), 60_000);
  /** One Stop, and the status leaves Running. */
  const stopRun = async () => {
    for (let i = 0; i < 3 && (await label()) === STOP; i += 1) { await primary().click().catch(() => undefined); await sleep(1500); }
    await until('Stop gone', async () => ![STOP, STOPPING].includes(await label()), 30_000).catch(() => undefined);
    await sleep(800);
  };
  /** Ends the run, so that the next message restores it. A Stop ends only the AGY run's program (autobyteus-925). */
  const takeOffline = async (target) => {
    const ended = (await gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: target.runId })).terminateAgentRun;
    assert(ended.success, 'the run was terminated', ended);
    await until('the run offline', async () => (await view()).status === 'Offline', 30_000);
    await sleep(1500);
  };
  /** A message answered at once: the run is live (active and idle). */
  const wake = async (marker) => {
    await typeAndSend(`PLAIN wake ${marker}`);
    await until('the run idle and live', async () => (await view()).status === 'Idle', 30_000);
    await sleep(1500);
  };
  const waitNotice = (ms = 20_000) => until('the notice', async () => (await view()).notice, ms);
  const dismiss = async () => { const b = page.locator('[data-test="message-not-delivered-dismiss"]'); if (await b.count()) await b.click(); };
  const frames = (from, since) => wire.since(from).map((f) => `${f.at - since} L${f.link} ${f.dir} ${f.url.split('/').slice(0, 3).join('/')} ${f.type}${f.state ? ` ${f.state}` : ''}${f.code ? ` ${f.code}` : ''}${f.status ? ` ${f.status}` : ''}${f.inputState !== undefined ? ` input_state=${JSON.stringify(f.inputState)}` : ''}${f.note ? ` (${f.note})` : ''}`);
  const notReady = (from) => wire.since(from).filter((f) => f.type === 'ERROR' && f.code === 'SESSION_NOT_READY').length;
  /** Did the message leave on a bound stream: after that link's CONNECTED (agent) or its tree snapshot (Team)? */
  const sentBound = (from, target) => wire.since(from).filter((f) => f.dir === 'up' && f.type === 'SEND_MESSAGE' && f.url === target.path).map((s) => ({
    link: s.link, bound: wire.log.some((f) => f.link === s.link && f.dir === 'down' && (target.kind === 'agent' ? f.type === 'CONNECTED' : f.type === 'RUN_TREE_SNAPSHOT') && f.at <= s.at) }));

  /**
   * The page's path down for 15 s and no send: the shown status, sampled every 200 ms, stays the one before the loss, and
   * Send stays enabled for a typed draft (autobyteus-541 AC-004, DEC-002; on the base, a history refresh turned it
   * Initializing, which disables Send). The draft is typed first: an empty box disables Send on its own.
   */
  const pathDownControl = async (target, waitBack) => {
    await dismiss();
    await textarea().fill('a draft typed while the path is down');
    await sleep(300);
    const beforeCut = await view();
    wire.cut('the page\'s path is down');
    const at = Date.now();
    const timeline = [[0, beforeCut.status]];
    let sendDisabledAt = null;
    while (Date.now() - at < 15_000) {
      const v = await view();
      if (timeline.at(-1)[1] !== v.status) timeline.push([Date.now() - at, v.status]);
      if (sendDisabledAt === null && (await label()) === SEND && !(await primary().isEnabled().catch(() => false))) sendDisabledAt = Date.now() - at;
      await sleep(200);
    }
    const upAt = Date.now();
    wire.up();
    await until('the stream back', async () => wire.log.some((f) => f.at >= upAt && f.dir === 'down' && f.url === target.path && f.type === waitBack), 90_000).catch(() => undefined);
    await sleep(2000);
    await textarea().fill('');
    const details = { beforeCut: beforeCut.status, timeline, sendDisabledAt, afterUp: (await view()).status };
    assert(timeline.length === 1 && !timeline.some(([, status]) => status === 'Initializing'), 'the shown status stays the one before the loss for 15 s (no Initializing)', details);
    assert(sendDisabledAt === null, 'Send stays enabled for the typed draft while the path is down', details);
    return details;
  };

  /**
   * A held turn is running; the user sends two messages from the box, Enter for the first and the button for the second
   * (autobyteus-925 AC-015). Returns the frame counter since before them and their markers. `ask` stands before each
   * marker, for a case whose replies must quote the message they answer.
   */
  const twoWhileWorking = async (target, id, ask = '') => {
    await dismiss();
    await textarea().fill('');
    await wake(id);
    const since = Date.now();
    await typeAndSend(`HOLD_TURN work-${id}`);
    await held(since);
    await sleep(1000);
    const from = wire.log.length;
    const up = (type) => wire.since(from).filter((f) => f.dir === 'up' && f.type === type && f.url === target.path).length;
    const state = async () => {
      const v = await view();
      return { label: await label(), status: v.status, draft: v.draft, notice: v.notice, sends: up('SEND_MESSAGE'), stops: up('INTERRUPT_GENERATION') };
    };

    await textarea().focus();
    await page.keyboard.press('Enter');
    await sleep(1500);
    const emptyEnter = await state();
    assert(emptyEnter.label === STOP && emptyEnter.status === 'Running' && emptyEnter.sends === 0 && emptyEnter.stops === 0,
      'empty box: Stop; Enter sends nothing and stops nothing', emptyEnter);

    const first = `first-${id}-${tag}`; const second = `second-${id}-${tag}`;
    const typed = async (text) => {
      await textarea().pressSequentially(text);
      await until('the button is Send', async () => (await label()) === SEND && primary().isEnabled(), 10_000);
    };
    const sent = (count) => until(`message ${count} sent, the box empty`, async () => up('SEND_MESSAGE') === count && (await view()).draft === '' && (await label()) === STOP, 10_000);
    await typed(`PLAIN ${ask}${first}`);
    await page.keyboard.press('Enter');
    await sent(1);
    await typed(`PLAIN ${ask}${second}`);
    await primary().click();
    await sent(2);
    await sleep(2000);
    return { from, up, state, first, second, emptyEnter };
  };
  /** The user's Stop: the button with the empty box. */
  const pressStop = async (up) => {
    await primary().click();
    await until('one Stop sent, the run no longer working', async () => up('INTERRUPT_GENERATION') === 1 && ![STOP, STOPPING].includes(await label()), 30_000);
  };
  const sendWhileWorking = async (target, id) => {
    const { from, up, state, first, second, emptyEnter } = await twoWhileWorking(target, id);
    const working = { ...(await state()), shown: [(await view(first)).count, (await view(second)).count] };
    // A standalone agent's stream answers each message; a Team's answers only a refusal (an ERROR).
    const answers = wire.since(from).filter((f) => f.dir === 'node' && f.type === 'AGENT_COMMAND_ACK' && f.url === target.path)
      .map((f) => ({ state: f.state, code: f.code }));
    const errors = wire.since(from).filter((f) => f.dir === 'down' && f.type === 'ERROR' && f.url === target.path).map((f) => f.code);
    await shot(`${id}-two-messages-while-working`);
    assert(working.label === STOP && working.status === 'Running' && working.stops === 0 && !working.notice,
      'the run keeps working: Stop, Running, no Stop sent, no notice', { working, answers });
    assert(working.shown[0] === 1 && working.shown[1] === 1, 'each message shows once', { working, answers });
    assert(!errors.length && answers.every((a) => !a.code) && (target.kind === 'team' || answers.length === 2),
      'the node took both messages', { working, answers, errors });
    await pressStop(up);
    await stopRun();
    return { emptyEnter, working, answers };
  };

  for (const kind of ['agent', 'team']) {
    const target = targets[kind];
    const ids = kind === 'agent' ? ['SDD-01', 'SDD-03', 'SDD-04', 'SDD-05', 'SDD-06', 'SDD-13', 'SDD-07', 'SDD-10', 'SDD-11', 'SDD-18', 'SDD-20'] : ['SDD-02', 'SDD-08', 'SDD-12', 'SDD-09', 'SDD-14', 'SDD-15', 'SDD-16', 'SDD-17', 'SDD-19'];
    if (selected && !ids.some((id) => selected.has(id))) continue;
    await open(target);
    // The first message starts the run's runtime.
    await typeAndSend(`hello ${kind}`);
    await sleep(4000);

    await runCase(kind === 'agent' ? 'SDD-01' : 'SDD-02', async () => {
      const results = [];
      for (let round = 1; round <= rounds; round += 1) {
        const marker = `${kind}-reconnect-${round}`;
        const from = wire.log.length; const since = Date.now();
        wire.blip('a forced reconnect');
        // The user sends at once, while the page reconnects.
        await textarea().fill(`HOLD_TURN ${marker}`);
        await until('Send enabled', async () => (await label()) === SEND && primary().isEnabled(), 30_000);
        await primary().click();
        let started = true;
        await held(since).catch(() => { started = false; });
        const v = await view(marker);
        results.push({ round, started, notReady: notReady(from), sends: sentBound(from, target), notice: v.notice, count: v.count, frames: started ? undefined : frames(from, since) });
        if (!started) break;
        await stopRun();
      }
      const bad = results.filter((r) => !r.started || r.notReady || r.notice || !r.sends.length || r.sends.some((s) => !s.bound));
      assert(!bad.length, 'every send after a reconnect left on a bound stream, started its turn; no SESSION_NOT_READY, no notice', { bad, results });
      return { rounds: results.length, sends: results.reduce((n, r) => n + r.sends.length, 0), results };
    });

    if (kind === 'agent') {
      await runCase('SDD-03', async () => {
        await wake('SDD-03');
        const marker = `delivered-${tag}`;
        const from = wire.log.length; const since = Date.now();
        wire.dropAfterNextSend = true;
        await typeAndSend(`PLAIN ${marker}`);
        await until('dropped and back', async () => wire.since(from).some((f) => f.type === 'DROPPED') && wire.since(from).some((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down'), 30_000);
        await sleep(3000);
        const v = await view(marker);
        const snapshot = wire.since(from).find((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down');
        const details = { view: v, snapshotInputState: snapshot?.inputState, frames: frames(from, since) };
        assert(snapshot?.inputState && snapshot.inputState !== 'absent', 'the live run\'s rebind snapshot carries its input state', details);
        assert(v.count === 1 && !v.notice && !v.draft, 'the message the node had shows once; no notice; the box empty', details);
        return details;
      });

      await runCase('SDD-04', async () => {
        const marker = `queued-${tag}`;
        const before = await view();
        wire.extraToPageMs = 3000;
        const other = await otherWindowSend(target.runId, `HOLD_TURN other-window-${tag}`);
        const from = wire.log.length; const since = Date.now();
        const labelWhenSent = await label();
        wire.dropAfterNextSend = true;
        await typeAndSend(`PLAIN ${marker}`);
        await until('the drop', async () => wire.since(from).some((f) => f.type === 'DROPPED'), 30_000);
        wire.extraToPageMs = 0;
        await until('the rebind snapshot', async () => wire.since(from).some((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down'), 30_000);
        await sleep(3000);
        const v = await view(marker);
        const snapshot = wire.since(from).find((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down');
        await shot('SDD-04-queued-shown');
        await stopRun();
        await sleep(3000);
        const details = { before: before.status, other, labelWhenSent, view: v, snapshotInputState: snapshot?.inputState ?? null, frames: frames(from, since) };
        assert(other.state === 'accepted' && labelWhenSent === SEND, 'another window started a turn while this page still showed the run idle', details);
        assert(snapshot?.inputState && snapshot.inputState.entries.some((e) => e.startsWith('queued:')), 'the rebind snapshot carries the run\'s queued input with the message', details);
        assert(v.count === 1 && !v.notice, 'the queued message shows once; no notice', details);
        return details;
      });

      await runCase('SDD-05', async () => {
        await dismiss();
        await wake('SDD-05');
        const marker = `lost-live-${tag}`;
        const before = await view();
        const from = wire.log.length; const since = Date.now();
        wire.loseNextSend = true;
        await typeAndSend(`PLAIN ${marker}`);
        await waitNotice();
        await sleep(1500);
        const v = await view(marker);
        await shot('SDD-05-text-a');
        const details = { before: before.status, view: v, frames: frames(from, since) };
        assert(v.notice?.certainty === 'not_sent' && v.notice.text === TEXT_A, 'text (a)', details);
        assert(v.count === 0 && v.draft === `PLAIN ${marker}` && v.status === before.status, 'the message gone; its text back in the box; the status unchanged', details);
        assert(!internalWords(v.notice.text, target.runIds).length, 'no run id or internal word', details);
        return details;
      });

      await runCase('SDD-06', async () => {
        await dismiss();
        await textarea().fill('');
        await takeOffline(target);
        const marker = `lost-stopped-${tag}`;
        const before = await view();
        const from = wire.log.length; const since = Date.now();
        wire.loseNextSend = true;
        await typeAndSend(`PLAIN ${marker}`);
        await waitNotice();
        await sleep(1500);
        const v = await view(marker);
        await shot('SDD-06-text-b');
        const snapshot = wire.since(from).find((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down');
        const details = { before: before.status, view: v, snapshotInputState: snapshot?.inputState, frames: frames(from, since) };
        assert(v.notice?.certainty === 'unknown' && v.notice.text === TEXT_B, 'text (b): the node could not say its queued input', details);
        assert(snapshot && snapshot.inputState === null, 'the rebind snapshot of the stopped run carries no input state', details);
        assert(v.draft === `PLAIN ${marker}` && v.status === before.status, 'its text back in the box; the status unchanged', details);
        return details;
      });

      await runCase('SDD-13', () => pathDownControl(target, 'AGENT_STREAM_SNAPSHOT'));

      await runCase('SDD-07', async () => {
        await dismiss();
        await textarea().fill('');
        const marker = `not-bound-${tag}`;
        const beforeCut = await view();
        const from = wire.log.length; const since = Date.now();
        wire.cut('the page\'s path is down');
        await sleep(500);
        // The status the send must leave as it is: the one shown when the user sends.
        const before = await view();
        await typeAndSend(`PLAIN ${marker}`);
        const sentAt = Date.now();
        await waitNotice(30_000);
        const noticeAfterMs = Date.now() - sentAt;
        await sleep(500);
        const v = await view(marker);
        const sendAfterNotice = { label: await label(), enabled: await primary().isEnabled().catch(() => null) };
        await shot('SDD-07-not-bound');
        const upAt = Date.now();
        wire.up();
        await until('this run\'s stream rebound', async () => wire.log.some((f) => f.at >= upAt && f.dir === 'down' && f.url === target.path && f.type === 'AGENT_STREAM_SNAPSHOT'), 90_000).catch(() => undefined);
        const details = { beforeCut: beforeCut.status, before: before.status, view: v, sendAfterNotice, noticeAfterMs, sent: wire.since(from).filter((f) => f.dir === 'up' && f.type === 'SEND_MESSAGE').length, frames: frames(from, since).slice(0, 40) };
        assert(v.notice?.certainty === 'not_sent' && v.notice.text === TEXT_A && noticeAfterMs >= 9_000, 'after the 10 s wait: text (a)', details);
        assert(details.sent === 0 && v.count === 0 && v.draft === `PLAIN ${marker}` && v.status === before.status, 'nothing sent; the message gone; the text back; the status unchanged', details);
        // autobyteus-541 AC-004: the status is the one before the loss, and the text can be sent again.
        assert(v.status === beforeCut.status && sendAfterNotice.label === SEND && sendAfterNotice.enabled === true, 'the status the one before the loss; Send enabled after the notice', details);
        return details;
      });

      await runCase('SDD-10', async () => {
        await dismiss();
        await textarea().fill('');
        // A new run of the same agent, from its row in the Workspaces tree.
        const agentRow = page.locator('[data-test="workspace-agent-row"]', { hasText: names.agent }).first();
        await agentRow.hover();
        await agentRow.locator('xpath=..').locator('button[title="New run with this agent"]').first().click({ force: true });
        await until('a new draft composer', async () => (await textarea().inputValue()) === '' && (await view()).count === 0, 30_000);
        await sleep(1500);
        const marker = `first-${tag}`;
        const from = wire.log.length; const since = Date.now();
        wire.cut('the page\'s path is down');
        await sleep(300);
        await typeAndSend(`HOLD_TURN ${marker}`);
        await waitNotice(40_000);
        const first = await view(marker);
        await shot('SDD-10-first-not-delivered');
        // A mounted Team's shown member has its own agent stream (autobyteus-688 C-6), retried with its Team's stream: not the new run.
        const refused = wire.since(from).filter((f) => f.type === 'REFUSED (path down)' && f.url.startsWith('/ws/agent/') && !f.url.endsWith(target.runId)
          && !targets.team.runIds.some((id) => f.url.endsWith(id))).map((f) => f.url);
        const upAt = Date.now();
        wire.up();
        await until('the new run\'s stream bound', async () => wire.log.some((f) => f.at >= upAt && f.dir === 'down' && f.type === 'CONNECTED' && refused.includes(f.url)), 90_000).catch(() => undefined);
        await sleep(1500);
        const again = Date.now();
        await until('Send enabled', async () => (await label()) === SEND && primary().isEnabled(), 30_000);
        await primary().click();
        // The node takes the message on the same run and starts its turn (the run's runtime is whatever the new-run
        // draft chose; the turn's own outcome is not this case's subject).
        const onRun = (f) => f.at >= again && refused.includes(f.url);
        await until('the resend answered and its turn started', async () => wire.log.some((f) => onRun(f) && f.dir === 'node' && f.type === 'AGENT_COMMAND_ACK')
          && wire.log.some((f) => onRun(f) && f.type === 'TURN_STARTED'), 60_000).catch(() => undefined);
        const answers = wire.log.filter((f) => onRun(f) && f.dir === 'node' && f.type === 'AGENT_COMMAND_ACK').map((f) => f.state);
        const started = wire.log.some((f) => onRun(f) && f.type === 'TURN_STARTED');
        const second = await view(marker);
        const sentOn = wire.log.filter((f) => f.at >= again && f.dir === 'up' && f.type === 'SEND_MESSAGE').map((f) => f.url);
        await shot('SDD-10-resend-started');
        await stopRun();
        const details = { first, refused: [...new Set(refused)], second, answers, started, sentOn, frames: frames(from, since).slice(0, 60) };
        assert(first.notice?.certainty === 'not_sent' && first.notice.text === TEXT_A && first.draft === `HOLD_TURN ${marker}`, 'the first message not delivered: text (a), its text back', details);
        assert(details.refused.length >= 1 && new Set(details.refused).size === 1, 'the new run\'s stream (one run) was tried while the path was down', details);
        assert(started && answers[0] === 'accepted' && sentOn.length === 1 && sentOn[0] === details.refused[0] && !second.notice, 'sending again: the node takes it on the same new run and starts its turn; the notice cleared', details);
        return details;
      });

      await runCase('SDD-11', async () => {
        // A message to a terminated run reaches the node, which starts restoring the run; the path drops before
        // the answer. The rebind's snapshot comes while the run is not active yet, so it carries no input state: the
        // page cannot tell, and says so (text (b)) with the text back; the node then runs the message, which shows once.
        await dismiss();
        await open(target);
        await takeOffline(target);
        const marker = `delivered-offline-${tag}`;
        const from = wire.log.length; const since = Date.now();
        wire.dropAfterNextSend = true;
        await typeAndSend(`PLAIN ${marker}`);
        await until('the drop and the rebind snapshot', async () => wire.since(from).some((f) => f.type === 'DROPPED')
          && wire.since(from).some((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down'), 30_000);
        await sleep(5000);
        const v = await view(marker);
        await shot('SDD-11-offline-after-rebind');
        const snapshots = wire.since(from).filter((f) => f.type === 'AGENT_STREAM_SNAPSHOT' && f.url === target.path && f.dir === 'down').map((f) => f.inputState);
        // Which way the page decided depends on whether the rebind's first snapshot came before the run was active again.
        const branch = snapshots[0] === null ? 'no input state at the rebind' : 'input state at the rebind';
        const details = { branch, view: v, snapshots, frames: frames(from, since) };
        if (snapshots[0] === null) {
          assert(v.notice?.certainty === 'unknown' && v.notice.text === TEXT_B && v.draft === `PLAIN ${marker}`, 'the node could not say: text (b), the text back', details);
        } else {
          assert(!v.notice && !v.draft, 'the node said it has the message: no notice, the box empty', details);
        }
        assert(v.count === 1, 'the node had the message: it shows once (with (b), after its draft came back: design risk)', details);
        return details;
      });

      await runCase('SDD-18', () => sendWhileWorking(target, 'SDD-18'));

      await runCase('SDD-20', async () => {
        // The scripted CLI answers `ECHO_INPUT` with what it got, so each reply names the message it answers.
        const { from, up, state, first, second } = await twoWhileWorking(target, 'SDD-20', 'ECHO_INPUT ');
        await pressStop(up);
        const placeOf = (list, marker) => {
          const sent = list.flatMap((turn, i) => (turn.user && turn.text.includes(marker) ? [i] : []));
          const replies = list.flatMap((turn, i) => (!turn.user && turn.text.includes('ECHO:') && turn.text.includes(marker) ? [i] : []));
          return { sent, replies, waiting: sent.some((i) => list[i].waiting) };
        };
        const answered = async () => { const list = await turns(); return [first, second].every((m) => placeOf(list, m).replies.length) && (await view()).status === 'Idle'; };
        await until('both waiting messages answered, the run idle', answered, 30_000).catch(() => undefined);
        await sleep(3000);
        const list = await turns();
        const [a, b] = [placeOf(list, first), placeOf(list, second)];
        const after = { ...(await state()), shown: [a, b] };
        const errors = wire.since(from).filter((f) => f.dir === 'down' && f.type === 'ERROR' && f.url === target.path).map((f) => `${f.code}: ${f.message}`);
        await shot('SDD-20-after-stop');
        const details = { after, errors, conversation: list.slice(-8).map((t) => `${t.user ? 'user' : 'agent'}${t.waiting ? ' (waiting)' : ''}: ${t.text.slice(0, 140)}`) };
        await stopRun();
        assert([a, b].every((m) => m.sent.length === 1 && !m.waiting && m.replies.length === 1), 'each waiting message is shown once, waits no more and is answered once', details);
        assert(a.sent[0] < a.replies[0] && a.replies[0] < b.sent[0] && b.sent[0] < b.replies[0], 'they are answered in the order they were sent', details);
        assert(after.status === 'Idle' && ![STOP, STOPPING].includes(after.label) && !after.draft && !after.notice && !errors.length
          && !list.some((turn) => turn.text.includes('Error Occurred')), 'the run ends Idle, with no error and nothing back in the box', details);
        return details;
      });
    } else {
      await runCase('SDD-08', async () => {
        const marker = `team-lost-${tag}`;
        const before = await view();
        const from = wire.log.length; const since = Date.now();
        wire.loseNextSend = true;
        await typeAndSend(`PLAIN ${marker}`);
        await waitNotice();
        await sleep(3000);
        const v = await view(marker);
        await shot('SDD-08-team-text-b');
        const details = { before: before.status, view: v, frames: frames(from, since) };
        assert(v.notice?.certainty === 'unknown' && v.notice.text === TEXT_B, 'text (b)', details);
        assert(v.draft === `PLAIN ${marker}` && v.status === before.status, 'the text back; the member\'s status unchanged (no Error)', details);
        assert(!internalWords(v.notice.text, target.runIds).length, 'no run id or internal word', details);
        return details;
      });

      await runCase('SDD-12', () => pathDownControl(target, 'RUN_TREE_SNAPSHOT'));

      await runCase('SDD-09', async () => {
        await dismiss();
        await textarea().fill('');
        const marker = `team-timeout-${tag}`;
        const beforeCut = await view();
        const from = wire.log.length; const since = Date.now();
        wire.cut('the page\'s path is down');
        // The user sends right after the loss (on the base, the loss turned the member Initializing within ~1 s and disabled
        // Send: 540 FU-003, fixed by autobyteus-541 D-C1).
        await sleep(500);
        const before = await view();
        // The message typed: Send is read with text in the box (an empty box disables it on its own).
        await textarea().fill(`PLAIN ${marker}`);
        await sleep(300);
        const sendable = { label: await label(), enabled: await primary().isEnabled().catch(() => null) };
        assert(sendable.label === SEND && sendable.enabled === true, 'Send enabled right after the loss', { beforeCut: beforeCut.status, before: before.status, sendable });
        await primary().click();
        const sentAt = Date.now();
        const timeline = [];
        const watch = setInterval(() => { view().then((v) => { const last = timeline.at(-1); if (!last || last[1] !== v.status) timeline.push([Date.now() - sentAt, v.status]); }).catch(() => undefined); }, 200);
        await waitNotice(30_000).finally(() => clearInterval(watch));
        const noticeAfterMs = Date.now() - sentAt;
        const v = await view(marker);
        const sendAfterNotice = { label: await label(), enabled: await primary().isEnabled().catch(() => null) };
        await shot('SDD-09-team-text-a');
        const upAt = Date.now();
        wire.up();
        await until('the Team stream back', async () => wire.log.some((f) => f.at >= upAt && f.dir === 'down' && f.url === target.path && f.type === 'RUN_TREE_SNAPSHOT'), 90_000).catch(() => undefined);
        await sleep(2000);
        const afterUp = { status: (await view()).status, label: await label(), enabled: await primary().isEnabled().catch(() => null) };
        const details = { beforeCut: beforeCut.status, before: before.status, timeline, sendable, view: v, sendAfterNotice, afterUp, noticeAfterMs, sent: wire.since(from).filter((f) => f.dir === 'up' && f.type === 'SEND_MESSAGE').length };
        assert(v.notice?.certainty === 'not_sent' && v.notice.text === TEXT_A && noticeAfterMs >= 9_000, 'the Team\'s 10 s wait ends with text (a)', details);
        assert(details.sent === 0 && v.count === 0 && v.draft === `PLAIN ${marker}`, 'nothing sent; the message gone; the text back', details);
        // autobyteus-541 AC-004: the status is the one before the loss throughout, and Send is enabled before and after.
        assert(v.status === beforeCut.status && before.status === beforeCut.status && timeline.every(([, status]) => status === beforeCut.status),
          'the status the one before the loss throughout (never Initializing or Error)', details);
        assert(sendable.label === SEND && sendable.enabled === true && sendAfterNotice.label === SEND && sendAfterNotice.enabled === true,
          'Send enabled right after the loss and after the notice', details);
        return details;
      });

      await runCase('SDD-14', async () => {
        await dismiss();
        await textarea().fill('');
        const marker = `gap-${tag}`;
        const before = await view();
        const gap = await teamStreamGap({ wire, socketBase: stack.backendUrl.replace(/^http/, 'ws'), teamRunId: target.teamRunId,
          agentRunId: target.agentRunId, content: `PLAIN ${marker}`, until, consoleLines });
        await until('the other window\'s message in the view', async () => (await view(marker)).count >= 1, 30_000).catch(() => undefined);
        const after = await view(marker);
        const recoveryNotice = await page.locator('[role="alert"]', { hasText: 'Live updates could not recover automatically' }).count();
        await shot('SDD-14-team-recovered');
        // A message right after goes on the new stream and starts its turn.
        const from = wire.log.length;
        await typeAndSend(`PLAIN after-${marker}`);
        await until('the reply after the gap', async () => (await view(`after-${marker}`)).count >= 1 && (await view()).status === 'Idle', 30_000).catch(() => undefined);
        const sentAfter = await view(`after-${marker}`);
        const sends = wire.since(from).filter((f) => f.dir === 'up' && f.type === 'SEND_MESSAGE' && f.url === target.path);
        const details = { gap, before: before.status, after, recoveryNotice, sentAfter, sends: sends.map((f) => f.link) };
        assert(gap.gapSeen, 'the page saw the gap', details);
        assert(gap.failedAttempts === 0 && gap.recoveredAfterMs <= 3_000, 'recovered by itself within one attempt (≤ 3 s), with no reselect', details);
        assert(after.status === 'Idle' && after.count >= 1 && !after.notice && recoveryNotice === 0, 'the node\'s status (Idle) and the other window\'s message; no notice', details);
        assert(sends.length === 1 && sends[0].link === gap.replacementLink && sentAfter.count >= 1 && !sentAfter.notice, 'a message right after went on the new stream and was answered', details);
        return details;
      });

      await runCase('SDD-15', async () => {
        await dismiss();
        await textarea().fill('');
        const marker = `exhausted-${tag}`;
        const EXHAUSTED = 'Live updates could not recover automatically. Select this Team member again to reload the complete conversation.';
        const exhausted = () => page.locator('[role="alert"]', { hasText: EXHAUSTED }).count();
        const reads = await refuseTeamRecoveryReads(page);
        let released = false;
        try {
          const gap = await makeTeamStreamGap({ wire, socketBase: stack.backendUrl.replace(/^http/, 'ws'), teamRunId: target.teamRunId,
            agentRunId: target.agentRunId, content: `PLAIN ${marker}`, until, consoleLines, withhold: 'first' });
          // A message while the stream recovers (the member still shows Idle, its last status): it waits for the recovered stream (10 s), then comes back with text (a).
          await sleep(1_000);
          await textarea().fill(`PLAIN during-${marker}`);
          await sleep(300);
          const sendable = { label: await label(), enabled: await primary().isEnabled().catch(() => null) };
          await primary().click();
          const sentAt = Date.now();
          await waitNotice(30_000);
          const noticeAfterMs = Date.now() - sentAt;
          const during = await view(`during-${marker}`);
          await until('the recovery notice', async () => (await exhausted()) > 0, 45_000).catch(() => undefined);
          const noticeAfterGapMs = Date.now() - gap.withheld.at;
          const failuresAtNotice = consoleLines.slice(gap.consoleFrom).filter((line) => line.includes('Team stream recovery of')).length;
          const shownStatus = (await view()).status;
          await shot('SDD-15-team-recovery-exhausted');
          // The node answers the reads again: the next attempt recovers, and the notice goes.
          await reads.release();
          released = true;
          const recovery = await waitForTeamStreamReplacement(gap, { wire, until, consoleLines, timeoutMs: 60_000 });
          await until('the notice gone', async () => (await exhausted()) === 0, 10_000).catch(() => undefined);
          // C-6: the member's conversation is its own stream's; the recovery rebuilt the view, and the member's stream reopens
          // on the rebuilt context, so the other window's message shows at that stream's first snapshot (CRR-013).
          await until('the other window\'s message in the member\'s view', async () => (await view(marker)).count >= 1, 30_000).catch(() => undefined);
          const after = await view(marker);
          const details = { refusedReads: reads.refused(), failuresAtNotice, noticeAfterGapMs, shownStatus, sendable, noticeAfterMs,
            during: { status: during.status, notice: during.notice, draft: during.draft, count: during.count },
            recovery, after: { status: after.status, notice: after.notice, count: after.count }, noticeAfterRecovery: await exhausted() };
          assert(sendable.label === SEND && sendable.enabled === true && during.notice?.certainty === 'not_sent' && during.notice.text === TEXT_A
            && noticeAfterMs >= 9_000 && during.draft === `PLAIN during-${marker}` && during.count === 0, 'a message while recovering: text (a) after the 10 s wait, the text back', details);
          assert(failuresAtNotice === 5 && noticeAfterGapMs >= 13_000, 'the notice after the fifth failed attempt (not before)', details);
          // REQ-002: while it recovers, the member keeps its last known status (Idle: the withheld frame was the turn's first).
          assert(shownStatus === 'Idle' && during.status === 'Idle', 'the member keeps its last known status while the stream recovers', details);
          assert(details.noticeAfterRecovery === 0 && after.status === 'Idle' && after.count >= 1, 'once the reads pass, the recovery succeeds and the notice goes', details);
          return details;
        } finally {
          if (!released) await reads.release();
        }
      });

      // SDD-16 (CRR-001 C-2): an in-app execution link to another member while an automatic recovery's hydration runs (its
      // checkpoint read held 2.5 s, to widen the 100–500 ms window): that member stays focused after the commit.
      await runCase('SDD-16', async () => {
        await dismiss();
        await textarea().fill('');
        const marker = `c2back-${tag}`;
        const memberRow = (address) => page.locator(`[data-test="workspace-team-member-${target.teamRunId}-${address}"]`).first();
        const rows = async () => ({ lead: await memberRow('/lead').getAttribute('aria-current').catch(() => 'missing'), mate: await memberRow('/mate').getAttribute('aria-current').catch(() => 'missing') });
        const where = async () => ({ rows: await rows(), head: (await view()).head, url: decodeURIComponent(new URL(page.url()).search) });
        // The mate's run, for an in-app execution link to it (what a Project Task's link or any in-app execution link pushes).
        const treeNow = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: target.teamRunId })).getTeamRunResumeConfig.executionTree;
        const mateRunId = treeNow.root_team.members.find((m) => m.address === '/mate').agent_run_id;
        const atLead = await where();
        let heldAt = null; let heldReads = 0;
        const graphql = (url) => url.pathname.endsWith('/graphql');
        const handler = async (route) => {
          if ((route.request().postData() ?? '').includes('GetTeamRunExecutionCheckpoint')) { heldAt ??= Date.now(); heldReads += 1; await sleep(2_500); }
          return route.fallback();
        };
        await page.route(graphql, handler);
        try {
          const gap = await makeTeamStreamGap({ wire, socketBase: stack.backendUrl.replace(/^http/, 'ws'), teamRunId: target.teamRunId,
            agentRunId: target.agentRunId, content: `PLAIN ${marker}`, until, consoleLines });
          await until('the recovery\'s checkpoint read held', async () => heldAt !== null, 15_000);
          await page.evaluate(({ teamRunId, agentRunId }) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push({ path: '/workspace',
            query: { workspaceExecutionKind: 'team', workspaceExecutionRunId: teamRunId, workspaceExecutionAgentRunId: agentRunId } }), { teamRunId: target.teamRunId, agentRunId: mateRunId });
          await sleep(500);
          const afterBack = await where();
          const recovery = await waitForTeamStreamReplacement(gap, { wire, until, consoleLines, timeoutMs: 30_000 });
          await sleep(3_000);
          const afterCommit = await where();
          await shot('SDD-16-link-during-recovery');
          const details = { atLead, afterLink: afterBack, recovery, afterCommit, heldReads, mateRunId };
          assert(afterCommit.rows.mate === 'true' && afterCommit.head.includes('mate'), 'the member the in-app link opened stays focused after the recovery commits (CRR-001 C-2)', details);
          return details;
        } finally {
          await page.unroute(graphql, handler);
        }
      });

      // SDD-17 (AC-003, CRR-001 C-2): the user selects another member in the run tree while an automatic recovery's hydration
      // runs (its checkpoint read held 2.5 s): the reselect joins the recovery, and the member the user chose is focused after
      // the commit.
      await runCase('SDD-17', async () => {
        await dismiss();
        await textarea().fill('');
        const marker = `join-${tag}`;
        const memberRow = (address) => page.locator(`[data-test="workspace-team-member-${target.teamRunId}-${address}"]`).first();
        const rows = async () => ({ lead: await memberRow('/lead').getAttribute('aria-current').catch(() => 'missing'), mate: await memberRow('/mate').getAttribute('aria-current').catch(() => 'missing') });
        if ((await rows()).lead !== 'true') { await memberRow('/lead').click(); await until('lead selected', async () => (await rows()).lead === 'true', 15_000); await sleep(1_000); }
        let heldAt = null; let heldReads = 0;
        const graphql = (url) => url.pathname.endsWith('/graphql');
        const handler = async (route) => {
          if ((route.request().postData() ?? '').includes('GetTeamRunExecutionCheckpoint')) { heldAt ??= Date.now(); heldReads += 1; await sleep(2_500); }
          return route.fallback();
        };
        await page.route(graphql, handler);
        try {
          const before = { rows: await rows(), head: (await view()).head };
          const gap = await makeTeamStreamGap({ wire, socketBase: stack.backendUrl.replace(/^http/, 'ws'), teamRunId: target.teamRunId,
            agentRunId: target.agentRunId, content: `PLAIN ${marker}`, until, consoleLines });
          await until('the recovery\'s checkpoint read held', async () => heldAt !== null, 15_000);
          await memberRow('/mate').click();
          const recovery = await waitForTeamStreamReplacement(gap, { wire, until, consoleLines, timeoutMs: 30_000 });
          await sleep(2_500);
          const afterCommit = { rows: await rows(), head: (await view()).head };
          await shot('SDD-17-reselect-during-recovery');
          const details = { before, recovery, afterCommit, heldReads };
          assert(recovery.failedAttempts === 0, 'the recovery succeeded at its attempt (the reselect joined it, no second recovery)', details);
          assert(afterCommit.rows.mate === 'true' && afterCommit.head.includes('mate'), 'the member the user chose is focused after the commit', details);
          return details;
        } finally {
          await page.unroute(graphql, handler);
        }
      });

      await runCase('SDD-19', async () => {
        // The cases before may leave the other member focused; the probe's Team target is its coordinator.
        const lead = page.locator(`[data-test="workspace-team-member-${target.teamRunId}-/lead"]`).first();
        if ((await lead.getAttribute('aria-current').catch(() => null)) !== 'true') { await lead.click(); await sleep(1_500); }
        return sendWhileWorking(target, 'SDD-19');
      });
    }
  }
  evidence.notReadyErrors = wire.log.filter((f) => f.type === 'ERROR' && f.code === 'SESSION_NOT_READY').length;
  evidence.result = Object.values(evidence.cases).length && Object.values(evidence.cases).every((c) => c.result === 'Pass') && !evidence.browserErrors.length && !evidence.notReadyErrors ? 'Pass' : 'Fail';
} catch (error) {
  evidence.failure = String(error?.stack ?? error);
  console.error(error);
} finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup.frontend = await stopGroup(stack.frontend).catch((e) => `error ${e.message}`);
  evidence.cleanup.backend = await stopGroup(stack.backend).catch((e) => `error ${e.message}`);
  if (stack.dataRoot) { await fsp.rm(stack.dataRoot, { recursive: true, force: true }).catch(() => undefined); evidence.cleanup.dataRootRemoved = !fs.existsSync(stack.dataRoot); }
  evidence.wireLog = wire.log.map((f) => ({ ...f, at: new Date(f.at).toISOString() }));
  await saveEvidence();
  console.log(`[send-delivery] result ${evidence.result}; evidence ${outputDir}`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}

function shot(name) { return page?.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined); }
