// Case: API-07
// Command: ./run-probe.sh notice-probe.mjs native   (head and base side by side, outputs compared after line 1)
// Commit: 272d0f9ca7 (built dist); base = f32d3d37a1 src compiled into a copy of dist, bind-mounted over dist
// Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
// Date: 2026-12-29T23:10Z (file written)
// autobyteus-159 API-07: skill update notices on a built server, a native AutoByteus run with a stand-in model.
// Usage: env -i HOME=<scratch> ... node notice-probe.mjs <head|base> native   (base: the base dist bind-mounted)
// The stand-in model (LM Studio's API) records every request; one message holds its answer so that the skill can be
// edited while the run is busy. Head and base outputs are normalized so that they can be compared line by line.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const [side, part] = process.argv.slice(2);
const W = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5';
const S = `${W}/autobyteus-server-ts`;
const boot = await import(`${W}/test-support/live-e2e/test-runtime-bootstrap.mjs`);
const WebSocket = createRequire(`${S}/package.json`)('ws');

const root = `${S}/tests/.tmp/api159-notice-${side}-${part}`;
const data = `${root}/data`;
const workspace = `${root}/workspace`;
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(workspace, { recursive: true });

const ids = new Map();
const numbered = (kind, value) => { if (!ids.has(value)) ids.set(value, `${kind}${[...ids.values()].filter((v) => v.startsWith(kind)).length + 1}`); return ids.get(value); };
let runId = null;
const normalize = (text) => (runId ? text.split(runId).join('RUNID') : text)
  .replace(/api159-notice-(head|base)-/g, 'api159-notice-X-')
  .replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:PORT')
  .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|\+00:00)?/g, 'TIMESTAMP')
  .replace(/\b1[6-9]\d{8}(\d{3})?(\.\d+)?\b/g, 'EPOCH')
  .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (m) => numbered('U', m))
  .replace(/\b(turn|msg|seg|call|act|raw|rt|input|evt)_[0-9A-Za-z]{6,}\b/g, (m) => numbered(`${m.split('_')[0]}_`, m))
  .replace(/\b[0-9a-f]{32}\b/g, (m) => numbered('H', m));
const emit = (label, value) => console.log(normalize(JSON.stringify({ label, value })));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check, label, ms = 60_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await sleep(100); }
  throw new Error(`Timed out: ${label}`);
};
const textOf = (content) => (typeof content === 'string' ? content
  : Array.isArray(content) ? content.map((p) => p?.text ?? '').join('') : JSON.stringify(content ?? ''));

const KEY = 'p159-native';
const NOTICE = '[Platform notice — skill updated]';
const requests = [];
let release = null;
const model = createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ models: [{ key: KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    return;
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  requests.push(body);
  const last = body.messages.at(-1) ?? {};
  if (last.role === 'user' && textOf(last.content).includes('HOLD')) await new Promise((resolve) => { release = resolve; });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const base = { id: `ms-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model };
  res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: 'OK' }, finish_reason: null }] })}\n\n`);
  res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
  res.end('data: [DONE]\n\n');
});
await new Promise((resolve) => model.listen(0, '127.0.0.1', resolve));

const skillDir = `${data}/skills/p159-notice`;
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const skillMd = (body) => `---\nname: p159-notice\ndescription: p159 notice skill\n---\n\n${body}\n`;
write(`${skillDir}/SKILL.md`, skillMd('Version one.'));
write(`${skillDir}/extra.md`, 'extra one\n');
write(`${skillDir}/old.md`, 'to be removed\n');

let server; let url;
const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const payload = await response.json();
  if (payload.errors?.length) throw new Error(JSON.stringify(payload.errors.map((e) => e.message)));
  return payload.data;
};

let socket; const frames = [];
const openStream = async () => {
  socket = new WebSocket(`ws://${server.host}:${server.port}/ws/agent/${runId}`);
  socket.on('message', (raw) => { frames.push(JSON.parse(String(raw))); });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await until(() => frames.some((f) => f.type === 'CONNECTED'), 'CONNECTED');
};
let sent = 0;
const send = (content) => {
  sent += 1;
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: `p159-${sent}`, dedupe_key: `agent_run_input:p159:${sent}`, context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
};
/** Until a turn has ended and neither the model nor the stream has had anything new for four seconds. */
const settled = async (mark) => {
  await until(() => frames.slice(mark).some((f) => f.type === 'TURN_COMPLETED' || f.type === 'ERROR'), 'turn end', 90_000);
  let seen = '';
  await until(async () => { const now = `${requests.length}/${frames.length}`; if (now === seen) return true; seen = now; await sleep(4000); return false; }, 'quiet', 60_000);
};

const runDir = () => `${data}/memory/agents/${runId}`;
const storedRecords = () => {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(full);
      else if (/raw_traces.*\.jsonl$/.test(e.name)) for (const line of fs.readFileSync(full, 'utf8').split('\n').filter(Boolean)) out.push(JSON.parse(line));
    }
  };
  walk(runDir());
  return out;
};
const seenVersions = () => { try { return JSON.parse(fs.readFileSync(`${runDir()}/seen_skill_versions.json`, 'utf8')); } catch { return null; } };

const marks = { requests: 0, frames: 0, stored: 0 };
const report = async (label) => {
  const newRequests = requests.slice(marks.requests);
  emit(`${label} :: model requests`, newRequests.map((r) => r.messages.filter((m) => m.role !== 'system').map((m) => [m.role, textOf(m.content)])));
  const last = requests.at(-1);
  emit(`${label} :: notices the model has read`, last.messages.filter((m) => m.role === 'user').map((m) => textOf(m.content).split(NOTICE).length - 1).reduce((a, b) => a + b, 0));
  const newFrames = frames.slice(marks.frames);
  emit(`${label} :: frame types`, newFrames.map((f) => f.type).filter((t) => !/SEGMENT_CONTENT|HEARTBEAT|PING/.test(t)));
  emit(`${label} :: frames naming the notice`, newFrames.filter((f) => /Platform notice|skill_update/.test(JSON.stringify(f))));
  const stored = storedRecords();
  emit(`${label} :: stored records`, stored.slice(marks.stored));
  emit(`${label} :: seen versions`, seenVersions());
  Object.assign(marks, { requests: requests.length, frames: frames.length, stored: stored.length });
};
const turn = async (label, content) => { const mark = frames.length; send(content); await settled(mark); await report(label); };

const dist = (file) => fs.readFileSync(`${S}/dist/${file}`, 'utf8');
emit('which code', { setsRemovedMetadataKey: dist('skill-update-notices/services/skill-update-notice-builder.js').includes('SKILL_UPDATE_NOTICE_METADATA_KEY') });

try {
  server = await boot.startBuiltTestServer({ runtimeRoot: data, environment: { LMSTUDIO_HOSTS: `http://127.0.0.1:${model.address().port}`, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' } });
  url = `http://${server.host}:${server.port}`;
  await gql('mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }', { p: 'LMSTUDIO', r: 'autobyteus' });
  const models = (await gql('query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }', { r: 'autobyteus' }))
    .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((entry) => entry.modelIdentifier));
  const llmModelIdentifier = models.find((id) => id.startsWith(`${KEY}:`));
  const definition = (await gql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }',
    { input: { name: 'P159 Notice Agent', role: 'assistant', description: 'p159', instructions: 'Follow the request.', toolNames: [], skillNames: ['p159-notice'],
      defaultLaunchConfig: { runtimeKind: 'autobyteus', llmModelIdentifier } } })).createAgentDefinition.id;
  const created = (await gql('mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }',
    { input: { agentDefinitionId: definition, workspaceRootPath: workspace, llmModelIdentifier, llmConfig: null, autoExecuteTools: true, runtimeKind: 'autobyteus' } })).createAgentRun;
  if (!created.success) throw new Error(created.message);
  runId = created.runId;
  await openStream();

  await turn('S1 first message', 'hello one');
  emit('S1 system prompt', requests[0].messages.filter((m) => m.role === 'system').map((m) => textOf(m.content)));

  write(`${skillDir}/SKILL.md`, skillMd('Version two.'));
  await sleep(5000);
  emit('S2 before sending: model requests since S1', requests.length - marks.requests);
  await turn('S2 skill edited while idle, next message', 'hello two');
  await turn('S3 nothing changed', 'hello three');

  write(`${skillDir}/extra.md`, 'extra two\n'); await sleep(200);
  write(`${skillDir}/new.md`, 'a new file\n'); await sleep(200);
  fs.rmSync(`${skillDir}/old.md`); await sleep(200);
  write(`${skillDir}/SKILL.md`, skillMd('Version three.'));
  await sleep(5000);
  await turn('S4 a burst of edits, next message', 'hello four');

  write(`${skillDir}/SKILL.md`, skillMd('Version three.'));
  await sleep(5000);
  await turn('S5 saved again unchanged', 'hello five');

  const mark = frames.length;
  send('HOLD six');
  await until(() => release !== null, 'the model holds its answer', 60_000);
  write(`${skillDir}/SKILL.md`, skillMd('Version four, saved while the agent works.'));
  await sleep(6000);
  emit('S6 while held: frames naming the notice', frames.slice(mark).filter((f) => /Platform notice|skill_update/.test(JSON.stringify(f))));
  release(); release = null;
  await settled(mark);
  await report('S6 skill edited while the agent works');
  await turn('S7 after the busy notice', 'hello seven');

  emit('S8 terminate', (await gql('mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }', { id: runId })).terminateAgentRun);
  socket.terminate();
  write(`${skillDir}/SKILL.md`, skillMd('Version five, saved while the agent is stopped.'));
  await sleep(5000);
  frames.length = 0; marks.frames = 0;
  await openStream();
  await turn('S8 continued after stop, edit', 'hello eight');
  await turn('S9 nothing changed', 'hello nine');

  const history = await gql('query($id: String!) { agentRunHistoryPage(agentRunId: $id) { frames } }', { id: runId });
  emit('history page', history.agentRunHistoryPage.frames);
  emit('server log: skill warnings', server.output().split('\n').filter((l) => /SKILL_|SEEN_SKILL/.test(l)).map((l) => l.slice(0, 200)));
  emit('done', true);
} catch (error) {
  emit('PROBE FAILED', String(error?.stack ?? error).slice(0, 1500));
  emit('server log tail', (server?.output() ?? '').slice(-2000));
} finally {
  socket?.terminate();
  await server?.stop();
  model.closeAllConnections(); model.close();
  fs.rmSync(root, { recursive: true, force: true });
}
