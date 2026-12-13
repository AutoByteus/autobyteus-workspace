// Tests of the catalog reader (autobyteus-823): the test-file definition, the format, every refusal of the check on a small
// fixture tree, and the layer-key rule, one case per row in its order.
// Run: node --test scripts/test-catalog/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { isTestFile, layerOf, parseCatalog, resolve } from './catalog.mjs';

const group = (id, folders, extra = '') => [
  `### \`${id}\`: The ${id} feature`,
  `- Proves: what ${id} does`,
  `- Needed when: ${id} changes`,
  `- Code: \`src/${id}/\``,
  extra,
  '- Folders:',
  ...folders.map((f) => `  - \`${f}\``),
  '',
].join('\n');
const catalog = (...groups) => `# Test Catalog\n\n## How to use\n\nText.\n\n## Groups\n\n${groups.join('\n')}`;
// A fixture tree: folders and files as a stat function.
const tree = (paths) => {
  const dirs = new Set(); const files = new Set(paths.filter((p) => !p.endsWith('/')));
  for (const p of paths) for (let d = p.replace(/\/?[^/]*\/?$/, ''); d; d = d.replace(/\/?[^/]*$/, '')) dirs.add(d);
  for (const p of paths.filter((x) => x.endsWith('/'))) dirs.add(p.replace(/\/$/, ''));
  return (p) => (files.has(p) ? 'file' : dirs.has(p) ? 'dir' : null);
};
const check = (text, files, extraPaths = []) => {
  const parsed = parseCatalog(text);
  const resolved = resolve(parsed.lines, files, tree([...files, ...extraPaths]));
  return { parsed, resolved, messages: [...parsed.problems, ...resolved.problems].map((p) => p.message) };
};

test('isTestFile: the definition, tickets excluded', () => {
  for (const yes of ['a/x.test.ts', 'a/x.spec.ts', 'a/x.test.tsx', 'a/x.spec.mjs', 'a/x.test.mts', 'a/x.test.js', 'a/x.spec.jsx',
    'autobyteus-web/tests/e2e/foo-probe.mjs', 'autobyteus-web/tests/e2e/phone/x-cases.mjs', 'scripts/tests/test_x.py', 'linux-install/a_test.go',
    'autobyteus-application-frontend-sdk/tests/application-startup.type-test.ts',
    'autobyteus-web/scripts/electron-launch/__tests__/launchPorts.node-test.mjs',
    'autobyteus-ios/AutoByteusMobileCoreTests/CantReachReasonTests.swift',
    'autobyteus-ios/AutoByteusMobileUITests/AutoByteusMobileUITests.swift',
    'autobyteus-android/app/src/test/java/org/autobyteus/mobile/MainActivityManifestTest.kt',
    'autobyteus-android/app/src/androidTest/java/org/autobyteus/mobile/DesktopFullScreenWindowTest.kt']) {
    assert.equal(isTestFile(yes), true, yes);
  }
  for (const no of ['a/x.ts', 'a/x.test.json', 'a/x.test.cjs', 'autobyteus-web/tests/e2e/fixtures/a.mjs', 'autobyteus-web/tests/e2e/helpers/a.mjs',
    'autobyteus-web/tests/e2e/x/fixtures/a.mjs', 'autobyteus-web/tests/x.mjs', 'scripts/tests/x_test.py', 'a/go_test.txt',
    'tickets/done/x/a.test.ts', 'autobyteus-web/tickets/x/a.test.ts',
    'a/x.type-test.js', 'a/x.node-test.js', 'tickets/x/a.node-test.mjs',
    'autobyteus-ios/AutoByteusMobileCoreTests/Media/StubNodeProtocol.swift', 'autobyteus-ios/AutoByteusMobile/AppTests.txt',
    'tickets/x/autobyteus-ios/ATests.swift', 'other/ATests.swift',
    'autobyteus-android/app/src/test/java/org/autobyteus/mobile/media/TinyHttpServer.kt',
    'autobyteus-android/app/src/androidTest/java/org/autobyteus/mobile/media/RangeFileServer.kt',
    'autobyteus-android/app/src/main/java/org/autobyteus/mobile/LatestTest.kt']) {
    assert.equal(isTestFile(no), false, no);
  }
});

test('a correct catalog: each file resolves to its one line, no problem', () => {
  const files = ['pkg/tests/alpha/a.test.ts', 'pkg/tests/alpha/deep/b.test.ts', 'pkg/tests/beta/c.test.ts'];
  const { parsed, resolved, messages } = check(catalog(group('alpha', ['pkg/tests/alpha/']), group('beta', ['pkg/tests/beta/'])), files);
  assert.deepEqual(messages, []);
  assert.deepEqual(parsed.groups.map((g) => [g.id, g.title, g.proves, g.neededWhen, g.code]), [
    ['alpha', 'The alpha feature', 'what alpha does', 'alpha changes', '`src/alpha/`'],
    ['beta', 'The beta feature', 'what beta does', 'beta changes', '`src/beta/`'],
  ]);
  assert.deepEqual(files.map((f) => resolved.lineOf.get(f).group), ['alpha', 'alpha', 'beta']);
});

test('refusal: a test file in no line\'s folder (uncovered)', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/tests/alpha/'])), ['pkg/tests/alpha/a.test.ts', 'pkg/tests/b.test.ts']);
  assert.deepEqual(messages, ['test file `pkg/tests/b.test.ts` is in no folder line\'s folder; put it in its group\'s folder or add a line']);
});

test('refusal: a line under no defined group (unknown group)', () => {
  const text = catalog(group('alpha', ['pkg/a/'])) + '\n### alpha2 without backticks\n- Folders:\n  - `pkg/b/`\n';
  const { messages } = check(text, ['pkg/a/a.test.ts', 'pkg/b/b.test.ts']);
  assert.ok(messages.some((m) => /cannot read the group heading/.test(m)), messages.join('\n'));
  assert.ok(messages.some((m) => m === '"- Folders:" belongs to no defined group'), messages.join('\n'));
  assert.ok(messages.some((m) => m === 'folder line `pkg/b/` belongs to no defined group'), messages.join('\n'));
});

test('refusal: a line that names a file', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a/', 'pkg/b/x.test.ts'])), ['pkg/a/a.test.ts', 'pkg/b/x.test.ts']);
  assert.ok(messages.includes('`pkg/b/x.test.ts` names a file, not a folder'), messages.join('\n'));
});

test('refusal: a line that names a missing folder', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a/', 'pkg/gone/'])), ['pkg/a/a.test.ts']);
  assert.deepEqual(messages, ['`pkg/gone/` is not an existing folder']);
});

test('refusal: a line that covers no test file (empty line)', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a/', 'pkg/docs/'])), ['pkg/a/a.test.ts'], ['pkg/docs/readme.md']);
  assert.deepEqual(messages, ['`pkg/docs/` covers no test file']);
});

test('refusal: a line without the trailing slash', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a'])), ['pkg/a/a.test.ts']);
  assert.deepEqual(messages, ['`pkg/a` must end with /']);
});

test('refusal: a repeated line', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a/']), group('beta', ['pkg/a/', 'pkg/b/'])), ['pkg/a/a.test.ts', 'pkg/b/b.test.ts']);
  assert.ok(messages.some((m) => /^`pkg\/a\/` repeats line \d+$/.test(m)), messages.join('\n'));
});

test('refusal: a nested line', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a/']), group('beta', ['pkg/a/inner/'])), ['pkg/a/a.test.ts', 'pkg/a/inner/b.test.ts']);
  assert.ok(messages.some((m) => /^`pkg\/a\/inner\/` lies inside line \d+ \(`pkg\/a\/`\); lines never nest$/.test(m)), messages.join('\n'));
});

test('refusal: a group without a line', () => {
  const { messages } = check(catalog(group('alpha', ['pkg/a/']), group('beta', [])), ['pkg/a/a.test.ts']);
  assert.deepEqual(messages, ['group `beta` has no folder line']);
});

test('refusal: an unparsable catalog (no Groups section, a missing field, a bad item, a bad or repeated id)', () => {
  assert.deepEqual(parseCatalog('# Test Catalog\n').problems.map((p) => p.message), ['the catalog has no "## Groups" section']);
  const missing = catalog(group('alpha', ['pkg/a/']).replace('- Proves: what alpha does\n', ''));
  assert.deepEqual(parseCatalog(missing).problems.map((p) => p.message), ['group `alpha` has no "- Proves:"']);
  const badItem = catalog(group('alpha', ['pkg/a/']).replace('  - `pkg/a/`', '  - `pkg/a/`\n  - pkg/b/'));
  assert.deepEqual(parseCatalog(badItem).problems.map((p) => p.message), ['cannot read the folder line "  - pkg/b/"; expected   - `<folder>/`']);
  const badIds = catalog(group('Alpha_1', ['pkg/a/']), group('beta', ['pkg/b/']), group('beta', ['pkg/c/']));
  assert.deepEqual(parseCatalog(badIds).problems.map((p) => p.message), ['group id `Alpha_1` may hold only a-z, 0-9 and -', 'group id `beta` is defined twice']);
  const stray = '# T\n\n## Groups\n\nloose text\n' + group('alpha', ['pkg/a/']);
  assert.deepEqual(parseCatalog(stray).problems.map((p) => p.message), ['cannot read "loose text"']);
});

test('a group\'s other prose and the sections after Groups are not read as lines', () => {
  const text = catalog(group('alpha', ['pkg/a/'], 'A continuation of the description.')) + '\n## Appendix\n\n  - `not/a/line/`\n';
  const { parsed, messages } = check(text, ['pkg/a/a.test.ts']);
  assert.deepEqual(messages, []);
  assert.deepEqual(parsed.lines.map((l) => l.path), ['pkg/a/']);
});

test('layerOf: each row of the ordered rule, first match wins', () => {
  const pkg = (dir) => ['autobyteus-ts', 'applications/brief-studio', 'autobyteus-message-gateway', 'autobyteus-application-frontend-sdk'].includes(dir);
  const rows = [
    ['autobyteus-web/scripts/isolated-app/__tests__/cli.node-test.mjs', 'node-test'],
    ['autobyteus-server-ts/tests/unit/x.node-test.mjs', 'node-test'],
    ['autobyteus-server-ts/tests/real-release/voice.real-release.test.ts', 'server-real-release'],
    ['autobyteus-server-ts/docker/starter/tests/node-starter.test.mjs', 'server-starter'],
    ['autobyteus-server-ts/tests/e2e/projects/x.e2e.test.ts', 'server-e2e'],
    ['autobyteus-server-ts/tests/e2e/x/y.integration.test.ts', 'server-e2e'],
    ['autobyteus-server-ts/tests/integration/api/x.test.ts', 'server-integration'],
    ['autobyteus-server-ts/tests/app-data-migrations/v1/x.integration.test.ts', 'server-integration'],
    ['autobyteus-server-ts/tests/unit/x.test.ts', 'server-unit'],
    ['autobyteus-server-ts/tests/release/record-released-migration-order.test.ts', 'server-unit'],
    ['autobyteus-web/electron/server/__tests__/x.spec.ts', 'web-electron'],
    ['autobyteus-web/tests/e2e/settings/mobile-settings-cases.mjs', 'web-phone-case'],
    ['autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs', 'web-probe'],
    ['autobyteus-web/linux-install/internal/a_test.go', 'web-linux-install'],
    ['autobyteus-web/stores/__tests__/agent-runs/agentRunStore.spec.ts', 'web-nuxt'],
    ['autobyteus-web/tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts', 'web-nuxt'],
    ['test-support/conversation-order/x.spec.ts', 'harness:conversation-order'],
    ['scripts/tests/test_release_smoke.py', 'scripts-python'],
    ['scripts/module-cycles/check.test.mjs', 'scripts-node'],
    ['autobyteus-android/app/src/test/java/org/autobyteus/mobile/MainActivityManifestTest.kt', 'android-unit'],
    ['autobyteus-android/app/src/androidTest/java/org/autobyteus/mobile/DesktopFullScreenWindowTest.kt', 'android-device'],
    ['autobyteus-ios/AutoByteusMobileCoreTests/CantReachReasonTests.swift', 'ios'],
    ['autobyteus-application-frontend-sdk/tests/application-startup.type-test.ts', 'package:autobyteus-application-frontend-sdk'],
    ['autobyteus-ts/tests/unit/llm/x.test.ts', 'package:autobyteus-ts'],
    ['applications/brief-studio/frontend-src/x.test.ts', 'package:applications/brief-studio'],
  ];
  for (const [path, key] of rows) assert.equal(layerOf(path, pkg), key, path);
  assert.equal(layerOf('loose/x.test.ts', () => false), 'package:.');
});
