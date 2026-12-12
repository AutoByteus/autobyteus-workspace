// AST module graph of autobyteus-server-ts/src: every import/export-from/dynamic import("…") of a relative path, type-only included.
// A module = the first path segment under src, and for `services` and `api` the first two (so `services/agent-streaming` is its own module).
const ts = require('/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/autobyteus-server-ts/node_modules/typescript');
const fs = require('fs'); const path = require('path');
const [, , srcRoot, granularity = 'depth1'] = process.argv;
const files = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.ts$/.test(e.name) && !/\.d\.ts$/.test(e.name)) files.push(p); } };
walk(srcRoot);
const moduleOf = (file) => { const rel = path.relative(srcRoot, file).split(path.sep); rel.pop();
  if (granularity === 'depth2') return rel.slice(0, 2).join('/') || '.';
  return (rel[0] === 'services' || rel[0] === 'api') && rel.length > 1 ? rel.slice(0, 2).join('/') : (rel[0] || '.'); };
const edges = new Map();
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const specs = [];
  const visit = (n) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) specs.push(n.moduleSpecifier.text);
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) specs.push(n.arguments[0].text);
    if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal)) specs.push(n.argument.literal.text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  for (const spec of specs) {
    if (!spec.startsWith('.')) continue;
    const target = path.resolve(path.dirname(file), spec.replace(/\.js$/, ''));
    const resolved = [target + '.ts', path.join(target, 'index.ts')].find((c) => fs.existsSync(c));
    if (!resolved) continue;
    const from = moduleOf(file), to = moduleOf(resolved);
    if (from === to) continue;
    const key = from + '\u0000' + to; (edges.get(key) ?? edges.set(key, new Set()).get(key)).add(path.relative(srcRoot, file) + ' -> ' + path.relative(srcRoot, resolved));
  }
}
const out = { files: files.length, edges: {} };
for (const [k, v] of edges) out.edges[k.replace('\u0000', ' -> ')] = [...v].sort();
console.log(JSON.stringify(out));
