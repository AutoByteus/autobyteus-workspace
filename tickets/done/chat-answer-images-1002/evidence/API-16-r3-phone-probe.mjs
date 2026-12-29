// Round 3 (API-16 recheck, AC-014): built from the round 2 probe. Only API-16 changed; API-06 runs as before.
// API/E2E temporary probe for chat-answer-images-1002 (cases API-06, API-07, API-08).
// A test-owned node built from the worktree, a scripted OpenAI-compatible model on loopback, a paired phone page in
// Chromium (Google Chrome) and WebKit. The base phone page, when asked for, is served to the browser from the base
// build by request interception; the node and its data are the same.
// Round 2 adds: API-07 samples every frame; API-14 (file preview), API-16 (a real touch on text being written), API-17
// (older page with pictures).
// Usage: node phone-probe.mjs --worktree=<dir> --out=<dir> --case=<API-06|API-07|API-08> [--base-public=<dir>]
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
const only = arg('case');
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

const LIVE_PIECES = ['Here is what I found so far. ', ...Array.from({ length: 30 }, (_, i) => `point ${i + 1} holds. `), `\n\n![live](${big[0]})\n\n`, ...Array.from({ length: 6 }, (_, i) => `after ${i + 1}. `), '\n\nEND-LIVE'];
const POINTS = Array.from({ length: 60 }, (_, i) => `point ${i + 1} holds. `);
const WRITTEN = {
  LATEST: ['Here is what I found.\n\n', `${Array.from({ length: 16 }, (_, i) => `early line ${i + 1} of this text, long enough to wrap on a phone screen.`).join('\n\n')}\n\n`, ...POINTS, `\n\n![live](${big[0]})\n\n`, 'after. ', '\n\nEND-LIVE'],
  ABOVE: ['Here is what I found.\n\n', `![live](${big[0]})\n\n`, `${Array.from({ length: 30 }, (_, i) => `early line ${i + 1} of this text, long enough to wrap on a phone screen.`).join('\n\n')}\n\n`, ...POINTS, '\n\nEND-LIVE'],
};
const ROUNDS = ['restLatest', 'swipeLatest', 'cancelLatest', 'noneLatest', 'restAbove', 'swipeAbove', 'cancelAbove'];
const TURNS = 60;
const turnAnswer = (n) => (n === 2
  ? `Old charts:\n\n![o1](${big[0]})\n\n![o2](${big[1]})\n\n![o3](${big[2]})\n\n${lines('old-analysis', 30)}\n\nEND-TURN-2.`
  : `answer ${n}.\n\nEND-TURN-${n}.`);
// ---- the scripted model ------------------------------------------------------------------------------------------------
const lines = (tag, n) => Array.from({ length: n }, (_, i) => `${tag} line ${i + 1} of this text, long enough to wrap on a phone screen.`).join('\n\n');
const answers = {
  EARLIER: { content: `${lines('earlier', 14)}\n\nEND-EARLIER` },
  THINKSHORT: { reasoning: lines('reasoning', 30), content: 'I checked the two settings and both are right.\n\nEND-THINKSHORT' },
  THINKLONG: { reasoning: lines('deep', 30), content: `${lines('reply', 25)}\n\nEND-THINKLONG` },
  PICSABOVE: { content: `The three charts:\n\n![c1](${big[0]})\n\n![c2](${big[1]})\n\n![c3](${big[2]})\n\n${lines('analysis', 30)}\n\nEND-PICSABOVE` },
  NOTES: { content: `I wrote it up: [the notes](notes.md)\n\nEND-NOTES` },
  FORMATS: { content: `Five formats:\n\n![png](${formats.png})\n\n![jpg](${formats.jpg})\n\n![gif](${formats.gif})\n\n![webp](${formats.webp})\n\n![svg](${formats.svg})\n\nEND-FORMATS` },
};
const model = http.createServer(async (request, response) => {
  let body = ''; for await (const c of request) body += c;
  if (request.url.endsWith('/models')) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ object: 'list', data: [{ id: 'api-1002', object: 'model' }] })); return; }
  const messages = JSON.parse(body || '{}').messages ?? [];
  const user = [...messages].reverse().find((m) => m.role === 'user');
  const text = typeof user?.content === 'string' ? user.content : JSON.stringify(user?.content ?? '');
  const tag = Object.keys(answers).find((k) => text.includes(`ASK-${k}`));
  const turn = /ASK-TURN-(\d+)/.exec(text);
  const answer = turn ? { content: turnAnswer(Number(turn[1])) } : /ASK-WRITE-(LATEST|ABOVE)/.test(text) ? { pieces: WRITTEN[/ASK-WRITE-(LATEST|ABOVE)/.exec(text)[1]] } : answers[tag] ?? { content: 'ok' };
  const send = (choices, usage) => response.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: 'api-1002', choices, ...(usage ? { usage } : {}) })}\n\n`);
  response.setHeader('content-type', 'text/event-stream');
  if (answer.reasoning) send([{ index: 0, delta: { role: 'assistant', reasoning_content: answer.reasoning }, finish_reason: null }]);
  if (answer.pieces) for (const piece of answer.pieces) { send([{ index: 0, delta: { role: 'assistant', content: piece }, finish_reason: null }]); await sleep(120); }
  else send([{ index: 0, delta: { role: 'assistant', content: answer.content }, finish_reason: null }]);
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
  if (only === 'API-06') {
    for (const tag of ['THINKSHORT', 'THINKLONG']) { runs[tag] = await newRun(); await say(runs[tag], 'EARLIER'); await say(runs[tag], tag); }
  } else if (only === 'API-16') {
    // one run first, so that the phone has a list at all; each round then creates its own newest run
    runs.FIRST = await newRun(); await say(runs.FIRST, 'EARLIER');
  } else if (only === 'API-17') {
    runs.LONG = await newRun();
    const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace(/^http/, 'ws')}/ws/agent/${runs.LONG}`));
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    await sleep(300);
    for (let n = 1; n <= TURNS; n += 1) {
      socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: runs.LONG, content: `ASK-TURN-${n}` } }));
      await waitFor(`turn ${n}`, async () => (await projection(runs.LONG)).includes(`END-TURN-${n}.`), 60_000);
      await sleep(150);
    }
    socket.close();
  } else if (only === 'API-14') {
    await fs.mkdir(path.join(workspace, 'img'), { recursive: true });
    await fs.copyFile(big[0], path.join(workspace, 'img', 'chart.png'));
    await fs.copyFile(formats.svg, path.join(workspace, 'img', 'diagram.svg'));
    await fs.writeFile(path.join(workspace, 'notes.md'), '# Notes\n\n![chart](img/chart.png)\n\n![gone](img/none.png)\n\n![diagram](img/diagram.svg)\n\nEND-DOCUMENT\n');
    runs.NOTES = await newRun(); await say(runs.NOTES, 'NOTES');
  } else {
    const tag = only === 'API-07' ? 'PICSABOVE' : 'FORMATS';
    runs[tag] = await newRun(); await say(runs[tag], 'EARLIER'); await say(runs[tag], tag);
    runs.OTHER = await newRun(); await say(runs.OTHER, 'EARLIER');
  }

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
  const proxyPort = await freePort();
  await new Promise((r) => proxy.listen(proxyPort, '127.0.0.1', r));
  closers.push(async () => { proxy.close(); proxy.closeAllConnections(); });

  const types = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

  const openPhone = async (engine, variant) => {
    const launch = { headless: true, proxy: { server: `http://127.0.0.1:${proxyPort}`, bypass: '' } };
    const browser = engine === 'chromium'
      ? await pw.chromium.launch({ ...launch, channel: 'chrome', args: ['--use-mock-keychain', '--password-store=basic'] })
      : await pw.webkit.launch(launch);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: !(only === 'API-17' && engine === 'webkit'), /* mouse.wheel needs it in WebKit */ hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
    const entry = { bundleRequests: [], requests: [], consoleErrors: [], pageErrors: [], refused: [] };
    context.on('response', (r) => { if (r.status() >= 400) entry.refused.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).host === `${PHONE_HOST}:${port}` ? '' : new URL(r.url()).host}${new URL(r.url()).pathname}`); });
    context.on('requestfailed', (r) => entry.refused.push(`failed ${new URL(r.url()).pathname} ${r.failure()?.errorText ?? ''}`));
    if (variant === 'base') {
      await context.route((url) => url.pathname === '/mobile' || url.pathname.startsWith('/mobile/'), (route) => {
        const relative = new URL(route.request().url()).pathname.replace(/^\/mobile\/?/, '') || 'index.html';
        let file = path.join(basePublic, relative);
        if (!existsSync(file) || !statSync(file).isFile()) file = path.join(basePublic, 'index.html');
        entry.bundleRequests.push(relative);
        return route.fulfill({ status: 200, contentType: types[path.extname(file)] ?? 'application/octet-stream', body: readFileSync(file) });
      });
    }
    const page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error') { const at = m.location()?.url ?? ''; entry.consoleErrors.push(redact(`${m.text()}${at ? ` [at ${new URL(at).pathname}]` : ''}`)); } });
    page.on('pageerror', (e) => entry.pageErrors.push(redact(e.message)));
    context.on('response', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/rest/node-files/')) entry.requests.push({ at: Date.now(), path: u.pathname, file: path.basename(u.searchParams.get('path') ?? ''), status: r.status(), keyInHeader: /^Bearer mra_/.test(r.request().headers().authorization ?? ''), keyInUrl: /mra_|[?&](token|access_token|key)=/i.test(r.url()) }); });
    await page.goto(await pair(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
    await page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
    const conv = page.locator('[data-testid="mobile-run-conversation"]');
    const openRun = async (runId) => {
      const row = page.locator(`[data-testid="mobile-run-row-agent:${runId}"] [data-testid="mobile-run-open"]`);
      await row.waitFor({ timeout: 30_000 });
      await row.click();
      await conv.locator('[data-testid="agent-conversation-feed"]').waitFor({ timeout: 30_000 });
    };
    const toList = async () => {
      for (let i = 0; i < 4 && !(await page.locator('[data-testid="mobile-run-tree"]:visible').count()); i += 1) {
        const back = page.locator('[data-testid="mobile-run-back"]:visible, [data-testid="mobile-screen-back"]:visible').first();
        if (await back.count()) await back.click(); else await page.goBack();
        await sleep(500);
      }
      await page.locator('[data-testid="mobile-run-tree"]:visible').waitFor({ timeout: 20_000 });
    };
    const shot = (name) => page.screenshot({ path: path.join(out, `${only}-${name}.png`) });
    return { browser, context, page, conv, openRun, toList, shot, entry };
  };

  const feedState = (conv) => conv.evaluate((el) => {
    const feed = el.querySelector('[data-testid="agent-conversation-feed"]');
    return { scrollTop: Math.round(feed.scrollTop), fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight), scrollHeight: feed.scrollHeight, clientHeight: feed.clientHeight, anchorSupported: CSS.supports('overflow-anchor', 'auto') };
  });

  const engines = only === 'API-16' ? [['chromium', 'head']] : only === 'API-06' ? [['chromium', 'head'], ...(basePublic ? [['chromium', 'base']] : []), ['webkit', 'head'], ...(basePublic ? [['webkit', 'base']] : [])] : [['chromium', 'head'], ['webkit', 'head']];
  for (const [engine, variant] of engines) {
    const key = `${engine}-${variant}`;
    const record = (results.engines[key] = {});
    let phone = null;
    try {
      phone = await openPhone(engine, variant);
      const { page, conv, openRun, toList, shot, entry } = phone;
      record.version = phone.browser.version();

      if (only === 'API-06') {
        for (const tag of ['THINKSHORT', 'THINKLONG']) {
          await toList();
          await openRun(runs[tag]);
          await conv.getByText(`END-${tag}`).waitFor({ timeout: 30_000 });
          await sleep(1500);
          const toggle = conv.locator('.think-toggle-button').last();
          const headerTop = () => toggle.evaluate((b) => Math.round(b.getBoundingClientRect().top));
          const opened = await feedState(conv);
          // THINKSHORT: the header is on screen at the latest message. THINKLONG: the reader scrolls up to the header first.
          let visibleWithoutScrolling = await toggle.evaluate((b) => { const f = b.closest('[data-testid="agent-conversation-feed"]').getBoundingClientRect(); const r = b.getBoundingClientRect(); return r.top >= f.top && r.bottom <= f.bottom; });
          if (!visibleWithoutScrolling) { await toggle.evaluate((b) => b.scrollIntoView({ block: 'center' })); await sleep(600); }
          const before = { headerTop: await headerTop(), ...(await feedState(conv)) };
          await shot(`${key}-${tag}-1-before`);
          await toggle.tap();
          await sleep(1200);
          const after = { headerTop: await headerTop(), ...(await feedState(conv)) };
          const firstLine = await conv.evaluate((el) => { const p = [...el.querySelectorAll('.think-content p')].find((x) => x.textContent.includes('line 1 of')); const f = el.querySelector('[data-testid="agent-conversation-feed"]').getBoundingClientRect(); if (!p) return null; const r = p.getBoundingClientRect(); return { top: Math.round(r.top), onScreen: r.bottom > f.top && r.top < f.bottom }; });
          await shot(`${key}-${tag}-2-after-tap`);
          record[tag] = { atOpen: opened, headerVisibleWithoutScrolling: visibleWithoutScrolling, before, after, headerMovedBy: after.headerTop - before.headerTop, firstReasoningLine: firstLine };
        }
      }

      if (only === 'API-07') {
        const delayed = [];
        await phone.context.route('**/rest/node-files/content**', async (route) => { delayed.push(Date.now()); await sleep(1500); await route.continue(); });
        await openRun(runs.PICSABOVE);
        await conv.getByText('END-PICSABOVE').waitFor({ timeout: 30_000 });
        await sleep(400);
        const widths = () => conv.evaluate((el) => [...el.querySelectorAll('.markdown-body img')].map((i) => i.naturalWidth));
        record.atLatestBeforePictures = { ...(await feedState(conv)), widths: await widths() };
        // The reader scrolls up 600 px into the text below the pictures, before any picture has arrived.
        await conv.evaluate((el) => { el.querySelector('[data-testid="agent-conversation-feed"]').scrollTop -= 600; });
        await sleep(300);
        // The line in the middle of the screen: what the reader is reading.
        const readLine = await conv.evaluate((el) => { const f = el.querySelector('[data-testid="agent-conversation-feed"]').getBoundingClientRect(); const mid = f.top + f.height / 2; const p = [...el.querySelectorAll('.markdown-body p')].find((x) => x.textContent.startsWith('analysis line') && x.getBoundingClientRect().top >= mid - 40); globalThis.readLine1002 = p; return p.textContent.slice(0, 18); });
        const at = () => conv.evaluate(() => Math.round(globalThis.readLine1002.getBoundingClientRect().top));
        const before = { line: readLine, top: await at(), widths: await widths(), ...(await feedState(conv)) };
        await shot(`${key}-1-reading-before-pictures`);
        await conv.evaluate(() => { globalThis.tops = []; const f = () => { globalThis.tops.push(globalThis.readLine1002.getBoundingClientRect().top); if (globalThis.tops.length < 4000 && !globalThis.stopTops) requestAnimationFrame(f); }; requestAnimationFrame(f); });
        const samples = [];
        await waitFor('the three pictures', async () => { samples.push({ top: await at(), shown: (await widths()).filter((w) => w === 900).length }); return samples.at(-1).shown === 3; }, 30_000);
        await sleep(700);
        const after = { line: readLine, top: await at(), widths: await widths(), ...(await feedState(conv)) };
        await shot(`${key}-2-reading-after-pictures`);
        const tops = [...new Map(samples.map((s) => [s.shown, s.top])).entries()].map(([shown, top]) => ({ shown, top }));
        const everyFrame = await conv.evaluate(() => { globalThis.stopTops = true; const t = globalThis.tops; return { frames: t.length, farthestFromStart: Math.max(...t.map((v) => Math.abs(v - t[0]))) }; });
        record.everyFrame = everyFrame;
        record.readerAbovePictures = { before, after, movedBy: after.top - before.top, topByPicturesShown: tops, delayedResponses: delayed.length };
        await phone.context.unroute('**/rest/node-files/content**');
      }

      if (only === 'API-08') {
        await phone.context.route('**/rest/node-files/content**', async (route) => { await sleep(1500); await route.continue().catch(() => undefined); });
        const state = () => conv.evaluate((el) => [...el.querySelectorAll('.markdown-body img')].map((i) => ({ alt: i.alt, width: i.naturalWidth, height: i.naturalHeight, scheme: (i.getAttribute('src') ?? '').split(':')[0] || null, error: i.dataset.markdownImageError ?? null })));
        await openRun(runs.FORMATS);
        await conv.getByText('END-FORMATS').waitFor({ timeout: 30_000 });
        await waitFor('the first picture', async () => (await state()).some((i) => i.width === 320), 20_000);
        record.whenLeft = await state();
        await toList();
        await sleep(300);
        await openRun(runs.OTHER);
        await conv.getByText('END-EARLIER').waitFor({ timeout: 30_000 });
        await sleep(2500);
        const afterLeaving = entry.requests.length;
        await sleep(4000);
        record.readsWhileAway = entry.requests.length - afterLeaving;
        record.requestsBeforeReturn = entry.requests.map((r) => r.file);
        await toList();
        await openRun(runs.FORMATS);
        await conv.getByText('END-FORMATS').waitFor({ timeout: 30_000 });
        await waitFor('all five pictures', async () => (await state()).filter((i) => i.width === 320 && i.height === 200).length === 5, 30_000).catch((e) => { record.waitError = e.message; });
        await sleep(500);
        record.afterReturn = await state();
        record.atLatest = await feedState(conv);
        await shot(`${key}-after-return`);
        await phone.context.unroute('**/rest/node-files/content**');
      }

      if (only === 'API-16') {
        for (const name of ROUNDS) {
          const place = name.endsWith('Above') ? 'ABOVE' : 'LATEST';
          const gesture = name.replace(/(Latest|Above)$/, '');
          let release; const held = new Promise((r) => { release = r; });
          await phone.context.unroute('**/rest/node-files/content**');
          await phone.context.route('**/rest/node-files/content**', async (route) => { await held; await route.continue().catch(() => undefined); });
          runs[name] = await newRun(); await say(runs[name], 'EARLIER');
          await page.reload({ waitUntil: 'domcontentloaded' });
          await sleep(2500);
          await toList();
          await openRun(runs[name]);
          await conv.getByText('END-EARLIER').waitFor({ timeout: 30_000 });
          await sleep(800);
          // Listens at the feed only, and holds the touched element weakly.
          await conv.evaluate((el) => { const feed = el.querySelector('[data-testid="agent-conversation-feed"]'); globalThis.said = []; globalThis.touched = [];
            if (!feed.dataset.listening) { feed.dataset.listening = '1';
              feed.addEventListener('touchstart', (e) => { globalThis.said.push('touchstart'); globalThis.touched.push(new WeakRef(e.target)); }, { passive: true });
              for (const end of ['touchend', 'touchcancel']) feed.addEventListener(end, () => globalThis.said.push(end), { passive: true }); } });
          const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace(/^http/, 'ws')}/ws/agent/${runs[name]}`));
          await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
          await sleep(300);
          socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: runs[name], content: `ASK-WRITE-${place}` } }));
          await conv.getByText(/point 5 holds/).waitFor({ timeout: 30_000 });
          const cdp = await phone.context.newCDPSession(page);
          const feed = conv.locator('[data-testid="agent-conversation-feed"]');
          const box = await feed.boundingBox();
          const x = Math.round(box.x + 60); const y = Math.round(box.y + box.height * 0.5);
          const place_ = () => feed.evaluate((f) => ({ fromBottom: Math.round(f.scrollHeight - f.scrollTop - f.clientHeight), scrollTop: Math.round(f.scrollTop) }));
          const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
          const rest = async (end = 'touchEnd') => { await send('touchStart', [{ x, y }]); await sleep(450); await send(end, []); };
          const swipe = async (dy) => { await send('touchStart', [{ x, y }]); for (let i = 1; i <= 10; i += 1) { await send('touchMove', [{ x, y: Math.round(y + (dy * i) / 10) }]); await sleep(25); } await sleep(350); await send('touchEnd', []); };
          const touchedText = await feed.evaluate((f, [px, py]) => (document.elementFromPoint(px, py)?.textContent ?? '').slice(0, 30), [x, y]);
          const atTouch = await place_();
          if (gesture !== 'none') {
            // Scrolled away first: the finger moves down, which scrolls toward earlier messages.
            if (place === 'ABOVE' && gesture !== 'swipe') { await swipe(260); await sleep(700); }
            if (gesture === 'rest') await rest();
            if (gesture === 'cancel') await rest('touchCancel');
            if (gesture === 'swipe') await swipe(place === 'ABOVE' ? 260 : -90);
          }
          await sleep(400);
          const afterTouch = await place_();
          await conv.getByText('END-LIVE').waitFor({ timeout: 60_000 });
          socket.close();
          await sleep(800);
          const picture = () => feed.evaluate((f) => { const i = f.querySelector('img[alt="live"]'); const r = i.getBoundingClientRect(); const fr = f.getBoundingClientRect(); return { naturalWidth: i.naturalWidth, height: Math.round(r.height), stands: r.bottom <= fr.top ? 'above the view' : r.top >= fr.bottom ? 'below the view' : 'on the screen', fromBottom: Math.round(f.scrollHeight - f.scrollTop - f.clientHeight) }; });
          const before = await picture();
          const line = await feed.evaluate((f) => { const top = f.getBoundingClientRect().top; const p = [...f.querySelectorAll('.markdown-body p')].find((q) => q.getBoundingClientRect().top > top + 40); globalThis.readLine1002 = p; globalThis.tops = []; globalThis.stopTops = false;
            const frame = () => { globalThis.tops.push(p.getBoundingClientRect().top); if (!globalThis.stopTops) requestAnimationFrame(frame); }; requestAnimationFrame(frame); return p.textContent.slice(0, 18); });
          const released = Date.now();
          release();
          let shownAfterMs = null;
          await waitFor('the picture', async () => (await picture()).naturalWidth === 900, 6_000).then(() => { shownAfterMs = Date.now() - released; }, () => undefined);
          await sleep(800);
          const lineMoved = await conv.evaluate(() => { globalThis.stopTops = true; const t = globalThis.tops; return Math.max(...t.map((v) => Math.abs(v - t[0]))); });
          record[name] = { touchedText, atTouch, afterTouch, feedHeard: await conv.evaluate(() => globalThis.said), touchedStillOnPage: await conv.evaluate(() => globalThis.touched.map((w) => Boolean(w.deref()?.isConnected))), before, shownAfterMs, after: await picture(), readerLine: line, lineMoved };
          await shot(`${key}-${name}`);
        }
      }

      if (only === 'API-17') {
        let release; const held = new Promise((r) => { release = r; });
        await phone.context.route('**/rest/node-files/content**', async (route) => { await held; await sleep(300); await route.continue().catch(() => undefined); });
        await openRun(runs.LONG);
        await conv.getByText(`END-TURN-${TURNS}.`).waitFor({ timeout: 30_000 });
        await sleep(1000);
        const has = () => conv.evaluate((el) => el.textContent.includes('old-analysis line 14 '));
        record.olderPageShownAtOpen = await has();
        const feed = conv.locator('[data-testid="agent-conversation-feed"]');
        const box = await feed.boundingBox();
        let wheels = 0;
        for (; wheels < 60 && !(await has()); wheels += 1) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, -2_500); await sleep(400); }
        record.wheelsToLoadTheOlderPage = wheels;
        await sleep(1500);
        await conv.evaluate((el) => { const line = [...el.querySelectorAll('.markdown-body p')].find((x) => x.textContent.startsWith('old-analysis line 14 ')); line.scrollIntoView({ block: 'center' }); globalThis.readLine1002 = line; });
        await sleep(800);
        const where = () => conv.evaluate((el) => { const f = el.querySelector('[data-testid="agent-conversation-feed"]'); const fr = f.getBoundingClientRect(); const imgs = [...el.querySelectorAll('.markdown-body img')].filter((i) => /^o\d$/.test(i.alt));
          return { lineTop: Math.round(globalThis.readLine1002.getBoundingClientRect().top), lineStillOnPage: globalThis.readLine1002.isConnected, pictureBottomsAboveView: imgs.map((i) => i.getBoundingClientRect().bottom <= fr.top), widths: imgs.map((i) => i.naturalWidth), scrollTop: Math.round(f.scrollTop) }; });
        record.before = await where();
        await shot(`${key}-1-reading-before-pictures`);
        await conv.evaluate(() => { globalThis.tops = []; const f = () => { globalThis.tops.push(globalThis.readLine1002.getBoundingClientRect().top); if (globalThis.tops.length < 4000 && !globalThis.stopTops) requestAnimationFrame(f); }; requestAnimationFrame(f); });
        release();
        await waitFor('the three older pictures', async () => (await where()).widths.filter((w) => w === 900).length === 3, 30_000).catch((e) => { record.waitError = e.message; });
        await sleep(1200);
        record.everyFrame = await conv.evaluate(() => { globalThis.stopTops = true; const t = globalThis.tops; return { frames: t.length, farthestFromStart: Math.max(...t.map((v) => Math.abs(v - t[0]))) }; });
        record.after = await where();
        await shot(`${key}-2-reading-after-pictures`);
        await phone.context.unroute('**/rest/node-files/content**');
      }

      if (only === 'API-14') {
        await openRun(runs.NOTES);
        await conv.getByText('END-NOTES').waitFor({ timeout: 30_000 });
        await sleep(600);
        const reads = [];
        page.on('response', (r) => { const u = new URL(r.url()); if (/content/.test(u.pathname) && /img\//.test(decodeURIComponent(u.search))) reads.push({ route: u.pathname.replace(/[0-9a-f-]{8,}[^/]*/gi, ':id'), file: path.basename(decodeURIComponent(u.searchParams.get('path') ?? '')), status: r.status(), keyInHeader: /^Bearer mra_/.test(r.request().headers().authorization ?? '') }); });
        await phone.context.route((u) => /content/.test(u.pathname) && /chart\.png/.test(decodeURIComponent(u.search)), async (route) => { await sleep(2500); await route.continue().catch(() => undefined); });
        await conv.getByRole('link', { name: 'the notes' }).click();
        const viewer = page.locator('[data-testid="mobile-file-viewer"]');
        await viewer.getByText('END-DOCUMENT').waitFor({ timeout: 30_000 });
        const state = () => viewer.evaluate((el) => [...el.querySelectorAll('img')].map((i) => ({ alt: i.alt, width: i.naturalWidth, height: i.naturalHeight, scheme: (i.getAttribute('src') ?? '').split(':')[0] || null, error: i.dataset.markdownImageError ?? null })));
        await sleep(500);
        record.whileTheLargeOneLoads = await state();
        await shot(`${key}-1-loading`);
        await waitFor('both pictures', async () => (await state()).filter((i) => i.width > 0).length === 2, 30_000).catch((e) => { record.waitError = e.message; });
        await sleep(600);
        record.loaded = await state();
        record.reads = reads;
        await shot(`${key}-2-loaded`);
      }

      record.requests = entry.requests.map(({ at, ...r }) => r);
      record.consoleErrors = entry.consoleErrors;
      record.pageErrors = entry.pageErrors;
      if (variant === 'base') record.baseBundleRequests = entry.bundleRequests.length;
      record.refused = entry.refused;
    } catch (error) {
      record.error = redact(error.stack ?? error.message);
      if (phone) { record.refused = phone.entry.refused; record.consoleErrors = phone.entry.consoleErrors; record.pageErrors = phone.entry.pageErrors; }
      if (phone) await phone.shot(`${key}-error`).catch(() => undefined);
    } finally {
      await phone?.browser.close().catch(() => undefined);
    }
  }
} catch (error) {
  results.errors.push(redact(error.stack ?? error.message));
} finally {
  for (const close of closers.reverse()) await close().catch(() => undefined);
  rmSync(root, { recursive: true, force: true });
  results.cleanup = { rootRemoved: !existsSync(root) };
  results.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, `${only}-result.json`), `${redact(JSON.stringify(results, null, 2))}\n`);
  console.log(redact(JSON.stringify(results, null, 1)));
}
