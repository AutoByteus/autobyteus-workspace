import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { checkMinimumAutobyteusVersion } from '../dist/engine/autobyteus-engine-controller.js';
import { MINIMUM_AUTOBYTEUS_VERSION } from '../dist/engine/minimum-autobyteus-version.js';
import { FAKE_INSTALLATION_VERSION } from './helpers/fake-autobyteus.mjs';
import { RAISED_MINIMUM_AUTOBYTEUS_VERSION } from './helpers/raised-minimum-hooks.mjs';

const MINIMUM_FILE = new URL('../dist/engine/minimum-autobyteus-version.js', import.meta.url);

test('the recorded minimum is a valid AutoByteus release version', async () => {
  // The file's text: an import gives the suites the raised minimum (below).
  const recorded = /MINIMUM_AUTOBYTEUS_VERSION = '([^']*)'/.exec(await fs.readFile(MINIMUM_FILE, 'utf8'))?.[1];
  assert.match(recorded ?? '', /^\d+\.\d+\.\d+(-beta\.\d+)?$/);
});

test('the suites and the processes they spawn run with the minimum raised above every real release', () => {
  const how = 'run the suites with `pnpm test`, or with node --import ./tests/helpers/raised-minimum.mjs';
  assert.equal(MINIMUM_AUTOBYTEUS_VERSION, RAISED_MINIMUM_AUTOBYTEUS_VERSION, how);

  // A process that inherits the environment, as a spawned CLI does.
  const script = `import { MINIMUM_AUTOBYTEUS_VERSION as minimum } from ${JSON.stringify(MINIMUM_FILE.href)};`
    + ' process.stdout.write(minimum);';
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
  assert.equal(child.stdout, RAISED_MINIMUM_AUTOBYTEUS_VERSION, how);

  // The fake installation's default version still meets it, so a test can ignore the minimum.
  checkMinimumAutobyteusVersion({
    installedVersion: FAKE_INSTALLATION_VERSION,
    minimumVersion: RAISED_MINIMUM_AUTOBYTEUS_VERSION,
    location: 'the fake installation',
  });
});
