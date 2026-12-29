// AC-003, AC-012: the pictures of a chat answer in the real desktop app of this worktree's build, with its embedded node;
// then "Thinking" opened at the latest message, scrolled down in while the pictures above in it arrive (their responses are
// held back 1.5 s each).
// usage: node <this file> <repository root> <output dir> [--build]
// The app is an isolated instance with its own data root (docs/isolated-app-instances.md), stopped and removed at the end.
// The model is a scripted OpenAI-compatible endpoint of this script on loopback, added as a custom provider: the agent run,
// its stream, the window and the node's file route are the product's own. No account and no provider key is used.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const [root, output, ...flags] = process.argv.slice(2);
const web = path.join(root, 'autobyteus-web');
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core');
await fs.mkdir(output, { recursive: true });
const report = { startedAt: new Date().toISOString(), result: 'Fail' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const cli = (args) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(web, 'scripts/isolated-app/cli.mjs'), ...args], { cwd: web, stdio: ['ignore', 'pipe', 'inherit'] });
  let stdout = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.once('error', reject);
  child.once('close', () => { const answer = JSON.parse(stdout); if (answer.ok) resolve(answer.result); else reject(new Error(JSON.stringify(answer.error))); });
});

/** A PNG of noise, which does not compress: 900×600 is about 1.6 MB. */
const noisePng = (width, height) => {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), randomBytes(width * 3)]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
};

const files = await fs.realpath(await fs.mkdtemp(path.join(process.env.TMPDIR ?? '/tmp', 'images-1002-')));
const workspace = path.join(files, 'workspace');
await fs.mkdir(workspace);
const image = { Outside: path.join(files, 'outside.png'), Inside: path.join(workspace, 'inside.png'), Spaced: path.join(files, 'with space.png'), Uri: path.join(files, 'uri.png') };
const thought = [path.join(files, 'thought-1.png'), path.join(files, 'thought-2.png')]; // not shown before, so they are read
for (const target of [...Object.values(image), ...thought]) await fs.writeFile(target, noisePng(900, 600));
const answer = `Here are the pictures.\n\n![Outside](${image.Outside})\n\n![Inside](${image.Inside})\n\n![Gone](${path.join(files, 'gone.png')})\n\n![Spaced](<${image.Spaced}>)\n\n![Uri](file://${image.Uri})\n\nThat was the last one.`;

const lines = (name, count) => Array.from({ length: count }, (_, index) => `${name} line ${index + 1} of the thinking, long enough to be a line of its own.`).join('\n\n');
const thinking = `${lines('before', 10)}\n\n![ThinkOne](${thought[0]})\n\n![ThinkTwo](${thought[1]})\n\n${lines('after', 40)}`;

const model = http.createServer(async (request, response) => {
  let body = ''; for await (const chunk of request) body += chunk;
  if (request.url.endsWith('/models')) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ object: 'list', data: [{ id: 'pictures-model', object: 'model' }] })); return; }
  const base = { id: 'chatcmpl-1002', object: 'chat.completion.chunk', created: 1, model: 'pictures-model' };
  if (!JSON.parse(body || '{}').stream) { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ ...base, object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: 'Pictures' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })); return; }
  response.setHeader('content-type', 'text/event-stream');
  const thinks = body.includes('Think about it.');
  if (thinks) response.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', reasoning_content: thinking }, finish_reason: null }] })}\n\n`);
  for (const part of (thinks ? 'Thought it over.' : answer).match(/[\s\S]{1,40}/g)) { response.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: part }, finish_reason: null }] })}\n\n`); await sleep(60); }
  response.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
  response.write(`data: ${JSON.stringify({ ...base, choices: [], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })}\n\ndata: [DONE]\n\n`);
  response.end();
});
await new Promise((resolve) => model.listen(0, '127.0.0.1', resolve));

let instance = null, browser = null, page = null;
try {
  instance = await cli(['start', flags.includes('--build') ? '--build' : '--from-worktree']);
  report.executable = path.relative(root, instance.executablePath);
  browser = await chromium.connectOverCDP(instance.controlEndpoint);
  page = browser.contexts()[0].pages().find((candidate) => candidate.url().includes('/renderer/index.html'));
  assert(page, 'the main window');
  report.windowUrl = page.url().replace(/^file:\/\/.*\/renderer/, 'file://…/renderer');
  await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__), null, { timeout: 120_000 });
  // Through the window: the app's main process attaches the owner credential to its requests, as for the app's own.
  const gql = async (query, variables) => {
    const result = await page.evaluate(async ({ url, body }) => (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body })).json(), { url: instance.graphqlUrl, body: JSON.stringify({ query, variables }) });
    assert(!result.errors, JSON.stringify(result.errors));
    return result.data;
  };
  await gql('mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){apiKeyConfigured}}', { i: { name: 'Pictures', baseUrl: `http://127.0.0.1:${model.address().port}/v1`, apiKey: 'none' } });
  const snapshots = (await gql('query{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  const llmModelIdentifier = snapshots.flatMap((entry) => entry.llmModels).map((entry) => entry.modelIdentifier).find((id) => id.includes('pictures-model'));
  assert(llmModelIdentifier, 'the scripted model is listed');
  const launch = { runtimeKind: 'autobyteus', llmModelIdentifier };
  const definition = (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}', { i: { name: 'Picture Agent', role: 'assistant', description: 'Shows pictures.', instructions: 'Follow the request.', toolNames: [], defaultLaunchConfig: launch } })).createAgentDefinition.id;
  const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: definition, workspaceRootPath: workspace, autoExecuteTools: true, ...launch } })).createAgentRun;
  assert(created.success, created.message);

  const requests = [], consoleErrors = [];
  page.on('response', async (response) => {
    const url = new URL(response.url());
    if (!/node-files|\.png/.test(response.url())) return;
    requests.push({ route: url.protocol === 'file:' ? 'file:' : url.pathname, file: path.basename(url.searchParams.get('path') ?? url.pathname), type: response.request().resourceType(), status: response.status(), extraQueryNames: [...url.searchParams.keys()].filter((name) => name !== 'path') });
  });
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)); });
  await page.evaluate((runId) => { location.hash = `/chat?id=${runId}`; }, created.runId);
  await page.locator('[data-testid="agent-conversation-feed"]:visible').first().waitFor({ timeout: 60_000 }); // the run's own page
  const composer = page.locator('textarea:visible').first();
  await composer.waitFor({ timeout: 60_000 });
  await sleep(1_000);
  await composer.fill('Show me the pictures.');
  await composer.press('Enter');

  const read = () => page.evaluate(() => {
    const feed = [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].find((el) => el.clientHeight > 0);
    return { fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight), ended: feed.innerText.includes('That was the last one.'),
      images: [...feed.querySelectorAll('.markdown-body img')].map((img) => ({ alt: img.alt, width: img.naturalWidth, height: img.naturalHeight, address: (img.getAttribute('src') ?? '').replace(/^https?:\/\/[^/]+/, '').split('?')[0] || null })) };
  });
  const shown = (state) => Object.keys(image).every((alt) => state.images.some((entry) => entry.alt === alt && entry.width === 900 && entry.height === 600));
  const until = Date.now() + 60_000;
  let state = await read();
  while (!(shown(state) && state.ended) && Date.now() < until) { await sleep(200); state = await read(); }
  await sleep(500);
  report.live = await read();
  await page.screenshot({ path: path.join(output, 'desktop-app-live.png') });

  // Opened again from the run's history, after the window was loaded anew.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__), null, { timeout: 120_000 });
  await page.evaluate((runId) => { location.hash = `/chat?id=${runId}`; }, created.runId);
  await page.locator('.markdown-body img[alt="Uri"]:visible').waitFor({ timeout: 60_000 });
  const reopenUntil = Date.now() + 30_000;
  do { await sleep(200); state = await read(); } while (!shown(state) && Date.now() < reopenUntil);
  await sleep(500);
  report.reopened = await read();
  await page.screenshot({ path: path.join(output, 'desktop-app-reopened.png') });

  // AC-012: "Thinking" at the latest message, then a reader inside it while its pictures arrive above them.
  await page.locator('textarea:visible').first().fill('Think about it.');
  await page.locator('textarea:visible').first().press('Enter');
  await page.getByText('Thought it over.').waitFor({ timeout: 60_000 });
  await sleep(1_500);
  await page.route('**/node-files/content**', async (route) => { await sleep(1_500); await route.continue().catch(() => undefined); });
  const follow = (selector, start) => page.evaluate(([wanted, text]) => {
    const element = [...document.querySelectorAll(wanted)].filter((candidate) => candidate.getClientRects().length > 0).findLast((candidate) => candidate.textContent.trim().startsWith(text));
    const top = element.getBoundingClientRect().top;
    const followed = { worst: 0, frames: 0 };
    globalThis.followed1002 = followed;
    const frame = () => { if (globalThis.followed1002 !== followed) return; followed.frames += 1; followed.worst = Math.max(followed.worst, Math.abs(element.getBoundingClientRect().top - top)); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }, [selector, start]);
  const followed = () => page.evaluate(() => ({ ...globalThis.followed1002 }));
  const thinkImages = () => page.evaluate(() => [...document.querySelectorAll('.think-content img')].map((img) => ({ alt: img.alt, height: Math.round(img.getBoundingClientRect().height), top: Math.round(img.getBoundingClientRect().top) })));
  report.thinking = { fromBottomBefore: (await read()).fromBottom };
  await follow('.think-toggle-button', '');
  await page.locator('.think-toggle-button:visible').last().click();
  await page.locator('.think-content:visible').last().waitFor();
  await sleep(300);
  report.thinking.header = await followed();
  await page.evaluate(() => {
    const feed = [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].find((el) => el.clientHeight > 0);
    const line = [...feed.querySelectorAll('.think-content p')].find((p) => p.textContent.startsWith('after line 20 '));
    feed.scrollTop += line.getBoundingClientRect().top - feed.getBoundingClientRect().top - feed.clientHeight / 2;
  });
  await sleep(100);
  report.thinking.imagesBefore = await thinkImages();
  await follow('.think-content p', 'after line 20 ');
  const thinkUntil = Date.now() + 30_000;
  while (!(await thinkImages()).every((entry) => entry.height > 100) && Date.now() < thinkUntil) await sleep(100);
  await sleep(500);
  report.thinking.line = await followed();
  report.thinking.imagesAfter = await thinkImages();
  await page.screenshot({ path: path.join(output, 'desktop-app-thinking.png') });

  Object.assign(report, { requests, consoleErrors });
  assert(report.thinking.fromBottomBefore <= 40 && report.thinking.header.frames > 10 && report.thinking.header.worst <= 1, 'AC-012 "Thinking" opens in place at the latest message');
  assert(report.thinking.imagesBefore.length === 2 && report.thinking.imagesBefore.every((entry) => entry.height < 100 && entry.top < 0), 'the reader is past the pictures before they arrive');
  assert(report.thinking.imagesAfter.every((entry) => entry.height > 100) && report.thinking.line.frames > 10 && report.thinking.line.worst <= 1, 'AC-012 the pictures above do not move the line they read');
  for (const [name, seen] of Object.entries({ live: report.live, reopened: report.reopened })) {
    assert(shown(seen), `AC-003 ${name}: every picture shows at its real size`);
    assert(seen.images.filter((entry) => entry.alt in image).every((entry) => entry.address === '/rest/node-files/content'), `AC-003 ${name}: through the embedded node's file route`);
    assert(seen.images.find((entry) => entry.alt === 'Gone')?.width === 0, `AC-008 ${name}: the missing one shows no picture`);
    assert(seen.fromBottom <= 40, `AC-006 ${name}: the feed stands at its latest message`);
  }
  assert(requests.every((entry) => entry.status === (entry.file === 'gone.png' ? 404 : 200) && entry.extraQueryNames.length === 0), 'no refusal and no key in an address');
  report.result = 'Pass';
} catch (error) {
  report.error = error.stack;
  await page?.screenshot({ path: path.join(output, 'failed.png') }).catch(() => undefined);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => undefined);
  if (instance) report.stopped = await cli(['stop', instance.instanceId]).then(({ dataRootRemoved, controlPortReleased, serverPortReleased }) => ({ dataRootRemoved, controlPortReleased, serverPortReleased }), (error) => String(error));
  model.close();
  model.closeAllConnections();
  await fs.rm(files, { recursive: true, force: true });
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(output, 'desktop-app.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 1));
}
