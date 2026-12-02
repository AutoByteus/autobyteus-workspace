// The devkit commands through the real CLI (`dist/cli.js`) with the engine boundary:
// which commands need an AutoByteus installation, what they say without one, and the
// `dev` loop (rebuild, restart, engine crash, Ctrl-C) against a fake engine.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { materializeApplicationTemplate, packApplicationProject } from '../dist/index.js';
import {
  createFakeInstallation,
  createFakeServerFolder,
  isProcessAlive,
  pidFromLog,
  readEngineLog,
} from './helpers/fake-autobyteus.mjs';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(packageRoot, 'dist', 'cli.js');
// Inside the package, so the starter's SDK imports resolve through the workspace node_modules.
const tempRoot = path.join(packageRoot, '.tmp-tests', `cli-engine-${process.pid}`);

let sharedHome;
before(async () => {
  await fs.mkdir(tempRoot, { recursive: true });
  sharedHome = await fs.mkdtemp(path.join(os.tmpdir(), 'abx-cli-home-'));
});
after(async () => {
  await fs.rm(tempRoot, { recursive: true, force: true });
  await fs.rm(sharedHome, { recursive: true, force: true });
});

// No installation discoverable: no environment variable, no standard location on this
// platform (a fresh HOME, no LOCALAPPDATA).
const cleanEnvironment = () => {
  const environment = { ...process.env, HOME: sharedHome, USERPROFILE: sharedHome };
  delete environment.AUTOBYTEUS_INSTALLATION;
  delete environment.LOCALAPPDATA;
  return environment;
};

const createStarter = async (name) => {
  const target = path.join(tempRoot, `${name}-${Date.now()}`, 'sample-app');
  await materializeApplicationTemplate({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  await packApplicationProject({ projectRoot: target });
  return target;
};

const runCli = (args, cwd, environment = cleanEnvironment()) => spawnSync(
  process.execPath,
  [cliPath, ...args],
  { cwd, env: environment, encoding: 'utf8', timeout: 60_000 },
);

const validatePackageArgs = ['validate', '--package-root', 'dist/importable-package'];

const waitUntil = async (condition, label, timeoutMs = 30_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail(`Timed out waiting for ${label}.`);
};

const assertNoStackTrace = (result) => {
  assert.doesNotMatch(result.stderr, /^\s+at /m, `unexpected stack trace:\n${result.stderr}`);
};

test('pack needs no AutoByteus installation, with standalone enabled', async () => {
  const project = await createStarter('pack');
  await fs.rm(path.join(project, 'dist'), { recursive: true, force: true });

  const result = runCli(['pack'], project);

  assert.equal(result.status, 0, result.stderr);
  await fs.access(path.join(project, 'dist/importable-package/applications/sample-app/application.json'));
});

test('validate --target package passes without an installation', async () => {
  const project = await createStarter('target-package');

  const result = runCli([...validatePackageArgs, '--target', 'package'], project);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Package is valid/);
  assert.doesNotMatch(result.stdout, /Using AutoByteus/);
});

test('validate (standalone check), start and dev refuse without an installation, with the fix and no stack trace', async () => {
  const project = await createStarter('no-installation');
  for (const args of [validatePackageArgs, ['start'], ['dev', '--no-open']]) {
    const result = runCli(args, project);
    assert.equal(result.status, 1, `${args[0]}: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /No AutoByteus installation found\. Install AutoByteus/, args[0]);
    assert.match(result.stderr, /--autobyteus <path>/, args[0]);
    assert.match(result.stderr, /AUTOBYTEUS_INSTALLATION/, args[0]);
    assertNoStackTrace(result);
  }
});

test('validate runs the engine check in the given installation and names it', async () => {
  const project = await createStarter('validate-engine');
  const fake = await createFakeInstallation(path.join(tempRoot, 'validate-engine-install'));

  const result = runCli([...validatePackageArgs, '--autobyteus', fake.location], project);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, new RegExp(`Using AutoByteus 99\\.0\\.0 at ${fake.location.replaceAll('.', '\\.')}`));
  assert.match(result.stdout, /Package is valid/);
  assert.equal((await readEngineLog(fake.logPath)).filter((line) => line.startsWith('validate sample-app')).length, 1);
});

test('AUTOBYTEUS_INSTALLATION selects the installation, and a built server folder needs no version', async () => {
  const project = await createStarter('validate-env');
  const fake = await createFakeServerFolder(path.join(tempRoot, 'validate-env-server', 'autobyteus-server-ts'));

  const result = runCli(validatePackageArgs, project, { ...cleanEnvironment(), AUTOBYTEUS_INSTALLATION: fake.location });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Using the AutoByteus server at /);
});

test('validate fails with the engine message and exit code 1 when the engine refuses the package', async () => {
  const project = await createStarter('validate-refused');
  const fake = await createFakeInstallation(path.join(tempRoot, 'validate-refused-install'), {
    behavior: { validateError: "Standalone application 'sample-app' is invalid: defaultLaunchConfig is not portable." },
  });

  const result = runCli([...validatePackageArgs, '--autobyteus', fake.location], project);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Standalone application 'sample-app' is invalid: defaultLaunchConfig is not portable\./);
  assertNoStackTrace(result);
});

test('an installation older than the devkit minimum is refused before any engine work, by validate and start', async () => {
  const project = await createStarter('too-old');
  const fake = await createFakeInstallation(path.join(tempRoot, 'too-old-install'), { version: '1.0.0' });

  for (const args of [[...validatePackageArgs], ['start']]) {
    const result = runCli([...args, '--autobyteus', fake.location], project);
    assert.equal(result.status, 1, `${args[0]}: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /This devkit needs AutoByteus \S+ or later; .* is 1\.0\.0\. Update AutoByteus\./);
    assertNoStackTrace(result);
  }
  assert.deepEqual(await readEngineLog(fake.logPath), []);
});

const spawnCli = (args, cwd) => {
  const child = spawn(process.execPath, [cliPath, ...args], {
    cwd,
    env: cleanEnvironment(),
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const exited = new Promise((resolve) => child.on('exit', (code, signal) => resolve({ code, signal })));
  return { child, exited, output: () => output };
};

test('start serves through the engine and Ctrl-C stops the host once and leaves no process', async () => {
  const project = await createStarter('start');
  const fake = await createFakeInstallation(path.join(tempRoot, 'start-install'));
  const { child, exited, output } = spawnCli(['start', '--autobyteus', fake.location, '--port', '4601'], project);
  await waitUntil(() => output().includes('Standalone application ready: http://127.0.0.1:4601'), `start ready (${output()})`);
  const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');
  assert.equal(isProcessAlive(enginePid), true);

  process.kill(-child.pid, 'SIGINT');

  assert.deepEqual(await exited, { code: 0, signal: null }, output());
  await waitUntil(() => !isProcessAlive(enginePid), 'the engine process to end');
  assert.deepEqual(
    (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')),
    [`close pid=${enginePid}`],
  );
});

test('dev packs, serves through the engine, restarts the host on a source change and stops cleanly', async () => {
  const project = await createStarter('dev');
  const fake = await createFakeInstallation(path.join(tempRoot, 'dev-install'));
  const { child, exited, output } = spawnCli(['dev', '--no-open', '--autobyteus', fake.location, '--port', '4602'], project);
  await waitUntil(() => output().includes('Standalone application ready: http://127.0.0.1:4602'), `dev ready (${output()})`);
  const firstPid = pidFromLog(await readEngineLog(fake.logPath), 'start');

  const appSource = path.join(project, 'src/frontend/app.ts');
  await fs.appendFile(appSource, '\n// edited\n');
  await waitUntil(async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length === 2, `a second host (${output()})`);
  const log = await readEngineLog(fake.logPath);
  const secondPid = Number(log.filter((line) => line.startsWith('start'))[1].match(/pid=(\d+)/)[1]);
  assert.notEqual(secondPid, firstPid);
  assert.equal(isProcessAlive(firstPid), false, 'the previous host was closed before the restart');
  assert.deepEqual(log.filter((line) => line.startsWith('close')), [`close pid=${firstPid}`]);

  process.kill(-child.pid, 'SIGINT');

  assert.deepEqual(await exited, { code: 0, signal: null }, output());
  await waitUntil(() => !isProcessAlive(secondPid), 'the second engine process to end');
  assert.deepEqual(
    (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')).sort(),
    [`close pid=${firstPid}`, `close pid=${secondPid}`].sort(),
  );
});

test('dev reports an engine crash, keeps watching and starts a new host on the next change', async () => {
  const project = await createStarter('dev-crash');
  const fake = await createFakeInstallation(path.join(tempRoot, 'dev-crash-install'), { behavior: { crashAfterReady: true } });
  const { child, exited, output } = spawnCli(['dev', '--no-open', '--autobyteus', fake.location, '--port', '4603'], project);
  await waitUntil(() => output().includes('The AutoByteus engine stopped unexpectedly (exit code 5).'), `crash report (${output()})`);
  assert.equal(child.exitCode, null, 'dev is still running');

  await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\n// edited\n');
  await waitUntil(async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length === 2, `a new host (${output()})`);

  process.kill(-child.pid, 'SIGINT');
  assert.deepEqual(await exited, { code: 0, signal: null }, output());
});

test('start exits 1 when the engine stops by itself', async () => {
  const project = await createStarter('start-crash');
  const fake = await createFakeInstallation(path.join(tempRoot, 'start-crash-install'), { behavior: { crashAfterReady: true } });
  const { exited, output } = spawnCli(['start', '--autobyteus', fake.location, '--port', '4604'], project);

  const exit = await exited;

  assert.equal(exit.code, 1, output());
  assert.match(output(), /The AutoByteus engine stopped unexpectedly \(exit code 5\)\./);
});
