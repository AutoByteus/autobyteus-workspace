// Records the order in which a workspace link and a package's files disappear (one inotify queue, so order is kept).
import fs from 'node:fs';
import path from 'node:path';
const [linksDir, skillDir, packagesDir, out] = process.argv.slice(2);
let n = 0;
const note = (what) => fs.appendFileSync(out, `${++n} ${what}\n`);
for (const [label, dir] of [['workspace skills folder', linksDir], ['package skill folder', skillDir], ['installed packages folder', packagesDir]]) {
  fs.watch(dir, (event, name) => { if (event === 'rename') note(`${label}: ${name} ${fs.existsSync(path.join(dir, name)) ? 'appeared' : 'gone'}`); }).on('error', () => {});
}
note('watching');
setTimeout(() => process.exit(0), 600_000);
