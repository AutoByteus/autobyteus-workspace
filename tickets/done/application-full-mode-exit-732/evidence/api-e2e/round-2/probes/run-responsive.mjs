// API/E2E temporary runner (autobyteus-732 API-34): a probe-owned node with the configuration fixture app and a Nuxt dev
// server, then the repository's workspace-responsive-probe against it. Test data only.
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const [root, outputDir, browserExecutable] = process.argv.slice(2);
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const start = (cmd, args, cwd, env, log) => { const out = createWriteStream(log); const c = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.pipe(out); c.stderr.pipe(out); return c; };
const stop = async c => { if (!c || c.exitCode !== null) return; try { process.kill(-c.pid, 'SIGTERM'); } catch {} await Promise.race([new Promise(r => c.once('close', r)), sleep(8000)]); try { process.kill(-c.pid, 'SIGKILL'); } catch {} };
const until = async (fn, ms = 300000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn().catch(() => false)) return; await sleep(300); } throw new Error('timeout'); };
await fs.mkdir(outputDir, { recursive: true });
const owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'responsive-732-')));
const dataRoot = path.join(owned, 'server-data');
let backend, frontend, code = 1;
try {
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, f), { recursive: true });
  const [bp, fp] = await Promise.all([port(), port()]);
  const backendUrl = `http://127.0.0.1:${bp}`, frontendUrl = `http://127.0.0.1:${fp}`;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const pkg = buildConfigurationProbePackage({ destination: path.join(owned, 'package') });
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(bp), '--data-dir', dataRoot], serverDir,
    access.withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
      AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' }),
    path.join(outputDir, 'backend.log'));
  await until(() => fetch(`${backendUrl}/rest/health`).then(r => r.ok));
  const gql = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: access.ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json()).data;
  await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(fp)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl, AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: access.probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await until(() => fetch(`${frontendUrl}/applications`).then(r => r.ok));
  for (const route of ['/applications', '/workspace', '/agents']) { await fetch(`${frontendUrl}${route}`).catch(() => null); await sleep(2000); }
  const probe = spawn(process.execPath, [path.join(webDir, 'tests/e2e/workspace-responsive-probe.mjs'), `--base-url=${frontendUrl}`, `--output-dir=${path.join(outputDir, 'probe')}`,
    `--browser-executable=${browserExecutable}`, '--screenshots=failures'], { cwd: webDir, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
  const log = createWriteStream(path.join(outputDir, 'probe.log')); probe.stdout.pipe(log); probe.stderr.pipe(log);
  code = await new Promise(r => probe.once('close', r));
} finally {
  await stop(frontend); await stop(backend);
  await fs.rm(owned, { recursive: true, force: true });
  console.log(`probe exit ${code}`);
  process.exitCode = code;
}
