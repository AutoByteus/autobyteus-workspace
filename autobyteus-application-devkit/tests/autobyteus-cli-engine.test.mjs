import { copyPlainProject } from './helpers/plain-project.mjs';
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
import { packApplicationProject } from '../dist/index.js';
import {
  createFakeInstallation,
  createFakeServerFolder,
  isProcessAlive,
  pidFromLog,
  readEngineLog,
} from './helpers/fake-autobyteus.mjs';
import {
  commandLine,
  openTerminalWindow,
  terminalWindowSkipReason,
} from './helpers/terminal-window.mjs';
import { SLOW_WATCHER_NOTICE, SLOW_WATCHER_UP_NOTICE } from './helpers/slow-watcher-hooks.mjs';
import { linkStarterToolchain } from './helpers/starter-toolchain.mjs';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(packageRoot, 'dist', 'cli.js');
const slowWatcherUrl = new URL('./helpers/slow-watcher.mjs', import.meta.url).href;
// Inside the package, so the starter's SDK imports resolve through the workspace node_modules.
const tempRoot = path.join(packageRoot, '.tmp-tests', `cli-engine-${process.pid}`);

let sharedHome;
// Every command a test starts in its own process group. A failed assertion must not leave one
// running: its open pipes would keep this test file (and the whole suite) from ever finishing.
const startedCommands = [];
before(async () => {
  await fs.mkdir(tempRoot, { recursive: true });
  sharedHome = await fs.mkdtemp(path.join(os.tmpdir(), 'abx-cli-home-'));
});
after(async () => {
  for (const child of startedCommands) {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
  await fs.rm(tempRoot, { recursive: true, force: true });
  await fs.rm(sharedHome, { recursive: true, force: true });
});

// No installation discoverable from the environment: no AUTOBYTEUS_INSTALLATION, a fresh HOME,
// no LOCALAPPDATA. The machine's own standard locations (/Applications/AutoByteus.app on a Mac
// with AutoByteus installed) are kept out by `runCli` below, not by the environment.
const cleanEnvironment = () => {
  const environment = { ...process.env, HOME: sharedHome, USERPROFILE: sharedHome };
  delete environment.AUTOBYTEUS_INSTALLATION;
  delete environment.LOCALAPPDATA;
  return environment;
};

const createStarter = async (name) => {
  const target = path.join(tempRoot, `${name}-${Date.now()}`, 'sample-app');
  await copyPlainProject({
    targetDirectory: target,
    applicationId: 'sample-app',
    applicationName: 'Sample App',
  });
  // `pack` and `dev` type-check the starter: its config's type import needs the devkit in its node_modules.
  await linkStarterToolchain(target);
  await packApplicationProject({ projectRoot: target });
  return target;
};

// The CLI with no standard install location (helpers/cli-without-standard-locations.mjs), so
// "no installation" holds on any machine. `spawnCli` below runs the real `dist/cli.js`; every
// command it starts names its installation with --autobyteus.
const cliWithoutStandardLocationsPath = path.join(packageRoot, 'tests', 'helpers', 'cli-without-standard-locations.mjs');
const runCli = (args, cwd, environment = cleanEnvironment()) => spawnSync(
  process.execPath,
  [cliWithoutStandardLocationsPath, ...args],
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

// Every `dev` run here has a late file watcher (helpers/slow-watcher.mjs), so a case that
// relies on how soon the watcher is up fails every time, not only on a loaded machine.
// `dev` prints "ready" (and reports an engine crash) before its watcher exists, and the watcher
// ignores what is already on disk: a case edits a source file only after `watcherIsUp`.
const spawnCli = (args, cwd) => {
  const faults = args[0] === 'dev' ? ['--import', slowWatcherUrl] : [];
  const child = spawn(process.execPath, [...faults, cliPath, ...args], {
    cwd,
    env: cleanEnvironment(),
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  startedCommands.push(child);
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const exited = new Promise((resolve) => child.on('exit', (code, signal) => resolve({ code, signal })));
  return { child, exited, output: () => output };
};

const watcherIsUp = (output, label) => waitUntil(
  () => output().includes(SLOW_WATCHER_UP_NOTICE),
  `${label}: the file watcher to be up (${output()})`,
);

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

  await watcherIsUp(output, 'dev');
  const appSource = path.join(project, 'src/frontend/app.ts');
  await fs.appendFile(appSource, '\n// edited\n');
  await waitUntil(async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length === 2, `a second host (${output()})`);
  const log = await readEngineLog(fake.logPath);
  const secondPid = Number(log.filter((line) => line.startsWith('start'))[1].match(/pid=(\d+)/)[1]);
  assert.notEqual(secondPid, firstPid);
  assert.equal(isProcessAlive(firstPid), false, 'the previous host was closed before the restart');
  assert.ok(output().includes(SLOW_WATCHER_NOTICE), 'the late watcher was applied to this run');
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

  await watcherIsUp(output, 'dev after the crash');
  await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\n// edited\n');
  await waitUntil(async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length === 2, `a new host (${output()})`);
  assert.ok(output().includes(SLOW_WATCHER_NOTICE), 'the late watcher was applied to this run');

  process.kill(-child.pid, 'SIGINT');
  assert.deepEqual(await exited, { code: 0, signal: null }, output());
});

test('Ctrl-C on dev and on start force-stops an engine whose close never yields, and leaves no process', async () => {
  // The engine's event loop is blocked in close(): neither its own 10 s budget nor any signal
  // can end it. The controller's 15 s wait then force-kills it, inside the command's budget.
  const runOne = async (command, port) => {
    const project = await createStarter(`wedge-${command}`);
    const wedged = { blockOnClose: true };
    // `dev` registers its Ctrl-C handler only after its file watcher is up, a moment after it
    // prints "ready". So `dev` starts with a normal engine, and once the watcher is up a source
    // change restarts it into a wedged one; once that restart is ready, the handler is in place.
    const fake = await createFakeInstallation(path.join(tempRoot, `wedge-${command}-install`), {
      behavior: command === 'dev' ? {} : wedged,
    });
    const extra = command === 'dev' ? ['--no-open'] : [];
    const { child, exited, output } = spawnCli([command, ...extra, '--autobyteus', fake.location, '--port', String(port)], project);
    const readyLine = `Standalone application ready: http://127.0.0.1:${port}`;
    const readyCount = () => output().split(readyLine).length - 1;
    await waitUntil(() => readyCount() === 1, `${command} ready (${output()})`);
    if (command === 'dev') {
      await watcherIsUp(output, 'dev');
      await fs.writeFile(path.join(fake.serverRoot, 'behavior.json'), JSON.stringify(wedged));
      await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\n// edited\n');
      await waitUntil(() => readyCount() === 2, `dev restarted into the wedged engine (${output()})`, 60_000);
    }
    const starts = (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start'));
    const enginePid = Number(starts.at(-1).match(/pid=(\d+)/)[1]);
    assert.equal(isProcessAlive(enginePid), true);

    process.kill(-child.pid, 'SIGINT');

    const exit = await exited;
    return { command, exit, output: output(), enginePid };
  };

  const runs = await Promise.all([runOne('dev', 4605), runOne('start', 4606)]);

  assert.ok(runs[0].output.includes(SLOW_WATCHER_NOTICE), 'the late watcher was applied to the dev run');
  for (const { command, exit, output, enginePid } of runs) {
    assert.deepEqual(exit, { code: 0, signal: null }, `${command}: ${output}`);
    assert.match(output, /The AutoByteus engine did not close within 15000ms\. It was force-stopped\./, command);
    assert.doesNotMatch(output, /Application process did not close/, command);
    await waitUntil(() => !isProcessAlive(enginePid), `${command}: the engine process to end`, 5_000);
  }
});

test('closing the terminal that runs dev or start closes the host once and leaves no process', { skip: terminalWindowSkipReason, timeout: 150_000 }, async () => {
  // Each command runs as a job in a real pseudo-terminal that is then closed: SIGHUP to the
  // devkit and the engine process, and every later write to the terminal fails.
  const runOne = async (command, port) => {
    const project = await createStarter(`terminal-${command}`);
    const fake = await createFakeInstallation(path.join(tempRoot, `terminal-${command}-install`), { behavior: { writeOnClose: true } });
    const extra = command === 'dev' ? ['--no-open'] : [];
    const line = `cd ${commandLine(project)} && ${commandLine(process.execPath, cliPath, command, ...extra, '--autobyteus', fake.location, '--port', String(port))}`;
    const window = await openTerminalWindow(line, `Standalone application ready: http://127.0.0.1:${port}`, { env: cleanEnvironment() });
    try {
      const enginePid = pidFromLog(await readEngineLog(fake.logPath), 'start');
      const devkitPid = Number(spawnSync('ps', ['-o', 'ppid=', '-p', String(enginePid)], { encoding: 'utf8' }).stdout.trim());
      assert.equal(isProcessAlive(devkitPid), true, `${command}: the devkit is running`);

      await window.closeWindow();

      await waitUntil(() => !isProcessAlive(enginePid) && !isProcessAlive(devkitPid), `${command}: the engine process and the devkit to end`, 40_000);
      assert.deepEqual(
        (await readEngineLog(fake.logPath)).filter((entry) => entry.startsWith('close')),
        [`close pid=${enginePid}`],
        command,
      );
    } finally {
      window.kill();
    }
  };

  await Promise.all([runOne('dev', 4607), runOne('start', 4608)]);
});

test('start exits 1 when the engine stops by itself', async () => {
  const project = await createStarter('start-crash');
  const fake = await createFakeInstallation(path.join(tempRoot, 'start-crash-install'), { behavior: { crashAfterReady: true } });
  const { exited, output } = spawnCli(['start', '--autobyteus', fake.location, '--port', '4604'], project);

  const exit = await exited;

  assert.equal(exit.code, 1, output());
  assert.match(output(), /The AutoByteus engine stopped unexpectedly \(exit code 5\)\./);
});

// The project's `tsc --watch` that `dev` started: a child of the CLI process running TypeScript's `tsc`.
const typeCheckWatchPids = (cliPid) => spawnSync('ps', ['-A', '-o', 'pid=,ppid=,command='], { encoding: 'utf8' }).stdout
  .split('\n')
  .map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/))
  .filter((match) => match && Number(match[2]) === cliPid && /typescript\/bin\/tsc .*--watch/.test(match[3]))
  .map((match) => Number(match[1]));

test('AC-003: dev type-checks beside the reload: a saved type error is printed and the app still reloads, the fix clears it, and an application.json edit refreshes the declarations, as any watched save does (CR-002)', async () => {
  const project = await createStarter('dev-typecheck');
  const fake = await createFakeInstallation(path.join(tempRoot, 'dev-typecheck-install'));
  const { child, exited, output } = spawnCli(['dev', '--no-open', '--autobyteus', fake.location, '--port', '4609'], project);
  const hostStarts = async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length;
  const cleanChecks = () => output().match(/^\[typecheck\] .*Found 0 errors\. Watching for file changes\./gm)?.length ?? 0;
  await waitUntil(() => output().includes('Standalone application ready: http://127.0.0.1:4609'), `dev ready (${output()})`);
  await waitUntil(() => cleanChecks() === 1, `the first clean type check (${output()})`, 60_000);
  assert.equal(typeCheckWatchPids(child.pid).length, 1, 'one type-check watch runs beside dev');
  await watcherIsUp(output, 'dev');

  const appSource = path.join(project, 'src/frontend/app.ts');
  const original = await fs.readFile(appSource, 'utf8');
  await fs.writeFile(appSource, `${original}\nconst broken: number = 'text';\nexport { broken };\n`);
  await waitUntil(async () => await hostStarts() === 2, `the reload despite the type error (${output()})`);
  await waitUntil(
    () => /^\[typecheck\] src\/frontend\/app\.ts\(\d+,\d+\): error TS2322: Type 'string' is not assignable to type 'number'\.$/m.test(output()),
    `the type error in the terminal (${output()})`,
    60_000,
  );

  await fs.writeFile(appSource, original);
  await waitUntil(async () => await hostStarts() === 3, `the reload after the fix (${output()})`);
  await waitUntil(() => cleanChecks() === 2, `the cleared type check (${output()})`, 60_000);

  const manifestPath = path.join(project, 'application.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  manifest.agentTools = [{ name: 'save_note', description: 'Saves a note.', inputSchema: { type: 'object', properties: {} } }];
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  await waitUntil(async () => (await fs.readFile(path.join(project, '.autobyteus/types/application-declarations.d.ts'), 'utf8')).includes('"save_note"'), `the refreshed declarations (${output()})`);
  await waitUntil(async () => await hostStarts() === 4, `the reload after the manifest edit (${output()})`);

  // CR-002: the declarations are refreshed on any watched change, not only an application.json one (the watcher
  // hands over only the latest path saved during a rebuild). Removed here, they come back on a page save.
  const declarationsPath = path.join(project, '.autobyteus/types/application-declarations.d.ts');
  await fs.rm(declarationsPath);
  await fs.writeFile(appSource, `${original}\n// a page save\n`);
  await waitUntil(async () => await hostStarts() === 5, `the reload after the page save (${output()})`);
  await waitUntil(
    async () => (await fs.readFile(declarationsPath, 'utf8').catch(() => '')).includes('"save_note"'),
    `the declarations rewritten on a page save (${output()})`,
  );
  const [watchPid] = typeCheckWatchPids(child.pid);

  process.kill(-child.pid, 'SIGINT');

  assert.deepEqual(await exited, { code: 0, signal: null }, output());
  await waitUntil(() => !isProcessAlive(watchPid), 'the type-check watch to end');
});
