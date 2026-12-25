#!/usr/bin/env node
// autobyteus-925 TR-001, implementation check on the REAL Antigravity CLI: Stop with a message waiting, then "Terminate
// run" while the conversation reopens. A built node on a temp data root; `agy` from PATH with a temp HOME holding a copy
// of the host's sign-in token (never printed); a low-effort model (`AGY_LIVE_MODEL` overrides it). Ticket probe, not a suite.
//
// One standalone agent run per delay: a held command; a message waits; Stop; `terminateAgentRun` after the delay.
// Expected: accepted with no program left, no ERROR frame, no stored error, the waiting message not answered, offline.
//
// Prerequisites: in <repo>, `pnpm install` and `pnpm -C autobyteus-server-ts build`; a signed-in `agy` on this host.
// Run: node impl-agy-terminate-live.mjs <repo dir> [delay ms ...]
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
const delays = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [100, 800, 1500];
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
  while (Date.now() < end) { const value = await predicate(); if (value) return value; await sleep(100); }
  throw new Error(`timed out: ${label}`);
};
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

attachToProbeProcess();
const model = process.env.AGY_LIVE_MODEL?.trim() || 'gemini-4-hydrogen-low';
const tokenFile = path.join(os.homedir(), '.gemini/antigravity-cli/antigravity-oauth-token');
const root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'agy-term-live-')));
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

console.log('# autobyteus-925 TR-001: Terminate while the conversation reopens, on the real Antigravity CLI');
console.log(`# Commit of the node: ${execFileSync('git', ['-C', repo, 'log', '-1', '--format=%h %s']).toString().trim().slice(0, 100)}${execFileSync('git', ['-C', repo, 'status', '--porcelain', '--', 'autobyteus-server-ts/src']).toString().trim() ? ' + uncommitted source' : ''}`);
console.log(`# agy ${execFileSync('agy', ['--version']).toString().trim()}; model ${model}; temp HOME with a copied sign-in token; node ${process.version}`);
console.log(`# Date: ${new Date().toISOString()}; load: ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}`);

const failures = [];
const check = (name, ok, detail) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ` ${JSON.stringify(detail)}`}`); if (!ok) failures.push(name); };
const sockets = [];

const journey = async (definition, delay) => {
  console.log(`\n## Terminate ${delay} ms after Stop`);
  const run = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: definition, workspaceRootPath: path.join(root, 'workspace'),
    llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' } })).createAgentRun;
  if (!run.success) throw new Error(run.message);
  const route = `agent/${run.runId}`;
  const socket = new WebSocket(ownerSocketUrl(`ws://127.0.0.1:${port}/ws/${route}`));
  sockets.push(socket);
  const frames = [];
  let started = Date.now();
  const stamp = () => String(Date.now() - started).padStart(6);
  socket.on('message', (raw) => {
    let frame; try { frame = JSON.parse(String(raw)); } catch { return; }
    frames.push(frame);
    const p = frame.payload ?? {};
    if (/^(AGENT_STATUS|AGENT_COMMAND_ACK|ERROR|TURN_[A-Z_]+|TOOL_EXECUTION_[A-Z_]+)$/.test(frame.type)) console.log(`${stamp()} ms down ${frame.type} ${p.state ?? ''} ${p.code ?? ''} ${typeof p.status === 'string' ? p.status : ''} ${p.tool_name ?? ''} ${p.turn_id ? `turn …${String(p.turn_id).slice(-6)}` : ''} ${typeof p.message === 'string' ? `(${p.message})` : ''}`.replace(/ +/g, ' '));
  });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await waitRunSocketReady(frames, route);
  const of = (type) => frames.filter((f) => f.type === type);
  started = Date.now();
  const say = (content) => {
    console.log(`${stamp()} ms up SEND_MESSAGE "${content}"`);
    const id = randomUUID();
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content, message_id: id, dedupe_key: id, context_file_paths: [], image_urls: [] } }));
    return until('the send answered', () => frames.find((f) => f.type === 'AGENT_COMMAND_ACK' && f.payload?.message_id === id), 60_000);
  };
  await say('Run the shell command `sleep 173` in the foreground, wait for it to end, then reply done.');
  await until('the held command', () => sleepers() > 0 && of('TOOL_EXECUTION_STARTED').length > 0);
  await say('What is 17 + 25? Reply with the number only.');
  console.log(`${stamp()} ms up INTERRUPT_GENERATION`);
  socket.send(JSON.stringify({ type: 'INTERRUPT_GENERATION', payload: { command_id: randomUUID() } }));
  await sleep(delay);
  const turnsAtTerminate = of('TURN_STARTED').length;
  console.log(`${stamp()} ms up terminateAgentRun (turns started so far: ${turnsAtTerminate})`);
  const ended = (await gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: run.runId })).terminateAgentRun;
  const leftAtAnswer = programs();
  console.log(`${stamp()} ms answer ${JSON.stringify(ended)}; programs left: ${leftAtAnswer.length}`);
  await sleep(8_000);

  const stored = fs.readdirSync(path.join(root, 'memory/agents', run.runId)).filter((f) => /^raw_traces.*\.jsonl$/.test(f))
    .flatMap((f) => fs.readFileSync(path.join(root, 'memory/agents', run.runId, f), 'utf8').trim().split('\n').map((line) => JSON.parse(line)));
  const second = of('TURN_STARTED')[1]?.payload.turn_id;
  console.log(`landed: ${turnsAtTerminate === 1 ? 'before the waiting message’s turn started (conversation reopening)' : 'after the waiting message’s turn started'}`);
  check(`[${delay}] accepted, no program left when it answered`, ended.success && leftAtAnswer.length === 0, ended);
  check(`[${delay}] no program and no held command 8 s later`, programs().length === 0 && sleepers() === 0);
  check(`[${delay}] no ERROR frame`, of('ERROR').length === 0, of('ERROR').map((f) => f.payload.code));
  check(`[${delay}] no stored error`, !stored.some((r) => /error|fail/i.test(r.trace_type)), stored.map((r) => r.trace_type));
  check(`[${delay}] the waiting message was not answered`, !stored.some((r) => r.trace_type === 'assistant' && /42/.test(r.content ?? '')));
  check(`[${delay}] a turn it opened ended as interrupted`, !second || of('TURN_INTERRUPTED').some((f) => f.payload.turn_id === second), { opened: Boolean(second) });
  check(`[${delay}] offline at the end`, (of('AGENT_STATUS').map((f) => f.payload.status ?? f.payload.new_status).at(-1)) === 'offline');
  socket.close();
};

try {
  await until('node health', async () => fetch(`${url}/rest/health`).then((r) => r.ok).catch(() => false));
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: path.join(root, 'workspace') } }).catch(() => undefined);
  const definition = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: { name: 'Terminate Live', role: 'assistant', description: 'probe',
    instructions: 'Do exactly what each message asks, briefly. Never add anything.', toolNames: [] } })).createAgentDefinition.id;
  for (const delay of delays) await journey(definition, delay);
  console.log(`\nRESULT ${failures.length ? `FAIL: ${failures.join('; ')}` : 'PASS'}`);
  if (failures.length) process.exitCode = 1;
} catch (error) {
  console.log(`probe failed: ${error.message}\n${redactCredentials(log).slice(-2500)}`);
  process.exitCode = 1;
} finally {
  sockets.forEach((socket) => socket.close());
  try { process.kill(-node.pid, 'SIGTERM'); } catch { /* gone */ }
  await until('node exit', () => node.exitCode !== null || node.signalCode !== null, 20_000).catch(() => { try { process.kill(-node.pid, 'SIGKILL'); } catch { /* gone */ } });
  await sleep(1_000);
  console.log(`after shutdown: agy programs ${programs().length}, held commands ${sleepers()}`);
  await fsp.rm(root, { recursive: true, force: true });
}
