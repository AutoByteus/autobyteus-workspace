#!/usr/bin/env node
// TICKET PROBE (autobyteus-98, API/E2E: API-08, AC-016): a copy of ../implementation-switch-at-save.mjs with two changes.
// S3 also asserts no hand-over (AC-016 b), and in S4/S5 the runtime still does not start when the first message is sent
// (AC-016 c); the original lets it start again before, so the retry of REQ-006 answers with the new model.
// Round 2: S1 and S3 assert that no chat line and no hand-over come (AC-016 b now names another runtime too), S1b goes the
// other way (AutoByteus to Codex), and S7/S8 (API-50) restart the node between the empty conversation and the Save.
// TICKET PROBE (autobyteus-98, implementation; design Change Sequence step 2): a bound run of an application switches at
// Configure's Save without an input. Real built server, the configuration probe application (invented data); only the models
// are scripted: a copy of the Codex app-server fake that offers two models and behaves as Codex does for a thread that never
// had a turn (no rollout to resume), and a scripted OpenAI-compatible endpoint with two models for AutoByteus. No key is used.
//   S0 control, no switch: an unspoken run is stopped and reopened by the application
//   S1-S3 nobody has spoken: another runtime; another model of Codex; another model of AutoByteus
//   S4, S5 nobody has spoken: another runtime, and another model of the same one, that does not start
//   S6 spoken, at rest: model and then runtime switched, then answered
// Run (server built), from anywhere:
//   env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR="$TMPDIR" node <this> <new output folder>
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const serverDir = path.join(root, 'autobyteus-server-ts');
const outputDir = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('Give an output folder.');
const { startBuiltTestServer, removeOwnedTestRuntime, reserveLoopbackPort, testRuntimeRoot } =
  await import(pathToFileURL(path.join(root, 'test-support/live-e2e/test-runtime-bootstrap.mjs')).href);
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID, CONFIGURATION_PROBE_AGENT_SLOT } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);

const CODEX_A = 'gpt-e2e', CODEX_B = 'gpt-e2e-b';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async (label, read, ms = 120_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const value = await read(); if (value) return value; } catch (error) { last = error; } await sleep(200); }
  throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`);
};
const owned = [];
const folder = (label) => { const made = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `ab98-${label}-`))); owned.push(made); return made; };
const evidence = { startedAt: new Date().toISOString(), cases: {}, checks: [], error: null };
const check = (name, ok, found) => evidence.checks.push({ name, result: ok ? 'Pass' : 'Fail', ...(ok ? {} : { found }) });

// The scripted AutoByteus models; every chat request is kept.
const requests = [];
const scripted = createServer((req, res) => void (async () => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: ['switch-first', 'switch-second'].map((key) => ({ key, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] })) }));
    return;
  }
  let raw = ''; for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  requests.push({ model: String(body.model), text: JSON.stringify(body.messages) });
  const chunk = (delta, finish) => ({ id: `s-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: 'OK from AutoByteus.' }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
})());

/** The usage-limit fake, made to offer two models, to fail one of them on request, and to hold no rollout without a turn. */
const codexFake = (directory) => {
  let source = fs.readFileSync(path.join(serverDir, 'tests/fixtures/codex-usage-limit-app-server.mjs'), 'utf8');
  const replace = (from, to) => { if (!source.includes(from)) throw new Error(`The Codex fake changed: ${from}`); source = source.replace(from, to); };
  replace("  if (id === undefined) continue;\n", `  if (id === undefined) continue;
  if ((method === 'thread/start' || method === 'thread/resume') && state().failModel && params.model === state().failModel) {
    send({ id, error: { code: -32603, message: 'stand-in: this model does not start' } }); continue;
  }
  if (method === 'thread/resume' && !(existsSync(process.env.CODEX_FAKE_LOG) && readFileSync(process.env.CODEX_FAKE_LOG, 'utf8').includes('"threadId":"' + params.threadId + '"'))) {
    send({ id, error: { code: -32600, message: 'no rollout found for thread id ' + params.threadId } }); continue;
  }
`);
  replace("supportedReasoningEfforts: [{ reasoningEffort: 'low' }, { reasoningEffort: 'medium' }, { reasoningEffort: 'high' }] }], nextCursor: null };",
    "supportedReasoningEfforts: [{ reasoningEffort: 'low' }, { reasoningEffort: 'medium' }, { reasoningEffort: 'high' }] }], nextCursor: null };\n    result.data.push({ ...result.data[0], id: MODEL + '-b', model: MODEL + '-b', displayName: 'GPT E2E B', isDefault: false });");
  const file = path.join(directory, 'codex-fake.mjs');
  fs.writeFileSync(file, source, { mode: 0o755 });
  return file;
};

let server, runtimeRoot, exitCode = 0;
const nodeLogs = [];
fs.mkdirSync(outputDir, { recursive: true });
try {
  await new Promise((resolve) => scripted.listen(0, '127.0.0.1', resolve));
  const home = folder('home'), state = folder('codex');
  const codexState = path.join(state, 'state.json'), codexLog = path.join(state, 'turns.jsonl');
  const setCodex = (value) => fs.writeFileSync(codexState, JSON.stringify({ mode: 'ok', ...value }));
  setCodex({});
  runtimeRoot = path.join(testRuntimeRoot, `ab98-switch-${Date.now()}`);
  const environment = { HOME: home, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: `http://127.0.0.1:${scripted.address().port}`,
    CODEX_APP_SERVER_COMMAND: codexFake(state), CODEX_FAKE_STATE: codexState, CODEX_FAKE_LOG: codexLog, CODEX_FAKE_MODEL: CODEX_A };
  const startNode = async () => { server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 300_000, environment }); };
  await startNode();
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
  const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}'))
    .reloadProviderModelCatalog.llmModels.map((entry) => entry.modelIdentifier);
  const [first, second] = ['switch-first', 'switch-second'].map((key) => models.find((id) => id.startsWith(key)));
  const built = buildConfigurationProbePackage({ destination: path.join(folder('pkg'), 'package'), applicationId: CONFIGURATION_PROBE_APPLICATION_ID, agent: true, runtimeKind: 'codex_app_server', model: CODEX_A });
  const dist = path.join(built.applicationRoot, 'backend', 'dist');
  fs.renameSync(path.join(dist, 'entry.mjs'), path.join(dist, 'probe-entry-base.mjs'));
  fs.writeFileSync(path.join(dist, 'entry.mjs'), `import base from "./probe-entry-base.mjs";
export default { ...base, queries: { ...base.queries,
  reopenProbe: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }) } };
`);
  await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } });
  const applicationId = (await gql('{ listApplications { id localApplicationId } }')).listApplications.find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const app = `/applications/${encodeURIComponent(applicationId)}`;
  let pagePath;
  const ready = async () => {
    await rest('POST', `${app}/backend/ensure-ready`);
    pagePath = (await rest('GET', `${app}/page`)).body.pagePath;
  };
  await ready();
  const restart = async () => {
    nodeLogs.push(server.output?.() ?? '');
    await server.stop().catch(() => server.child.kill('SIGKILL'));
    await startNode();
    await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
    await ready();
  };
  const q = async (name, input) => {
    const answer = await rest('POST', `${pagePath}/backend/queries/${name}`, { input });
    if (answer.status !== 200) throw new Error(`${name}: ${JSON.stringify(answer.body)}`);
    return answer.body.result;
  };
  const launch = async (text = null) => q('launchProbeAgentRun', { launchRequestId: `ab98-${randomBytes(4).toString('hex')}`, ...(text ? { text } : { deferInput: true }) });
  const send = (bindingId, text) => q('sendProbeInput', { bindingId, text });
  /** Configure's Save for the agent slot; null is "Reset to defaults". */
  const save = async (runtimeKind, llmModelIdentifier) => {
    const route = `${app}/execution-resource-configurations/${encodeURIComponent(CONFIGURATION_PROBE_AGENT_SLOT)}`;
    const answer = runtimeKind === null ? await rest('DELETE', route)
      : await rest('PUT', route, { launchOverride: { kind: 'AGENT', runtimeKind, llmModelIdentifier, llmConfig: null } });
    if (answer.status !== 200) throw new Error(`save: ${JSON.stringify(answer.body)}`);
    return answer.body.conversationSwitches;
  };
  const stored = (runId) => {
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(path.join(dir, entry.name))
      : entry.name === 'run_metadata.json' && dir.includes(runId) ? [path.join(dir, entry.name)] : []);
    const file = walk(runtimeRoot)[0];
    const metadata = JSON.parse(fs.readFileSync(file, 'utf8'));
    const traces = fs.readdirSync(path.dirname(file)).filter((name) => name.startsWith('raw_traces') && name.endsWith('.jsonl'))
      .flatMap((name) => fs.readFileSync(path.join(path.dirname(file), name), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)));
    return { runtimeKind: metadata.runtimeKind, llmModelIdentifier: metadata.llmModelIdentifier, pending: Boolean(metadata.pendingRuntimeSwitch),
      markers: traces.filter((trace) => trace.sender_id === 'system.runtime_handover').map((trace) => trace.content) };
  };
  const live = async (runId) => (await gql('query($id:String!){getAgentRunResumeConfig(runId:$id){isActive}}', { id: runId })).getAgentRunResumeConfig.isActive;
  const conversation = async (bindingId) => (await rest('GET', `${pagePath}/agent-conversations/${encodeURIComponent(bindingId)}?version=2`)).body;
  const read = async (run) => {
    const answer = await conversation(run.bindingId);
    return { ended: answer.ended, live: await live(run.agentRunId), ...stored(run.agentRunId),
      shown: (answer.entries ?? []).map((entry) => entry.kind === 'NOTICE' ? `NOTICE:${entry.notice}` : entry.kind) };
  };
  const answers = () => [...requests.map((request) => request.model), ...(fs.existsSync(codexLog) ? fs.readFileSync(codexLog, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line).model) : [])];

  /** One case; a failure is recorded and the next case still runs. Its bindings are deleted, so a Save counts only its own. */
  const scenario = async (name, body) => {
    const seen = evidence.cases[name] = {};
    const runs = [];
    try {
      await body(seen, async (text) => { const run = await launch(text); runs.push(run); return run; });
    } catch (error) {
      check(`${name} ran to its end`, false, error.message);
    } finally {
      setCodex({});
      for (const run of runs) await q('deleteProbeBinding', { bindingId: run.bindingId }).catch(() => undefined);
    }
  };
  const turns = () => fs.existsSync(codexLog) ? fs.readFileSync(codexLog, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : [];
  /** Sends a message and returns who answered it: the model, and whether a hand-over notice came with it. */
  const ask = async (run, text) => {
    await send(run.bindingId, text);
    return waitUntil(`${text} answered`, () => {
      const native = requests.find((request) => request.text.includes(text));
      const codex = turns().find((turn) => turn.text.includes(text));
      if (native) return { model: native.model, handOver: native.text.includes('[System: runtime hand-over]') };
      return codex ? { model: codex.model, handOver: codex.text.includes('[System: runtime hand-over]') } : null;
    }, 60_000);
  };
  const isModel = (identifier, answered) => identifier === answered || identifier.startsWith(`${answered}:`);
  const noLine = (seenRun) => seenRun.shown.every((entry) => !entry.startsWith('NOTICE')) && seenRun.markers.length === 0;

  await scenario('S0 reopen without a switch: nobody has spoken, AutoByteus', async (seen, start) => {
    await save('autobyteus', first);
    const run = await start();
    await q('stopProbeBinding', { bindingId: run.bindingId });
    seen.reopened = await q('reopenProbe', { bindingId: run.bindingId }).catch((error) => ({ refused: error.message.slice(0, 300) }));
    check('S0 an unspoken AutoByteus run reopens', !seen.reopened.refused && (await live(run.agentRunId)), seen);
  });
  await scenario('S1 nobody has spoken, another runtime', async (seen, start) => {
    await save(null);
    const run = await start();
    seen.switches = await save('autobyteus', first);
    seen.after = await read(run);
    check('S1 switched, live, no end, nothing sent', seen.switches.switched === 1 && seen.after.live && !seen.after.ended
      && seen.after.runtimeKind === 'autobyteus' && requests.length === 0 && turns().length === 0, seen);
    seen.answered = await ask(run, 'S1 first message');
    check('S1 the first message is answered by the saved model', isModel(first, seen.answered.model), seen.answered);
    seen.answeredThen = await read(run);
    check('S1 no hand-over and no line in the chat (AC-016 b, REQ-011)', !seen.answered.handOver && noLine(seen.after) && noLine(seen.answeredThen), seen);
  });
  await scenario('S1b nobody has spoken, from AutoByteus to another runtime', async (seen, start) => {
    await save('autobyteus', first);
    const run = await start();
    seen.switches = await save('codex_app_server', CODEX_B);
    seen.after = await read(run);
    check('S1b switched, live, no end', seen.switches.switched === 1 && seen.after.live && !seen.after.ended && seen.after.runtimeKind === 'codex_app_server', seen);
    seen.answered = await ask(run, 'S1b first message');
    check('S1b the first message is answered by the saved model', seen.answered.model === CODEX_B, seen.answered);
    seen.answeredThen = await read(run);
    check('S1b no hand-over and no line in the chat (AC-016 b, REQ-011)', !seen.answered.handOver && noLine(seen.after) && noLine(seen.answeredThen), seen);
  });
  await scenario('S2 nobody has spoken, another model of Codex', async (seen, start) => {
    await save(null);
    const run = await start();
    seen.switches = await save('codex_app_server', CODEX_B);
    seen.after = await read(run);
    check('S2 switched, live, no end', seen.switches.switched === 1 && seen.after.live && !seen.after.ended && seen.after.llmModelIdentifier === CODEX_B, seen);
    check('S2 the empty chat gets no notice and the run no marker', seen.after.shown.length === 0 && seen.after.markers.length === 0, seen.after);
    seen.answered = await ask(run, 'S2 first message');
    check('S2 the first message is answered by the saved model, with no hand-over', seen.answered.model === CODEX_B && !seen.answered.handOver, seen.answered);
  });
  await scenario('S3 nobody has spoken, another model of AutoByteus', async (seen, start) => {
    await save('autobyteus', first);
    const run = await start();
    seen.switches = await save('autobyteus', second);
    seen.after = await read(run);
    check('S3 switched, live, no end', seen.switches.switched === 1 && seen.after.live && !seen.after.ended && seen.after.llmModelIdentifier === second, seen);
    seen.answered = await ask(run, 'S3 first message');
    check('S3 the first message is answered by the saved model', isModel(second, seen.answered.model), seen.answered);
    check('S3 the agent gets no hand-over (AC-016 b, REQ-011)', !seen.answered.handOver, { answered: seen.answered, shown: seen.after.shown, markers: seen.after.markers });
    seen.answeredThen = await read(run);
    check('S3 no line in the chat (AC-016 b)', noLine(seen.after) && noLine(seen.answeredThen), seen);
  });
  for (const [name, from, to] of [
    ['S7 nobody has spoken, restart, then another model of AutoByteus', ['autobyteus', first], ['autobyteus', second]],
    ['S8 nobody has spoken, restart, then another runtime', ['codex_app_server', CODEX_A], ['autobyteus', second]],
  ]) {
    await scenario(name, async (seen, start) => {
      const id = name.slice(0, 2);
      await save(...from);
      const run = await start();
      await restart();
      seen.liveAfterRestart = await live(run.agentRunId);
      seen.switches = await save(...to);
      seen.after = await read(run);
      check(`${id} switched`, seen.switches.switched === 1 && seen.switches.notSwitched.length === 0, seen);
      seen.answered = await ask(run, `${id} first message`);
      check(`${id} the first message is answered by the saved model`, isModel(to[1], seen.answered.model), seen.answered);
      seen.answeredThen = await read(run);
      check(`${id} no hand-over and no line in the chat (AC-016, REQ-011)`, !seen.answered.handOver && noLine(seen.after) && noLine(seen.answeredThen), seen);
    });
  }
  for (const [name, from, to] of [
    ['S9a the application ended it, then another model of AutoByteus', ['autobyteus', first], ['autobyteus', second]],
    ['S9b the application ended it, then another runtime', ['codex_app_server', CODEX_A], ['autobyteus', second]],
  ]) {
    await scenario(name, async (seen, start) => {
      const id = name.slice(0, 3);
      await save(...from);
      const run = await start();
      await q('stopProbeBinding', { bindingId: run.bindingId });
      seen.liveAtSave = await live(run.agentRunId);
      seen.switches = await save(...to);
      seen.afterSave = await read(run);
      seen.reopened = await q('reopenProbe', { bindingId: run.bindingId });
      seen.answered = await ask(run, `${id} first message`);
      seen.answeredThen = await read(run);
      check(`${id} stopped at the Save, which counts it as switched`, seen.liveAtSave === false && seen.switches.switched === 1 && seen.switches.notSwitched.length === 0, seen);
      check(`${id} reopened, the first message is answered by the saved model`, isModel(to[1], seen.answered.model), seen.answered);
      check(`${id} no hand-over and no line in the chat (AC-016, REQ-011)`, !seen.answered.handOver && noLine(seen.afterSave) && noLine(seen.answeredThen), seen);
    });
  }
  await scenario('S4 nobody has spoken, another runtime that does not start', async (seen, start) => {
    await save('autobyteus', first);
    const run = await start();
    setCodex({ failModel: CODEX_B });
    seen.switches = await save('codex_app_server', CODEX_B);
    seen.after = await read(run);
    check('S4 not switched, with the reason', seen.switches.switched === 0 && seen.switches.notSwitched[0]?.count === 1 && Boolean(seen.switches.notSwitched[0]?.reason), seen.switches);
    check('S4 live on the old launch, which is stored', seen.after.live && !seen.after.ended && seen.after.runtimeKind === 'autobyteus' && seen.after.llmModelIdentifier === first && !seen.after.pending, seen.after);
    seen.answered = await ask(run, 'S4 message');
    check('S4 the old model answers', isModel(first, seen.answered.model), seen.answered);
    setCodex({}); // only now can the new runtime start
  });
  await scenario('S5 nobody has spoken, another model of Codex that does not start', async (seen, start) => {
    await save(null);
    const run = await start();
    setCodex({ failModel: CODEX_B });
    seen.switches = await save('codex_app_server', CODEX_B);
    seen.after = await read(run);
    check('S5 not switched, with the reason', seen.switches.switched === 0 && seen.switches.notSwitched[0]?.count === 1, seen.switches);
    check('S5 live on the old launch, which is stored', seen.after.live && !seen.after.ended && seen.after.llmModelIdentifier === CODEX_A && !seen.after.pending, seen.after);
    seen.answered = await ask(run, 'S5 message');
    check('S5 the old model answers', seen.answered.model === CODEX_A, seen.answered);
    setCodex({}); // only now can the new runtime start
  });
  await scenario('S6 spoken and at rest, another model and then another runtime', async (seen, start) => {
    await save(null);
    const run = await start('S6 first message');
    await waitUntil('S6 first answer', async () => (await read(run)).shown.length >= 2, 60_000);
    seen.model = await save('codex_app_server', CODEX_B);
    seen.afterModel = await read(run);
    seen.runtime = await save('autobyteus', second);
    seen.afterRuntime = await read(run);
    check('S6 both saves switch and keep the chat live', seen.model.switched === 1 && seen.runtime.switched === 1 && seen.afterModel.live && seen.afterRuntime.live && !seen.afterRuntime.ended, seen);
    seen.answered = await ask(run, 'S6 second message');
    check('S6 the next message is answered by the last saved model, with the hand-over', isModel(second, seen.answered.model) && seen.answered.handOver, seen.answered);
  });
} catch (error) {
  evidence.error = error.stack;
  exitCode = 1;
} finally {
  if (server) {
    fs.writeFileSync(path.join(outputDir, 'server.log'), [...nodeLogs, server.output?.() ?? ''].join('\n'));
    if (server.child.exitCode === null) await server.stop().catch(() => server.child.kill('SIGKILL'));
  }
  scripted.closeAllConnections(); scripted.close();
  if (runtimeRoot) await removeOwnedTestRuntime(runtimeRoot);
  for (const made of owned) fs.rmSync(made, { recursive: true, force: true });
  fs.writeFileSync(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 1).split(os.homedir()).join('~'));
  console.log(JSON.stringify(evidence, null, 1));
  if (evidence.checks.some((entry) => entry.result === 'Fail')) exitCode = 1;
  process.exit(exitCode);
}
