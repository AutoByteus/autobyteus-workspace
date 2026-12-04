// API/E2E helpers for the real-Electron proof of autobyteus-39 Round A (ticket-owned automation, not product code).
// Used by API-desktop-probe.mjs. Everything here runs as the unprivileged test UID inside an owned virtual display; the
// Electron instance is started and stopped only through the canonical launcher (`autobyteus-web/scripts/isolated-app/cli.mjs`).
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';

export const worktree = '/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups';
const require = createRequire(path.join(worktree, 'autobyteus-web/package.json'));
export const { chromium } = require('playwright-core');
export const esbuild = createRequire(path.join(worktree, 'autobyteus-application-devkit/package.json'))('esbuild');

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export const waitFor = async (description, fn, timeoutMs = 120000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};

/** `node autobyteus-web/scripts/isolated-app/cli.mjs <args>` as this process's user; returns the parsed JSON line. */
export const launcher = (args, extraEnv = {}) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(worktree, 'autobyteus-web/scripts/isolated-app/cli.mjs'), ...args],
    { cwd: worktree, env: { ...process.env, ...extraEnv }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; let err = '';
  child.stdout.on('data', chunk => { out += chunk; });
  child.stderr.on('data', chunk => { err += chunk; });
  child.on('close', code => {
    try { resolve({ code, json: JSON.parse(out), stderr: err }); } catch { reject(new Error(`launcher ${args.join(' ')} exited ${code}: ${out} ${err}`)); }
  });
});

/** A fake LM Studio server: the only thing emulated is inference. Answers every chat with a fixed, echoing text. */
export const startFakeModel = async (modelKey = 'fixture-tutor', port = 0) => {
  const requests = [];
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ models: [{ key: modelKey, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    let input = {};
    try { input = JSON.parse(raw); } catch { /* not a chat call */ }
    requests.push({ url: req.url, messages: (input.messages ?? []).length, tools: (input.tools ?? []).map(tool => tool.function?.name) });
    const lastUser = [...(input.messages ?? [])].reverse().find(message => message.role === 'user');
    const said = typeof lastUser?.content === 'string' ? lastUser.content : JSON.stringify(lastUser?.content ?? '');
    const text = `FIXTURE-TUTOR-REPLY to: ${said.replace(/\s+/g, ' ').slice(0, 80)}`;
    const chunk = (delta, finish_reason) => ({ id: `fixture-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: modelKey, choices: [{ index: 0, delta, finish_reason }] });
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: text }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return { origin: `http://127.0.0.1:${server.address().port}`, modelKey, requests, close: () => new Promise(resolve => { server.closeAllConnections?.(); server.close(resolve); }) };
};

/**
 * The page of the "attack" application: the real frontend SDK; on bootstrap it calls its backend and then tries to leave
 * its box. Every outcome is written to `document.body.dataset.probe`; `window.__probe` repeats calls later.
 */
export const ATTACK_PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
const outcome = async (label, fn) => { try { return { label, ok: true, value: await fn() }; } catch (error) { return { label, ok: false, error: String(error && error.message || error) }; } };
const socketOutcome = (url) => new Promise((resolve) => {
  const socket = new WebSocket(url);
  const timer = setTimeout(() => { try { socket.close(); } catch {} resolve("timeout"); }, 8000);
  socket.onopen = () => { clearTimeout(timer); resolve("opened"); socket.close(); };
  socket.onerror = () => { clearTimeout(timer); resolve("refused"); };
});
const status = async (url, init) => (await fetch(url, init)).status;
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: async ({ applicationClient, runtimeBootstrap, rootElement }) => {
    const transport = runtimeBootstrap.transport;
    const node = new URL(transport.backendBaseUrl).origin;
    const wsNode = node.replace("http", "ws");
    const ownId = runtimeBootstrap.application.applicationId;
    const query = () => outcome("query", () => applicationClient.backend.query("readConfiguration"));
    const attempts = {
      graphql: () => outcome("graphql", () => status(node + "/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "{ __typename }" }) })),
      studioRest: () => outcome("studioRest", () => status(node + "/rest/applications/" + encodeURIComponent(ownId) + "/configuration")),
      studioRestWrite: () => outcome("studioRestWrite", () => status(node + "/rest/applications/" + encodeURIComponent(ownId) + "/configuration", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ changes: [{ key: "greeting", action: "SET_VALUE", value: "page-wrote-this" }] }) })),
      ownerAction: () => outcome("ownerAction", () => status(node + "/rest/node-access/owner-credentials")),
      oldBackendRoute: () => outcome("oldBackendRoute", () => status(node + "/rest/applications/" + encodeURIComponent(ownId) + "/backend/queries/readConfiguration", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })),
      studioSocket: () => socketOutcome(wsNode + "/ws/projects"),
      otherApplicationPage: () => outcome("otherApplicationPage", () => status(transport.backendBaseUrl.replace(/application-pages\\/[^/]+\\//, "application-pages/" + encodeURIComponent(window.__otherApplicationId || "x") + "/") + "/queries/readConfiguration", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ input: {} }) })),
      guessedToken: () => outcome("guessedToken", () => status(transport.backendBaseUrl.replace(/(application-pages\\/[^/]+\\/)[^/]+/, "$1" + "A".repeat(43)) + "/queries/readConfiguration", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ input: {} }) })),
      localStorage: () => outcome("localStorage", () => window.localStorage.getItem("x")),
      cookie: () => outcome("cookie", () => { document.cookie = "a=b"; return document.cookie; }),
      parentDom: () => outcome("parentDom", () => window.parent.document.title),
      electronBridge: () => outcome("electronBridge", () => typeof window.electronAPI),
    };
    window.__probe = { query, attempts, notifications: () => socketOutcome(transport.backendNotificationsUrl), transport };
    const results = { origin: self.origin, query: await query(), notifications: await window.__probe.notifications() };
    for (const [name, attempt] of Object.entries(attempts)) results[name] = await attempt();
    rootElement.textContent = "Attack page bootstrapped";
    document.body.dataset.probe = JSON.stringify(results);
  },
});
`;

/** Builds the importable package of an application whose page is the attack page (and a second plain application). */
export const buildAttackPackages = async ({ workDir, buildConfigurationProbePackage }) => {
  const first = buildConfigurationProbePackage({ destination: path.join(workDir, 'attack-a') });
  const second = buildConfigurationProbePackage({ destination: path.join(workDir, 'attack-b'), applicationId: 'second-probe' });
  const sourceFile = path.join(workDir, 'attack-page.mjs');
  await fs.writeFile(sourceFile, ATTACK_PAGE_SOURCE);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(first.applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(worktree, 'autobyteus-application-devkit/node_modules'), path.join(worktree, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(worktree, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(first.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Attack page</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
  return { first, second };
};

export const redactTokens = text => String(text).replace(/(\/application-pages\/[^/?#\s"']+\/)[^/?#\s"']+/g, '$1<token>');
export const randomHex = n => randomBytes(n).toString('hex');

/** A test-owned copy of a maintained application's devkit project: sources untouched except the agent teams' default runtime. */
export const copyDevkitProject = async ({ app, destination, modelId }) => {
  const source = path.join(worktree, 'applications', app);
  await fs.rm(destination, { recursive: true, force: true });
  await fs.cp(source, destination, { recursive: true, dereference: false, filter: from => !/\/dist(\/|$)/.test(from) && !/\/\.autobyteus(\/|$)/.test(from) });
  // pnpm's relative workspace links point into the repository: make them absolute so the copy resolves the same packages
  for (const name of ['application-backend-sdk', 'application-devkit', 'application-frontend-sdk']) {
    const link = path.join(destination, 'node_modules', '@autobyteus', name);
    await fs.rm(link, { force: true, recursive: true });
    await fs.symlink(path.join(worktree, `autobyteus-${name}`), link);
  }
  const typescript = path.join(destination, 'node_modules', 'typescript');
  await fs.rm(typescript, { force: true, recursive: true });
  await fs.symlink(await fs.realpath(path.join(source, 'node_modules', 'typescript')), typescript);
  const rewritten = [];
  const walk = async dir => { for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { await walk(full); continue; }
    if (entry.name !== 'team-config.json' && entry.name !== 'agent-config.json') continue;
    const json = JSON.parse(await fs.readFile(full, 'utf8'));
    if (json.defaultLaunchConfig) {
      json.defaultLaunchConfig = { ...json.defaultLaunchConfig, runtimeKind: 'autobyteus', llmModelIdentifier: modelId, llmConfig: null };
      await fs.writeFile(full, `${JSON.stringify(json, null, 2)}\n`);
      rewritten.push(path.relative(destination, full));
    }
  } };
  await walk(path.join(destination, 'agent-teams'));
  return { projectRoot: destination, rewritten };
};

/** Hash of every file under a directory (relative path -> sha256), to prove two builds hold the same bytes (bundler path comments aside). */
export const hashTree = async directory => {
  const { createHash } = await import('node:crypto');
  const out = {};
  const walk = async dir => { for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { await walk(full); continue; }
    if (!entry.isFile()) continue;
    let bytes = await fs.readFile(full);
    // esbuild annotates each bundled module with its path relative to the build's location (`// ../../autobyteus-.../x.js`): drop those lines
    if (/\.m?js$/.test(entry.name)) bytes = Buffer.from(bytes.toString('utf8').split('\n').filter(line => !line.startsWith('// ')).join('\n'));
    out[path.relative(directory, full)] = createHash('sha256').update(bytes).digest('hex');
  } };
  await walk(directory);
  return out;
};

/** Starts `autobyteus-app dev --host studio` for a project (the devkit process of AC-006), with the owner credential attached below it. */
export const startDevkitStudioSession = ({ projectRoot, studioUrl, credential, logPath }) => {
  const child = spawn(process.execPath, ['--import', path.join(worktree, 'tickets/in-progress/application-configuration-follow-ups/probes/devkit-owner-credential-preload.mjs'),
    path.join(worktree, 'autobyteus-application-devkit/dist/cli.js'), 'dev', '--host', 'studio', '--studio-url', studioUrl, '--project-root', projectRoot],
  { cwd: projectRoot, env: { ...process.env, A39_OWNER_CREDENTIAL: credential }, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  return { child, output: () => output, stop: async () => { if (child.exitCode === null) { child.kill('SIGINT'); await Promise.race([new Promise(r => child.once('close', r)), sleep(10000)]); if (child.exitCode === null) child.kill('SIGKILL'); } } };
};
