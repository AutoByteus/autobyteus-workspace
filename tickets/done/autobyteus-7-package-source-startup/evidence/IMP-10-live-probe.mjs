// autobyteus-7 live self-check: the BUILT server on its own data root, HOME and port, with the test-owned fake Codex.
// usage: node probe.mjs <worktree>
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';

const WT = process.argv[2];
const SERVER = path.join(WT, 'autobyteus-server-ts');
const support = await import(path.join(WT, 'test-support/node-access/owner-credential-attachment.mjs'));
const { builtTestServerProcessEnvironment } = await import(path.join(WT, 'test-support/live-e2e/test-runtime-bootstrap.mjs'));
const credential = support.createTestOwnerCredential();
support.attachOwnerCredentialToLoopback(credential);
const WebSocket = createRequire(path.join(SERVER, 'package.json'))('ws');

const base = await fs.realpath(await fs.mkdtemp('/tmp/a7l.'));
const show = (value) => String(typeof value === 'string' ? value : JSON.stringify(value)).split(base).join('<base>');
const log = (...parts) => console.log(parts.map(show).join(' '));
let failures = 0;
const check = (label, ok, detail = '') => { if (!ok) failures += 1; log(ok ? 'PASS' : 'FAIL', label, detail); };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (probe, label, ms = 60_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { const value = await probe(); if (value) return value; await wait(150); }
  throw new Error(`timed out waiting for ${label}`);
};

const workspace = path.join(base, 'ws');
const skillsRoot = path.join(workspace, '.codex', 'skills');
const pkg = (name) => path.join(base, name);
const skillDir = (name, skill) => path.join(pkg(name), 'agents', 'a7-reviewer', 'skills', skill);
const writePackage = async (name) => {
  const agent = path.join(pkg(name), 'agents', 'a7-reviewer');
  await fs.mkdir(agent, { recursive: true });
  await fs.writeFile(path.join(agent, 'agent.md'), '---\nname: A7 Reviewer\ndescription: autobyteus-7 live check\nrole: assistant\n---\n\nReview.\n');
  await fs.writeFile(path.join(agent, 'agent-config.json'), JSON.stringify({ toolNames: [], skillNames: ['a7-alpha', 'a7-beta'] }));
  for (const skill of ['a7-alpha', 'a7-beta']) {
    await fs.mkdir(skillDir(name, skill), { recursive: true });
    await fs.writeFile(path.join(skillDir(name, skill), 'SKILL.md'), `---\nname: ${skill}\ndescription: ${skill}\n---\n\n${skill}\n`);
  }
};
/** Every entry of the workspace's skill folder and what it leads to. */
const links = () => {
  let names = [];
  try { names = fsSync.readdirSync(skillsRoot).sort(); } catch { return {}; }
  return Object.fromEntries(names.map((name) => {
    const entry = path.join(skillsRoot, name);
    return [name, fsSync.lstatSync(entry).isSymbolicLink() ? show(fsSync.readlinkSync(entry)) : '(folder)'];
  }));
};
const leadsTo = (name, from) => links()[name] === show(skillDir(from, name));

let port = 0;
let child = null;
let serverLog = '';
const url = () => `http://127.0.0.1:${port}`;
const freePort = () => new Promise((resolve) => {
  const server = net.createServer();
  server.listen(0, '127.0.0.1', () => { const { port: p } = server.address(); server.close(() => resolve(p)); });
});
const startServer = async () => {
  if (!port) port = await freePort();
  for (const dir of ['home', 'tmp']) await fs.mkdir(path.join(base, dir), { recursive: true });
  // Written once: the node keeps its own settings (the package roots among them) in this file.
  if (!fsSync.existsSync(path.join(base, '.env'))) await fs.writeFile(path.join(base, '.env'), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${url()}\n`);
  const env = {
    PATH: process.env.PATH, HOME: path.join(base, 'home'), TMPDIR: path.join(base, 'tmp'),
    CODEX_APP_SERVER_COMMAND: path.join(SERVER, 'tests/fixtures/codex-usage-limit-app-server.mjs'),
    CODEX_FAKE_STATE: path.join(base, 'codex-state.json'), CODEX_FAKE_LOG: path.join(base, 'codex-turns.jsonl'), CODEX_FAKE_MODEL: 'gpt-e2e',
    ...builtTestServerProcessEnvironment(), AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential,
  };
  child = spawn(process.execPath, [path.join(SERVER, 'dist/app.js'), '--data-dir', base, '--host', '127.0.0.1', '--port', String(port)],
    { cwd: base, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (data) => { serverLog += data; });
  child.stderr.on('data', (data) => { serverLog += data; });
  await until(async () => {
    if (child.exitCode !== null) throw new Error(`server exited: ${serverLog.slice(-3000)}`);
    return fetch(`${url()}/rest/health`).then((r) => r.ok, () => false);
  }, 'server health', 180_000);
};
const stopServer = async (signal = 'SIGTERM') => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill(signal);
  const force = setTimeout(() => child.kill('SIGKILL'), 20_000);
  await exited;
  clearTimeout(force);
};
const gql = async (query, variables) => {
  const response = await fetch(`${url()}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (!body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
  return body.data;
};
const setCodex = (mode) => fs.writeFile(path.join(base, 'codex-state.json'), JSON.stringify({ mode, reported: false }));

const sockets = [];
const openStream = async (runId) => {
  const frames = [];
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws/agent/${runId}`);
  sockets.push(socket);
  socket.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))); } catch { /* not JSON */ } });
  await once(socket, 'open');
  await until(() => frames.some((frame) => frame.type === 'CONNECTED'), 'stream connected');
  return { frames, socket };
};
const importPackage = async (name) => {
  const list = (await gql('mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId path } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg(name) } })).importAgentPackage;
  return list.find((entry) => entry.path === pkg(name)).packageId;
};
const removePackage = (packageId) => gql('mutation($id: String!) { removeAgentPackage(packageId: $id) { packageId } }', { id: packageId });
const definitionId = async () => (await gql('query { agentDefinitions { id name } }')).agentDefinitions.find((d) => d.name === 'A7 Reviewer').id;
const prepareRun = async () => {
  const result = (await gql('mutation($input: CreateAgentRunInput!) { prepareAgentRun(input: $input) { success message runId } }', {
    input: { agentDefinitionId: await definitionId(), workspaceRootPath: workspace, llmModelIdentifier: 'gpt-e2e', autoExecuteTools: true,
      llmConfig: null, runtimeKind: 'codex_app_server' },
  })).prepareAgentRun;
  if (!result.success) throw new Error(result.message);
  return result.runId;
};
/** Sends as the app does and returns the command's answer; an accepted turn is waited to its end. */
const send = async (stream, runId, content) => {
  const id = `e2e-${randomUUID()}`;
  const from = stream.frames.length;
  stream.socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: {
    message_id: id, dedupe_key: `agent_run_input:e2e:${id}`, context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
  const ack = (await until(() => stream.frames.slice(from).find((frame) => frame.payload?.message_id === id && 'accepted' in frame.payload),
    `the answer to ${content}`, 90_000)).payload;
  if (ack.accepted) {
    await until(() => stream.frames.slice(from).some((frame) => frame.type === 'TURN_COMPLETED' || frame.type === 'TURN_FAILED'), `the turn of ${content}`);
  }
  return ack;
};
const terminate = (runId) => gql('mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }', { id: runId });
const replace = async (runId) => (await gql('mutation($id: String!) { replaceOldSkillLinks(agentRunId: $id) }', { id: runId })).replaceOldSkillLinks;

const leaveOldLinks = async (from, names = ['a7-alpha', 'a7-beta']) => {
  await fs.mkdir(skillsRoot, { recursive: true });
  for (const name of names) await fs.symlink(skillDir(from, name), path.join(skillsRoot, name));
};

try {
  await fs.mkdir(workspace, { recursive: true });
  await writePackage('old');
  await writePackage('new');
  await fs.mkdir(path.join(base, 'mine'), { recursive: true });
  await setCodex('ok');
  await startServer();
  await gql('mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }', { input: { rootPath: workspace } });

  log('--- 1. the package moves while an agent still runs with the old copy');
  const oldId = await importPackage('old');
  const runA = await prepareRun();
  const streamA = await openStream(runA);
  check('A starts', (await send(streamA, runA, 'first')).accepted === true);
  check('A links the old copy', leadsTo('a7-alpha', 'old') && leadsTo('a7-beta', 'old'), links());
  await removePackage(oldId);
  check('removal keeps the links A uses', leadsTo('a7-alpha', 'old') && leadsTo('a7-beta', 'old'), links());
  const newId = await importPackage('new');
  const runB = await prepareRun();
  const streamB = await openStream(runB);
  const refused = await send(streamB, runB, 'second');
  check('B is refused while A uses the old copy', refused.accepted === false, { code: refused.code });
  log('   message:', refused.message);
  check('B names A', /still used from its old location by A7 Reviewer/.test(refused.message ?? ''));
  await terminate(runA);
  await until(() => Object.keys(links()).length === 0, 'A released its links');
  check('B starts after A stopped', (await send(streamB, runB, 'second again')).accepted === true);
  check('B links the new copy', leadsTo('a7-alpha', 'new') && leadsTo('a7-beta', 'new'), links());
  await terminate(runB);
  await until(() => Object.keys(links()).length === 0, 'B released its links');

  log('--- 2. old links left behind (no process holds them): refused, confirmed, started');
  await leaveOldLinks('old');
  await fs.symlink(path.join(base, 'mine'), path.join(skillsRoot, 'mine'));
  const runC = await prepareRun();
  const streamC = await openStream(runC);
  const old = await send(streamC, runC, 'third');
  check('C is refused with OLD_SKILL_LINKS', old.accepted === false && old.code === 'OLD_SKILL_LINKS', { code: old.code });
  log('   message:', old.message);
  check('nothing changed before the confirmation', leadsTo('a7-alpha', 'old') && leadsTo('a7-beta', 'old') && 'mine' in links(), links());
  const removed = await replace(runC);
  check('replaceOldSkillLinks removes the two old links', removed === 2, removed);
  check("the user's own link stays", Object.keys(links()).join() === 'mine', links());
  check('a second confirmation removes nothing', (await replace(runC)) === 0);
  check('C starts on the next send', (await send(streamC, runC, 'third again')).accepted === true);
  check('C links the new copy', leadsTo('a7-alpha', 'new') && leadsTo('a7-beta', 'new') && 'mine' in links(), links());
  await terminate(runC);
  await until(() => Object.keys(links()).join() === 'mine', 'C released its links');

  log('--- 3. Continue on a failed turn while old links block the restart (the design\'s open check)');
  const runD = await prepareRun();
  const streamD = await openStream(runD);
  await setCodex('limit');
  await send(streamD, runD, 'fourth');
  const failed = await until(() => streamD.frames.find((frame) => frame.type === 'TURN_FAILED'), 'the failed turn');
  await setCodex('ok');
  await terminate(runD);
  await until(() => Object.keys(links()).join() === 'mine', 'D released its links');
  await leaveOldLinks('old');
  const continueStream = await openStream(runD);
  const from = continueStream.frames.length;
  continueStream.socket.send(JSON.stringify({ type: 'CONTINUE_TURN', payload: { agent_run_id: runD, turn_id: failed.payload.turn_id, switch_to: null } }));
  const answer = (await until(() => continueStream.frames.find((frame) => frame.type === 'CONTINUE_TURN_RESULT'), 'the Continue answer', 90_000)).payload;
  await wait(2000);
  log('   continue result:', answer);
  log('   frames after Continue:', continueStream.frames.slice(from).map((frame) => `${frame.type}${frame.payload?.code ? `(${frame.payload.code})` : ''}`).join(', '));
  const typed = await send(continueStream, runD, 'fourth again');
  check('the next typed message carries OLD_SKILL_LINKS', typed.code === 'OLD_SKILL_LINKS', { code: typed.code });
  check('confirmed', (await replace(runD)) === 2);
  check('D starts', (await send(continueStream, runD, 'fifth')).accepted === true);

  log('--- 4. removing a package removes the links a killed process left');
  check('D holds the new copy', leadsTo('a7-alpha', 'new'), links());
  sockets.splice(0).forEach((socket) => socket.terminate());
  await stopServer('SIGKILL');
  check('the kill leaves the links', leadsTo('a7-alpha', 'new') && leadsTo('a7-beta', 'new'), links());
  await startServer();
  await removePackage(newId);
  check('removal removes them and keeps the other link', Object.keys(links()).join() === 'mine', links());
} catch (error) {
  failures += 1;
  log('ERROR', String(error?.stack ?? error));
  log(serverLog.slice(-4000));
} finally {
  sockets.splice(0).forEach((socket) => socket.terminate());
  await stopServer();
  await fs.rm(base, { recursive: true, force: true });
}
log(`done, ${failures} failed`);
process.exit(failures ? 1 : 0);
