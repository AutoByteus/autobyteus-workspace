#!/usr/bin/env node
// TICKET PROBE (autobyteus-86, API/E2E, API-11): "Conversations you already have keep theirs" for a team conversation.
// A real built node and the fixture application (build-package.mjs) with its team given a second member. Two runtimes, no
// account and no outside request: the scripted Antigravity CLI (A) and the AutoByteus runtime over a stand-in
// OpenAI-compatible endpoint in LMSTUDIO_HOSTS (B). The application talks to the team through its backend, as its page does.
//   T1 a new team conversation: the coordinator works on A in the default folder
//   T2 Configure's Save (the same PUT): the team on B and a custom folder
//   T3 the same conversation: the coordinator again
//   T4 the node stopped and started again; the second member gets its first message in that conversation
//   T5 a new team conversation: every member on B in the custom folder
// Ground truth: the team run's stored execution tree, the CLI's launch arguments and the stand-in's requests.
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web'), serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToProbeProcess, ownerHeaders, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const A = 'gemini-3.8-flash-low';
const evidence = { startedAt: new Date().toISOString(), cases: {}, checks: [], error: null };
const check = (name, ok, found) => { evidence.checks.push({ name, result: ok ? 'Pass' : 'Fail', ...(ok ? {} : { found }) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (label, fn, ms = 60000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(150); } throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`); };
const choosePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const exited = c => c.exitCode !== null || c.signalCode !== null;
const start = (cmd, args, cwd, env, log) => { const out = createWriteStream(log, { flags: 'a' }); const c = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.pipe(out); c.stderr.pipe(out); return c; };
const stop = async c => { if (!c || exited(c)) return 'stopped'; try { process.kill(-c.pid, 'SIGTERM'); } catch {} for (let i = 0; i < 150 && !exited(c); i += 1) await sleep(100); if (!exited(c)) { try { process.kill(-c.pid, 'SIGKILL'); } catch {} await sleep(1000); } return exited(c) ? 'stopped' : `STILL RUNNING ${c.pid}`; };

const standIn = { requests: [] };
const standInServer = http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: [{ key: 'second-runtime-model', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    return;
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  const content = m => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content ?? null));
  standIn.requests.push({ model: body.model, lastUser: content((body.messages ?? []).filter(m => m.role === 'user').at(-1) ?? { content: '' }),
    system: (body.messages ?? []).filter(m => m.role === 'system').map(content).join('\n') });
  const chunk = (delta, finish) => ({ id: `standin-${standIn.requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: 'Reply from the second runtime.' }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
});

// The fixture backend, and two queries: the team's member addresses, and a message to one member (what a page's chat for
// that member sends).
const ENTRY = `
import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  memberAddresses: async (_input, context) => (await context.agentResources.requireRunnable("probeTeam")).leaves.map((leaf) => leaf.memberAddress),
  sendToMember: async (input, context) => { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; },
} };`;

let owned, backend;
await fs.mkdir(outputDir, { recursive: true });
try {
  owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab86t-')));
  const data = path.join(owned, 'server-data');
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(data, f), { recursive: true });
  const customFolder = path.join(owned, 'seed-catalogue');
  await fs.mkdir(customFolder);
  const argvLog = path.join(owned, 'argv.jsonl');
  await new Promise(resolve => standInServer.listen(0, '127.0.0.1', resolve));
  const standInOrigin = `http://127.0.0.1:${standInServer.address().port}`;
  const port = await choosePort();
  const backendUrl = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const pkg = buildConfigurationProbePackage({ destination: path.join(owned, 'package') });
  const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
  await fs.writeFile(pkg.manifestPath, JSON.stringify({ ...manifest, name: 'Garden Notes' }, null, 2));
  const teamRoot = path.join(pkg.applicationRoot, 'agent-teams/probe-team');
  const teamConfig = JSON.parse(await fs.readFile(path.join(teamRoot, 'team-config.json'), 'utf8'));
  teamConfig.members.push({ memberName: 'helper', ref: 'helper', refScope: 'team_local' });
  await fs.writeFile(path.join(teamRoot, 'team-config.json'), JSON.stringify(teamConfig, null, 2));
  await fs.cp(path.join(teamRoot, 'agents/probe'), path.join(teamRoot, 'agents/helper'), { recursive: true });
  const helperMd = await fs.readFile(path.join(teamRoot, 'agents/helper/agent.md'), 'utf8');
  await fs.writeFile(path.join(teamRoot, 'agents/helper/agent.md'), helperMd.replace('name: Probe Agent', 'name: Helper Agent'));
  const distDir = path.join(pkg.applicationRoot, 'backend/dist');
  await fs.rename(path.join(distDir, 'entry.mjs'), path.join(distDir, 'fixture-entry.mjs'));
  await fs.writeFile(path.join(distDir, 'entry.mjs'), ENTRY);

  const startNode = async () => {
    backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], serverDir,
      withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'),
        ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_ARGV_LOG: argvLog,
        OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: standInOrigin }), path.join(outputDir, 'backend.log'));
    await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
  };
  await startNode();
  const graphql = async (query, variables) => { const b = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data; };
  const rest = async (method, route, body) => { const r = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  const listNative = async () => {
    await graphql('mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}', { p: 'LMSTUDIO', r: 'autobyteus' });
    return (await graphql('query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}', { r: 'autobyteus' })).providerModelCatalogSnapshots.flatMap(x => x.llmModels.map(m => m.modelIdentifier));
  };
  const B = (await listNative()).find(id => id.startsWith('second-runtime-model'));
  if (!B) throw new Error('the stand-in model is not listed');
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const encoded = encodeURIComponent((await graphql('{ listApplications { id } }')).listApplications[0].id);
  const query = async (name, input) => {
    const pagePath = (await rest('GET', `/applications/${encoded}/page`)).body.pagePath;
    const answer = await rest('POST', `${pagePath}/backend/queries/${name}`, { input });
    if (answer.status !== 200) throw new Error(`${name}: ${answer.status} ${JSON.stringify(answer.body)}`);
    return answer.body.result ?? answer.body;
  };

  const launches = async () => (await fs.readFile(argvLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(l => { const { argv } = JSON.parse(l); const of = name => argv[argv.indexOf(name) + 1]; return { agent: of('--agent'), model: of('--model'), folder: of('--add-dir') }; });
  const teamsDir = path.join(data, 'memory', 'agent_teams');
  /** Each team run's members as the node stored them. */
  const teamRuns = async () => {
    const found = {};
    for (const id of await fs.readdir(teamsDir).catch(() => [])) {
      const tree = JSON.parse(await fs.readFile(path.join(teamsDir, id, 'team_run_execution_tree.json'), 'utf8').catch(() => 'null'));
      if (!tree) continue;
      const members = {};
      // Each member is `address` + `agentRunId` + `launchConfiguration` (team-run-execution-tree-schema.ts).
      const walk = node => { if (!node || typeof node !== 'object') return; if (node.address && node.agentRunId && node.launchConfiguration) members[node.address] = { runtimeKind: node.launchConfiguration.runtimeKind, model: node.launchConfiguration.llmModelIdentifier, folder: node.launchConfiguration.workspaceRootPath };
        for (const value of Object.values(node)) walk(value); };
      walk(tree);
      found[id] = members;
    }
    return found;
  };

  const [coordinator, helper] = (await query('memberAddresses', {})).sort((left, right) => Number(right.includes('probe')) - Number(left.includes('probe')));
  evidence.models = { A: `antigravity_cli ${A}`, B: `autobyteus ${B}` };
  evidence.members = { coordinator, helper };

  // T1
  const started = await query('launchProbeRun', { launchRequestId: 'team-1', text: 'Hello team.' });
  await waitFor('the coordinator started', async () => (await launches()).length === 1);
  await sleep(2000);
  const teamRunId = started.teamRunId;
  const stored = (await teamRuns())[teamRunId];
  evidence.cases.T1 = { members: stored, launches: await launches(), standInRequests: standIn.requests.length };
  const defaultFolder = evidence.cases.T1.launches[0].folder;
  check('T1 the team conversation starts on runtime A in the default folder', Object.values(stored).length === 2 && Object.values(stored).every(m => m.runtimeKind === 'antigravity_cli' && m.model === A && m.folder === defaultFolder && m.folder !== customFolder) && standIn.requests.length === 0, evidence.cases.T1);

  // T2
  const put = await rest('PUT', `/applications/${encoded}/execution-resource-configurations/probeTeam`, { launchOverride: { kind: 'AGENT_TEAM', defaults: { runtimeKind: 'autobyteus', llmModelIdentifier: B, workspaceRootPath: customFolder }, memberProfiles: [] } });
  const saved = (await rest('GET', `/applications/${encoded}/execution-resource-configurations`)).body.slots.find(s => s.slot.slotKey === 'probeTeam')?.savedOverride?.launchOverride;
  evidence.cases.T2 = { status: put.status, saved };
  check('T2 Configure holds the team on runtime B and the custom folder', put.status === 200 && saved?.defaults?.runtimeKind === 'autobyteus' && saved.defaults.llmModelIdentifier === B && saved.defaults.workspaceRootPath === customFolder, evidence.cases.T2);

  // T3
  await query('sendToMember', { bindingId: started.bindingId, memberAddress: coordinator, text: 'Coordinator, after Configure.' });
  await sleep(3000);
  evidence.cases.T3 = { members: (await teamRuns())[teamRunId], launches: await launches(), standInRequests: standIn.requests.length };
  check('T3 the coordinator of the existing conversation keeps runtime A and its folder', Object.keys(stored).length === 2 && JSON.stringify(evidence.cases.T3.members) === JSON.stringify(stored) && evidence.cases.T3.standInRequests === 0
    && evidence.cases.T3.launches.every(l => l.model === A && l.folder === defaultFolder), evidence.cases.T3);

  // T4
  const before = (await launches()).length;
  evidence.cases.T4 = { nodeStopped: await stop(backend) };
  await startNode();
  await listNative();
  await query('sendToMember', { bindingId: started.bindingId, memberAddress: helper, text: 'Helper, your first task.' });
  await waitFor('the second member started', async () => (await launches()).length > before, 90000);
  await sleep(2000);
  Object.assign(evidence.cases.T4, { members: (await teamRuns())[teamRunId], launchesSinceRestart: (await launches()).slice(before), standInRequests: standIn.requests.length, teamRuns: Object.keys(await teamRuns()).length });
  check('T4 after a restart, the second member\'s first work in that conversation is on runtime A in its folder', Object.keys(stored).length === 2 && JSON.stringify(evidence.cases.T4.members) === JSON.stringify(stored) && evidence.cases.T4.standInRequests === 0 && evidence.cases.T4.teamRuns === 1
    && evidence.cases.T4.launchesSinceRestart.length >= 1 && evidence.cases.T4.launchesSinceRestart.every(l => l.model === A && l.folder === defaultFolder), evidence.cases.T4);

  // T5
  const second = await query('launchProbeRun', { launchRequestId: 'team-2', text: 'A new team conversation.' });
  await waitFor('the new conversation asked runtime B', () => standIn.requests.some(r => r.lastUser.includes('A new team conversation.')), 90000);
  await sleep(2000);
  const fresh = (await teamRuns())[second.teamRunId];
  evidence.cases.T5 = { members: fresh, asked: standIn.requests.filter(r => r.lastUser.includes('A new team conversation.')).map(r => ({ model: r.model, systemNamesCustomFolder: r.system.includes(customFolder) })) };
  check('T5 a new team conversation has every member on runtime B in the folder set in Configure', Object.values(fresh).length === 2 && Object.values(fresh).every(m => m.runtimeKind === 'autobyteus' && m.model === B && m.folder === customFolder) && evidence.cases.T5.asked.length >= 1, evidence.cases.T5);
} catch (e) { evidence.error = e.stack; console.error(e); }
finally {
  evidence.cleanup = { backend: await stop(backend) };
  standInServer.closeAllConnections(); standInServer.close();
  let text = redactCredentials(JSON.stringify(evidence, null, 1));
  if (owned) { text = text.split(owned).join('<test-data>'); await fs.rm(owned, { recursive: true, force: true }); }
  await fs.writeFile(path.join(outputDir, 'result.json'), text.split(os.homedir()).join('~'));
  const failed = evidence.checks.filter(entry => entry.result === 'Fail');
  console.log(`checks: ${evidence.checks.length - failed.length} passed, ${failed.length} failed${failed.length ? `: ${failed.map(entry => entry.name).join('; ')}` : ''}`);
  if (failed.length || evidence.error) process.exitCode = 1;
}
