// Tests of the verdict (autobyteus-98): only a new reciprocal folder pair fails; everything else is a finding to dispose of.
// Run: node --test scripts/module-cycles/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { compareRevisions } from './compare.mjs';
import { pairKey } from './dependency-graph.mjs';
import { makeProjection } from './test-support.mjs';

const compare = (base, candidate) => compareRevisions(makeProjection(base, 'base'), makeProjection(candidate, 'candidate'));
const swap = (a, b, kind = 'V') => [[`${a}/x.ts`, `${b}/y.ts`, kind], [`${b}/y.ts`, `${a}/x.ts`, kind]];
const quiet = (result) => assert.equal(result.reviewItems, 0, JSON.stringify(result.components));

test('the same revision: no difference and exit 0', () => {
  const spec = { r: { edges: swap('a', 'b') } };
  const result = compare(spec, spec);
  assert.deepEqual([result.addedPairs.length, result.removedPairs.length, result.exitCode], [0, 0, 0]);
  quiet(result);
});

test('a smaller revision: removed pairs are listed, never credited, and the exit is 0', () => {
  const result = compare({ r: { edges: swap('a', 'b') } }, { r: { edges: [['a/x.ts', 'b/y.ts']], files: ['b/y.ts'] } });
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.removedPairs.map((p) => p.key), [pairKey('r', 1, 'a', 'b'), pairKey('r', 2, 'a', 'b'), pairKey('r', 3, 'a', 'b')]);
});

test('a new reciprocal pair fails at every depth where it exists, with a witness for each direction', () => {
  const result = compare({ r: { edges: [['a/x.ts', 'b/y.ts']] } }, { r: { edges: [['a/x.ts', 'b/y.ts'], ['b/y.ts', 'a/x.ts', 'V', 7]] } });
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.addedPairs.map((p) => p.depth), [1, 2, 3]);
  const [first] = result.addedPairs;
  assert.deepEqual([first.witnesses.forward.file, first.witnesses.backward.file, first.witnesses.backward.line], ['r/a/x.ts', 'r/b/y.ts', 7]);
});

test('an exchanged pair keeps every total equal and still fails; the old one is only listed as removed', () => {
  const base = { r: { edges: swap('a', 'b') } };
  const candidate = { r: { edges: swap('c', 'd') } };
  const before = makeProjection(base);
  const after = makeProjection(candidate);
  assert.deepEqual(before.counts.get('r').depths[1].pairs, after.counts.get('r').depths[1].pairs);
  const result = compareRevisions(before, after);
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.addedPairs.map((p) => p.key), [pairKey('r', 1, 'c', 'd'), pairKey('r', 2, 'c', 'd'), pairKey('r', 3, 'c', 'd')]);
  assert.equal(result.removedPairs.length, 3);
});

test('a returning pair is a new pair: the base is the only reference, not history', () => {
  const result = compare({ r: { files: ['a/x.ts', 'b/y.ts'] } }, { r: { edges: swap('a', 'b') } });
  assert.equal(result.exitCode, 1);
  assert.equal(result.addedPairs.length, 3);
});

test('a renamed folder carrying the same pair is a new pair', () => {
  const result = compare({ r: { edges: swap('a', 'b') } }, { r: { edges: swap('a', 'bb') } });
  assert.equal(result.exitCode, 1);
  assert.ok(result.addedPairs.every((p) => p.right === 'bb' || p.left === 'bb'));
});

test('a new pair inside an existing cyclic group fails and also reports the group finding', () => {
  const ring = [['a/x.ts', 'b/y.ts'], ['b/y.ts', 'c/z.ts'], ['c/z.ts', 'a/x.ts']];
  const result = compare({ r: { edges: ring } }, { r: { edges: [...ring, ['b/y.ts', 'a/x.ts']] } });
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.addedPairs.map((p) => [p.left, p.right]), [['a', 'b'], ['a', 'b'], ['a', 'b']]);
  const folderGroup = result.components.find((c) => c.view === 'folders at depth 1 of r');
  assert.equal(folderGroup.membership, 'unchanged');
  assert.equal(folderGroup.internalEdges.length, 1);
});

test('a zero-pair revision with one-way imports only is exit 0', () => {
  const result = compare({ r: { files: ['a/x.ts'] } }, { r: { edges: [['a/x.ts', 'b/y.ts'], ['b/y.ts', 'c/z.ts']] } });
  assert.equal(result.exitCode, 0);
  quiet(result);
});

test('a pair made only of type-only imports is still a pair', () => {
  const result = compare({ r: { files: ['a/x.ts', 'b/y.ts'] } }, { r: { edges: swap('a', 'b', 'T') } });
  assert.equal(result.exitCode, 1);
});

test('a three-way loop with no reciprocal pair does not fail, and the new group is a finding', () => {
  const chain = [['a/x.ts', 'b/y.ts'], ['b/y.ts', 'c/z.ts']];
  const result = compare({ r: { edges: chain } }, { r: { edges: [...chain, ['c/z.ts', 'a/x.ts']] } });
  assert.equal(result.exitCode, 0);
  const group = result.components.find((c) => c.view === 'folders at depth 1 of r');
  assert.deepEqual([group.membership, group.size], ['new', 3]);
  assert.ok(result.reviewItems > 0);
});

test('an enlarged group of the same size as a removed one is judged by membership, not size', () => {
  const ring = (x, y, z) => [[`${x}/a.ts`, `${y}/a.ts`], [`${y}/a.ts`, `${z}/a.ts`], [`${z}/a.ts`, `${x}/a.ts`]];
  const result = compare({ r: { edges: ring('a', 'b', 'c') } }, { r: { edges: ring('a', 'b', 'd') } });
  assert.equal(result.exitCode, 0);
  const group = result.components.find((c) => c.view === 'folders at depth 1 of r');
  assert.deepEqual([group.membership, group.size, group.newMembers], ['enlarged or merged', 3, ['d']]);
});

test('a merge of two groups is one finding that names both prior sizes', () => {
  const ring = (x, y, z) => [[`${x}/a.ts`, `${y}/a.ts`], [`${y}/a.ts`, `${z}/a.ts`], [`${z}/a.ts`, `${x}/a.ts`]];
  const result = compare({ r: { edges: [...ring('a', 'b', 'c'), ...ring('d', 'e', 'f')] } }, { r: { edges: [...ring('a', 'b', 'c'), ...ring('d', 'e', 'f'), ['c/a.ts', 'd/a.ts'], ['f/a.ts', 'a/a.ts']] } });
  const group = result.components.find((c) => c.view === 'folders at depth 1 of r');
  assert.deepEqual([group.membership, group.size, group.priorSizes], ['enlarged or merged', 6, [3, 3]]);
});

test('a new edge inside a group whose membership is unchanged is a finding with its witness', () => {
  const ring = [['x.ts', 'y.ts'], ['y.ts', 'z.ts'], ['z.ts', 'x.ts']];
  const result = compare({ r: { edges: ring } }, { r: { edges: [...ring, ['z.ts', 'y.ts', 'V', 3]] } });
  assert.equal(result.exitCode, 0);
  const group = result.components.find((c) => c.view === 'files of r');
  assert.equal(group.membership, 'unchanged');
  assert.deepEqual(group.internalEdges.map((e) => [e.from, e.to, e.witness.line]), [['r/z.ts', 'r/y.ts', 3]]);
});

test('a type-only direction that now carries a value import is a finding, not a failure', () => {
  const typeOnly = swap('a', 'b', 'T');
  const result = compare({ r: { edges: typeOnly } }, { r: { edges: [...typeOnly, ['a/x.ts', 'b/y.ts', 'V', 9]] } });
  assert.equal(result.exitCode, 0);
  assert.equal(result.flips.length, 3);
  assert.equal(result.flips[0].witness.line, 9);
});

test('a direction that was already a value direction is not a flip', () => {
  const result = compare({ r: { edges: swap('a', 'b') } }, { r: { edges: [...swap('a', 'b'), ['a/x.ts', 'b/y.ts', 'D', 9]] } });
  assert.equal(result.flips.length, 0);
});

test('computed sites and tracked assets are findings by identity and multiplicity, not by line', () => {
  const site = (line) => ({ r: { files: ['a.ts'], computed: [['a.ts', 'import()', 'abc', line]], assets: [['a.ts', 'r/x.css', line]] } });
  assert.equal(compare(site(4), site(40)).reviewItems, 0);
  const more = { r: { files: ['a.ts'], computed: [['a.ts', 'import()', 'abc', 4], ['a.ts', 'import()', 'abc', 8], ['a.ts', 'require()', 'def', 9]], assets: [['a.ts', 'r/x.css', 4], ['a.ts', 'r/y.css', 5]] } };
  const result = compare(site(4), more);
  assert.deepEqual(result.computed.map((s) => [s.form, s.added]), [['import()', 1], ['require()', 1]]);
  assert.deepEqual(result.assets.map((s) => [s.target, s.added]), [['r/y.css', 1]]);
  assert.equal(result.exitCode, 0);
});

test('removed computed sites and assets are not findings', () => {
  const result = compare({ r: { files: ['a.ts'], computed: [['a.ts', 'import()', 'abc', 4]], assets: [['a.ts', 'r/x.css', 1]] } }, { r: { files: ['a.ts'] } });
  assert.equal(result.reviewItems, 0);
});

test('package directions: an added and a removed direction are listed with counts and a witness', () => {
  const base = { one: { package: 'pkg-one', files: ['a.ts'], packages: [['a.ts', 'pkg-two']] }, two: { package: 'pkg-two', files: ['b.ts'] } };
  const candidate = { one: { package: 'pkg-one', files: ['a.ts'] }, two: { package: 'pkg-two', files: ['b.ts'], packages: [['b.ts', 'pkg-one', 'T', 4]] } };
  const result = compare(base, candidate);
  assert.deepEqual(result.packageDirections.added.map((d) => [d.from, d.to, d.count, d.witness.line]), [['pkg-two', 'pkg-one', 1, 4]]);
  assert.deepEqual(result.packageDirections.removed.map((d) => [d.from, d.to]), [['pkg-one', 'pkg-two']]);
  assert.equal(result.exitCode, 0);
});

test('an inventory change is a finding: a scope added or removed between the two revisions', () => {
  const result = compare({ one: { files: ['a.ts'] }, old: { files: ['a.ts'] } }, { one: { files: ['a.ts'] }, fresh: { files: ['a.ts'] } });
  assert.deepEqual([result.inventory.added, result.inventory.removed], [['fresh'], ['old']]);
});

test('a blocker and warnings together: the exit is 1 and the findings are still reported', () => {
  const result = compare({ r: { files: ['a/x.ts'] } }, { r: { edges: swap('a', 'b'), computed: [['a/x.ts', 'import()', 'abc', 1]] } });
  assert.equal(result.exitCode, 1);
  assert.equal(result.computed.length, 1);
});

test('the witness prefers an occurrence the change introduced over an older one that sorts earlier', () => {
  const base = { r: { edges: [['a/x.ts', 'b/y.ts']] } };
  const candidate = { r: { edges: [['a/x.ts', 'b/y.ts'], ['a/w.ts', 'b/y.ts', 'V', 5], ['b/y.ts', 'a/x.ts']] } };
  const result = compare(base, candidate);
  const first = result.addedPairs.find((p) => p.depth === 1);
  assert.equal(first.witnesses.forward.file, 'r/a/w.ts');
});

test('the comparison is deterministic: the same inputs give the same JSON', () => {
  const base = { r: { edges: [['a/x.ts', 'b/y.ts']] } };
  const candidate = { r: { edges: [['a/x.ts', 'b/y.ts'], ['b/y.ts', 'a/x.ts'], ['c/z.ts', 'a/x.ts']] } };
  assert.equal(JSON.stringify(compare(base, candidate)), JSON.stringify(compare(base, candidate)));
});
