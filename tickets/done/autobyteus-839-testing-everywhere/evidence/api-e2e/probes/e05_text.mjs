// E-05: the new TESTING.md sections against the main product's own text with only the design's marked changes, and every
// line the change removed from an earlier section.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const work = process.argv[2];
const main = readFileSync('/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/TESTING.md', 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const between = (text, from, to) => {
  const a = text.indexOf(from);
  if (a < 0) throw new Error(`no "${from}"`);
  const b = to ? text.indexOf(to, a + from.length) : -1;
  return text.slice(a + from.length, b < 0 ? undefined : b);
};
const section = (text, heading) => {
  const rows = text.split('\n');
  const a = rows.findIndex((r) => r === heading);
  if (a < 0) return null;
  const level = heading.match(/^#+/)[0].length;
  let b = rows.findIndex((r, i) => i > a && new RegExp(`^#{1,${level}} |^### `).test(r));
  if (b < 0) b = rows.length;
  return rows.slice(a + 1, b).join('\n');
};
const replaceOnce = (s, from, to) => {
  if (!s.includes(from)) throw new Error(`main product text lacks "${from}"`);
  return s.replace(from, to);
};

const repos = {
  lr: { base: '93fdd25', check: 'tests/others/test-catalog.test.ts', command: '`npm test` (and CI)', names: 'a tool name, a setting key, a failure kind, a status, a column, an exported function' },
  pl: { base: 'bed662f', check: 'test/others/test-catalog.test.js', command: '`npm test` (and CI)', names: 'an event type, an error code, a command or query id, a setting id, an exported function, a page element id' },
  web: { base: '5827380', check: 'tests/others/test-catalog.test.ts', command: '`env -u DATABASE_URL yarn test`', names: 'a route, a status code, a setting or environment key, a data attribute, an exported function or component, a CSS class a browser test reads' },
};

let failures = 0;
const compare = (label, expected, actual) => {
  const e = flat(expected); const a = flat(actual ?? '');
  if (e === a) { console.log(`  same: ${label} (${e.length} characters)`); return; }
  let i = 0; while (i < e.length && e[i] === a[i]) i += 1;
  failures += 1;
  console.log(`  DIFFERS: ${label} at ${i}\n    expected: …${e.slice(Math.max(0, i - 60), i + 160)}\n    actual:   …${a.slice(Math.max(0, i - 60), i + 160)}`);
};

for (const [name, r] of Object.entries(repos)) {
  console.log(`== ${name}`);
  const root = join(work, name);
  const doc = readFileSync(join(root, 'TESTING.md'), 'utf8');

  let path = between(main, '## Choosing the path\n', '### Using the test catalog');
  path = replaceOnce(path, 'A package name', 'A folder name');
  path = replaceOnce(flat(path), 'Check other packages, run kinds and clients where they use the same path. ', '');
  compare('Choosing The Path', path, section(doc, '## Choosing The Path'));

  let using = flat(between(main, '### Using the test catalog\n', '### Keeping the catalog true'));
  using = replaceOnce(using, 'one product feature', 'one feature');
  using = replaceOnce(using, 'read the whole code base', 'read the whole repository');
  const names = using.match(/removes or renames \(([^)]*)\)/)[1];
  using = replaceOnce(using, names, r.names);
  using = replaceOnce(using, ' (a service added to or removed from a shared services object, a required input)', ''); // Appendix A ends at "owner."
  const tool = using.slice(using.indexOf('`pnpm test-catalog:files'), using.indexOf('- **Where the record goes.**'));
  using = replaceOnce(using, tool, "A group's folder lines are its test files; the layer folder at the start of each path gives its command ([Test Layers](#test-layers)). ");
  using = replaceOnce(using, using.slice(using.indexOf(' In a blind replay'), using.length), '');
  compare('Using The Test Catalog', using, section(doc, '### Using The Test Catalog'));

  let keep = flat(between(main, '### Keeping the catalog true\n', '| The change affects…'));
  keep = replaceOnce(keep, 'no line covers is refused,', `no line covers is refused by the catalog's check (\`${r.check}\`, which ${r.command.replace(/\)$/, '').replace(' (and CI', ' and CI')} runs),`);
  compare('Keeping The Catalog True', keep, section(doc, '### Keeping The Catalog True'));

  let expand = flat(`**Expand only for a stated reason.**${between(main, '**Expand only for a stated reason.**', '## Fresh-start build')}`);
  expand = expand.slice(0, expand.indexOf(' Follow the machine'));
  const at = doc.indexOf('**Expand only for a stated reason.**');
  const actualExpand = at < 0 ? '' : doc.slice(at).split(/\n\n|\n## /)[0];
  compare('Expand only for a stated reason', expand, actualExpand);

  const where = doc.split('\n').filter((l) => /^## /.test(l));
  const i = where.indexOf('## Choosing The Path'); console.log(`  placed: ${where[i - 1]} -> Choosing The Path -> ${where[i + 1]}`);
  console.log(`  "What Runs" present: ${section(doc, '### What Runs') !== null}; "Expand" sits under: ${[...doc.slice(0, at).matchAll(/^## .*/gm)].pop()?.[0]}`);

  const removed = execFileSync('git', ['diff', '--unified=0', r.base, 'HEAD', '--', 'TESTING.md'], { cwd: root, encoding: 'utf8' })
    .split('\n').filter((l) => /^(@@|-|\+)/.test(l) && !/^(---|\+\+\+)/.test(l));
  console.log('  -- hunks that remove lines from the base (with their replacements):');
  let block = [];
  const flush = () => { if (block.some((l) => l.startsWith('-'))) console.log(block.map((l) => `     ${l}`).join('\n')); block = []; };
  for (const l of removed) { if (l.startsWith('@@')) { flush(); block.push(l); } else block.push(l); }
  flush();
}
console.log(`TEXT DIFFERENCES ${failures}`);
