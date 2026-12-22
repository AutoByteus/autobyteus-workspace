#!/usr/bin/env node
// autobyteus-39, implementation check: the Lead Radar journey (AC-002, AC-005). Not part of the repository.
// Real: a built throwaway node, its Nuxt dev server, Chrome with a fake capture device, Lead Radar's own package built
// from its unchanged source with the local SDK, its backend, its searches and its conversations, AutoByteus's voice store.
// Stand-ins: the node's two dictation routes, and the repository's fake Codex CLI as the agent runtime (no account).
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const root = path.resolve(arg('root'));
const packageRoot = path.resolve(arg('package'));
const outputDir = path.resolve(arg('output-dir'));
// journey (default): dictate and send. no-microphone: an app built with the published SDK. zh: the notice in Chinese.
const mode = arg('mode', 'journey');
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');

const SPOKEN = 'summarize the meeting notes';
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', steps: [], browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = 90_000) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath);
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  return child;
};
const stop = async child => {
  if (!child) return 'not-started';
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); } }
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } await sleep(1000); }
  return `terminated:${child.pid}`;
};
const step = (name, facts = {}) => { evidence.steps.push({ name, ...facts }); process.stdout.write(`ok ${name} ${JSON.stringify(facts)}\n`); };

let ownedRoot, backend, frontend, browser, page;
await fs.mkdir(outputDir, { recursive: true });
try {
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'leadradar-journey-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const binDir = path.join(ownedRoot, 'bin');
  const stateDir = path.join(ownedRoot, 'fake-state');
  for (const folder of [path.join(dataRoot, 'logs'), path.join(dataRoot, 'memory'), path.join(dataRoot, 'temp_workspace'), binDir, stateDir]) {
    await fs.mkdir(folder, { recursive: true });
  }
  const fakeCli = path.join(serverDir, 'tests/fixtures/agent-runtimes-fake-cli.mjs');
  for (const name of ['codex', 'claude', 'agy']) await fs.symlink(fakeCli, path.join(binDir, name));
  await fs.writeFile(path.join(stateDir, 'codex-account'), 'signedIn');
  await fs.writeFile(path.join(stateDir, 'codex-turn'), 'complete');
  // The fake then keeps a finished conversation, as Codex does, so the chat's next message can reopen the run.
  await fs.writeFile(path.join(stateDir, 'codex-track-accounts'), 'yes');

  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    CODEX_APP_SERVER_COMMAND: path.join(binDir, 'codex'), CLAUDE_CODE_EXECUTABLE_PATH: path.join(binDir, 'claude'),
    ANTIGRAVITY_CLI_COMMAND: path.join(binDir, 'agy'), GROK_BUILD_COMMAND: path.join(ownedRoot, 'not-installed', 'grok'),
    DEEPSEEK_HARNESS_COMMAND: path.join(ownedRoot, 'not-installed', 'dsh'),
    FAKE_RUNTIME_STATE_DIR: stateDir, CLAUDE_CONFIG_DIR: path.join(stateDir, 'claude-config'),
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false), 180_000);

  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
  const app = (await graphql('{ listApplications { id localApplicationId name } }')).listApplications.find(item => item.localApplicationId === 'lead-radar');
  assert(app, 'Lead Radar imported');
  const encodedId = encodeURIComponent(app.id);
  // A made-up key: Lead Radar needs one to be set before it starts a search; the fake agent calls no tool.
  const saved = await fetch(`${backendUrl}/rest/applications/${encodedId}/configuration`, { method: 'PUT', headers: ownerHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({ changes: [{ key: 'tavilyApiKey', action: 'SET_SECRET', secret: 'made-up-key-for-a-local-journey' }] }) });
  assert(saved.ok, `configuration save: ${saved.status} ${await saved.text()}`);
  step('Lead Radar imported and configured', { name: app.name });

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false), 300_000);

  browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH,
    args: ['--disable-dev-shm-usage', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  evidence.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await context.grantPermissions(['microphone'], { origin: frontendUrl });
  await attachToBrowserContext(context);
  const voice = { requests: 0 };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await context.route('**/rest/voice-input', route => route.fulfill({ headers: cors, json: { available: true } }));
  await context.route('**/rest/voice-input/transcribe', async route => {
    voice.requests += 1;
    await sleep(800);
    return route.fulfill({ headers: cors, json: { output: { text: SPOKEN, detectedLanguage: 'en', noSpeech: false } } });
  });
  if (mode === 'zh') await context.addInitScript(() => { window.__wanted = 'zh-CN'; });
  await context.addInitScript(() => {
    if (window !== window.top) return;
    if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', window.__wanted ?? 'en');
  });
  page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  for (const route of ['/applications', '/agents', `/applications/${encodedId}`]) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: 120_000 }).catch(() => undefined);
    await sleep(1500);
  }
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);

  await page.goto(`${frontendUrl}/applications/${encodedId}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  const enter = page.locator('[data-testid="application-page-enter"]');
  await waitFor('Enter enabled', async () => enter.isEnabled());
  await enter.click();
  const frame = await waitFor('the Lead Radar page', async () => page.frames().find(f => f.url().includes('/application-pages/') && f.url().includes(encodedId.split('%')[0])) ?? page.frames().find(f => f.url().includes('/application-pages/')));
  await frame.locator('#request').waitFor({ timeout: 60_000 });
  const inApp = testId => frame.locator(`[data-testid="${testId}"]`);
  const box = () => inApp('agent-chat-input');
  const notice = page.locator('[data-testid="application-microphone-notice"]');
  const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });

  const search = async (request, count) => {
    await frame.locator('#request').fill(request);
    await waitFor('Find leads enabled', async () => frame.locator('#start-button').isEnabled());
    await frame.locator('#start-button').click();
    await waitFor(`search ${count} listed`, async () => (await frame.locator('#history button').count()) === count);
    await waitFor('the chat launcher of the shown search', async () => inApp('agent-chat-launcher').isVisible());
  };
  const openChat = async () => {
    if (!(await box().isVisible().catch(() => false))) await inApp('agent-chat-launcher').click();
    await box().waitFor();
  };
  const sentTexts = async () => inApp('agent-chat-panel').evaluate(panel => panel.innerText);

  await search('cal.com scheduling', 1);
  await openChat();
  if (mode === 'no-microphone') {
    await sleep(6000);
    assert((await inApp('agent-chat-mic').count()) === 0, 'an app built with the published SDK must show no microphone');
    await box().fill('typed by hand');
    const request = page.waitForRequest(r => r.method() === 'POST' && r.url().includes('/backend/commands/sendChatMessage'), { timeout: 15_000 });
    await inApp('agent-chat-send').click();
    const response = await (await request).response();
    assert(response.status() === 200, `sendChatMessage answered ${response.status()}`);
    await shot('IMP-09-5-published-sdk');
    step('published SDK: no microphone, the chat sends as before', { status: response.status() });
  } else if (mode === 'zh') {
    await waitFor('the microphone', async () => inApp('agent-chat-mic').isVisible(), 30_000);
    await inApp('agent-chat-mic').click();
    await waitFor('the notice', async () => notice.isVisible(), 15_000);
    const text = (await notice.innerText()).replace(/\s+/g, ' ').trim();
    await shot('IMP-09-6-notice-zh-CN');
    await page.locator('[data-testid="application-microphone-notice-cancel"]').click();
    await waitFor('the notice gone', async () => !(await notice.isVisible()), 3000);
    step('the notice in Chinese, and its Cancel', { notice: text });
  } else {
    await waitFor('the microphone', async () => inApp('agent-chat-mic').isVisible(), 30_000);
    step('one search with a conversation shows the microphone');

    await box().fill('Please ');
    await inApp('agent-chat-mic').click();
    await waitFor('recording with AutoByteus’s notice', async () => (await inApp('agent-chat-mic').getAttribute('aria-label')) === 'Stop recording' && notice.isVisible(), 15_000);
    const noticeText = (await notice.innerText()).replace(/\s+/g, ' ').trim();
    assert(noticeText.startsWith('Microphone on for Lead Radar'), `notice: ${noticeText}`);
    await shot('IMP-09-1-recording');
    await sleep(700);
    await inApp('agent-chat-mic').click();
    await waitFor('the words in the box', async () => (await box().inputValue()) === `Please ${SPOKEN}`, 15_000);
    assert(!(await sentTexts()).includes(SPOKEN), 'dictation must not send');
    await shot('IMP-09-2-words-in-box');
    step('dictated words land in the search’s box, nothing sent', { notice: noticeText, box: await box().inputValue() });

    const edited = `Please ${SPOKEN} for Berlin`;
    await box().fill(edited);
    const request = page.waitForRequest(r => r.method() === 'POST' && r.url().includes('/backend/') && (r.postData() ?? '').includes('for Berlin'), { timeout: 15_000 });
    await inApp('agent-chat-send').click();
    const sent = await request;
    const body = JSON.parse(sent.postData());
    const response = await sent.response();
    const answer = { status: response.status(), body: (await response.text()).slice(0, 600) };
    await sleep(2500);
    step('what the send answered', { ...answer, box: await box().inputValue(), panel: (await sentTexts()).replace(/\s+/g, ' ').slice(0, 600) });
    assert(answer.status === 200, `sendChatMessage answered ${answer.status}: ${answer.body}`);
    await waitFor('the sent message in the chat', async () => (await sentTexts()).includes(edited), 30_000);
    await waitFor('the box emptied', async () => (await box().inputValue()) === '', 10_000);
    await shot('IMP-09-3-sent');
    step('Send delivers exactly the edited text through Lead Radar', { path: new URL(sent.url()).pathname.split('/backend/')[1], input: body.input ?? body });

    // UC-005 in the real application: each search's box keeps its own unsent text.
    await box().fill('draft for the first search');
    await inApp('agent-chat-close').click();
    await search('plausible analytics', 2);
    await openChat();
    assert((await box().inputValue()) === '', `the second search's box must be empty: ${await box().inputValue()}`);
    await inApp('agent-chat-mic').click();
    await waitFor('recording', async () => (await inApp('agent-chat-mic').getAttribute('aria-label')) === 'Stop recording', 15_000);
    await sleep(700);
    await inApp('agent-chat-mic').click();
    await waitFor('the words in the second box', async () => (await box().inputValue()) === SPOKEN, 15_000);
    await shot('IMP-09-4-second-search');
    await inApp('agent-chat-close').click();
    await frame.locator('#history button', { hasText: 'cal.com' }).click();
    await openChat();
    await waitFor('the first search’s own text', async () => (await box().inputValue()) === 'draft for the first search', 10_000);
    await inApp('agent-chat-close').click();
    await frame.locator('#history button', { hasText: 'plausible' }).click();
    await openChat();
    await waitFor('the second search’s own text', async () => (await box().inputValue()) === SPOKEN, 10_000);
    step('each search keeps its own unsent text, dictated words included', { transcriptions: voice.requests });

  }
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error.stack ?? String(error);
  if (page) await page.screenshot({ path: path.join(outputDir, 'IMP-09-failure.png') }).catch(() => undefined);
  process.stdout.write(`FAILED ${error.message}\n`);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => undefined);
  evidence.cleanup.frontend = await stop(frontend).catch(error => error.message);
  evidence.cleanup.backend = await stop(backend).catch(error => error.message);
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).catch(() => undefined);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2) + '\n');
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
}
