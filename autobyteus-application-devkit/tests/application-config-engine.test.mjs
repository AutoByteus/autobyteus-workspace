// `autobyteus-app config` through the engine boundary (autobyteus-39 SR-007, SR-008), against fake engines: real
// folders and real processes, whose `dist/index.js` the real runner imports. No AutoByteus server is needed; the real
// export is exercised by `test:engine-config`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { materializeApplicationTemplate } from '../dist/index.js';
import { resolveAutoByteusInstallation } from '../dist/engine/autobyteus-installation.js';
import {
  CANNOT_CONFIGURE_MESSAGE,
  openConfigureEngine,
} from '../dist/engine/autobyteus-engine-controller.js';
import { runConfigCommand } from '../dist/commands/config.js';
import {
  createFakeInstallation,
  createFakeServerFolder,
  FAKE_INSTALLATION_VERSION,
  isProcessAlive,
  pidFromLog,
  readEngineLog,
  readReceivedConfigure,
} from './helpers/fake-autobyteus.mjs';

const cliPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'cli.js');
const APP_ID = 'sample-app';
const SECRET = 'synthetic-engine-secret-5d1e';
const UPDATE_LINE = 'This AutoByteus cannot configure standalone applications. Update AutoByteus.';

const tempDirectory = async (name) => fs.mkdtemp(path.join(os.tmpdir(), `abx-config-engine-${name}-`));

const resolveFake = (fake) => resolveAutoByteusInstallation({ explicitPath: fake.location, environment: {} });

const target = { packageRoot: '/unused/package', localApplicationId: APP_ID, appDataDir: '/unused/data' };

const captureConsole = async (work) => {
  const out = [];
  const err = [];
  const { log, error } = console;
  console.log = (...args) => out.push(args.join(' '));
  console.error = (...args) => err.push(args.join(' '));
  try {
    return { result: await work(), out, err };
  } finally {
    console.log = log;
    console.error = error;
  }
};

/** A project (for the target resolver) and a package whose manifest declares the fields `set` types by. */
const createProject = async (root) => {
  const projectRoot = path.join(root, 'project');
  await materializeApplicationTemplate({ targetDirectory: projectRoot, applicationId: APP_ID, applicationName: 'Sample' });
  const packageRoot = path.join(root, 'package');
  await fs.mkdir(path.join(packageRoot, 'applications', APP_ID), { recursive: true });
  await fs.writeFile(path.join(packageRoot, 'applications', APP_ID, 'application.json'), JSON.stringify({
    id: APP_ID,
    configurationFields: [
      { key: 'greeting', label: 'Greeting', kind: 'text' },
      { key: 'maxLeads', label: 'Maximum leads', kind: 'number' },
      { key: 'verbose', label: 'Verbose', kind: 'boolean' },
      { key: 'platforms', label: 'Platforms', kind: 'multiChoice', options: [] },
      { key: 'crmToken', label: 'CRM token', kind: 'oauthToken' },
      { key: 'apiKey', label: 'API key', kind: 'secret' },
    ],
  }));
  return { projectRoot, packageRoot, dataDir: path.join(root, 'data') };
};

/** The built CLI in its own process, as a developer runs it; stdin piped. */
const runCli = (fake, project, args, { stdin = '' } = {}) => new Promise((resolve, reject) => {
  const argv = [cliPath, 'config', ...args, '--project-root', project.projectRoot, '--package-root', project.packageRoot,
    '--data-dir', project.dataDir, '--autobyteus', fake.location];
  const child = spawn(process.execPath, argv, {
    // NODE_OPTIONS: the CLI runs with the suites' raised minimum (helpers/raised-minimum.mjs).
    env: { PATH: process.env.PATH, HOME: os.tmpdir(), NODE_OPTIONS: process.env.NODE_OPTIONS },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.on('error', reject);
  child.on('exit', (code) => resolve({ argv, code, stdout, stderr }));
  child.stdin.end(stdin);
});

test('openConfigureEngine: the capability is known first; run returns the result; the announcement goes to stderr', async () => {
  const fake = await createFakeInstallation(await tempDirectory('open'));
  const { result, out, err } = await captureConsole(async () => {
    const engine = await openConfigureEngine(await resolveFake(fake), target);
    try {
      assert.equal(engine.canConfigure, true);
      assert.equal(engine.autobyteusVersion, FAKE_INSTALLATION_VERSION);
      assert.deepEqual(await readEngineLog(fake.logPath), [], 'nothing is called before run');
      return await engine.run([{ key: 'greeting', action: 'CLEAR' }]);
    } finally {
      await engine.stop();
    }
  });
  assert.deepEqual(out, [], 'nothing on stdout');
  assert.deepEqual(err, [`Using AutoByteus ${FAKE_INSTALLATION_VERSION} at ${fake.location}`]);
  assert.equal(result.fields[0].key, 'greeting');
  const log = await readEngineLog(fake.logPath);
  assert.match(log[0], /^configure sample-app pid=\d+ changes=greeting:CLEAR$/);
  assert.equal(isProcessAlive(pidFromLog(log, 'configure')), false, 'no engine process is left');
});

test('an engine without configureStandaloneApplication: canConfigure is false, and the runner refuses at run too', async () => {
  const fake = await createFakeServerFolder(
    path.join(await tempDirectory('old'), 'autobyteus-server-ts'),
    { noConfigure: true },
  );
  await captureConsole(async () => {
    const engine = await openConfigureEngine(await resolveFake(fake), target);
    try {
      assert.equal(engine.canConfigure, false);
      // The runner's own guard, for a caller that runs anyway.
      await assert.rejects(() => engine.run([]), { message: UPDATE_LINE });
    } finally {
      await engine.stop();
    }
  });
  assert.equal(CANNOT_CONFIGURE_MESSAGE, UPDATE_LINE);
  assert.deepEqual(await readEngineLog(fake.logPath), [], 'nothing is called');
});

test('the export\'s error passes through unchanged, and an installation below the minimum is refused first', async () => {
  const failing = await createFakeInstallation(await tempDirectory('error'), {
    behavior: { configureError: 'The standalone data dir is busy; run the command again.' },
  });
  await captureConsole(async () => {
    const engine = await openConfigureEngine(await resolveFake(failing), target);
    try {
      await assert.rejects(() => engine.run([]), { message: 'The standalone data dir is busy; run the command again.' });
    } finally {
      await engine.stop();
    }
  });

  const old = await createFakeInstallation(await tempDirectory('below-minimum'), { version: '1.5.10' });
  const { err } = await captureConsole(async () => {
    await assert.rejects(
      async () => openConfigureEngine(await resolveFake(old), target, { minimumAutobyteusVersion: '1.5.15' }),
      /needs AutoByteus 1\.5\.15 or later; .* is 1\.5\.10\. Update AutoByteus\./,
    );
  });
  assert.deepEqual(err, [`Using AutoByteus 1.5.10 at ${old.location}`]);
  assert.deepEqual(await readEngineLog(old.logPath), [], 'nothing is called');
});

test('config list: stdout holds only the command\'s lines; the engine\'s own output and the announcement go to stderr', async () => {
  const root = await tempDirectory('list');
  const project = await createProject(root);
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'), {
    printOnLoad: 'engine loaded line',
    printOnConfigure: 'engine configure line',
  });
  const listed = await runCli(fake, project, ['list']);
  assert.equal(listed.code, 0, listed.stderr);
  assert.equal(listed.stdout, [
    'greeting  text              = hello (default)',
    'apiKey    secret, required  Not set  API key is not set.',
    'Not ready: 1 issue(s)',
    '',
  ].join('\n'));
  assert.match(listed.stderr, /engine loaded line/);
  assert.match(listed.stderr, /engine configure line/);
  assert.match(listed.stderr, /Using the AutoByteus server at /);
  const received = await readReceivedConfigure(fake.serverRoot);
  assert.deepEqual(received, {
    packageRoot: project.packageRoot,
    localApplicationId: APP_ID,
    appDataDir: project.dataDir,
    changes: [],
  });
});

test('config set types the value by the kind the package declares; an unknown kind is sent as text', async () => {
  const root = await tempDirectory('set');
  const project = await createProject(root);
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'));
  const cases = [
    [['set', 'maxLeads', '25'], 25],
    [['set', 'maxLeads', 'many'], 'many'],
    [['set', 'verbose', 'true'], true],
    [['set', 'platforms', 'reddit, hackernews'], ['reddit', 'hackernews']],
    [['set', 'greeting', '25'], '25'],
    [['set', 'crmToken', '42'], '42'],
    [['set', 'undeclared', '7'], '7'],
  ];
  for (const [args, value] of cases) {
    const result = await runCli(fake, project, args);
    assert.equal(result.code, 0, result.stderr);
    assert.deepEqual((await readReceivedConfigure(fake.serverRoot)).changes, [{ key: args[1], action: 'SET_VALUE', value }]);
  }
});

test('config set-secret: the secret reaches the engine only over its private channel and appears in no output', async () => {
  const root = await tempDirectory('secret');
  const project = await createProject(root);
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'), {
    printOnConfigure: 'engine configure line',
    configureResult: {
      fields: [{ key: 'apiKey', kind: 'secret', required: true, value: null, valueSource: null, secretState: 'SET', issue: null }],
      ready: true,
      issues: [],
    },
  });
  const result = await runCli(fake, project, ['set-secret', 'apiKey'], { stdin: `${SECRET}\n` });
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.stdout, 'apiKey  secret, required  Set\n');
  assert.deepEqual((await readReceivedConfigure(fake.serverRoot)).changes, [{ key: 'apiKey', action: 'SET_SECRET', secret: SECRET }]);
  assert.equal(result.argv.some((arg) => arg.includes(SECRET)), false, 'secret in argv');
  assert.equal(result.stdout.includes(SECRET), false, 'secret on stdout');
  assert.equal(result.stderr.includes(SECRET), false, 'secret on stderr');
  assert.equal((await fs.readFile(fake.logPath, 'utf8')).includes(SECRET), false, 'secret in the engine log');

  // A refusal from the engine is printed as it is, on stderr, with exit code 1 and nothing on stdout.
  const refusing = await createFakeServerFolder(path.join(root, 'refusing', 'autobyteus-server-ts'), {
    configureError: 'greeting: Greeting is not a secret field.',
  });
  const refused = await runCli(refusing, project, ['set-secret', 'greeting'], { stdin: `${SECRET}\n` });
  assert.equal(refused.code, 1);
  assert.equal(refused.stdout, '');
  assert.match(refused.stderr, /greeting: Greeting is not a secret field\./);
  assert.equal(refused.stderr.includes(SECRET), false, 'secret on stderr');
});

test('config set-secret with an engine that cannot configure: refused with the update line before any prompt', async () => {
  const root = await tempDirectory('no-prompt');
  const project = await createProject(root);
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'), { noConfigure: true });
  const written = [];
  let rawMode = false;
  const terminal = {
    isTTY: true,
    setRawMode: () => { rawMode = true; },
    resume: () => undefined,
    pause: () => undefined,
    on: () => undefined,
    off: () => undefined,
  };
  const io = {
    stdin: terminal,
    stdout: { write: (text) => { written.push(['stdout', text]); return true; } },
    stderr: { write: (text) => { written.push(['stderr', text]); return true; } },
  };
  await captureConsole(() => assert.rejects(
    () => runConfigCommand(['set-secret', 'apiKey', '--project-root', project.projectRoot, '--package-root',
      project.packageRoot, '--data-dir', project.dataDir, '--autobyteus', fake.location], io),
    { message: UPDATE_LINE },
  ));
  assert.equal(rawMode, false, 'the terminal was never put in raw mode');
  assert.deepEqual(written, [], 'no prompt and no output');
  assert.deepEqual(await readEngineLog(fake.logPath), []);
  assert.equal(await readReceivedConfigure(fake.serverRoot), null, 'nothing reached the engine');

  const refused = await runCli(fake, project, ['list']);
  assert.equal(refused.code, 1);
  assert.equal(refused.stdout, '');
  assert.match(refused.stderr, new RegExp(UPDATE_LINE.replace(/\./g, '\\.')));
});

test('config list from a newer engine: unknown words are shown as given, extra properties ignored, the command succeeds', async () => {
  const root = await tempDirectory('newer');
  const project = await createProject(root);
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'), {
    configureResult: {
      fields: [{
        key: 'crmToken', kind: 'oauthToken', required: true, value: null, valueSource: null, secretState: 'EXPIRED',
        issue: 'CRM token must be connected again.', connectedAt: '2027-02-01',
      }],
      ready: false,
      issues: [{ fieldKey: 'crmToken', message: 'CRM token must be connected again.' }],
    },
  });
  const listed = await runCli(fake, project, ['list']);
  assert.equal(listed.code, 0, listed.stderr);
  assert.equal(
    listed.stdout,
    'crmToken  oauthToken, required  EXPIRED  CRM token must be connected again.\nNot ready: 1 issue(s)\n',
  );
});
