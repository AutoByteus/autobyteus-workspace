// Read-only: the designed lessons rule on real folders. Prints counts, sizes and times, never content.
// node contract-probe.mjs <server dist> <memory dir> <own agent folder> <new scratch dir holding only models/>
import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const [dist, memory, own, scratch] = process.argv.slice(2);
const N = await import(path.join(dist, "memory-search/index/memory-text-normalizer.js"));
const { maskSecrets } = await import(path.join(dist, "memory-search/search/secret-masker.js"));
const { EmbeddingIndex } = await import(path.join(dist, "embeddings/embedding-index.js"));
const { EMBEDDING_MODEL_CATALOG } = await import(path.join(dist, "embeddings/catalog/embedding-model-catalog.js"));
const model = EMBEDDING_MODEL_CATALOG.find((m) => m.id.startsWith("granite"));
const E = new EmbeddingIndex({ rootDir: scratch, resolveModel: () => model });
const src = fs.readFileSync(new URL("./probe.mjs", import.meta.url), "utf8");
const Q = eval(src.match(/const Q = (\[[\s\S]*?\n\]);/)[1]), EXACT = eval(src.match(/const EXACT = (\[[\s\S]*?\n\]);/)[1]), UNRELATED = eval(src.match(/const UNRELATED = (\[.*?\]);/)[1]);
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() && e.name.endsWith(".md") ? [path.join(d, e.name)] : []) : [];
const sections = (memoryKind, root) => walk(root).flatMap((file) => { const out = []; let cur = null, fence = false, heading = null;
  fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => { if (/^\s*(```|~~~)/.test(line)) fence = !fence; const h = !fence && line.match(/^#{1,6}\s+(.*)$/);
    if (h) heading = h[1]; if (!cur || h || cur.text.length + line.length > 2000) { cur = { memory: memoryKind, file, id: `${path.relative(root, file)}#${i + 1}`, from: i + 1, heading, text: "" }; out.push(cur); }
    cur.text += line + "\n"; cur.to = i + 1; }); return out.filter((s) => s.text.replace(/^#.*$/gm, "").trim()); });
const name = (s) => path.basename(s.file, ".md").replace(/[-_]/g, " ");
export const lessons = async (agent, query, wait = 0) => {
  const t = performance.now(); const terms = N.queryTerms(query);
  const folders = [["own", path.join(memory, "semantic", agent), `semantic-memory/${agent}`], ["global", path.join(memory, "semantic-global"), "semantic-memory-global"]].map(([k, root, c]) => ({ c, list: sections(k, root) }));
  const all = folders.flatMap((f) => f.list); const db = new DatabaseSync(":memory:"); db.exec("CREATE VIRTUAL TABLE s USING fts5(name, body, tokenize='unicode61')");
  const ins = db.prepare("INSERT INTO s(rowid,name,body) VALUES(?,?,?)"); all.forEach((s, i) => ins.run(i + 1, N.toIndexText(name(s)), N.toIndexText(s.text)));
  const w = terms.length ? db.prepare("SELECT rowid r FROM s WHERE s MATCH ? ORDER BY bm25(s) LIMIT 50").all(N.toFtsQuery(terms)).map((x) => all[x.r - 1]) : []; db.close();
  const m = (await Promise.all(folders.map(async (f) => { const by = new Map(f.list.map((s) => [s.id, s]));
    const r = await E.search(f.c, f.list.map((s) => ({ id: s.id, text: `${name(s)}\n${s.text}` })), query, { waitForReadyMs: wait }); return r.matches.map((x) => ({ s: by.get(x.id), score: x.score })); }))).flat().sort((a, b) => b.score - a.score).map((x) => x.s);
  const seen = new Set(), out = []; for (let i = 0; out.length < 5 && (i < w.length || i < m.length); i++) for (const s of [w[i], m[i]]) if (s && !seen.has(s.file) && out.length < 5) { seen.add(s.file); out.push(s); }
  const results = out.map((s) => { const lines = s.text.split("\n").filter((l) => l.trim() && !/^#{1,6}\s/.test(l)); const at = Math.max(0, lines.findIndex((l) => terms.some((x) => N.containsTerm(l, x))));
    return { memory: s.memory, file: s.file, lines: `${s.from}-${s.to}`, heading: s.heading && maskSecrets(s.heading), snippet: lines.slice(at, at + 3).map((l) => maskSecrets(l).slice(0, 200)).join("\n") }; });
  return { results, ms: performance.now() - t, files: new Set(all.map((s) => s.file)).size, sections: all.length };
};
{ // nothing embedded yet: the scratch folder holds only the model
  const r = await lessons(own, "how to review a release"); const files = fs.readdirSync(path.join(memory, "semantic")).map((a) => walk(path.join(memory, "semantic", a)).length);
  console.log(`first search ever, nothing embedded: ${r.files} files, ${r.sections} sections, answered by words in ${r.ms.toFixed(0)} ms with ${r.results.length} results; embedding continues in the background`);
  console.log(`Markdown files per agent folder on this node: ${files.sort((a, b) => b - a).join(" ")}`); }
await lessons(own, "warm", 300000);
const base = (r) => path.basename(r.file, ".md");
for (const [label, set] of [["paraphrased", Q], ["exact", EXACT]]) { const at = [], size = [], ms = [];
  for (const [q, want] of set) { const r = await lessons(own, q); at.push(r.results.findIndex((x) => want.includes(base(x))) + 1); size.push(JSON.stringify(r.results).length); ms.push(r.ms); }
  console.log(`${label}: expected file within the first 1/3/5: ${[1, 3, 5].map((n) => at.filter((x) => x && x <= n).length).join("/")} of ${set.length}; group size ${Math.min(...size)}-${Math.max(...size)} characters; ${Math.min(...ms).toFixed(0)}-${Math.max(...ms).toFixed(0)} ms`); }
for (const q of UNRELATED) console.log(`unrelated "${q}": ${(await lessons(own, q)).results.length} results`);
const none = await lessons("no-such-agent", "how to review a release"); console.log(`agent without a folder: ${none.files} files (global only), ${none.results.length} results, all global: ${none.results.every((x) => x.memory === "global")}`);
process.exit(0);
