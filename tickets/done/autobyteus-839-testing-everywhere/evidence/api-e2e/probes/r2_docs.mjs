// E-07: the three documents resolved by hand. Nothing either side added may be lost, and no old test path may remain.
import { execFileSync } from 'node:child_process';
const repo = process.argv[2];
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 26 });
const [base, ticket, main, merged] = ['5827380', '5705a4f', '6346051', '634860b'];
const moves = git('diff', '-M30%', '--name-status', main, merged).split('\n').filter((l) => l.startsWith('R')).map((l) => l.split('\t').slice(1));
const moved = (line) => {
  let out = line;
  for (const [from, to] of moves) out = out.split(from).join(to);
  return out.split('tests/server/applications/').join('tests/server/apps-page/');
};
let lost = 0;
for (const doc of ['DESIGN.md', 'README.md', 'TESTING.md']) {
  const at = (rev) => git('show', `${rev}:${doc}`).split('\n');
  const [b, t, m, r] = [base, ticket, main, merged].map(at);
  const words = (lines) => lines.join(' ').replace(/\s+/g, ' ');
  const mergedText = words(r);
  for (const [side, lines] of [['main', m], ['ticket', t]]) {
    const had = new Set(b);
    const added = lines.filter((l) => l.trim() && !had.has(l));
    const missing = added.filter((l) => !r.includes(moved(l)) && !mergedText.includes(moved(l).trim()));
    console.log(`== ${doc}: ${side} added ${added.length} lines; kept as written or moved: ${added.length - missing.length}; not found as a whole line: ${missing.length}`);
    for (const l of missing) {
      // A line both sides edited is combined: every word this side added must still be there.
      const before = new Set(b.join(' ').split(/\s+/));
      const newWords = moved(l).split(/\s+/).filter((w) => w && !before.has(w));
      const gone = newWords.filter((w) => !mergedText.includes(w));
      console.log(`   combined: ${moved(l).trim().slice(0, 110)}… → its ${newWords.length} new words missing from the merge: ${gone.length}${gone.length ? ` [${gone.join(' ')}]` : ''}`);
      lost += gone.length;
    }
  }
}
const old = [...new Set([...moves.map(([f]) => f), ...git('diff', '-M30%', '--name-status', base, ticket).split('\n').filter((l) => l.startsWith('R')).map((l) => l.split('\t')[1]), 'tests/server/applications/', 'tests/server/blog/', 'tests/server/auth/'])];
let hits = '';
try { hits = git('grep', '-n', '-F', ...old.flatMap((p) => ['-e', p]), merged, '--', ':!tickets'); } catch { hits = ''; }
console.log(`old test paths outside tickets/ (${old.length} searched): ${hits ? hits.split('\n').filter(Boolean).length : 0}`);
if (hits) console.log(hits);
console.log(`LOST WORDS ${lost}; OLD PATH HITS ${hits ? 1 : 0}`);
