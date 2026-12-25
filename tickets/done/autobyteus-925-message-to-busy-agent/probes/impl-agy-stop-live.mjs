#!/usr/bin/env node
// autobyteus-925 AC-016, implementation check on the REAL Antigravity CLI: Stop ends the turn and the program, not the
// run. A built node on a temp data root; `agy` from PATH with a temp HOME holding a copy of the host's sign-in token
// (never printed); a low-effort model (`AGY_LIVE_MODEL` overrides it). Ticket probe, not a suite.
//
// On one standalone agent run: a held command; two messages wait; Stop. Expected: the turn ends as interrupted, the two
// messages become turns in order and are answered, in a new program on the same conversation, never beside the old one;
// an agent tool works in that program; a Stop with nothing waiting reads idle and the next message is answered with the
// conversation's earlier content; tool step numbers never repeat across programs.
//
// Prerequisites: in <repo>, `pnpm install` and `pnpm -C autobyteus-server-ts build`; a signed-in `agy` on this host.
// Run: node impl-agy-stop-live.mjs <repo dir>
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const repo = fs.realpathSync(path.resolve(process.argv[2] ?? '.'));
const serverDir = path.join(repo, 'autobyteus-server-ts');
const fixtures = path.join(repo, 'autobyteus-web/tests/e2e/fixtures');
const load = (name) => import(pathToFileURL(path.join(fixtures, name)).href);
const { attachToProbeProcess, ownerHeaders, ownerSocketUrl, redactCredentials, withNodeCredential } = await load('probe-node-access.mjs');
const { waitRunSocketReady } = await load('run-socket-ready.mjs');
const require = createRequire(path.join(repo, 'autobyteus-web/package.json'));
const WebSocket = require('ws');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (label, predicate, ms = 180_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { const value = await predicate(); if (value) return value; await sleep(200); }
  throw new Error(`timed out: ${label}`);
};
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

attachToProbeProcess();
const model = process.env.AGY_LIVE_MODEL?.trim() || 'gemini-4-hydrogen-low';
const tokenFile = path.join(os.homedir(), '.gemini/antigravity-cli/antigravity-oauth-token');
const root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'agy-stop-live-')));
for (const dir of ['db', 'logs', 'memory', 'temp_workspace', 'workspace', 'home/.gemini/antigravity-cli']) await fsp.mkdir(path.join(root, dir), { recursive: true });
const home = path.join(root, 'home');
await fsp.copyFile(tokenFile, path.join(home, '.gemini/antigravity-cli/antigravity-oauth-token'));
await fsp.chmod(path.join(home, '.gemini/antigravity-cli/antigravity-oauth-token'), 0o600);
const port = await freePort();
const url = `http://127.0.0.1:${port}`;
const env = { APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(root, 'temp_workspace') };
await fsp.writeFile(path.join(root, '.env'), `${Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
let log = '';
const node = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', root],
  { cwd: serverDir, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: withNodeCredential({ PATH: process.env.PATH, TMPDIR: os.tmpdir(), HOME: home, ...env }) });
node.stdout.on('data', (d) => { log += d; }); node.stderr.on('data', (d) => { log += d; });

const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (body.errors?.length) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
};
/** The AGY programs started on this probe's capsules (their working folder is under the temp data root). */
const programs = () => {
  const rows = execFileSync('ps', ['-axo', 'pid=,command=']).toString().split('\n').map((l) => l.trim()).filter((l) => /(^|\/)agy( |$)/.test(l.replace(/^\d+\s+/, '')));
  return rows.map((l) => Number(l.split(/\s+/)[0])).filter((pid) => {
    try { return execFileSync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().includes(root); } catch { return false; }
  });
};
const sleepers = () => execFileSync('ps', ['-axo', 'command=']).toString().split('\n').filter((l) => l.trim() === 'sleep 173').length;

console.log('# autobyteus-925 AC-016 on the real Antigravity CLI');
console.log(`# Commit of the node: ${execFileSync('git', ['-C', repo, 'log', '-1', '--format=%h %s']).toString().trim().slice(0, 100)}${execFileSync('git', ['-C', repo, 'status', '--porcelain', '--', 'autobyteus-server-ts/src']).toString().trim() ? ' + uncommitted source' : ''}`);
console.log(`# agy ${execFileSync('agy', ['--version']).toString().trim()}; model ${model}; temp HOME with a copied sign-in token; node ${process.version}`);
console.log(`# Date: ${new Date().toISOString()}; load: ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}\n`);

const failures = [];
const check = (name, ok, detail) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ` ${JSON.stringify(detail)}`}`); if (!ok) failures.push(name); };
let socket;
let watcher;
try {
  await until('node health', async () => fetch(`${url}/rest/health`).then((r) => r.ok).catch(() => false));
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: path.join(root, 'workspace') } }).catch(() => undefined);
  const definition = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: { name: 'Stop Live', role: 'assistant', description: 'probe',
    instructions: 'Do exactly what each message asks, briefly. Never add anything.', toolNames: ['list_available_agents'] } })).createAgentDefinition.id;
  const run = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: definition, workspaceRootPath: path.join(root, 'workspace'),
    llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' } })).createAgentRun;
  if (!run.success) throw new Error(run.message);
  const route = `agent/${run.runId}`;
  socket = new WebSocket(ownerSocketUrl(`ws://127.0.0.1:${port}/ws/${route}`));
  const frames = [];
  let started = Date.now();
  socket.on('message', (raw) => {
    let frame; try { frame = JSON.parse(String(raw)); } catch { return; }
    frames.push(frame);
    const p = frame.payload ?? {};
    if (/^(AGENT_STATUS|AGENT_COMMAND_ACK|ERROR|TURN_[A-Z_]+|TOOL_EXECUTION_[A-Z_]+)$/.test(frame.type)) console.log(`${String(Date.now() - started).padStart(6)} ms down ${frame.type} ${p.state ?? ''} ${p.code ?? ''} ${typeof p.status === 'string' ? p.status : ''} ${p.tool_name ?? ''} ${p.invocation_id ? `step ${String(p.invocation_id).split('-').pop()}` : ''} ${typeof p.message === 'string' ? `(${p.message})` : ''}`.replace(/ +/g, ' '));
  });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await waitRunSocketReady(frames, route);
  let mostPrograms = 0;
  const seen = new Set();
  watcher = setInterval(() => { const now = programs(); now.forEach((pid) => seen.add(pid)); mostPrograms = Math.max(mostPrograms, now.length); }, 250);
  started = Date.now();
  const say = (content) => {
    console.log(`${String(Date.now() - started).padStart(6)} ms up SEND_MESSAGE "${content}"`);
    const id = randomUUID();
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content, message_id: id, dedupe_key: id, context_file_paths: [], image_urls: [] } }));
    return until('the send answered', () => frames.find((f) => f.type === 'AGENT_COMMAND_ACK' && f.payload?.message_id === id), 60_000);
  };
  const stop = () => {
    console.log(`${String(Date.now() - started).padStart(6)} ms up INTERRUPT_GENERATION`);
    socket.send(JSON.stringify({ type: 'INTERRUPT_GENERATION', payload: { command_id: randomUUID() } }));
  };
  const of = (type) => frames.filter((f) => f.type === type);
  const lastStatus = () => of('AGENT_STATUS').map((f) => f.payload.status ?? f.payload.new_status).at(-1);
  const stored = () => fs.readdirSync(path.join(root, 'memory/agents', run.runId)).filter((f) => /^raw_traces.*\.jsonl$/.test(f))
    .flatMap((f) => fs.readFileSync(path.join(root, 'memory/agents', run.runId, f), 'utf8').trim().split('\n').map((line) => JSON.parse(line)));
  /** The run's assistant text of the turn that started `index`-th (1-based). */
  const answerOf = (index) => {
    const turn = of('TURN_STARTED')[index - 1]?.payload.turn_id;
    return stored().filter((r) => r.turn_id === turn && r.trace_type === 'assistant').map((r) => r.content).join(' ').trim();
  };

  await say('Remember the word PELICAN. Run the shell command `sleep 173` in the foreground, wait for it to end, then reply done.');
  await until('the held command', () => sleepers() > 0 && of('TOOL_EXECUTION_STARTED').length > 0);
  const firstPrograms = programs();
  await say('What is 17 + 25? Reply with the number only.');
  await say('Multiply that number by 2. Reply with the number only.');
  check('both messages wait while the agent works', of('TURN_STARTED').length === 1, { turns: of('TURN_STARTED').length, programs: firstPrograms.length });
  stop();
  await until('both waiting messages answered', () => of('TURN_COMPLETED').length === 2);
  await sleep(2_000);
  check('the held turn ended as interrupted', of('TURN_INTERRUPTED').length === 1);
  check('the waiting messages became turns in order, answered', answerOf(2).includes('42') && answerOf(3).includes('84'), { second: answerOf(2), third: answerOf(3) });
  check('the held command is gone', sleepers() === 0);
  const reopened = programs();
  check('a new program, the old one gone, never two at once', reopened.length === 1 && !firstPrograms.includes(reopened[0]) && mostPrograms === 1, { before: firstPrograms, after: reopened, mostAtOnce: mostPrograms });

  await say('Call the list_available_agents tool once, then reply with the single word OK.');
  await until('the tool turn', () => of('TURN_COMPLETED').length === 3);
  const tool = frames.filter((f) => /^TOOL_EXECUTION_(SUCCEEDED|FAILED)$/.test(f.type) && f.payload.tool_name === 'list_available_agents');
  check('an agent tool works in the reopened program', tool.length === 1 && tool[0].type === 'TOOL_EXECUTION_SUCCEEDED', tool.map((f) => f.type));

  const toolSteps = of('TOOL_EXECUTION_STARTED').length;
  await say('Run the shell command `sleep 173` in the foreground, wait for it to end, then reply done.');
  await until('the second held command', () => sleepers() > 0 && of('TOOL_EXECUTION_STARTED').length > toolSteps);
  stop();
  await until('the second interruption', () => of('TURN_INTERRUPTED').length === 2);
  await until('idle', () => lastStatus() === 'idle', 30_000);
  await sleep(5_000);
  check('a Stop with nothing waiting: idle, no program, nothing started', lastStatus() === 'idle' && programs().length === 0 && of('TURN_STARTED').length === 5 && sleepers() === 0,
    { status: lastStatus(), programs: programs().length, turns: of('TURN_STARTED').length });
  await say('Which word did I ask you to remember? Reply with the word only.');
  await until('the next message answered', () => of('TURN_COMPLETED').length === 4);
  await sleep(1_000);
  check('the next message is answered in the same conversation', /pelican/i.test(answerOf(6)), { answer: answerOf(6) });

  const steps = of('TOOL_EXECUTION_STARTED').map((f) => Number(String(f.payload.invocation_id).split('-').pop()));
  check('tool step numbers never repeat across programs', steps.every((step, i) => i === 0 || step > steps[i - 1]), steps);
  check('no error frame', of('ERROR').length === 0, of('ERROR').map((f) => f.payload.code));
  const users = stored().filter((r) => r.trace_type === 'user').map((r) => r.content);
  check('every message stored once', users.length === 6 && new Set(users).size === 6, { stored: users.length });
  console.log(`\nprograms seen: ${seen.size}; load: ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}`);
  console.log(`RESULT ${failures.length ? `FAIL: ${failures.join('; ')}` : 'PASS'}`);
  if (failures.length) process.exitCode = 1;
} catch (error) {
  console.log(`probe failed: ${error.message}\n${redactCredentials(log).slice(-2500)}`);
  process.exitCode = 1;
} finally {
  clearInterval(watcher);
  socket?.close();
  try { process.kill(-node.pid, 'SIGTERM'); } catch { /* gone */ }
  await until('node exit', () => node.exitCode !== null || node.signalCode !== null, 20_000).catch(() => { try { process.kill(-node.pid, 'SIGKILL'); } catch { /* gone */ } });
  await sleep(1_000);
  console.log(`after shutdown: agy programs ${programs().length}, held commands ${sleepers()}`);
  await fsp.rm(root, { recursive: true, force: true });
}
