#!/usr/bin/env node
// TICKET PROBE (autobyteus-87, Solution Designer): which instructions and members a conversation gets after its application
// is replaced by a newer package, and after a team is edited in AutoByteus, in one running server.
// A real built node, an invented application (build-package.mjs) and the AutoByteus runtime over a stand-in
// OpenAI-compatible endpoint, which records the system prompt of every request. No account, no outside request.
//   R0 version 1: a team conversation (T1), a team conversation nobody spoke in (T0), a single agent's conversation (A1)
//   R1 version 2 is installed over it (a package file, "Replace") while it runs; T1, T0, A1 go on; new ones start (T2, A2)
//   R2 the application is stopped and entered again; T1 and A1 are reopened
//   R3 stopped, version 3 installed, entered; T1 and A1 reopened; new ones start (T3, A3)
//   E1 a team made in AutoByteus runs, its instructions are edited: the open run, a new run, the first run stopped and continued
// It reports what it found; it judges nothing.
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web'), serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToProbeProcess, ownerHeaders, ownerSocketUrl, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const evidence = { startedAt: new Date().toISOString(), cases: {}, error: null };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (label, fn, ms = 60000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(100); } throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`); };
const choosePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const exited = c => c.exitCode !== null || c.signalCode !== null;
const stop = async c => { if (!c || exited(c)) return 'stopped'; try { process.kill(-c.pid, 'SIGTERM'); } catch {} for (let i = 0; i < 150 && !exited(c); i += 1) await sleep(100); if (!exited(c)) { try { process.kill(-c.pid, 'SIGKILL'); } catch {} await sleep(1000); } return exited(c) ? 'stopped' : `STILL RUNNING ${c.pid}`; };

const requests = [];
const standIn = http.createServer(async (req, res) => {
  if (req.method === 'GET') { res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: [{ key: 'stand-in-model', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] })); return; }
  let raw = ''; for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw), content = m => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content ?? null));
  requests.push({ lastUser: content((body.messages ?? []).filter(m => m.role === 'user').at(-1) ?? { content: '' }), userMessages: (body.messages ?? []).filter(m => m.role === 'user').length,
    system: (body.messages ?? []).filter(m => m.role === 'system').map(content).join('\n') });
  const chunk = (delta, finish) => ({ id: `s-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: 'OK.' }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
});

const ENTRY = `
import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  bindings: async (_input, context) => (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, launchRequestId: b.launchRequestId, status: b.status, runtime: b.runtime })),
  reopen: async (input, context) => { try { const b = await context.agentExecution.reopen(input.bindingId); return { status: b.status, runtime: b.runtime }; } catch (error) { return { error: error.message }; } },
  sendToMember: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; } catch (error) { return { error: error.message }; } },
} };`;

let owned, backend;
await fs.mkdir(outputDir, { recursive: true });
try {
  owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab87-')));
  const data = path.join(owned, 'server-data');
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(data, f), { recursive: true });
  await new Promise(resolve => standIn.listen(0, '127.0.0.1', resolve));
  const port = await choosePort(), backendUrl = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);

  /** Version `v` of the application: marked team and agent instructions; version 1 has `helper`, later ones `checker`. */
  const buildVersion = async v => {
    const pkg = buildConfigurationProbePackage({ destination: path.join(owned, `v${v}`), agent: true });
    const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
    await fs.writeFile(pkg.manifestPath, JSON.stringify({ ...manifest, name: 'Garden Notes' }, null, 2));
    const team = path.join(pkg.applicationRoot, 'agent-teams/probe-team'), second = v === 1 ? 'helper' : 'checker';
    await fs.appendFile(path.join(team, 'team.md'), `\nTEAM-TEXT-V${v}\n`);
    await fs.appendFile(path.join(team, 'agents/probe/agent.md'), `\nLEAD-TEXT-V${v}\n`);
    await fs.appendFile(path.join(pkg.applicationRoot, 'agents/probe-solo/agent.md'), `\nSOLO-TEXT-V${v}\n`);
    const config = JSON.parse(await fs.readFile(path.join(team, 'team-config.json'), 'utf8'));
    config.members.push({ memberName: second, ref: second, refScope: 'team_local' });
    config.handoffs = [{ from: '/probe', to: `/${second}`, rules: [`RULE-V${v}: ask the ${second}.`] }];
    await fs.writeFile(path.join(team, 'team-config.json'), JSON.stringify(config, null, 2));
    await fs.cp(path.join(team, 'agents/probe'), path.join(team, `agents/${second}`), { recursive: true });
    const md = path.join(team, `agents/${second}/agent.md`);
    await fs.writeFile(md, (await fs.readFile(md, 'utf8')).replace('name: Probe Agent', `name: ${second} agent`));
    const dist = path.join(pkg.applicationRoot, 'backend/dist');
    await fs.rename(path.join(dist, 'entry.mjs'), path.join(dist, 'fixture-entry.mjs'));
    await fs.writeFile(path.join(dist, 'entry.mjs'), ENTRY);
    const file = path.join(owned, `garden-notes-${v}.tar.gz`);
    execFileSync('tar', ['-czf', file, '-C', pkg.packageRoot, 'applications']);
    return file;
  };

  const out = createWriteStream(path.join(outputDir, 'backend.log'));
  backend = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], { cwd: serverDir, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'),
      // No Antigravity here (the fixture agents' own default): a member the new version adds then starts on the run's own
      // launch, the stand-in (autobyteus-87 DEC-005).
      ANTIGRAVITY_CLI_COMMAND: path.join(owned, 'no-antigravity'),
      OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: `http://127.0.0.1:${standIn.address().port}` }) });
  backend.stdout.pipe(out); backend.stderr.pipe(out);
  await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
  const graphql = async (query, variables) => { const b = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data; };
  const rest = async (method, route, body) => { const r = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  await graphql('mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}', { p: 'LMSTUDIO', r: 'autobyteus' });
  const model = (await graphql('query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}', { r: 'autobyteus' })).providerModelCatalogSnapshots.flatMap(x => x.llmModels.map(m => m.modelIdentifier)).find(id => id.startsWith('stand-in-model'));
  const install = async (file, replace) => { const t = Date.now(); await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: file, acceptUncheckedFile: true, replace } }); return Date.now() - t; };
  const files = { 1: await buildVersion(1), 2: await buildVersion(2), 3: await buildVersion(3) };
  await install(files[1], false);
  const encoded = encodeURIComponent((await graphql('{ listApplications { id } }')).listApplications[0].id);
  const configured = { runtimeKind: 'autobyteus', llmModelIdentifier: model };
  for (const [slot, launchOverride] of [['probeTeam', { kind: 'AGENT_TEAM', defaults: configured, memberProfiles: [] }], ['probeAgent', { kind: 'AGENT', ...configured }]]) {
    const put = await rest('PUT', `/applications/${encoded}/execution-resource-configurations/${slot}`, { launchOverride });
    if (put.status !== 200) throw new Error(`${slot}: ${JSON.stringify(put)}`);
  }
  const query = async (name, input = {}) => { const pagePath = (await rest('GET', `/applications/${encoded}/page`)).body.pagePath; const a = await rest('POST', `${pagePath}/backend/queries/${name}`, { input }); if (a.status !== 200) throw new Error(`${name}: ${a.status} ${JSON.stringify(a.body)}`); return a.body.result ?? a.body; };

  /** What the model was given with the input that carries `mark`. */
  const given = async mark => { const r = await waitFor(`the model was asked: ${mark}`, () => requests.find(x => x.lastUser.includes(mark)), 60000); await sleep(1500);
    return { team: [...r.system.matchAll(/TEAM-TEXT-V\d|OWN-TEAM-\w+/g)].map(m => m[0]).join() || null, agent: [...r.system.matchAll(/(?:LEAD|SOLO)-TEXT-V\d|OWN-LEAD-\w+/g)].map(m => m[0]).join() || null,
      rules: [...r.system.matchAll(/RULE-V\d/g)].map(m => m[0]).join() || null, secondMember: ['helper', 'checker'].filter(n => r.system.includes(`/${n}`)).join() || null,
      userMessagesInContext: r.userMessages, notice: r.lastUser.includes('Your team changed') }; };
  let n = 0;
  const say = async (bindingId, memberAddress = null) => { const mark = `MARK-${++n}.`; const answer = await query('sendToMember', { bindingId, memberAddress, text: `Hello ${mark}` }); return answer.sent ? given(mark) : answer; };
  const startTeam = async id => { const mark = `MARK-${++n}.`; const run = await query('launchProbeRun', { launchRequestId: id, text: `Hello ${mark}` }); return { run, got: await given(mark) }; };
  const startAgent = async id => { const mark = `MARK-${++n}.`; const run = await query('launchProbeAgentRun', { launchRequestId: id, text: `Hello ${mark}` }); return { run, got: await given(mark) }; };
  const bindings = async () => (await query('bindings')).map(b => ({ id: b.launchRequestId, status: b.status, members: b.runtime.members?.map(m => m.memberAddress) }));
  const storedMembers = async teamRunId => { const t = JSON.parse(await fs.readFile(path.join(data, 'memory/agent_teams', teamRunId, 'team_run_execution_tree.json'), 'utf8')); return { members: t.rootTeam.members.map(m => m.address), former: (t.rootTeam.formerMembers ?? []).map(m => m.address), rules: JSON.stringify(t.handoffs).match(/RULE-V\d/g) }; };

  const T1 = await startTeam('T1'), A1 = await startAgent('A1');
  const T0 = await query('launchProbeRun', { launchRequestId: 'T0', deferInput: true });
  evidence.cases.R0 = { T1: T1.got, A1: A1.got };

  const stopApp = () => rest('POST', `/applications/${encoded}/backend/stop`), enter = () => rest('POST', `/applications/${encoded}/backend/ensure-ready`);
  const ms = await install(files[2], true);
  evidence.cases.R1 = { replacedWhileRunningMs: ms, engineAfter: (await rest('GET', `/applications/${encoded}/backend/status`)).body };
  // Since autobyteus-87 the replaced application stays stopped, its conversations ended, until the user enters it. On the
  // build before the fix these two steps change nothing.
  await enter();
  for (const bindingId of [T1.run.bindingId, T0.bindingId, A1.run.bindingId]) await query('reopen', { bindingId });
  Object.assign(evidence.cases.R1, { bindingsAfter: await bindings(),
    T1: await say(T1.run.bindingId), T0_firstMessage: await say(T0.bindingId), A1: await say(A1.run.bindingId), T1_oldMember: await say(T1.run.bindingId, '/helper'), T1_newMember: await say(T1.run.bindingId, '/checker') });
  const T2 = await startTeam('T2'), A2 = await startAgent('A2');
  Object.assign(evidence.cases.R1, { T2_new: T2.got, A2_new: A2.got, T1_stored: await storedMembers(T1.run.teamRunId), T2_stored: await storedMembers(T2.run.teamRunId) });

  await stopApp(); await enter();
  evidence.cases.R2 = { bindingsAfterStopAndEnter: await bindings(), T1_reopened: await query('reopen', { bindingId: T1.run.bindingId }), A1_reopened: await query('reopen', { bindingId: A1.run.bindingId }) };
  Object.assign(evidence.cases.R2, { sameTeamRun: evidence.cases.R2.T1_reopened.runtime?.teamRunId === T1.run.teamRunId, T1: await say(T1.run.bindingId), A1: await say(A1.run.bindingId), T1_stored: await storedMembers(T1.run.teamRunId) });

  await stopApp(); await install(files[3], true); await enter();
  await query('reopen', { bindingId: T1.run.bindingId }); await query('reopen', { bindingId: A1.run.bindingId });
  evidence.cases.R3 = { T1: await say(T1.run.bindingId), A1: await say(A1.run.bindingId), T3_new: (await startTeam('T3')).got, A3_new: (await startAgent('A3')).got };

  // E1: a team of AutoByteus's own.
  const lead = (await graphql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: { name: 'Own lead', role: 'assistant', description: 'Leads.', instructions: 'OWN-LEAD-ONE', toolNames: [] } })).createAgentDefinition.id;
  const team = (await graphql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: { name: 'Own team', description: 'Own', instructions: 'OWN-TEAM-ONE', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const workspace = path.join(owned, 'workspace'); await fs.mkdir(workspace);
  const config = { workspaceRootPath: workspace, ...configured, llmConfig: null, autoExecuteTools: true };
  const startOwn = async () => { const r = (await graphql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: { teamDefinitionId: team, teamConfigs: [{ teamAddress: '/', ...config }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: lead, ...config }] } })).createAgentTeamRun; if (!r.success) throw new Error(r.message); return r.teamRunId; };
  const sayOwn = async teamRunId => {
    const mark = `MARK-${++n}.`, socket = new WebSocket(ownerSocketUrl(`${backendUrl.replace('http', 'ws')}/ws/agent-team/${teamRunId}`)); const seen = [];
    socket.addEventListener('message', e => seen.push(String(e.data)));
    await waitFor('team stream', () => seen.some(x => x.includes('TEAM_EXECUTION_VIEW_SNAPSHOT')));
    const tree = JSON.parse(await fs.readFile(path.join(data, 'memory/agent_teams', teamRunId, 'team_run_execution_tree.json'), 'utf8'));
    const id = `e2e-${randomUUID()}`;
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: id, dedupe_key: `agent_run_input:e2e:${id}`, context_file_paths: [], image_urls: [], agent_run_id: tree.rootTeam.members[0].agentRunId, content: `Hello ${mark}` } }));
    const got = await given(mark); socket.close(); return { team: got.team, agent: got.agent, userMessagesInContext: got.userMessagesInContext };
  };
  const own1 = await startOwn(); evidence.cases.E1 = { before: await sayOwn(own1) };
  const revision = (await graphql('{ agentTeamDefinitions { id revision } }')).agentTeamDefinitions.find(t => t.id === team).revision;
  await graphql('mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id}}', { input: { id: team, expectedRevision: revision, instructions: 'OWN-TEAM-TWO' } });
  await graphql('mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}', { input: { id: lead, instructions: 'OWN-LEAD-TWO' } });
  evidence.cases.E1.openRunAfterEdit = await sayOwn(own1);
  evidence.cases.E1.newRunAfterEdit = await sayOwn(await startOwn());
  evidence.cases.E1.stopped = (await graphql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}', { id: own1 })).terminateAgentTeamRun.success;
  evidence.cases.E1.firstRunStoppedAndContinued = await sayOwn(own1);
} catch (e) { evidence.error = e.stack; console.error(e); process.exitCode = 1; }
finally {
  evidence.cleanup = { backend: await stop(backend) };
  standIn.closeAllConnections(); standIn.close();
  let text = redactCredentials(JSON.stringify(evidence, null, 1));
  if (owned) { text = text.split(owned).join('<test-data>'); await fs.rm(owned, { recursive: true, force: true }); }
  await fs.writeFile(path.join(outputDir, 'result.json'), text.split(os.homedir()).join('~'));
  console.log(text);
}
