#!/usr/bin/env node
// autobyteus-925, API/E2E round 3: what a node does with a message that waits for an Antigravity turn's end when Stop is
// pressed. The same socket sequence against any checkout's built node, so the ticket's node and the base's can be
// compared. Ticket probe, not a suite: a built node on a temp data root and HOME, the scripted Antigravity CLI
// (`HOLD_TURN` keeps a turn running until it is stopped), no model, no keys.
//
// Sequence, on one standalone agent run: a held turn; a second message (it waits); Stop (`INTERRUPT_GENERATION`).
//
// Prerequisites: in <repo>, `pnpm install` and `pnpm -C autobyteus-server-ts build`.
// Run: node api-stop-queued-node.mjs <repo dir>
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
const until = async (label, predicate, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { const value = await predicate(); if (value) return value; } catch { /* not yet */ } await sleep(100); }
  throw new Error(`timed out: ${label}`);
};
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

attachToProbeProcess();
const root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'stop-queued-')));
for (const dir of ['db', 'logs', 'memory', 'temp_workspace', 'workspace', 'home']) await fsp.mkdir(path.join(root, dir));
const port = await freePort();
const url = `http://127.0.0.1:${port}`;
const env = { APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(root, 'temp_workspace') };
await fsp.writeFile(path.join(root, '.env'), `${Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
let log = '';
const node = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', root], { cwd: serverDir, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
  env: withNodeCredential({ PATH: process.env.PATH, TMPDIR: os.tmpdir(), HOME: path.join(root, 'home'), ...env, ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), AGY_FAKE_CASE: 'linked_skills' }) });
node.stdout.on('data', (d) => { log += d; }); node.stderr.on('data', (d) => { log += d; });

const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (body.errors?.length) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
};

console.log('# Stop while a message waits for an Antigravity turn (autobyteus-925 API/E2E)');
console.log('# Command: node probes/api-stop-queued-node.mjs <repo dir>');
console.log(`# Commit of the node: ${execFileSync('git', ['-C', repo, 'log', '-1', '--format=%h %s']).toString().trim().slice(0, 100)}`);
console.log(`# Environment: built node, scripted Antigravity CLI, temp data root and HOME; macOS arm64, ${process.version}`);
console.log(`# Date: ${new Date().toISOString()}`);
console.log('# Look for: the frames after "up INTERRUPT_GENERATION", and whether the waiting message is stored.\n');

let socket;
try {
  await until('node health', async () => (await fetch(`${url}/rest/health`)).ok, 180_000);
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: path.join(root, 'workspace') } }).catch(() => undefined);
  const definition = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: { name: 'Stop Queued', role: 'assistant', description: 'probe', instructions: 'Follow the request.', toolNames: [] } })).createAgentDefinition.id;
  const run = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: definition, workspaceRootPath: path.join(root, 'workspace'),
    llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' } })).createAgentRun;
  if (!run.success) throw new Error(run.message);
  const route = `agent/${run.runId}`;
  socket = new WebSocket(ownerSocketUrl(`ws://127.0.0.1:${port}/ws/${route}`));
  const frames = [];
  let started = 0;
  socket.on('message', (raw) => {
    let frame; try { frame = JSON.parse(String(raw)); } catch { return; }
    frames.push({ ...frame, at: Date.now() });
    const p = frame.payload ?? {};
    if (/^(AGENT_STATUS|AGENT_COMMAND_ACK|ERROR|TURN_[A-Z_]+)$/.test(frame.type)) console.log(`${String(Date.now() - started).padStart(6)} ms down ${frame.type} ${p.command_type ?? ''} ${p.state ?? ''} ${p.code ?? ''} ${typeof p.status === 'string' ? p.status : ''} ${typeof p.message === 'string' ? `(${p.message})` : ''}`);
  });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await waitRunSocketReady(frames, route);
  started = Date.now();
  const send = (content) => {
    const id = randomUUID();
    console.log(`${String(Date.now() - started).padStart(6)} ms up SEND_MESSAGE "${content}"`);
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content, message_id: id, dedupe_key: id, context_file_paths: [], image_urls: [] } }));
    return until('the send answered', () => frames.find((f) => f.type === 'AGENT_COMMAND_ACK' && f.payload?.message_id === id), 30_000);
  };
  await send('HOLD_TURN work');
  await until('the held turn', () => frames.some((f) => JSON.stringify(f).includes('sleep 600 # HOLD_TURN')), 60_000);
  await send('What is 17 + 25?');
  await sleep(1_000);
  console.log(`${String(Date.now() - started).padStart(6)} ms up INTERRUPT_GENERATION`);
  socket.send(JSON.stringify({ type: 'INTERRUPT_GENERATION', payload: { command_id: randomUUID() } }));
  await sleep(8_000);
  const traces = fs.readdirSync(path.join(root, 'memory/agents', run.runId)).filter((f) => /^raw_traces.*\.jsonl$/.test(f))
    .flatMap((f) => fs.readFileSync(path.join(root, 'memory/agents', run.runId, f), 'utf8').trim().split('\n').map((line) => JSON.parse(line)));
  const stored = traces.filter((r) => r.trace_type === 'user').map((r) => r.content);
  const errors = frames.filter((f) => f.type === 'ERROR').map((f) => `${f.payload?.code}: ${f.payload?.message}`);
  console.log(`\nstored user messages: ${JSON.stringify(stored)}`);
  console.log(`errors after Stop: ${JSON.stringify(errors)}`);
  console.log(`RESULT waiting message ${stored.some((c) => String(c).includes('17 + 25')) ? 'kept' : 'LOST'}`);
} catch (error) {
  console.log(`probe failed: ${error.message}\n${redactCredentials(log).slice(-1500)}`);
  process.exitCode = 1;
} finally {
  socket?.close();
  try { process.kill(-node.pid, 'SIGTERM'); } catch { /* gone */ }
  await until('node exit', () => node.exitCode !== null || node.signalCode !== null, 20_000).catch(() => { try { process.kill(-node.pid, 'SIGKILL'); } catch { /* gone */ } });
  await fsp.rm(root, { recursive: true, force: true });
}
