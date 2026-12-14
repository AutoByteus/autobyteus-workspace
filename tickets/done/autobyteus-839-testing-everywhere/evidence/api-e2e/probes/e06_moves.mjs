// E-06: each moved file, old against new, line by line. A changed line passes only when, after every relative path is
// resolved from its own folder (and old targets mapped through the renames), the two lines are identical.
import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';
import { join } from 'node:path';

const work = process.argv[2];
const repos = { lr: '93fdd25', pl: 'bed662f', web: '5827380' };
const LITERALS = /(["'`])(\.\.?(?:\/[^"'`]*)?)\1((?:\s*,\s*(["'`])[^"'`]*\4)*)/g;
let problems = 0;

for (const [name, base] of Object.entries(repos)) {
  const git = (...args) => execFileSync('git', args, { cwd: join(work, name), encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = git('diff', '-M30%', '--name-status', base, 'HEAD').split('\n').filter(Boolean).map((l) => l.split('\t'));
  const renames = new Map(rows.filter((r) => r[0].startsWith('R')).map((r) => [r[1], r[2]]));
  const bare = new Map([...renames].map(([f, t]) => [f.replace(/\.(ts|js|mjs)$/, ''), t.replace(/\.(ts|js|mjs)$/, '')]));
  const target = (path) => {
    if (renames.has(path)) return renames.get(path);
    const stem = path.replace(/\.(ts|js|mjs)$/, '');
    return bare.has(stem) ? `${bare.get(stem)}${path.slice(stem.length)}` : path;
  };
  const normalize = (line, dir, isOld) => {
    let out = line.replace(LITERALS, (_, q, first, rest) => {
      const parts = [first, ...[...rest.matchAll(/(["'`])([^"'`]*)\1/g)].map((m) => m[2])];
      const resolved = posix.normalize(posix.join(dir, ...parts)).replace(/\/$/, '');
      return `<${isOld ? target(resolved) : resolved}>`;
    });
    if (isOld) for (const [from, to] of renames) out = out.split(from).join(to);
    return out;
  };
  const types = {};
  for (const r of rows) types[r[0][0]] = (types[r[0][0]] ?? 0) + 1;
  let changed = 0; let untouched = 0;
  for (const [from, to] of renames) {
    const before = git('show', `${base}:${from}`).split('\n');
    const after = git('show', `HEAD:${to}`).split('\n');
    if (before.length !== after.length) { problems += 1; console.log(`  PROBLEM ${to}: ${before.length} lines before, ${after.length} after`); continue; }
    let here = 0;
    before.forEach((line, i) => {
      if (line === after[i]) return;
      here += 1;
      if (normalize(line, posix.dirname(from), true) !== normalize(after[i], posix.dirname(to), false)) {
        problems += 1;
        console.log(`  PROBLEM ${to}:${i + 1}\n    - ${line.trim()}\n    + ${after[i].trim()}`);
      }
    });
    changed += here; if (!here) untouched += 1;
  }
  // Every file that is not a rename and is not a new catalog file or a document.
  const other = rows.filter((r) => !r[0].startsWith('R')).map((r) => `${r[0]} ${r[1]}`).filter((l) => !l.includes('\ttickets/') && !l.slice(2).startsWith('tickets/'));
  console.log(`== ${name} ${base}..HEAD: statuses ${JSON.stringify(types)}; ${renames.size} moved files, ${changed} changed lines, ${untouched} moved with no change`);
  console.log(`  not a move (tickets/ aside): ${other.join(' | ')}`);
}
console.log(`PROBLEMS ${problems}`);
