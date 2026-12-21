#!/usr/bin/env node
// autobyteus-729 reproduction (Solution Designer, investigation only; not a product test).
// What does each stop do to a three-member Team? An isolated built node on a temp data root and HOME, test data only,
// a scripted runtime (no model, no keys). Each case uses a fresh Team run with members a, b, c, and sends the commands
// the app's controls send (read from the web code, see investigation-notes.md):
//   composer Stop on a member  -> INTERRUPT_GENERATION { agent_run_id } on /ws/agent-team/<team>
//   Settings stop (phone and desktop, a member open), run-list "Terminate team", a Team copy row's stop
//                              -> mutation terminateAgentTeamRun(teamRunId)
// After each press it records every member's live status (/ws/run-status) and stored status (listWorkspaceRunHistory).
//
// Run: node team-member-stop-repro.mjs --worktree <repo root> --out <evidence dir> [--runtime antigravity_cli|codex_app_server]
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const root = path.resolve(arg('worktree', process.cwd()));
const out = path.resolve(arg('out', path.join(os.tmpdir(), `729-repro-${Date.now()}`)));
const runtime = arg('runtime', 'antigravity_cli');
fs.mkdirSync(out, { recursive: true });
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
const { waitRunSocketReady } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/run-socket-ready.mjs')).href);
access.attachToProbeProcess();
const WebSocket = createRequire(path.join(webDir, 'package.json'))('ws');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (label, predicate, ms = 30_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await predicate(); if (v) return v; } catch (e) { last = e; } await sleep(100); }
  throw new Error(`Timed out: ${label}${last ? ` (${last.message})` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => { const s = net.createServer(); s.once('error', reject); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const evidence = { startedAt: new Date().toISOString(), runtime, commit: null, cases: {}, cleanup: {} };
const save = () => fsp.writeFile(path.join(out, `evidence-${runtime}.json`), `${access.redactCredentials(JSON.stringify(evidence, null, 2))}\n`);

const dataRoot = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'stop-729-')));
let backend = null;
try {
  for (const dir of ['db', 'logs', 'memory', 'temp_workspace', 'workspace', 'home']) await fsp.mkdir(path.join(dataRoot, dir));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const env = { APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: base, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace') };
  await fsp.writeFile(path.join(dataRoot, '.env'), `${Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
  // The Codex fixture is a plain .mjs file: start it through an executable wrapper in the temp data root.
  const codexWrapper = path.join(dataRoot, 'codex-fake.sh');
  await fsp.writeFile(codexWrapper, `#!/bin/sh\nexec "${process.execPath}" "${path.join(serverDir, 'tests/fixtures/codex-scripted-notification-cli.mjs')}" "$@"\n`, { mode: 0o700 });
  const log = fs.createWriteStream(path.join(out, `backend-${runtime}.log`));
  backend = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataRoot], {
    cwd: serverDir, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: access.withNodeCredential({ PATH: process.env.PATH, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), HOME: path.join(dataRoot, 'home'), ...env,
      ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), AGY_FAKE_CASE: 'linked_skills',
      CODEX_APP_SERVER_COMMAND: codexWrapper, CODEX_HOME: path.join(dataRoot, 'home', '.codex') }),
  });
  backend.stdout.on('data', (d) => log.write(access.redactCredentials(String(d))));
  backend.stderr.on('data', (d) => log.write(access.redactCredentials(String(d))));
  await until('backend health', () => fetch(`${base}/rest/health`).then((r) => r.ok).catch(() => false), 180_000);

  const gql = async (query, variables = {}) => {
    const r = await fetch(`${base}/graphql`, { method: 'POST', headers: access.ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await r.json(); if (!r.ok || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body)); return body.data;
  };
  const socket = async (route) => {
    const ws = new WebSocket(access.ownerSocketUrl(`${base.replace(/^http/, 'ws')}/ws/${route}`));
    const frames = [];
    ws.on('message', (raw) => { try { frames.push({ at: Date.now(), ...JSON.parse(String(raw)) }); } catch { /* not JSON */ } });
    await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
    return { ws, frames };
  };

  const workspace = path.join(dataRoot, 'workspace');
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } }).catch(() => undefined);
  const def = async (name) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'assistant', description: name, instructions: 'Follow the request.', toolNames: [] } })).createAgentDefinition.id;
  const tag = randomUUID().slice(0, 4);
  const ids = { a: await def(`Member A ${tag}`), b: await def(`Member B ${tag}`), c: await def(`Member C ${tag}`) };
  const teamDef = (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: {
    name: `Stop Three ${tag}`, description: 'three members', instructions: 'Work together.', coordinatorMemberName: 'a',
    nodes: ['a', 'b', 'c'].map((m) => ({ memberName: m, ref: ids[m], refScope: 'SHARED' })) } })).createAgentTeamDefinition.id;
  const model = runtime === 'antigravity_cli' ? 'gemini-3.8-flash-low' : 'gpt-5.5';
  const config = { workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: runtime };

  const statusSocket = await socket('run-status');
  const liveOf = (teamRunId) => {
    // The latest snapshot of the team, with each later per-agent change applied in order.
    const agents = {}; let teamStatus = null;
    for (const f of statusSocket.frames) {
      if (f.type === 'RUN_STATUS_SNAPSHOT') for (const run of f.payload.runs) if (run.runId === teamRunId) { teamStatus = run.status; for (const a of run.agents) agents[a.agentRunId] = a.status; }
      if (f.type === 'RUN_STATE_CHANGED' && f.payload.runId === teamRunId) teamStatus = f.payload.status;
      if (f.type === 'RUN_STATUS_CHANGED' && f.payload.runId === teamRunId) agents[f.payload.agentRunId] = f.payload.status;
    }
    return { teamStatus, agents };
  };
  const storedOf = async (teamRunId) => {
    const data = await gql('query{listWorkspaceRunHistory(limitPerAgent:20){teamDefinitions{runs{teamRunId isActive terminatedAt members{memberAddress agentRunId status}}}}}');
    const run = data.listWorkspaceRunHistory.flatMap((w) => w.teamDefinitions).flatMap((d) => d.runs).find((r) => r.teamRunId === teamRunId);
    return run ? { isActive: run.isActive, terminated: Boolean(run.terminatedAt), members: Object.fromEntries(run.members.map((m) => [m.memberAddress, m.status])) } : null;
  };

  const newTeam = async () => {
    const team = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: { teamDefinitionId: teamDef,
      teamConfigs: [{ teamAddress: '/', ...config }], memberConfigs: ['a', 'b', 'c'].map((m) => ({ memberAddress: `/${m}`, agentDefinitionId: ids[m], ...config })) } })).createAgentTeamRun;
    if (!team.success) throw new Error(team.message);
    const tree = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: team.teamRunId })).getTeamRunResumeConfig.executionTree;
    const members = Object.fromEntries(['a', 'b', 'c'].map((m) => [m, tree.root_team.members.find((x) => x.address === `/${m}`).agent_run_id]));
    const view = await socket(`agent-team/${team.teamRunId}`);
    await waitRunSocketReady(view.frames, `agent-team/${team.teamRunId}`);
    statusSocket.ws.send(JSON.stringify({ type: 'SUBSCRIBE', payload: { runs: [{ kind: 'agent_team', runId: team.teamRunId }] } }));
    return { teamRunId: team.teamRunId, members, view };
  };
  const named = (team, statuses) => Object.fromEntries(Object.entries(team.members).map(([m, id]) => [m, statuses[id] ?? null]));
  const record = async (team, label) => {
    await sleep(2500);
    const live = liveOf(team.teamRunId);
    return { label, at: new Date().toISOString(), live: { team: live.teamStatus, members: named(team, live.agents) }, stored: await storedOf(team.teamRunId) };
  };
  const work = async (team, member) => {
    const id = randomUUID();
    team.view.ws.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content: `HOLD_TURN ${member}`, context_file_paths: [], image_urls: [], agent_run_id: team.members[member], message_id: id, dedupe_key: id } }));
    await until(`${member} running`, () => liveOf(team.teamRunId).agents[team.members[member]] === 'running', 60_000);
  };
  const composerStop = async (team, member) => {
    const commandId = randomUUID();
    team.view.ws.send(JSON.stringify({ type: 'INTERRUPT_GENERATION', payload: { command_id: commandId, agent_run_id: team.members[member] } }));
    const ack = await until('stop answered', () => team.view.frames.find((f) => f.type === 'AGENT_COMMAND_ACK' && f.payload?.command_id === commandId), 30_000);
    return { state: ack.payload.state, code: ack.payload.code ?? null };
  };
  const terminateTeam = async (team) => (await gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', { id: team.teamRunId })).terminateAgentTeamRun;

  const runCase = async (id, fn) => {
    try { evidence.cases[id] = { result: 'Observed', ...(await fn()) }; } catch (e) { evidence.cases[id] = { result: 'Error', error: e.message }; }
    console.log(`[729] ${runtime} ${id}: ${JSON.stringify(evidence.cases[id])}`);
    await save();
  };

  await runCase('R1 composer Stop on a, all three working', async () => {
    const team = await newTeam();
    for (const m of ['a', 'b', 'c']) await work(team, m);
    const before = await record(team, 'before: a, b, c working');
    const answer = await composerStop(team, 'a');
    const after = await record(team, 'after the composer Stop on a');
    team.view.ws.close();
    return { answer, before, after };
  });
  await runCase('R2 composer Stop on a, only a working (b, c never started: the screenshot)', async () => {
    const team = await newTeam();
    await work(team, 'a');
    const before = await record(team, 'before: only a working');
    const answer = await composerStop(team, 'a');
    const after = await record(team, 'after the composer Stop on a');
    team.view.ws.close();
    return { answer, before, after };
  });
  await runCase('R3 Settings stop with member a open (= Terminate team), all three working', async () => {
    const team = await newTeam();
    for (const m of ['a', 'b', 'c']) await work(team, m);
    const before = await record(team, 'before: a, b, c working');
    const answer = await terminateTeam(team);
    const after = await record(team, 'after the Settings stop / Terminate team');
    team.view.ws.close();
    return { answer, before, after };
  });
  statusSocket.ws.close();
} catch (error) {
  evidence.failure = String(error?.stack ?? error);
  console.error(error);
} finally {
  if (backend && backend.exitCode === null) {
    process.kill(-backend.pid, 'SIGTERM');
    await until('backend exit', () => backend.exitCode !== null || backend.signalCode !== null, 15_000).catch(() => process.kill(-backend.pid, 'SIGKILL'));
  }
  evidence.cleanup.backend = backend ? (backend.exitCode ?? backend.signalCode) : 'not started';
  await fsp.rm(dataRoot, { recursive: true, force: true }).catch(() => undefined);
  evidence.cleanup.dataRootRemoved = !fs.existsSync(dataRoot);
  await save();
  console.log(`[729] evidence ${path.join(out, `evidence-${runtime}.json`)}`);
}
