#!/usr/bin/env node
// IMP-R2-22 (autobyteus-708, PM): on an ORDINARY upgrade (in order, uninterrupted), from which release does a retained task
// run's stored attachment link stop being served? Synthetic data only. Run under `env -i` with an owned HOME and TMPDIR, from a
// release's built server folder (`autobyteus-server-ts` of a worktree at that tag):
//   node IMP-R2-22-release-bisect.mjs base  <baseRoot>             (once, with v1.5.0-beta.1's server: the first with 20260926)
//   node IMP-R2-22-release-bisect.mjs probe <baseRoot> <workRoot>  (per release, on a fresh copy of the base)
// base: that release's server creates a Team run (its member `/worker`) and finalizes an attachment for the member, as its own
// E2E fixture does; stopped, the package is staged as a release before 20260926 stored it, as that release's case 1 does: a
// retained task of `/worker` in the tree's `taskExecutions`, its own file in its folder, and the member's and the task's traces
// holding the old link form `/rest/team-runs/<team>/members/%2Fworker/context-files/<file>`; 20260926's record is deleted.
// probe: the release's server starts once on the copy (its migrations run in order); then each stored link is fetched.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';

const [mode, baseRoot, workRoot] = process.argv.slice(2);
const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
const credential = `own_${randomBytes(32).toString('base64url')}`;
const headers = (extra = {}) => ({ authorization: `Bearer ${credential}`, ...extra });

const provider = http.createServer(async (req, res) => {
  if (req.url?.includes('/api/v0/models') || req.url?.includes('/v1/models')) {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ data: [{ id: 'attachment-fixture' }], models: [{ key: 'attachment-fixture', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    return;
  }
  for await (const _ of req);
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const base = { id: randomUUID(), object: 'chat.completion.chunk', created: 1, model: 'attachment-fixture' };
  res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: 'ok' }, finish_reason: 'stop' }] })}\n\n`);
  res.end('data: [DONE]\n\n');
});

const start = async (root, providerOrigin) => {
  const env = { ...process.env, DATABASE_URL: `file:${path.join(root, 'db', 'production.db')}`, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '',
    AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential, ...(providerOrigin ? { LMSTUDIO_HOSTS: providerOrigin } : {}) };
  const at = Date.now();
  let logs = '';
  const child = spawn(process.execPath, ['dist/app.js', '--data-dir', root, '--host', '127.0.0.1', '--port', '0'], { cwd: process.cwd(), env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (d) => { logs += d; }); child.stderr.on('data', (d) => { logs += d; });
  for (;;) {
    if (child.exitCode !== null) throw new Error(`the server exited:\n${logs.slice(-4000)}`);
    if (Date.now() - at > 600_000) { child.kill('SIGKILL'); throw new Error(`no start in 10 minutes:\n${logs.slice(-4000)}`); }
    const listening = logs.includes('Server listening on 127.0.0.1:0') ? [...logs.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].at(-1) : null;
    if (listening && await fetch(`${listening[1]}/rest/health`).then((r) => r.status === 200, () => false)) {
      return { origin: listening[1], logs: () => logs, startMs: Date.now() - at,
        stop: async () => { const exited = once(child, 'exit'); child.kill('SIGTERM'); await exited; } };
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
};
const gql = async (origin, query, variables = {}) => {
  const response = await fetch(`${origin}/graphql`, { method: 'POST', headers: headers({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
  const result = await response.json();
  if (result.errors) throw new Error(JSON.stringify(result.errors));
  return result.data;
};
const records = (root) => {
  const out = {};
  for (const name of ['production.db', 'test.db']) {
    const file = path.join(root, 'db', name);
    if (!fs.existsSync(file)) continue;
    const db = new DatabaseSync(file);
    try { out[name] = db.prepare("SELECT migration_id, status FROM app_data_migration_records WHERE migration_id >= '20260926' OR status <> 'SUCCEEDED' ORDER BY migration_id").all(); }
    catch (error) { out[name] = String(error); }
    db.close();
  }
  return out;
};
const userRow = (id, link) => `${JSON.stringify({ id, trace_type: 'user', content: 'Preserved', media: { images: [link] } })}\n`;

if (mode === 'base') {
  provider.listen(0, '127.0.0.1'); await once(provider, 'listening');
  const providerOrigin = `http://127.0.0.1:${provider.address().port}`;
  fs.mkdirSync(baseRoot, { recursive: true });
  fs.writeFileSync(path.join(baseRoot, '.env'), 'APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n');
  const s = await start(baseRoot, providerOrigin);
  try {
    await gql(s.origin, 'mutation($value:String!){updateServerSetting(key:"LMSTUDIO_HOSTS",value:$value)}', { value: providerOrigin });
    await gql(s.origin, 'mutation {reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
    const models = await gql(s.origin, 'query {providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
    const model = models.providerModelCatalogSnapshots.flatMap((x) => x.llmModels).find((x) => x.modelIdentifier.startsWith('attachment-fixture:'))?.modelIdentifier;
    if (!model) throw new Error('no fixture model');
    const agent = await gql(s.origin, 'mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: {
      name: 'Bisect Worker', role: 'assistant', description: 'Disposable', instructions: 'Respond briefly.', toolNames: [] } });
    const config = { llmModelIdentifier: model, llmConfig: null, autoExecuteTools: false, runtimeKind: 'autobyteus', workspaceRootPath: baseRoot };
    const team = await gql(s.origin, 'mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: {
      name: 'Bisect Team', description: 'Disposable', instructions: 'Validate.', coordinatorMemberName: 'worker',
      nodes: [{ memberName: 'worker', ref: agent.createAgentDefinition.id, refScope: 'SHARED' }] } });
    const created = await gql(s.origin, 'mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: {
      teamDefinitionId: team.createAgentTeamDefinition.id, teamConfigs: [{ teamAddress: '/', ...config }],
      memberConfigs: [{ memberAddress: '/worker', agentDefinitionId: agent.createAgentDefinition.id, ...config }] } });
    if (!created.createAgentTeamRun.success) throw new Error(created.createAgentTeamRun.message);
    const teamRunId = created.createAgentTeamRun.teamRunId;
    const resume = await gql(s.origin, 'query($teamRunId:String!){getTeamRunResumeConfig(teamRunId:$teamRunId){executionTree}}', { teamRunId });
    const runId = resume.getTeamRunResumeConfig.executionTree.root_team.members[0].agent_run_id;
    const form = new FormData(); form.set('owner', JSON.stringify({ kind: 'team_member_draft', teamDraftId: 'draft', memberAddress: '/worker' }));
    form.set('file', new Blob([new Uint8Array(PNG)], { type: 'image/png' }), 'image.png');
    const uploaded = await (await fetch(`${s.origin}/rest/context-files/upload`, { method: 'POST', headers: headers(), body: form })).json();
    const finalized = await (await fetch(`${s.origin}/rest/context-files/finalize`, { method: 'POST', headers: headers({ 'content-type': 'application/json' }), body: JSON.stringify({
      draftOwner: { kind: 'team_member_draft', teamDraftId: 'draft', memberAddress: '/worker' }, finalOwner: { kind: 'team_member_final', teamRunId, agentRunId: runId }, attachments: [uploaded] }) })).json();
    const stored = finalized.attachments[0].storedFilename;
    await gql(s.origin, 'mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}', { id: teamRunId }).catch(() => undefined);
    await s.stop();
    // Staged as a release before 20260926 stored it.
    const teamDir = path.join(baseRoot, 'memory', 'agent_teams', teamRunId);
    const treePath = path.join(teamDir, 'team_run_execution_tree.json');
    const tree = JSON.parse(fs.readFileSync(treePath, 'utf8'));
    tree.rootTeam.taskExecutions.push({ address: '/worker', agentRunId: 'retained-task', platformAgentRunId: null, delegatorAgentRunId: runId, startedAt: '2026-09-20T00:00:00.000Z' });
    fs.writeFileSync(treePath, JSON.stringify(tree));
    fs.mkdirSync(path.join(teamDir, 'retained-task', 'context_files'), { recursive: true });
    fs.writeFileSync(path.join(teamDir, 'retained-task', 'context_files', stored), 'task bytes');
    const old = `/rest/team-runs/${teamRunId}/members/%2Fworker/context-files/${stored}`;
    fs.writeFileSync(path.join(teamDir, 'retained-task', 'raw_traces_active.jsonl'), userRow('task-row', old));
    fs.writeFileSync(path.join(teamDir, runId, 'raw_traces_active.jsonl'), userRow('member-row', old));
    const db = new DatabaseSync(path.join(baseRoot, 'db', 'production.db'));
    db.prepare("DELETE FROM app_data_migration_records WHERE migration_id = '20260926_team_context_file_execution_locators_v1'").run();
    db.close();
    fs.writeFileSync(path.join(baseRoot, 'base.json'), JSON.stringify({ teamRunId, memberRunId: runId, stored, old, startMs: s.startMs }, null, 2));
    console.log(JSON.stringify({ base: baseRoot, teamRunId, memberRunId: runId, stored, old }));
  } finally { provider.close(); provider.closeAllConnections(); }
} else if (mode === 'probe') {
  const base = JSON.parse(fs.readFileSync(path.join(baseRoot, 'base.json'), 'utf8'));
  fs.cpSync(baseRoot, workRoot, { recursive: true });
  fs.copyFileSync(path.join(workRoot, 'db', 'production.db'), path.join(workRoot, 'db', 'test.db'));
  const s = await start(workRoot, null);
  const out = { cwd: process.cwd(), startMs: s.startMs };
  try {
    const find = (dir, name) => {
      const found = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const full = path.join(dir, entry.name);
        if (entry.name === name) found.push(full);
        found.push(...find(full, name));
      }
      return found;
    };
    const memory = path.join(workRoot, 'memory');
    for (const [label, run, rowId, bytes] of [['task', 'retained-task', 'task-row', 'task bytes'], ['member', base.memberRunId, 'member-row', null]]) {
      const folders = find(memory, run).filter((folder) => fs.existsSync(path.join(folder, 'raw_traces_active.jsonl')));
      const entry = { folders: folders.map((folder) => path.relative(memory, folder)) };
      for (const folder of folders) {
        const row = fs.readFileSync(path.join(folder, 'raw_traces_active.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).find((r) => r.id === rowId);
        if (!row) continue;
        entry.storedLink = row.media.images[0];
        const response = await fetch(`${s.origin}${entry.storedLink}`, { headers: headers() });
        entry.status = response.status;
        const body = Buffer.from(await response.arrayBuffer());
        entry.bytesMatch = response.status === 200 ? (bytes === null ? body.equals(PNG) : body.toString() === bytes) : null;
      }
      out[label] = entry;
    }
  } finally { await s.stop(); }
  out.records = records(workRoot);
  out.failedOrPending = Object.fromEntries(Object.entries(out.records).map(([k, v]) => [k, Array.isArray(v) ? v.filter((r) => r.status !== 'SUCCEEDED' && r.status !== 'SUCCEEDED_WITH_WARNINGS') : v]));
  delete out.records;
  fs.rmSync(workRoot, { recursive: true, force: true });
  console.log(JSON.stringify(out));
}
