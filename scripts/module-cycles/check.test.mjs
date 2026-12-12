// End-to-end tests of the command (autobyteus-98) in real temporary repositories: the stage contract walk (ticket, strict,
// merged), every exit-2 refusal, and the promises that it writes nothing, runs no source and trusts nothing a candidate edits.
// Run: node --test scripts/module-cycles/*.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { main, parseArguments } from './check.mjs';
import { createFixture } from './test-support.mjs';

const TOOL_DIR = fileURLToPath(new URL('.', import.meta.url));
const SCOPE = 'autobyteus-ts/src';

function run(fx, ...argv) {
  let out = '';
  let err = '';
  const code = main(argv, { cwd: fx.dir, stdout: { write: (s) => { out += s; } }, stderr: { write: (s) => { err += s; } } });
  return { code, out, err };
}

/** A fixture with two folders, a and b, in one scope and no import yet; HEAD is the shared start, A. */
function twoFolders(t) {
  const fx = createFixture(t);
  fx.write(`${SCOPE}/a/x.ts`, 'export const x = 1;\n');
  fx.write(`${SCOPE}/b/y.ts`, 'export const y = 1;\n');
  const shared = fx.commit('A: shared base');
  return { fx, shared };
}

test('parseArguments: one mode at most, and nothing unknown', () => {
  assert.deepEqual(parseArguments([]), { mode: 'strict' });
  assert.deepEqual(parseArguments(['--ticket']), { mode: 'ticket' });
  assert.deepEqual(parseArguments(['--base', 'HEAD^']), { mode: 'base', ref: 'HEAD^' });
  for (const bad of [['--ticket', '--ticket'], ['--ticket', '--base', 'x'], ['--base', 'x', '--ticket'], ['--base'], ['--base', '--ticket'], ['--fix'], ['strict'], ['--base=x']]) {
    assert.throws(() => parseArguments(bad), /mutually exclusive|needs a commit-ish|unknown argument/, bad.join(' '));
  }
});

test('contract walk: ticket evidence passes, strict is refused until the base is integrated, and a crossing pair fails after the merge', (t) => {
  const { fx, shared } = twoFolders(t);
  fx.git('checkout', '-q', '-b', 'target', shared);
  fx.write(`${SCOPE}/b/y.ts`, "import { x } from '../a/x';\nexport const y = x;\n");
  const target = fx.commit('T: b imports a');
  fx.setTarget(target);
  fx.git('checkout', '-q', 'main');
  fx.write(`${SCOPE}/a/x.ts`, "import { y } from '../b/y';\nexport const x = y;\n");
  fx.commit('H: a imports b');

  const ticket = run(fx, '--ticket');
  assert.equal(ticket.code, 0, ticket.err + ticket.out);
  assert.match(ticket.out, new RegExp(`base:      ${shared}`));
  assert.match(ticket.out, /result: no new reciprocal folder pair \(exit 0\)/);

  const early = run(fx);
  assert.equal(early.code, 2);
  assert.match(early.err, /module-cycles: cannot compare \(exit 2\): .*is not contained in HEAD/);
  assert.equal(early.out, '');

  fx.git('merge', '-q', '--no-ff', '-m', 'M: integrate the base', 'target');
  const strict = run(fx);
  assert.equal(strict.code, 1, strict.err + strict.out);
  assert.match(strict.out, /scope:     integrated \(strict\)/);
  assert.match(strict.out, new RegExp(`base:      ${target}`));
  assert.match(strict.out, /NEW autobyteus-ts\/src depth 1: a <-> b/);
  assert.match(strict.out, /a -> b {2}T\/V\/D 0\/1\/0 {2}autobyteus-ts\/src\/a\/x\.ts:1 -> autobyteus-ts\/src\/b\/y\.ts \(V\)/);
  assert.match(strict.out, /b -> a {2}T\/V\/D 0\/1\/0 {2}autobyteus-ts\/src\/b\/y\.ts:1 -> autobyteus-ts\/src\/a\/x\.ts \(V\)/);
  assert.match(strict.out, /result: 3 new reciprocal folder pair\(s\) \(exit 1\)/);

  fx.write(`${SCOPE}/a/x.ts`, 'export const x = 1;\n');
  fx.commit('fix: a no longer imports b');
  assert.equal(run(fx).code, 0);

  fx.git('checkout', '-q', 'target');
  fx.write(`${SCOPE}/c.ts`, 'export {};\n');
  fx.setTarget(fx.commit('T2: the target moves again'));
  fx.git('checkout', '-q', 'main');
  assert.equal(run(fx).code, 2);
  fx.git('merge', '-q', '--no-ff', '-m', 'M2: integrate again', 'target');
  assert.equal(run(fx).code, 0);
});

test('ticket stage: a ticket that adds both directions itself fails, and its report says it is not delivery evidence', (t) => {
  const { fx, shared } = twoFolders(t);
  fx.setTarget(shared);
  fx.write(`${SCOPE}/a/x.ts`, "import { y } from '../b/y';\nexport const x = y;\n");
  fx.write(`${SCOPE}/b/y.ts`, "import { x } from '../a/x';\nexport const y = x;\n");
  fx.commit('the ticket adds a pair');
  const ticket = run(fx, '--ticket');
  assert.equal(ticket.code, 1);
  assert.match(ticket.out, /scope:     ticket \(evidence before integration only\)/);
  assert.match(ticket.out, /NEW autobyteus-ts\/src depth 1: a <-> b/);
  assert.equal(run(fx).code, 1); // the target is contained in HEAD here, so the strict stage reaches the same verdict
});

test('--base compares an ancestor; a same-commit replay is complete and says nothing new', (t) => {
  const { fx } = twoFolders(t);
  fx.write(`${SCOPE}/a/x.ts`, "import { y } from '../b/y';\nexport const x = y;\n");
  fx.write(`${SCOPE}/b/y.ts`, "import { x } from '../a/x';\nexport const y = x;\n");
  fx.commit('both ways');
  const diagnostic = run(fx, '--base', 'HEAD~1');
  assert.equal(diagnostic.code, 1);
  assert.match(diagnostic.out, /scope:     explicit \(diagnostic only\)/);
  const replay = run(fx, '--base', 'HEAD');
  assert.equal(replay.code, 0);
  assert.match(replay.out, /new reciprocal folder pairs: 0/);
  assert.match(replay.out, /result: no new reciprocal folder pair \(exit 0\)/);
});

test('a change that removes a pair is listed as removed and exits 0; the report is deterministic', (t) => {
  const { fx } = twoFolders(t);
  fx.write(`${SCOPE}/a/x.ts`, "import { y } from '../b/y';\nexport const x = y;\n");
  fx.write(`${SCOPE}/b/y.ts`, "import { x } from '../a/x';\nexport const y = x;\n");
  fx.commit('both ways');
  fx.write(`${SCOPE}/b/y.ts`, 'export const y = 1;\n');
  fx.commit('one way');
  const first = run(fx, '--base', 'HEAD~1');
  assert.equal(first.code, 0);
  assert.match(first.out, /removed pairs \(listed, never credited\): 3/);
  assert.match(first.out, /gone autobyteus-ts\/src depth 1: a <-> b/);
  assert.equal(run(fx, '--base', 'HEAD~1').out, first.out);
});

test('review findings do not change the exit; a computed import is a site without its expression text', (t) => {
  const { fx } = twoFolders(t);
  fx.write(`${SCOPE}/a/x.ts`, "export const x = (name: string) => import(`./loaded/${name}-secretExpression`);\n");
  fx.commit('computed');
  const result = run(fx, '--base', 'HEAD~1');
  assert.equal(result.code, 0);
  assert.match(result.out, /review: computed import sites added \(expression contents are never printed\) \(1\)/);
  assert.match(result.out, /review: 1 finding\(s\) above need a recorded disposition; they do not change the exit status/);
  assert.equal(result.out.includes('secretExpression'), false);
});

test('a candidate cannot allow itself: files that look like an allowance or a baseline change nothing', (t) => {
  const { fx } = twoFolders(t);
  fx.write(`${SCOPE}/a/x.ts`, "import { y } from '../b/y';\nexport const x = y;\n");
  fx.write(`${SCOPE}/b/y.ts`, "import { x } from '../a/x';\nexport const y = x;\n");
  for (const path of ['module-cycles.allow.json', 'scripts/module-cycles/baseline.json', 'autobyteus-ts/module-cycles.config.json', 'tickets/in-progress/t/allowed-pairs.tsv']) {
    fx.write(path, JSON.stringify({ allow: ['autobyteus-ts/src depth 1 a b'] }));
  }
  fx.commit('pair plus allowances');
  const result = run(fx, '--base', 'HEAD~1');
  assert.equal(result.code, 1);
  assert.match(result.out, /NEW autobyteus-ts\/src depth 1: a <-> b/);
});

test('it writes nothing and runs no source: refs, index and files are as they were, and a top-level side effect never happens', (t) => {
  const { fx } = twoFolders(t);
  const marker = join(fx.dir, '..', `module-cycles-marker-${process.pid}`);
  t.after(() => rmSync(marker, { force: true }));
  fx.write(`${SCOPE}/a/side.ts`, `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(marker)}, 'ran');\nexport const side = import('./x');\n`);
  fx.commit('a source with a side effect');
  const before = [fx.git('for-each-ref'), fx.git('status', '--porcelain=v1', '--untracked-files=all'), readdirSync(join(fx.dir, '.git')).sort().join(',')];
  const result = run(fx, '--base', 'HEAD~1');
  assert.equal(result.code, 0);
  assert.deepEqual([fx.git('for-each-ref'), fx.git('status', '--porcelain=v1', '--untracked-files=all'), readdirSync(join(fx.dir, '.git')).sort().join(',')], before);
  assert.equal(existsSync(marker), false);
});

test('uncommitted check inputs refuse the run: modified, untracked, staged and conflicted; unrelated and test files do not', (t) => {
  const { fx } = twoFolders(t);
  fx.write('docs/notes.md', 'unrelated\n');
  fx.write(`${SCOPE}/a/x.test.ts`, 'test\n');
  assert.equal(run(fx, '--base', 'HEAD').code, 0);
  fx.write(`${SCOPE}/a/x.ts`, 'export const x = 2;\n');
  const modified = run(fx, '--base', 'HEAD');
  assert.equal(modified.code, 2);
  assert.match(modified.err, /uncommitted changes in files the check reads \(it reads committed trees only\): autobyteus-ts\/src\/a\/x\.ts; commit or stash them/);
  fx.git('checkout', '--', `${SCOPE}/a/x.ts`);
  fx.write(`${SCOPE}/a/new.ts`, 'export {};\n');
  assert.equal(run(fx, '--base', 'HEAD').code, 2);
  fx.git('add', `${SCOPE}/a/new.ts`);
  assert.equal(run(fx, '--base', 'HEAD').code, 2);
});

test('an unmerged path refuses the run with its name', (t) => {
  const { fx, shared } = twoFolders(t);
  fx.git('checkout', '-q', '-b', 'edit', shared);
  fx.write(`${SCOPE}/a/x.ts`, 'export const x = "edit";\n');
  fx.commit('edit');
  fx.git('checkout', '-q', 'main');
  fx.write(`${SCOPE}/a/x.ts`, 'export const x = "main";\n');
  fx.commit('main');
  assert.throws(() => fx.git('merge', '-q', 'edit'));
  const result = run(fx, '--base', 'HEAD');
  assert.equal(result.code, 2);
  assert.match(result.err, /unmerged paths: autobyteus-ts\/src\/a\/x\.ts; resolve and commit them first/);
});

test('refusals name their cause and keep stdout empty: bad arguments, a missing target, an unrelated target, a non-ancestor base', (t) => {
  const { fx } = twoFolders(t);
  for (const argv of [['--ticket', '--base', 'HEAD'], ['--nope'], ['--base']]) {
    const result = run(fx, ...argv);
    assert.deepEqual([result.code, result.out], [2, ''], argv.join(' '));
  }
  assert.match(run(fx).err, /git fetch origin personal/);
  assert.match(run(fx, '--ticket').err, /git fetch origin personal/);
  assert.match(run(fx, '--base', 'does-not-exist').err, /does not name a commit/);
  fx.git('checkout', '-q', '--orphan', 'unrelated');
  fx.setTarget(fx.commit('unrelated root'));
  fx.git('checkout', '-q', 'main');
  assert.match(run(fx, '--ticket').err, /share no history/);
});

function committedFailure(t, edit) {
  const { fx } = twoFolders(t);
  edit(fx);
  fx.commit('introduces a problem');
  return fx;
}

test('coverage failures are exit 2 and name the side, the commit and the file: bad manifest, missing scope, unresolved import, an alias outside the web scope, syntax error', (t) => {
  const manifest = committedFailure(t, (fx) => fx.write('autobyteus-ts/package.json', '{ not json'));
  const bad = run(manifest, '--base', 'HEAD~1');
  assert.equal(bad.code, 2);
  assert.match(bad.err, /candidate [0-9a-f]{40}: autobyteus-ts\/package\.json: the package manifest is not valid JSON/);

  const missing = committedFailure(t, (fx) => { fx.remove('autobyteus-ts'); });
  assert.match(run(missing, '--base', 'HEAD~1').err, /candidate [0-9a-f]{40}: the required scope autobyteus-ts\/src is missing/);

  const unresolved = committedFailure(t, (fx) => fx.write(`${SCOPE}/a/x.ts`, "import './nowhere';\n"));
  assert.match(run(unresolved, '--base', 'HEAD~1').err, /candidate [0-9a-f]{40}: autobyteus-ts\/src\/a\/x\.ts:1: unresolved local import '\.\/nowhere'/);

  const alias = committedFailure(t, (fx) => fx.write(`${SCOPE}/a/x.ts`, "import { y } from '@/b/y';\nexport const x = y;\n"));
  const refused = run(alias, '--base', 'HEAD~1');
  assert.equal(refused.code, 2);
  assert.match(refused.err, /candidate [0-9a-f]{40}: autobyteus-ts\/src\/a\/x\.ts:1: unsupported alias '@\/b\/y' outside autobyteus-web: a new alias convention needs a reviewed update/);

  const syntax = committedFailure(t, (fx) => fx.write(`${SCOPE}/a/x.ts`, 'import { from ;\n'));
  assert.match(run(syntax, '--base', 'HEAD~1').err, /candidate [0-9a-f]{40}: autobyteus-ts\/src\/a\/x\.ts: syntax error/);

  const base = twoFolders(t).fx;
  base.write('autobyteus-ts/package.json', '{ not json');
  base.commit('bad base');
  base.write('autobyteus-ts/package.json', JSON.stringify({ name: 'fixed' }));
  base.commit('fixed');
  assert.match(run(base, '--base', 'HEAD~1').err, /base [0-9a-f]{40}: autobyteus-ts\/package\.json: the package manifest is not valid JSON/);
});

test('the spawned command exits with the status of the comparison: 0, 1 and 2, with the report on stdout and the refusal on stderr', (t) => {
  const { fx } = twoFolders(t);
  const cli = (...argv) => spawnSync(process.execPath, [join(TOOL_DIR, 'check.mjs'), ...argv], { cwd: fx.dir, encoding: 'utf8', env: { ...process.env, NODE_ENV: undefined } });
  const same = cli('--base', 'HEAD');
  assert.deepEqual([same.status, same.stderr], [0, '']);
  assert.match(same.stdout, /^module-cycles: reciprocal folder pairs at depths 1, 2 and 3, committed trees only\n/);
  fx.write(`${SCOPE}/a/x.ts`, "import { y } from '../b/y';\nexport const x = y;\n");
  fx.write(`${SCOPE}/b/y.ts`, "import { x } from '../a/x';\nexport const y = x;\n");
  fx.commit('pair');
  assert.equal(cli('--base', 'HEAD~1').status, 1);
  const refused = cli('--fix');
  assert.deepEqual([refused.status, refused.stdout], [2, '']);
  assert.match(refused.stderr, /^module-cycles: cannot compare \(exit 2\): unknown argument '--fix'/);
});

test('the parsers come from the tool checkout: a copy of the tool without autobyteus-web/package.json cannot load them and exits 2', (t) => {
  const { fx } = twoFolders(t);
  const copy = mkdtempSync(join(tmpdir(), 'module-cycles-tool-'));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  mkdirSync(join(copy, 'scripts', 'module-cycles'), { recursive: true });
  for (const name of readdirSync(TOOL_DIR).filter((n) => n.endsWith('.mjs') && !n.endsWith('.test.mjs'))) cpSync(join(TOOL_DIR, name), join(copy, 'scripts', 'module-cycles', name));
  const env = { ...process.env };
  delete env.NODE_PATH;
  const result = spawnSync(process.execPath, [join(copy, 'scripts', 'module-cycles', 'check.mjs'), '--base', 'HEAD'], { cwd: fx.dir, encoding: 'utf8', env });
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^module-cycles: cannot compare \(exit 2\): cannot load the TypeScript and Vue parsers that autobyteus-web\/package\.json declares/);
});
