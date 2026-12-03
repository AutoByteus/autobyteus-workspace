// The listing check, with real package files made by the system `tar` (autobyteus-46). Run: node --test "tests/*.test.mjs"
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkListing, entryFieldProblems } from '../scripts/check-listing.mjs';

const ICON = `data:image/png;base64,${Buffer.from('icon').toString('base64')}`;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'check-listing-test-'));
test.after(() => fs.rmSync(work, { recursive: true, force: true }));

/** A package root holding one application, packed as the release step does: `tar -C <root> -czf <file> .` */
const makePackage = (name, { appFolder = 'todo', applicationId = 'todo', manifestVersion = '5', frontend = '6', backend = '7', extra } = {}) => {
  const root = path.join(work, name);
  const app = path.join(root, 'applications', appFolder);
  fs.mkdirSync(path.join(app, 'backend'), { recursive: true });
  // `backend: null` makes an application without a backend: its manifest names no bundle
  fs.writeFileSync(path.join(app, 'application.json'), JSON.stringify({
    manifestVersion, id: applicationId, name: 'Todo', ui: { entryHtml: 'ui/index.html', frontendSdkContractVersion: frontend },
    ...(backend === null ? {} : { backend: { bundleManifest: 'backend/bundle.json' } }),
  }));
  if (backend !== null) fs.writeFileSync(path.join(app, 'backend', 'bundle.json'), JSON.stringify({ sdkCompatibility: { backendDefinitionContractVersion: backend } }));
  fs.writeFileSync(path.join(root, 'README.md'), 'generated');
  extra?.(root, app);
  const file = path.join(work, `${name}.tar.gz`);
  execFileSync('tar', ['-C', root, '-czf', file, '.']);
  return fs.readFileSync(file);
};

const entryFor = (bytes, overrides = {}) => ({
  id: 'acme/todo', name: 'Todo', description: 'A todo list.', publisher: 'Acme', version: '1.0.0', icon: ICON,
  requires: { manifestVersion: '5', frontendSdkContractVersion: '6', backendDefinitionContractVersion: '7' },
  packageUrl: 'https://example.invalid/todo-1.0.0.tar.gz', sha256: createHash('sha256').update(bytes).digest('hex'), ...overrides,
});
const run = (entries, bytesByUrl) => checkListing({ applications: entries }, async url => {
  if (!(url in bytesByUrl)) throw new Error('HTTP 404');
  return bytesByUrl[url];
});

test('an empty listing and a correct entry pass', async () => {
  assert.deepEqual((await run([], {})).problems, []);
  const bytes = makePackage('good');
  assert.deepEqual((await run([entryFor(bytes)], { 'https://example.invalid/todo-1.0.0.tar.gz': bytes })).problems, []);
});

test('a listing without an applications array is refused', async () => {
  assert.match((await checkListing({}, async () => Buffer.alloc(0))).problems[0], /no "applications" array/);
});

test('the entry fields are the ones the node reads', () => {
  const bytes = Buffer.from('x');
  const fields = overrides => entryFieldProblems(entryFor(bytes, overrides)).join(' | ');
  assert.match(fields({ id: 'Acme/Todo' }), /its id is not <publisher>\/<application>/);
  assert.match(fields({ id: 'todo' }), /its id is not/);
  assert.match(fields({ version: '1.0' }), /its version is not x\.y\.z/);
  assert.match(fields({ icon: 'https://x/icon.png' }), /its icon is not/);
  assert.match(fields({ icon: `data:image/png;base64,${'A'.repeat(70_000)}` }), /at most 65536 characters/);
  assert.match(fields({ packageUrl: 'http://example.com/a.tar.gz' }), /its packageUrl is not an https URL/);
  assert.match(fields({ sha256: 'ABC' }), /its sha256 is not 64 lowercase hex/);
  assert.match(fields({ requires: { manifestVersion: 5 } }), /its requires is not a map of text/);
  assert.match(fields({ requires: { licence: '1' } }), /its requires names licence, which this check does not know/);
  assert.match(fields({ name: ' ' }), /its name is missing/);
  assert.equal(fields({ translations: { 'zh-CN': { name: 'x' } } }), '');
  assert.match(fields({ translations: 'zh' }), /its translations is not a map/);
});

test('a package that does not hash to the entry is refused, naming both hashes', async () => {
  const bytes = makePackage('hash');
  const { problems } = await run([entryFor(bytes, { sha256: '0'.repeat(64) })], { 'https://example.invalid/todo-1.0.0.tar.gz': bytes });
  assert.match(problems[0], /^acme\/todo: its sha256 is 0{64}, but the package file at its packageUrl hashes to [0-9a-f]{64}$/);
});

test('a package that cannot be downloaded, or is not a tar.gz, is refused', async () => {
  const bytes = makePackage('download');
  assert.match((await run([entryFor(bytes)], {})).problems[0], /cannot be downloaded.*HTTP 404/);
  const junk = Buffer.from('not an archive');
  assert.match((await run([entryFor(junk)], { 'https://example.invalid/todo-1.0.0.tar.gz': junk })).problems[0], /not a readable \.tar\.gz/);
});

test('a package must hold exactly one application folder, named like the id', async () => {
  const two = makePackage('two', { extra: root => fs.mkdirSync(path.join(root, 'applications', 'other')) });
  assert.match((await run([entryFor(two)], { 'https://example.invalid/todo-1.0.0.tar.gz': two })).problems[0], /exactly one folder under applications\/.*other, todo/);
  const renamed = makePackage('renamed', { appFolder: 'tasks', applicationId: 'tasks' });
  assert.match((await run([entryFor(renamed)], { 'https://example.invalid/todo-1.0.0.tar.gz': renamed })).problems[0], /holds applications\/tasks\/, but its id ends in todo/);
  const wrongId = makePackage('wrong-id', { applicationId: 'other' });
  assert.match((await run([entryFor(wrongId)], { 'https://example.invalid/todo-1.0.0.tar.gz': wrongId })).problems.join('|'), /its application\.json says id "other", not todo/);
});

test('a package with a link is refused', async () => {
  const linked = makePackage('linked', { extra: (_root, app) => fs.symlinkSync('/etc/passwd', path.join(app, 'link')) });
  assert.match((await run([entryFor(linked)], { 'https://example.invalid/todo-1.0.0.tar.gz': linked })).problems[0], /holds applications\/todo\/link, which is not a file or a folder/);
});

test('the versions an entry requires are the ones the package declares', async () => {
  const bytes = makePackage('requires');
  const url = { 'https://example.invalid/todo-1.0.0.tar.gz': bytes };
  const wrong = await run([entryFor(bytes, { requires: { manifestVersion: '6', frontendSdkContractVersion: '6', backendDefinitionContractVersion: '7' } })], url);
  assert.match(wrong.problems[0], /its requires says manifestVersion 6, but its package declares 5/);
  const omitted = await run([entryFor(bytes, { requires: { manifestVersion: '5', frontendSdkContractVersion: '6' } })], url);
  assert.match(omitted.problems[0], /declares backendDefinitionContractVersion 7, but its requires does not list it/);
  const noBackend = makePackage('no-backend', { backend: null });
  const listsBackend = await run([entryFor(noBackend)], { 'https://example.invalid/todo-1.0.0.tar.gz': noBackend });
  assert.match(listsBackend.problems[0], /lists backendDefinitionContractVersion 7, which its package does not declare/);
  const exact = await run([entryFor(noBackend, { requires: { manifestVersion: '5', frontendSdkContractVersion: '6' } })], { 'https://example.invalid/todo-1.0.0.tar.gz': noBackend });
  assert.deepEqual(exact.problems, []);
});

test('an id listed twice is refused', async () => {
  const bytes = makePackage('twice');
  const entry = entryFor(bytes);
  assert.match((await run([entry, entry], { 'https://example.invalid/todo-1.0.0.tar.gz': bytes })).problems.join('|'), /acme\/todo: its id is listed twice/);
});
