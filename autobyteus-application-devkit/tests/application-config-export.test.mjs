// The real `configureStandaloneApplication` export of this repository's built server (autobyteus-39 SR-007, SR-008),
// called as the engine runner calls it: in its own process, with the input over a private channel (here stdin), never
// argv. It proves the server's shapes are the ones the devkit declares (engine-protocol.ts) and the normative text in
// autobyteus-server-ts/docs/modules/applications.md: the translation for every field kind, and the engine rule for
// changes. Values are synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from '../../autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs';

const devkitRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverEntry = path.resolve(devkitRoot, '..', 'autobyteus-server-ts', 'dist', 'index.js');
const root = path.join(devkitRoot, '.tmp-tests', `${Date.now()}-${process.pid}-config-export`);
const SECRET = 'synthetic-export-secret-91c4';
let packageRoot;

// Reads the input from stdin, calls the export, writes { result } or { error } to the file named in argv.
const CALLER = `
import fs from 'node:fs';
const [entry, outcomePath] = process.argv.slice(2);
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
const { configureStandaloneApplication } = await import(entry);
try {
  fs.writeFileSync(outcomePath, JSON.stringify({ result: await configureStandaloneApplication(input) }));
} catch (error) {
  fs.writeFileSync(outcomePath, JSON.stringify({ error: { name: error.name, message: error.message } }));
}
`;

const callExport = async (appDataDir, changes) => {
  const outcomePath = path.join(root, `outcome-${Date.now()}.json`);
  const callerPath = path.join(root, 'caller.mjs');
  await fs.writeFile(callerPath, CALLER);
  const argv = [callerPath, pathToFileURL(serverEntry).href, outcomePath];
  const output = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, argv, {
      env: { PATH: process.env.PATH, HOME: path.join(root, 'home'), TMPDIR: root, APP_ENV: 'test', AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let text = '';
    child.stdout.on('data', (chunk) => { text += chunk; });
    child.stderr.on('data', (chunk) => { text += chunk; });
    child.on('error', reject);
    child.on('exit', () => resolve(text));
    child.stdin.end(JSON.stringify({
      packageRoot, localApplicationId: CONFIGURATION_PROBE_APPLICATION_ID, appDataDir, changes,
    }));
  });
  assert.equal(output.includes(SECRET), false, 'secret in the engine output');
  assert.equal(argv.some((arg) => arg.includes(SECRET)), false, 'secret in argv');
  return JSON.parse(await fs.readFile(outcomePath, 'utf8'));
};

test.before(async () => {
  await fs.mkdir(path.join(root, 'home'), { recursive: true });
  ({ packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, 'package') }));
});

test.after(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

const field = (key, kind, value, valueSource) => ({
  key, kind, required: false, value, valueSource, secretState: null, issue: null,
});

test('the export translates every field kind into the frozen result shape', { timeout: 300_000 }, async () => {
  const dataDir = path.join(root, 'data-kinds');
  const read = await callExport(dataDir, []);
  assert.deepEqual(read, { result: {
    fields: [
      field('greeting', 'text', 'hello', 'DEFAULT'),
      field('draftTone', 'choice', 'friendly', 'DEFAULT'),
      field('platforms', 'multiChoice', ['reddit'], 'DEFAULT'),
      field('maxLeads', 'number', 10, 'DEFAULT'),
      field('verbose', 'boolean', false, 'DEFAULT'),
      { key: 'apiKey', kind: 'secret', required: false, value: null, valueSource: null, secretState: 'NOT_SET', issue: null },
    ],
    ready: true,
    issues: [],
  } });

  const saved = await callExport(dataDir, [
    { key: 'greeting', action: 'SET_VALUE', value: 'hi there' },
    { key: 'draftTone', action: 'SET_VALUE', value: 'direct' },
    { key: 'platforms', action: 'SET_VALUE', value: ['reddit', 'hackernews'] },
    { key: 'maxLeads', action: 'SET_VALUE', value: 25 },
    { key: 'verbose', action: 'SET_VALUE', value: true },
    { key: 'apiKey', action: 'SET_SECRET', secret: SECRET },
  ]);
  assert.deepEqual(saved.result.fields, [
    field('greeting', 'text', 'hi there', 'SAVED'),
    field('draftTone', 'choice', 'direct', 'SAVED'),
    field('platforms', 'multiChoice', ['reddit', 'hackernews'], 'SAVED'),
    field('maxLeads', 'number', 25, 'SAVED'),
    field('verbose', 'boolean', true, 'SAVED'),
    { key: 'apiKey', kind: 'secret', required: false, value: null, valueSource: null, secretState: 'SET', issue: null },
  ]);
  assert.equal(JSON.stringify(saved).includes(SECRET), false, 'secret in the result');

  // A declaration-based refusal: one `<key>: <message>` line per issue, value-free.
  const refused = await callExport(dataDir, [{ key: 'maxLeads', action: 'SET_VALUE', value: 99 }]);
  assert.deepEqual(refused, { error: { name: 'StandaloneConfigurationRefusal', message: 'maxLeads: Maximum leads must be at most 50.' } });
});

test('an action the engine does not know refuses the whole call before anything is opened or written', { timeout: 300_000 }, async () => {
  const dataDir = path.join(root, 'data-rule');
  await callExport(dataDir, [
    { key: 'greeting', action: 'SET_VALUE', value: 'kept' },
    { key: 'apiKey', action: 'SET_SECRET', secret: SECRET },
  ]);

  const refused = await callExport(dataDir, [
    { key: 'greeting', action: 'SET_VALUE', value: 'not written' },
    { key: 'apiKey', action: 'SET_SECRET', secret: `${SECRET}-2` },
    { key: 'greeting', action: 'RENAME', to: 'salutation' },
  ]);
  assert.deepEqual(refused, { error: {
    name: 'StandaloneConfigurationRefusal',
    message: "This AutoByteus does not support the configuration change 'RENAME'. Update AutoByteus.",
  } });
  const after = await callExport(dataDir, []);
  assert.deepEqual(after.result.fields.find((entry) => entry.key === 'greeting'), field('greeting', 'text', 'kept', 'SAVED'));
  assert.equal(after.result.fields.find((entry) => entry.key === 'apiKey').secretState, 'SET');

  // Nothing is opened either: a data dir that does not exist is not created.
  const untouched = path.join(root, 'data-never-opened');
  const refusedFresh = await callExport(untouched, [{ key: 'greeting', action: 'MERGE' }]);
  assert.match(refusedFresh.error.message, /does not support the configuration change 'MERGE'/);
  await assert.rejects(() => fs.stat(untouched), { code: 'ENOENT' });

  // Unknown extra properties of a known change are ignored.
  const extra = await callExport(dataDir, [{ key: 'greeting', action: 'SET_VALUE', value: 'with extra', note: 'ignored' }]);
  assert.deepEqual(extra.result.fields[0], field('greeting', 'text', 'with extra', 'SAVED'));
});

// autobyteus-732 SR-006: `config` runs no migration. A data dir an older devkit made still holds an application folder
// with its released long name (no folder record yet): the export refuses before it opens any application storage, and
// the folder is left exactly as it was. A fresh data dir (the tests above) has nothing waiting and is configured.
test('an older data dir whose application folder still has its released name is refused until a host prepares it', { timeout: 300_000 }, async () => {
  const dataDir = path.join(root, 'data-older-devkit');
  const releasedFolder = path.join(dataDir, 'applications', 'bundle-app__released-long-name', 'db');
  await fs.mkdir(releasedFolder, { recursive: true });
  await fs.writeFile(path.join(releasedFolder, 'platform.sqlite'), '');

  const refused = await callExport(dataDir, [{ key: 'greeting', action: 'SET_VALUE', value: 'not written' }]);

  assert.deepEqual(refused, { error: {
    name: 'StandaloneConfigurationRefusal',
    message: 'Start the application host once to prepare this data folder.',
  } });
  assert.deepEqual(await fs.readdir(path.join(dataDir, 'applications', 'bundle-app__released-long-name', 'db')), ['platform.sqlite']);
  assert.equal((await fs.stat(path.join(releasedFolder, 'platform.sqlite'))).size, 0);
});
