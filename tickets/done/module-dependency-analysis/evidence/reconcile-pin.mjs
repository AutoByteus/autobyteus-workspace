// One-time reconciliation of scripts/module-cycles against the pinned SR-003 measurement of a8d348cd22 (autobyteus-98).
// Not a test and not a dependency of the check: it reads this folder's pinned tables (summary, pairs, edges, packages,
// exceptions .tsv and components.json) and compares them with what the new tool measures at one commit, by identity
// (every pair key, every directed folder edge with its T/V/D counts, every witness, every cyclic group's members).
// Run from the repository root at a clean commit whose product code equals the pin:
//   node tickets/in-progress/module-dependency-analysis/evidence/reconcile-pin.mjs [<commit>]   (default HEAD)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { analyzeRevision } from '../../../../scripts/module-cycles/check.mjs';
import { DEPTHS, SEPARATOR, edgeKey, folderViewId, fileViewId, valueFileViewId, PACKAGE_VIEW, chooseWitness, pairKey } from '../../../../scripts/module-cycles/dependency-graph.mjs';
import { openRepository } from '../../../../scripts/module-cycles/git-snapshot.mjs';
import { createImportReader, loadParsers } from '../../../../scripts/module-cycles/imports.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..', '..', '..');
const rows = (name) => readFileSync(join(here, name), 'utf8').split('\n').filter(Boolean).slice(1).map((l) => l.split('\t'));
const commit = execFileSync('git', ['rev-parse', process.argv[2] ?? 'HEAD'], { cwd: repoRoot }).toString().trim();
const repo = openRepository(repoRoot);
const { projection: p, inputs, roots } = analyzeRevision(repo, commit, 'pin', createImportReader(loadParsers(repoRoot)));

let failures = 0;
const report = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'OK      ' : 'MISMATCH'} ${name}${detail ? `: ${detail}` : ''}`);
};
const diff = (a, b) => [[...a].filter((x) => !b.has(x)), [...b].filter((x) => !a.has(x))];
const relative = (root, path) => path.slice(root.length + 1);
const witness = (root, o) => (o ? `${relative(root, o.file)}:${o.line} -> ${relative(root, o.target)} (${o.kind})` : '');
const counts = (k) => `${k.T}/${k.V}/${k.D}`;

report('inputs and scopes', inputs === 4676 && roots === 17, `${inputs} source files in ${roots} scopes (pinned 4676 in 17)`);

// Reciprocal pairs: identity, T/V/D counts and the default witness of each direction.
const pinnedPairs = new Map(rows('pairs.tsv').map((r) => [pairKey(r[0], Number(r[1]), r[2], r[3]), r]));
const [onlyHere, onlyPinned] = diff(new Set(p.pairs.keys()), new Set(pinnedPairs.keys()));
report('pair identities', onlyHere.length === 0 && onlyPinned.length === 0, `${p.pairs.size} here, ${pinnedPairs.size} pinned; only here ${onlyHere.length}, only pinned ${onlyPinned.length}`);
const perDepth = DEPTHS.map((d) => [...p.pairs.values()].filter((x) => x.depth === d).length);
report('pairs per depth', perDepth.join('/') === '97/232/266', perDepth.join('/'));
let badPair = 0;
for (const [key, r] of pinnedPairs) {
  const pair = p.pairs.get(key);
  if (!pair) continue;
  const same = counts(pair.forward.kinds) === r[6] && witness(pair.root, chooseWitness(pair.forward)) === r[7]
    && counts(pair.backward.kinds) === r[8] && witness(pair.root, chooseWitness(pair.backward)) === r[9];
  if (!same) { badPair += 1; if (badPair <= 3) console.log(`  pair differs: ${key.split(SEPARATOR).join(' | ')}\n    pinned ${r[6]} ${r[7]} / ${r[8]} ${r[9]}\n    here   ${counts(pair.forward.kinds)} ${witness(pair.root, chooseWitness(pair.forward))} / ${counts(pair.backward.kinds)} ${witness(pair.root, chooseWitness(pair.backward))}`); }
}
report('pair T/V/D counts and witnesses', badPair === 0, `${badPair} differing of ${pinnedPairs.size}`);

// Every directed folder edge with its T/V/D counts.
const pinnedEdges = new Map(rows('edges.tsv').map((r) => [[r[0], r[1], r[2], r[3]].join(SEPARATOR), r[4]]));
const hereEdges = new Map();
for (const root of [...p.counts.keys()]) for (const d of DEPTHS) {
  for (const e of p.views.get(folderViewId(root, d)).edges.values()) hereEdges.set([root, d, e.from, e.to].join(SEPARATOR), counts(e.kinds));
}
const [edgesHere, edgesPinned] = diff(new Set(hereEdges.keys()), new Set(pinnedEdges.keys()));
const edgeValueDiffs = [...hereEdges].filter(([k, v]) => pinnedEdges.has(k) && pinnedEdges.get(k) !== v).length;
report('directed folder edges', edgesHere.length + edgesPinned.length + edgeValueDiffs === 0, `${hereEdges.size} here, ${pinnedEdges.size} pinned; only here ${edgesHere.length}, only pinned ${edgesPinned.length}, different T/V/D ${edgeValueDiffs}`);

// Summary rows and cyclic groups (members, not only sizes), including the file views with and without T and the packages.
const components = JSON.parse(readFileSync(join(here, 'components.json'), 'utf8'));
let summaryBad = 0;
for (const r of rows('summary.tsv')) {
  const [root, depth, files, modules, edges, pairs, , , , , , sizes] = r;
  const c = p.counts.get(root);
  const view = p.views.get(folderViewId(root, Number(depth)));
  const ok = c && c.files === Number(files) && c.depths[depth].modules === Number(modules) && c.depths[depth].edges === Number(edges)
    && c.depths[depth].pairs === Number(pairs) && (view.components.map((g) => g.length).join(',') || '-') === sizes;
  if (!ok) summaryBad += 1;
}
report('summary rows (files, modules, edges, pairs, cyclic-group sizes)', summaryBad === 0, `${summaryBad} differing of ${rows('summary.tsv').length}`);
let groupBad = 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const inRoot = (root, groups) => groups.map((group) => group.map((path) => relative(root, path))); // the pinned file views name files relative to their scope
for (const root of p.counts.keys()) {
  const pinned = components[root];
  if (!same(pinned.file, inRoot(root, p.views.get(fileViewId(root)).components))) groupBad += 1;
  if (!same(pinned.fileWithoutT, inRoot(root, p.views.get(valueFileViewId(root)).components))) groupBad += 1;
  for (const d of DEPTHS) if (!same(pinned[d], p.views.get(folderViewId(root, d)).components)) groupBad += 1;
}
report('cyclic groups by member (file, file without T, folders depth 1-3)', groupBad === 0, `${groupBad} differing of ${p.counts.size * 5}`);

// Package directions and their occurrence counts.
const pinnedPackages = new Map(rows('packages.tsv').map((r) => [edgeKey(r[0], r[1]), Number(r[2])]));
const herePackages = new Map([...p.views.get(PACKAGE_VIEW).edges].map(([k, e]) => [k, e.occurrences.length]));
const [pkgHere, pkgPinned] = diff(new Set(herePackages.keys()), new Set(pinnedPackages.keys()));
const pkgValueDiffs = [...herePackages].filter(([k, v]) => pinnedPackages.get(k) !== v).length;
report('package directions and occurrences', pkgHere.length + pkgPinned.length === 0 && pkgValueDiffs === 0, `${herePackages.size} here, ${pinnedPackages.size} pinned; different counts ${pkgValueDiffs}`);
report('package cyclic groups', same(components.packages, p.views.get(PACKAGE_VIEW).components));

// Computed targets and tracked assets (pinned: 8 computed, 4 unresolved local literals that are CSS or JSON).
const exceptions = rows('exceptions.tsv');
const pinnedComputed = new Set(exceptions.filter((r) => r[2] === 'computed').map((r) => `${r[0]}:${r[1]}`));
const hereComputed = new Set([...p.computed.values()].flatMap((s) => s.lines.map((l) => `${s.file}:${l}`)));
const [cHere, cPinned] = diff(hereComputed, pinnedComputed);
report('computed sites', cHere.length + cPinned.length === 0, `${hereComputed.size} here, ${pinnedComputed.size} pinned`);
const pinnedAssets = new Set(exceptions.filter((r) => r[2] !== 'computed').map((r) => `${r[0]}:${r[1]}`));
const hereAssets = new Set([...p.assets.values()].flatMap((s) => s.lines.map((l) => `${s.file}:${l}`)));
const [aHere, aPinned] = diff(hereAssets, pinnedAssets);
report('asset references', aHere.length + aPinned.length === 0, `${hereAssets.size} here, ${pinnedAssets.size} pinned`);

// Occurrence totals of the pinned investigation: 17,992 same-root occurrences (6,152 T / 11,810 V / 30 D), 1,003 across packages.
const total = { T: 0, V: 0, D: 0 };
for (const o of p.occurrences) total[o.kind] += 1;
report('same-root occurrences', p.occurrences.length === 17992 && total.T === 6152 && total.V === 11810 && total.D === 30, `${p.occurrences.length} (T ${total.T} / V ${total.V} / D ${total.D})`);
const crossTotal = [...herePackages.values()].reduce((a, b) => a + b, 0);
report('occurrences across packages', crossTotal === 1003, `${crossTotal}`);
console.log(`${failures === 0 ? 'RECONCILED' : 'NOT RECONCILED'} at ${commit}`);
process.exitCode = failures === 0 ? 0 : 1;
