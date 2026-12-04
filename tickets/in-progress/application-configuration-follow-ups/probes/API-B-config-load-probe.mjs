#!/usr/bin/env node
// API/E2E Round B (autobyteus-39 AC-009, the design's escalation trigger): `autobyteus-app config` against a standalone
// host UNDER WRITE LOAD. Busy failures in normal use would be a Design Impact (a second writer cannot safely share the
// data dir). Ticket-owned automation, not product code.
//
// The host: `startStandaloneApplicationHost` (as `autobyteus-app start` runs it) on a configuration fixture application
// whose backend can start agent runs; the runs' model is a fake LM Studio server that streams many small chunks, so each
// run writes the host's data dir continuously (run events into the application's platform.sqlite, token usage into the
// data dir's database). The operator: the BUILT devkit CLI, one process per command, as a person runs it.
//   phase idle: N commands against the idle host;
//   phase load: M agent runs keep going (a new input as soon as the last turn is answered) while N commands run, with the
//               short, irregular gaps of a person at a keyboard, then the same commands with NO gap (a script).
// Every command's exit code, duration and last stderr line are kept; a line is `ok`, `busy` (the fixed line) or `other`.
// Run: node probes/API-B-config-load-probe.mjs --output-dir=<dir> [--idle=20] [--load=40] [--runs=3] [--burst=20]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, realpathSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const here = path.dirname(fileURLToPath(import.meta.url));
const worktree = path.resolve(here, '../../../..');
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(os.tmpdir(), `api-b-load-${Date.now()}`)));
const idleOps = Number(arg('idle', '20'));
const loadOps = Number(arg('load', '40'));
const burstOps = Number(arg('burst', '20'));
const runCount = Number(arg('runs', '3'));
// --mode=commands (default): the operator's `config` commands against the working host (B-11).
// --mode=holds: no commands; a sidecar takes an exclusive lock on every application storage database of the host, one hold after
//   another, while its agents work (the host-side check of SR-006: the host's own writes must wait the lock out). `--server-dir`
//   points the host at another build of the server (the pre-fix tree as a negative control).
const mode = arg('mode', 'commands');
const holdMs = Number(arg('hold-ms', '1500'));
const holdCount = Number(arg('holds', '12'));
const holdEveryMs = Number(arg('hold-every', '2500'));
const serverDir = path.resolve(arg('server-dir', path.join(worktree, 'autobyteus-server-ts')));
const cliPath = path.join(worktree, 'autobyteus-application-devkit/dist/cli.js');
const serverIndex = path.join(serverDir, 'dist/index.js');
const modelCatalogModule = path.join(serverDir, 'dist/llm-management/services/model-catalog-service.js');
const { materializeApplicationTemplate } = await import(pathToFileURL(path.join(worktree, 'autobyteus-application-devkit/dist/index.js')).href);
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(worktree, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (what, fn, timeoutMs = 120000) => {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) { try { const value = await fn(); if (value) return value; } catch (error) { last = error; } await sleep(200); }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
};
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', environment: { platform: `${process.platform}-${process.arch}`, node: process.version }, phases: {}, host: {}, error: null };

const SECRET = 'synthetic-load-secret-4d1e';
const BUSY_LINE = 'The standalone data dir is busy; run the command again.';
let chatCalls = 0;
let chunksSent = 0;
let model; let hostChild; let hostLogs = ''; let hostUrl;
const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'api-b-load-')));
const home = path.join(root, 'home'); const projectRoot = path.join(root, 'project'); const dataDir = path.join(root, 'data');

/** A fake LM Studio server: every chat is streamed as many small chunks over about a second. */
const startModel = async () => {
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ models: [{ key: 'fixture-load', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] })); return; }
    for await (const _ of req) { /* drain */ }
    chatCalls += 1;
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const chunk = (delta, finish_reason) => `data: ${JSON.stringify({ id: `load-${chatCalls}`, object: 'chat.completion.chunk', created: 1, model: 'fixture-load', choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
    res.write(chunk({ role: 'assistant', content: '' }, null));
    for (let i = 0; i < 120; i += 1) { res.write(chunk({ content: `word${i} ` }, null)); chunksSent += 1; await sleep(8); }
    res.end(`${chunk({}, 'stop')}data: [DONE]\n\n`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(resolve => { server.closeAllConnections?.(); server.close(resolve); }) };
};

/** The operator's command, as a person runs it (the built CLI, its own process, the project as the working folder). */
const config = (args, { stdin = '' } = {}) => new Promise(resolve => {
  const startedAt = Date.now();
  // Since SR-007 the command runs through the engine of an AutoByteus: here the built server folder (`--autobyteus`), and the
  // same APP_ENV as the host (the data dir's database, which holds the vault, is named after it: autobyteus-623).
  const child = spawn(process.execPath, [cliPath, 'config', ...args, '--package-root', packageRoot, '--data-dir', dataDir, '--autobyteus', serverDir],
    { cwd: projectRoot, env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', APP_ENV: 'test' }, stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.stdin.end(stdin);
  child.on('exit', code => {
    const lastStderr = stderr.trim().split('\n').filter(Boolean).at(-1) ?? '';
    const refused = code !== 0;
    resolve({ args: args.filter(item => !item.includes(SECRET)).join(' '), code, ms: Date.now() - startedAt,
      kind: !refused ? 'ok' : stderr.includes(BUSY_LINE) ? 'busy' : 'other',
      lastStderr: refused ? lastStderr.slice(0, 240) : '', stdoutHasSecret: stdout.includes(SECRET) || stderr.includes(SECRET) });
  });
});

let packageRoot;
const commandMix = index => {
  const n = index % 4;
  if (n === 0) return config(['set', 'greeting', `hello-${index}`]);
  if (n === 1) return config(['list']);
  if (n === 2) return config(['set', 'maxLeads', String(1 + (index % 49))]);
  return config(['set-secret', 'apiKey'], { stdin: `${SECRET}-${index}\n` });
};
const summarize = results => results.length === 0 ? { commands: 0, ok: 0, busy: 0, other: 0, secretInOutput: 0, failures: [] } : ({
  commands: results.length,
  ok: results.filter(r => r.kind === 'ok').length,
  busy: results.filter(r => r.kind === 'busy').length,
  other: results.filter(r => r.kind === 'other').length,
  secretInOutput: results.filter(r => r.stdoutHasSecret).length,
  msMin: Math.min(...results.map(r => r.ms)), msMedian: results.map(r => r.ms).sort((a, b) => a - b)[Math.floor(results.length / 2)], msMax: Math.max(...results.map(r => r.ms)),
  failures: results.filter(r => r.kind !== 'ok').slice(0, 8).map(r => ({ args: r.args, code: r.code, kind: r.kind, lastStderr: r.lastStderr })),
});

const filesBelow = async directory => (await fs.readdir(directory, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile()).map(entry => path.join(entry.parentPath ?? entry.path, entry.name));
const BUSY_TEXT = /SQLITE_BUSY|SQLITE_LOCKED|database is locked/i;
/** After the host has closed: what its own storage and logs say (journal rows, dispatch errors, any busy or locked line). */
const readHostSide = async () => {
  const files = await filesBelow(dataDir).catch(() => []);
  let journalEvents = 0; let journalTurnCompleted = 0; let journalDispatchErrors = 0;
  for (const file of files.filter(item => item.endsWith('platform.sqlite'))) {
    const database = new DatabaseSync(file, { readOnly: true });
    try {
      journalEvents += database.prepare('SELECT COUNT(*) AS n FROM __autobyteus_execution_event_journal').get().n;
      journalTurnCompleted += database.prepare("SELECT COUNT(*) AS n FROM __autobyteus_execution_event_journal WHERE payload_json LIKE '%TURN_COMPLETED%'").get().n;
      journalDispatchErrors += database.prepare('SELECT COUNT(*) AS n FROM __autobyteus_execution_event_journal WHERE last_error_kind IS NOT NULL').get().n;
    } catch { /* no journal in this database */ } finally { database.close(); }
  }
  const sample = []; let logBusyLines = 0;
  const lines = [...hostLogs.split('\n')];
  for (const file of files.filter(item => /\.log$/.test(item))) lines.push(...(await fs.readFile(file, 'utf8').catch(() => '')).split('\n'));
  for (const line of lines) if (BUSY_TEXT.test(line)) { logBusyLines += 1; if (sample.length < 3) sample.push(line.slice(0, 220)); }
  return { journalEvents, journalTurnCompleted, journalDispatchErrors, logFilesSearched: files.filter(item => /\.log$/.test(item)).length, logBusyLines, sample };
};

await fs.mkdir(outputDir, { recursive: true });
try {
  await fs.mkdir(home, { recursive: true });
  model = await startModel();
  const modelId = `fixture-load:lmstudio@${model.origin.replace('http://', '')}`;
  await materializeApplicationTemplate({ targetDirectory: projectRoot, applicationId: 'configuration-probe', applicationName: 'Configuration Probe' });
  const built = buildConfigurationProbePackage({ destination: path.join(root, 'package'), runtimeKind: 'autobyteus', model: modelId });
  packageRoot = built.packageRoot;
  // The fixture's backend plus commands that start agent runs and give them input (the native standalone host fixture's way).
  const app = built.applicationRoot;
  await fs.mkdir(path.join(app, 'agents', 'worker'), { recursive: true });
  await fs.writeFile(path.join(app, 'agents', 'worker', 'agent.md'), '---\nname: Worker\ndescription: Load fixture\nrole: Engineer\n---\n\nAnswer.\n');
  await fs.writeFile(path.join(app, 'agents', 'worker', 'agent-config.json'), JSON.stringify({ toolNames: [], skillNames: [], inputProcessorNames: [], llmResponseProcessorNames: [], toolExecutionResultProcessorNames: [], toolInvocationPreprocessorNames: [], lifecycleProcessorNames: [], defaultLaunchConfig: null }));
  const bundlePath = path.join(app, 'backend', 'bundle.json');
  const bundle = JSON.parse(await fs.readFile(bundlePath, 'utf8'));
  bundle.supportedExposures.commands = true;
  await fs.writeFile(bundlePath, JSON.stringify(bundle, null, 2));
  await fs.writeFile(path.join(app, 'backend', 'dist', 'entry.mjs'), `import base from "./configuration-probe-backend.mjs";
const events = []; const subscriptions = [];
export default { ...base,
  queries: { ...base.queries, turns: async () => events.filter(e => e.event?.type === 'TURN_COMPLETED').length },
  commands: {
    start: async (input, context) => {
      const binding = await context.agentExecution.startAgent({ launchRequestId: input.id, executionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'worker' }, launch: { kind: 'AGENT', runtimeKind: 'autobyteus', workspaceRootPath: input.workspace, llmModelIdentifier: input.model, autoExecuteTools: true } });
      const address = { bindingId: binding.bindingId, memberAddress: null };
      subscriptions.push(await context.agentExecution.subscribeEventStream(address, { onEvent: event => { events.push(event); } }));
      return binding;
    },
    turn: async (input, context) => context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: null }, input: { text: input.text } }),
  } };
`);
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, '.env'), `APP_ENV=test\nLMSTUDIO_HOSTS=${model.origin}\n`);

  // the host, in its own process (the built server package, as `autobyteus-app start` runs it)
  const entry = path.join(root, 'host.mjs');
  await fs.writeFile(entry, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(serverIndex).href)};
import { getModelCatalogService } from ${JSON.stringify(pathToFileURL(modelCatalogModule).href)};
const host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: 'configuration-probe', appDataDir: dataDir, host: '127.0.0.1', port: 0 })});
const catalog = await getModelCatalogService().reloadProviderModelCatalog('LMSTUDIO', 'autobyteus');
process.send({ kind: 'ready', url: host.url, model: catalog.llmModels.find(m => m.model_identifier.startsWith('fixture-load:'))?.model_identifier });
process.on('message', async message => { if (message === 'close') { await host.close(); process.exit(0); } });
`);
  hostChild = spawn(process.execPath, [entry], { cwd: worktree, env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, LMSTUDIO_HOSTS: model.origin, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', APP_ENV: 'test' }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  hostChild.stdout.on('data', chunk => { hostLogs += chunk; });
  hostChild.stderr.on('data', chunk => { hostLogs += chunk; });
  const ready = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`host did not start\n${hostLogs.slice(-1500)}`)), 240000);
    hostChild.on('message', message => { if (message.kind === 'ready') { clearTimeout(timer); resolve(message); } });
    hostChild.on('exit', code => reject(new Error(`host exited ${code}\n${hostLogs.slice(-1500)}`)));
  });
  hostUrl = ready.url;
  if (!ready.model) throw new Error('the fake model is not in the catalog');
  const call = async (kind, name, input = {}) => {
    const response = await fetch(`${hostUrl}/_autobyteus/backend/${kind}/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input }), signal: AbortSignal.timeout(30000) });
    return { status: response.status, body: await response.json() };
  };

  // phase idle
  const idle = [];
  if (mode === 'commands') {
    for (let i = 0; i < idleOps; i += 1) idle.push(await commandMix(i));
    evidence.phases.idle = summarize(idle);
  }

  // phase load: the runs keep the host writing
  const workspace = path.join(root, 'workspace'); await fs.mkdir(workspace, { recursive: true });
  const bindings = [];
  for (let i = 0; i < runCount; i += 1) {
    const started = await call('commands', 'start', { id: `load-run-${i}`, model: ready.model, workspace });
    if (started.status !== 200) throw new Error(`start run ${i}: ${JSON.stringify(started.body)}`);
    bindings.push(started.body.result.bindingId ?? started.body.result.binding?.bindingId);
  }
  let stopLoad = false;
  const turnsAnswered = async () => (await call('queries', 'turns')).body.result;
  // The feeder is the host's own backend traffic (each `turn` and `turns` call reads the run bindings of application storage):
  // every call's outcome and wait is kept, because a host write or read that meets a locked database fails or waits here.
  const feederStats = { calls: 0, failures: 0, maxMs: 0, over500ms: 0, samples: [] };
  const observed = async (kind, name, input) => {
    const started = Date.now();
    feederStats.calls += 1;
    try {
      const answer = await call(kind, name, input);
      if (answer.status !== 200) { feederStats.failures += 1; if (feederStats.samples.length < 3) feederStats.samples.push(`${kind}/${name} ${answer.status} ${JSON.stringify(answer.body).slice(0, 160)}`); }
      return answer;
    } catch (error) {
      feederStats.failures += 1; if (feederStats.samples.length < 3) feederStats.samples.push(`${kind}/${name} ${String(error?.message ?? error).slice(0, 160)}`);
      throw error;
    } finally {
      const waited = Date.now() - started;
      feederStats.maxMs = Math.max(feederStats.maxMs, waited); if (waited > 500) feederStats.over500ms += 1;
    }
  };
  const feeder = (async () => {
    let sent = 0;
    while (!stopLoad) {
      const answered = await observed('queries', 'turns', {}).then(answer => answer.body.result, () => 0);
      // keep every run busy: at most two turns waiting per run
      if (sent - answered < runCount * 2) for (const bindingId of bindings) { await observed('commands', 'turn', { bindingId, text: `turn ${sent}` }).catch(() => undefined); sent += 1; }
      await sleep(150);
    }
    return sent;
  })();
  await waitFor('the runs are writing', async () => chatCalls >= runCount, 60000);
  const personGaps = () => 300 + Math.floor(Math.random() * 1200);
  const underLoadPerson = []; const burst = []; let parallel = [];
  if (mode === 'commands') {
    const hostWritesBefore = { chatCalls, chunksSent };
    for (let i = 0; i < loadOps; i += 1) { underLoadPerson.push(await commandMix(i)); await sleep(personGaps()); }
    evidence.phases.loadWithPersonGaps = { ...summarize(underLoadPerson), hostWritesDuring: { chatCalls: chatCalls - hostWritesBefore.chatCalls, chunksStreamed: chunksSent - hostWritesBefore.chunksSent } };
    const burstBefore = { chatCalls, chunksSent };
    for (let i = 0; i < burstOps; i += 1) burst.push(await commandMix(i + 100));
    evidence.phases.loadNoGap = { ...summarize(burst), hostWritesDuring: { chatCalls: chatCalls - burstBefore.chatCalls, chunksStreamed: chunksSent - burstBefore.chunksSent } };
    // and several commands at once (two operators or a script and a person)
    parallel = await Promise.all([0, 1, 2, 3].map(i => config(['set', 'greeting', `parallel-${i}`])));
    evidence.phases.loadParallel4 = summarize(parallel);
  } else {
    // holds: a sidecar takes an exclusive lock on every application storage database for holdMs, holdCount times, while the
    // agents work; the host's health is sampled meanwhile (node:sqlite waits synchronously, so a wait can stall the host's loop)
    const latencies = []; let sampling = true;
    const sampler = (async () => {
      while (sampling) {
        const started = Date.now();
        try { await fetch(`${hostUrl}/_autobyteus/health`, { signal: AbortSignal.timeout(15000) }); latencies.push(Date.now() - started); } catch { latencies.push(15000); }
        await sleep(200);
      }
    })();
    const hostWritesBefore = { chatCalls, chunksSent };
    let held = 0; let missed = 0; let heldFilesMax = 0;
    for (let i = 0; i < holdCount; i += 1) {
      const files = (await filesBelow(dataDir)).filter(file => file.endsWith('.sqlite') && /[\\/]applications[\\/]|orchestration\.sqlite$/.test(file));
      const locks = [];
      for (const file of files) {
        let database = null;
        for (let attempt = 0; attempt < 80 && !database; attempt += 1) {
          try { database = new DatabaseSync(file); database.exec('BEGIN EXCLUSIVE'); } catch { try { database?.close(); } catch { /* not open */ } database = null; await sleep(25); }
        }
        if (database) locks.push(database); else missed += 1;
      }
      held += locks.length; heldFilesMax = Math.max(heldFilesMax, locks.length);
      await sleep(holdMs);
      for (const database of locks) { try { database.exec('ROLLBACK'); } catch { /* released */ } try { database.close(); } catch { /* closed */ } }
      await sleep(holdEveryMs);
    }
    sampling = false; await sampler;
    const sorted = [...latencies].sort((a, b) => a - b);
    evidence.phases.holds = {
      holds: holdCount, holdMs, everyMs: holdEveryMs, locksTaken: held, filesLockedPerHold: heldFilesMax, locksMissed: missed,
      hostWritesDuring: { chatCalls: chatCalls - hostWritesBefore.chatCalls, chunksStreamed: chunksSent - hostWritesBefore.chunksSent },
      healthSamples: latencies.length, healthMaxMs: sorted.at(-1) ?? null, healthP95Ms: sorted[Math.floor(sorted.length * 0.95)] ?? null, healthOver1sCount: latencies.filter(ms => ms > 1000).length,
    };
  }
  stopLoad = true;
  const sent = await feeder;
  evidence.host = { runs: runCount, inputsSent: sent, feeder: feederStats, chatCalls, chunksStreamed: chunksSent, turnsAnswered: await turnsAnswered(), healthStatus: (await fetch(`${hostUrl}/_autobyteus/health`)).status,
    hostLogLinesBusy: hostLogs.split('\n').filter(line => /SQLITE_BUSY|database is locked/i.test(line)).length,
    hostLogLinesWithSecret: hostLogs.split('\n').filter(line => line.includes(SECRET)).length };
  // the host sees the last values
  if (mode === 'commands') {
    const last = await call('queries', 'readConfiguration');
    evidence.host.hostReadsLastGreeting = last.body.result.values.greeting;
  }
  // After the host and the commands are done: the vault holds exactly the secrets the rows reference (no orphan entry from a busy save)
  const files = await filesBelow(dataDir);
  const entries = files.filter(file => file.endsWith('production.db')).flatMap(file => {
    const database = new DatabaseSync(file, { readOnly: true });
    try { return database.prepare("SELECT secret_id FROM secret_entries WHERE secret_id LIKE 'app-config.%'").all().map(row => row.secret_id); } catch { return []; } finally { database.close(); }
  });
  const referenced = files.filter(file => file.endsWith('platform.sqlite')).flatMap(file => {
    const database = new DatabaseSync(file, { readOnly: true });
    try { return database.prepare('SELECT vault_secret_id FROM __autobyteus_application_configuration_values WHERE vault_secret_id IS NOT NULL').all().map(row => row.vault_secret_id); } catch { return []; } finally { database.close(); }
  });
  evidence.vault = { appConfigEntries: entries.length, referencedByRows: referenced.length, orphanEntries: entries.filter(id => !referenced.includes(id)).length };
  const all = [...idle, ...underLoadPerson, ...burst, ...parallel];
  evidence.overall = summarize(all);
  evidence.result = evidence.overall.other === 0 && evidence.overall.secretInOutput === 0 && evidence.host.hostLogLinesWithSecret === 0 && evidence.vault.orphanEntries === 0 ? 'Pass' : 'Fail';
  evidence.mode = mode; evidence.serverDir = serverDir; evidence.machineLoad = os.loadavg().map(value => Math.round(value * 10) / 10);
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  try { if (hostChild && hostChild.exitCode === null) { hostChild.send('close'); await Promise.race([new Promise(resolve => hostChild.once('exit', resolve)), sleep(30000)]); if (hostChild.exitCode === null) hostChild.kill('SIGKILL'); } } catch { /* gone */ }
  await model?.close();
  try {
    evidence.hostSide = await readHostSide();
    evidence.hostSide.modelCalls = chatCalls;
    // (the fixture application has no event handlers, so its journal holds a few lifecycle rows only: the journal figures are
    // information; the host-side measure is the feeder's own backend calls and the busy or locked lines of the host's logs)
    if (evidence.hostSide.logBusyLines > 0 || evidence.hostSide.journalDispatchErrors > 0 || evidence.host?.feeder?.failures > 0) evidence.hostSideFindings = true;
    if (mode === 'holds') evidence.result = evidence.hostSide.logBusyLines === 0 && evidence.hostSide.journalDispatchErrors === 0 && evidence.host?.feeder?.failures === 0 && !evidence.error ? 'Pass' : 'Fail';
  } catch (error) { evidence.hostSide = { error: String(error?.message ?? error) }; }
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  await fs.rm(root, { recursive: true, force: true }).catch(() => undefined);
  process.stdout.write(`${JSON.stringify({ result: evidence.result, mode: evidence.mode, machineLoad: evidence.machineLoad, phases: evidence.phases, host: evidence.host, hostSide: evidence.hostSide, vault: evidence.vault, overall: evidence.overall, error: evidence.error }, null, 2)}\n`);
  process.exit(evidence.result === 'Pass' ? 0 : 1);
}
