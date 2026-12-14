// E-05 (third part): every test path or test folder a tracked document names exists (tickets/ aside).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const work = process.argv[2];
for (const name of ['lr', 'pl', 'web']) {
  const root = join(work, name);
  const docs = execFileSync('git', ['ls-files', '*.md'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => f && !f.startsWith('tickets/'));
  let named = 0; const missing = [];
  for (const doc of docs) {
    for (const [, token] of readFileSync(join(root, doc), 'utf8').matchAll(/(?<![\w./-])((?:tests|test)\/[A-Za-z0-9_.*<>\/-]*)/g)) {
      const path = token.replace(/[.]+$/, '');
      if (path.includes('<') || path === 'test/' || path === 'tests/') continue;
      named += 1;
      let ok = existsSync(join(root, path));
      if (!ok && path.includes('*')) {
        const dir = dirname(path);
        ok = !dir.includes('*') && existsSync(join(root, dir)) && readdirSync(join(root, dir)).some((n) => new RegExp(`^${n && path.slice(dir.length + 1).replace(/[.]/g, '\\.').replace(/\*+/g, '.*')}$`).test(n));
      }
      if (!ok) missing.push(`${doc}: ${path}`);
    }
  }
  console.log(`== ${name}: ${docs.length} documents, ${named} test paths named, ${missing.length} not found`);
  for (const m of missing) console.log(`  ${m}`);
}
