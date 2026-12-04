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
// The engine: this repository's built server folder (`test:engine-config` builds it), so the real export runs.
const serverRoot = path.resolve(devkitRoot, '..', 'autobyteus-server-ts');
const root = path.join(devkitRoot, '.tmp-tests', `${Date.now()}-${process.pid}-config-lock-wait`);
const home = path.join(root, 'home');
const projectRoot = path.join(root, 'configuration-probe');
const dataDir = path.join(root, 'data');
let packageRoot;

/** The wait the server gives a locked application database before it refuses (APPLICATION_DATABASE_BUSY_TIMEOUT_MS). */
const BOUNDED_WAIT_MS = 5000;
/** Slack for the clocks of two processes and the pipe: the command's own wait is never shorter than the bound. */
const WAIT_MARGIN_MS = 500;

/** The line the command prints when its data dir is open; its next step reads the application's database. */
const DATA_DIR_OPEN_LINE = 'Secret vault:';

/**
 * Starts the built CLI; `stderr()` is what it has printed so far (its own lines, before the work that meets the lock) and
 * `openedAt()` is when that line reached this process, or null before that.
 */
const startCli = (args) => {
  const startedAt = Date.now();
  let openedAt = null;
  const child = spawn(process.execPath, [cliPath, 'config', ...args, '--package-root', packageRoot, '--data-dir', dataDir, '--autobyteus', serverRoot], {
    cwd: projectRoot,
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
    if (openedAt === null && stderr.includes(DATA_DIR_OPEN_LINE)) openedAt = Date.now();
  });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', (code) => resolve({ code, stdout, stderr, startedAt, finishedAt: Date.now() }));
  });
  return { stderr: () => stderr, openedAt: () => openedAt, done };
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
    await waitUntil('the command to open its data dir', () => running.openedAt() !== null);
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

test('a lock held past the bounded wait is refused with the fixed line after the wait, and nothing changes', { timeout: 600_000 }, async (t) => {
  // A known value to compare with afterwards (this run proves it saves with no lock; it is not a timing baseline).
  const known = await runCli(['set', 'greeting', 'known value']);
  assert.equal(known.code, 0, known.stderr);
  const lock = new DatabaseSync(await platformDatabase());
  lock.exec('BEGIN EXCLUSIVE');
  let refused;
  let openedAt;
  try {
    const running = startCli(['set', 'greeting', 'while locked']);
    // The wait is measured inside this run: from the moment the command reports its data dir open (its next step meets the
    // lock) to its exit. Two runs of the same command differ by seconds on a loaded machine, so no other run is compared.
    await waitUntil('the command to open its data dir', () => running.openedAt() !== null);
    openedAt = running.openedAt();
    refused = await running.done;
  } finally {
    lock.exec('ROLLBACK');
    lock.close();
  }
  assert.equal(refused.code, 1, refused.stdout);
  assert.equal(refused.stdout, '', 'a refusal prints nothing on stdout');
  assert.ok(refused.stderr.includes('The standalone data dir is busy; run the command again.'), refused.stderr);
  const waited = refused.finishedAt - openedAt;
  t.diagnostic(`the command refused ${waited} ms after its data dir was open (the bound is ${BOUNDED_WAIT_MS} ms)`);
  assert.ok(waited >= BOUNDED_WAIT_MS - WAIT_MARGIN_MS,
    `the command refused ${waited} ms after its data dir was open: it did not wait the ${BOUNDED_WAIT_MS} ms bound out`);
  const listed = await runCli(['list']);
  assert.match(listed.stdout, /greeting {3}text {9}= known value\n/);
});
