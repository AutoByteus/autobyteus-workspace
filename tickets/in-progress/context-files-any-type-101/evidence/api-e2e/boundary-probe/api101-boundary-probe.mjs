// API/E2E probe for autobyteus-101 (any file type as a context file), on the BUILT server of a given checkout.
// Boundaries it crosses: the chat upload/finalize/read routes, the Task-context draft and Task read routes, GraphQL,
// the app WebSocket (SEND_MESSAGE), an agent's create_task/update_task tool (served through the scripted Antigravity CLI,
// AGY_FAKE_CASE=runtime_error, which records each raw user input and runs CALL_TOOL turns), and a real Chrome for the
// served .html/.svg (whether a script runs at the app's origin).
//   A. Chat uploads, a name/declared-type matrix: status, stored name, then the served draft and final file's
//      Content-Type, CSP and nosniff.
//   B. Task-context uploads, the same matrix: status, recorded type, stored name; the saved Task's files served with
//      inline only for png/jpeg/gif/webp, attachment otherwise, nosniff.
//   C. An agent's context_files (create_task, then update_task): .patch, .zip, a name with no extension accepted;
//      a missing path, a directory, an unreadable file refused with the path named.
//   D. A chat message with app.log, x.zip and a png: the agent's input names the log and the zip by absolute paths
//      that exist with the sent bytes.
//   E. Chrome: the served evil.html and evil.svg do not run their script (chat route); the Task route's .html is a
//      download.
// Safety: the server gets an explicit environment only; the probe owns ROOT (created fresh, removed at the end) and
// refuses a root under ~/.autobyteus. No provider is called. The owner credential is never written to evidence.
// Run: env -i PATH=... HOME=<tmp> node <this> <checkout> <evidence-dir> <chrome-executable>
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const [checkout, evidenceDir, chromePath] = process.argv.slice(2);
if (!checkout || !evidenceDir || !chromePath) throw new Error('usage: probe <checkout> <evidence-dir> <chrome>');
const ROOT = '/private/tmp/api101/p1';
const forbidden = path.join(os.homedir(), '.autobyteus');
if (ROOT.startsWith(forbidden) || ROOT.includes('/.autobyteus')) throw new Error(`refusing a root under ${forbidden}`);
if (existsSync(ROOT)) throw new Error(`${ROOT} exists; remove it first (this probe owns it)`);
const { chromium } = createRequire(path.join(checkout, 'autobyteus-web', 'package.json'))('playwright-core');

const serverDir = path.join(checkout, 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const agyCli = path.join(serverDir, 'tests', 'fixtures', 'agy-failure-cli.mjs');
const dataDir = path.join(ROOT, 'data');
const home = path.join(ROOT, 'home');
const workspace = path.join(ROOT, 'workspace');
const inputLog = path.join(ROOT, 'agy-inputs.jsonl');
const toolLog = path.join(ROOT, 'agy-tools.jsonl');
const credential = `own_${randomBytes(32).toString('base64url')}`;
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const redact = (text) => String(text).split(credential).join('own_…');
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', checks: [], sections: {}, error: null };
const check = (id, ok, details) => { evidence.checks.push({ id, ok: Boolean(ok), ...details }); return ok; };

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
let browser = null;
const auth = { authorization: `Bearer ${credential}` };
let base = '';
const gql = async (query, variables) => {
  const response = await fetch(`${base}/graphql`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (!response.ok || !body.data || body.errors?.length) throw new Error(`GraphQL failed: ${JSON.stringify(body.errors ?? body)}`);
  return body.data;
};
const postJson = async (route, body) => {
  const response = await fetch(`${base}${route}`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json().catch(() => null) };
};
const form = (name, declared, bytes, extra = {}) => {
  const f = new FormData();
  for (const [key, value] of Object.entries(extra)) f.set(key, value);
  f.set('file', new Blob([new Uint8Array(bytes)], declared === null ? {} : { type: declared }), name);
  return f;
};
const served = async (route) => {
  const response = await fetch(`${base}${route}`, { headers: auth });
  const bytes = Buffer.from(await response.arrayBuffer());
  const h = (k) => response.headers.get(k);
  return { status: response.status, contentType: h('content-type'), csp: h('content-security-policy'), nosniff: h('x-content-type-options'),
    disposition: h('content-disposition'), sha256: sha256(bytes), size: bytes.length };
};

const PROBE_JS = '(async()=>{let ls;try{localStorage.setItem(\'k\',\'v\');ls=\'readable\'}catch(e){ls=\'blocked\'}let f;try{const r=await fetch(\'/graphql\',{method:\'POST\',credentials:\'include\',headers:{\'content-type\':\'application/json\'},body:JSON.stringify({query:\'{__typename}\'})});f=\'read-\'+r.status+\'-\'+(await r.text()).length}catch(e){f=\'blocked\'}document.title=\'RAN|\'+self.origin+\'|\'+ls+\'|\'+f})()';
const HTML = Buffer.from(`<!doctype html><title>clean</title><script>${PROBE_JS}</script><p>html body</p>`);
const SVG = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"><script>${PROBE_JS}</script><rect width="10" height="10"/></svg>`);
const LOG = Buffer.from('2026-12-08T09:00:00Z INFO API101-LOG-MARKER started\n2026-12-08T09:00:01Z ERROR boom\n');
const PATCH = Buffer.from('diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+new\n');
const ZIP = randomBytes(4096);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
// name, declared type (null: none), bytes, what the stored name must end with (regex), and the expected served type prefix
const MATRIX = [
  ['app.log', 'application/octet-stream', LOG, /__app\.log$/, 'text/plain'],
  ['x.patch', 'text/x-patch', PATCH, /__x\.patch$/, null],
  ['x.diff', 'application/octet-stream', PATCH, /__x\.diff$/, null],
  ['x.zip', 'application/zip', ZIP, /__x\.zip$/, 'application/zip'],
  ['x.tar.gz', 'application/gzip', ZIP, /__x\.tar\.gz$/, 'application/gzip'],
  ['Makefile', 'application/octet-stream', LOG, /__Makefile(\.bin)?$/, null],
  ['noext-declared-html', 'text/html', HTML, /__noext-declared-html\.html$/, 'text/html'],
  ['noext-declared-png', 'image/png', HTML, /__noext-declared-png\.png$/, 'image/png'],
  ['noext-declared-svg', 'image/svg+xml', SVG, /__noext-declared-svg\.svg$/, 'image/svg+xml'],
  // the multipart parser keeps only the type before ';': this arrives as text/html, so it is stored and served as .html (sandboxed)
  ['junk-type', 'text/html; charset=utf-8"><script>', LOG, /__junk-type(\.html)?$/, null],
  ['no-declared-type.log', null, LOG, /__no-declared-type\.log$/, 'text/plain'],
  ['evil.html', 'text/html', HTML, /__evil\.html$/, 'text/html'],
  ['evil.svg', 'image/svg+xml', SVG, /__evil\.svg$/, 'image/svg+xml'],
  ['.bashrc', 'application/octet-stream', LOG, /__bashrc(\.bin)?$/, null],
  ['名前.log', 'text/plain', LOG, /__file\.log$/, 'text/plain'],
  ['../../etc/passwd', 'application/octet-stream', LOG, /^ctx_[a-f0-9]{12}__[A-Za-z0-9._-]+$/, null],
  ['x.AVeryLongExtensionNameIsHere123', 'application/octet-stream', LOG, /__x\.averylongextensi$/, null],
  ['empty.log', 'text/plain', Buffer.alloc(0), /__empty\.log$/, 'text/plain'],
  ['big.bin', 'application/octet-stream', randomBytes(5 * 1024 * 1024), /__big\.bin$/, 'application/octet-stream'],
  ['photo.png', 'image/png', PNG, /__photo\.png$/, 'image/png'],
];

const socketOf = async (runId) => {
  const url = new URL(`${base.replace('http', 'ws')}/ws/agent/${runId}`);
  url.searchParams.set('access_token', credential);
  const socket = new WebSocket(url);
  const frames = [];
  socket.onmessage = (event) => { try { frames.push(JSON.parse(String(event.data))); } catch { /* not JSON */ } };
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  await waitFor('CONNECTED', () => frames.some((f) => f.type === 'CONNECTED'), 30_000);
  const send = (content, contextFilePaths = [], imageUrls = []) => {
    const messageId = `api101-${randomUUID()}`;
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: messageId, dedupe_key: `agent_run_input:api101:${messageId}`,
      agent_run_id: runId, content, context_file_paths: contextFilePaths, image_urls: imageUrls } }));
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
  for (const dir of [dataDir, home, workspace, evidenceDir]) await fs.mkdir(dir, { recursive: true });
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${base}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
  const env = { PATH: process.env.PATH, HOME: home, TMPDIR: ROOT, APP_ENV: 'test', LOG_LEVEL: 'WARN', AUTOBYTEUS_SERVER_HOST: base,
    AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential, ANTIGRAVITY_CLI_COMMAND: agyCli, AGY_FAKE_CASE: 'runtime_error',
    AGY_FAKE_INPUT_LOG: inputLog, AGY_FAKE_TOOL_LOG: toolLog };
  evidence.serverEnvironmentKeys = Object.keys(env).sort();
  const log = createWriteStream(path.join(evidenceDir, 'server.log'));
  child = spawn(process.execPath, [appEntry, '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], { cwd: serverDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (d) => log.write(redact(d))); child.stderr.on('data', (d) => log.write(redact(d)));
  await waitFor('server health', async () => {
    if (child.exitCode !== null) throw new Error(`server exited ${child.exitCode}`);
    return (await fetch(`${base}/rest/health`, { headers: auth })).ok;
  }, 120_000);

  const launch = { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null };
  const agent = (await gql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id name } }',
    { input: { name: 'Api101 Agent', role: 'assistant', description: 'API/E2E 101 probe agent', instructions: 'Answer briefly.', category: 'api101',
      toolNames: ['create_task', 'update_task', 'get_project_task'], defaultLaunchConfig: launch } })).createAgentDefinition;
  const run = await gql('mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }',
    { input: { agentDefinitionId: agent.id, workspaceRootPath: workspace, ...launch, autoExecuteTools: true } });
  if (!run.createAgentRun.success) throw new Error(run.createAgentRun.message);
  const runId = run.createAgentRun.runId;
  const chat = await socketOf(runId);

  // A. chat uploads
  const draftOwner = { kind: 'agent_draft', draftRunId: runId };
  const chatRows = [];
  for (const [name, declared, bytes, storedRe, typePrefix] of MATRIX) {
    const response = await fetch(`${base}/rest/context-files/upload`, { method: 'POST', headers: auth, body: form(name, declared, bytes, { owner: JSON.stringify(draftOwner) }) });
    const body = await response.json().catch(() => null);
    const row = { name, declared, status: response.status, storedFilename: body?.storedFilename, displayName: body?.displayName, locator: body?.locator, body: response.status === 200 ? undefined : body };
    if (response.status === 200) row.draftServed = await served(body.locator);
    chatRows.push(row);
    check(`A-upload ${name}`, response.status === 200 && storedRe.test(body.storedFilename) && !/[\\/]/.test(body.storedFilename), { status: response.status, storedFilename: body?.storedFilename });
    if (row.draftServed) {
      const s = row.draftServed;
      check(`A-draft-served ${name}`, s.status === 200 && s.sha256 === sha256(bytes) && s.nosniff === 'nosniff' && /sandbox/.test(s.csp ?? '')
        && (!typePrefix || (s.contentType ?? '').startsWith(typePrefix)), { status: s.status, contentType: s.contentType, csp: s.csp, nosniff: s.nosniff, same: s.sha256 === sha256(bytes) });
    }
  }
  const okDrafts = chatRows.filter((r) => r.status === 200);
  const finalized = await postJson('/rest/context-files/finalize', { draftOwner, finalOwner: { kind: 'agent_final', runId }, attachments: okDrafts.map((r) => ({ storedFilename: r.storedFilename, displayName: r.displayName, locator: r.locator })) });
  check('A-finalize', finalized.status === 200 && finalized.body?.attachments?.length === okDrafts.length, { status: finalized.status, count: finalized.body?.attachments?.length });
  const finals = new Map((finalized.body?.attachments ?? []).map((a) => [a.displayName, a]));
  for (const row of chatRows) {
    const fin = finals.get(row.displayName);
    if (!fin) continue;
    row.finalLocator = fin.locator;
    row.finalServed = await served(fin.locator);
    const s = row.finalServed;
    const [, , bytes, , typePrefix] = MATRIX.find(([n]) => n === row.name);
    check(`A-final-served ${row.name}`, s.status === 200 && s.sha256 === sha256(bytes) && s.nosniff === 'nosniff' && /sandbox/.test(s.csp ?? '')
      && (!typePrefix || (s.contentType ?? '').startsWith(typePrefix)), { status: s.status, contentType: s.contentType, csp: s.csp });
  }
  evidence.sections.chatUploads = chatRows;

  // B. Task-context uploads and the saved Task's served files
  const project = (await gql('mutation($i: CreateProjectInput!) { createProject(input: $i) { projectId name } }',
    { i: { name: 'Api101 Project', description: 'API/E2E 101 synthetic project', workspaces: [{ workspaceRootPath: workspace }] } })).createProject;
  const projectBase = `/rest/projects/${project.projectId}`;
  const taskDraft = await postJson(`${projectBase}/task-context-drafts`, {});
  const taskRows = [];
  for (const [name, declared, bytes, storedRe] of MATRIX) {
    const response = await fetch(`${base}${projectBase}/task-context-drafts/${taskDraft.body.draftId}/context-files`, { method: 'POST', headers: auth, body: form(name, declared, bytes) });
    const body = await response.json().catch(() => null);
    taskRows.push({ name, declared, status: response.status, storedFilename: body?.storedFilename, displayName: body?.displayName, mimeType: body?.mimeType, sizeBytes: body?.sizeBytes, body: response.status === 200 ? undefined : body });
    check(`B-upload ${name}`, response.status === 200 && storedRe.test(body?.storedFilename ?? '') && body?.sizeBytes === bytes.length, { status: response.status, storedFilename: body?.storedFilename, mimeType: body?.mimeType });
  }
  const task = (await gql('mutation($i: CreateProjectTaskInput!) { createProjectTask(input: $i) { taskId taskKey contextFiles { storedFilename displayName mimeType } } }',
    { i: { projectId: project.projectId, title: 'Files of any type', description: 'API/E2E 101 synthetic Task.',
      contextDraft: { draftId: taskDraft.body.draftId, storedFilenames: taskRows.filter((r) => r.status === 200).map((r) => r.storedFilename) } } })).createProjectTask;
  check('B-task-saved', task.contextFiles.length === taskRows.filter((r) => r.status === 200).length, { saved: task.contextFiles.length });
  const inlineTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  for (const file of task.contextFiles) {
    const s = await served(`${projectBase}/tasks/${task.taskId}/context-files/${encodeURIComponent(file.storedFilename)}`);
    const row = taskRows.find((r) => r.storedFilename === file.storedFilename) ?? taskRows.find((r) => r.displayName === file.displayName);
    if (!row) { check(`B-served ${file.displayName}`, false, { unmatched: file }); continue; }
    const [, , bytes] = MATRIX.find(([n]) => n === row.name);
    row.saved = file; row.served = s;
    const wantInline = inlineTypes.includes(file.mimeType);
    check(`B-served ${row.name}`, s.status === 200 && s.sha256 === sha256(bytes) && s.nosniff === 'nosniff'
      && (s.disposition ?? '').startsWith(wantInline ? 'inline' : 'attachment') && (s.contentType ?? '').startsWith(file.mimeType),
      { mimeType: file.mimeType, contentType: s.contentType, disposition: s.disposition });
  }
  evidence.sections.taskUploads = taskRows;

  // C. an agent's context_files (create_task, update_task)
  const files = {
    patch: path.join(workspace, 'fix.patch'), zip: path.join(workspace, 'bundle.zip'), noext: path.join(workspace, 'NOTES'),
    gz: path.join(workspace, 'logs.tar.gz'), missing: path.join(workspace, 'missing.log'), dir: path.join(workspace, 'a-folder'),
    unreadable: path.join(workspace, 'secret.log'),
  };
  await fs.writeFile(files.patch, PATCH); await fs.writeFile(files.zip, ZIP); await fs.writeFile(files.noext, LOG); await fs.writeFile(files.gz, ZIP);
  await fs.mkdir(files.dir); await fs.writeFile(files.unreadable, LOG); await fs.chmod(files.unreadable, 0o000);
  const agentTask = async (tool, args) => {
    const before = jsonLines(toolLog).length;
    chat.send(callTool(tool, args));
    return toolText(await toolResult(tool, before));
  };
  const created = await agentTask('create_task', { project_id: project.projectId, title: 'Agent files', description: 'Files of any type from an agent.', context_files: [files.patch, files.zip, files.noext] });
  const createdKey = /"taskId"\s*:\s*"([^"]+)"/.exec(created)?.[1] ?? null;
  const savedFilesOf = async (key) => {
    const tasks = (await gql('query($p: String!) { projectTasks(projectId: $p) { taskId taskKey contextFiles { storedFilename displayName mimeType } } }', { p: project.projectId })).projectTasks;
    return tasks.find((t) => t.taskKey === key || t.taskId === key)?.contextFiles ?? null;
  };
  const attachedNames = (text) => { try { const r = JSON.parse(text); return ((r.task ?? r).attachedContextFiles ?? []).map((f) => f.name); } catch { return []; } };
  const savedAfterCreate = createdKey ? await savedFilesOf(createdKey) : null;
  evidence.sections.agentCreate = { result: created, taskKey: createdKey, saved: savedAfterCreate };
  check('C-create .patch .zip NOTES', ['fix.patch', 'bundle.zip', 'NOTES'].every((n) => attachedNames(created).includes(n)) && savedAfterCreate?.length === 3,
    { attached: attachedNames(created), saved: savedAfterCreate, result: created.slice(0, 600) });
  const updated = await agentTask('update_task', { task_id: createdKey, context_files: [files.gz] });
  const savedAfterUpdate = createdKey ? await savedFilesOf(createdKey) : null;
  evidence.sections.agentUpdate = { result: updated, saved: savedAfterUpdate };
  check('C-update + .tar.gz', attachedNames(updated).includes('logs.tar.gz') && savedAfterUpdate?.length === 4, { attached: attachedNames(updated), saved: savedAfterUpdate, result: updated.slice(0, 600) });
  for (const [label, file] of [['missing', files.missing], ['directory', files.dir], ['unreadable', files.unreadable]]) {
    const refused = await agentTask('create_task', { project_id: project.projectId, title: `Refused ${label}`, description: 'should be refused', context_files: [file] });
    evidence.sections[`agentRefused_${label}`] = refused;
    check(`C-refused ${label}`, refused.includes(file) && /(does not exist|cannot be accessed|not a regular file|not readable)/.test(refused), { result: refused.slice(0, 400) });
  }

  // D. a chat message with app.log, x.zip and a png: the agent input
  const pick = (n) => chatRows.find((r) => r.name === n);
  const inputsBefore = jsonLines(inputLog).length;
  chat.send('What went wrong? Files attached.', [pick('app.log').finalLocator, pick('x.zip').finalLocator], [pick('photo.png').finalLocator]);
  const row = await waitFor('the chat input', () => jsonLines(inputLog).slice(inputsBefore).find((r) => String(r.content).includes('What went wrong? Files attached.')), 60_000);
  const pathsIn = [...String(row.content).matchAll(/(\/[^\s"'`)]+)/g)].map(([, p]) => p).filter((p) => p.startsWith(dataDir));
  const find = (suffix) => pathsIn.find((p) => p.endsWith(suffix));
  const fileCheck = (p, bytes) => p && existsSync(p) ? { path: p, equal: sha256(readFileSync(p)) === sha256(bytes) } : { path: p ?? null, equal: false };
  evidence.sections.chatInput = { content: row.content, keys: Object.keys(row), log: fileCheck(find('__app.log'), LOG), zip: fileCheck(find('__x.zip'), ZIP) };
  check('D-agent-input log', evidence.sections.chatInput.log.equal, evidence.sections.chatInput.log);
  check('D-agent-input zip', evidence.sections.chatInput.zip.equal, evidence.sections.chatInput.zip);

  // E. Chrome: the served html/svg do not run their script; the Task route's html is a download
  browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const context = await browser.newContext({ extraHTTPHeaders: auth, acceptDownloads: true });
  const page = await context.newPage();
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  // The design (user-file-reply.ts, autobyteus-416): a user file runs in an opaque origin, scripts still run, walled off.
  // The worst case: this context attaches the owner credential to every request (as the desktop app's window does).
  for (const n of ['evil.html', 'evil.svg', 'noext-declared-html']) {
    const r = pick(n);
    await page.goto(`${base}${r.finalLocator}`, { waitUntil: 'load' }).catch((e) => e);
    await waitFor(`${n} script result`, async () => (await page.title()).startsWith('RAN|'), 10_000).catch(() => undefined);
    const title = await page.title().catch(() => null);
    const [, origin, storage, protectedRead] = (title ?? '').split('|');
    evidence.sections[`browser_${n}`] = { title, origin, storage, protectedRead };
    check(`E-chat ${n} walled off`, title?.startsWith('RAN|') && origin === 'null' && storage === 'blocked' && protectedRead === 'blocked',
      { title, origin, storage, protectedRead });
  }
  const htmlRow = taskRows.find((r) => r.name === 'evil.html');
  const taskUrl = `${base}${projectBase}/tasks/${task.taskId}/context-files/${encodeURIComponent(htmlRow.saved.storedFilename)}`;
  await page.goto(`${base}/rest/health`).catch(() => undefined);
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15_000 }).catch(() => null),
    page.evaluate((href) => { const a = document.createElement('a'); a.href = href; document.body.appendChild(a); a.click(); }, taskUrl)]);
  await sleep(500);
  evidence.sections.browser_taskHtml = { download: download ? download.suggestedFilename() : null, titleAfter: await page.title().catch(() => null) };
  check('E-task evil.html downloads', download && download.suggestedFilename() === 'evil.html' && !(evidence.sections.browser_taskHtml.titleAfter ?? '').startsWith('RAN|'), evidence.sections.browser_taskHtml);

  chat.socket.close();
  evidence.result = evidence.checks.every((c) => c.ok) ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = { message: error.message, stack: error.stack };
} finally {
  if (browser) await browser.close().catch(() => {});
  if (child && child.exitCode === null) {
    child.kill('SIGTERM');
    await Promise.race([new Promise((resolve) => child.once('close', resolve)), sleep(15_000)]);
    if (child.exitCode === null) child.kill('SIGKILL');
  }
  evidence.toolCalls = jsonLines(toolLog).map((r) => ({ name: r.name, arguments: r.arguments }));
  await fs.chmod(path.join(workspace, 'secret.log'), 0o600).catch(() => {});
  await fs.rm(ROOT, { recursive: true, force: true });
  evidence.rootRemoved = !existsSync(ROOT);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(evidenceDir, 'api101-probe.json'), `${redact(JSON.stringify(evidence, null, 2))}\n`);
  const failed = evidence.checks.filter((c) => !c.ok).map((c) => c.id);
  console.log(`API101 probe ${evidence.result}${evidence.error ? `: ${evidence.error.message}` : ''}; checks ${evidence.checks.length - failed.length}/${evidence.checks.length}; failed: ${JSON.stringify(failed)}; root removed: ${evidence.rootRemoved}`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
