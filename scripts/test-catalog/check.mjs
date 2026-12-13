// `pnpm check:test-catalog` (autobyteus-823): checks that TEST-CATALOG.md and the test files agree. Every test file sits
// under exactly one folder line, and every line and group is well formed (catalog.mjs owns the rules). It reads only the
// catalog and the file list, needs no build and runs in seconds.
// Exit 0: no problem. 1: problems, each named with its catalog line or file. 2: the catalog or the file list cannot be
// read, or an argument was given.
// Run the tests: node --test scripts/test-catalog/*.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listTestFiles, parseCatalog, repositoryRoot, resolve, statIn } from './catalog.mjs';

export function main(argv, { cwd, stdout, stderr }) {
  if (argv.length) { stderr.write(`check:test-catalog takes no arguments: ${argv.join(' ')}\n`); return 2; }
  let root; let text; let files;
  try {
    root = repositoryRoot(cwd);
    text = readFileSync(join(root, 'TEST-CATALOG.md'), 'utf8');
    files = listTestFiles(root);
  } catch (error) {
    stderr.write(`check:test-catalog: cannot read its inputs: ${error.message}\n`);
    return 2;
  }
  const catalog = parseCatalog(text);
  const resolved = resolve(catalog.lines, files, statIn(root));
  const problems = [...catalog.problems, ...resolved.problems];
  if (problems.length) {
    for (const p of problems) stdout.write(p.line ? `TEST-CATALOG.md:${p.line}: ${p.message}\n` : `${p.message}\n`);
    stdout.write(`check:test-catalog: ${problems.length} problem(s)\n`);
    return 1;
  }
  stdout.write(`check:test-catalog: ${files.length} test files in ${catalog.groups.length} groups, ${catalog.lines.length} folder lines; OK\n`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2), { cwd: process.cwd(), stdout: process.stdout, stderr: process.stderr });
}
