// Real-node journey harness for autobyteus-55 API/E2E (temporary probe code, outside the repository).
// A probe-owned built node (own data root, HOME, CODEX_HOME), a probe-owned Nuxt dev server, headless Chromium with the
// owner credential. The runtime CLIs are the REAL codex and claude on this host:
//   - Codex: CODEX_HOME is an empty folder of this run (a really signed-out Codex). `signInCodex()` links the host
//     account's auth.json into it (never read, copied or printed); `signOutCodex()` removes the link.
//   - Claude: a wrapper in front of the real `claude`, choosing the signed-out private config folder or the host's own
//     configuration from a state file.
// A native model is an OpenAI-compatible loopback server announced as LM Studio (no provider spend).
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export const ROOT = '/home/autobyteus/workspace/autobyteus-55';
export const SCRATCH = '/root/.autobyteus-e2e/a55';
export const TICKET = `${ROOT}/tickets/in-progress/autobyteus-55-setup-without-default-runtime`;
export const webDir = `${ROOT}/autobyteus-web`;
export const serverDir = `${ROOT}/autobyteus-server-ts`;
const require = createRequire(`${webDir}/package.json`);
export const { chromium } = require('playwright-core');
const access = await import(pathToFileURL(`${webDir}/tests/e2e/fixtures/probe-node-access.mjs`).href);
export const { attachToBrowserContext, ownerHeaders, withNodeCredential, redactCredentials } = access;
access.attachToProbeProcess();

export const NATIVE_KEY = 'setup-fixture-model';
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const test = (id) => `[data-testid="${id}"]`;
export const assert = (condition, message) => { if (!condition) throw new Error(message); };
export const waitFor = async (description, fn, timeoutMs = 90000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
export const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
export const portFree = (port) => new Promise((resolve) => {
  const socket = net.createServer();
  socket.once('error', () => resolve(false));
  socket.listen(port, '127.0.0.1', () => socket.close(() => resolve(true)));
});
const exited = (child) => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath, flags = 'w') => {
  const log = createWriteStream(logPath, { flags });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  return child;
};
export const stop = async (child) => {
  if (!child || exited(child)) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  await Promise.race([new Promise((resolve) => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
};

/** The OpenAI-compatible stand-in for LM Studio: one model, one short streamed answer; it records what was asked. */
export const startLmStudio = async () => {
  const chatRequests = [];
  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    chatRequests.push({ at: new Date().toISOString(), path: req.url, body: JSON.parse(raw) });
    const base = { id: `chat-${chatRequests.length}`, object: 'chat.completion.chunk', created: 1, model: NATIVE_KEY };
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: 'OK, the stand-in model answered.' }, finish_reason: null }] })}\n\n`);
    res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
    res.end('data: [DONE]\n\n');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    chatRequests,
    close: () => { server.closeAllConnections(); return new Promise((resolve) => server.close(() => resolve())); },
  };
};

/**
 * One owned environment. `options`:
 *   browser: true (default) sets BROWSER to a recorder, so the node can "open a browser"; false leaves it unset.
 *   codex: 'signedOut' (default) | 'signedIn' ; claude: 'signedOut' (default) | 'signedIn'
 *   envLines: extra lines of the node's data-root .env ; env: extra node environment
 */
export const createWorld = async (label, outputDir, options = {}) => {
  await fs.mkdir(outputDir, { recursive: true });
  const owned = await fs.mkdtemp(path.join(SCRATCH, `world-${label}-`));
  const dataRoot = path.join(owned, 'server-data');
  const home = path.join(owned, 'home');
  const codexHome = path.join(owned, 'codex-home');
  const claudeSignedOut = path.join(owned, 'claude-signed-out');
  const claudeState = path.join(owned, 'claude-state');
  for (const folder of ['db', 'logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  for (const folder of [home, codexHome, claudeSignedOut]) await fs.mkdir(folder, { recursive: true });

  const claudeReal = execFileSync('bash', ['-lc', 'command -v claude']).toString().trim();
  const wrapper = path.join(owned, 'claude-wrapper');
  await fs.writeFile(claudeState, options.claude ?? 'signedOut');
  await fs.writeFile(wrapper, [
    '#!/bin/sh',
    '# signed-out: a private empty config folder; signedIn: the host account\'s own configuration (read-only commands only).',
    `if [ "$(cat ${claudeState})" = "signedIn" ]; then`,
    `  exec env -u CLAUDE_CONFIG_DIR HOME=/root ${claudeReal} "$@"`,
    'fi',
    `exec env CLAUDE_CONFIG_DIR=${claudeSignedOut} ${claudeReal} "$@"`,
    '',
  ].join('\n'), { mode: 0o755 });

  const browserRecord = path.join(owned, 'browser-opened.txt');
  const recorder = path.join(owned, 'browser-recorder');
  await fs.writeFile(recorder, `#!/bin/sh\nprintf '%s\\n' "$1" >> ${browserRecord}\n`, { mode: 0o755 });

  const lmStudio = await startLmStudio();
  const databasePath = path.join(dataRoot, 'db', 'probe.db');
  const databaseUrl = pathToFileURL(databasePath).href;
  const [backendPort, frontendPort] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? '/tmp', LANG: 'C.UTF-8',
    APP_ENV: 'development', DB_TYPE: 'sqlite', DATABASE_URL: databaseUrl, AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_LOG_DIR: path.join(dataRoot, 'logs'), AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_MEMORY_DIR: path.join(dataRoot, 'memory'), AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    CODEX_HOME: codexHome, CLAUDE_CODE_EXECUTABLE_PATH: wrapper, LMSTUDIO_HOSTS: lmStudio.origin,
    ...(options.browser === false ? {} : { BROWSER: recorder }),
    ...(options.env ?? {}),
  };
  await fs.writeFile(path.join(dataRoot, '.env'),
    // ENABLE_APPLICATIONS: the user's "Applications" switch, which a node that starts without any application keeps off.
    ['APP_ENV=development', 'DB_TYPE=sqlite', `DATABASE_URL=${databaseUrl}`, `AUTOBYTEUS_SERVER_HOST=${backendUrl}`, 'ENABLE_APPLICATIONS=true', ...(options.envLines ?? [])].join('\n') + '\n');

  const hostAuth = '/root/.codex/auth.json';
  const world = { label, owned, dataRoot, home, codexHome, backendUrl, frontendUrl, lmStudio, outputDir, browserRecord, backendEnv, backend: null, frontend: null, browser: null };

  world.signInCodex = async () => { await fs.symlink(hostAuth, path.join(codexHome, 'auth.json')); };
  world.signOutCodex = async () => { await fs.rm(path.join(codexHome, 'auth.json'), { force: true }); };
  world.setClaude = async (state) => { await fs.writeFile(claudeState, state); };
  if (options.codex === 'signedIn') await world.signInCodex();

  execFileSync('corepack', ['pnpm', '-C', serverDir, 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'],
    { cwd: ROOT, env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'pipe' });

  world.startBackend = async () => {
    world.backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
      serverDir, withNodeCredential(backendEnv), path.join(outputDir, `${label}-backend.log`), 'a');
    await waitFor('backend health', async () => {
      if (exited(world.backend)) throw new Error(`backend exited ${world.backend.exitCode}/${world.backend.signalCode}`);
      return fetch(`${backendUrl}/rest/health`).then((r) => r.ok).catch(() => false);
    }, 180000);
    world.backendStartedAt = Date.now();
  };
  world.stopBackend = async () => { await stop(world.backend); world.backend = null; };

  world.startFrontend = async () => {
    world.frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
      { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, `${label}-frontend.log`));
    await waitFor('frontend', async () => {
      if (exited(world.frontend)) throw new Error(`frontend exited ${world.frontend.exitCode}/${world.frontend.signalCode}`);
      return fetch(`${frontendUrl}/applications`).then((r) => r.ok).catch(() => false);
    }, 240000);
  };

  world.graphql = async (query, variables) => {
    const body = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors) throw new Error(`GraphQL: ${JSON.stringify(body.errors).slice(0, 600)}`);
    return body.data;
  };
  world.graphqlRaw = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json());
  world.rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  world.launchView = async (id) => (await world.rest('GET', `/applications/${encodeURIComponent(id)}/execution-resource-configurations`));
  world.applications = async () => (await world.graphql('{ listApplications { id localApplicationId name } }')).listApplications;
  world.importPackage = async (source) => world.graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source } });
  world.runtimeRows = async () => {
    const data = await world.graphql('{ agentRuntimeSignInBrowserAvailable agentRuntimes { runtimeKind installed installedVersion account { state } signInRoute operation { kind state error } checkedAt } }');
    return { signInBrowserAvailable: data.agentRuntimeSignInBrowserAvailable, runtimes: data.agentRuntimes };
  };
  world.runtimeRow = async (kind) => (await world.runtimeRows()).runtimes.find((row) => row.runtimeKind === kind);

  world.openStudio = async ({ locale = 'en', width = 1200, height = 800 } = {}) => {
    world.browser ??= await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const context = await world.browser.newContext({ viewport: { width, height }, locale: locale === 'en' ? 'en-US' : 'zh-CN', permissions: ['clipboard-read', 'clipboard-write'] });
    await attachToBrowserContext(context);
    await context.addInitScript((mode) => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', mode); }, locale);
    const page = await context.newPage();
    page.pageErrors = [];
    page.on('pageerror', (error) => page.pageErrors.push(error.message));
    return page;
  };
  world.openApplication = async (page, applicationId) => {
    await page.goto(`${frontendUrl}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForSelector(test('application-launch-setup-panel'), { timeout: 180000 });
  };

  world.close = async () => {
    await world.browser?.close().catch(() => {});
    await stop(world.frontend);
    await stop(world.backend);
    await lmStudio.close();
    await world.signOutCodex();
    await fs.rm(owned, { recursive: true, force: true });
  };
  return world;
};

/** The notice as the user reads it. */
export const readNotice = async (page) => {
  const all = async (id) => (await page.locator(test(id)).allInnerTexts()).map((row) => row.replace(/\s+/g, ' ').trim());
  return {
    title: await all('application-launch-readiness-title'),
    problem: await all('application-launch-readiness-problem'),
    effect: await all('application-launch-readiness-effect'),
    fixes: await all('application-launch-readiness-fixes'),
    reasonUnderEnter: await all('application-page-entry-reason'),
    enterDisabled: (await page.locator(test('application-page-enter')).count()) ? await page.locator(test('application-page-enter')).isDisabled() : null,
  };
};

export const writeResult = async (file, result) => {
  await fs.writeFile(file, `${redactCredentials(JSON.stringify(result, null, 2))}\n`);
};
