// The whole data contract, walked on synthetic data: the product's real journal index, search, embedding, masking and
// result rule (built server), plus a prototype of the new semantic half and of the tool's input. node walk.mjs <server dir> <scratch dir with models/>
import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite"; import { createHash } from "node:crypto"; import { pathToFileURL } from "node:url";
const [server, scratch] = process.argv.slice(2); const load = (p) => import(pathToFileURL(path.join(server, "dist", p)).href);
const N = await load("memory-search/index/memory-text-normalizer.js"), { maskSecrets } = await load("memory-search/search/secret-masker.js");
const { EmbeddingIndex } = await load("embeddings/embedding-index.js"), { EMBEDDING_MODEL_CATALOG } = await load("embeddings/catalog/embedding-model-catalog.js");
const { MemorySearch } = await load("memory-search/memory-search.js"), { WorkJournalService } = await load("agent-work-journal/services/work-journal-service.js");
const { RunFolderDiscovery } = await load("agent-memory/services/run-folder-discovery.js"), { AgentSemanticMemory } = await load("agent-memory/services/agent-semantic-memory.js");
const { toSearchMemoryToolResult } = await load("agent-tools/memory/memory-tool-manifest.js");
const { toToolResultJson } = await import(pathToFileURL(path.join(server, "node_modules/autobyteus-ts/dist/tools/tool-result-json.js")).href);
const memoryDir = path.join(scratch, "memory"), model = EMBEDDING_MODEL_CATALOG.find((m) => m.id.startsWith("granite"));
const KEY = "sk-abcdefghijklmnopqrstuvwxyz123456"; let seq = 0;
const run = (rel, day, turns) => { const d = path.join(memoryDir, rel); fs.mkdirSync(d, { recursive: true }); const base = Date.parse(`${day}T14:20:00Z`) / 1000;
  fs.writeFileSync(path.join(d, "raw_traces_active.jsonl"), turns.map(([t, content], i) => JSON.stringify({ id: `mr_${++seq}`, seq, ts: base + i * 60, turn_id: `t${seq}`, trace_type: t, content }) + "\n").join("")); };
run("agents/writer_old", "2026-10-02", [["user", "Write the article about the scheduling engine. Too much text: keep it under 900 words."], ["assistant", `Cut the article draft to 870 words. The key was ${KEY}.`]]);
run("agents/release_old", "2026-10-05", [["user", "Publish the installer"], ["assistant", "The installer is published."]]);
run("agents/writer_now", "2026-11-01", [["user", "Write the article about the reminder engine"], ["assistant", "Searching for the earlier article."]]);
const memoryOf = new AgentSemanticMemory({ memoryDir }); const doc = (folder, name, text) => { fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(path.join(folder, name), text); };
const own = memoryOf.folderOf("article-writer"), other = memoryOf.folderOf("release-engineer");
doc(own, "style.md", `# Style\n\nUse plain sentences.\n\n## Length\n\nKeep every article short: under 900 words.\nkey ${KEY}\n`); doc(own, "vault.md", "# Porkbun\n\nThe porkbun account belongs to the founder.\n");
doc(own, "tool.sh", "echo zanzibar"); doc(memoryOf.globalFolder(), "product.md", "# Product\n\nThe product helps small clinics with an article library.\n"); doc(other, "secret-plan.md", "# Plan\n\nThe quokka release is private.\n");
const E = new EmbeddingIndex({ rootDir: scratch, resolveModel: () => model }), noModel = new EmbeddingIndex({ rootDir: path.join(scratch, "empty"), resolveModel: () => model });
const names = { writer_old: "Article Writer", release_old: "Release Engineer", writer_now: "Article Writer" };
const discovery = new RunFolderDiscovery(memoryDir, { teamLocations: { listAgents: async () => [] }, orgLocations: { listAgents: async () => [] },
  agentCatalog: { listCatalogRows: async () => Object.entries(names).map(([runId, agentName]) => ({ runId, agentName })) }, agentMetadata: { readMetadataState: async () => ({ kind: "missing" }) } });
const memory = new MemorySearch({ appDataDir: scratch, memoryDir, journals: new WorkJournalService(), embeddings: () => E, activeModelId: () => model.id, discovery, quietMs: 30 });
// --- prototype of the new half
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() && e.name.endsWith(".md") ? [path.join(d, e.name)] : []) : [];
const sections = (scope, root) => walk(root).flatMap((file) => { const out = []; let cur = null, fence = false, heading = null; fs.readFileSync(file, "utf8").split("\n").forEach((l, i) => { if (/^\s*(```|~~~)/.test(l)) fence = !fence;
  const h = !fence && l.match(/^#{1,6}\s+(.*)$/); if (h) heading = h[1]; if (!cur || h || cur.text.length + l.length > 2000) out.push(cur = { scope, file, rel: path.relative(root, file), from: i + 1, heading, text: "" }); cur.text += l + "\n"; if (l.trim()) cur.to = i + 1; });
  return out.filter((s) => s.text.replace(/^#.*$/gm, "").trim()); });
const textOf = (s) => `${name(s)}\n${s.text}`, idOf = (s) => `${s.rel}#${createHash("sha256").update(textOf(s)).digest("hex")}`; // equal sections of one file share one item: the first
const COLLECTION = (root) => root === memoryOf.globalFolder() ? "semantic-memory-global" : `semantic-memory/${path.basename(root)}`;
const name = (s) => path.basename(s.file, ".md").replace(/[-_]/g, " "); const opened = [];
const semantic = async (agent, query, index = E) => { const terms = N.queryTerms(query), folders = [["own", memoryOf.folderOf(agent)], ["global", memoryOf.globalFolder()]].map(([k, root]) => { opened.push(root); return { root, list: sections(k, root) }; });
  const all = folders.flatMap((f) => f.list), db = new DatabaseSync(":memory:"); db.exec("CREATE VIRTUAL TABLE s USING fts5(name, body, tokenize='unicode61')"); const ins = db.prepare("INSERT INTO s(rowid,name,body) VALUES(?,?,?)"); all.forEach((s, i) => ins.run(i + 1, N.toIndexText(name(s)), N.toIndexText(s.text)));
  const w = terms.length ? db.prepare("SELECT rowid r FROM s WHERE s MATCH ? ORDER BY bm25(s) LIMIT 50").all(N.toFtsQuery(terms)).map((x) => all[x.r - 1]) : []; db.close(); let coverage = null, m = [];
  const byId = folders.map((f) => { const m = new Map(); for (const x of f.list) if (!m.has(idOf(x))) m.set(idOf(x), x); return m; }), total = byId.reduce((n, m) => n + m.size, 0); let covered = 0, available = index.activeModelOnDisk();
  if (available) { const rs = await Promise.all(folders.map((f, i) => index.search(COLLECTION(f.root), [...byId[i]].map(([id, x]) => ({ id, text: textOf(x) })), query)));
    rs.forEach(({ readiness: r }, i) => { if (r.state === "ready") covered += byId[i].size; else if (r.state === "unavailable") available = false; else if (r.phase === "indexing") covered += r.done; });
    m = rs.flatMap((r, i) => r.matches.map((x) => ({ s: byId[i].get(x.id), score: x.score }))).sort((a, b) => b.score - a.score).map((x) => x.s); }
  if (total && covered < total) coverage = covered ? `The meaning index covers ${covered} of ${total} document sections; the others were matched by words only.`
    : `Documents were matched by words only: ${available ? "their meaning index is still being built" : "the embedding model is not available"}.`;
  const seen = new Set(), out = []; for (let i = 0; i < Math.max(w.length, m.length); i++) for (const s of [w[i], m[i]]) if (s && !seen.has(s.file) && out.length < 5) { seen.add(s.file); out.push(s); }
  return { results: out.map((s) => { const ls = s.text.split("\n").filter((l) => l.trim() && !/^#/.test(l)), at = Math.max(0, ls.findIndex((l) => terms.some((t) => N.containsTerm(l, t)))); return { scope: s.scope, file: s.file, lines: `${s.from}-${s.to}`, heading: s.heading && maskSecrets(s.heading), snippet: ls.slice(at, at + 3).map((l) => maskSecrets(l).slice(0, 200)).join("\n") }; }), coverage, note: out.length ? null : "No documents match; try other words." }; };
const ACTIVE = { writer_now: "article-writer", newcomer: "brand-new-agent" }; let journalSearches = 0;
const call = async (runId, a, index) => { if (Object.keys(a).some((k) => !["query", "limit", "memory_type"].includes(k)) || !a.query?.trim() || ("memory_type" in a && !["semantic", "episodic"].includes(a.memory_type))) return { error: { code: "MEMORY_TOOL_ARGUMENT_INVALID" } };
  const [s, e] = await Promise.all([a.memory_type === "episodic" ? null : semantic(ACTIVE[runId], a.query, index), a.memory_type === "semantic" ? null : (journalSearches++, memory.search(a.query, { limit: a.limit ?? null, askingRunId: runId }).then(toSearchMemoryToolResult))]);
  return JSON.parse(toToolResultJson({ semantic: s, episodic: e })); };
// --- the walk
let bad = 0; const ok = (what, pass, shown) => { if (!pass) bad++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass && !shown ? "" : "\n     " + JSON.stringify(shown)}`); }; const files = (r) => (r.semantic?.results ?? []).map((x) => path.basename(x.file));
let r = await call("writer_now", { query: "article length" }); ok("journal index never built: said, and documents are found", /not built/.test(r.episodic.coverage) && files(r).includes("style.md"), r.episodic);
ok("documents' meaning index not ready yet: said", /still being built/.test(r.semantic.coverage ?? ""));
memory.startIndexing(); for (let i = 0; i < 600 && !(memory.indexStatus().state === "ready" && (await E.nearest("memory-journal-cards", "x", { limit: 1 })).readiness.state === "ready"); i++) await new Promise((f) => setTimeout(f, 100));
for (let i = 0; i < 300 && (await call("writer_now", { query: "article" })).semantic.coverage; i++) await new Promise((f) => setTimeout(f, 100));
r = await call("writer_now", { query: "article length" }); ok("both groups, semantic first", Object.keys(r).join() === "semantic,episodic" && files(r).includes("style.md") && files(r).includes("product.md") && r.episodic.results[0].runId === "writer_old");
console.log(JSON.stringify(r, null, 1).split(scratch).join("…"));
ok("own and global are told apart", r.semantic.results.find((x) => x.file.endsWith("style.md")).scope === "own" && r.semantic.results.find((x) => x.file.endsWith("product.md")).scope === "global");
ok("the episodic group is exactly today's result", JSON.stringify(r.episodic) === toToolResultJson(toSearchMemoryToolResult(await memory.search("article length", { askingRunId: "writer_now" }))));
ok("the asking run is left out", !r.episodic.results.some((x) => x.runId === "writer_now"));
ok("every path and line range opens the shown text", [...r.semantic.results.map((x) => [x.file, x.lines, x.snippet]), ...r.episodic.results.flatMap((x) => x.matches.map((m) => [m.journalFile, m.lines, m.snippet]))].every(([f, l, s]) => { const [a, b] = l.split("-").map(Number); return maskSecrets(fs.readFileSync(f, "utf8").split("\n").slice(a - 1, b).join("\n")).includes(s.split("\n")[0].slice(0, 60)); }));
ok("a key is masked in both groups", !JSON.stringify(await call("writer_now", { query: "article key words" })).includes(KEY));
const before = journalSearches; r = await call("writer_now", { query: "article length", memory_type: "semantic" }); ok("memory_type: semantic, journals not searched", !r.episodic && r.semantic && journalSearches === before);
opened.length = 0; r = await call("writer_now", { query: "article length", memory_type: "episodic" }); ok("memory_type: episodic, documents not read", !r.semantic && r.episodic && !opened.length);
for (const a of [{ query: "x", memory_type: "both" }, { query: "x", memory_type: null }, { query: " " }, { query: "x", since: "2026" }]) ok(`refused: ${JSON.stringify(a)}`, (await call("writer_now", a)).error);
r = await call("writer_now", { query: "porkbun" }); ok("a word only a document holds", files(r)[0] === "vault.md" && r.episodic.wordsNotFound[0] === "porkbun", r.episodic);
opened.length = 0; r = await call("writer_now", { query: "quokka", memory_type: "semantic" }); ok("a word only another agent's document holds: nothing, its folder never opened", !r.semantic.results && !opened.includes(other), r);
r = await call("newcomer", { query: "article" }); ok("an agent without a folder still gets global documents and past work", files(r).join() === "product.md" && r.episodic.results.length > 0);
r = await call("writer_now", { query: "how long may a text be", memory_type: "semantic" }); ok("found by meaning, without a shared word", files(r).includes("style.md"), files(r));
r = await call("writer_now", { query: "article length", memory_type: "semantic" }, noModel); ok("no model on disk: by words, said, nothing downloaded", files(r)[0] === "style.md" && /not available/.test(r.semantic.coverage) && !fs.existsSync(path.join(scratch, "empty", "models")));
doc(own, "new.md", "# Wombat\n\nThe wombat rule was written just now.\n"); r = await call("writer_now", { query: "wombat", memory_type: "semantic" }); ok("a document written a moment ago is found", files(r)[0] === "new.md");
for (let i = 0; i < 7; i++) doc(own, `n${i}.md`, "# Numbat\n\nA numbat note.\n\n## More\n\nAnother numbat note.\n"); r = await call("writer_now", { query: "numbat", memory_type: "semantic" }); ok("at most 5 documents, each once", files(r).length === 5 && new Set(files(r)).size === 5);
const settled = async (agent) => { for (let i = 0; i < 600 && (await call(agent, { query: "article", memory_type: "semantic" })).semantic.coverage; i++) await new Promise((f) => setTimeout(f, 50)); };
const editor = memoryOf.folderOf("editor"); ACTIVE.editor_run = "editor"; const TOPICS = ["cats", "bridges", "bread", "music", "rivers", "winter", "engines", "paint", "chess", "gardens"]; const manual = (top) => `# Manual\n\nIntro.\n${top}` + TOPICS.map((t) => `\n## About ${t}\n\nWhat we know about ${t} and how it is made.\n`).join("");
await settled("writer_now"); doc(editor, "manual.md", manual("")); r = await call("editor_run", { query: "how loaves are baked", memory_type: "semantic" });
ok("own folder new, global folder ready: the share is said, not 'by words only'", /^The meaning index covers \d+ of \d+ document sections/.test(r.semantic.coverage), r.semantic.coverage);
await settled("editor_run"); const embedded = async () => { const x = await E.search(COLLECTION(editor), [...new Map(sections("own", editor).map((x) => [idOf(x), x]))].map(([id, x]) => ({ id, text: textOf(x) })), "x"); return x.readiness; };
doc(editor, "manual.md", manual("\n## New at the top\n\nA rule about kites.\n")); let e = await embedded(); ok("a section added at the top: only it is embedded again", e.phase === "indexing" && e.total - e.done === 1, e);
r = await call("editor_run", { query: "how loaves are baked", memory_type: "semantic" }); const hit = r.semantic.results?.[0]; ok("the unchanged sections are still found by meaning, at their new lines", hit?.heading === "About bread" && fs.readFileSync(hit.file, "utf8").split("\n")[Number(hit.lines.split("-")[0]) - 1] === "## About bread", { coverage: r.semantic.coverage ?? null, first: hit && [hit.heading, hit.lines] });
doc(editor, "manual.md", manual("\n## Twin\n\nThe same words.\n\n## Twin\n\nThe same words.\n")); await settled("editor_run"); r = await call("editor_run", { query: "same words twin", memory_type: "semantic" }); ok("two equal sections in one file: one item, the document once, coverage complete", r.semantic.results.filter((x) => x.file.endsWith("manual.md")).length === 1 && !r.semantic.coverage, r.semantic.results[0].lines);
doc(editor, "keys.md", `# Key ${KEY}\n\nThe marmot login.\n`); r = await call("editor_run", { query: "marmot", memory_type: "semantic" }); ok("a key in a heading is masked", r.semantic.results[0].heading === "Key [masked]");
doc(editor, "empty.md", "# Capybara\n\n## Later\n"); r = await call("editor_run", { query: "capybara", memory_type: "semantic" }); ok("a section with only a heading is not a result", !files(r).includes("empty.md"));
doc(editor, "axolotl-care.md", "# Care\n\nFresh water every week.\n"); r = await call("editor_run", { query: "axolotl", memory_type: "semantic" }); ok("a document is found by its file name", files(r)[0] === "axolotl-care.md");
fs.mkdirSync(path.join(scratch, "broken")); fs.symlinkSync(path.join(scratch, "models"), path.join(scratch, "broken", "models")); const broken = new EmbeddingIndex({ rootDir: path.join(scratch, "broken"), resolveModel: () => model, createRunner: () => ({ start: async () => { throw new Error("broken model"); }, stop: async () => {} }) });
await call("editor_run", { query: "marmot", memory_type: "semantic" }, broken); for (let i = 0; i < 100 && broken.activeModelOnDisk(); i++) await new Promise((f) => setTimeout(f, 50)); r = await call("editor_run", { query: "marmot", memory_type: "semantic" }, broken); ok("model on disk that fails to load: by words, said truthfully", files(r)[0] === "keys.md" && /the embedding model is not available/.test(r.semantic.coverage), r.semantic.coverage);
console.log(bad ? `${bad} FAILED` : "all passed"); process.exit(bad ? 1 : 0);
