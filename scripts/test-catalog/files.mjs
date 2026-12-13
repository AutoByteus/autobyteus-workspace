// `pnpm test-catalog:files <group>...` (autobyteus-823): prints the exact test files of the named groups of
// TEST-CATALOG.md, each under its layer key (catalog.mjs layerOf); TESTING.md "Test layers" gives each key's command.
// Output: per group a `## <group>: <title> (<n> files)` heading, then per layer key `<key> (<n>)` and its files, sorted.
// A catalog the check refuses still lists what it can, with a warning on stderr to run `pnpm check:test-catalog`.
// Exit 0: listed. 1: no group named, an unknown group id (each named) or a catalog that cannot be parsed. 2: the catalog
// or the file list cannot be read.
// Run the tests: node --test scripts/test-catalog/*.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layerOf, listTestFiles, packageJsonIn, parseCatalog, repositoryRoot, resolve, statIn } from './catalog.mjs';

export function main(argv, { cwd, stdout, stderr }) {
  let root; let text; let files;
  try {
    root = repositoryRoot(cwd);
    text = readFileSync(join(root, 'TEST-CATALOG.md'), 'utf8');
    files = listTestFiles(root);
  } catch (error) {
    stderr.write(`test-catalog:files: cannot read its inputs: ${error.message}\n`);
    return 2;
  }
  const catalog = parseCatalog(text);
  if (catalog.problems.length) {
    for (const p of catalog.problems) stderr.write(`TEST-CATALOG.md:${p.line}: ${p.message}\n`);
    stderr.write('test-catalog:files: the catalog cannot be parsed; fix it and run pnpm check:test-catalog\n');
    return 1;
  }
  const ids = [...new Set(argv)];
  if (!ids.length) { stderr.write('usage: pnpm test-catalog:files <group>... (the group ids of TEST-CATALOG.md)\n'); return 1; }
  const known = new Map(catalog.groups.map((g) => [g.id, g]));
  const unknown = ids.filter((id) => !known.has(id));
  if (unknown.length) { stderr.write(`test-catalog:files: unknown group id(s): ${unknown.join(', ')}\n`); return 1; }
  const { lineOf, problems } = resolve(catalog.lines, files, statIn(root));
  if (problems.length) stderr.write(`test-catalog:files: warning: the catalog check finds ${problems.length} problem(s); run pnpm check:test-catalog\n`);
  const hasPackageJson = packageJsonIn(root);
  for (const id of ids) {
    const mine = files.filter((f) => lineOf.get(f)?.group === id);
    const byLayer = new Map();
    for (const f of mine) {
      const key = layerOf(f, hasPackageJson);
      byLayer.set(key, [...(byLayer.get(key) ?? []), f]);
    }
    stdout.write(`## ${id}: ${known.get(id).title} (${mine.length} files)\n`);
    for (const key of [...byLayer.keys()].sort()) {
      stdout.write(`${key} (${byLayer.get(key).length})\n`);
      for (const f of byLayer.get(key)) stdout.write(`  ${f}\n`);
    }
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2), { cwd: process.cwd(), stdout: process.stdout, stderr: process.stderr });
}
