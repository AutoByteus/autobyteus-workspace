// Run: node --test scripts/application-sdk/*.test.mjs
// Proves the version and minimum rules of application-sdk-release.mjs on throwaway git repositories.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  SDK_PACKAGES,
  compareVersions,
  computeMinimumAutobyteusVersion,
  readCommittedMinimum,
  readSdkVersions,
  readTemplateRanges,
  runCli,
  setVersion,
  verifyRelease,
} from './application-sdk-release.mjs';

const git = (root, ...args) => execFileSync('git', args, {
  cwd: root,
  encoding: 'utf8',
  env: {
    ...process.env,
    GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.invalid',
    GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.invalid',
  },
});

const write = (root, relative, content) => {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const commit = (root, message) => {
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', message);
};

// A repository with the five packages (version 0.1.0), the template and the minimum file.
const createRepository = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'abx-sdk-release-'));
  git(root, 'init', '-q', '-b', 'main');
  for (const { name, directory } of SDK_PACKAGES) {
    write(root, `${directory}/package.json`, `${JSON.stringify({ name, version: '0.1.0' }, null, 2)}\n`);
    write(root, `${directory}/src/index.ts`, 'export const value = 1;\n');
  }
  for (const name of ['react', 'vue']) write(root, `autobyteus-application-devkit/templates/${name}/package.json`, `${JSON.stringify({
    name: '__PACKAGE_NAME__',
    dependencies: {
      '@autobyteus/application-backend-sdk': '^0.1.0',
      '@autobyteus/application-frontend-sdk': '^0.1.0',
    },
    devDependencies: { '@autobyteus/application-devkit': '^0.1.0', typescript: '^5.9.3' },
  }, null, 2)}\n`);
  write(root, 'autobyteus-application-devkit/src/engine/minimum-autobyteus-version.ts',
    "export const MINIMUM_AUTOBYTEUS_VERSION = '1.5.15-beta.7';\n");
  commit(root, 'base');
  return root;
};

const changeSdkSource = (root, message) => {
  const file = 'autobyteus-application-sdk-contracts/src/index.ts';
  write(root, file, `${fs.readFileSync(path.join(root, file), 'utf8')}// ${message}\n`);
  commit(root, message);
};

test('versions order like semantic versions', () => {
  assert.equal(compareVersions('1.5.15-beta.9', '1.5.15-beta.10'), -1);
  assert.equal(compareVersions('1.5.15-beta.10', '1.5.15'), -1);
  assert.equal(compareVersions('1.5.15', '1.5.15-beta.10'), 1);
  assert.equal(compareVersions('1.5.15', '1.5.15'), 0);
  assert.equal(compareVersions('1.5.14', '1.5.15-beta.1'), -1);
  assert.equal(compareVersions('2.0.0', '1.99.99'), 1);
  assert.equal(compareVersions('1.0.0-alpha', '1.0.0-alpha.1'), -1);
  assert.throws(() => compareVersions('v1.0.0', '1.0.0'), /not a version/);
});

test('the minimum is the earliest v* release that contains the last SDK source change', () => {
  const root = createRepository();
  git(root, 'tag', 'v1.0.0');
  changeSdkSource(root, 'sdk change');
  git(root, 'tag', 'v1.1.0-beta.2');
  git(root, 'tag', 'v1.1.0-beta.10');
  git(root, 'tag', 'not-a-release');
  write(root, 'other.txt', 'unrelated');
  commit(root, 'unrelated change');
  git(root, 'tag', 'v1.1.0');
  assert.equal(computeMinimumAutobyteusVersion({ root }), '1.1.0-beta.2');
});

test('a change to the devkit source does not move the minimum', () => {
  const root = createRepository();
  changeSdkSource(root, 'sdk change');
  git(root, 'tag', 'v1.2.0');
  write(root, 'autobyteus-application-devkit/src/cli.ts', 'export {};\n');
  commit(root, 'devkit change');
  assert.equal(computeMinimumAutobyteusVersion({ root }), '1.2.0');
});

test('a release on another branch does not count', () => {
  const root = createRepository();
  git(root, 'checkout', '-q', '-b', 'side');
  write(root, 'side.txt', 'x');
  commit(root, 'side work');
  changeSdkSource(root, 'sdk change');
  git(root, 'checkout', '-q', 'main');
  changeSdkSource(root, 'main sdk change');
  git(root, 'tag', 'v9.9.9', 'side');
  assert.throws(() => computeMinimumAutobyteusVersion({ root }), /Release AutoByteus first/);
});

test('no release carries the SDK source: refuse with the fix', () => {
  const root = createRepository();
  git(root, 'tag', 'v1.0.0');
  changeSdkSource(root, 'sdk change');
  assert.throws(
    () => computeMinimumAutobyteusVersion({ root }),
    /No AutoByteus release \(a v\* tag\) carries the application SDK sources yet.*Release AutoByteus first/s,
  );
});

test('uncommitted SDK source changes are refused', () => {
  const root = createRepository();
  git(root, 'tag', 'v1.0.0');
  write(root, 'autobyteus-application-sdk-contracts/src/index.ts', 'export const value = 2;\n');
  assert.throws(() => computeMinimumAutobyteusVersion({ root }), /uncommitted changes/);
});

test('version sets the five versions, the template ranges and the minimum', () => {
  const root = createRepository();
  changeSdkSource(root, 'sdk change');
  git(root, 'tag', 'v1.3.0-beta.1');

  const result = setVersion({ root, version: '0.2.0' });

  assert.deepEqual(result, { version: '0.2.0', minimum: '1.3.0-beta.1' });
  assert.deepEqual(readSdkVersions(root).map((entry) => entry.version), ['0.2.0', '0.2.0', '0.2.0', '0.2.0', '0.2.0']);
  for (const name of ['react', 'vue']) assert.deepEqual(readTemplateRanges(root, name), {
    '@autobyteus/application-backend-sdk': '^0.2.0',
    '@autobyteus/application-frontend-sdk': '^0.2.0',
    '@autobyteus/application-devkit': '^0.2.0',
  });
  assert.equal(readCommittedMinimum(root), '1.3.0-beta.1');
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'autobyteus-application-devkit/templates/vue/package.json'), 'utf8')).devDependencies.typescript, '^5.9.3');
  commit(root, 'release step');
  assert.deepEqual(verifyRelease({ root, tag: 'application-sdk-v0.2.0' }), []);
});

test('version writes nothing when no release carries the SDK source, or the version is invalid', () => {
  const root = createRepository();
  changeSdkSource(root, 'sdk change');
  assert.throws(() => setVersion({ root, version: '0.2.0' }), /Release AutoByteus first/);
  assert.throws(() => setVersion({ root, version: 'v0.2.0' }), /not a version/);
  assert.equal(git(root, 'status', '--porcelain').trim(), '');
});

test('verify (branch run) checks versions and template ranges, not the minimum', () => {
  const root = createRepository();
  changeSdkSource(root, 'sdk change'); // no release carries it: a branch run must still pass
  assert.deepEqual(verifyRelease({ root }), []);

  const devkit = path.join(root, 'autobyteus-application-devkit/package.json');
  write(root, 'autobyteus-application-devkit/package.json', `${JSON.stringify({ ...JSON.parse(fs.readFileSync(devkit, 'utf8')), version: '0.1.1' })}\n`);
  assert.match(verifyRelease({ root }).join('\n'), /must share one version/);
});

test('verify reports a template range that does not match the version', () => {
  const root = createRepository();
  const template = 'autobyteus-application-devkit/templates/vue/package.json';
  write(root, template, fs.readFileSync(path.join(root, template), 'utf8').replace('"^0.1.0"', '"^0.0.9"'));
  assert.match(verifyRelease({ root }).join('\n'), /vue template's range for @autobyteus\/application-\w+-?\w* is '\^0\.0\.9', expected '\^0\.1\.0'/);
});

test('verify --tag checks the tag version and the committed minimum', () => {
  const root = createRepository();
  changeSdkSource(root, 'sdk change');
  git(root, 'tag', 'v1.3.0');

  assert.match(verifyRelease({ root, tag: 'application-sdk-v0.1.0' }).join('\n'),
    /MINIMUM_AUTOBYTEUS_VERSION is 1\.5\.15-beta\.7, but the earliest AutoByteus release carrying the SDK sources is 1\.3\.0/);
  assert.match(verifyRelease({ root, tag: 'application-sdk-v0.1.1' }).join('\n'),
    /does not name the package version 0\.1\.0/);
  assert.match(verifyRelease({ root, tag: 'v0.1.0' }).join('\n'), /does not name the package version/);
});

test('verify --tag fails when no release carries the SDK source', () => {
  const root = createRepository();
  changeSdkSource(root, 'sdk change');
  assert.match(verifyRelease({ root, tag: 'application-sdk-v0.1.0' }).join('\n'), /Release AutoByteus first/);
});

test('the command line: exit codes and usage', () => {
  const root = createRepository();
  const originalError = console.error;
  const originalLog = console.log;
  console.error = () => {};
  console.log = () => {};
  try {
    assert.equal(runCli(['verify'], root), 0);
    assert.equal(runCli(['verify', '--tag', 'application-sdk-v9.9.9'], root), 1);
    assert.equal(runCli(['verify', '--tag'], root), 2);
    assert.equal(runCli(['version'], root), 2);
    assert.equal(runCli([], root), 2);
  } finally {
    console.error = originalError;
    console.log = originalLog;
  }
});

test('verify refuses an empty templates folder', () => {
  const root = createRepository();
  const templates = path.join(root, 'autobyteus-application-devkit/templates');
  for (const name of fs.readdirSync(templates)) fs.rmSync(path.join(templates, name), { recursive: true });
  assert.throws(() => verifyRelease({ root }), /No application templates/);
});
