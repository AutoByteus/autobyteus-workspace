// My unit run against the implementation's recorded one (IMP-34): same files, test names and statuses.
import { readFileSync } from 'node:fs';
const read = (p) => new Map(JSON.parse(readFileSync(p, 'utf8')).testResults.flatMap((f) => f.assertionResults.map((a) => [`${f.name.replace(/.*?\/tests\//, 'tests/')} :: ${a.fullName}`, a.status])));
const [mine, theirs] = process.argv.slice(2).map(read);
const differ = [...new Set([...mine.keys(), ...theirs.keys()])].filter((k) => mine.get(k) !== theirs.get(k));
const count = (m, f) => [...m.keys()].filter((k) => k.startsWith(f)).length;
console.log(`names: mine ${mine.size}, IMP-34 ${theirs.size}, differing ${differ.length}; catalog check tests ${count(mine, 'tests/others/test-catalog')}; apps-page tests ${count(mine, 'tests/server/apps-page/')}`);
for (const k of differ.slice(0, 10)) console.log(`  ${k}: ${mine.get(k)} vs ${theirs.get(k)}`);
process.exit(differ.length ? 1 : 0);
