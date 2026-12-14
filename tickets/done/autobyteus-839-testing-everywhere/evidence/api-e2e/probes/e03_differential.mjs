// E-03: the delivered readers against the main product's tool, on the same broken and unbroken catalogs.
// Run with --experimental-strip-types (the Lead Radar reader is TypeScript; the website's is the same bytes).
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const work = '/private/tmp/api839.6Qy2FV/work';
const readers = {
  main: await import('/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/scripts/test-catalog/catalog.mjs'),
  'lead-radar/website': await import(`${work}/lr/tests/others/test-catalog.ts`),
  proofline: await import(`${work}/pl/test/others/test-catalog.js`),
};

const root = join(work, 'lr');
const text = readFileSync(join(root, 'TEST-CATALOG.md'), 'utf8');
const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.test\.ts$/.test(f));
const statPath = (p) => { try { return statSync(join(root, p)).isDirectory() ? 'dir' : 'file'; } catch { return null; } };

const must = (s, from, to) => { if (!s.includes(from)) throw new Error(`catalog lacks ${from}`); return s.replace(from, to); };
const start = '  - `tests/start/`';
const cases = [
  ['unchanged', text, files, 0],
  ['stray file at the layer root', text, [...files, 'tests/stray.test.ts'], 1],
  ['stray file in a folder with no line', text, [...files, 'tests/newfeature/x.test.ts'], 1],
  ['file in a sub-folder of a line', text, [...files, 'tests/start/deeper/x.test.ts'], 0],
  ['line names a missing folder', must(text, start, '  - `tests/starts/`'), files, null],
  ['line names a file', must(text, start, '  - `tests/start/search-launch-service.test.ts`'), files, null],
  ['line without the trailing slash', must(text, start, '  - `tests/start`'), files, null],
  ['line repeated in the same group', must(text, start, `${start}\n${start}`), files, null],
  ['line repeated in another group', must(text, '  - `tests/results/`', `  - \`tests/results/\`\n${start}`), files, null],
  ['nested line', must(text, start, `${start}\n  - \`tests/e2e/\``), files, null],
  ['folder with no test', must(text, start, `${start}\n  - \`tests/support/\``), files, null],
  ['group with no folder line', must(text, start, ''), files, null],
  ['group without Proves', must(text, '- Proves: The settings', '- Proofs: The settings'), files, null],
  ['group without Needed when', text.replace(/- Needed when: Changes to the settings.*\n/, ''), files, null],
  ['group without Code', text.replace(/- Code: `src\/backend\/services\/search-settings.*\n/, ''), files, null],
  ['group without Folders', must(text, `- Folders:\n${start}\n`, ''), files, null],
  ['group id defined twice', must(text, '### `results`:', '### `start`:'), files, null],
  ['group id with a capital', must(text, '### `results`:', '### `Results`:'), files, null],
  ['unreadable group heading', must(text, '### `results`: ', '### results - '), files, null],
  ['folder line before any group', must(text, '## Groups\n', '## Groups\n\n- Folders:\n  - `tests/chat/`\n'), files, null],
  ['unreadable row among the folder lines', must(text, start, `${start}\n  - tests/start/`), files, null],
  ['prose before the first group', must(text, '## Groups\n', '## Groups\n\nSome words.\n'), files, null],
  ['prose inside a group', must(text, '- Folders:\n' + start, 'A further sentence.\n- Folders:\n' + start), files, 0],
  ['no Groups section', must(text, '\n## Groups\n', '\n## Group list\n'), files, null],
  ['Windows line endings', text.replace(/\n/g, '\r\n'), files, null],
  ['empty catalog', '', files, null],
];

let disagreements = 0; let wrong = 0;
for (const [label, catalog, list, expected] of cases) {
  const results = Object.fromEntries(Object.entries(readers).map(([name, r]) => {
    const parsed = r.parseCatalog(catalog);
    const resolved = r.resolve(parsed.lines, list, statPath);
    return [name, [...parsed.problems, ...resolved.problems].map((p) => `${p.line}|${p.message}`).sort()];
  }));
  const reference = JSON.stringify(results.main);
  const differing = Object.entries(results).filter(([, v]) => JSON.stringify(v) !== reference).map(([n]) => n);
  disagreements += differing.length;
  const count = results.main.length;
  // Expected 0 means accepted; anything else means refused.
  const ok = expected === 0 ? count === 0 : count > 0;
  if (!ok) wrong += 1;
  console.log(`${ok ? 'ok ' : 'NOT'} ${label.padEnd(40)} problems ${String(count).padStart(3)}  readers equal to main: ${differing.length ? `NO (${differing})` : 'yes'}`);
  if (expected !== 0 && count) console.log(`      first: ${results.main[0].slice(0, 150).replace(/\r/g, '\\r')}`);
}
console.log(`CASES ${cases.length}; reader disagreements ${disagreements}; unexpected accept/refuse ${wrong}`);
process.exit(disagreements || wrong ? 1 : 0);
