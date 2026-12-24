#!/usr/bin/env node
// Voice Input in an application's agent chat, in a real browser against a real node (autobyteus-39; the browser parts of
// AC-001 and AC-003…AC-011; from the implementation's probe).
// Hidden: headless Chromium only, a probe-owned built node and data root, and a probe-owned Nuxt dev server. Test data
// only; never the user's apps, data or nodes, and no real microphone: Chromium's fake capture device.
//
// What is real: the sandboxed app page built with this checkout's application SDK and its `mountAgentChat`, the message
// bridge, AutoByteus's voice store and web-audio capture, the notice, and every surface that ends a recording.
// What is stood in for: the node's two dictation routes (availability and transcription; unchanged by this change) and the
// stored conversation the page reads (the chat needs one; no agent run is started).
//
// The test application's page has Lead Radar's shape: a header and a chat with two conversations (A and B), plus buttons
// that close the chat, ask to dictate 6 s later, and ask for an outside link.
//   VI-01 the microphone shows while Voice Input is on; the page's sandbox is unchanged and it cannot use the microphone
//   VI-02 dictate after typed text: the chat and AutoByteus's notice show the recording, then the transcription; the words
//         are added to the box; nothing is sent until the user sends
//   VI-03 the messages the page receives carry only the contract's fields
//   VI-04 Voice Input turned off hides the microphone, on shows it again
//   VI-05 microphone denied, no speech, a failed transcription: AutoByteus says why; the box keeps its text
//   VI-06 changing the conversation ends the recording, or a running transcription, with no words; each conversation keeps
//         its own unsent text
//   VI-07 closing the chat, leaving the app: the microphone is released within a second; Reload while transcribing: no
//         words arrive in the new page
//   VI-08 the notice's Cancel and every surface that covers the page (controls menu, Configure, Agent activity, Stop
//         question, link question, narrow navigation) end the recording
//   VI-09 opening a menu while only the transcription runs keeps the words
//   VI-10 refused: a timer's request, one while the app is hidden, one while Configure is open and typed in, one naming
//         another launch, a second one while recording
//   VI-11 full screen: the notice is there; in the desktop window (stand-in shell) it stands under the Esc note
//   VI-12 keyboard: the microphone and the notice's Cancel work without a pointer; names and status roles
//   VI-13 an application built with the released SDK (the latest `application-sdk-v*` tag, or --released-sdk-ref): its
//         chat works without a microphone and sends AutoByteus nothing about dictation
//   VI-14 the spoken words appear in no browser console line and in neither server log
//   VI-16 the message box holds the dictated words: no overflow as it grows, one line again after Send, whether or not
//         the page styles `border-box` (autobyteus-59)
//   VI-15 the notice's Cancel, a conversation change and closing the chat while the microphone is still opening: the stream
//         that arrives afterwards is stopped at once
//
// Prerequisites: the server built (`pnpm -C autobyteus-server-ts build`) and the application SDK packages built
// (`pnpm -C autobyteus-application-sdk-contracts build`, `pnpm -C autobyteus-application-frontend-sdk build`); git, for
// the released SDK's source.
// Run: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-web
//   test:e2e:application-voice-input -- --output-dir=<new folder>`
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const root = path.resolve(arg('root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')));
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-voice-input', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH) || undefined;
const releasedSdkRef = arg('released-sdk-ref', '') || execFileSync('git', ['-C', root, 'tag', '--list', 'application-sdk-v*', '--sort=-v:refname'], { encoding: 'utf8' }).split('\n')[0].trim();
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const timeoutMs = Number(arg('timeout-ms', '120000'));

const SPOKEN = 'summarize the meeting notes';
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(100);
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
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};

const pageSource = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
window.__sent = [];
window.__messages = [];
window.addEventListener("message", (event) => {
  if (event.data && event.data.eventName === "autobyteus.application.host.voice-input") window.__messages.push(event.data);
});
// A request posted by hand, as a page written to misbehave would: the launch hints are in the page's own address.
window.__byHand = (request, overrides = {}) => {
  const hints = new URLSearchParams(location.search);
  window.parent.postMessage({ channel: "autobyteus.application.host", contractVersion: "4", eventName: "autobyteus.application.ui.voice-input",
    payload: { applicationId: hints.get("autobyteusApplicationId"), iframeLaunchId: overrides.iframeLaunchId || hints.get("autobyteusIframeLaunchId"), request } },
    hints.get("autobyteusHostOrigin"));
};
window.__ownMicrophone = () => navigator.mediaDevices.getUserMedia({ audio: true }).then(() => "allowed", (error) => error.name);
const conversation = (id) => ({ address: { bindingId: "voice-" + id, memberAddress: null }, send: async (text) => { window.__sent.push([id, text]); } });
const later = (selector) => setTimeout(() => document.querySelector(selector).click(), 6000);
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, applicationClient, openExternalLink }) => {
    rootElement.innerHTML = '<header style="padding:16px 24px;border-bottom:1px solid #e5e7eb;font:600 20px system-ui">Lead list</header>'
      + '<div style="font:16px system-ui;padding:24px;display:grid;gap:12px;justify-items:start">'
      + ['a:Conversation A', 'b:Conversation B', 'close:Close the chat', 'later:Dictate in 6 s', 'link:An outside link']
        .map((item) => '<button id="' + item.split(':')[0] + '">' + item.split(':')[1] + '</button>').join('') + '</div>';
    const chat = mountAgentChat({ client: applicationClient, agentName: "Scout", subtitle: "Lead list", conversation: conversation("a") });
    const on = (id, run) => { rootElement.querySelector("#" + id).onclick = run; };
    on("a", () => chat.setConversation(conversation("a")));
    on("b", () => chat.setConversation(conversation("b")));
    on("close", () => chat.close());
    on("later", () => later('[data-testid="agent-chat-mic"]'));
    on("link", () => openExternalLink("https://example.com/lead"));
    document.body.dataset.ready = "1";
  },
});
`;

// An application built with the released SDK: the same chat.
const releasedPageSource = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
window.__messages = [];
window.addEventListener("message", (event) => { if (String(event.data && event.data.eventName).includes("voice")) window.__messages.push(event.data); });
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, applicationClient }) => {
    rootElement.innerHTML = '<h1 id="released" style="font:600 20px system-ui;padding:24px">Released SDK app</h1>';
    mountAgentChat({ client: applicationClient, agentName: "Scout", conversation: { address: { bindingId: "voice-old", memberAddress: null } } });
    document.body.dataset.ready = "1";
  },
});
`;

const pageHtml = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Voice probe</title></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n';

const bundle = async (ownedRoot, name, source, pkg, sdkDirectory, contractsEntry) => {
  const sourceFile = path.join(ownedRoot, `${name}.mjs`);
  await fs.writeFile(sourceFile, source);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'), tsconfigRaw: {},
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': sdkDirectory, ...(contractsEntry ? { '@autobyteus/application-sdk-contracts': contractsEntry } : {}) },
    logLevel: 'silent' });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'), pageHtml);
};

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'voice-input-probe-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };

  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    // The test application is ready to enter only with a runtime for its agents; this fake one is never run.
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package') });
  await bundle(ownedRoot, 'probe-page', pageSource, pkg, path.join(root, 'autobyteus-application-frontend-sdk/dist'));
  assert(releasedSdkRef, 'no released application SDK tag (application-sdk-v*) found; pass --released-sdk-ref=<ref>');
  evidence.releasedSdkRef = releasedSdkRef;
  const releasedRoot = path.join(ownedRoot, 'released-sdk');
  await fs.mkdir(releasedRoot, { recursive: true });
  const archive = execFileSync('git', ['-C', root, 'archive', '--format=tar', releasedSdkRef, 'autobyteus-application-frontend-sdk/src', 'autobyteus-application-sdk-contracts/src'], { maxBuffer: 64 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', releasedRoot], { input: archive });
  const releasedPkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'released-package'), applicationId: 'voice-released-sdk' });
  await bundle(ownedRoot, 'released-page', releasedPageSource, releasedPkg, path.join(releasedRoot, 'autobyteus-application-frontend-sdk/src'),
    path.join(releasedRoot, 'autobyteus-application-sdk-contracts/src/index.ts'));

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  for (const source of [pkg.packageRoot, releasedPkg.packageRoot]) {
    await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source } });
  }
  const listed = (await graphql('{ listApplications { id localApplicationId } }')).listApplications;
  const applicationId = listed.find(app => app.localApplicationId === 'configuration-probe').id;
  const releasedApplicationId = listed.find(app => app.localApplicationId === 'voice-released-sdk').id;
  const encodedId = encodeURIComponent(applicationId);

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  }, 300000);

  browser = await chromium.launch({ headless: true, executablePath,
    args: ['--disable-dev-shm-usage', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  evidence.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await context.grantPermissions(['microphone'], { origin: frontendUrl });
  // The node's dictation routes and the stored conversations, as the node answers them.
  const voice = { available: true, transcription: 'text', delayMs: 800, requests: 0 };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  const standIns = async (target) => {
    await attachToBrowserContext(target);
    await target.route('**/rest/voice-input', route => route.fulfill({ headers: cors, json: { available: voice.available } }));
    await target.route('**/rest/voice-input/transcribe', async route => {
      voice.requests += 1;
      await sleep(voice.delayMs);
      if (voice.transcription === 'fail') return route.fulfill({ status: 500, headers: cors, json: { code: 'ACTION_FAILED', message: 'The voice model stopped.' } });
      const noSpeech = voice.transcription === 'no-speech';
      return route.fulfill({ headers: cors, json: { output: { text: noSpeech ? '' : voice.text ?? SPOKEN, detectedLanguage: 'en', noSpeech } } });
    });
    await target.route(url => url.pathname.includes('/agent-conversations/'), route => {
      const bindingId = decodeURIComponent(new URL(route.request().url()).pathname.split('/agent-conversations/')[1].split('/')[0]);
      const entry = (kind, id, text) => ({ kind, entryId: `${bindingId}-${id}`, turnId: 'turn-1', at: null, text });
      return route.fulfill({ headers: cors, json: { address: { bindingId, memberAddress: null }, earlier: null, working: false, ended: true,
        entries: [entry('USER_MESSAGE', 'u', `A question in ${bindingId}`), entry('AGENT_TEXT', 'a', 'An answer.')] } });
    });
    await target.addInitScript(() => {
      if (window !== window.top) return;
      if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en');
      // Instrumentation only: every microphone track AutoByteus opens, and a way to make the next open fail or wait.
      window.__tracks = [];
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        if (window.__micMode === 'deny') throw new DOMException('Permission denied', 'NotAllowedError');
        if (window.__micMode === 'slow') await new Promise(resolve => setTimeout(resolve, 2500));
        const stream = await original(constraints);
        window.__tracks.push(...stream.getTracks());
        return stream;
      };
    });
  };
  await standIns(context);
  let page = await context.newPage();
  const consoleLines = [];
  page.on('console', message => {
    consoleLines.push(message.text());
    if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  const shot = async name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const visible = async selector => page.locator(selector).first().isVisible().catch(() => false);
  const appFrame = (id = applicationId) => page.frames().find(frame => frame.url().includes(`/application-pages/${encodeURIComponent(id)}/`) || frame.url().includes(`/application-pages/${id}/`));
  const readyFrame = async (id = applicationId) => {
    const frame = await waitFor('the app page', async () => appFrame(id));
    await waitFor('the app page ready', async () => frame.evaluate(() => document.body.dataset.ready === '1'));
    return frame;
  };
  let frame;
  const inApp = testId => frame.locator(`[data-testid="${testId}"]`);
  const notice = '[data-testid="application-microphone-notice"]';
  const liveTracks = () => page.evaluate(() => window.__tracks.filter(track => track.readyState === 'live').length);
  const openedTracks = () => page.evaluate(() => window.__tracks.length);
  const micName = () => inApp('agent-chat-mic').getAttribute('aria-label');
  const boxText = () => inApp('agent-chat-input').inputValue();
  const chatStatus = async () => (await visibleInApp('agent-chat-voice-status')) ? (await inApp('agent-chat-voice-status').innerText()).replace(/\s+/g, ' ').trim() : null;
  const visibleInApp = testId => inApp(testId).isVisible().catch(() => false);
  const toasts = async () => (await page.locator('[data-testid="toast-container"]').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  const openChat = async () => {
    if (await visibleInApp('agent-chat-panel') && await visibleInApp('agent-chat-mic')) return;
    await inApp('agent-chat-launcher').click();
    await waitFor('the chat panel', () => visibleInApp('agent-chat-input'));
  };
  const record = async () => {
    await inApp('agent-chat-mic').click();
    await waitFor('recording', async () => (await micName()) === 'Stop recording' && (await liveTracks()) === 1 && visible(notice), 15000);
  };
  const idle = async (description) => waitFor(description, async () => (await liveTracks()) === 0 && !(await visible(notice)) && (await micName()) === 'Start voice input', 5000);
  /** How long AutoByteus took, from `action`, to release the microphone (it must be within a second). */
  const releasedAfter = async (action) => {
    const started = Date.now();
    await action();
    await waitFor('the microphone released', async () => (await liveTracks()) === 0, 1500);
    return Date.now() - started;
  };
  const openMenu = async () => {
    await page.locator('[data-testid="application-controls-menu-button-row"]').first().click();
    await waitFor('the controls menu', () => visible('[data-testid="application-controls-menu-row"]'));
  };
  const menuAction = async name => { await openMenu(); await page.locator(`[data-testid="application-controls-${name}"]`).click(); };
  const clearBox = () => inApp('agent-chat-input').fill('');
  const dictate = async () => {
    const requests = voice.requests;
    await record();
    await sleep(700);
    await inApp('agent-chat-mic').click();
    await waitFor('the recording transcribed', async () => voice.requests === requests + 1 && (await micName()) === 'Start voice input', 15000);
  };
  const runCase = async (id, title, body) => {
    const observed = { title };
    evidence.cases[id] = observed;
    try {
      await body(observed);
      observed.result = 'Pass';
    } catch (error) {
      observed.result = 'Fail';
      observed.error = error.message;
      await shot(`${id}-failure`).catch(() => undefined);
      throw error;
    } finally {
      process.stdout.write(`${observed.result} ${id} ${title}\n`);
    }
  };

  for (const route of ['/applications', '/agents', `/applications/${encodedId}`]) {
    await page.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  // Only the cold dev server's dependency re-optimization reload is accepted while warming up (TESTING.md, Browser probes).
  const OPTIMIZER_RELOAD = [
    /console: Failed to load resource: the server responded with a status of 504 \(Outdated Optimize Dep\)/,
    /console: TypeError: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
    /console: \[nuxt\] error caught during app initialization H3Error: Failed to fetch dynamically imported module: http:\/\/127\.0\.0\.1:\d+\/_nuxt\//,
  ];
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);
  const unexpectedWarmup = evidence.warmupBrowserErrors.filter(line => !OPTIMIZER_RELOAD.some(pattern => pattern.test(line)));
  assert(unexpectedWarmup.length === 0, `unexpected browser errors while warming up: ${JSON.stringify(unexpectedWarmup)}`);

  const enterApp = async (id) => {
    await page.goto(`${frontendUrl}/applications/${encodeURIComponent(id)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const enter = page.locator('[data-testid="application-page-enter"]');
    await waitFor('Enter enabled', async () => enter.isEnabled());
    await enter.click();
  };
  await enterApp(applicationId);
  frame = await readyFrame();
  await openChat();

  await runCase('VI-01', 'the microphone shows while Voice Input is on; the page cannot use it itself', async o => {
    await waitFor('the microphone button', () => visibleInApp('agent-chat-mic'));
    o.sandbox = await page.locator(`[data-testid="application-kept-page-${applicationId}"] iframe`).getAttribute('sandbox');
    o.allow = await page.locator(`[data-testid="application-kept-page-${applicationId}"] iframe`).getAttribute('allow');
    o.ownMicrophone = await frame.evaluate(() => window.__ownMicrophone());
    assert(!/allow-same-origin|allow-popups|allow-top-navigation/.test(o.sandbox) && !/microphone/.test(o.allow ?? ''), `sandbox ${o.sandbox}, allow ${o.allow}`);
    assert(o.ownMicrophone !== 'allowed', 'the page itself must not get the microphone');
    await shot('VI-01-chat-with-microphone');
  });

  await runCase('VI-02', 'dictate after typed text: recording, transcription, words added, nothing sent until Send', async o => {
    await inApp('agent-chat-input').fill('Please ');
    await record();
    await sleep(1200);
    o.recording = { status: await chatStatus(), notice: (await page.locator(notice).innerText()).replace(/\s+/g, ' ').trim(), name: await micName() };
    await shot('VI-02-recording');
    voice.delayMs = 3500;
    await inApp('agent-chat-mic').click();
    await waitFor('transcribing', async () => (await micName()) === 'Transcribing...' && (await liveTracks()) === 0 && !(await visible(notice)), 5000);
    await sleep(2200);
    o.transcribing = { status: await chatStatus(), outsidePanel: await frame.evaluate(() => {
      const right = selector => document.querySelector(selector).getBoundingClientRect().right;
      return Math.round(right('.abc-voice-slow') - (right('[data-testid="agent-chat-panel"]') - 12));
    }) };
    await shot('VI-02-transcribing');
    await waitFor('the words in the box', async () => (await boxText()) === `Please ${SPOKEN}`, 10000);
    voice.delayMs = 800;
    await sleep(1000);
    o.box = await boxText();
    o.sentBeforeSend = await frame.evaluate(() => window.__sent);
    await shot('VI-02-words-in-box');
    assert(o.recording.notice.includes('Microphone on for Configuration Probe') && /Recording/.test(o.recording.status), JSON.stringify(o.recording));
    assert(/Transcribing/.test(o.transcribing.status) && /30 seconds/.test(o.transcribing.status) && o.transcribing.outsidePanel <= 0, JSON.stringify(o.transcribing));
    assert(o.sentBeforeSend.length === 0, `sent by itself: ${JSON.stringify(o.sentBeforeSend)}`);
    await inApp('agent-chat-send').click();
    await waitFor('sent by the user', async () => (await frame.evaluate(() => window.__sent)).length === 1);
    o.sent = await frame.evaluate(() => window.__sent);
    assert(o.sent[0][1] === `Please ${SPOKEN}`, JSON.stringify(o.sent));
  });

  await runCase('VI-03', 'the messages the page receives carry only the contract fields', async o => {
    const messages = await frame.evaluate(() => window.__messages);
    o.count = messages.length;
    o.shapes = [...new Set(messages.map(message => [Object.keys(message).sort().join(','), Object.keys(message.payload).sort().join(','),
      message.payload.update.kind, Object.keys(message.payload.update).sort().join(',')].join(' | ')))];
    assert(messages.length >= 4, `only ${messages.length} messages`);
    const keysOf = { status: 'available,busy,kind', phase: 'dictationId,kind,phase', ended: 'dictationId,kind,text' };
    for (const message of messages) {
      assert(Object.keys(message).sort().join(',') === 'channel,contractVersion,eventName,payload', JSON.stringify(message));
      assert(Object.keys(message.payload).sort().join(',') === 'applicationId,iframeLaunchId,update', JSON.stringify(message));
      assert(Object.keys(message.payload.update).sort().join(',') === keysOf[message.payload.update.kind], JSON.stringify(message));
    }
  });

  await runCase('VI-04', 'Voice Input off hides the microphone; on shows it again', async o => {
    voice.available = false;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await waitFor('the microphone hidden', async () => !(await visibleInApp('agent-chat-mic')), 10000);
    await shot('VI-04-voice-input-off');
    voice.available = true;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await waitFor('the microphone shown', () => visibleInApp('agent-chat-mic'), 10000);
    o.hiddenAndShown = true;
  });

  await runCase('VI-05', 'microphone denied, no speech, failed transcription: AutoByteus says why; the text stays', async o => {
    await clearBox();
    await inApp('agent-chat-input').fill('keep me');
    await page.evaluate(() => { window.__micMode = 'deny'; });
    await inApp('agent-chat-mic').click();
    await waitFor('the denial toast', async () => (await toasts()).includes('Microphone permission is denied'), 10000);
    await idle('idle after denial');
    o.denied = { box: await boxText(), toast: await toasts(), status: await chatStatus() };
    await shot('VI-05-denied');
    await page.evaluate(() => { window.__micMode = null; });
    voice.transcription = 'no-speech';
    await dictate();
    await waitFor('the no-speech toast', async () => (await toasts()).includes('No speech detected'), 10000);
    o.noSpeech = { box: await boxText() };
    voice.transcription = 'fail';
    await dictate();
    await waitFor('the failure toast', async () => (await toasts()).includes('The voice model stopped'), 10000);
    o.failed = { box: await boxText() };
    await idle('idle after failure');
    voice.transcription = 'text';
    assert(o.denied.box === 'keep me' && o.noSpeech.box === 'keep me' && o.failed.box === 'keep me', JSON.stringify(o));
  });

  await runCase('VI-06', 'changing the conversation ends the recording; each keeps its own unsent text', async o => {
    await clearBox();
    await inApp('agent-chat-input').fill('draft for A');
    const requests = voice.requests;
    await record();
    o.releasedMs = await releasedAfter(() => frame.locator('#b').click());
    await idle('idle after the change');
    o.boxInB = await boxText();
    await inApp('agent-chat-input').fill('draft for B');
    await frame.locator('#a').click();
    await waitFor('A again', async () => (await boxText()) === 'draft for A');
    await frame.locator('#b').click();
    o.boxBackInB = await boxText();
    await frame.locator('#a').click();
    await sleep(1500);
    o.boxInA = await boxText();
    o.transcriptions = voice.requests - requests;
    assert(o.boxInB === '' && o.boxBackInB === 'draft for B' && o.boxInA === 'draft for A' && o.transcriptions === 0, JSON.stringify(o));
    // The same while the words are still being made: they reach neither box, also after the transcription has answered.
    voice.delayMs = 3000;
    const beforeTranscription = voice.requests;
    await record();
    await sleep(500);
    await inApp('agent-chat-mic').click();
    await waitFor('transcribing', async () => voice.requests === beforeTranscription + 1);
    await frame.locator('#b').click();
    await sleep(4500);
    const boxInB = await boxText();
    await frame.locator('#a').click();
    o.whileTranscribing = { boxInB, boxInA: await boxText(), micName: await micName() };
    voice.delayMs = 800;
    assert(boxInB === 'draft for B' && o.whileTranscribing.boxInA === 'draft for A' && o.whileTranscribing.micName === 'Start voice input',
      JSON.stringify(o.whileTranscribing));
  });

  await runCase('VI-07', 'closing the chat, leaving the app and reloading it release the microphone', async o => {
    await clearBox();
    await record();
    o.closeMs = await releasedAfter(() => frame.locator('#close').click());
    await openChat();
    await waitFor('idle after reopening', async () => (await micName()) === 'Start voice input' && !(await visible(notice)));
    await record();
    o.leaveMs = await releasedAfter(() => page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click());
    assert(!(await visible(notice)), 'the notice after leaving');
    await page.locator('[data-test="running-application-row"]').first().click();
    await waitFor('back in the app', async () => page.url().includes('view=app'));
    frame = await readyFrame();
    await openChat();
    await idle('idle back in the app');
    o.boxAfterLeaving = await boxText();
    // Reload while the words are still being made: they belong to the page that is gone.
    voice.delayMs = 4000;
    const requests = voice.requests;
    await record();
    await sleep(500);
    await inApp('agent-chat-mic').click();
    await waitFor('transcribing', async () => voice.requests === requests + 1);
    await menuAction('reload');
    await sleep(1000);
    frame = await readyFrame();
    await openChat();
    await sleep(4500);
    o.afterReload = { box: await boxText(), micName: await micName(), messages: (await frame.evaluate(() => window.__messages)).map(m => m.payload.update.kind) };
    voice.delayMs = 800;
    assert(o.boxAfterLeaving === '' && o.afterReload.box === '' && !o.afterReload.messages.includes('ended') && o.afterReload.micName === 'Start voice input', JSON.stringify(o));
  });

  await runCase('VI-08', 'the notice Cancel and every covering surface end the recording', async o => {
    const requests = voice.requests;
    const closeWithEscape = async selector => { await page.keyboard.press('Escape'); await waitFor('closed', async () => !(await visible(selector))); };
    const surface = async (name, open, close) => {
      await record();
      o[name] = { releasedMs: await releasedAfter(open) };
      await shot(`VI-08-${name}`);
      await close();
      await idle(`idle after ${name}`);
    };
    await surface('notice-cancel', () => page.locator('[data-testid="application-microphone-notice-cancel"]').click(), async () => undefined);
    await surface('controls-menu', () => openMenu(), () => closeWithEscape('[data-testid="application-controls-menu-row"]'));
    // The menu that leads to Configure, Agent activity and Stop already ends a recording. So that each of the three is
    // proved on its own, it is opened here through the same store action its menu item calls, while recording.
    const hostAction = (action, value) => page.evaluate(([name, argument]) => {
      document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('applicationHost')[name](argument);
    }, [action, value]);
    for (const [name, action, value, selector] of [
      ['configure', 'openSidePanel', 'configure', '[data-testid="application-configure-panel"]'],
      ['activity', 'openSidePanel', 'activity', '[data-testid="application-activity-panel"]'],
      ['stop-question', 'requestStop', applicationId, '[data-testid="application-stop-body"]'],
    ]) {
      await surface(name, async () => {
        await hostAction(action, value);
        await waitFor(name, () => visible(selector));
      }, async () => {
        if (action === 'requestStop') await page.locator('[role="dialog"] button').first().click();
        else await page.keyboard.press('Escape');
        await waitFor('closed', async () => !(await visible(selector)));
      });
    }
    await surface('link-question', async () => {
      await frame.locator('#link').click();
      await waitFor('the link question', () => visible('[data-testid="application-link-confirm"]'));
    }, async () => {
      await page.locator('[data-testid="application-link-cancel"]').click();
      await waitFor('closed', async () => !(await visible('[data-testid="application-link-confirm"]')));
    });
    // A narrow window: the navigation drawer covers the page.
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(800);
    await record();
    await shot('VI-08-390-recording');
    o.narrow = { releasedMs: await releasedAfter(() => page.locator('[data-test="workspace-left-navigation-strip"] [data-nav-key="applications"]').click()) };
    await waitFor('the drawer', () => visible('[data-test="app-left-navigation-drawer"]'));
    await page.keyboard.press('Escape');
    await waitFor('drawer closed', async () => !(await visible('[data-test="app-left-navigation-drawer"]')));
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(800);
    await idle('idle after the narrow window');
    o.transcriptions = voice.requests - requests;
    o.box = await boxText();
    assert(o.transcriptions === 0 && o.box === '', `no words from a discarded recording: ${JSON.stringify(o)}`);
  });

  await runCase('VI-09', 'opening a menu while the transcription runs keeps the words', async o => {
    await clearBox();
    voice.delayMs = 3000;
    const requests = voice.requests;
    await record();
    await sleep(500);
    await inApp('agent-chat-mic').click();
    await waitFor('transcribing', async () => voice.requests === requests + 1);
    await openMenu();
    await waitFor('the words arrived with the menu open', async () => (await boxText()) === SPOKEN, 8000);
    o.menuStillOpen = await visible('[data-testid="application-controls-menu-row"]');
    await page.keyboard.press('Escape');
    voice.delayMs = 800;
    assert(o.menuStillOpen, 'the menu was open when the words arrived');
  });

  await runCase('VI-15', 'cancelled while the microphone is still opening: the late stream is stopped at once', async o => {
    await clearBox();
    const requests = voice.requests;
    for (const [name, cancel, restore] of [
      ['notice-cancel', () => page.locator('[data-testid="application-microphone-notice-cancel"]').click(), async () => undefined],
      ['conversation-change', () => frame.locator('#b').click(), () => frame.locator('#a').click()],
      ['chat-closed', () => frame.locator('#close').click(), openChat],
    ]) {
      const opened = await openedTracks();
      // The instrumented getUserMedia waits 2.5 s before it asks the browser, as a slow device or a first prompt would.
      await page.evaluate(() => { window.__micMode = 'slow'; });
      await inApp('agent-chat-mic').click();
      await waitFor('starting, with the notice', async () => (await micName()) === 'Starting microphone...' && visible(notice), 2000);
      const tracksAtCancel = (await openedTracks()) - opened;
      await cancel();
      await waitFor('the notice gone', async () => !(await visible(notice)), 1000);
      await waitFor('the late stream arrived', async () => (await openedTracks()) === opened + 1, 8000);
      await waitFor('and was stopped', async () => (await liveTracks()) === 0, 1000);
      await page.evaluate(() => { window.__micMode = null; });
      await restore();
      await idle(`idle after ${name}`);
      o[name] = { tracksAtCancel, tracksArrivedAfter: (await openedTracks()) - opened, liveTracks: await liveTracks(), box: await boxText() };
      assert(tracksAtCancel === 0 && o[name].box === '', `${name}: ${JSON.stringify(o[name])}`);
    }
    o.transcriptions = voice.requests - requests;
    assert(o.transcriptions === 0, `a cancelled start was transcribed: ${o.transcriptions}`);
    // The window is free again: the next dictation works.
    await dictate();
    await waitFor('the words after the cancelled starts', async () => (await boxText()) === SPOKEN, 10000);
    o.nextDictation = await boxText();
  });

  await runCase('VI-10', 'refused: timer, hidden page, covered page, another launch, a second dictation', async o => {
    await clearBox();
    const refusedStart = async () => {
      const messages = await frame.evaluate(() => window.__messages.map(m => m.payload.update));
      return messages.filter(update => update.kind === 'ended' && update.text === null).length;
    };
    const after = async (name, meanwhile) => {
      const tracks = await openedTracks();
      const refusedBefore = await refusedStart();
      await frame.locator('#later').click();
      // Nothing may touch the pages until the request has been refused: a script call would count as a user action.
      const startedAt = Date.now();
      await meanwhile();
      await sleep(Math.max(0, 7500 - (Date.now() - startedAt)));
      o[name] = { tracksOpened: (await openedTracks()) - tracks, refusals: (await refusedStart()) - refusedBefore, liveTracks: await liveTracks() };
      assert(o[name].tracksOpened === 0 && o[name].liveTracks === 0 && o[name].refusals === 1 && !(await visible(notice)), `${name}: ${JSON.stringify(o[name])}`);
    };
    await after('timer', async () => undefined);
    await after('covered-and-typed-in-configure', async () => {
      await sleep(3000);
      await menuAction('configure');
      await sleep(2000);
      await page.keyboard.press('Shift');
      await page.locator('[data-testid="application-configure-panel"]').click({ position: { x: 5, y: 5 } });
    });
    await page.keyboard.press('Escape');
    await waitFor('panel closed', async () => !(await visible('[data-testid="application-configure-panel"]')));
    await after('hidden', async () => {
      await page.locator('[data-nav-key="agents"]:visible, :text-is("Agents"):visible').first().click();
      await sleep(5000);
      await page.locator('main').first().click({ position: { x: 300, y: 300 } });
    });
    await page.locator('[data-test="running-application-row"]').first().click();
    await waitFor('back in the app', async () => page.url().includes('view=app'));
    frame = await readyFrame();
    await openChat();
    const tracks = await openedTracks();
    await frame.locator('#a').click();
    const countBefore = await frame.evaluate(() => window.__messages.length);
    await frame.evaluate(() => window.__byHand({ kind: 'start', dictationId: 'other-launch' }, { iframeLaunchId: 'not-this-launch' }));
    await sleep(1500);
    o['another-launch'] = { tracksOpened: (await openedTracks()) - tracks, answers: (await frame.evaluate(() => window.__messages.length)) - countBefore };
    assert(o['another-launch'].tracksOpened === 0 && o['another-launch'].answers === 0, JSON.stringify(o['another-launch']));
    await record();
    const openedWhileRecording = await openedTracks();
    await frame.evaluate(() => window.__byHand({ kind: 'start', dictationId: 'second-one' }));
    await sleep(1000);
    o.second = { tracksOpened: (await openedTracks()) - openedWhileRecording,
      answer: await frame.evaluate(() => window.__messages.map(m => m.payload.update).find(u => u.dictationId === 'second-one')), stillRecording: await liveTracks() };
    await page.locator('[data-testid="application-microphone-notice-cancel"]').click();
    await idle('idle');
    assert(o.second.tracksOpened === 0 && o.second.answer?.kind === 'ended' && o.second.answer.text === null && o.second.stillRecording === 1, JSON.stringify(o.second));
  });

  await runCase('VI-11', 'full screen: the notice is there, and in the desktop window stands under the Esc note', async o => {
    const bothNotes = () => page.evaluate(() => Object.fromEntries(['application-full-screen-esc-note', 'application-microphone-notice'].map((id) => {
      const box = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
      return [id, box ? { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) } : null];
    })));
    const inFullScreen = async name => {
      await menuAction('fullScreen');
      await waitFor('full screen', () => page.evaluate(() => document.fullscreenElement === document.documentElement));
      await record();
      o[name] = await bothNotes();
      await shot(`VI-11-full-screen-${name}`);
      await page.locator('[data-testid="application-microphone-notice-cancel"]').click();
      await idle('idle after Cancel in full screen');
      await page.evaluate(() => document.exitFullscreen().catch(() => undefined));
      await waitFor('left full screen', async () => !(await page.evaluate(() => document.fullscreenElement)));
    };
    await inFullScreen('browser');
    // Only the desktop window shows its own "Press Esc" note (for 3 s), so this window stands in for the desktop shell:
    // it is its own node's window, the node is up, and every other shell call does nothing.
    const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
    const browserPage = page;
    const browserFrame = frame;
    try {
      await desktopContext.grantPermissions(['microphone'], { origin: frontendUrl });
      await standIns(desktopContext);
      await desktopContext.addInitScript(nodeUrl => {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const known = {
          getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: nodeUrl, nodeType: 'embedded', createdAt: now, updatedAt: now }] }),
          getWindowContext: async () => ({ windowId: 1, entryId: 'embedded-local' }),
          checkServerHealth: async () => ({ status: 'ok' }),
          getServerStatus: async () => ({ status: 'running', baseUrl: nodeUrl, urls: {} }),
          getNodeAccessStates: async () => ({ 'embedded-local': 'connected' }),
          getAppLocale: async () => 'en',
        };
        window.electronAPI = new Proxy(known, { get: (target, key) => (key in target ? target[key] : (key.startsWith('on') ? () => () => undefined : async () => undefined)) });
      }, backendUrl);
      page = await desktopContext.newPage();
      page.on('pageerror', error => evidence.browserErrors.push(`pageerror (desktop window): ${error.message}`));
      page.on('console', message => consoleLines.push(message.text()));
      await enterApp(applicationId);
      frame = await readyFrame();
      await openChat();
      await inFullScreen('desktop');
    } finally {
      page = browserPage;
      frame = browserFrame;
      await desktopContext.close();
    }
    const note = o.desktop['application-full-screen-esc-note'];
    const notice = o.desktop['application-microphone-notice'];
    assert(o.browser['application-microphone-notice'] && !o.browser['application-full-screen-esc-note'], JSON.stringify(o.browser));
    assert(note && notice && notice.y >= note.y + note.height && Math.abs((note.x + note.width / 2) - (notice.x + notice.width / 2)) <= 1, JSON.stringify(o.desktop));
  });

  await runCase('VI-12', 'keyboard: the microphone and Cancel work without a pointer; names and status roles', async o => {
    await inApp('agent-chat-input').click();
    await page.keyboard.press('Tab');
    o.focused = await frame.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    await page.keyboard.press('Enter');
    await waitFor('recording by keyboard', async () => (await liveTracks()) === 1 && visible(notice), 10000);
    o.focusedWhileRecording = await frame.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    o.roles = { notice: await page.locator('[data-testid="application-microphone-notice-slot"]').getAttribute('role'), chatStatus: await inApp('agent-chat-voice-status').getAttribute('role') };
    await page.keyboard.press('Space');
    await waitFor('words by keyboard', async () => (await boxText()).includes(SPOKEN), 10000);
    await record();
    const cancel = page.locator('[data-testid="application-microphone-notice-cancel"]');
    await cancel.focus();
    o.cancelName = (await cancel.innerText()).trim();
    await page.keyboard.press('Enter');
    await idle('idle after keyboard Cancel');
    assert(o.focused === 'agent-chat-mic' && o.focusedWhileRecording === 'agent-chat-mic' && o.roles.notice === 'status' && o.roles.chatStatus === 'status' && o.cancelName === 'Cancel', JSON.stringify(o));
  });

  await runCase('VI-16', 'the message box fits what is dictated: it grows without a scrollbar and is one line again after Send', async o => {
    // autobyteus-59: the box is measured in the application page as it is, then with the page styling `border-box`.
    await openChat();
    const size = () => frame.evaluate(() => {
      const box = document.querySelector('[data-testid="agent-chat-input"]');
      return { height: box.getBoundingClientRect().height, clientHeight: box.clientHeight, scrollHeight: box.scrollHeight };
    });
    // Long enough to wrap onto several lines of the panel, short enough to stay under the box's limit.
    const sentence = `${SPOKEN} and list every open question. `.repeat(3).trim();
    let borderBox = null;
    for (const kind of ['content-box', 'border-box']) {
      if (kind === 'border-box') borderBox = await frame.addStyleTag({ content: '*{box-sizing:border-box}' });
      const measured = o[kind] = {};
      await clearBox();
      measured.empty = await size();
      voice.text = sentence;
      try { await dictate(); } finally { voice.text = undefined; }
      await waitFor('the sentence in the box', async () => (await boxText()) === sentence, 10000);
      measured.dictated = await size();
      await shot(`VI-16-${kind}-dictated`);
      await inApp('agent-chat-send').click();
      await waitFor('sent', async () => (await boxText()) === '');
      measured.sent = await size();
      for (const [name, state] of Object.entries(measured)) {
        assert(state.scrollHeight <= state.clientHeight, `${kind}, ${name}: the text is higher than the box ${JSON.stringify(state)}`);
      }
      assert(measured.empty.height >= 44 && measured.empty.height <= 45, `${kind}: the empty box is ${measured.empty.height} px`);
      assert(measured.dictated.height > measured.empty.height + 20, `${kind}: the box did not grow ${JSON.stringify(measured)}`);
      assert(measured.sent.height === measured.empty.height, `${kind}: ${measured.sent.height} px after Send`);
    }
    await borderBox.evaluate(element => element.remove());
  });

  await runCase('VI-13', 'an application built with the released SDK: no microphone, nothing about dictation', async o => {
    const requestsBefore = consoleLines.filter(line => /voice-input/i.test(line)).length;
    await enterApp(releasedApplicationId);
    const released = await readyFrame(releasedApplicationId);
    await released.locator('[data-testid="agent-chat-launcher"]').click();
    await waitFor('its chat', () => released.locator('[data-testid="agent-chat-input"]').isVisible());
    await sleep(1500);
    o.releasedSdkRef = releasedSdkRef;
    o.microphones = await released.locator('[data-testid="agent-chat-mic"]').count();
    o.messages = await released.evaluate(() => window.__messages.length);
    o.hostLogLines = consoleLines.filter(line => /voice-input/i.test(line)).length - requestsBefore;
    await released.locator('[data-testid="agent-chat-input"]').fill('typed as before');
    o.typed = await released.locator('[data-testid="agent-chat-input"]').inputValue();
    await shot('VI-13-released-sdk-app');
    assert(o.microphones === 0 && o.messages === 0 && o.hostLogLines === 0 && o.typed === 'typed as before', JSON.stringify(o));
  });

  await runCase('VI-14', 'the spoken words are in no console line and in neither server log', async o => {
    const logs = await Promise.all(['backend.log', 'frontend.log'].map(name => fs.readFile(path.join(outputDir, name), 'utf8')));
    o.consoleLines = consoleLines.length;
    o.voiceConsoleLines = [...new Set(consoleLines.filter(line => /voice-input/i.test(line)).map(line => line.replace(/[0-9a-f-]{8,}/g, '…')))].slice(0, 8);
    assert(!consoleLines.some(line => line.includes(SPOKEN)) && !logs.some(log => log.includes(SPOKEN)), 'the words were logged');
  });

  // Expected, with their causes: the favicon on the dev server; VI-01's own attempt to use the microphone from the page;
  // VI-05's refused transcription; the chat's live connection to the stand-in conversation after VI-02's Send (no such run
  // on the node).
  const EXPECTED = [/console: Failed to load resource: .*favicon/, /console: Permissions policy violation: microphone is not allowed in this document\./,
    /console: Failed to load resource: the server responded with a status of 500/,
    /console: WebSocket connection to 'ws:\/\/127\.0\.0\.1:\d+\/.*voice-a.*' failed/];
  evidence.unexpectedBrowserErrors = evidence.browserErrors.filter(line => !EXPECTED.some(pattern => pattern.test(line)));
  assert(evidence.unexpectedBrowserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.unexpectedBrowserErrors)}`);
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
