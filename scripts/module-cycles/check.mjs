// Command of the module-cycles check (autobyteus-98): `pnpm check:module-cycles [--ticket | --base <commit-ish>]`.
// It composes the steps and turns the comparison, or any fatal error, into an ordered text report and an exit status; it holds
// no policy of its own. Which two revisions are compared depends on the stage (DS-6): the strict default compares the
// current fetched origin/personal with HEAD and requires it to be contained in HEAD (after any base refresh and at delivery);
// `--ticket` compares the one merge-base of origin/personal and HEAD (ticket evidence before integration only); `--base` names
// an ancestor (diagnosis only). Committed trees only, no network, no product code loaded, nothing written.
// Exit 0: complete, no new reciprocal folder pair (review findings still need a disposition). 1: complete, new pairs.
// 2: the comparison could not be made (every exception at this boundary, parser loading included, ends here).
// Run the tests: node --test scripts/module-cycles/*.test.mjs
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compareRevisions } from './compare.mjs';
import { DEPTHS, projectRevision } from './dependency-graph.mjs';
import { dirtyInputs, openRepository, readBlobs, readTree, selectComparison } from './git-snapshot.mjs';
import { createImportReader, loadParsers, resolveImports } from './imports.mjs';
import { buildInventory, createResolver, isCheckInput } from './source-index.mjs';

const TOOL_DIR = dirname(fileURLToPath(import.meta.url));
const TOOL_ROOT = join(TOOL_DIR, '..', '..');
const TOOL_FILES = ['check.mjs', 'git-snapshot.mjs', 'source-index.mjs', 'imports.mjs', 'dependency-graph.mjs', 'compare.mjs'];
const CAP = 25;

export function parseArguments(argv) {
  let request = null;
  const choose = (next) => {
    if (request) throw new Error(`the options are mutually exclusive and each is given once: ${argv.join(' ')}`);
    request = next;
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--ticket') choose({ mode: 'ticket' });
    else if (argv[i] === '--base') {
      const ref = argv[(i += 1)];
      if (ref === undefined || ref.startsWith('-')) throw new Error('--base needs a commit-ish: --base <commit-ish>');
      choose({ mode: 'base', ref });
    } else throw new Error(`unknown argument '${argv[i]}'; usage: check:module-cycles [--ticket | --base <commit-ish>]`);
  }
  return request ?? { mode: 'strict' };
}

function toolDigest() {
  const hash = createHash('sha256');
  for (const name of TOOL_FILES) hash.update(name).update('\0').update(readFileSync(join(TOOL_DIR, name)));
  return hash.digest('hex').slice(0, 16);
}

/** One revision's inventory and projection; every failure names the side and the commit. */
export function analyzeRevision(repo, commit, side, reader) {
  try {
    const entries = readTree(repo, commit, isCheckInput);
    const inventory = buildInventory(entries, (manifests) => {
      const texts = new Map();
      readBlobs(repo, manifests.map((e) => e.oid), (oid, bytes) => texts.set(oid, bytes.toString('utf8')));
      return new Map(manifests.map((e) => [e.path, texts.get(e.oid)]));
    });
    const pending = new Map();
    for (const source of inventory.sources) {
      if (reader.has(source.path, source.oid)) continue;
      pending.set(source.oid, [...(pending.get(source.oid) ?? []), source]);
    }
    readBlobs(repo, [...pending.keys()], (oid, bytes) => {
      const text = bytes.toString('utf8');
      for (const source of pending.get(oid)) reader.read(source.path, oid, text);
    });
    const resolver = createResolver(inventory);
    const resolved = inventory.sources.map((s) => resolveImports({ path: s.path, root: s.root, syntax: reader.get(s.path, s.oid), resolver }));
    return { inputs: inventory.sources.length, roots: inventory.roots.size, projection: projectRevision({ commit, roots: inventory.roots, resolved }) };
  } catch (error) {
    throw new Error(`${side} ${commit}: ${error.message}`);
  }
}

const witnessText = (o) => (o ? `${o.file}:${o.line} -> ${o.target} (${o.kind})` : 'no witness');
const kindsText = (k) => `T/V/D ${k.T}/${k.V}/${k.D}`;
const change = (a, b) => (a === b ? `${a}` : `${a} -> ${b}`);

function limited(items, render, cap = CAP) {
  const lines = items.slice(0, cap).flatMap(render);
  if (items.length > cap) lines.push(`  ... and ${items.length - cap} more (not shown)`);
  return lines;
}

function countLines(base, candidate) {
  const lines = ['counts (modules/edges/pairs per depth; base -> candidate):'];
  const total = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  for (const root of [...new Set([...base.counts.keys(), ...candidate.counts.keys()])].sort()) {
    const a = base.counts.get(root);
    const b = candidate.counts.get(root);
    const parts = DEPTHS.map((d) => {
      const x = a ? `${a.depths[d].modules}/${a.depths[d].edges}/${a.depths[d].pairs}` : 'none';
      const y = b ? `${b.depths[d].modules}/${b.depths[d].edges}/${b.depths[d].pairs}` : 'none';
      total[d][0] += a?.depths[d].pairs ?? 0;
      total[d][1] += b?.depths[d].pairs ?? 0;
      return `depth ${d} ${change(x, y)}`;
    });
    lines.push(`  ${root}: files ${change(a?.files ?? 'none', b?.files ?? 'none')}; ${parts.join('; ')}`);
  }
  lines.push(`  total pairs: ${DEPTHS.map((d) => `depth ${d} ${change(total[d][0], total[d][1])}`).join('; ')}`);
  const edges = (p) => p.views.get('package').edges.size;
  lines.push(`  package directions: ${change(edges(base), edges(candidate))}`);
  return lines;
}

function pairLines(comparison) {
  const lines = [`new reciprocal folder pairs: ${comparison.addedPairs.length}`];
  for (const p of comparison.addedPairs) {
    lines.push(`  NEW ${p.root} depth ${p.depth}: ${p.left} <-> ${p.right}`);
    lines.push(`    ${p.left} -> ${p.right}  ${kindsText(p.forward.kinds)}  ${witnessText(p.witnesses.forward)}`);
    lines.push(`    ${p.right} -> ${p.left}  ${kindsText(p.backward.kinds)}  ${witnessText(p.witnesses.backward)}`);
  }
  lines.push(`removed pairs (listed, never credited): ${comparison.removedPairs.length}`);
  lines.push(...limited(comparison.removedPairs, (p) => [`  gone ${p.root} depth ${p.depth}: ${p.left} <-> ${p.right}`]));
  return lines;
}

function reviewLines(c) {
  const lines = [];
  const section = (title, items, render) => {
    if (items.length === 0) return;
    lines.push(`review: ${title} (${items.length})`, ...limited(items, render));
  };
  section('package directions added', c.packageDirections.added, (e) => [`  + ${e.from} -> ${e.to} (${e.count} imports), ${witnessText(e.witness)}`]);
  section('package directions removed', c.packageDirections.removed, (e) => [`  - ${e.from} -> ${e.to} (${e.count} imports)`]);
  section('cyclic groups new, enlarged, merged, or with a new internal edge (membership, not size)', c.components, (f) => {
    const out = [`  ${f.view}: ${f.membership}, ${f.size} members; prior groups [${f.priorSizes.join(', ') || 'none'}]; members that were in no cyclic group: ${f.newMembers.length === 0 ? 'none' : f.newMembers.slice(0, 5).join(', ') + (f.newMembers.length > 5 ? ', ...' : '')}`];
    out.push(...limited(f.internalEdges, (e) => [`    new edge inside the group: ${e.from} -> ${e.to}  ${kindsText(e.kinds)}  ${witnessText(e.witness)}`], 10));
    return out;
  });
  section('a type-only direction of a retained pair now carries value or dynamic imports', c.flips, (f) => [`  ${f.pair.root} depth ${f.pair.depth}: ${f.from} -> ${f.to}  ${kindsText(f.kinds)}  ${witnessText(f.witness)}`]);
  section('computed import sites added (expression contents are never printed)', c.computed, (s) => [`  +${s.added} ${s.file} ${s.form} expression #${s.id} (line ${s.lines.join(', ')})`]);
  section('asset references added', c.assets, (s) => [`  +${s.added} ${s.file} -> ${s.target} (line ${s.lines.join(', ')})`]);
  section('inventory: scopes added', c.inventory.added, (r) => [`  + ${r}`]);
  section('inventory: scopes removed', c.inventory.removed, (r) => [`  - ${r}`]);
  return lines;
}

function renderReport({ plan, parsers, base, candidate, comparison }) {
  const lines = [
    'module-cycles: reciprocal folder pairs at depths 1, 2 and 3, committed trees only',
    `scope:     ${plan.scope}`,
    `target:    ${plan.targetName} = ${plan.target}`,
    `base:      ${plan.base}`,
    `candidate: ${plan.candidate} (HEAD)`,
    `tool:      scripts/module-cycles ${toolDigest()}; ${parsers.identity}`,
    `inputs:    ${base.inputs} source files in ${base.roots} scopes (base), ${candidate.inputs} in ${candidate.roots} (candidate); the working tree and the index are not read`,
    '',
    ...countLines(base.projection, candidate.projection),
    '',
    ...pairLines(comparison),
  ];
  const review = reviewLines(comparison);
  if (review.length > 0) lines.push('', ...review);
  lines.push('');
  lines.push(comparison.exitCode === 0
    ? 'result: no new reciprocal folder pair (exit 0)'
    : `result: ${comparison.addedPairs.length} new reciprocal folder pair(s) (exit 1)`);
  lines.push(comparison.reviewItems === 0 ? 'review: no finding' : `review: ${comparison.reviewItems} finding(s) above need a recorded disposition; they do not change the exit status`);
  return `${lines.join('\n')}\n`;
}

/** Runs the check and returns the exit status; `cwd` is where the repository is found. */
export function main(argv, { cwd = process.cwd(), stdout = process.stdout, stderr = process.stderr } = {}) {
  try {
    const request = parseArguments(argv);
    const parsers = loadParsers(TOOL_ROOT);
    const repo = openRepository(cwd);
    const { dirty, conflicts } = dirtyInputs(repo, isCheckInput);
    if (conflicts.length > 0) throw new Error(`unmerged paths: ${conflicts.slice(0, 10).join(', ')}; resolve and commit them first`);
    if (dirty.length > 0) {
      throw new Error(`uncommitted changes in files the check reads (it reads committed trees only): ${dirty.slice(0, 10).join(', ')}${dirty.length > 10 ? `, and ${dirty.length - 10} more` : ''}; commit or stash them and rerun`);
    }
    const plan = selectComparison(repo, request);
    const reader = createImportReader(parsers);
    const base = analyzeRevision(repo, plan.base, 'base', reader);
    const candidate = plan.base === plan.candidate ? base : analyzeRevision(repo, plan.candidate, 'candidate', reader);
    const comparison = compareRevisions(base.projection, candidate.projection);
    stdout.write(renderReport({ plan, parsers, base, candidate, comparison }));
    return comparison.exitCode;
  } catch (error) {
    stderr.write(`module-cycles: cannot compare (exit 2): ${error?.message ?? String(error)}\n`);
    return 2;
  }
}

if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) process.exitCode = main(process.argv.slice(2));
