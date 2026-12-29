// Temporary probe for API-09 and API-10 (not a durable test). Ran on commit 50e2038980, 2026-12-29.
// API/E2E journey for chat-answer-images-1002 (cases API-09 and API-10).
// The worktree's packaged desktop app as an isolated instance, and a second, test-owned node built from the worktree on
// loopback. The second node is added, connected with its setup code and opened in its own window, as a user does. The
// model is a scripted OpenAI-compatible endpoint on loopback. Nothing of the user's running app or data is used.
// Usage: node desktop-other-node.mjs <worktree> <out dir>
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, rmSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';

const [worktree, out] = process.argv.slice(2);
const web = path.join(worktree, 'autobyteus-web');
const serverDir = path.join(worktree, 'autobyteus-server-ts');
const require = createRequire(path.join(web, 'package.json'));
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const { probeNodeEnvironment, ownerHeaders, redactCredentials } = await import(path.join(web, 'tests/e2e/fixtures/probe-node-access.mjs'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (what, fn, ms = 60_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { if (await fn()) return; } catch (e) { last = e; } await sleep(200); }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
};
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const report = { startedAt: new Date().toISOString(), checks: {}, errors: [] };
const check = (name, ok, detail) => { report.checks[name] = { ok: Boolean(ok), ...(detail === undefined ? {} : { detail }) }; };

const cli = (args) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(web, 'scripts/isolated-app/cli.mjs'), ...args], { cwd: web, stdio: ['ignore', 'pipe', 'inherit'] });
  let stdout = '';
  child.stdout.on('data', (c) => { stdout += c; });
  child.once('error', reject);
  child.once('close', () => { const answer = JSON.parse(stdout); if (answer.ok) resolve(answer.result); else reject(new Error(JSON.stringify(answer.error))); });
});

const noisePng = (width, height) => {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), randomBytes(width * 3)]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
};

const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'api1002-desk-')));
const dataDir = path.join(root, 'node', 'data');
const home = path.join(root, 'node', 'home');
const workspace = path.join(root, 'node', 'workspace');
const pics = path.join(root, 'pictures');
for (const d of [dataDir, home, workspace, pics]) await fs.mkdir(d, { recursive: true });
const files = { png: path.join(pics, 'shot.png'), jpg: path.join(pics, 'photo.jpg'), gif: path.join(pics, 'loop.gif'), webp: path.join(pics, 'chart.webp'), svg: path.join(pics, 'diagram.svg'), spaced: path.join(pics, 'with space 图.png'), uri: path.join(pics, 'uri.png') };
const src = noisePng(320, 200);
for (const key of ['png', 'spaced', 'uri']) await fs.writeFile(files[key], src);
await sharp(src).jpeg().toFile(files.jpg);
await sharp(src).gif().toFile(files.gif);
await sharp(src).webp().toFile(files.webp);
await fs.writeFile(files.svg, '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#4466aa"/><text x="20" y="110" font-size="32" fill="#fff">diagram</text></svg>');
const names = Object.keys(files);
const words = (tag, n) => Array.from({ length: n }, (_, i) => `${tag} ${i + 1}. `).join('');
const lines = (tag, n) => Array.from({ length: n }, (_, i) => `${tag} line ${i + 1} of this text.`).join('\n\n');
const pictureMarkdown = [`![png](${files.png})`, `![jpg](${files.jpg})`, `![gif](${files.gif})`, `![gone](${path.join(pics, 'gone.png')})`,
  `![webp](${files.webp})`, `![svg](${files.svg})`, `![spaced](<${files.spaced}>)`, `![uri](file://${files.uri})`];

const model = http.createServer(async (request, response) => {
  let body = ''; for await (const c of request) body += c;
  if (request.url.endsWith('/models')) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ object: 'list', data: [{ id: 'desk-1002', object: 'model' }] })); return; }
  const parsed = JSON.parse(body || '{}');
  const user = [...(parsed.messages ?? [])].reverse().find((m) => m.role === 'user');
  const text = typeof user?.content === 'string' ? user.content : JSON.stringify(user?.content ?? '');
  const base = { id: 'x', object: 'chat.completion.chunk', created: 1, model: 'desk-1002' };
  if (!parsed.stream) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ ...base, object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: 'Title' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })); return; }
  response.setHeader('content-type', 'text/event-stream');
  const send = (choices, usage) => response.write(`data: ${JSON.stringify({ ...base, choices, ...(usage ? { usage } : {}) })}\n\n`);
  const content = async (parts, gap) => { for (const part of parts) { send([{ index: 0, delta: { role: 'assistant', content: part }, finish_reason: null }]); if (gap) await sleep(gap); } };
  if (text.includes('ASK-PICTURES')) {
    // Each picture, then text written slowly, so the answer keeps growing while pictures are shown.
    await content(['The pictures follow.\n\n'], 100);
    for (const picture of pictureMarkdown) await content([`${picture}\n\n`, ...words('word', 6).match(/[\s\S]{1,12}/g), '\n\n'], 90);
    await content(['That was the last one.'], 0);
  } else if (text.includes('ASK-THINK')) {
    send([{ index: 0, delta: { role: 'assistant', reasoning_content: lines('reasoning', 40) }, finish_reason: null }]);
    await content(['I checked the two settings and both are right.\n\nEND-THINK'], 0);
  } else {
    await content([`${lines('earlier', 30)}\n\nEND-EARLIER`], 0);
  }
  send([{ index: 0, delta: {}, finish_reason: 'stop' }]);
  send([], { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 });
  response.end('data: [DONE]\n\n');
});
await new Promise((r) => model.listen(0, '127.0.0.1', r));

let node = null, instance = null, browser = null, nodePage = null;
try {
  // ---- the other node --------------------------------------------------------------------------------------------------
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
  const log = createWriteStream(path.join(out, 'API-09-node.log'));
  node = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], {
    cwd: serverDir, stdio: ['ignore', 'pipe', 'pipe'],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'test', LOG_LEVEL: 'WARN', AUTOBYTEUS_HTTP_ACCESS_LOG_MODE: 'off', AUTOBYTEUS_SERVER_HOST: baseUrl, ...probeNodeEnvironment() },
  });
  node.stdout.pipe(log); node.stderr.pipe(log);
  await waitFor('the other node', () => fetch(`${baseUrl}/rest/health`).then((r) => r.ok), 120_000);
  const gql = async (query, variables) => {
    const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data;
  };
  await gql('mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){apiKeyConfigured}}', { i: { name: 'Desk 1002', baseUrl: `http://127.0.0.1:${model.address().port}/v1`, apiKey: 'none' } });
  const catalogs = (await gql('query{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  const llm = catalogs.flatMap((c) => c.llmModels).map((m) => m.modelIdentifier).find((id) => id.includes('desk-1002'));
  const config = { runtimeKind: 'autobyteus', llmModelIdentifier: llm };
  const definition = (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}', { i: { name: 'Other Node Agent', role: 'assistant', description: 'probe', instructions: 'Answer.', toolNames: [], defaultLaunchConfig: config } })).createAgentDefinition.id;
  const newRun = async () => (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: definition, workspaceRootPath: workspace, autoExecuteTools: true, ...config } })).createAgentRun.runId;
  const runs = { pictures: await newRun(), think: await newRun() };

  // ---- the desktop app, and the other node's window -------------------------------------------------------------------
  instance = await cli(['start', '--from-worktree']);
  report.app = { executable: path.relative(worktree, instance.executablePath), dataRootIsOwn: !instance.dataRoot?.startsWith(path.join(os.homedir(), '.autobyteus')) };
  browser = await chromium.connectOverCDP(instance.controlEndpoint);
  const context = browser.contexts()[0];
  const main = context.pages().find((p) => p.url().includes('/renderer/index.html'));
  const appReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__), null, { timeout: 120_000 });
  await appReady(main);
  const entryId = `remote-api1002-${randomBytes(4).toString('hex')}`;
  const code = await (await fetch(`${baseUrl}/rest/node-access/setup-codes`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: '{}' })).json();
  const setupCode = code.setupCode ?? code.code;
  if (!setupCode) throw new Error(`no setup code; fields ${Object.keys(code).join(',')}`);
  const connected = await main.evaluate(async ({ entryId, baseUrl, setupCode }) => {
    const now = new Date().toISOString();
    await window.electronAPI.upsertNodeRegistry({ type: 'add', node: { id: entryId, name: 'Other test node', baseUrl, nodeType: 'remote', createdAt: now, updatedAt: now } });
    const result = await window.electronAPI.connectNode(entryId, setupCode);
    return { keys: Object.keys(result ?? {}), ok: result?.ok ?? result?.state ?? null };
  }, { entryId, baseUrl, setupCode });
  report.connected = connected;
  const opened = context.waitForEvent('page', { timeout: 60_000 });
  await main.evaluate((id) => window.electronAPI.openNodeWindow(id), entryId);
  nodePage = await opened;
  await nodePage.waitForLoadState('domcontentloaded');
  await appReady(nodePage);
  const windowContext = await nodePage.evaluate(() => window.electronAPI.getWindowContext());
  check('API-09 the window is bound to the other node', windowContext?.entryId === entryId, { entryIdMatches: windowContext?.entryId === entryId, nodeSharesThisComputer: windowContext?.nodeSharesThisComputer });
  report.windowUrl = nodePage.url().replace(/^file:\/\/.*\/renderer/, 'file://…/renderer').split('?')[0];

  const embeddedPort = new URL(instance.graphqlUrl).port;
  const requests = [];
  nodePage.on('response', async (response) => {
    const url = new URL(response.url());
    if (!url.pathname.startsWith('/rest/node-files/') && url.protocol !== 'file:') return;
    if (url.protocol === 'file:' && !/\.(png|jpg|gif|webp|svg)$/i.test(url.pathname)) return;
    const headers = await response.request().allHeaders().catch(() => ({}));
    requests.push({ to: url.port === String(port) ? 'other-node' : url.port === embeddedPort ? 'embedded-node' : url.protocol, route: url.protocol === 'file:' ? 'file:' : url.pathname,
      file: path.basename(decodeURIComponent(url.searchParams.get('path') ?? url.pathname)), status: response.status(), type: response.request().resourceType(),
      credentialAttached: /^Bearer /.test(headers.authorization ?? ''), extraQueryNames: [...url.searchParams.keys()].filter((n) => n !== 'path') });
  });
  const consoleErrors = [];
  nodePage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });

  const openRun = async (runId) => {
    await nodePage.evaluate((id) => { location.hash = `/chat?id=${id}`; }, runId);
    await nodePage.locator('[data-testid="agent-conversation-feed"]:visible').first().waitFor({ timeout: 60_000 });
    await sleep(1000);
  };
  const ask = async (text) => {
    const composer = nodePage.locator('textarea:visible').first();
    await composer.waitFor({ timeout: 60_000 });
    await composer.fill(text);
    await composer.press('Enter');
  };
  const read = () => nodePage.evaluate((port) => {
    const feed = [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].find((el) => el.clientHeight > 0);
    return { fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight), ended: feed.innerText.includes('That was the last one.'),
      images: [...feed.querySelectorAll('.markdown-body img')].map((img) => { const s = img.getAttribute('src') ?? ''; let from = null; try { from = s ? (new URL(s).port === String(port) ? 'other-node' : new URL(s).protocol) : null; } catch { from = 'relative'; }
        return { alt: img.alt, width: img.naturalWidth, height: img.naturalHeight, from, route: s ? s.replace(/^https?:\/\/[^/]+/, '').split('?')[0] : null, error: img.dataset.markdownImageError ?? null }; }) };
  }, port);
  const allShown = (state) => names.every((n) => state.images.some((i) => i.alt === n && i.width === 320 && i.height === 200));

  // ---- API-09: a live answer with pictures -----------------------------------------------------------------------------
  await openRun(runs.pictures);
  // In the page: every frame, which pictures are laid out; every height change, how far the feed is from its latest message.
  await nodePage.evaluate(() => {
    const feed = [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].find((el) => el.clientHeight > 0);
    globalThis.frames = []; globalThis.places = [];
    const frame = () => { globalThis.frames.push({ laidOut: [...feed.querySelectorAll('.markdown-body img')].filter((i) => i.offsetHeight > 100).map((i) => i.alt), ended: feed.innerText.includes('That was the last one.') }); if (globalThis.frames.length < 6000) requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
    new ResizeObserver(() => globalThis.places.push(Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight))).observe(feed.firstElementChild);
  });
  await ask('ASK-PICTURES');
  await waitFor('the whole live answer', async () => { const s = await read(); return s.ended && allShown(s); }, 90_000);
  await sleep(700);
  const live = await read();
  const { frames, places } = await nodePage.evaluate(() => ({ frames: globalThis.frames, places: globalThis.places }));
  await nodePage.screenshot({ path: path.join(out, 'API-09-desktop-live.png') });
  const firstSeen = Object.fromEntries(names.map((n) => [n, frames.findIndex((f) => f.laidOut.includes(n))]));
  const blankAfterShown = Object.fromEntries(names.map((n) => [n, frames.slice(firstSeen[n]).filter((f) => !f.laidOut.includes(n)).length]));
  report.live = { state: live, frames: frames.length, heightChanges: places.length, farthestFromBottom: Math.max(...places), endedAtFrame: frames.findIndex((f) => f.ended), firstSeen, framesWithoutAShownPicture: blankAfterShown };
  const liveRequests = requests.splice(0);
  report.liveRequests = liveRequests;
  check('API-09 live: every picture shows at its real size', allShown(live));
  check('API-09 live: every picture comes from the other node\'s file route', live.images.filter((i) => names.includes(i.alt)).every((i) => i.from === 'other-node' && i.route === '/rest/node-files/content'));
  check('API-09 live: requests go to the other node with its credential in a header, nothing to the embedded node or the disk', liveRequests.length > 0 && liveRequests.every((r) => r.to === 'other-node' && r.credentialAttached && r.extraQueryNames.length === 0 && r.status === (r.file === 'gone.png' ? 404 : 200)));
  check('API-09 live: a shown picture stays in every later frame', Object.values(blankAfterShown).every((c) => c === 0), blankAfterShown);
  check('API-09 live: the first picture shows while the answer is still being written', firstSeen.png >= 0 && firstSeen.png < report.live.endedAtFrame);
  check('API-09 live: each picture is asked for once', names.every((n) => liveRequests.filter((r) => r.file === path.basename(files[n])).length === 1), Object.fromEntries([...names.map((n) => path.basename(files[n])), 'gone.png'].map((f) => [f, liveRequests.filter((r) => r.file === f).length])));
  check('API-09 live: the feed stays at its latest message', places.length > 10 && Math.max(...places) <= 40 && live.fromBottom <= 40, { farthest: Math.max(...places), end: live.fromBottom });
  const gone = live.images.find((i) => i.alt === 'gone');
  check('API-09 live: the missing picture shows no picture and is marked failed or keeps its name', gone && gone.width === 0, gone);

  // ---- API-09: the window loaded anew, the run opened from its history -------------------------------------------------
  await nodePage.reload({ waitUntil: 'domcontentloaded' });
  await appReady(nodePage);
  await openRun(runs.pictures);
  await waitFor('the pictures again', async () => allShown(await read()), 60_000);
  await sleep(700);
  report.reopened = await read();
  report.reopenedRequests = requests.splice(0);
  await nodePage.screenshot({ path: path.join(out, 'API-09-desktop-reopened.png') });
  check('API-09 reopened: every picture shows from the other node', allShown(report.reopened) && report.reopened.images.filter((i) => names.includes(i.alt)).every((i) => i.from === 'other-node'));
  check('API-09 reopened: the feed stands at its latest message', report.reopened.fromBottom <= 40, report.reopened.fromBottom);
  await nodePage.locator('.markdown-body img[alt="gone"]:visible').first().scrollIntoViewIfNeeded();
  await sleep(300);
  await nodePage.screenshot({ path: path.join(out, 'API-09-desktop-missing-picture.png') });

  // ---- API-10: opening "Thinking" at the latest message, in the desktop window ------------------------------------------
  await openRun(runs.think);
  for (const [text, marker] of [['ASK-EARLIER', 'END-EARLIER'], ['ASK-THINK', 'END-THINK']]) {
    await ask(text);
    await waitFor(marker, () => nodePage.evaluate((m) => [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].some((el) => el.clientHeight > 0 && el.innerText.includes(m)), marker), 60_000);
    await sleep(800);
  }
  await nodePage.reload({ waitUntil: 'domcontentloaded' });
  await appReady(nodePage);
  await openRun(runs.think);
  await sleep(1500);
  const toggle = nodePage.locator('.think-toggle-button:visible').last();
  const place = () => toggle.evaluate((b) => { const f = b.closest('[data-testid="agent-conversation-feed"]'); const r = b.getBoundingClientRect(); const fr = f.getBoundingClientRect(); return { headerTop: Math.round(r.top), headerOnScreen: r.bottom > fr.top && r.top < fr.bottom, fromBottom: Math.round(f.scrollHeight - f.scrollTop - f.clientHeight), feedHeight: f.clientHeight }; });
  const before = await place();
  await nodePage.screenshot({ path: path.join(out, 'API-10-desktop-1-before.png') });
  await toggle.click();
  await sleep(1200);
  const after = await place();
  await nodePage.screenshot({ path: path.join(out, 'API-10-desktop-2-after-click.png') });
  report.thinking = { before, after, headerMovedBy: after.headerTop - before.headerTop };
  check('API-10 opening Thinking at the latest message leaves its header where it was', before.headerOnScreen && after.headerOnScreen && Math.abs(after.headerTop - before.headerTop) <= 2, report.thinking);
  report.consoleErrors = consoleErrors;
} catch (error) {
  report.errors.push(redactCredentials(error.stack ?? error.message));
  await nodePage?.screenshot({ path: path.join(out, 'API-09-desktop-error.png') }).catch(() => undefined);
} finally {
  await browser?.close().catch(() => undefined);
  if (instance) report.stopped = await cli(['stop', instance.instanceId]).then(({ dataRootRemoved, controlPortReleased, serverPortReleased }) => ({ dataRootRemoved, controlPortReleased, serverPortReleased }), (e) => String(e));
  if (node) { node.kill('SIGTERM'); await Promise.race([new Promise((r) => node.once('close', r)), sleep(15_000)]); if (node.exitCode === null && node.signalCode === null) node.kill('SIGKILL'); report.otherNodeStopped = node.exitCode !== null || node.signalCode !== null; }
  model.close(); model.closeAllConnections();
  rmSync(root, { recursive: true, force: true });
  report.rootRemoved = !existsSync(root);
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, 'API-09-10-result.json'), `${redactCredentials(JSON.stringify(report, null, 2))}\n`);
  console.log(redactCredentials(JSON.stringify({ app: report.app, connected: report.connected, windowUrl: report.windowUrl, checks: report.checks, errors: report.errors, thinking: report.thinking, consoleErrors: report.consoleErrors, stopped: report.stopped, otherNodeStopped: report.otherNodeStopped, rootRemoved: report.rootRemoved }, null, 1)));
}
