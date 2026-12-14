// E-10: the browser tests that ran and passed at head, against the list taken on the base before the move (IMP-17).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const root = '/private/tmp/api839.6Qy2FV/work/web';
const T = '/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere';
const renames = new Map(execFileSync('git', ['diff', '-M30%', '--name-status', '5827380', 'HEAD'], { cwd: root, encoding: 'utf8' })
  .split('\n').filter((l) => l.startsWith('R')).map((l) => l.split('\t').slice(1)));
const tail = (file) => file.slice(file.indexOf('tests/browser/'));
const before = JSON.parse(readFileSync(`${T}/evidence/IMP-17-website-before/browser-list.json`, 'utf8'))
  .map((t) => `${renames.get(tail(t.file)) ?? tail(t.file)} :: ${t.name}`).sort();
const run = JSON.parse(readFileSync('/private/tmp/api839.6Qy2FV/logs/e10.json', 'utf8'));
const after = run.testResults.flatMap((f) => f.assertionResults.map((a) => ({ id: `${relative(root, f.name)} :: ${[...a.ancestorTitles.filter(Boolean), a.title].join(' > ')}`, status: a.status })));
const ids = after.map((a) => a.id).sort();
const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
const b = count(before); const n = count(ids);
const missing = [...b].filter(([k, v]) => (n.get(k) ?? 0) < v).map(([k]) => k);
const extra = [...n].filter(([k, v]) => (b.get(k) ?? 0) < v).map(([k]) => k);
const statuses = after.reduce((m, a) => ({ ...m, [a.status]: (m[a.status] ?? 0) + 1 }), {});
console.log(`base list ${before.length}; ran at head ${after.length}; statuses ${JSON.stringify(statuses)}; missing ${missing.length}; extra ${extra.length}`);
for (const m of missing.slice(0, 5)) console.log(`  missing: ${m}`);
for (const m of extra.slice(0, 5)) console.log(`  extra: ${m}`);
