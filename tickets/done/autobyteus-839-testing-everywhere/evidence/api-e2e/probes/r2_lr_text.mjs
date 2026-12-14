// E-05 (Lead Radar, round 2): "What Runs" against design-spec Appendix B; nothing else changed; the table against the
// suite files in git and against each file's own gate.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const [repo, design] = process.argv.slice(2);
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
let bad = 0;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) bad += 1; };
const d = readFileSync(design, 'utf8');
const from = d.indexOf('**What Runs, Lead Radar**');
const block = d.slice(d.indexOf('```markdown\n', from) + 12, d.indexOf('\n```', d.indexOf('```markdown\n', from) + 12)).trim();
const testing = readFileSync(`${repo}/TESTING.md`, 'utf8');
const section = testing.split('\n### What Runs\n')[1].split(/\n##+ /)[0].trim();
check(block === section, `"What Runs" equals the design block word for word (${block.split('\n').length} lines)`);
const old = git('show', 'bba0c63:TESTING.md');
const without = (t) => t.replace(/\n### What Runs\n[\s\S]*?(?=\n##+ )/, '\n');
check(without(old) === without(testing), 'TESTING.md outside "What Runs" is unchanged since bba0c63');
check(git('diff', '--name-only', 'bba0c63', 'HEAD').trim() === 'TESTING.md', 'TESTING.md is the only file changed since bba0c63');
const rows = [...section.matchAll(/^\s*\| `(tests\/e2e\/[^`]+\/)` \| `([^`]+)` \| (.+) \|\s*$/gm)].map((m) => ({ file: m[1] + m[2], inputs: m[3] }));
const files = git('ls-files', 'tests/e2e/*.e2e.test.ts').trim().split('\n').sort();
check(JSON.stringify(rows.map((r) => r.file).sort()) === JSON.stringify(files), `the table lists exactly the ${files.length} suite files in git, each under its folder`);
const shared = ['RUN_LEAD_RADAR_E2E', 'AUTOBYTEUS_SERVER_DIR'];
for (const { file, inputs } of rows) {
  const src = readFileSync(`${repo}/${file}`, 'utf8');
  const named = [...inputs.matchAll(/`([A-Z][A-Z0-9_]+)`/g)].map((m) => m[1]);
  const read = [...new Set([...src.matchAll(/process\.env\.([A-Z][A-Z0-9_]+)/g)].map((m) => m[1]))].filter((v) => !shared.includes(v));
  const unnamed = read.filter((v) => !named.includes(v));
  const gates = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /(skipIf|runIf|ctx\.skip|context\.skip|\.skip\()/.test(l));
  console.log(`     ${file}: table names [${named.join(', ') || 'none'}]; file reads [${read.join(', ') || 'none'}] beyond the shared two`);
  for (const [n, l] of gates) console.log(`       gate :${n} ${l.trim().slice(0, 150)}`);
  check(named.every((v) => read.includes(v)), `every variable the table names for ${file.split('/').pop()} is one the file reads`);
  if (unnamed.length) console.log(`       not named in the table: ${unnamed.join(', ')}`);
}
console.log(`PROBLEMS ${bad}`);
process.exit(bad ? 1 : 0);
