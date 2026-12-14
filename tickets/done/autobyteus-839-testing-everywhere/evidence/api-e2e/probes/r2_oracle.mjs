// E-01: an oracle for each TEST-CATALOG.md that does not use the delivered reader: the main product's parseCatalog and
// resolve, an own one-line-per-test count, and the design's group tables.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, basename, join } from 'node:path';

const main = await import('/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/scripts/test-catalog/catalog.mjs');
const work = process.argv[2];

const lr = {
  skip: ['dist/', 'release/'],
  groups: {
    start: ['tests/start/'], results: ['tests/results/'], tavily: ['tests/tavily/'], lifecycle: ['tests/lifecycle/'],
    chat: ['tests/chat/'], deletion: ['tests/deletion/', 'tests/e2e/deletion/'], database: ['tests/database/', 'tests/e2e/database/'],
    page: ['tests/page/', 'tests/e2e/page/'], agent: ['tests/agent/'], 'real-node': ['tests/e2e/real-node/'], others: ['tests/others/'],
  },
  reach: [
    'lifecycle start results tavily chat deletion real-node', null, 'real-node page deletion database', 'database',
    'agent real-node', 'start tavily page real-node', '',
  ],
};
const pl = {
  skip: ['dist/', 'eval/data/'],
  groups: {
    dossier: ['test/dossier/', 'test/live/dossier/'], sources: ['test/sources/'], 'ask-and-full-text': ['test/ask-and-full-text/'],
    'model-and-settings': ['test/model-and-settings/'], page: ['test/page/'], package: ['test/package/'], others: ['test/others/'],
  },
  reach: [
    'model-and-settings dossier ask-and-full-text page', 'model-and-settings dossier ask-and-full-text', 'dossier ask-and-full-text page',
    'sources dossier ask-and-full-text', 'model-and-settings package page', 'page others', 'package', '',
  ],
};
const web = {
  skip: [],
  groups: {
    articles: ['tests/server/articles/', 'tests/app/articles/', 'tests/built/articles/'],
    'html-articles': ['tests/server/html-articles/', 'tests/app/html-articles/', 'tests/built/html-articles/', 'tests/browser/html-articles/'],
    migrations: ['tests/server/migrations/'], 'admin-auth': ['tests/server/admin-auth/', 'tests/built/admin-auth/'],
    downloads: ['tests/server/downloads/', 'tests/built/downloads/'], site: ['tests/server/site/', 'tests/built/site/'],
    'homepage-downloads': ['tests/app/homepage-downloads/', 'tests/browser/homepage-downloads/'],
    'homepage-offers': ['tests/browser/homepage-offers/'], 'homepage-apps': ['tests/browser/homepage-apps/'],
    'homepage-tutorials': ['tests/browser/homepage-tutorials/'],
    'homepage-animation': ['tests/app/homepage-animation/', 'tests/browser/homepage-animation/'],
    'homepage-diagrams': ['tests/browser/homepage-diagrams/'],
    'apps-page': ['tests/server/apps-page/', 'tests/built/apps-page/', 'tests/browser/apps-page/'], others: ['tests/others/'],
  },
  reach: [
    '', 'homepage-animation homepage-tutorials homepage-offers homepage-diagrams apps-page', 'homepage-offers homepage-apps homepage-tutorials', '',
    'articles html-articles', 'migrations', 'admin-auth articles html-articles', 'downloads homepage-downloads', 'site', '', 'apps-page homepage-apps',
  ],
};

const TEST = /\.(test|spec)\.(js|jsx|ts|tsx|mjs|mts)$/;
let failures = 0;
const check = (ok, text) => { if (!ok) { failures += 1; console.log(`  FAIL ${text}`); } };

const expand = (root, pattern) => {
  if (!pattern.includes('*')) return existsSync(join(root, pattern)) ? [pattern] : [];
  const dir = dirname(pattern);
  const re = new RegExp(`^${basename(pattern).split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
  return existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((n) => re.test(n)).map((n) => `${dir}/${n}`) : [];
};

for (const [name, expected] of [['web', web]]) {
  const root = join(work, name);
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  const inScope = (f) => !f.split('/').slice(0, -1).some((p) => p.startsWith('.') || p === 'node_modules' || p === 'tickets') && !expected.skip.some((s) => f.startsWith(s));
  const tests = tracked.filter((f) => inScope(f) && TEST.test(f)).sort();
  const text = readFileSync(join(root, 'TEST-CATALOG.md'), 'utf8');
  const catalog = main.parseCatalog(text);
  const statPath = (p) => { try { return statSync(join(root, p)).isDirectory() ? 'dir' : 'file'; } catch { return null; } };
  const resolved = main.resolve(catalog.lines, tests, statPath);
  console.log(`== ${name}: ${tests.length} test files, ${catalog.groups.length} groups, ${catalog.lines.length} folder lines`);
  console.log(`  main product parseCatalog problems: ${catalog.problems.length}; resolve problems: ${resolved.problems.length}`);
  for (const p of [...catalog.problems, ...resolved.problems]) check(false, `main tool: ${p.line} ${p.message}`);

  // Own count, independent of any reader.
  const folders = catalog.lines.map((l) => l.path);
  const covering = tests.map((f) => folders.filter((d) => f.startsWith(d)).length);
  check(covering.every((n) => n === 1), `a test under ${[...new Set(covering)]} lines`);
  check(folders.every((d) => tests.some((f) => f.startsWith(d))), 'a folder line covers no test');
  check(!folders.some((a) => folders.some((b) => a !== b && b.startsWith(a))), 'nested folder lines');
  console.log(`  every test under exactly one line: ${covering.every((n) => n === 1)}`);

  // Groups and folders against the design table.
  const actual = Object.fromEntries(catalog.groups.map((g) => [g.id, catalog.lines.filter((l) => l.group === g.id).map((l) => l.path)]));
  const byId = (o) => JSON.stringify(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  check(byId(actual) === byId(expected.groups), `groups/folders differ from the design: ${JSON.stringify(actual)}`);
  console.log(`  groups and folders equal the design table (by id): ${byId(actual) === byId(expected.groups)}; order: ${Object.keys(actual).join(' ')}`);

  // Every path named under Code: exists.
  let named = 0; const missing = [];
  for (const g of catalog.groups) {
    for (const [, token] of (g.code ?? '').matchAll(/`([^`]+)`/g)) { named += 1; if (!expand(root, token).length) missing.push(`${g.id}: ${token}`); }
  }
  check(!missing.length, `Code paths that do not exist: ${missing.join('; ')}`);
  console.log(`  paths named under Code: ${named}, missing: ${missing.length}`);

  // The links: every group named exists, and each item names what the design names.
  const section = text.split('## Changes that reach other features')[1].split('## Groups')[0];
  const items = section.split(/\n(?=\d+\. )/).slice(1);
  const ids = new Set(catalog.groups.map((g) => g.id));
  check(items.length === expected.reach.length, `links: ${items.length} items, design ${expected.reach.length}`);
  items.forEach((item, i) => {
    const after = item.replace(/\*\*[^*]*\*\*(\s*\([^)]*\))?/, '');
    const named = [...after.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);
    const unknown = named.filter((n) => !ids.has(n));
    console.log(`  link ${i + 1}: ${[...new Set(named.filter((n) => ids.has(n)))].join(', ') || '(worded)'}${unknown.length ? `   [other backticked words: ${unknown.join(', ')}]` : ''}`);
    if (expected.reach[i]) {
      for (const g of expected.reach[i].split(' ')) check(named.includes(g), `link ${i + 1} lacks \`${g}\``);
      for (const g of named.filter((n) => ids.has(n))) check(expected.reach[i].split(' ').includes(g), `link ${i + 1} adds \`${g}\``);
    }
  });

  // Files that look like tests but the definition would not see.
  const hidden = tracked.filter((f) => inScope(f) && !TEST.test(f) && /\.(js|jsx|ts|tsx|mjs|mts|cjs|cts|py)$/.test(f)).filter((f) =>
    /(\.(test|spec)\.(cjs|cts)|[-_.]test\.[a-z]+|(^|\/)test_[^/]+\.py)$/.test(f) || (/^tests?\//.test(f) && /^\s*(test|it|describe)(\.\w+)*\(/m.test(readFileSync(join(root, f), 'utf8'))));
  check(!hidden.length, `test-like files outside the definition: ${hidden.join(', ')}`);
  console.log(`  test-like files outside the definition: ${hidden.length}`);
}
console.log(`FAILURES ${failures}`);
process.exit(failures ? 1 : 0);
