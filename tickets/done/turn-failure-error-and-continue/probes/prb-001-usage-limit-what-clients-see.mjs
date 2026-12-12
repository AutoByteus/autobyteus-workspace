#!/usr/bin/env node
// PRB-001 (autobyteus-83): what a client sees of a Codex usage-limit failure, live and when it connects later.
// Starts a BUILT server (argv[2]: a server package dir with dist/app.js and node_modules, e.g. the deployed
// /home/autobyteus/server-packages/packages/1.5.16-beta.2) on a fresh data dir, with the scripted Codex app-server
// (argv[3]: tests/fixtures/codex-usage-limit-app-server.mjs) in `limit` mode, Model Routing off (the default).
// Creates a standalone agent run on Codex, sends one message on a live socket, records every frame, then opens a
// second socket (a client that connects after the failure, like the phone) and reads the history page.
// argv[4]: a package dir whose node_modules has `ws` (e.g. autobyteus-server-ts of a checkout).
// Output: one JSON report on stdout. No credentials, no provider.
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const [pkgDir, codexFake, wsFrom] = process.argv.slice(2);
const requireFromPkg = createRequire(path.join(wsFrom ?? pkgDir, 'package.json'));
const WebSocket = requireFromPkg('ws');
const credential = `own_${randomBytes(32).toString('base64url')}`;
const auth = { authorization: `Bearer ${credential}` };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, label, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(200)) { const v = await fn(); if (v) return v; }
  throw new Error(`timeout: ${label}`);
};

const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'prb001-')));
for (const d of ['home', 'db', 'workspace']) await fs.mkdir(path.join(root, d));
await fs.writeFile(path.join(root, '.env'), 'AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\n');
const state = path.join(root, 'codex-state.json');
await fs.writeFile(state, JSON.stringify({ mode: 'limit' }));
const env = { PATH: process.env.PATH, USER: process.env.USER ?? 'root', HOME: path.join(root, 'home'),
  CODEX_APP_SERVER_COMMAND: codexFake, CODEX_FAKE_STATE: state, CODEX_FAKE_LOG: path.join(root, 'codex.jsonl'),
  CODEX_FAKE_MODEL: 'gpt-e2e', CODEX_FAKE_RESET_AT: new Date(Date.now() + 3 * 3600_000).toISOString(),
  AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential };
const child = spawn(process.execPath, [path.join(pkgDir, 'dist', 'app.js'), '--data-dir', root, '--host', '127.0.0.1', '--port', '0'],
  { cwd: pkgDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let out = '';
child.stdout.on('data', (c) => { out += c; }); child.stderr.on('data', (c) => { out += c; });
const report = { root };
try {
  await until(() => out.includes('Server listening on 127.0.0.1:0'), 'server', 180_000);
  let url = '';
  for (const [, c] of out.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)) {
    const r = await fetch(`${c}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', ...auth }, body: JSON.stringify({ query: '{__typename}' }) }).catch(() => null);
    if (r?.ok) { url = c; break; }
  }
  const gql = async (query, variables = {}) => {
    const r = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', ...auth }, body: JSON.stringify({ query, variables }) });
    const b = await r.json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data;
  };
  const open = async (runId) => {
    const s = new WebSocket(`${url.replace(/^http/, 'ws')}/ws/agent/${runId}`, { headers: auth });
    const frames = [];
    s.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))); } catch {} });
    await new Promise((res, rej) => { s.once('open', res); s.once('error', rej); });
    await until(() => frames.some((f) => f.type === 'CONNECTED'), 'connected', 30_000);
    return { s, frames };
  };
  const def = (await gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name: `prb001-${randomUUID().slice(0, 6)}`, role: 'probe', description: 'PRB-001', instructions: 'Answer briefly.', toolNames: [], skillNames: [] } })).createAgentDefinition.id;
  const created = (await gql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
    { input: { agentDefinitionId: def, workspaceRootPath: path.join(root, 'workspace'), llmModelIdentifier: 'gpt-e2e', autoExecuteTools: true, runtimeKind: 'codex_app_server' } })).createAgentRun;
  const runId = created.runId; report.runId = runId;
  const live = await open(runId);
  const messageId = `prb-${randomUUID()}`;
  live.s.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: messageId, dedupe_key: `agent_run_input:prb:${messageId}`, context_file_paths: [], image_urls: [], agent_run_id: runId, content: 'Send the approved DM once.' } }));
  await until(() => live.frames.some((f) => f.type === 'ERROR' && f.payload?.error_effect === 'terminal'), 'terminal error');
  await wait(3000);
  const brief = (f) => ({ type: f.type, ...(f.type === 'AGENT_STATUS' ? { status: f.payload?.new_status ?? f.payload?.status } : {}),
    ...(f.type === 'ERROR' ? { code: f.payload.code, message: f.payload.message, scope: f.payload.error_scope, effect: f.payload.error_effect, kind: f.payload.error_kind } : {}) });
  report.liveFrames = live.frames.map(brief);
  live.s.terminate();
  await wait(1000);
  const later = await open(runId);
  await wait(3000);
  report.laterClientFrames = later.frames.map((f) => (f.type === 'ERROR' || f.type === 'AGENT_STATUS' || f.type === 'CONNECTED') ? { ...brief(f), payload: f.type === 'CONNECTED' ? undefined : f.payload } : { type: f.type, keys: Object.keys(f.payload ?? {}) });
  report.laterSnapshotFrames = later.frames.filter((f) => /SNAPSHOT/.test(f.type)).flatMap((f) => (f.payload?.frames ?? []).map(brief));
  later.s.terminate();
  const page = await gql(`query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}`, { id: runId }).catch((e) => ({ error: String(e) }));
  report.historyFrameTypes = Array.isArray(page?.agentRunHistoryPage?.frames) ? page.agentRunHistoryPage.frames.map((f) => f.type ?? Object.keys(f)) : page;
  report.historyHasError = JSON.stringify(page).includes('usage limit');
  report.serverLogLines = out.split('\n').filter((l) => /Usage limit|usage limit/i.test(l));
} catch (e) {
  report.failure = String(e?.stack ?? e); report.tail = out.slice(-3000);
} finally {
  child.kill('SIGTERM'); await wait(2000); if (child.exitCode === null) child.kill('SIGKILL');
}
console.log(JSON.stringify(report, null, 2));
