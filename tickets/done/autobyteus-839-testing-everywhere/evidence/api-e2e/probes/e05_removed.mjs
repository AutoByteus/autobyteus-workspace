// E-05 (second part): every line removed from a document, except those whose only change is a renamed test path.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const work = process.argv[2];
const repos = { lr: '93fdd25', pl: 'bed662f', web: '5827380' };
for (const [name, base] of Object.entries(repos)) {
  const root = join(work, name);
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  const renames = git('diff', '-M30%', '--name-status', base, 'HEAD').split('\n').filter((l) => l.startsWith('R')).map((l) => l.split('\t').slice(1));
  const docs = git('diff', '--name-only', base, 'HEAD', '--', '*.md', ':(exclude)tickets/**', ':(exclude)TEST-CATALOG.md').split('\n').filter(Boolean);
  console.log(`== ${name}: ${renames.length} renames; documents changed: ${docs.join(', ')}`);
  for (const doc of docs) {
    const hunks = git('diff', '--unified=0', base, 'HEAD', '--', doc).split(/^@@.*@@.*$/m).slice(1);
    let removedCount = 0; let pathOnly = 0;
    for (const hunk of hunks) {
      const removed = hunk.split('\n').filter((l) => l.startsWith('-')).map((l) => l.slice(1));
      const added = hunk.split('\n').filter((l) => l.startsWith('+')).map((l) => l.slice(1));
      if (!removed.length) continue;
      removedCount += removed.length;
      const mapped = removed.map((l) => renames.reduce((s, [from, to]) => s.split(from).join(to), l));
      const left = removed.filter((_, i) => !added.includes(mapped[i]));
      pathOnly += removed.length - left.length;
      if (left.length) {
        console.log(`  ${doc}: removed, not a pure path rename:`);
        for (const l of left) console.log(`    - ${l}`);
        console.log('  added in the same hunk (not matched to a rename):');
        for (const l of added.filter((a) => !mapped.includes(a)).slice(0, 12)) console.log(`    + ${l}`);
      }
    }
    console.log(`  ${doc}: ${removedCount} removed lines, ${pathOnly} are pure path renames`);
  }
}
