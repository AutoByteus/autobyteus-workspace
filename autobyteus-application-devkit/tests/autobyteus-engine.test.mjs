import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  closeWithinTimeout,
  ProcessShutdownTimeoutError,
} from '../dist/development/development-process-lifetime.js';
import { resolveAutoByteusInstallation } from '../dist/engine/autobyteus-installation.js';
import {
  checkMinimumAutobyteusVersion,
  startEngineHost,
  validateWithEngine,
} from '../dist/engine/autobyteus-engine-controller.js';
import {
  createFakeInstallation,
  createFakeServerFolder,
  FAKE_INSTALLATION_VERSION,
  isProcessAlive,
  pidFromLog,
  readEngineLog,
} from './helpers/fake-autobyteus.mjs';
import {
  commandLine,
  openTerminalWindow,
  terminalWindowSkipReason,
} from './helpers/terminal-window.mjs';

const testsRoot = path.dirname(fileURLToPath(import.meta.url));
const parentScript = path.join(testsRoot, 'helpers', 'engine-host-parent.mjs');
const runnerScript = path.join(testsRoot, '..', 'dist', 'engine', 'autobyteus-engine-runner.js');

const tempDirectory = async (name) => fs.mkdtemp(path.join(os.tmpdir(), `abx-engine-${name}-`));

const resolveFake = async (fake) => resolveAutoByteusInstallation({
  explicitPath: fake.location,
  environment: {},
});

const validateInput = { packageRoot: '/unused/package', localApplicationId: 'sample-app' };
const hostInput = {
  packageRoot: '/unused/package',
  localApplicationId: 'sample-app',
  appDataDir: '/unused/data',
  host: '127.0.0.1',
  port: 4321,
  publicBaseUrl: null,
};

const waitUntil = async (condition, label, timeoutMs = 10_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(`Timed out waiting for ${label}.`);
};

const captureConsole = async (work) => {
  const lines = [];
  const originalLog = console.log;
  const originalError = console.error;
  console.log = (...args) => lines.push(args.join(' '));
  console.error = (...args) => lines.push(args.join(' '));
  try {
    return { result: await work(), lines };
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }
};

test('minimum check orders beta releases and names both versions on refusal', () => {
  const location = '/Applications/AutoByteus.app';
  checkMinimumAutobyteusVersion({ installedVersion: '1.5.15-beta.7', minimumVersion: '1.5.15-beta.7', location });
  checkMinimumAutobyteusVersion({ installedVersion: '1.5.15', minimumVersion: '1.5.15-beta.7', location });
  checkMinimumAutobyteusVersion({ installedVersion: '1.5.15-beta.10', minimumVersion: '1.5.15-beta.7', location });
  assert.throws(
    () => checkMinimumAutobyteusVersion({ installedVersion: '1.5.14', minimumVersion: '1.5.15-beta.8', location }),
    /needs AutoByteus 1\.5\.15-beta\.8 or later; \/Applications\/AutoByteus\.app is 1\.5\.14\. Update AutoByteus\./,
  );
  assert.throws(
    () => checkMinimumAutobyteusVersion({ installedVersion: '1.5.15-beta.6', minimumVersion: '1.5.15-beta.7', location }),
    /Update AutoByteus/,
  );
  assert.throws(
    () => checkMinimumAutobyteusVersion({ installedVersion: 'not-a-version', minimumVersion: '1.5.15', location }),
    /Could not understand the AutoByteus version/,
  );
});

test('validate runs the engine check in a separate process and reports the installation version', async () => {
  const root = await tempDirectory('validate');
  const fake = await createFakeInstallation(root);
  const installation = await resolveFake(fake);

  const { lines } = await captureConsole(() => validateWithEngine(installation, validateInput));

  assert.deepEqual(lines, [`Using AutoByteus ${FAKE_INSTALLATION_VERSION} at ${fake.location}`]);
  const log = await readEngineLog(fake.logPath);
  assert.equal(log.length, 1);
  assert.match(log[0], /^validate sample-app pid=\d+$/);
  assert.notEqual(pidFromLog(log, 'validate'), process.pid);
  assert.equal(isProcessAlive(pidFromLog(log, 'validate')), false, 'no engine process is left');
});

test('validate rejects with the engine message when the engine refuses the package', async () => {
  const root = await tempDirectory('validate-refused');
  const fake = await createFakeInstallation(root, {
    behavior: { validateError: "Standalone application 'sample-app' is invalid: not portable." },
  });
  const installation = await resolveFake(fake);

  await captureConsole(async () => {
    await assert.rejects(
      () => validateWithEngine(installation, validateInput),
      new Error("Standalone application 'sample-app' is invalid: not portable."),
    );
  });
  assert.equal(isProcessAlive(pidFromLog(await readEngineLog(fake.logPath), 'validate')), false);
});

test('a server folder runs under the developer Node with no version line and no minimum check', async () => {
  const root = await tempDirectory('server-folder');
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'));
  const installation = await resolveFake(fake);

  const { lines } = await captureConsole(() => validateWithEngine(
    installation,
    validateInput,
    { minimumAutobyteusVersion: '99.0.0' },
  ));

  assert.deepEqual(lines, [`Using the AutoByteus server at ${fake.location}`]);
  assert.equal((await readEngineLog(fake.logPath)).length, 1);
});

test('an installation older than the minimum is refused before the engine is imported', async () => {
  const root = await tempDirectory('too-old');
  const fake = await createFakeInstallation(root, { version: '1.5.14' });
  const installation = await resolveFake(fake);

  await captureConsole(async () => {
    await assert.rejects(
      () => validateWithEngine(installation, validateInput, { minimumAutobyteusVersion: '1.5.15-beta.7' }),
      new RegExp(`needs AutoByteus 1\\.5\\.15-beta\\.7 or later; ${fake.location.replaceAll('.', '\\.')} is 1\\.5\\.14\\. Update AutoByteus\\.`),
    );
    await assert.rejects(
      () => startEngineHost(installation, hostInput, { minimumAutobyteusVersion: '1.5.15-beta.7' }),
      /Update AutoByteus/,
    );
  });
  assert.deepEqual(await readEngineLog(fake.logPath), [], 'the engine entry was never called');
});

test('host starts, passes the input to the engine and stops by IPC with one close and a clean exit', async () => {
  const root = await tempDirectory('host-stop');
  const fake = await createFakeInstallation(root);
  const installation = await resolveFake(fake);

  const { result: host } = await captureConsole(() => startEngineHost(installation, hostInput));
  assert.equal(host.url, 'http://127.0.0.1:4321');
  assert.equal(host.autobyteusVersion, FAKE_INSTALLATION_VERSION);
  const startLog = await readEngineLog(fake.logPath);
  assert.equal(startLog[0].replace(/pid=\d+/, 'pid=N'), 'start pid=N port=4321 data=/unused/data');
  const enginePid = pidFromLog(startLog, 'start');
  assert.equal(isProcessAlive(enginePid), true);

  await host.stop();
  await host.stop();

  assert.equal(isProcessAlive(enginePid), false, 'engine process ended');
  assert.deepEqual(
    (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')),
    [`close pid=${enginePid}`],
    'close ran exactly once',
  );
});

test('an engine that exits before it is ready is a failure that names the exit code', async () => {
  const root = await tempDirectory('exit-before-ready');
  const fake = await createFakeInstallation(root, { behavior: { exitBeforeReady: true } });
  const installation = await resolveFake(fake);

  await captureConsole(async () => {
    await assert.rejects(
      () => startEngineHost(installation, hostInput),
      /The AutoByteus engine at .* exited before it was ready \(exit code 3\)\./,
    );
  });
});

test('an executable that cannot start is a failure, not a hang', async () => {
  const root = await tempDirectory('no-executable');
  const fake = await createFakeInstallation(root);
  const installation = { ...(await resolveFake(fake)), executable: path.join(root, 'missing-executable') };

  await assert.rejects(
    () => validateWithEngine(installation, validateInput),
    /Could not start the AutoByteus engine at .*ENOENT/,
  );
});

test('an engine that crashes after ready is reported through exited; stop then does nothing', async () => {
  const root = await tempDirectory('crash');
  const fake = await createFakeInstallation(root, { behavior: { crashAfterReady: true } });
  const installation = await resolveFake(fake);

  const { result: host } = await captureConsole(() => startEngineHost(installation, hostInput));
  const error = await host.exited;

  assert.match(error.message, /The AutoByteus engine stopped unexpectedly \(exit code 5\)\./);
  await host.stop();
});

test('stop does not report the engine as crashed', async () => {
  const root = await tempDirectory('stop-not-crash');
  const fake = await createFakeInstallation(root);
  const installation = await resolveFake(fake);
  const { result: host } = await captureConsole(() => startEngineHost(installation, hostInput));

  let reported = false;
  void host.exited.then(() => { reported = true; });
  await host.stop();
  await new Promise((resolve) => setTimeout(resolve, 100));

  assert.equal(reported, false);
});

test('an engine that never finishes closing is force-killed after the stop timeout', async () => {
  const root = await tempDirectory('hang');
  const fake = await createFakeInstallation(root, { behavior: { hangOnClose: true } });
  const installation = await resolveFake(fake);
  const { result: host } = await captureConsole(() => startEngineHost(installation, hostInput, { stopTimeoutMs: 400 }));
  const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');

  const { lines } = await captureConsole(() => host.stop());

  assert.equal(isProcessAlive(enginePid), false, 'force-killed');
  assert.match(lines.join('\n'), /did not close within 400ms\. It was force-stopped\./);
});

const pendingTimers = () => process.getActiveResourcesInfo().filter((resource) => resource === 'Timeout').length;

test('closeWithinTimeout: a close that finishes in time resolves and leaves no timer pending', async () => {
  const timersBefore = pendingTimers();

  await closeWithinTimeout(async () => undefined, 'The thing', 60_000);

  assert.equal(pendingTimers(), timersBefore);
});

test('closeWithinTimeout: a close that never finishes rejects with a ProcessShutdownTimeoutError naming the label and the budget', async () => {
  await assert.rejects(
    closeWithinTimeout(() => new Promise(() => undefined), 'The thing', 20),
    (error) => {
      assert.ok(error instanceof ProcessShutdownTimeoutError);
      assert.ok(error instanceof Error);
      assert.equal(error.name, 'ProcessShutdownTimeoutError');
      assert.equal(error.message, 'The thing did not close within 20ms.');
      return true;
    },
  );
});

test('closeWithinTimeout: a close that fails with another error rejects with that same error and leaves no timer pending', async () => {
  const failure = new Error('close failed');
  const timersBefore = pendingTimers();

  await assert.rejects(
    closeWithinTimeout(async () => { throw failure; }, 'The thing', 60_000),
    (error) => {
      assert.equal(error, failure);
      return true;
    },
  );

  assert.equal(pendingTimers(), timersBefore);
});

test('closeWithinTimeout: without a budget the close gets 15000 ms', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const closing = closeWithinTimeout(() => new Promise(() => undefined), 'The thing');
  let settled = false;
  closing.then(() => { settled = true; }, () => { settled = true; });

  t.mock.timers.tick(14_999);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(settled, false, 'still waiting 1 ms before the default budget');

  t.mock.timers.tick(1);
  await assert.rejects(closing, { name: 'ProcessShutdownTimeoutError', message: 'The thing did not close within 15000ms.' });
});

test('the runner gives up on a host that never closes after its own 10 s budget, before the controller would force-kill', { timeout: 40_000 }, async () => {
  const root = await tempDirectory('runner-budget');
  const fake = await createFakeInstallation(root, { behavior: { hangOnClose: true } });
  const installation = await resolveFake(fake);
  const { result: host } = await captureConsole(() => startEngineHost(installation, hostInput));
  const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');

  const startedAt = Date.now();
  const { lines } = await captureConsole(() => host.stop());
  const elapsed = Date.now() - startedAt;

  assert.ok(elapsed >= 9_000 && elapsed < 14_000, `the runner's 10 s budget ended the stop, not the controller's 15 s (took ${elapsed}ms)`);
  assert.equal(isProcessAlive(enginePid), false);
  assert.doesNotMatch(lines.join('\n'), /force-stopped/);
  assert.deepEqual((await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')), [`close pid=${enginePid}`]);
});

const startParent = async (fake) => {
  const parent = spawn(process.execPath, [parentScript, fake.location], {
    detached: true, // its own process group, like a terminal's foreground job
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  parent.stdout.on('data', (chunk) => { output += chunk; });
  parent.stderr.on('data', (chunk) => { output += chunk; });
  const exited = new Promise((resolve) => parent.on('exit', (code, signal) => resolve({ code, signal })));
  await waitUntil(() => output.includes('READY'), `READY (output: ${output})`);
  return { parent, exited, output: () => output };
};

test('Ctrl-C: SIGINT to the process group closes the host once and leaves no process', async () => {
  const root = await tempDirectory('ctrl-c');
  const fake = await createFakeInstallation(root);
  const { parent, exited, output } = await startParent(fake);
  const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');
  assert.equal(isProcessAlive(enginePid), true);

  process.kill(-parent.pid, 'SIGINT');
  const exit = await exited;

  assert.deepEqual(exit, { code: 0, signal: null }, output());
  assert.match(output(), /STOPPED/);
  await waitUntil(() => !isProcessAlive(enginePid), 'the engine process to end');
  assert.deepEqual(
    (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')),
    [`close pid=${enginePid}`],
  );
});

test('terminal close with the terminal gone: the host closes once, the engine process and the devkit exit, no process is left', { skip: terminalWindowSkipReason, timeout: 150_000 }, async () => {
  // The stand-in `start` runs as a job in a real pseudo-terminal; closing the terminal hangs up
  // the session (SIGHUP, more than once) and every later write to it fails with EIO. The host
  // logs while it closes, as the real one does.
  const fake = await createFakeInstallation(await tempDirectory('terminal-close'), { behavior: { writeOnClose: true } });
  const window = await openTerminalWindow(commandLine(process.execPath, parentScript, fake.location), 'READY');
  try {
    const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');
    const devkitPid = Number(spawnSync('ps', ['-o', 'ppid=', '-p', String(enginePid)], { encoding: 'utf8' }).stdout.trim());
    assert.equal(isProcessAlive(enginePid), true);
    assert.equal(isProcessAlive(devkitPid), true);

    await window.closeWindow();

    await waitUntil(() => !isProcessAlive(enginePid) && !isProcessAlive(devkitPid), 'the engine process and the devkit to end', 30_000);
    assert.deepEqual(
      (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')),
      [`close pid=${enginePid}`],
    );
  } finally {
    window.kill();
  }
});

test('terminal close with an engine that never finishes closing: the devkit stays to force-kill it, then exits', { skip: terminalWindowSkipReason, timeout: 150_000 }, async () => {
  // The engine's event loop is blocked in close(), so only the devkit's force-kill (after the
  // controller's 15 s wait) ends it. A devkit that died at once on SIGHUP would orphan it.
  const fake = await createFakeInstallation(await tempDirectory('terminal-close-wedged'), { behavior: { blockOnClose: true } });
  const window = await openTerminalWindow(commandLine(process.execPath, parentScript, fake.location), 'READY');
  try {
    const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');
    const devkitPid = Number(spawnSync('ps', ['-o', 'ppid=', '-p', String(enginePid)], { encoding: 'utf8' }).stdout.trim());

    await window.closeWindow();

    await waitUntil(() => !isProcessAlive(enginePid) && !isProcessAlive(devkitPid), 'the force-killed engine process and the devkit to end', 40_000);
    assert.deepEqual(
      (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')),
      [`close pid=${enginePid}`],
    );
  } finally {
    window.kill();
  }
});

test('a write error on the runner\'s stdout during close does not end the close', async () => {
  // The runner is started directly with a stdout pipe whose reading end is then destroyed: the
  // host's log lines written during close() fail with EPIPE, as they do on a closed terminal.
  const fake = await createFakeServerFolder(path.join(await tempDirectory('stdout-error'), 'autobyteus-server-ts'), { writeOnClose: true });
  const runner = spawn(process.execPath, [runnerScript, '--kind', 'serverFolder'], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
  const events = [];
  const exited = new Promise((resolve) => runner.on('exit', (code, signal) => resolve({ code, signal })));
  runner.on('message', (message) => {
    events.push(message.event);
    if (message.event === 'engine') {
      runner.send({ command: 'run', operation: 'host', serverRoot: fake.serverRoot, ...hostInput }, () => undefined);
    }
  });
  await waitUntil(() => events.includes('ready'), `the host to be ready (${events})`);

  runner.stdout.destroy();
  runner.send({ command: 'stop' }, () => undefined);

  assert.deepEqual(await exited, { code: 0, signal: null });
  assert.ok(events.includes('closed'), `the runner reported the close (${events})`);
  assert.equal((await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')).length, 1);
});

test('SIGTERM to the devkit stops the host once through IPC', async () => {
  const root = await tempDirectory('sigterm');
  const fake = await createFakeInstallation(root);
  const { parent, exited, output } = await startParent(fake);
  const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');

  parent.kill('SIGTERM');
  const exit = await exited;

  assert.deepEqual(exit, { code: 0, signal: null }, output());
  await waitUntil(() => !isProcessAlive(enginePid), 'the engine process to end');
  assert.equal((await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')).length, 1);
});

test('a devkit killed outright still closes the host: the lost IPC channel starts the close', async () => {
  const root = await tempDirectory('kill-9');
  const fake = await createFakeInstallation(root);
  const { parent, exited } = await startParent(fake);
  const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');

  process.kill(parent.pid, 'SIGKILL');
  await exited;

  await waitUntil(() => !isProcessAlive(enginePid), 'the engine process to end');
  assert.deepEqual(
    (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('close')),
    [`close pid=${enginePid}`],
  );
});

test('an engine crash ends the stand-in start command with an error', async () => {
  const root = await tempDirectory('crash-start');
  const fake = await createFakeInstallation(root, { behavior: { crashAfterReady: true } });
  const { exited, output } = await startParent(fake);

  const exit = await exited;

  assert.notEqual(exit.code, 0);
  assert.match(output(), /The AutoByteus engine stopped unexpectedly \(exit code 5\)\./);
});
