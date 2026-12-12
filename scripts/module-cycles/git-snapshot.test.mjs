// Tests of the Git owner (autobyteus-98) against real temporary repositories: which commits each stage compares, which
// working-tree changes block the check, and how tree and blob reads are framed. Nothing here touches a product checkout.
// Run: node --test scripts/module-cycles/*.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { dirtyInputs, openRepository, readBlobs, readTree, resolveCommit, selectComparison } from './git-snapshot.mjs';
import { isCheckInput } from './source-index.mjs';
import { createFixture } from './test-support.mjs';

const repoOf = (fx) => openRepository(fx.dir);

function history(t) {
  const fx = createFixture(t);
  const first = fx.git('rev-parse', 'HEAD');
  fx.write('autobyteus-ts/src/one.ts', 'export const one = 1;\n');
  const second = fx.commit('second');
  fx.write('autobyteus-ts/src/two.ts', 'export const two = 2;\n');
  const third = fx.commit('third');
  return { fx, first, second, third };
}

test('openRepository: a folder outside any work tree is a diagnostic', (t) => {
  const outside = mkdtempSync(join(tmpdir(), 'module-cycles-outside-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  assert.throws(() => openRepository(outside), /is not inside a Git work tree/);
});

test('strict: the fetched target must be contained in HEAD, and it is the base', (t) => {
  const { fx, second, third } = history(t);
  fx.setTarget(second);
  const plan = selectComparison(repoOf(fx), { mode: 'strict' });
  assert.deepEqual([plan.base, plan.target, plan.candidate], [second, second, third]);
  assert.match(plan.scope, /strict/);
});

test('strict: a target that moved on, or diverged from the branch, is not contained and the diagnostic says what to do', (t) => {
  const { fx, first, third } = history(t);
  fx.git('checkout', '-q', '-b', 'other', first);
  fx.write('autobyteus-ts/src/other.ts', 'export {};\n');
  const other = fx.commit('target moved');
  fx.git('checkout', '-q', 'main');
  fx.setTarget(other);
  assert.throws(() => selectComparison(repoOf(fx), { mode: 'strict' }), (error) => {
    assert.match(error.message, new RegExp(`origin/personal \\(${other}\\) is not contained in HEAD \\(${third}\\)`));
    assert.match(error.message, /integrate origin\/personal into the branch, commit, and rerun; use --ticket only for evidence before integration/);
    return true;
  });
});

test('a missing fetched target is a diagnostic that names the fetch, and the check never fetches', (t) => {
  const { fx } = history(t);
  for (const mode of ['strict', 'ticket']) assert.throws(() => selectComparison(repoOf(fx), { mode }), /does not name a commit in this repository; the check never fetches; run: git fetch origin personal/);
});

test('ticket: the single merge base of the target and HEAD is the base', (t) => {
  const { fx, first, second, third } = history(t);
  fx.git('checkout', '-q', '-b', 'other', second);
  fx.write('autobyteus-ts/src/other.ts', 'export {};\n');
  const other = fx.commit('target moved');
  fx.git('checkout', '-q', 'main');
  fx.setTarget(other);
  const plan = selectComparison(repoOf(fx), { mode: 'ticket' });
  assert.deepEqual([plan.base, plan.target, plan.candidate], [second, other, third]);
  assert.match(plan.scope, /ticket/);
  assert.notEqual(plan.base, first);
});

test('ticket: several merge bases are refused, and the diagnostic names the remedy', (t) => {
  const fx = createFixture(t);
  const root = fx.git('rev-parse', 'HEAD');
  fx.git('checkout', '-q', '-b', 'left', root);
  fx.write('autobyteus-ts/src/left.ts', 'export {};\n');
  const left = fx.commit('left');
  fx.git('checkout', '-q', '-b', 'right', root);
  fx.write('autobyteus-ts/src/right.ts', 'export {};\n');
  const right = fx.commit('right');
  fx.git('checkout', '-q', '-b', 'merged-left', left);
  fx.git('merge', '-q', '--no-ff', '-m', 'left takes right', right);
  fx.write('autobyteus-ts/src/on-left.ts', 'export {};\n');
  const head = fx.commit('on left');
  fx.git('checkout', '-q', '-b', 'merged-right', right);
  fx.git('merge', '-q', '--no-ff', '-m', 'right takes left', left);
  fx.write('autobyteus-ts/src/on-right.ts', 'export {};\n');
  fx.setTarget(fx.commit('on right'));
  fx.git('checkout', '-q', 'merged-left');
  assert.equal(fx.git('rev-parse', 'HEAD'), head);
  assert.throws(() => selectComparison(repoOf(fx), { mode: 'ticket' }), (error) => {
    assert.match(error.message, /have 2 merge bases/);
    assert.ok(error.message.includes(left) && error.message.includes(right));
    assert.match(error.message, /refresh the base by integrating origin\/personal into the branch, commit, and run the strict check/);
    return true;
  });
});

test('ticket: unrelated histories are refused', (t) => {
  const { fx } = history(t);
  fx.git('checkout', '-q', '--orphan', 'unrelated');
  fx.setTarget(fx.commit('unrelated root'));
  fx.git('checkout', '-q', 'main');
  assert.throws(() => selectComparison(repoOf(fx), { mode: 'ticket' }), /share no history; the ticket base cannot be chosen/);
});

test('a shallow clone: the ticket merge base is refused; the strict check still works when the target is contained', (t) => {
  const { fx, third } = history(t);
  const parent = mkdtempSync(join(tmpdir(), 'module-cycles-clone-'));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const clone = join(parent, 'clone');
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${fx.dir}`, clone], { env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' } });
  execFileSync('git', ['update-ref', 'refs/remotes/origin/personal', third], { cwd: clone });
  const repo = openRepository(clone);
  assert.throws(() => selectComparison(repo, { mode: 'ticket' }), /this clone is shallow, so the merge base of the ticket cannot be trusted/);
  assert.equal(selectComparison(repo, { mode: 'strict' }).base, third);
});

test('base: an ancestor of HEAD is accepted (diagnostic only); a non-ancestor and an unknown name are refused', (t) => {
  const { fx, first, second, third } = history(t);
  const repo = repoOf(fx);
  const plan = selectComparison(repo, { mode: 'base', ref: 'HEAD~2' });
  assert.deepEqual([plan.base, plan.candidate], [first, third]);
  assert.match(plan.scope, /diagnostic only/);
  assert.equal(selectComparison(repo, { mode: 'base', ref: 'HEAD' }).base, third);
  assert.equal(selectComparison(repo, { mode: 'base', ref: second }).base, second);
  fx.git('checkout', '-q', '-b', 'side', first);
  fx.write('autobyteus-ts/src/side.ts', 'export {};\n');
  const side = fx.commit('side');
  fx.git('checkout', '-q', 'main');
  assert.throws(() => selectComparison(repo, { mode: 'base', ref: side }), /is not an ancestor of HEAD/);
  assert.throws(() => selectComparison(repo, { mode: 'base', ref: 'no-such-ref' }), /'no-such-ref' does not name a commit in this repository; fix the --base argument/);
});

test('a ref that looks like a Git option is a name, never an option', (t) => {
  const { fx } = history(t);
  const target = join(fx.dir, 'option-was-honored');
  assert.throws(() => resolveCommit(repoOf(fx), `--output=${target}`, 'remedy'), /does not name a commit/);
  assert.throws(() => selectComparison(repoOf(fx), { mode: 'base', ref: `--upload-pack=touch ${target}` }), /does not name a commit/);
  assert.equal(existsSync(target), false);
});

test('dirtyInputs: modified, staged, untracked, renamed and unmerged inputs block; unrelated and test files do not', (t) => {
  const { fx } = history(t);
  const repo = repoOf(fx);
  assert.deepEqual(dirtyInputs(repo, isCheckInput), { dirty: [], conflicts: [] });
  fx.write('autobyteus-ts/src/one.ts', 'export const one = 11;\n');
  fx.write('docs/notes.md', 'unrelated\n');
  fx.write('autobyteus-ts/src/one.test.ts', 'test\n');
  fx.write('autobyteus-ts/src/fresh.ts', 'export {};\n');
  fx.write('autobyteus-ts/package.json', JSON.stringify({ name: 'changed' }));
  fx.git('add', 'autobyteus-ts/package.json');
  fx.git('mv', 'autobyteus-ts/src/two.ts', 'autobyteus-ts/src/renamed.ts');
  assert.deepEqual(dirtyInputs(repo, isCheckInput), {
    dirty: ['autobyteus-ts/package.json', 'autobyteus-ts/src/fresh.ts', 'autobyteus-ts/src/one.ts', 'autobyteus-ts/src/renamed.ts', 'autobyteus-ts/src/two.ts'],
    conflicts: [],
  });
});

test('dirtyInputs: a merge conflict is reported as a conflict, and an ignored file is not an input', (t) => {
  const { fx, second } = history(t);
  fx.git('checkout', '-q', '-b', 'edit', second);
  fx.write('autobyteus-ts/src/one.ts', 'export const one = "edit";\n');
  fx.commit('edit');
  fx.git('checkout', '-q', 'main');
  fx.write('autobyteus-ts/src/one.ts', 'export const one = "main";\n');
  fx.commit('main edit');
  assert.throws(() => fx.git('merge', '-q', 'edit'));
  const { conflicts, dirty } = dirtyInputs(repoOf(fx), isCheckInput);
  assert.deepEqual(conflicts, ['autobyteus-ts/src/one.ts']);
  assert.deepEqual(dirty, ['autobyteus-ts/src/one.ts']);
});

test('readTree: only the relevant paths come back, with mode, type and object id; spaces and non-ASCII names survive', (t) => {
  const { fx } = history(t);
  fx.write('autobyteus-ts/src/with space/é ü.ts', 'export {};\n');
  fx.write('docs/skip.md', 'x\n');
  fx.commit('odd names');
  const entries = readTree(repoOf(fx), 'HEAD', isCheckInput);
  const paths = entries.map((e) => e.path);
  assert.ok(paths.includes('autobyteus-ts/src/with space/é ü.ts'));
  assert.ok(!paths.includes('docs/skip.md'));
  const one = entries.find((e) => e.path === 'autobyteus-ts/src/one.ts');
  assert.deepEqual([one.mode, one.type], ['100644', 'blob']);
  assert.equal(one.oid, fx.git('rev-parse', 'HEAD:autobyteus-ts/src/one.ts'));
});

test('readTree: a symlink and its mode are visible to the caller, which decides', (t) => {
  const { fx } = history(t);
  fx.symlink('autobyteus-ts/src/link.ts', 'one.ts');
  fx.commit('link');
  const link = readTree(repoOf(fx), 'HEAD', isCheckInput).find((e) => e.path === 'autobyteus-ts/src/link.ts');
  assert.equal(link.mode, '120000');
});

test('readBlobs: batches, duplicates, empty and binary blobs, and a missing object', (t) => {
  const { fx } = history(t);
  fx.write('autobyteus-ts/src/empty.ts', '');
  fx.write('autobyteus-ts/src/binary.ts', Buffer.from([0, 10, 10, 255, 10]));
  fx.commit('blobs');
  const repo = repoOf(fx);
  const oidOf = (path) => fx.git('rev-parse', `HEAD:${path}`);
  const wanted = ['autobyteus-ts/src/one.ts', 'autobyteus-ts/src/empty.ts', 'autobyteus-ts/src/two.ts', 'autobyteus-ts/src/one.ts'].map(oidOf);
  const seen = new Map();
  readBlobs(repo, wanted, (oid, bytes) => seen.set(oid, bytes.toString('latin1')), 2);
  assert.equal(seen.size, 3);
  assert.equal(seen.get(oidOf('autobyteus-ts/src/one.ts')), 'export const one = 1;\n');
  assert.equal(seen.get(oidOf('autobyteus-ts/src/empty.ts')), '');
  const binary = new Map();
  readBlobs(repo, [oidOf('autobyteus-ts/src/binary.ts')], (oid, bytes) => binary.set(oid, [...bytes]));
  assert.deepEqual([...binary.values()][0].length, 5);
  assert.throws(() => readBlobs(repo, ['0'.repeat(39) + '1'], () => {}), /is missing from this repository/);
});
