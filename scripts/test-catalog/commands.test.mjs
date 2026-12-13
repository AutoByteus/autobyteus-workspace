// End-to-end tests of `check:test-catalog` and `test-catalog:files` (autobyteus-823) on temporary git repositories: exit
// codes 0, 1 and 2, their output, an untracked test file, a deleted one, the browser case-module refusals, the run line,
// and an unknown group id.
// Run: node --test scripts/test-catalog/*.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const TOOL_DIR = dirname(fileURLToPath(import.meta.url));
const CATALOG = `# Test Catalog

## How to use

Text.

## Groups

### \`alpha\`: Alpha
- Proves: alpha works
- Needed when: alpha changes
- Code: \`src/alpha/\`
- Folders:
  - \`autobyteus-server-ts/tests/alpha/\`
  - \`autobyteus-web/tests/e2e/alpha/\`

### \`beta\`: Beta
- Proves: beta works
- Needed when: beta changes
- Code: \`src/beta/\`
- Folders:
  - \`pkg/tests/\`
`;

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'test-catalog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const write = (path, text = '') => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), text); };
  execFileSync('git', ['init', '-q', dir]);
  write('TEST-CATALOG.md', CATALOG);
  write('autobyteus-server-ts/tests/alpha/a.test.ts');
  write('autobyteus-server-ts/tests/alpha/e2e-like/b.integration.test.ts');
  write('autobyteus-web/tests/e2e/alpha/alpha-probe.mjs', "import { run } from './alpha-cases.mjs';\n");
  write('autobyteus-web/tests/e2e/alpha/alpha-cases.mjs', '// Alpha cases.\n// test-catalog-run: --cases ALP-1,ALP-2\nexport const run = 1;\n');
  write('pkg/package.json', '{}');
  write('pkg/tests/c.test.ts');
  execFileSync('git', ['-C', dir, 'add', '.']);
  return { dir, write };
}
const run = (command, cwd, ...argv) => {
  const r = spawnSync(process.execPath, [join(TOOL_DIR, command), ...argv], { cwd, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

test('check: exit 0 and a summary on a tree that agrees with its catalog, from a subfolder too', (t) => {
  const { dir } = fixture(t);
  const r = run('check.mjs', join(dir, 'pkg'));
  assert.equal(r.code, 0, r.out + r.err);
  assert.equal(r.out, 'check:test-catalog: 5 test files in 2 groups, 3 folder lines; OK\n');
});

test('check: exit 1 names an untracked test file outside every line, and a line that covers nothing', (t) => {
  const { dir, write } = fixture(t);
  write('autobyteus-server-ts/tests/stray.test.ts');
  write('TEST-CATALOG.md', CATALOG.replace('  - `pkg/tests/`', '  - `pkg/tests/`\n  - `pkg/docs/`'));
  write('pkg/docs/readme.md');
  const r = run('check.mjs', dir);
  assert.equal(r.code, 1, r.out + r.err);
  assert.equal(r.out, [
    'test file `autobyteus-server-ts/tests/stray.test.ts` is in no folder line\'s folder; put it in its group\'s folder or add a line',
    'TEST-CATALOG.md:23: `pkg/docs/` covers no test file',
    'check:test-catalog: 2 problem(s)',
    '',
  ].join('\n'));
});

test('check: a test file deleted from disk but not from the index is not counted (a plain rm)', (t) => {
  const { dir } = fixture(t);
  rmSync(join(dir, 'pkg/tests/c.test.ts'));
  const r = run('check.mjs', dir);
  assert.equal(r.code, 1, r.out + r.err);
  assert.equal(r.out, 'TEST-CATALOG.md:22: `pkg/tests/` covers no test file\ncheck:test-catalog: 1 problem(s)\n');
});

test('check: exit 1 names a case module that no probe imports', (t) => {
  const { dir, write } = fixture(t);
  write('autobyteus-web/tests/e2e/alpha/alpha-probe.mjs', '');
  const r = run('check.mjs', dir);
  assert.equal(r.code, 1, r.out + r.err);
  assert.equal(r.out, 'case module `autobyteus-web/tests/e2e/alpha/alpha-cases.mjs` is imported by no probe; no command runs it\ncheck:test-catalog: 1 problem(s)\n');
});

test('check: exit 1 names a case module of another probe than the phone\'s with no run line or two; the phone\'s need none', (t) => {
  const { dir, write } = fixture(t);
  const refusal = 'case module `autobyteus-web/tests/e2e/alpha/alpha-cases.mjs` does not declare the arguments of '
    + '`autobyteus-web/tests/e2e/alpha/alpha-probe.mjs` that run it; give it one line `// test-catalog-run: <arguments>` '
    + '(`(none)` when `node autobyteus-web/tests/e2e/alpha/alpha-probe.mjs` runs it)\ncheck:test-catalog: 1 problem(s)\n';
  write('autobyteus-web/tests/e2e/alpha/alpha-cases.mjs', 'export const run = 1;\n');
  const none = run('check.mjs', dir);
  assert.equal(none.code, 1, none.out + none.err);
  assert.equal(none.out, refusal);
  write('autobyteus-web/tests/e2e/alpha/alpha-cases.mjs', '// test-catalog-run: --cases ALP-1\n// test-catalog-run: --cases ALP-2\n');
  const two = run('check.mjs', dir);
  assert.equal(two.code, 1, two.out + two.err);
  assert.equal(two.out, refusal);
  write('TEST-CATALOG.md', CATALOG.replace('  - `autobyteus-web/tests/e2e/alpha/`', '  - `autobyteus-web/tests/e2e/alpha/`\n  - `autobyteus-web/tests/e2e/phone/`'));
  write('autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs', "import { x } from '../alpha/alpha-cases.mjs';\n");
  const phone = run('check.mjs', dir);
  assert.equal(phone.code, 0, phone.out + phone.err);
  const files = run('files.mjs', dir, 'alpha');
  assert.match(files.out, /^web-phone-case \(1\)\n  autobyteus-web\/tests\/e2e\/alpha\/alpha-cases\.mjs$/m);
});

test('check: exit 1 on a catalog it cannot parse', (t) => {
  const { dir, write } = fixture(t);
  write('TEST-CATALOG.md', CATALOG.replace('### `beta`: Beta', '### beta'));
  const r = run('check.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /TEST-CATALOG\.md:17: cannot read the group heading "### beta"/);
});

test('check: exit 2 without a catalog, outside a repository, or with an argument', (t) => {
  const { dir } = fixture(t);
  rmSync(join(dir, 'TEST-CATALOG.md'));
  const missing = run('check.mjs', dir);
  assert.equal(missing.code, 2);
  assert.match(missing.err, /cannot read its inputs: .*TEST-CATALOG\.md/);
  const outside = mkdtempSync(join(tmpdir(), 'test-catalog-outside-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  assert.equal(run('check.mjs', outside).code, 2);
  assert.equal(run('check.mjs', dir, '--fix').code, 2);
});

test('files: each file of the named groups under its layer key, groups in the order named', (t) => {
  const { dir } = fixture(t);
  const r = run('files.mjs', dir, 'beta', 'alpha');
  assert.equal(r.code, 0, r.err);
  assert.equal(r.err, '');
  assert.equal(r.out, [
    '## beta: Beta (1 files)',
    'package:pkg (1)',
    '  pkg/tests/c.test.ts',
    '## alpha: Alpha (4 files)',
    'server-integration (1)',
    '  autobyteus-server-ts/tests/alpha/e2e-like/b.integration.test.ts',
    'server-unit (1)',
    '  autobyteus-server-ts/tests/alpha/a.test.ts',
    'web-probe (1)',
    '  autobyteus-web/tests/e2e/alpha/alpha-probe.mjs',
    'web-probe-case:autobyteus-web/tests/e2e/alpha/alpha-probe.mjs --cases ALP-1,ALP-2 (1)',
    '  autobyteus-web/tests/e2e/alpha/alpha-cases.mjs',
    '',
  ].join('\n'));
});

test('files: exit 1 on an unknown id, on no id, and on a catalog it cannot parse; a check problem only warns', (t) => {
  const { dir, write } = fixture(t);
  const unknown = run('files.mjs', dir, 'alpha', 'gamma', 'delta');
  assert.equal(unknown.code, 1);
  assert.equal(unknown.err, 'test-catalog:files: unknown group id(s): gamma, delta\n');
  assert.equal(unknown.out, '');
  assert.equal(run('files.mjs', dir).code, 1);
  write('autobyteus-server-ts/tests/stray.test.ts');
  const warned = run('files.mjs', dir, 'beta');
  assert.equal(warned.code, 0);
  assert.match(warned.err, /warning: the catalog check finds 1 problem\(s\); run pnpm check:test-catalog/);
  write('TEST-CATALOG.md', CATALOG.replace('- Proves: beta works\n', ''));
  const broken = run('files.mjs', dir, 'beta');
  assert.equal(broken.code, 1);
  assert.match(broken.err, /group `beta` has no "- Proves:"/);
});

test('files: exit 2 without a catalog', (t) => {
  const { dir } = fixture(t);
  rmSync(join(dir, 'TEST-CATALOG.md'));
  assert.equal(run('files.mjs', dir, 'alpha').code, 2);
});
