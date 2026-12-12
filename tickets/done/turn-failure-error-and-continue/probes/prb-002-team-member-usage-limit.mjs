#!/usr/bin/env node
// PRB-002 (autobyteus-83): a Team member on Codex reaches its usage limit (the user's case: a member receives a
// message and its turn fails). Built server (argv[2], a server package dir), scripted Codex (argv[3]) in `limit` mode,
// `ws` from argv[4]. Model Routing off. Records the team stream's frames for the member, the member's status over
// 60 s, and what a client that opens the team and the member afterwards receives.
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const [pkgDir, codexFake, wsFrom] = process.argv.slice(2);
const WebSocket = createRequire(path.join(wsFrom, 'package.json'))('ws');
const credential = `own_${randomBytes(32).toString('base64url')}`;
const auth = { authorization: `Bearer ${credential}` };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, label, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(200)) { const v = await fn(); if (v) return v; }
  throw new Error(`timeout: ${label}`);
};
const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'prb002-')));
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
const brief = (f) => {
  const p = f.payload ?? {};
  const inner = p.payload ?? p; // team frames wrap the member's payload
  return { type: f.type, member: p.agent_run_id ?? p.agentRunId ?? undefined,
    ...(/STATUS/.test(f.type) ? { status: inner.new_status ?? inner.status, error: inner.error_message ?? inner.errorMessage ?? undefined } : {}),
    ...(f.type === 'ERROR' || inner.code ? { code: inner.code, message: inner.message } : {}) };
};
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
  const open = async (p) => {
    const s = new WebSocket(`${url.replace(/^http/, 'ws')}${p}`, { headers: auth });
    const frames = [];
    s.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))); } catch {} });
    await new Promise((res, rej) => { s.once('open', res); s.once('error', rej); });
    await wait(2500);
    return { s, frames };
  };
  const def = async (name) => (await gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name: `${name}-${randomUUID().slice(0, 6)}`, role: name, description: name, instructions: 'Answer briefly.', toolNames: [], skillNames: [] } })).createAgentDefinition.id;
  const lead = await def('lead'); const operator = await def('operator');
  const teamDef = (await gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
    { input: { name: `prb002-${randomUUID().slice(0, 6)}`, description: 'PRB-002', instructions: 'Answer briefly.', coordinatorMemberName: 'lead',
      nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }, { memberName: 'operator', ref: operator, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const launch = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-e2e', autoExecuteTools: true, workspaceRootPath: path.join(root, 'workspace') };
  const created = (await gql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
    { input: { teamDefinitionId: teamDef, teamConfigs: [{ teamAddress: '/', ...launch }], memberConfigs: [
      { memberAddress: '/lead', agentDefinitionId: lead, ...launch }, { memberAddress: '/operator', agentDefinitionId: operator, ...launch }] } })).createAgentTeamRun;
  const teamRunId = created.teamRunId; report.teamRunId = teamRunId;
  const tree = JSON.parse(await fs.readFile(path.join(root, 'memory', 'agent_teams', teamRunId, 'team_run_execution_tree.json'), 'utf8'));
  const opId = tree.rootTeam.members.find((m) => m.address === '/operator').agentRunId; report.operator = opId;
  const team = await open(`/ws/agent-team/${teamRunId}`);
  const messageId = `prb-${randomUUID()}`;
  team.s.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: messageId, dedupe_key: `agent_run_input:prb:${messageId}`, context_file_paths: [], image_urls: [], agent_run_id: opId, content: 'Send the approved DM once.' } }));
  // The member's errors are its own stream's (agent_streaming.md); the team view gets its status. Wait for the turn.
  await until(() => out.includes(`Usage limit reached by agent run '${opId}'`), 'member turn failed', 60_000);
  await wait(4000);
  report.teamStreamCarriesUsageLimitText = JSON.stringify(team.frames).includes('usage limit');
  report.teamStreamFrames = team.frames.map(brief).filter((f) => f.type !== 'TEAM_EXECUTION_VIEW_SNAPSHOT');
  report.statusOverTime = [];
  for (const t of [0, 20]) {
    if (t) await wait(20_000);
    const m = await open(`/ws/agent/${opId}?root_kind=agent_team&root_run_id=${teamRunId}`);
    report.statusOverTime.push({ t, frames: m.frames.map(brief).filter((f) => /STATUS|ERROR|CONNECTED/.test(f.type)),
      snapshotTypes: m.frames.filter((f) => /SNAPSHOT/.test(f.type)).flatMap((f) => (f.payload?.frames ?? []).map((x) => x.type)) });
    m.s.terminate();
  }
  team.s.terminate();
  const later = await open(`/ws/agent-team/${teamRunId}`);
  report.laterTeamFrames = later.frames.map(brief);
  report.laterTeamSnapshotHasUsageLimit = JSON.stringify(later.frames).includes('usage limit');
  await fs.writeFile(path.join(path.dirname(new URL(import.meta.url).pathname), 'prb-002-later-team-snapshot.json'), JSON.stringify(later.frames, null, 1));
  later.s.terminate();
} catch (e) {
  report.failure = String(e?.stack ?? e); report.tail = out.slice(-3000);
} finally {
  child.kill('SIGTERM'); await wait(2000); if (child.exitCode === null) child.kill('SIGKILL');
}
console.log(JSON.stringify(report, null, 2));
