// Replay probe for autobyteus-823: which test files a static import graph selects for a set of changed files,
// read from a committed tree (no checkout, no install, nothing executed).
//
// Usage:
//   node select_tests.mjs <repo> <tree-commit> --diff <from> <to> [--expect <file> ...] [--list]
//   node select_tests.mjs <repo> <tree-commit> --changed <path> ... [--expect <file> ...]
// The graph covers every tracked .ts/.tsx/.mts/.cts/.js/.mjs/.cjs/.vue file under autobyteus-*/, applications/ and
// test-support/. Edges: import/export-from, import(), require(), vi.mock()/doMock()/importActual() literals, resolved
// relative, by the web aliases (~ @ ~~ @@), by tsconfig paths (autobyteus-ts), and by workspace package name (a bare package
// import depends on its src/index, or on every source file of the package when it has none). Web only: Nuxt auto-imports are
// approximated by name (use*() composables exported from composables/ and utils/ top level; components by file name and
// by path-prefixed name). A test depends on its own import closure and on its project's setup files.
import { execFileSync, spawnSync } from 'node:child_process';
import { posix } from 'node:path';

const [repo, tree, ...rest] = process.argv.slice(2);
const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
let changed = [];
const expect = [];
let list = false;
let sourceOnly = false;
for (let i = 0; i < rest.length; i += 1) {
  if (rest[i] === '--diff') { changed = git('diff', '--name-only', rest[i + 1], rest[i + 2]).split('\n').filter(Boolean); i += 2; }
  else if (rest[i] === '--changed') { while (rest[i + 1] && !rest[i + 1].startsWith('--')) changed.push(rest[(i += 1)]); }
  else if (rest[i] === '--expect') { while (rest[i + 1] && !rest[i + 1].startsWith('--')) expect.push(rest[(i += 1)]); }
  else if (rest[i] === '--list') list = true;
  else if (rest[i] === '--source-only') sourceOnly = true;
  else if (rest[i] === '--expect-touched') {
    // Expect every existing test file the ticket modified or deleted (status M or D in the diff); the graph is the base tree's.
    const [from, to] = [rest[i + 1], rest[i + 2]]; i += 2;
    changed = git('diff', '--name-only', from, to).split('\n').filter(Boolean);
    for (const line of git('diff', '--name-status', '--no-renames', from, to).split('\n')) {
      const [st, path] = line.split('\t');
      if ((st === 'M' || st === 'D') && /\.(test|spec)\.[cm]?[jt]s$/.test(path ?? '')) expect.push(path);
    }
  }
}

// --source-only: predict from the product change alone, as an engineer would before touching any test.
const isTestPath = (p) => /(^|\/)(tests?|__tests__|__mocks__|test-support|fixtures)\//.test(p) || /\.(test|spec)\.[^/]+$/.test(p) || p.startsWith('test-support/');
const CODE = /\.(?:[cm]?[jt]sx?|vue)$/;
const all = git('ls-tree', '-r', '--name-only', tree).split('\n').filter(Boolean);
const files = all.filter((p) => CODE.test(p) && /^(autobyteus-|applications\/|test-support\/)/.test(p) && !/(^|\/)(node_modules|dist|\.nuxt|\.output|electron-dist)\//.test(p));
const fileSet = new Set(files);
if (sourceOnly) changed = changed.filter((c) => !isTestPath(c));

// Read every file's text in one cat-file --batch call.
const input = files.map((p) => `${tree}:${p}`).join('\n') + '\n';
const out = spawnSync('git', ['-C', repo, 'cat-file', '--batch'], { input, maxBuffer: 2 ** 31 }).stdout;
const text = new Map();
let pos = 0;
for (const p of files) {
  const nl = out.indexOf(10, pos);
  const header = out.subarray(pos, nl).toString();
  const size = Number(header.split(' ')[2]);
  text.set(p, out.subarray(nl + 1, nl + 1 + size).toString('utf8'));
  pos = nl + 1 + size + 1;
}

// Workspace packages by name.
const packages = new Map();
for (const p of all.filter((x) => x.endsWith('package.json') && !/node_modules|fixtures|templates|tickets|tests\//.test(x))) {
  try {
    const name = JSON.parse(git('show', `${tree}:${p}`)).name;
    if (name) packages.set(name, posix.dirname(p));
  } catch { /* not JSON at this tree */ }
}
const packageNames = [...packages.keys()].sort((a, b) => b.length - a.length);

const SPEC = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+|\bvi\.(?:mock|doMock|importActual)\s*(?:<[^>]*>)?\s*\(\s*|\bimportActual\s*(?:<[^>]*>)?\s*\(\s*)['"]([^'"\n]+)['"]/gm;
const EXT = ['', '.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs', '.vue', '/index.ts', '/index.js', '/index.mjs', '/index.vue'];
const tryFile = (base) => {
  const clean = base.split(/[?#]/)[0].replace(/\/+$/, '');
  for (const c of [clean, clean.replace(/\.([cm]?)js$/, '.$1ts')]) for (const e of EXT) if (fileSet.has(c + e)) return [c + e];
  return null;
};
const packageFiles = (dir) => files.filter((f) => f.startsWith(`${dir}/`) && !/(^|\/)(tests?|__tests__)\//.test(f.slice(dir.length)) && !/\.(test|spec)\./.test(f));
const unresolved = new Map();
function resolve(importer, spec) {
  if (spec.startsWith('.')) {
    const target = posix.join(posix.dirname(importer), spec);
    const hit = tryFile(target);
    if (hit) return hit;
    // A test that imports built output (dist/) depends on the source it is built from.
    const d = target.match(/^(.*?)\/dist\/(.*)$/);
    if (d) return tryFile(`${d[1]}/src/${d[2]}`) ?? packageFiles(d[1]);
    return null;
  }
  if (/^(?:@{1,2}|~{1,2})\//.test(spec) && (importer.startsWith('autobyteus-web/') || importer.startsWith('test-support/'))) return tryFile(posix.join('autobyteus-web', spec.replace(/^(?:@{1,2}|~{1,2})\//, '')));
  if (spec === 'autobyteus-ts' || spec.startsWith('autobyteus-ts/')) {
    const sub = spec.slice('autobyteus-ts'.length).replace(/^\//, '');
    return tryFile(sub ? `autobyteus-ts/src/${sub}` : 'autobyteus-ts/src/index') ?? tryFile(`autobyteus-ts/${sub}`);
  }
  const name = packageNames.find((n) => spec === n || spec.startsWith(`${n}/`));
  if (!name) return null;
  const dir = packages.get(name);
  const sub = spec.slice(name.length).replace(/^\//, '');
  const hit = sub ? (tryFile(`${dir}/src/${sub}`) ?? tryFile(`${dir}/${sub}`)) : (tryFile(`${dir}/src/index`) ?? tryFile(`${dir}/index`));
  return hit ?? packageFiles(dir);
}

// Web auto-imports (approximation).
const autoUse = new Map();
const autoComp = new Map();
for (const f of files) {
  if (/^autobyteus-web\/(composables|utils)\/[^/]+\.ts$/.test(f)) for (const m of text.get(f).matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(\w+)/g)) autoUse.set(m[1], f);
  const c = f.match(/^autobyteus-web\/components\/(.+)\.vue$/);
  if (c && !c[1].includes('__tests__')) {
    const parts = c[1].split('/');
    const base = parts[parts.length - 1];
    autoComp.set(base, f);
    const pascal = parts.map((s) => s.replace(/(^|[-_])(\w)/g, (_, __, ch) => ch.toUpperCase())).join('');
    autoComp.set(pascal, f);
  }
}

// RUNTIME_ONLY=1: drop type-only imports and re-exports (erased at runtime; the typecheck gate covers them), parsed with
// TypeScript from TS_PATH (a typescript package folder). .vue and plain JS files keep the regex.
import { createRequire } from 'node:module';
let ts = null;
if (process.env.RUNTIME_ONLY) ts = createRequire(import.meta.url)(process.env.TS_PATH);
function runtimeSpecifiers(f, t) {
  const sf = ts.createSourceFile(f, t, ts.ScriptTarget.Latest, false);
  const specs = [];
  const onlyTypes = (b) => Boolean(b?.elements?.length) && b.elements.every((e) => e.isTypeOnly);
  const visit = (n) => {
    if (ts.isImportDeclaration(n)) {
      const c = n.importClause;
      const typeOnly = c?.isTypeOnly || (c && !c.name && onlyTypes(c.namedBindings));
      if (!typeOnly && ts.isStringLiteral(n.moduleSpecifier)) specs.push(n.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(n) && n.moduleSpecifier) {
      if (!(n.isTypeOnly || onlyTypes(n.exportClause)) && ts.isStringLiteral(n.moduleSpecifier)) specs.push(n.moduleSpecifier.text);
    } else if (ts.isCallExpression(n) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
      const e = n.expression;
      const name = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : e.kind === ts.SyntaxKind.ImportKeyword ? 'import' : '';
      if (['import', 'require', 'mock', 'doMock', 'importActual'].includes(name)) specs.push(n.arguments[0].text);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return specs;
}
const deps = new Map();
for (const f of files) {
  const t = text.get(f);
  const out = new Set();
  const specList = ts && /\.[cm]?tsx?$/.test(f) ? runtimeSpecifiers(f, t).map((x) => [null, x]) : [...t.matchAll(SPEC)];
  for (const m of specList) {
    const r = resolve(f, m[1]);
    if (r) for (const x of r) out.add(x);
    else if (m[1].startsWith('.') || /^(?:@{1,2}|~{1,2})\//.test(m[1])) unresolved.set(`${f} -> ${m[1]}`, true);
  }
  if (f.startsWith('autobyteus-web/')) {
    for (const m of t.matchAll(/\b(use[A-Z]\w*|[a-z]\w*)\s*\(/g)) { const target = autoUse.get(m[1]); if (target && target !== f) out.add(target); }
    if (f.endsWith('.vue')) for (const m of t.matchAll(/<([A-Z][A-Za-z0-9]+)/g)) { const target = autoComp.get(m[1]); if (target && target !== f) out.add(target); }
  }
  // RULES=1: links no import shows. A file that starts the built server as its own process depends on the server's entry.
  if (process.env.RULES && /^(autobyteus-server-ts\/tests\/e2e\/)/.test(f) && /dist\/app\.js|startBuiltTestServer|builtServerLaunchEnvironment/.test(t) && fileSet.has('autobyteus-server-ts/src/app.ts')) out.add('autobyteus-server-ts/src/app.ts');
  deps.set(f, out);
}

// Test projects.
const projects = [
  { name: 'server unit', test: (f) => /^autobyteus-server-ts\/tests\/(unit|app-data-migrations|architecture|agent-work-journal)\/.*\.test\.ts$/.test(f) && !f.endsWith('.integration.test.ts'), setup: /^autobyteus-server-ts\/tests\/setup\// },
  { name: 'server integration', test: (f) => /^autobyteus-server-ts\/tests\/.*\.test\.ts$/.test(f) && (f.startsWith('autobyteus-server-ts/tests/integration/') || f.endsWith('.integration.test.ts')), setup: /^autobyteus-server-ts\/tests\/setup\// },
  { name: 'server e2e', test: (f) => /^autobyteus-server-ts\/tests\/e2e\/.*\.test\.ts$/.test(f), setup: /^autobyteus-server-ts\/tests\/setup\// },
  { name: 'web nuxt', test: (f) => /^autobyteus-web\/.*\.(spec|test)\.ts$/.test(f) && !/^autobyteus-web\/(electron|tests\/e2e)\//.test(f), setup: /^autobyteus-web\/tests\/setup\// },
  { name: 'web electron', test: (f) => /^autobyteus-web\/electron\/.*\.(spec|test)\.ts$/.test(f), setup: /^autobyteus-web\/electron\/.*setup/ },
  { name: 'autobyteus-ts', test: (f) => /^autobyteus-ts\/tests\/.*\.test\.ts$/.test(f), setup: /^autobyteus-ts\/tests\/setup\.ts$/ },
  { name: 'contracts', test: (f) => /^autobyteus-[a-z-]+-contracts\/.*\.(test|spec)\.m?[jt]s$/.test(f), setup: /^$/ },
  { name: 'other packages', test: (f) => /^(autobyteus-(application-[a-z-]+|message-gateway)|applications\/[^/]+)\/.*\.(test|spec)\.m?[jt]s$/.test(f) && !/node_modules/.test(f), setup: /^$/ },
];

// Reverse closure from the changed files.
const rdeps = new Map();
for (const [f, ds] of deps) for (const d of ds) { if (!rdeps.has(d)) rdeps.set(d, new Set()); rdeps.get(d).add(f); }
const reached = new Set(changed.filter((c) => fileSet.has(c)));
const queue = [...reached];
while (queue.length) { const f = queue.pop(); for (const r of rdeps.get(f) ?? []) if (!reached.has(r)) { reached.add(r); queue.push(r); } }

const nonCode = changed.filter((c) => !fileSet.has(c) && !c.startsWith('tickets/') && !/\.md$/.test(c));
console.log(`tree ${tree}: ${files.length} code files; changed ${changed.length} (code ${changed.filter((c) => fileSet.has(c)).length}, non-code outside tickets/docs ${nonCode.length})`);
if (nonCode.length) console.log('  non-code changes (the import graph does not see them):', nonCode.slice(0, 15).join(', '), nonCode.length > 15 ? '…' : '');
const selected = new Set();
for (const p of projects) {
  const tests = files.filter(p.test);
  const setupHit = [...reached].some((f) => p.setup.test(f));
  // RULES=1: tests that read source text by path (tests/architecture) always run; they are cheap and no import shows their reach.
  const always = (t) => process.env.RULES && /^autobyteus-server-ts\/tests\/architecture\//.test(t);
  const sel = setupHit ? tests : tests.filter((t) => reached.has(t) || always(t));
  sel.forEach((t) => selected.add(t));
  console.log(`  ${p.name.padEnd(20)} ${String(sel.length).padStart(5)} of ${String(tests.length).padStart(5)} test files${setupHit ? ' (setup changed: all)' : ''}`);
  if (list) sel.forEach((t) => console.log(`      ${t}`));
}
let hit = 0;
for (const e of expect) { const ok = selected.has(e); hit += ok; if (!ok || !process.env.QUIET_HITS) console.log(`  expect ${ok ? 'SELECTED' : 'MISSED  '} ${e}`); }
if (expect.length) console.log(`  expected ${expect.length}, selected ${hit}`);
console.log(`  unresolved local imports: ${unresolved.size}`);
if (process.env.SHOW_UNRESOLVED) for (const k of unresolved.keys()) console.log('    ' + k);

// Per changed file: how many server unit tests its reverse closure reaches (PER_FILE=1).
if (process.env.PER_FILE) {
  const unitTests = files.filter(projects[0].test);
  const reach = (start) => { const seen = new Set([start]); const q = [start]; while (q.length) { const f = q.pop(); for (const r of rdeps.get(f) ?? []) if (!seen.has(r)) { seen.add(r); q.push(r); } } return seen; };
  const rows = changed.filter((c) => fileSet.has(c) && !/\.(test|spec)\./.test(c)).map((c) => { const s = reach(c); return [unitTests.filter((t) => s.has(t)).length, c]; });
  rows.sort((a, b) => b[0] - a[0]);
  console.log('  per changed source file: server unit tests reached');
  for (const [n, c] of rows.slice(0, 12)) console.log(`    ${String(n).padStart(5)}  ${c}`);
}
