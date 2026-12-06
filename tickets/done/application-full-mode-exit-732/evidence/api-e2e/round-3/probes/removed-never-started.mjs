// API/E2E temporary probe (autobyteus-732 AF-002 reproduction): import an application package, never enter the app,
// remove the package, restart the node. Run with the clone root: base and branch. Test data only.
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const [root, outputDir, variant] = process.argv.slice(2); // variant 'entered': Enter the app once before the removal
const serverDir = path.join(root, 'autobyteus-server-ts');
const access = await import(pathToFileURL(path.join(root, 'autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
await fs.mkdir(outputDir, { recursive: true });
const owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'af002-')));
const dataRoot = path.join(owned, 'data');
const result = { root, steps: [] };
const startNode = async (label) => {
  const bp = await port(); const url = `http://127.0.0.1:${bp}`;
  const log = path.join(outputDir, `${label}.log`); const out = createWriteStream(log);
  const c = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(bp), '--data-dir', dataRoot], {
    cwd: serverDir, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: access.withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' }) });
  c.stdout.pipe(out); c.stderr.pipe(out);
  const end = Date.now() + 180000; let healthy = false;
  while (Date.now() < end && c.exitCode === null) { if (await fetch(`${url}/rest/health`).then(r => r.ok).catch(() => false)) { healthy = true; break; } await sleep(300); }
  return { c, url, healthy, exitCode: c.exitCode, log };
};
const stopNode = async ({ c }) => { if (c.exitCode !== null) return; try { process.kill(-c.pid, 'SIGTERM'); } catch {} await Promise.race([new Promise(r => c.once('close', r)), sleep(10000)]); try { process.kill(-c.pid, 'SIGKILL'); } catch {} };
const gql = async (url, query, variables) => (await (await fetch(`${url}/graphql`, { method: 'POST', headers: access.ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json());
let node;
try {
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, f), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), 'APP_ENV=development\n');
  const pkg = buildConfigurationProbePackage({ destination: path.join(owned, 'package') });
  node = await startNode('first-start');
  result.steps.push({ step: 'first start', healthy: node.healthy });
  const imported = await gql(node.url, 'mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const packageId = imported.data.importApplicationPackage.find(p => p.packageId !== 'built-in:applications' && p.packageId)?.packageId ?? imported.data.importApplicationPackage.at(-1).packageId;
  result.steps.push({ step: 'import', errors: imported.errors ?? null, packages: imported.data.importApplicationPackage.map(p => p.packageId) });
  result.applicationsAfterImport = await fs.readdir(path.join(dataRoot, 'applications')).catch(() => []);
  const listed = (await gql(node.url, '{ listApplications { id localApplicationId } }')).data.listApplications.filter(a => a.localApplicationId === 'configuration-probe');
  if (variant === 'entered') {
    const appId = listed[0].id;
    const r = await fetch(`${node.url}/rest/applications/${encodeURIComponent(appId)}/backend/ensure-ready`, { method: 'POST', headers: access.ownerHeaders() });
    result.steps.push({ step: 'enter (ensure-ready)', status: r.status });
    result.dbAfterEnter = await fs.stat(path.join(dataRoot, 'applications', 'configuration-probe', 'db', 'platform.sqlite')).then(() => true, () => false);
  }
  const userPackageId = (await gql(node.url, '{ applicationPackages { packageId sourceKind source } }')).data?.applicationPackages?.find(p => p.source === pkg.packageRoot)?.packageId ?? packageId;
  const removed = await gql(node.url, 'mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }', { id: userPackageId });
  result.steps.push({ step: 'remove package (app never entered)', appListedBefore: listed.length, errors: removed.errors ?? null });
  result.applicationsAfterRemove = await fs.readdir(path.join(dataRoot, 'applications')).catch(() => []);
  await stopNode(node);
  node = await startNode('second-start');
  result.steps.push({ step: 'restart', healthy: node.healthy, exitCode: node.exitCode });
  const text = await fs.readFile(node.log, 'utf8');
  result.secondStartError = (text.match(/Error: Startup presence[^\n]*/) ?? [null])[0];
  await sleep(8000);
  result.aliveAfter8s = node.c.exitCode === null;
  if (result.aliveAfter8s) {
    result.listedAfterRestart = (await gql(node.url, '{ listApplications { id localApplicationId } }')).data?.listApplications?.filter(a => a.localApplicationId === 'configuration-probe').length;
    result.applicationsAfterRestart = await fs.readdir(path.join(dataRoot, 'applications')).catch(() => []);
  }
  result.result = node.healthy && result.aliveAfter8s ? 'node started' : 'node did not start';
} catch (e) { result.error = e.stack; } finally {
  if (node) await stopNode(node);
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
  await fs.rm(owned, { recursive: true, force: true });
}
