// AC-006 (autobyteus-101): the founder's case end to end on the BUILT server (`autobyteus-server-ts/dist/app.js`).
// `app.log`, declared `application/octet-stream` (what a browser sends for `.log`), is attached
//   1. in chat: uploaded as a draft, finalized and sent over the app WebSocket, as the web stores do;
//   2. to a Project Task: uploaded to the Task context draft route and saved with the Task, then a delegator agent
//      delegates the saved Task (delegate_task with task_id) to a second agent.
// Each time the agent's input (recorded by the scripted Antigravity CLI, `AGY_FAKE_CASE=runtime_error`, which logs every
// raw user input and serves CALL_TOOL turns) must carry the file's absolute path, which exists and has the sent bytes.
//
// Safety: the server runs with an explicit environment only (no inherited DATABASE_URL, ENABLE_* or *_API_KEY), a fresh
// synthetic root under /tmp/imp101 that this probe creates and removes; it refuses any root under ~/.autobyteus.
// No provider is called: the agent CLI is the repository's scripted fixture.
// Run: env -i PATH="$PATH" HOME=/tmp node <this file> <worktree> <evidence-dir>
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const [worktree, evidenceDir] = process.argv.slice(2);
if (!worktree || !evidenceDir) throw new Error('usage: probe <worktree> <evidence-dir>');
const ROOT = '/tmp/imp101';
const forbidden = path.join(os.homedir(), '.autobyteus');
if (ROOT.startsWith(forbidden) || ROOT.includes('/.autobyteus')) throw new Error(`refusing a root under ${forbidden}`);
if (existsSync(ROOT)) throw new Error(`${ROOT} exists; remove it first (this probe owns it)`);

const serverDir = path.join(worktree, 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const agyCli = path.join(serverDir, 'tests', 'fixtures', 'agy-failure-cli.mjs');
const dataDir = path.join(ROOT, 'data');
const home = path.join(ROOT, 'home');
const workspace = path.join(ROOT, 'workspace');
const inputLog = path.join(ROOT, 'agy-inputs.jsonl');
const toolLog = path.join(ROOT, 'agy-tools.jsonl');
const credential = `own_${randomBytes(32).toString('base64url')}`;
const LOG_BYTES = Buffer.from('2026-12-08T09:00:00Z INFO LOG-MARKER-101 server started\n2026-12-08T09:00:01Z ERROR boom\n');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', node: process.version, appEntry, steps: {}, error: null };
const redact = (text) => String(text).split(credential).join('own_…');
const assert = (condition, message, details) => { if (!condition) throw Object.assign(new Error(message), { details }); };

const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});
const waitFor = async (what, fn, ms = 60_000) => {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) { try { const value = await fn(); if (value) return value; } catch (error) { last = error; } await sleep(150); }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
};
const jsonLines = (file) => { try { return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };

let child = null;
const auth = { authorization: `Bearer ${credential}` };
let base = '';
const gql = async (query, variables) => {
  const response = await fetch(`${base}/graphql`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  assert(response.ok && body.data && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors ?? body)}`);
  return body.data;
};
const uploadForm = (file, extra = {}) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(extra)) form.set(key, value);
  form.set('file', new Blob([new Uint8Array(LOG_BYTES)], { type: 'application/octet-stream' }), file);
  return form;
};
const postJson = async (route, body) => {
  const response = await fetch(`${base}${route}`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json().catch(() => null) };
};
/** The single absolute path listed under `Reference files:` that ends with `suffix`, from an agent input text. */
const referencedPath = (text, suffix) => {
  const at = text.indexOf('Reference files:');
  if (at < 0) return null;
  return [...text.slice(at).matchAll(/^- (\/.*)$/gm)].map(([, file]) => file).find((file) => file.endsWith(suffix)) ?? null;
};
const checkPath = (file) => {
  assert(file && path.isAbsolute(file), 'the agent input has no absolute path', { file });
  assert(existsSync(file), 'the path in the agent input does not exist', { file });
  const bytes = readFileSync(file);
  return { path: file, insideDataDir: file.startsWith(dataDir + path.sep), sha256: sha256(bytes), sentSha256: sha256(LOG_BYTES), equal: sha256(bytes) === sha256(LOG_BYTES) };
};

const socketOf = async (runId) => {
  const url = new URL(`${base.replace('http', 'ws')}/ws/agent/${runId}`);
  url.searchParams.set('access_token', credential);
  const socket = new WebSocket(url);
  const frames = [];
  socket.onmessage = (event) => { try { frames.push(JSON.parse(String(event.data))); } catch { /* not JSON */ } };
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  await waitFor('CONNECTED', () => frames.some((f) => f.type === 'CONNECTED'), 30_000);
  const send = (content, contextFilePaths = []) => {
    const messageId = `imp101-${randomUUID()}`;
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: messageId, dedupe_key: `agent_run_input:imp101:${messageId}`,
      agent_run_id: runId, content, context_file_paths: contextFilePaths, image_urls: [] } }));
    return messageId;
  };
  return { socket, frames, send };
};
const callTool = (name, args) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
const toolResult = async (name, after) => waitFor(`${name} result`, () => jsonLines(toolLog).slice(after).find((row) => row.name === name), 60_000);
const toolText = (row) => {
  const text = (row.result?.content ?? []).map((c) => c.text ?? '').join('\n');
  return text || JSON.stringify(row.result?.structuredContent ?? row.result ?? row.error ?? row);
};

try {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(home, { recursive: true });
  await fs.mkdir(workspace, { recursive: true });
  await fs.mkdir(evidenceDir, { recursive: true });
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${base}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
  // The explicit allowlist: nothing else from this process's environment reaches the server.
  const env = { PATH: process.env.PATH, HOME: home, TMPDIR: ROOT, APP_ENV: 'test', LOG_LEVEL: 'WARN', AUTOBYTEUS_SERVER_HOST: base,
    AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential, ANTIGRAVITY_CLI_COMMAND: agyCli, AGY_FAKE_CASE: 'runtime_error',
    AGY_FAKE_INPUT_LOG: inputLog, AGY_FAKE_TOOL_LOG: toolLog };
  evidence.serverEnvironmentKeys = Object.keys(env).sort();
  const log = createWriteStream(path.join(evidenceDir, 'ac006-server.log'));
  child = spawn(process.execPath, [appEntry, '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], { cwd: serverDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (d) => log.write(redact(d))); child.stderr.on('data', (d) => log.write(redact(d)));
  await waitFor('server health', async () => {
    if (child.exitCode !== null) throw new Error(`server exited ${child.exitCode}`);
    return (await fetch(`${base}/rest/health`, { headers: auth })).ok;
  }, 120_000);

  const launch = { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null };
  const define = async (name, toolNames) => (await gql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id name } }',
    { input: { name, role: 'assistant', description: 'AC-006 probe agent', instructions: 'Answer briefly.', category: 'imp101', toolNames, defaultLaunchConfig: launch } })).createAgentDefinition;
  const delegator = await define('Imp101 Delegator', ['list_available_agents', 'delegate_task']);
  await define('Imp101 Log Reader', []);
  const run = await gql('mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }',
    { input: { agentDefinitionId: delegator.id, workspaceRootPath: workspace, ...launch, autoExecuteTools: true } });
  assert(run.createAgentRun.success, run.createAgentRun.message);
  const runId = run.createAgentRun.runId;
  const chat = await socketOf(runId);

  // 1. Chat: upload app.log (declared octet-stream) as a draft, finalize, send.
  const draftOwner = { kind: 'agent_draft', draftRunId: runId };
  const uploaded = await fetch(`${base}/rest/context-files/upload`, { method: 'POST', headers: auth, body: uploadForm('app.log', { owner: JSON.stringify(draftOwner) }) });
  const draft = await uploaded.json();
  assert(uploaded.status === 200, 'chat upload refused', { status: uploaded.status, draft });
  const finalized = await postJson('/rest/context-files/finalize', { draftOwner, finalOwner: { kind: 'agent_final', runId }, attachments: [draft] });
  assert(finalized.status === 200, 'finalize refused', finalized);
  const [attachment] = finalized.body.attachments;
  const chatBefore = jsonLines(inputLog).length;
  chat.send('What went wrong in this log?', [attachment.locator]);
  const chatRow = await waitFor('the chat input', () => jsonLines(inputLog).slice(chatBefore).find((row) => row.content.includes('Reference files:')));
  evidence.steps.chat = { uploadStatus: uploaded.status, storedFilename: draft.storedFilename, finalLocator: attachment.locator,
    agentInput: chatRow.content, file: checkPath(referencedPath(chatRow.content, '__app.log')) };
  assert(evidence.steps.chat.file.equal && evidence.steps.chat.file.insideDataDir, 'chat file mismatch', evidence.steps.chat);

  // 2. Task: upload app.log to a Task context draft, save the Task, then the delegator delegates it by task_id.
  const project = (await gql('mutation($i: CreateProjectInput!) { createProject(input: $i) { projectId name } }',
    { i: { name: 'Imp101 Project', description: 'AC-006 synthetic project' } })).createProject;
  const projectBase = `/rest/projects/${project.projectId}`;
  const taskDraft = await postJson(`${projectBase}/task-context-drafts`, {});
  assert(taskDraft.status === 200, 'task draft refused', taskDraft);
  const taskUpload = await fetch(`${base}${projectBase}/task-context-drafts/${taskDraft.body.draftId}/context-files`, { method: 'POST', headers: auth, body: uploadForm('app.log') });
  const taskFile = await taskUpload.json();
  assert(taskUpload.status === 200, 'task upload refused', { status: taskUpload.status, taskFile });
  const task = (await gql('mutation($i: CreateProjectTaskInput!) { createProjectTask(input: $i) { taskId taskKey contextFiles { storedFilename displayName mimeType } } }',
    { i: { projectId: project.projectId, title: 'Read the log', description: 'Read the attached app.log and say what failed.',
      contextDraft: { draftId: taskDraft.body.draftId, storedFilenames: [taskFile.storedFilename] } } })).createProjectTask;

  const toolsBefore = jsonLines(toolLog).length;
  chat.send(callTool('list_available_agents', {}));
  const listed = toolText(await toolResult('list_available_agents', toolsBefore));
  const address = /"?(\/imp101[_-]log[_-]reader)"?/i.exec(listed)?.[1] ?? /(\/[^\s"',]*log[_-]?reader[^\s"',]*)/i.exec(listed)?.[1];
  assert(address, 'no address for the Log Reader', { listed });
  const delegateBefore = jsonLines(toolLog).length;
  const inputsBefore = jsonLines(inputLog).length;
  chat.send(callTool('delegate_task', { recipient_address: address, task_id: task.taskKey }));
  const delegated = toolText(await toolResult('delegate_task', delegateBefore));
  assert(/"delegated"\s*:\s*true/.test(delegated), 'delegation refused', { delegated });
  const taskRow = await waitFor('the task agent input', () => jsonLines(inputLog).slice(inputsBefore)
    .find((row) => row.conversation_id !== chatRow.conversation_id && row.content.includes('app.log')), 90_000);
  const taskPath = referencedPath(taskRow.content, '__app.log') ?? [...taskRow.content.matchAll(/(\/[^\s"'`)]*__app\.log)/g)].map(([, f]) => f)[0];
  evidence.steps.task = { uploadStatus: taskUpload.status, storedFilename: taskFile.storedFilename, savedContextFiles: task.contextFiles,
    taskKey: task.taskKey, recipientAddress: address, delegateResult: JSON.parse(delegated), agentInput: taskRow.content, file: checkPath(taskPath) };
  assert(evidence.steps.task.file.equal && evidence.steps.task.file.insideDataDir, 'task file mismatch', evidence.steps.task);
  chat.socket.close();
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = { message: error.message, details: error.details ?? null, stack: error.stack };
} finally {
  if (child && child.exitCode === null) {
    child.kill('SIGTERM');
    await Promise.race([new Promise((resolve) => child.once('close', resolve)), sleep(15_000)]);
    if (child.exitCode === null) child.kill('SIGKILL');
  }
  evidence.toolCalls = jsonLines(toolLog);
  await fs.rm(ROOT, { recursive: true, force: true });
  evidence.rootRemoved = !existsSync(ROOT);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(evidenceDir, 'ac006-probe.json'), `${redact(JSON.stringify(evidence, null, 2))}\n`);
  console.log(`AC-006 ${evidence.result}${evidence.error ? `: ${evidence.error.message}` : ''}; root removed: ${evidence.rootRemoved}`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
