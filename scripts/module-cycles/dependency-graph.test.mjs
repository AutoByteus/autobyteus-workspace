// Tests of the projections (autobyteus-98): folder depths, pair identity, T/V/D counts, witnesses, components, packages.
// Run: node --test scripts/module-cycles/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { PACKAGE_VIEW, chooseWitness, edgeKey, fileViewId, folderViewId, pairKey, stronglyConnected, valueFileViewId } from './dependency-graph.mjs';
import { makeProjection } from './test-support.mjs';

const nodesOf = (...names) => new Set(names);
const edgesOf = (...pairs) => new Map(pairs.map(([from, to]) => [edgeKey(from, to), { from, to }]));

test('strongly connected components: only groups of more than one node, by member', () => {
  const groups = stronglyConnected(nodesOf('a', 'b', 'c', 'd', 'e', 'f'), edgesOf(['a', 'b'], ['b', 'a'], ['b', 'c'], ['d', 'e'], ['e', 'f'], ['f', 'd'], ['c', 'c']));
  assert.deepEqual(groups, [['d', 'e', 'f'], ['a', 'b']]);
});

test('strongly connected components: a long chain closed by one edge is one group and does not recurse', () => {
  const names = Array.from({ length: 20000 }, (_, i) => `n${String(i).padStart(5, '0')}`);
  const pairs = names.slice(1).map((name, i) => [names[i], name]).concat([[names.at(-1), names[0]]]);
  const groups = stronglyConnected(new Set(names), edgesOf(...pairs));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].length, 20000);
});

test('folder views: every depth projects the same files, short paths stay short and the scope folder is "."', () => {
  const p = makeProjection({ r: { files: ['top.ts', 'a/one.ts', 'a/b/two.ts', 'a/b/c/three.ts', 'a/b/c/d/four.ts'] } });
  assert.deepEqual([...p.views.get(folderViewId('r', 1)).nodes].sort(), ['.', 'a']);
  assert.deepEqual([...p.views.get(folderViewId('r', 2)).nodes].sort(), ['.', 'a', 'a/b']);
  assert.deepEqual([...p.views.get(folderViewId('r', 3)).nodes].sort(), ['.', 'a', 'a/b', 'a/b/c']);
  assert.deepEqual(p.counts.get('r'), { files: 5, depths: { 1: { modules: 2, edges: 0, pairs: 0 }, 2: { modules: 3, edges: 0, pairs: 0 }, 3: { modules: 4, edges: 0, pairs: 0 } } });
});

test('a pair is two directed folder edges; its key is the lexical order of the folders, at its own depth', () => {
  const p = makeProjection({ r: { edges: [['b/x.ts', 'a/y.ts'], ['a/y.ts', 'b/x.ts', 'T']] } });
  assert.deepEqual([...p.pairs.keys()], [pairKey('r', 1, 'a', 'b'), pairKey('r', 2, 'a', 'b'), pairKey('r', 3, 'a', 'b')]);
  const pair = p.pairs.get(pairKey('r', 1, 'a', 'b'));
  assert.deepEqual([pair.left, pair.right], ['a', 'b']);
  assert.deepEqual(pair.forward.kinds, { T: 1, V: 0, D: 0 }); // a -> b is the type-only import
  assert.deepEqual(pair.backward.kinds, { T: 0, V: 1, D: 0 });
});

test('edges inside one folder are not folder edges, but they are file edges; a pair can exist at depth 3 only', () => {
  const p = makeProjection({ r: { edges: [['a/b/x/one.ts', 'a/b/y/two.ts'], ['a/b/y/two.ts', 'a/b/x/one.ts'], ['a/b/x/one.ts', 'a/b/x/other.ts']] } });
  assert.deepEqual([...p.pairs.values()].map((x) => x.depth), [3]);
  assert.equal(p.views.get(folderViewId('r', 1)).edges.size, 0);
  assert.equal(p.views.get(folderViewId('r', 2)).edges.size, 0);
  assert.equal(p.views.get(fileViewId('r')).edges.size, 3);
});

test('the same folder names in two scopes are two identities', () => {
  const edges = [['a/x.ts', 'b/y.ts'], ['b/y.ts', 'a/x.ts']];
  const p = makeProjection({ one: { edges }, two: { edges } });
  assert.equal([...p.pairs.keys()].filter((k) => k.includes('\0a\0b')).length, 6);
  assert.notEqual(pairKey('one', 1, 'a', 'b'), pairKey('two', 1, 'a', 'b'));
});

test('the file view without type-only imports keeps dynamic imports and drops type imports', () => {
  const p = makeProjection({ r: { edges: [['a.ts', 'b.ts', 'T'], ['b.ts', 'a.ts', 'D'], ['b.ts', 'c.ts', 'V']] } });
  const kinds = [...p.views.get(valueFileViewId('r')).edges.values()].map((e) => `${e.from}>${e.to}`);
  assert.deepEqual(kinds, ['r/b.ts>r/a.ts', 'r/b.ts>r/c.ts']);
  assert.deepEqual(p.views.get(fileViewId('r')).components, [['r/a.ts', 'r/b.ts']]);
  assert.deepEqual(p.views.get(valueFileViewId('r')).components, []);
});

test('witness: a value import first, then dynamic, then type-only, then the smallest location; a preferred one before them', () => {
  const edge = { occurrences: [{ file: 'b.ts', line: 9, kind: 'T', target: 't' }, { file: 'z.ts', line: 3, kind: 'D', target: 'd' }, { file: 'y.ts', line: 7, kind: 'V', target: 'v2' }, { file: 'y.ts', line: 2, kind: 'V', target: 'v1' }] };
  assert.equal(chooseWitness(edge).target, 'v1');
  assert.equal(chooseWitness({ occurrences: edge.occurrences.slice(0, 2) }).target, 'd');
  assert.equal(chooseWitness(edge, (o) => o.kind === 'T').target, 't');
});

test('package graph: bare package names and cross-scope imports are package directions, never self edges', () => {
  const p = makeProjection({
    one: { package: 'pkg-one', files: ['a.ts'], packages: [['a.ts', 'pkg-two'], ['a.ts', 'pkg-one']], cross: [['a.ts', 'two', 'b.ts', 'T']] },
    two: { package: 'pkg-two', files: ['b.ts'], packages: [['b.ts', 'pkg-one']] },
  });
  const view = p.views.get(PACKAGE_VIEW);
  assert.deepEqual([...view.edges.values()].map((e) => `${e.from}>${e.to}:${e.occurrences.length}`).sort(), ['pkg-one>pkg-two:2', 'pkg-two>pkg-one:1']);
  assert.deepEqual(view.components, [['pkg-one', 'pkg-two']]);
});

test('computed sites and assets keep multiplicity and drop line offsets from their identity', () => {
  const p = makeProjection({ r: { files: ['a.ts'], computed: [['a.ts', 'import()', 'abc', 4], ['a.ts', 'import()', 'abc', 9], ['a.ts', 'require()', 'abc', 12]], assets: [['a.ts', 'r/x.css', 2], ['a.ts', 'r/x.css', 3]] } });
  assert.deepEqual([...p.computed.values()].map((s) => [s.form, s.count, s.lines]), [['import()', 2, [4, 9]], ['require()', 1, [12]]]);
  assert.deepEqual([...p.assets.values()].map((s) => [s.target, s.count]), [['r/x.css', 2]]);
});

test('a scope with no edge is still counted, and every occurrence is kept for witnesses', () => {
  const p = makeProjection({ empty: { files: ['a.ts'] }, full: { edges: [['a/x.ts', 'a/y.ts']] } });
  assert.equal(p.counts.get('empty').depths[1].pairs, 0);
  assert.equal(p.occurrences.length, 1);
});
