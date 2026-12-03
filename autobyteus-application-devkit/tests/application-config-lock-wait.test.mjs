// `autobyteus-app config` meets a lock another connection holds on the application's database (autobyteus-39 SR-006,
// CR-006): a lock that is released soon is waited out and the command saves; a lock held past the bounded wait is refused
// with the fixed line, after the wait, and changes nothing. The built CLI runs in its own process against a real standalone
// data dir; the lock is an exclusive transaction another connection holds on the application's platform.sqlite, which is
// what a running host's write looks like to the command.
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
const root = path.join(devkitRoot, '.tmp-tests', `${Date.now()}-${process.pid}-config-lock-wait`);
const home = path.join(root, 'home');
const projectRoot = path.join(root, 'configuration-probe');
const dataDir = path.join(root, 'data');
let packageRoot;

/** The wait the server gives a locked application database before it refuses (APPLICATION_DATABASE_BUSY_TIMEOUT_MS). */
const BOUNDED_WAIT_MS = 5000;

/** Starts the built CLI; `stderr()` is what it has printed so far (its own lines, before the work that meets the lock). */
const startCli = (args) => {
  const startedAt = Date.now();
  const child = spawn(process.execPath, [cliPath, 'config', ...args, '--package-root', packageRoot, '--data-dir', dataDir], {
    cwd: projectRoot,
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', (code) => resolve({ code, stdout, stderr, startedAt, finishedAt: Date.now() }));
  });
  return { stderr: () => stderr, done };
};
const runCli = (args) => startCli(args).done;

const platformDatabase = async () => (await fs.readdir(path.join(dataDir, 'applications'), { recursive: true }))
  .map((entry) => path.join(dataDir, 'applications', entry))
  .find((file) => file.endsWith('platform.sqlite'));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test.before(async () => {
  await fs.mkdir(home, { recursive: true });
  await materializeApplicationTemplate({
    targetDirectory: projectRoot,
    applicationId: CONFIGURATION_PROBE_APPLICATION_ID,
    applicationName: 'Configuration Probe',
  });
  ({ packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, 'package') }));
});

test.after(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

const waitUntil = async (what, check, timeoutMs = 240_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (check()) return;
    await sleep(50);
  }
  throw new Error(`Timed out waiting for ${what}`);
};

test('a lock released soon is waited out: the command finishes after the release and saves its value', { timeout: 600_000 }, async () => {
  const first = await runCli(['set', 'greeting', 'before the lock']);
  assert.equal(first.code, 0, first.stderr);
  const lock = new DatabaseSync(await platformDatabase());
  lock.exec('BEGIN EXCLUSIVE');
  try {
    const running = startCli(['set', 'greeting', 'after the lock']);
    // The command prints "Secret vault: …" when its data dir is open; its next step reads the application's database, which
    // the lock holds. Keep the lock two seconds longer (well inside the bound), then release it.
    await waitUntil('the command to open its data dir', () => running.stderr().includes('Secret vault:'));
    await sleep(2000);
    lock.exec('ROLLBACK');
    const releasedAt = Date.now();
    const result = await running.done;
    assert.equal(result.code, 0, `the command did not wait the lock out: ${result.stderr}`);
    assert.ok(result.finishedAt >= releasedAt, 'the command finished before the lock was released');
    assert.match(result.stdout, /^greeting {3}text {9}= after the lock\n$/);
  } finally {
    try { lock.exec('ROLLBACK'); } catch { /* released */ }
    lock.close();
  }
  const listed = await runCli(['list']);
  assert.match(listed.stdout, /greeting {3}text {9}= after the lock\n/);
});

test('a lock held past the bounded wait is refused with the fixed line after the wait, and nothing changes', { timeout: 600_000 }, async () => {
  // How long the same command takes with no lock (its startup, the data dir and the write), then with a lock held throughout.
  const free = await runCli(['set', 'greeting', 'unlocked baseline']);
  assert.equal(free.code, 0, free.stderr);
  const lock = new DatabaseSync(await platformDatabase());
  lock.exec('BEGIN EXCLUSIVE');
  let refused;
  try {
    refused = await runCli(['set', 'greeting', 'while locked']);
  } finally {
    lock.exec('ROLLBACK');
    lock.close();
  }
  assert.equal(refused.code, 1, refused.stdout);
  assert.equal(refused.stdout, '', 'a refusal prints nothing on stdout');
  assert.ok(refused.stderr.includes('The standalone data dir is busy; run the command again.'), refused.stderr);
  const waited = (refused.finishedAt - refused.startedAt) - (free.finishedAt - free.startedAt);
  assert.ok(waited >= BOUNDED_WAIT_MS - 1500, `the command refused after only ${waited} ms more than the unlocked command: it did not wait`);
  const listed = await runCli(['list']);
  assert.match(listed.stdout, /greeting {3}text {9}= unlocked baseline\n/);
});
