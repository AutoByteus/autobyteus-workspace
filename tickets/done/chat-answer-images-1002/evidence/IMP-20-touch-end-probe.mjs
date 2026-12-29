// IMP-20 (AC-014, not a durable test): the phone page in Chromium. A finger rests on or swipes over the answer the agent is
// writing and lifts, or the system takes the touch over; then a picture arrives: at the latest message, or above a reader
// who left it. No other touch follows. The node, model and phone are those of API-06-17-r2-phone-probe.mjs.
// Usage: node IMP-20-touch-end-probe.mjs --worktree=<dir> --out=<existing dir>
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
const only = 'IMP-20';
const webDir = path.join(worktree, 'autobyteus-web');
const serverDir = path.join(worktree, 'autobyteus-server-ts');
const require = createRequire(path.join(webDir, 'package.json'));
const pw = require('playwright-core');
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

const results = { probe: "touch-end", case: only, startedAt: new Date().toISOString(), errors: [] };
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

// ---- the scripted model ------------------------------------------------------------------------------------------------
const lines = (tag, n) => Array.from({ length: n }, (_, i) => `${tag} line ${i + 1} of this text, long enough to wrap on a phone screen.`).join('\n\n');
const points = Array.from({ length: 45 }, (_, i) => `point ${i + 1} holds. `);
const answers = {
  EARLIER: { content: `${lines('earlier', 14)}\n\nEND-EARLIER` },
  LATEST: { pieces: [`Here is what I found.\n\n${lines('early', 16)}\n\n`, ...points, `\n\n![live](${big[0]})\n\n`, ...points.slice(0, 6), '\n\nEND-LATEST'] },
  ABOVE: { pieces: [`Here is what I found.\n\n![live](${big[0]})\n\n${lines('early', 24)}\n\n`, ...points, '\n\nEND-ABOVE'] },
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

  const openPhone = async (engine) => {
    const launch = { headless: true, proxy: { server: `http://127.0.0.1:${proxyPort}`, bypass: '' } };
    const browser = engine === 'chromium'
      ? await pw.chromium.launch({ ...launch, channel: 'chrome', args: ['--use-mock-keychain', '--password-store=basic'] })
      : await pw.webkit.launch(launch);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
    const entry = { bundleRequests: [], requests: [], consoleErrors: [], pageErrors: [], refused: [] };
    context.on('response', (r) => { if (r.status() >= 400) entry.refused.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).host === `${PHONE_HOST}:${port}` ? '' : new URL(r.url()).host}${new URL(r.url()).pathname}`); });
    context.on('requestfailed', (r) => entry.refused.push(`failed ${new URL(r.url()).pathname} ${r.failure()?.errorText ?? ''}`));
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

  await say(await newRun(), 'EARLIER'); // a phone shows its list once there is a run
  const phone = await openPhone('chromium');
  const { page, conv, openRun, toList, shot, entry } = phone;
  closers.push(async () => { await phone.browser.close(); });
  results.version = phone.browser.version();
  results.rounds = [];
  const cdp = await phone.context.newCDPSession(page);
  const finger = (type, point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  let release;
  await phone.context.route('**/rest/node-files/content**', async (route) => { await release.wait; await route.continue().catch(() => undefined); });

  for (const place of ['LATEST', 'ABOVE']) for (const gesture of ['rest', 'swipe']) for (const end of ['touchEnd', 'touchCancel']) {
    const round = { place, gesture, end };
    results.rounds.push(round);
    release = {}; release.wait = new Promise((resolve) => { release.now = resolve; });
    const runId = await newRun();
    await say(runId, 'EARLIER');
    await toList(); await openRun(runId);
    await conv.getByText('END-EARLIER').waitFor({ timeout: 30_000 });
    await sleep(800);
    // Only listens and measures.
    await conv.evaluate((el) => {
      const feed = el.querySelector('[data-testid="agent-conversation-feed"]');
      const heard = globalThis.heard1002 = [];
      const ends = ['touchend', 'touchcancel'];
      for (const name of ends) feed.addEventListener(name, () => heard.push(`feed ${name}`), { passive: true });
      feed.addEventListener('touchstart', (event) => {
        heard.push('feed touchstart');
        for (const name of ends) event.target.addEventListener(name, () => heard.push(`touched text ${name}, on the page: ${event.target.isConnected}`), { once: true });
      }, { passive: true });
    });
    const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace(/^http/, 'ws')}/ws/agent/${runId}`));
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    await sleep(300);
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: runId, content: `ASK-${place}` } }));
    await conv.getByText(/point 4 holds/).waitFor({ timeout: 30_000 });
    const box = await conv.locator('[data-testid="agent-conversation-feed"]').boundingBox();
    const start = { x: Math.round(box.x + 120), y: Math.round(box.y + box.height * 0.45) };
    const touchText = async (moves) => {
      await finger('touchStart', start);
      await sleep(60);
      const step = moves / 10;
      for (let i = 1; moves && i <= 10; i += 1) { await finger('touchMove', { x: start.x, y: Math.round(start.y + step * i) }); await sleep(20); }
      await sleep(moves ? 250 : 450); // the answer grows under the finger
      await finger(end);
    };
    // Above: the person leaves the latest message with a swipe; when the gesture is "rest", a resting touch follows.
    if (place === 'ABOVE') await touchText(260);
    if (place === 'ABOVE' && gesture === 'rest') await sleep(700);
    if (place === 'LATEST' || gesture === 'rest') await touchText(gesture === 'swipe' ? -80 : 0);
    round.heard = await conv.evaluate(() => [...globalThis.heard1002]);
    round.answerFinishedAtLift = await conv.evaluate((el, tag) => el.textContent.includes(`END-${tag}`), place);
    await sleep(900);
    // From here on every frame: where the reader's line stands, and when the picture shows. Text drawn again is the same line.
    round.readersLine = await conv.evaluate((el) => {
      const feed = el.querySelector('[data-testid="agent-conversation-feed"]'); const view = feed.getBoundingClientRect();
      const paragraphs = () => [...feed.querySelectorAll('.markdown-body p')];
      const line = paragraphs().find((p) => p.getBoundingClientRect().top > view.top + 40 && /^early line/.test(p.textContent))?.textContent ?? null;
      const m = globalThis.frames1002 = { from: performance.now(), shownAfterMs: null, tops: [], stop: false };
      const frame = () => {
        const p = line && paragraphs().find((q) => q.textContent === line);
        if (p) m.tops.push(p.getBoundingClientRect().top);
        const image = feed.querySelector('img[alt="live"]');
        if (m.shownAfterMs === null && image?.naturalWidth) m.shownAfterMs = Math.round(performance.now() - m.from);
        if (!m.stop) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      return line?.slice(0, 16) ?? null;
    });
    const arrive = async () => { await conv.evaluate(() => { globalThis.frames1002.from = performance.now(); }); release.now(); };
    if (place === 'ABOVE') await arrive(); // while the agent writes
    await conv.getByText(`END-${place}`).waitFor({ timeout: 60_000 });
    if (place === 'LATEST') { await sleep(500); await arrive(); } // earlier, a new paragraph can let it in by chance
    socket.close();
    await sleep(3000);
    Object.assign(round, await conv.evaluate((el, tag) => {
      const m = globalThis.frames1002; m.stop = true;
      const feed = el.querySelector('[data-testid="agent-conversation-feed"]'); const view = feed.getBoundingClientRect();
      const image = feed.querySelector('img[alt="live"]'); const r = image.getBoundingClientRect();
      return {
        picture: { naturalWidth: image.naturalWidth, height: Math.round(r.height), stands: r.bottom <= view.top ? 'above the view' : r.top >= view.bottom ? 'below the view' : 'on the screen' },
        shownAfterMs: m.shownAfterMs, fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight),
        ...(tag === 'ABOVE' && { frames: m.tops.length, readersLineMovedAtMost: m.tops.length ? Math.round(Math.max(...m.tops.map((top) => Math.abs(top - m.tops[0]))) * 10) / 10 : null }),
      };
    }, place));
    await shot(`${place}-${gesture}-${end}`);
  }
  results.consoleErrors = entry.consoleErrors; results.pageErrors = entry.pageErrors; results.refused = entry.refused;
} catch (error) {
  results.errors.push(redact(error.stack ?? error.message));
} finally {
  for (const close of closers.reverse()) await close().catch(() => undefined);
  rmSync(root, { recursive: true, force: true });
  results.cleanup = { rootRemoved: !existsSync(root) };
  results.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, `${only}-result.json`), `${redact(JSON.stringify(results, null, 2))}\n`);
  for (const round of results.rounds ?? []) console.log(JSON.stringify(round));
  console.log(JSON.stringify({ errors: results.errors, pageErrors: results.pageErrors, refused: results.refused, cleanup: results.cleanup }));
}
process.exit(results.errors.length ? 1 : 0); // a browser that is still open would keep the process alive
