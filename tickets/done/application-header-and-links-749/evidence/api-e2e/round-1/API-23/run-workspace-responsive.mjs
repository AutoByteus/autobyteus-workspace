#!/usr/bin/env node
// API-23 harness (autobyteus-749 API/E2E, temporary): the workspace-responsive probe needs a running app at --base-url.
// This starts what it needs, all owned by this run: a built node on a free port with a temp data root (applications on,
// the configuration probe package imported, so its application section can enter an app), the Nuxt dev server on a free
// port, then the probe against it with Playwright's Chromium (never the user's Chrome), then stops both.
//   node run-workspace-responsive.mjs <repo root> <output dir> <chromium executable>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const [root, outputDir, chromiumPath] = process.argv.slice(2);
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const { attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);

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
  return exited(child) ? `terminated:${child.pid}` : `still-running:${child.pid}`;
};
const waitFor = async (label, check, timeoutMs = 120000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) { if (await check()) return; await sleep(500); }
  throw new Error(`Timed out waiting for ${label}`);
};

await fs.mkdir(outputDir, { recursive: true });
const record = { startedAt: new Date().toISOString(), cleanup: {} };
let backend; let frontend; let ownedRoot; let exitCode = 1;
try {
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'workspace-responsive-749-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  await fs.mkdir(dataRoot, { recursive: true });
  const [backendPort, frontendPort] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  Object.assign(record, { ownedRoot, backendUrl, frontendUrl });
  const backendEnv = { ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');
  const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package') });

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    if (!response.ok || body.errors?.length) throw new Error(`GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  await graphql('mutation { setApplicationsEnabled(enabled: true) { __typename } }');
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  record.applications = (await graphql('{ listApplications { id localApplicationId } }')).listApplications.map(app => app.localApplicationId);

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  }, 300000);
  // Warm the dev server's first compile so the probe's first page is not the cold one.
  await fetch(`${frontendUrl}/workspace`).catch(() => undefined);
  await sleep(5000);

  const probe = spawn(process.execPath, [path.join(webDir, 'tests/e2e/workspace-responsive-probe.mjs'),
    `--base-url=${frontendUrl}`, `--output-dir=${path.join(outputDir, 'probe')}`, `--browser-executable=${chromiumPath}`, '--fail-on-console-error'],
    { cwd: webDir, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
  const probeLog = createWriteStream(path.join(outputDir, 'probe.log'));
  probe.stdout.pipe(probeLog); probe.stderr.pipe(probeLog);
  exitCode = await new Promise(resolve => probe.on('close', code => resolve(code ?? 1)));
  record.probeExitCode = exitCode;
} catch (error) {
  record.error = error?.stack || String(error);
  process.stderr.write(`${record.error}\n`);
} finally {
  record.cleanup.frontend = await stop(frontend);
  record.cleanup.backend = await stop(backend);
  if (ownedRoot) { await fs.rm(ownedRoot, { recursive: true, force: true }); record.cleanup.ownedRoot = 'removed'; }
  record.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'harness.json'), `${JSON.stringify(record, null, 2)}\n`);
  process.stdout.write(`${exitCode === 0 ? 'Pass' : 'Fail'}: ${outputDir}\n`);
  process.exit(exitCode === 0 ? 0 : 1);
}
