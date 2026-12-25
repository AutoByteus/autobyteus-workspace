// usage: node graph.mjs <checkout> <base> <head>: file imports (type-only marked) that differ, and new folder cycles
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import path from 'node:path'
const [root, base, head] = process.argv.slice(2)
const ts = createRequire(path.join(root, 'autobyteus-server-ts/package.json'))('typescript')
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 })
const SRC = 'autobyteus-server-ts/src/'
const graph = (rev) => {
  const files = git('ls-tree', '-r', '--name-only', rev, SRC).split('\n').filter((f) => /\.ts$/.test(f)); const set = new Set(files); const edges = new Map()
  const blob = execFileSync('git', ['-C', root, 'cat-file', '--batch'], { input: files.map((f) => `${rev}:${f}`).join('\n') + '\n', maxBuffer: 1 << 30 }); let at = 0
  for (const f of files) {
    const nl = blob.indexOf(10, at); const size = Number(blob.subarray(at, nl).toString().split(' ')[2]); const text = blob.subarray(nl + 1, nl + 1 + size).toString(); at = nl + 2 + size
    const sf = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, false)
    const add = (s, type) => { if (!s.startsWith('.')) return; const t = path.posix.join(path.posix.dirname(f), s).replace(/\.js$/, '.ts'); if (set.has(t)) edges.set(`${f.slice(SRC.length)} -> ${t.slice(SRC.length)}`, type) }
    const visit = (n) => {
      if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) add(n.moduleSpecifier.text, n.importClause?.isTypeOnly || n.isTypeOnly || (n.importClause && !n.importClause.name && n.importClause.namedBindings?.elements?.length && n.importClause.namedBindings.elements.every((e) => e.isTypeOnly)) ? 'type' : 'value')
      else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(n.arguments[0])) add(n.arguments[0].text, 'dynamic')
      else if (ts.isImportTypeNode(n)) add(n.argument.literal.text, 'type')
      ts.forEachChild(n, visit) }
    visit(sf) }
  return { files: files.length, edges } }
const mod = (f) => f.split('/')[0]
const pairs = (edges) => { const p = new Set(); for (const e of edges.keys()) { const [a, b] = e.split(' -> ').map(mod); if (a !== b) p.add(`${a} -> ${b}`) } return p }
const scc = (p) => { const adj = new Map(); for (const e of p) { const [a, b] = e.split(' -> '); (adj.get(a) ?? adj.set(a, new Set()).get(a)).add(b); adj.get(b) ?? adj.set(b, new Set()) }
  let i = 0; const idx = new Map(), low = new Map(), st = [], on = new Set(), out = []
  const go = (v) => { idx.set(v, i); low.set(v, i++); st.push(v); on.add(v); for (const w of adj.get(v)) { if (!idx.has(w)) { go(w); low.set(v, Math.min(low.get(v), low.get(w))) } else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w))) } if (low.get(v) === idx.get(v)) { const c = []; let w; do { w = st.pop(); on.delete(w); c.push(w) } while (w !== v); if (c.length > 1) out.push(c.sort()) } }
  for (const v of adj.keys()) if (!idx.has(v)) go(v); return out }
const b = graph(base), h = graph(head); console.log('files', b.files, h.files, 'edges', b.edges.size, h.edges.size)
for (const [e, t] of h.edges) if (!b.edges.has(e)) console.log('+', e, `(${t})`); for (const e of b.edges.keys()) if (!h.edges.has(e)) console.log('-', e)
const pb = pairs(b.edges), ph = pairs(h.edges); console.log('new module pairs:', [...ph].filter((e) => !pb.has(e)).join('; ') || 'none')
console.log('two-way pairs base/head:', [pb, ph].map((p) => [...p].filter((e) => { const [x, y] = e.split(' -> '); return x < y && p.has(`${y} -> ${x}`) }).length).join('/'))
console.log('largest cyclic group base/head:', [pb, ph].map((p) => scc(p).map((c) => c.length).join(',')).join(' / ')); console.log('desktop-control in a cycle:', scc(ph).some((c) => c.includes('desktop-control')))
