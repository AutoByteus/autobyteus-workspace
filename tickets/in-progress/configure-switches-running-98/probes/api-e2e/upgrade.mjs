#!/usr/bin/env node
// TICKET PROBE (autobyteus-98, API/E2E: API-39): conversations made by the build before this change, switched by this
// build. One data folder: the base build (see base-dist.mjs) makes a spoken conversation, a failed one, an unspoken one
// and a Team's; the node is stopped, this build is started on the same data, and Configure is saved. Scripted runtimes
// only: the Codex usage-limit fake and a stand-in OpenAI-compatible endpoint. Invented content; `dist` is restored on
// every exit. --base-restart-control instead restarts the base build on its data, records what it reads, and ends.
// Run alone (it changes `dist`):
//   env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<folder> --backup=<folder>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const serverDir = path.join(root, 'autobyteus-server-ts');
const { removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot } =
  await import(pathToFileURL(path.join(root, 'test-support/live-e2e/test-runtime-bootstrap.mjs')).href);
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const backup = path.resolve(arg('backup'));
fs.mkdirSync(outputDir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evidence = { startedAt: new Date().toISOString(), commit: arg('commit', ''), steps: {}, checks: [], error: null };
let folder = '';
const save = () => {
  let text = JSON.stringify(evidence, null, 1);
  if (folder) text = text.split(folder).join('<test-data>');
  fs.writeFileSync(path.join(outputDir, 'result.json'), text.split(os.homedir()).join('~'));
};
const note = (key, value) => { evidence.steps[key] = value; console.log(`${key}: ${JSON.stringify(value)?.slice(0, 700)}`); save(); };
const check = (name, ok, found) => { evidence.checks.push({ name, result: ok ? 'Pass' : 'Fail', found }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${JSON.stringify(found)?.slice(0, 900)}`}`); save(); };
const until = async (label, read, accept = Boolean, ms = 120_000) => {
  const deadline = Date.now() + ms;
  let last;
  for (;;) {
    try { last = await read(); if (accept(last)) return last; } catch (error) { last = String(error.message ?? error); }
    if (Date.now() > deadline) throw new Error(`Timed out: ${label}; last ${JSON.stringify(last)?.slice(0, 1200)}`);
    await sleep(300);
  }
};
const HAND_OVER = /\[System: runtime hand-over\]/;
const baseDist = mode => note(`dist ${mode}`, execFileSync(process.execPath, [path.join(here, 'base-dist.mjs'), mode, backup]).toString().trim());

const model = { requests: [] };
const textOf = content => typeof content === 'string' ? content : Array.isArray(content) ? content.map(p => p?.text ?? '').join('\n') : JSON.stringify(content ?? '');
const modelServer = createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: ['switch-first', 'switch-second', 'switch-third'].map(key => ({ key, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] })) }));
    return;
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  const messages = body.messages ?? [];
  model.requests.push({ model: String(body.model), lastUser: textOf([...messages].reverse().find(m => m.role === 'user')?.content ?? ''), all: messages.map(m => textOf(m.content)).join('\n'), messages: messages.map(m => ({ role: m.role, text: textOf(m.content) })) });
  const chunk = (delta, finish) => ({ id: `s-${model.requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: 'OK from AutoByteus.' }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
});

const WRAPPER = `import base from "./probe-entry-98.mjs";
const told = [];
const tell = (family) => async (envelope) => { told.push({ family, bindingId: envelope.event.binding?.bindingId ?? null }); };
export default { ...base,
  eventHandlers: { runStarted: tell("RUN_STARTED"), runFailed: tell("RUN_FAILED"), runTerminated: tell("RUN_TERMINATED"), runOrphaned: tell("RUN_ORPHANED") },
  queries: { ...base.queries,
    told: async () => ({ told }),
    getProbe: async (input, context) => ({ status: (await context.agentExecution.get(input.bindingId))?.status ?? null }),
    sayProbe: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress ?? null }, input: { text: input.text } }); return { error: null }; }
      catch (error) { return { error: String(error?.message ?? error) }; } },
  } };`;

let server = null;
let runtimeRoot = '';
let applied = false;
const main = async () => {
  folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ab98u-')));
  const [home, packageRoot, state] = ['home', 'package', 'codex'].map(name => path.join(folder, name));
  for (const dir of [home, state]) fs.mkdirSync(dir, { recursive: true });
  const codexState = path.join(state, 'codex-state.json'), codexLog = path.join(state, 'codex-turns.jsonl');
  const setCodex = mode => fs.writeFileSync(codexState, JSON.stringify({ mode }));
  setCodex('limit');
  await new Promise(resolve => modelServer.listen(0, '127.0.0.1', resolve));
  const built = buildConfigurationProbePackage({ destination: packageRoot, applicationId: CONFIGURATION_PROBE_APPLICATION_ID, agent: true, runtimeKind: 'codex_app_server', model: 'gpt-e2e' });
  const bundlePath = path.join(built.applicationRoot, 'backend', 'bundle.json');
  const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  bundle.supportedExposures.eventHandlers = true;
  fs.writeFileSync(bundlePath, JSON.stringify(bundle));
  const dist = path.join(built.applicationRoot, 'backend', 'dist');
  fs.renameSync(path.join(dist, 'entry.mjs'), path.join(dist, 'probe-entry-98.mjs'));
  fs.writeFileSync(path.join(dist, 'entry.mjs'), WRAPPER);
  runtimeRoot = path.join(testRuntimeRoot, `ab98u-${Date.now()}`);
  const environment = { HOME: home, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: `http://127.0.0.1:${modelServer.address().port}`,
    CODEX_APP_SERVER_COMMAND: path.join(serverDir, 'tests/fixtures/codex-usage-limit-app-server.mjs'), CODEX_FAKE_STATE: codexState, CODEX_FAKE_LOG: codexLog,
    CODEX_FAKE_MODEL: 'gpt-e2e', CODEX_FAKE_RESET_AT: new Date(Date.now() + 3 * 3_600_000).toISOString() };
  const startNode = async () => { server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 420_000, environment }); };
  const gql = async (query, variables = {}) => {
    const reply = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    const body = await reply.json();
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data;
  };
  const rest = async (method, route, body) => {
    const reply = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await reply.text();
    return { status: reply.status, body: text ? JSON.parse(text) : null };
  };
  let base = '';
  const ready = async () => { const r = await rest('POST', `${base}/backend/ensure-ready`); if (r.status !== 200) throw new Error(`ensure-ready ${r.status}`); };
  const pagePath = async () => (await rest('GET', `${base}/page`)).body.pagePath;
  const q = async (name, input) => { const r = await rest('POST', `${await pagePath()}/backend/queries/${name}`, { input }); if (r.status !== 200) throw new Error(`${name}: ${r.status} ${JSON.stringify(r.body)}`); return r.body.result; };
  const read = async (bindingId, member = null) => (await rest('GET', `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}?version=2${member ? `&member=${encodeURIComponent(member)}` : ''}`)).body;
  const status = async bindingId => (await q('getProbe', { bindingId })).status;
  const tables = () => fs.readdirSync(runtimeRoot, { recursive: true }).map(String).filter(f => path.basename(f) === 'platform.sqlite').flatMap(f => {
    const db = new DatabaseSync(path.join(runtimeRoot, f), { readOnly: true });
    try { return db.prepare("select name from sqlite_master where type = 'table' order by name").all().map(r => r.name); } finally { db.close(); }
  });
  const configure = async (slot, launchOverride) => {
    const r = await rest(launchOverride ? 'PUT' : 'DELETE', `${base}/execution-resource-configurations/${slot}`, launchOverride ? { launchOverride } : undefined);
    return { status: r.status, switches: r.body?.conversationSwitches ?? null, error: r.status === 200 ? null : JSON.stringify(r.body).slice(0, 500) };
  };
  const atRest = (bindingId, member = null) => until('rest', async () => (await read(bindingId, member)).working, w => w === false);
  const view = async conversations => Object.fromEntries(await Promise.all(conversations.map(async ([label, bindingId, member]) => {
    const page = await read(bindingId, member);
    if (!Array.isArray(page?.entries)) return [label, { binding: await status(bindingId), readError: JSON.stringify(page).replaceAll(runtimeRoot, '<test-data>').slice(0, 300) }];
    return [label, { binding: await status(bindingId), ended: page.ended, working: page.working, runtime: page.model?.runtimeKind ?? null,
      model: String(page.model?.llmModelIdentifier ?? '').split(':')[0], notices: page.entries.filter(e => e.kind === 'NOTICE').length }];
  })));

  // --- The build before this change. ---
  baseDist('apply');
  applied = true;
  await startNode();
  await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } });
  const applicationId = (await gql('{ listApplications { id localApplicationId } }')).listApplications.find(a => a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  base = `/applications/${encodeURIComponent(applicationId)}`;
  await ready();
  const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map(m => m.modelIdentifier);
  const [first, second, third] = ['switch-first', 'switch-second', 'switch-third'].map(key => models.find(id => id.startsWith(key)));
  const to = id => ({ runtimeKind: 'autobyteus', llmModelIdentifier: id, llmConfig: null });
  const F = await q('launchProbeAgentRun', { launchRequestId: 'up-failed', text: 'Q1 fails at the provider' }); // the Codex fake's usage limit
  await until('FAILED', () => status(F.bindingId), v => v === 'FAILED');
  note('base save A', { agent: await configure('probeAgent', { kind: 'AGENT', ...to(first) }), team: await configure('probeTeam', { kind: 'AGENT_TEAM', defaults: to(first), memberProfiles: [] }) });
  const S = await q('launchProbeAgentRun', { launchRequestId: 'up-spoken', text: 'Q2 spoken' });
  await until('S answered', () => model.requests.some(r => r.lastUser.includes('Q2 spoken')));
  await atRest(S.bindingId);
  const U = await q('launchProbeAgentRun', { launchRequestId: 'up-unspoken', deferInput: true });
  const T = await q('launchProbeRun', { launchRequestId: 'up-team', text: 'Q3 team' });
  await until('T answered', () => model.requests.some(r => r.lastUser.includes('Q3 team')));
  await atRest(T.bindingId, '/probe');
  const conversations = [['failed', F.bindingId, null], ['spoken', S.bindingId, null], ['unspoken', U.bindingId, null], ['team', T.bindingId, '/probe']];
  const baseSave = { agent: await configure('probeAgent', { kind: 'AGENT', ...to(second) }), team: await configure('probeTeam', { kind: 'AGENT_TEAM', defaults: to(second), memberProfiles: [] }) };
  await sleep(5000);
  note('base: a Save', baseSave);
  note('base: conversations after that Save', await view(conversations));
  note('base: tables', tables().filter(name => name.startsWith('__autobyteus')));
  check('the base build answers a Save without switching anything (control)', baseSave.agent.status === 200 && !baseSave.agent.switches
    && Object.values(evidence.steps['base: conversations after that Save']).every(c => c.model !== 'switch-second'), evidence.steps['base: conversations after that Save']);
  // Control, on its own (--base-restart-control): what the base build shows after a restart on its own data. It ends the
  // run there, because that restart itself changes the data (the base build orphans the unspoken conversation).
  if (process.argv.includes('--base-restart-control')) {
    await server.stop().catch(() => server.child.kill('SIGKILL'));
    await startNode();
    await ready();
    await sleep(8000);
    note('base: conversations after its own restart', await view(conversations));
    return;
  }
  await server.stop().catch(() => server.child.kill('SIGKILL'));
  baseDist('restore');
  applied = false;

  // --- This build, on the same data. ---
  await startNode();
  await ready();
  await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
  await sleep(8000);
  const atStart = await view(conversations);
  note('new: at start', atStart);
  // DEC-006: existing runs are used as they are. The failed binding reads ATTACHED after a restart on the base build
  // too (--base-restart-control), so its status is not asserted here.
  check('at start every conversation reads, on its old model, with no switch nobody asked for', Object.values(atStart).every(c => !c.readError && c.notices === 0 && c.model !== 'switch-second'), atStart);
  const resaved = { agent: await configure('probeAgent', { kind: 'AGENT', ...to(second) }), team: await configure('probeTeam', { kind: 'AGENT_TEAM', defaults: to(second), memberProfiles: [] }) };
  await sleep(4000);
  note('new: the stored value saved again', resaved);
  const afterResave = await view(conversations);
  check('saving the value already stored changes nothing, so it switches nothing (REQ-001: a Save that changes)',
    [resaved.agent, resaved.team].every(r => r.status === 200 && r.switches?.switched === 0 && r.switches?.notStarted.length === 0 && r.switches?.notSwitched.length === 0)
    && Object.values(afterResave).every(c => c.model !== 'switch-second' && c.notices === 0), { resaved, afterResave });
  const requestsBeforeSave = model.requests.length;
  const saved = { agent: await configure('probeAgent', { kind: 'AGENT', ...to(third) }), team: await configure('probeTeam', { kind: 'AGENT_TEAM', defaults: to(third), memberProfiles: [] }) };
  note('new: Save of another model', saved);
  await until('all on the third model', async () => Object.values(await view(conversations)).every(c => c.model === 'switch-third'), Boolean, 90_000);
  const afterSave = await view(conversations);
  note('new: after Save', afterSave);
  note('new: tables', tables().filter(name => name.startsWith('__autobyteus')));
  check('a Save switches every conversation made by the old build (the single agent\'s three, the team\'s one)', [saved.agent, saved.team].every(r => r.switches?.notStarted.length === 0 && r.switches?.notSwitched.length === 0)
    && saved.agent.switches.switched === 3 && saved.team.switches.switched === 1
    && Object.values(afterSave).every(c => c.model === 'switch-third') && afterSave.failed.binding === 'ATTACHED', { saved, afterSave });
  await sleep(5000);
  const sentAtRest = model.requests.slice(requestsBeforeSave);
  note('new: requests to the model caused by the Save', sentAtRest.map(r => ({ model: r.model, lastUser: r.lastUser.slice(0, 200) })));
  check('nothing is sent to an agent at rest: no request carries the platform notice (REQ-001)', sentAtRest.every(r => !r.all.includes('[Platform notice')), { requests: sentAtRest.length });
  const answers = {};
  for (const [label, bindingId, member] of conversations) {
    const marker = `AFTER-${label}`;
    const sent = await q('sayProbe', { bindingId, memberAddress: member, text: marker });
    const request = await until(`the request for ${marker}`, () => model.requests.find(r => r.lastUser.includes(marker)), Boolean, 90_000);
    await atRest(bindingId, member);
    answers[label] = { error: sent.error, model: request.model.split(':')[0], handOver: HAND_OVER.test(request.all) };
    note(`request for ${marker}`, { messages: request.messages.length, handOverMessages: request.messages.map((m, at) => ({ at, role: m.role, text: m.text.replaceAll(runtimeRoot, '<test-data>') })).filter(m => HAND_OVER.test(m.text)).map(m => ({ ...m, chars: m.text.length, text: m.text.slice(0, 900) })) });
  }
  note('new: answers', answers);
  check('each answers on the new model', Object.values(answers).every(a => !a.error && a.model === 'switch-third'), answers);
  // REQ-011. A spoken conversation may hand over on a model change: AutoByteus's rule for unverified capacity, as on base.
  check('the conversation nobody has spoken in gets no hand-over (AC-016 b, REQ-011)', answers.unspoken.handOver === false, answers.unspoken);
  const told = (await q('told', {})).told.map(e => e.family);
  note('new: told', told);
  check('this build tells the application of no run end', told.every(f => f !== 'RUN_TERMINATED' && f !== 'RUN_ORPHANED'), told);
  const log = server.output().split('\n').filter(l => /no longer available|SQLITE|migration.*fail|ERROR/i.test(l)).slice(0, 12).map(l => l.slice(0, 300));
  note('new: log lines of interest', log);
};

try { await main(); }
catch (error) { evidence.error = String(error.stack ?? error).slice(0, 2500); console.error(error); if (server) console.log(server.output().slice(-3000)); }
finally {
  if (server && server.child.exitCode === null) await server.stop().catch(() => server.child.kill('SIGKILL'));
  if (applied) { try { baseDist('restore'); } catch (error) { console.error(`DIST NOT RESTORED: ${error.message}`); evidence.error = `dist not restored: ${error.message}`; } }
  modelServer.closeAllConnections(); modelServer.close();
  save();
  if (runtimeRoot && /\/ab98u-\d+$/.test(runtimeRoot)) await removeOwnedTestRuntime(runtimeRoot).catch(() => undefined);
  if (folder && /\/ab98u-[A-Za-z0-9]{6}$/.test(folder)) fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  const failed = evidence.checks.filter(entry => entry.result === 'Fail');
  console.log(`checks: ${evidence.checks.length - failed.length} passed, ${failed.length} failed${evidence.error ? '; SCRIPT ERROR' : ''}`);
  process.exit(failed.length || evidence.error ? 1 : 0);
}
