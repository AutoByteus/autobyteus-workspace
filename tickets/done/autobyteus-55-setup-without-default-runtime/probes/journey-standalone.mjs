// API-19 (AC-011): the standalone application host with the real codex CLI. Signed out: it refuses to start with
// ApplicationSetupRequiredError. Signed in (control): the same package starts.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const ROOT = '/home/autobyteus/workspace/autobyteus-55';
const serverRoot = `${ROOT}/autobyteus-server-ts`;
const scratch = '/root/.autobyteus-e2e/a55';
const { buildConfigurationProbePackage } = await import(pathToFileURL(`${serverRoot}/tests/fixtures/application-configuration/build-package.mjs`).href);

const run = async (label, signedIn) => {
  const root = fs.mkdtempSync(path.join(scratch, `world-standalone-${label}-`));
  const dataRoot = path.join(root, 'data');
  const home = path.join(root, 'home');
  const codexHome = path.join(root, 'codex-home');
  for (const folder of [dataRoot, home, codexHome]) fs.mkdirSync(folder);
  if (signedIn) fs.symlinkSync('/root/.codex/auth.json', path.join(codexHome, 'auth.json'));
  fs.writeFileSync(path.join(dataRoot, '.env'), 'APP_ENV=test\n');
  const { packageRoot, manifestPath } = buildConfigurationProbePackage({ destination: path.join(root, 'package'), applicationId: 'standalone-probe', runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna' });
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.executionResourceSlots[0].required = true;
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const entry = path.join(root, 'host.mjs');
  fs.writeFileSync(entry, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(`${serverRoot}/dist/index.js`).href)};
try {
  const host = await startStandaloneApplicationHost(${JSON.stringify({ packageRoot, localApplicationId: 'standalone-probe', appDataDir: dataRoot, host: '127.0.0.1', port: 0 })});
  process.send({ kind: 'ready' });
  process.on('message', async (message) => { if (message === 'close') { await host.close(); process.exit(0); } });
} catch (error) {
  process.send({ kind: 'refused', name: error.name, message: String(error.message).slice(0, 600), issues: (error.issues ?? []).map((i) => ({ code: i.code, scope: i.scope, slotKey: i.slotKey, memberAddress: i.memberAddress, cause: i.cause })) });
  process.exit(92);
}
`);
  const host = spawn(process.execPath, [entry], { cwd: serverRoot, env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, APP_ENV: 'test', AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', CODEX_HOME: codexHome }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  let logs = '';
  host.stdout.on('data', (chunk) => { logs += chunk; });
  host.stderr.on('data', (chunk) => { logs += chunk; });
  const started = Date.now();
  const message = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ kind: 'timeout' }), 240000);
    host.on('message', (value) => { clearTimeout(timer); resolve(value); });
    host.once('exit', (code) => { setTimeout(() => { clearTimeout(timer); resolve({ kind: 'exit', code }); }, 500); });
  });
  if (message.kind === 'ready') host.send('close');
  const code = host.exitCode ?? await new Promise((resolve) => { const timer = setTimeout(() => { host.kill('SIGKILL'); resolve('killed'); }, 20000); host.once('exit', (value) => { clearTimeout(timer); resolve(value); }); });
  fs.rmSync(path.join(codexHome, 'auth.json'), { force: true });
  fs.rmSync(root, { recursive: true, force: true });
  return { label, codexSignedIn: signedIn, outcome: message, exitCode: code, seconds: Math.round((Date.now() - started) / 1000), logTail: logs.split('\n').filter((line) => /SetupRequired|authentication|cannot|refus/i.test(line)).slice(-6) };
};

const result = { startedAt: new Date().toISOString(), signedOut: await run('signed-out', false), signedIn: await run('signed-in', true) };
console.log(JSON.stringify(result, null, 2));
const ok = result.signedOut.outcome.kind === 'refused' && result.signedOut.outcome.name === 'ApplicationSetupRequiredError' && result.signedIn.outcome.kind === 'ready';
console.log(ok ? 'RESULT PASS: refused with ApplicationSetupRequiredError when signed out; starts when signed in' : 'RESULT FAIL');
process.exit(ok ? 0 : 1);
