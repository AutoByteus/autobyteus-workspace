// API-16 (temporary probe, not a durable test): the phone page of the worktree's build in a WKWebView of an iOS
// simulator; XCUITest touches text while an answer is being written. Adapted from IMP-11-ios-phone-page/run.mjs.
// Usage: node run.mjs --worktree=<dir> --out=<existing dir> --udid=<own booted simulator> --project=<generated copy>
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';

const arg = (name, fallback = null) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const worktree = arg('worktree');
const out = arg('out');
const only = 'IOS';
const basePublic = arg('base-public');
const webDir = path.join(worktree, 'autobyteus-web');
const serverDir = path.join(worktree, 'autobyteus-server-ts');
const require = createRequire(path.join(webDir, 'package.json'));
const pw = require('playwright-core');
const sharp = require('sharp');
const { probeNodeEnvironment, ownerHeaders, ownerSocketUrl, redactCredentials } =
  await import(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs'));

const PHONE_HOST = '192.168.77.90';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const redact = (t) => redactCredentials(t).replace(/mra_[A-Za-z0-9_-]+/g, 'mra_…').replace(/pairing=[^&\s"']+/g, 'pairing=…')
  .replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…');
const waitFor = async (what, fn, ms = 60_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { if (await fn()) return; } catch (e) { last = e; } await sleep(150); }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
};
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

const results = { probe: 'phone-probe', case: only, startedAt: new Date().toISOString(), engines: {}, errors: [] };
const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'api1002-phone-')));
const closers = [];

/** A PNG of noise (900×600 is about 1.6 MB, a real screenshot's weight). */
const noisePng = (width, height) => {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), randomBytes(width * 3)]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
};

// ---- the pictures -------------------------------------------------------------------------------------------------------
const pics = path.join(root, 'pictures');
await fs.mkdir(pics, { recursive: true });
const big = ['one.png', 'two.png', 'three.png'].map((n) => path.join(pics, n));
for (const p of big) await fs.writeFile(p, noisePng(900, 600));
const formats = { png: path.join(pics, 'shot.png'), jpg: path.join(pics, 'photo.jpg'), gif: path.join(pics, 'loop.gif'), webp: path.join(pics, 'chart.webp'), svg: path.join(pics, 'diagram.svg') };
const src = noisePng(320, 200);
await fs.writeFile(formats.png, src);
await sharp(src).jpeg().toFile(formats.jpg);
await sharp(src).gif().toFile(formats.gif);
await sharp(src).webp().toFile(formats.webp);
await fs.writeFile(formats.svg, '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#4466aa"/><text x="20" y="110" font-size="32" fill="#fff">diagram</text></svg>');

// ---- the scripted model ------------------------------------------------------------------------------------------------
const lines = (tag, n) => Array.from({ length: n }, (_, i) => `${tag} line ${i + 1} of this text, long enough to wrap on a phone screen.`).join('\n\n');
const answers = { EARLIER: { content: `${lines('earlier', 14)}\n\nEND-EARLIER` } };
const written = (first) => [first, ...Array.from({ length: 100 }, (_, i) => `point ${i + 1} holds. `), `\n\n![live](${big[0]})\n\n`, ...Array.from({ length: 6 }, (_, i) => `after ${i + 1}. `), '\n\nEND-LIVE'];
const live = { FULL: written(`Here is what I found so far.\n\n${lines('early', 16)}\n\n`), SHORT: written('Here is what I found so far. ') };
const model = http.createServer(async (request, response) => {
  let body = ''; for await (const c of request) body += c;
  if (request.url.endsWith('/models')) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ object: 'list', data: [{ id: 'api-1002', object: 'model' }] })); return; }
  const messages = JSON.parse(body || '{}').messages ?? [];
  const user = [...messages].reverse().find((m) => m.role === 'user');
  const text = typeof user?.content === 'string' ? user.content : JSON.stringify(user?.content ?? '');
  const tag = Object.keys(answers).find((k) => text.includes(`ASK-${k}`));
  const written_ = /ASK-(FULL|SHORT)/.exec(text);
  const answer = written_ ? { pieces: live[written_[1]] } : answers[tag] ?? { content: 'ok' };
  const send = (choices, usage) => response.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: 'api-1002', choices, ...(usage ? { usage } : {}) })}\n\n`);
  response.setHeader('content-type', 'text/event-stream');
  if (answer.reasoning) send([{ index: 0, delta: { role: 'assistant', reasoning_content: answer.reasoning }, finish_reason: null }]);
  if (answer.pieces) for (const piece of answer.pieces) { send([{ index: 0, delta: { role: 'assistant', content: piece }, finish_reason: null }]); await sleep(200); }
  else send([{ index: 0, delta: { role: 'assistant', content: answer.content }, finish_reason: null }]);
  if (answer.grow) { await sleep(2500); for (let i = 0; i < answer.grow * 4; i += 1) { send([{ index: 0, delta: { content: i % 4 === 3 ? `growing words ${i}.\n\n` : `growing words ${i} ` }, finish_reason: null }]); await sleep(120); } send([{ index: 0, delta: { content: `END-${tag}` }, finish_reason: null }]); }
  send([{ index: 0, delta: {}, finish_reason: 'stop' }]);
  send([], { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 });
  response.end('data: [DONE]\n\n');
});
await new Promise((r) => model.listen(0, '127.0.0.1', r));
closers.push(async () => { model.close(); model.closeAllConnections(); });

// ---- the node ----------------------------------------------------------------------------------------------------------
const port = await freePort();
const baseUrl = `http://127.0.0.1:${port}`;
const dataDir = path.join(root, 'node', 'data');
const home = path.join(root, 'node', 'home');
const workspace = path.join(root, 'node', 'workspace');
for (const d of [dataDir, home, workspace]) await fs.mkdir(d, { recursive: true });
await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
const log = createWriteStream(path.join(out, `${only}-node.log`), { flags: 'a' });
const node = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], {
  cwd: serverDir, stdio: ['ignore', 'pipe', 'pipe'],
  env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'test', LOG_LEVEL: 'WARN', AUTOBYTEUS_HTTP_ACCESS_LOG_MODE: 'off', AUTOBYTEUS_SERVER_HOST: baseUrl, ...probeNodeEnvironment() },
});
node.stdout.pipe(log); node.stderr.pipe(log);
closers.push(async () => { node.kill('SIGTERM'); await Promise.race([new Promise((r) => node.once('close', r)), sleep(15_000)]); if (node.exitCode === null && node.signalCode === null) node.kill('SIGKILL'); });
const gql = async (query, variables) => {
  const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
  return body.data;
};
const rest = async (method, route, body) => {
  const response = await fetch(`${baseUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, body: await response.json().catch(() => null) };
};

let proxy = null;
try {
  await waitFor('node health', () => fetch(`${baseUrl}/rest/health`).then((r) => r.ok), 120_000);
  await gql('mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){apiKeyConfigured}}', { i: { name: 'Api 1002', baseUrl: `http://127.0.0.1:${model.address().port}/v1`, apiKey: 'none' } });
  const catalogs = (await gql('query{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  const llm = catalogs.flatMap((c) => c.llmModels).map((m) => m.modelIdentifier).find((id) => id.includes('api-1002'));
  const config = { runtimeKind: 'autobyteus', llmModelIdentifier: llm };
  const definition = (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}', { i: { name: 'Answerer', role: 'assistant', description: 'probe', instructions: 'Answer.', toolNames: [], defaultLaunchConfig: config } })).createAgentDefinition.id;
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } }).catch(() => undefined);

  const newRun = async () => (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: definition, workspaceRootPath: workspace, autoExecuteTools: true, ...config } })).createAgentRun.runId;
  const projection = async (runId) => JSON.stringify((await gql('query($id:String!){p: agentRunHistoryPage(agentRunId:$id){ conversation: frames }}', { id: runId })).p);
  const say = async (runId, tag) => {
    const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace(/^http/, 'ws')}/ws/agent/${runId}`));
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    await sleep(300);
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: runId, content: `ASK-${tag}` } }));
    await waitFor(`the answer ${tag}`, async () => (await projection(runId)).includes(`END-${tag}`), 90_000);
    await sleep(800);
    socket.close();
  };

  const runs = {};
const gestures = ['rest', 'swipe', 'tap', 'still', 'none', 'rest', 'swipe'];
  for (let round = 1; round <= gestures.length; round += 1) { runs[round] = await newRun(); await say(runs[round], 'EARLIER'); }
  const sockets = [];
  closers.push(async () => { for (const s of sockets) s.close(); });

  const settings = await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
  if (settings.status !== 200) throw new Error(`phone access ${settings.status}`);
  const phoneOrigin = `http://${PHONE_HOST}:${port}`;
  const pair = async () => {
    const p = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Probe Node', trustedPrivateHttpAcknowledged: true });
    if (p.status !== 201) throw new Error(`pairing ${p.status}`);
    return p.body.mobileUrl;
  };

  // A forward proxy that leads the phone's address to the node on loopback (WebKit has no host resolver rule).
  proxy = http.createServer((request, response) => {
    const url = new URL(request.url);
    const upstream = http.request({ host: url.hostname === PHONE_HOST ? '127.0.0.1' : url.hostname, port: url.port || 80, method: request.method, path: url.pathname + url.search, headers: request.headers }, (u) => { response.writeHead(u.statusCode, u.headers); u.pipe(response); });
    upstream.on('error', () => { response.destroy(); });
    request.pipe(upstream);
  });
  proxy.on('connect', (request, client, head) => {
    const [host, targetPort] = request.url.split(':');
    const server = net.connect(Number(targetPort), host === PHONE_HOST ? '127.0.0.1' : host, () => { client.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (head.length) server.write(head); server.pipe(client); client.pipe(server); });
    server.on('error', () => client.destroy()); client.on('error', () => server.destroy());
  });
  proxy.on('upgrade', (request, client, head) => {
    const url = new URL(request.url);
    const server = net.connect(Number(url.port || 80), url.hostname === PHONE_HOST ? '127.0.0.1' : url.hostname, () => {
      server.write(`${request.method} ${url.pathname}${url.search} HTTP/1.1\r\n${Object.entries(request.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`);
      if (head.length) server.write(head); server.pipe(client); client.pipe(server);
    });
    server.on('error', () => client.destroy()); client.on('error', () => server.destroy());
  });
  const proxyPort = 47104;
  await new Promise((r) => proxy.listen(proxyPort, '127.0.0.1', r));
  closers.push(async () => { proxy.close(); proxy.closeAllConnections(); });

  const script = readFileSync(new URL('page.js', import.meta.url), 'utf8');
  results.rounds = [];
  const udid = arg('udid');
  const shot = (name) => new Promise((resolve) => spawn('xcrun', ['simctl', 'io', udid, 'screenshot', path.join(out, `${name}.png`)], { stdio: 'ignore' }).on('close', resolve));
  const control = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const round = Number(url.searchParams.get('round')); const gesture = url.searchParams.get('gesture');
    if (url.pathname === '/page.js') { response.end(script.replace('__CONFIG__', () => JSON.stringify({ gesture, round, run: runs[round] }))); return; }
    if (url.pathname === '/pair') { response.end(await pair()); return; }
    if (url.pathname === '/go') {
      const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace(/^http/, 'ws')}/ws/agent/${runs[round]}`));
      sockets.push(socket);
      socket.onopen = () => setTimeout(() => socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: runs[round], content: `ASK-${gesture === 'still' ? 'SHORT' : 'FULL'}` } })), 300);
      response.end('ok'); return;
    }
    if (url.pathname === '/shot') { response.end('ok'); await shot(`${round}-${gesture}-${url.searchParams.get('at')}`); return; }
    let body = ''; for await (const chunk of request) body += chunk;
    await shot(`${round}-${gesture}-end`);
    results.rounds.push(JSON.parse(body)); response.end('ok');
  });
  await new Promise((r) => control.listen(47103, '127.0.0.1', r));
  closers.push(async () => { control.close(); control.closeAllConnections(); });
  results.testExit = await new Promise((resolve) => {
    const testLog = createWriteStream(path.join(out, 'xcodebuild.log'));
    const test = spawn('xcodebuild', ['test', '-project', path.join(arg('project'), 'Phone1002.xcodeproj'), '-scheme', 'Phone', '-destination', `id=${arg('udid')}`, '-derivedDataPath', path.join(arg('project'), 'dd'), '-resultBundlePath', path.join(out, `ios-${Date.now()}.xcresult`)], { stdio: ['ignore', 'pipe', 'pipe'] });
    test.stdout.pipe(testLog); test.stderr.pipe(testLog); test.on('close', resolve);
  });
} catch (error) {
  results.errors.push(redact(error.stack ?? error.message));
} finally {
  for (const close of closers.reverse()) await close().catch(() => undefined);
  rmSync(root, { recursive: true, force: true });
  results.cleanup = { rootRemoved: !existsSync(root) };
  results.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, `${only}-result.json`), `${redact(JSON.stringify(results, null, 2))}\n`);
  console.log(results.testExit, results.rounds?.length, results.errors);
}
