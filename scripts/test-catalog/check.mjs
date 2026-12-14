// `pnpm check:test-catalog` (autobyteus-823): checks that TEST-CATALOG.md and the test files agree. Every test file sits
// under exactly one folder line, and every line and group is well formed (catalog.mjs owns the rules). Every browser
// case module is run by a probe: some probe imports it, and a module of a probe other than the phone probe declares the
// probe arguments that run it in one `// test-catalog-run: <arguments>` line. It reads only the catalog, the file list
// and the browser test files, needs no build and runs in seconds.
// Exit 0: no problem. 1: problems, each named with its catalog line or file. 2: the catalog or the file list cannot be
// read, or an argument was given.
// Run the tests: node --test scripts/test-catalog/*.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHONE_PROBE, listTestFiles, parseCatalog, repositoryRoot, resolve, runnersIn, statIn } from './catalog.mjs';

export function main(argv, { cwd, stdout, stderr }) {
  if (argv.length) { stderr.write(`check:test-catalog takes no arguments: ${argv.join(' ')}\n`); return 2; }
  let root; let text; let files; let runners;
  try {
    root = repositoryRoot(cwd);
    text = readFileSync(join(root, 'TEST-CATALOG.md'), 'utf8');
    files = listTestFiles(root);
    runners = runnersIn(root, files);
  } catch (error) {
    stderr.write(`check:test-catalog: cannot read its inputs: ${error.message}\n`);
    return 2;
  }
  const catalog = parseCatalog(text);
  const resolved = resolve(catalog.lines, files, statIn(root));
  const problems = [...catalog.problems, ...resolved.problems, ...caseModuleProblems(files, runners)];
  if (problems.length) {
    for (const p of problems) stdout.write(p.line ? `TEST-CATALOG.md:${p.line}: ${p.message}\n` : `${p.message}\n`);
    stdout.write(`check:test-catalog: ${problems.length} problem(s)\n`);
    return 1;
  }
  stdout.write(`check:test-catalog: ${files.length} test files in ${catalog.groups.length} groups, ${catalog.lines.length} folder lines; OK\n`);
  return 0;
}

/** A case module no probe imports, and a module of another probe than the phone's without exactly one run line. */
export function caseModuleProblems(files, runners) {
  const problems = [];
  for (const file of files.filter((f) => f.startsWith('autobyteus-web/tests/e2e/') && f.endsWith('-cases.mjs'))) {
    const probe = runners.probeOf(file);
    if (!probe) problems.push({ line: 0, message: `case module \`${file}\` is imported by no probe; no command runs it` });
    else if (probe !== PHONE_PROBE && runners.runArgsOf(file) === null) {
      problems.push({ line: 0, message: `case module \`${file}\` does not declare the arguments of \`${probe}\` that run it; give it one line \`// test-catalog-run: <arguments>\` (\`(none)\` when \`node ${probe}\` runs it)` });
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2), { cwd: process.cwd(), stdout: process.stdout, stderr: process.stderr });
}
