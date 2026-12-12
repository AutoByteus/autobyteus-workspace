// `autobyteus-app config` against a real standalone data dir (autobyteus-39 REQ-008, AC-009): the built CLI in its own
// process, with the host stopped and with the built host (`autobyteus-app start`) running on the same data dir, for the
// `start` data dir and for `--dev`. The values are synthetic; the secret is piped on stdin and must never appear in
// argv, the command's output or the host's logs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { materializeApplicationTemplate } from '../dist/index.js';
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from '../../autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs';

const devkitRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(devkitRoot, 'dist', 'cli.js');
// The engine: this repository's built server folder (`test:engine-config` builds it), so the real export runs.
const serverRoot = path.resolve(devkitRoot, '..', 'autobyteus-server-ts');
const testVaultCliPath = path.resolve(devkitRoot, '..', 'autobyteus-server-ts', 'dist', 'secret-management', 'cli', 'test-vault-cli.js');
const SECRET = 'synthetic-config-secret-7f3a9c';
const SECOND_SECRET = 'synthetic-config-secret-second-2b8e';

const root = path.join(devkitRoot, '.tmp-tests', `${Date.now()}-${process.pid}-config-command`);
const home = path.join(root, 'home');
const projectRoot = path.join(root, 'configuration-probe');
let packageRoot;

/**
 * A clean environment: no provider keys and no test vault unless a case gives one. The host and the command share it:
 * `APP_ENV` names the data dir's database (autobyteus-623), which holds the vault, so both must have the same one.
 */
const baseEnv = () => ({ PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', APP_ENV: 'test' });

/** Runs the built CLI; `stdin` is piped (the secret) or closed. Returns argv, exit code, stdout and stderr. */
const runCli = (args, { stdin = '', env = {} } = {}) => new Promise((resolve, reject) => {
  const argv = [cliPath, 'config', ...args, '--autobyteus', serverRoot];
  const child = spawn(process.execPath, argv, { cwd: projectRoot, env: { ...baseEnv(), ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.on('error', reject);
  child.on('exit', (code) => resolve({ argv, code, stdout, stderr }));
  child.stdin.end(stdin);
});

const lines = (text) => text.split('\n').filter((line) => line.length > 0);

/** No secret in argv, stdout or stderr. */
const assertNoSecret = (result, ...secrets) => {
  for (const secret of secrets) {
    assert.equal(result.argv.some((arg) => arg.includes(secret)), false, 'secret in argv');
    assert.equal(result.stdout.includes(secret), false, 'secret on stdout');
    assert.equal(result.stderr.includes(secret), false, 'secret on stderr');
  }
};

const LIST_LINE = /^\S+ {2,}(text|choice|multiChoice|number|boolean|secret)(, required)? {2,}\S.*$/;

/** stdout carries only the command's lines: field lines and the readiness line for `list`, one field line otherwise. */
const assertListOutput = (stdout) => {
  const output = lines(stdout);
  assert.equal(output.length, 7, stdout);
  for (const line of output.slice(0, -1)) assert.match(line, LIST_LINE);
  assert.match(output.at(-1), /^(Ready|Not ready: \d+ issue\(s\))$/);
  return output;
};

const assertOneFieldLine = (result, key) => {
  assert.equal(result.code, 0, result.stderr);
  const output = lines(result.stdout);
  assert.equal(output.length, 1, result.stdout);
  assert.match(output[0], LIST_LINE);
  assert.ok(output[0].startsWith(`${key} `), output[0]);
  return output[0];
};

const assertRefused = (result, message) => {
  assert.equal(result.code, 1);
  assert.equal(result.stdout, '', 'a refusal prints nothing on stdout');
  assert.ok(result.stderr.includes(message), result.stderr);
};

const startHost = (dataDirArgs) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [cliPath, 'start', '--package-root', packageRoot, ...dataDirArgs, '--port', '0', '--autobyteus', serverRoot], {
    cwd: projectRoot,
    env: {
      ...baseEnv(),
      // The host checks the fixture team's runtime before starting; a real agy is signed out in this empty HOME.
      ANTIGRAVITY_CLI_COMMAND: path.join(serverRoot, 'tests/fixtures/agy-failure-cli.mjs'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const host = { child, logs: '', url: null };
  const timer = setTimeout(() => reject(new Error(`the standalone host did not start\n${host.logs}`)), 240_000);
  child.stdout.on('data', (chunk) => {
    host.logs += chunk;
    const ready = /Standalone application ready: (\S+)/.exec(host.logs);
    if (ready && !host.url) { host.url = ready[1]; clearTimeout(timer); resolve(host); }
  });
  child.stderr.on('data', (chunk) => { host.logs += chunk; });
  child.once('exit', (code) => { clearTimeout(timer); if (!host.url) reject(new Error(`the standalone host exited ${code}\n${host.logs}`)); });
});

const stopHost = async (host) => {
  if (!host || host.child.exitCode !== null) return;
  const exited = new Promise((resolve) => host.child.once('exit', resolve));
  host.child.kill('SIGTERM');
  const timer = setTimeout(() => host.child.kill('SIGKILL'), 30_000);
  await exited;
  clearTimeout(timer);
};

const query = async (host, name, input = {}) => {
  const response = await fetch(`${host.url}/_autobyteus/backend/queries/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input }),
  });
  return { status: response.status, body: await response.json() };
};

test.before(async () => {
  await fs.mkdir(home, { recursive: true });
  await materializeApplicationTemplate({
    targetDirectory: projectRoot,
    applicationId: CONFIGURATION_PROBE_APPLICATION_ID,
    applicationName: 'Configuration Probe',
  });
  // Each evaluation of the project's config file appends one mark: an action reads the config once (CR-004).
  const configPath = path.join(projectRoot, 'autobyteus-app.config.mjs');
  await fs.writeFile(configPath, "import { appendFileSync } from 'node:fs';\n"
    + "appendFileSync(new URL('./.config-reads', import.meta.url), 'x');\n"
    + await fs.readFile(configPath, 'utf8'));
  // The project's built package is the configuration fixture's, given with --package-root as an operator would.
  ({ packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, 'package') }));
});

test.after(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

const startDataDir = () => path.join(projectRoot, '.autobyteus', 'standalone-data');
const configReads = async () => (await fs.readFile(path.join(projectRoot, '.config-reads'), 'utf8').catch(() => '')).length;

test('config with the host stopped: list, set each kind, set-secret from stdin, clear, and every refusal (incl. a busy data dir) changes nothing', { timeout: 600_000 }, async () => {
  const pkg = ['--package-root', packageRoot];

  const readsBefore = await configReads();
  const first = await runCli(['list', ...pkg]);
  assert.equal(first.code, 0, first.stderr);
  assert.equal(await configReads() - readsBefore, 1, 'one config run reads the project config once');
  assert.deepEqual(assertListOutput(first.stdout), [
    'greeting   text         = hello (default)',
    'draftTone  choice       = friendly (default)',
    'platforms  multiChoice  = reddit (default)',
    'maxLeads   number       = 10 (default)',
    'verbose    boolean      = false (default)',
    'apiKey     secret       Not set',
    'Ready',
  ]);
  // The server's own lines (data dir, migrations, vault) went to stderr.
  assert.match(first.stderr, /Secret vault: application database/);
  assert.equal(await fs.stat(path.join(startDataDir(), '.env')).then(() => true), true, 'the start data dir was created');

  assert.equal(assertOneFieldLine(await runCli(['set', 'greeting', 'hi there', ...pkg]), 'greeting'), 'greeting   text         = hi there');
  assert.equal(assertOneFieldLine(await runCli(['set', 'draftTone', 'direct', ...pkg]), 'draftTone'), 'draftTone  choice       = direct');
  assert.equal(assertOneFieldLine(await runCli(['set', 'platforms', 'reddit, hackernews', ...pkg]), 'platforms'), 'platforms  multiChoice  = reddit, hackernews');
  assert.equal(assertOneFieldLine(await runCli(['set', 'maxLeads', '25', ...pkg]), 'maxLeads'), 'maxLeads   number       = 25');
  assert.equal(assertOneFieldLine(await runCli(['set', 'verbose', 'true', ...pkg]), 'verbose'), 'verbose    boolean      = true');

  const secret = await runCli(['set-secret', 'apiKey', ...pkg], { stdin: `${SECRET}\n` });
  assert.equal(assertOneFieldLine(secret, 'apiKey'), 'apiKey     secret       Set');
  assertNoSecret(secret, SECRET);

  // Refusals: exit 1, the field's message on stderr, nothing on stdout, nothing changed.
  assertRefused(await runCli(['set', 'maxLeads', '99', ...pkg]), 'maxLeads: Maximum leads must be at most 50.');
  assertRefused(await runCli(['set', 'maxLeads', 'many', ...pkg]), 'maxLeads: Maximum leads must be a number.');
  assertRefused(await runCli(['set', 'draftTone', 'loud', ...pkg]), 'draftTone: Draft tone must be one of the listed options.');
  assertRefused(await runCli(['set', 'nope', 'x', ...pkg]), "nope: 'nope' is not a declared configuration field.");
  const valueOnSecret = await runCli(['set', 'apiKey', SECOND_SECRET, ...pkg]);
  assertRefused(valueOnSecret, 'apiKey: API key is a secret; it is set with a secret change.');
  assert.equal(valueOnSecret.stderr.includes(SECOND_SECRET), false, 'the refused value is not echoed');
  assertRefused(await runCli(['set-secret', 'greeting', ...pkg], { stdin: `${SECOND_SECRET}\n` }), 'greeting: Greeting is not a secret field.');
  assertRefused(await runCli(['set-secret', 'apiKey', ...pkg], { stdin: '' }), 'apiKey: a secret value is required; nothing changed.');
  assertRefused(await runCli(['set', 'greeting', ...pkg]), 'Usage: autobyteus-app config');
  assertRefused(await runCli(['list', '--dev', ...pkg]), '--dev cannot be combined with --package-root or --data-dir.');

  // A write that meets a lock held longer than the bounded wait (here: an exclusive lock held on the application's
  // platform.sqlite for the whole command; CR-006 waits up to 5 s first) is the fixed, value-free busy line, and
  // changes nothing.
  const platformDatabase = (await fs.readdir(path.join(startDataDir(), 'applications'), { recursive: true }))
    .map((entry) => path.join(startDataDir(), 'applications', entry))
    .find((file) => file.endsWith('platform.sqlite'));
  assert.ok(platformDatabase, 'the application has its platform.sqlite');
  const lock = new DatabaseSync(platformDatabase);
  lock.exec('BEGIN EXCLUSIVE');
  let busy;
  try {
    busy = await runCli(['set', 'greeting', 'while locked', ...pkg]);
  } finally {
    lock.exec('ROLLBACK');
    lock.close();
  }
  assertRefused(busy, 'The standalone data dir is busy; run the command again.');

  const afterRefusals = await runCli(['list', ...pkg]);
  assert.deepEqual(assertListOutput(afterRefusals.stdout), [
    'greeting   text         = hi there',
    'draftTone  choice       = direct',
    'platforms  multiChoice  = reddit, hackernews',
    'maxLeads   number       = 25',
    'verbose    boolean      = true',
    'apiKey     secret       Set',
    'Ready',
  ]);

  assert.equal(assertOneFieldLine(await runCli(['clear', 'greeting', ...pkg]), 'greeting'), 'greeting   text         = hello (default)');
  assert.equal(assertOneFieldLine(await runCli(['clear', 'apiKey', ...pkg]), 'apiKey'), 'apiKey     secret       Not set');
});

test('config with the built host running on the same data dir: the running backend reads the new value and resolves the new secret', { timeout: 600_000 }, async (t) => {
  const pkg = ['--package-root', packageRoot];
  const readsBefore = await configReads();
  const host = await startHost([]);
  t.after(() => stopHost(host));

  assert.equal(await configReads() - readsBefore, 1, 'one start reads the project config once');
  const before = await query(host, 'readConfiguration');
  assert.equal(before.status, 200, JSON.stringify(before.body));
  assert.equal(before.body.result.values.greeting, 'hello');
  assert.deepEqual(before.body.result.secrets, { apiKey: 'NOT_SET' });

  assert.equal(assertOneFieldLine(await runCli(['set', 'greeting', 'while running', ...pkg]), 'greeting'), 'greeting   text         = while running');
  const secret = await runCli(['set-secret', 'apiKey', ...pkg], { stdin: SECOND_SECRET });
  assert.equal(assertOneFieldLine(secret, 'apiKey'), 'apiKey     secret       Set');
  assertNoSecret(secret, SECOND_SECRET);

  // The running backend's next read sees the command's writes; no restart.
  const after = await query(host, 'readConfiguration');
  assert.equal(after.body.result.values.greeting, 'while running');
  assert.equal(after.body.result.values.maxLeads, 25);
  assert.deepEqual(after.body.result.secrets, { apiKey: 'SET' });
  const resolved = await query(host, 'resolveOutcome', { key: 'apiKey' });
  assert.deepEqual(resolved.body.result, { resolved: true, length: SECOND_SECRET.length });

  const listed = await runCli(['list', ...pkg]);
  assert.equal(listed.code, 0, listed.stderr);
  assert.equal(assertListOutput(listed.stdout)[5], 'apiKey     secret       Set');

  await stopHost(host);
  assert.equal(host.logs.includes(SECOND_SECRET), false, 'secret in the host logs');
  assert.equal(host.logs.includes(SECRET), false, 'secret in the host logs');
});

test('config --dev works on the dev session data dir and leaves the start data dir alone', { timeout: 600_000 }, async () => {
  await fs.cp(packageRoot, path.join(projectRoot, '.autobyteus', 'dev', 'package'), { recursive: true });
  const listed = await runCli(['list', '--dev']);
  assert.equal(listed.code, 0, listed.stderr);
  assert.equal(assertListOutput(listed.stdout)[0], 'greeting   text         = hello (default)');
  assert.equal(assertOneFieldLine(await runCli(['set', 'greeting', 'dev only', '--dev']), 'greeting'), 'greeting   text         = dev only');
  const secret = await runCli(['set-secret', 'apiKey', '--dev'], { stdin: `${SECRET}\n` });
  assert.equal(assertOneFieldLine(secret, 'apiKey'), 'apiKey     secret       Set');
  assertNoSecret(secret, SECRET);
  assert.equal(await fs.stat(path.join(projectRoot, '.autobyteus', 'dev', 'data', '.env')).then(() => true), true);

  const start = await runCli(['list', '--package-root', packageRoot]);
  assert.equal(assertListOutput(start.stdout)[0], 'greeting   text         = while running');
});

test('config set-secret with a test vault selected is refused: the vault is read-only and nothing changes', { timeout: 600_000 }, async () => {
  // A test vault made by the project's own tool, from a private source file with one synthetic key, in a test HOME.
  const vaultHome = path.join(root, 'vault-home');
  await fs.mkdir(vaultHome, { recursive: true });
  const source = path.join(root, 'vault-source.env');
  await fs.writeFile(source, 'OPENAI_API_KEY=synthetic-not-a-key\n', { mode: 0o600 });
  const setup = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [testVaultCliPath, 'setup', '--source', source], {
      env: { PATH: process.env.PATH, HOME: vaultHome, TMPDIR: root }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', reject);
    child.on('exit', (code) => resolve({ code, output }));
  });
  assert.equal(setup.code, 0, setup.output);
  const env = { AUTOBYTEUS_TEST_VAULT: path.join(vaultHome, '.autobyteus-test', 'vault') };
  const dataDir = ['--package-root', packageRoot, '--data-dir', path.join(root, 'test-vault-data')];

  const refused = await runCli(['set-secret', 'apiKey', ...dataDir], { stdin: `${SECRET}\n`, env });
  assertRefused(refused, 'The secret vault is read-only; the secret was not saved.');
  assertNoSecret(refused, SECRET);
  assert.match(refused.stderr, /Secret vault: test vault .* \(read-only\)/);

  const listed = await runCli(['list', ...dataDir], { env });
  assert.equal(assertListOutput(listed.stdout)[5], 'apiKey     secret       Not set');
});
