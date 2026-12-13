// AC-012 (autobyteus-823): every static import of every moved `.mjs` file resolves from its new place.
// usage: node --experimental-import-meta-resolve probes/resolve_mjs_imports.mjs <repo>
// For each moved `.mjs` (move-list.tsv and helper-moves.tsv targets) the TypeScript parser lists its static imports and
// re-exports and its dynamic `import('<literal>')`s; each specifier is resolved with `import.meta.resolve(specifier,
// <file URL>)`, Node's own ESM resolution from the file's new folder (relative paths and packages alike). A `file:`
// result must exist. An absolute path (`/_nuxt/...`) is imported by the page in the browser and is only listed. Prints a summary and every failure; exit 1 on a failure.
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(process.argv[2]);
const here = path.dirname(fileURLToPath(import.meta.url));
const ts = createRequire(path.join(repo, 'autobyteus-server-ts', 'package.json'))('typescript');
const targets = [];
for (const list of ['move-list.tsv', 'helper-moves.tsv']) {
  for (const line of readFileSync(path.join(here, '..', 'catalog', list), 'utf8').split('\n').slice(1)) {
    const to = line.split('\t')[1];
    if (to?.endsWith('.mjs')) targets.push(to);
  }
}

const specifiersOf = (file, text) => {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const found = [];
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      found.push(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
      && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      found.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
};

let files = 0, specifiers = 0, relative = 0, packages = 0, builtins = 0;
const browserPaths = [];
const failures = [];
for (const target of targets) {
  const abs = path.join(repo, target);
  const text = readFileSync(abs, 'utf8');
  files += 1;
  for (const specifier of specifiersOf(abs, text)) {
    specifiers += 1;
    // an absolute path is a URL the page loads in the browser (`/_nuxt/...` inside page.evaluate), not a module here
    if (specifier.startsWith('/')) { browserPaths.push(`${target}: ${specifier}`); continue; }
    try {
      const url = import.meta.resolve(specifier, pathToFileURL(abs).href);
      if (url.startsWith('node:')) { builtins += 1; continue; }
      if (specifier.startsWith('.')) relative += 1; else packages += 1;
      if (url.startsWith('file:') && !existsSync(fileURLToPath(url))) failures.push(`${target}: ${specifier} -> ${url} (missing)`);
    } catch (error) {
      failures.push(`${target}: ${specifier}: ${error.code ?? ''} ${error.message.split('\n')[0]}`);
    }
  }
}
console.log(`# resolve_mjs_imports.mjs; ${files} moved .mjs files; ${specifiers} static or literal dynamic imports `
  + `(${relative} relative, ${packages} packages, ${builtins} node builtins, ${browserPaths.length} browser paths not resolved here); `
  + `${failures.length} failure(s)`);
for (const browserPath of browserPaths) console.log('BROWSER PATH', browserPath);
for (const failure of failures) console.log('FAIL', failure);
process.exit(failures.length ? 1 : 0);
