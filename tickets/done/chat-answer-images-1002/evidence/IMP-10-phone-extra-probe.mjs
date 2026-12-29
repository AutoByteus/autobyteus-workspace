// Temporary probe of IMP-10 (not a durable test): what SR-003-phone-probe.mjs does not measure. Its node, model, proxy and
// phone page are that probe's. In Chromium (Google Chrome) and WebKit:
// - FORMATS: an answer being written names a PNG, JPEG, GIF, WebP and SVG: the height of each <img> right after its src is
//   set, at its arrival and at each redraw; frames in which a shown picture has no height; reads.
// - TWICE: at the latest message, a picture named twice, once as the last thing: the feed's distance from its bottom.
// - VISIBLE: pictures on the screen of a reader who scrolled up: the line above them stays, and they open there.
// - ABOVE: pictures that arrive above the reader, the same picture at two places among them: the line they read, in every
//   frame.
// - FULL: "Show the full message" opened at the latest message (the row's preface is added to the node's frames here).
// Usage: node IMP-10-phone-extra-probe.mjs --worktree=<dir> --out=<existing dir>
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
const only = 'EXTRA';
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
const five = Object.entries(formats).map(([name, file]) => `![${name}](${file})`).join('\n\n');
const answers = {
  EARLIER: { content: `${lines('earlier', 14)}\n\nEND-EARLIER` },
  FORMATS: { grow: 10, content: `Five formats:\n\n${five}\n\n` },
  TWICE: { content: `${lines('analysis', 12)}\n\n![c1](${big[0]})\n\n![c2](${big[1]})\n\nEND-TWICE\n\n![c1again](${big[0]})` },
  ABOVE: { content: `The charts:\n\n![c1](${big[0]})\n\n![c2](${big[1]})\n\n![c1again](${big[0]})\n\n${lines('analysis', 30)}\n\nEND-ABOVE` },
  FULL: { content: 'Done.\n\nEND-FULL' },
};
const model = http.createServer(async (request, response) => {
  let body = ''; for await (const c of request) body += c;
  if (request.url.endsWith('/models')) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ object: 'list', data: [{ id: 'api-1002', object: 'model' }] })); return; }
  const messages = JSON.parse(body || '{}').messages ?? [];
  const user = [...messages].reverse().find((m) => m.role === 'user');
  const text = typeof user?.content === 'string' ? user.content : JSON.stringify(user?.content ?? '');
  const tag = Object.keys(answers).find((k) => text.includes(`ASK-${k}`));
  const answer = answers[tag] ?? { content: 'ok' };
  const send = (choices, usage) => response.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: 'api-1002', choices, ...(usage ? { usage } : {}) })}\n\n`);
  response.setHeader('content-type', 'text/event-stream');
  if (answer.reasoning) send([{ index: 0, delta: { role: 'assistant', reasoning_content: answer.reasoning }, finish_reason: null }]);
  send([{ index: 0, delta: { role: 'assistant', content: answer.content }, finish_reason: null }]);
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
for (const tag of ['TWICE', 'ABOVE', 'FULL']) { runs[tag] = await newRun(); await say(runs[tag], 'EARLIER'); await say(runs[tag], tag); }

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
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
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
    // The height of a picture on the page right after its src is set: null when it is not of its full height.
    await page.addInitScript(() => {
      globalThis.srcSets1002 = [];
      const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      Object.defineProperty(HTMLImageElement.prototype, 'src', { ...own, set(value) { own.set.call(this, value); if (this.isConnected && this.closest('.markdown-body')) globalThis.srcSets1002.push({ alt: this.alt, height: Math.round(this.getBoundingClientRect().height) }); } });
    });
    await page.routeWebSocket(/\/ws\//, (socket) => {
      const node = socket.connectToServer();
      node.onMessage((message) => {
        if (typeof message !== 'string' || !message.includes('ASK-FULL')) { socket.send(message); return; }
        const walk = (value) => { if (Array.isArray(value)) value.forEach(walk); else if (value && typeof value === 'object') { if (typeof value.content === 'string' && value.content.includes('ASK-FULL')) value.preface = Array.from({ length: 40 }, (_, i) => `preface line ${i + 1} of the platform's text for the agent.`).join('\n'); Object.values(value).forEach(walk); } };
        const body = JSON.parse(message); walk(body); socket.send(JSON.stringify(body));
      });
    });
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

  const engines = [['chromium', 'head'], ['webkit', 'head']];
  for (const [engine, variant] of engines) {
    const key = `${engine}-${variant}`;
    const record = (results.engines[key] = {});
    let phone = null;
    try {
      phone = await openPhone(engine, variant);
      const { page, conv, openRun, toList, shot, entry } = phone;
      record.version = phone.browser.version();

      const watchFeed = () => conv.evaluate((el) => { const f = el.querySelector('[data-testid="agent-conversation-feed"]'); const w = globalThis.w1002 = { worst: 0, frames: 0, on: true }; const step = () => { w.frames += 1; w.worst = Math.max(w.worst, Math.round(f.scrollHeight - f.scrollTop - f.clientHeight)); if (w.on) requestAnimationFrame(step); }; requestAnimationFrame(step); });
      const watched = () => conv.evaluate(() => { const w = globalThis.w1002; w.on = false; return { worstFromBottom: w.worst, frames: w.frames }; });
      const follow = (selector, start) => conv.evaluate((el, [wanted, text]) => { const e = [...el.querySelectorAll(wanted)].findLast((x) => x.textContent.trim().startsWith(text)); const top = e.getBoundingClientRect().top; const w = globalThis.l1002 = { worst: 0, frames: 0, on: true }; const step = () => { w.frames += 1; w.worst = Math.max(w.worst, Math.abs(e.getBoundingClientRect().top - top)); if (w.on) requestAnimationFrame(step); }; requestAnimationFrame(step); }, [selector, start]);
      const followed = () => conv.evaluate(() => { const w = globalThis.l1002; w.on = false; return { worstMove: Math.round(w.worst), frames: w.frames }; });
      const heights = () => conv.evaluate((el) => [...el.querySelectorAll('.markdown-body img')].map((i) => ({ alt: i.alt, height: Math.round(i.getBoundingClientRect().height), top: Math.round(i.getBoundingClientRect().top) })));
      const slow = (r) => sleep(1500).then(() => r.continue()).catch(() => undefined);
      const srcSets = () => page.evaluate(() => globalThis.srcSets1002.splice(0));

      const live = await newRun(); await say(live, 'EARLIER');
      await toList(); await openRun(live); await conv.getByText('END-EARLIER').first().waitFor({ timeout: 30_000 }); await sleep(500);
      await srcSets(); const reads = entry.requests.length;
      await conv.evaluate((el) => { const w = globalThis.b1002 = { frames: 0, lost: 0, seen: new Set(), on: true }; const step = () => { w.frames += 1; const shown = new Set([...el.querySelectorAll('.markdown-body img')].filter((i) => i.getBoundingClientRect().height > 100).map((i) => i.alt)); for (const alt of w.seen) if (!shown.has(alt)) w.lost += 1; shown.forEach((alt) => w.seen.add(alt)); if (w.on) requestAnimationFrame(step); }; requestAnimationFrame(step); });
      await say(live, 'FORMATS'); await sleep(500);
      const sets = await srcSets(); const byAlt = {};
      for (const { alt, height } of sets) { const e = (byAlt[alt] ??= { sets: 0, withoutHeight: 0 }); e.sets += 1; if (height < 100) e.withoutHeight += 1; }
      record.formatsWhileWritten = { srcSets: byAlt, ...(await conv.evaluate(() => { const w = globalThis.b1002; w.on = false; return { frames: w.frames, seen: [...w.seen], framesWithAShownPictureGone: w.lost }; })), reads: entry.requests.slice(reads).map((r) => r.file) };
      await shot(`${key}-formats`); await toList();

      await phone.context.route('**/rest/node-files/content**', slow);
      const start = entry.requests.length;
      await openRun(runs.TWICE); await conv.getByText('END-TWICE').waitFor({ timeout: 30_000 }); await sleep(300); await watchFeed();
      const twiceBefore = await heights();
      await waitFor('all three', async () => (await heights()).every((i) => i.height > 100), 30_000); await sleep(400);
      record.namedTwiceAtLatest = { heightsBefore: twiceBefore.map((i) => i.height), ...(await watched()), reads: entry.requests.length - start, srcSets: await srcSets() };
      await shot(`${key}-twice`); await toList();

      await openRun(runs.ABOVE); await conv.getByText('END-ABOVE').waitFor({ timeout: 30_000 });
      await conv.evaluate((el) => { const f = el.querySelector('[data-testid="agent-conversation-feed"]'); const p = [...el.querySelectorAll('.markdown-body p')].find((x) => x.textContent.startsWith('The charts:')); f.scrollTop += p.getBoundingClientRect().top - f.getBoundingClientRect().top - 150; });
      await sleep(100); const visibleBefore = await heights(); await follow('.markdown-body p', 'The charts:');
      await waitFor('all on the screen', async () => (await heights()).every((i) => i.height > 100), 30_000); await sleep(400);
      record.visibleToTheReader = { before: visibleBefore, after: await heights(), lineAbove: await followed() };
      await shot(`${key}-visible`); await toList();

      await openRun(runs.ABOVE); await conv.getByText('END-ABOVE').waitFor({ timeout: 30_000 });
      await conv.evaluate((el) => { const f = el.querySelector('[data-testid="agent-conversation-feed"]'); const p = [...el.querySelectorAll('.markdown-body p')].find((x) => x.textContent.startsWith('analysis line 15 ')); f.scrollTop += p.getBoundingClientRect().top - f.getBoundingClientRect().top - f.clientHeight / 2; });
      await sleep(100); const aboveBefore = await heights(); await follow('.markdown-body p', 'analysis line 15 ');
      await waitFor('all three above', async () => (await heights()).every((i) => i.height > 100), 30_000); await sleep(400);
      record.aboveTheReader = { before: aboveBefore, lineRead: await followed() };
      await shot(`${key}-above`); await toList();
      await phone.context.unroute('**/rest/node-files/content**');

      await openRun(runs.FULL); await conv.getByText('END-FULL').waitFor({ timeout: 30_000 }); await sleep(1000);
      const summary = conv.locator('[data-testid="full-message-toggle"]').last();
      const atOpen = await feedState(conv); await follow('[data-testid="full-message-toggle"]', ''); await summary.tap(); await sleep(1500);
      record.fullMessageAtLatest = { before: atOpen, after: await feedState(conv), textHeight: Math.round((await conv.locator('[data-testid="full-message-text"]').last().boundingBox()).height), toggle: await followed() };
      await shot(`${key}-full`);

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
