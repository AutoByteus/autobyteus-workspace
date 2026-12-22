// Read-only: how lessons should be matched (words, meaning, both). Prints file names and headings only.
// node probe.mjs <server dist> <memory dir> <agent folder name> <scratch dir holding models/>
import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const [dist, memory, agent, scratch] = process.argv.slice(2);
const N = await import(path.join(dist, "memory-search/index/memory-text-normalizer.js"));
const { EmbeddingIndex } = await import(path.join(dist, "embeddings/embedding-index.js"));
const { EMBEDDING_MODEL_CATALOG } = await import(path.join(dist, "embeddings/catalog/embedding-model-catalog.js"));
const Q = [ // written before any result was seen
  ["who has to approve the design before implementation starts", ["founder-rule-architecture-pass-is-design-approval", "founder-workflow-preferences"]],
  ["running tests while the machine is busy", ["founder-rule-machine-load", "founder-workflow-preferences"]],
  ["how to write down which version something ships in", ["founder-workflow-preferences"]],
  ["publishing a new release of the desktop app", ["founder-rule-release-decision-delegated", "real-device-poc-isolation-lessons", "founder-workflow-preferences"]],
  ["browser test keeps popping up password prompts on the Mac", ["macos-keychain-dialogs-from-test-browsers"]],
  ["updating the founder's containers to the newest release", ["upgrading-the-founders-docker-nodes"]],
  ["comparing speech recognition accuracy", ["measurement-lessons", "extensions-voice-network-storage-facts"]],
  ["what can a sandboxed Codex process write to", ["runtime-sandbox-facts"]],
  ["should the platform collect information for agents", ["founder-rule-agents-learn-by-themselves"]],
  ["defining the data model first", ["founder-rule-contract-first"]],
  ["how fast should the homepage load", ["web-performance-requirements-lessons"]],
  ["wording about personal data shown to users", ["privacy-text-lessons"]],
  ["two Claude accounts on one computer", ["runtime-account-isolation-facts"]],
  ["committing files when several agents work in the same folder", ["autobyteus-workspace-rules"]],
  ["how is the product name spelled", ["autobyteus-name"]],
  ["can I mention a competitor in the commit", ["founder-rule-no-other-products-in-committed-work"]],
  ["what licence do example apps use", ["founder-rule-demo-app-licence"]],
  ["how to interrupt an agent in the middle of its turn", ["stop-controls-facts"]],
  ["谁批准设计", ["founder-rule-architecture-pass-is-design-approval", "founder-workflow-preferences"]],
  ["Wie starte ich lange laufende Befehle", ["best-practice-long-running-commands"]],
];
const EXACT = [ // a name or ID the asker already knows; also written before any result of theirs was seen
  ["mock keychain", ["macos-keychain-dialogs-from-test-browsers"]], ["mirrored WSL networking", ["windows-desktop-diagnosis-facts"]],
  ["docs/design-cases.md", ["autobyteus-workspace-rules"]], ["autobyteus-890", ["upgrading-the-founders-docker-nodes"]],
  ["Grok Build ACP", ["grok-build-acp-facts"]], ["AGPL", ["founder-rule-demo-app-licence"]],
];
const UNRELATED = ["how do I bake sourdough bread", "football results of last weekend", "best hiking trails in Norway"];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() && e.name.endsWith(".md") ? [path.join(d, e.name)] : []);
const sections = (file) => { const out = []; let cur = null, fence = false;
  fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => { if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!cur || (!fence && /^#{1,6}\s/.test(line)) || cur.text.length + line.length > 2000) { cur = { file, from: i + 1, text: "" }; out.push(cur); }
    cur.text += line + "\n"; cur.to = i + 1; });
  return out.filter((s) => s.text.replace(/^#.*$/gm, "").trim()); };
const roots = [path.join(memory, "semantic", agent), path.join(memory, "semantic-global")];
let t = performance.now(); const items = roots.flatMap(walk).flatMap(sections);
const db = new DatabaseSync(":memory:"); db.exec("CREATE VIRTUAL TABLE s USING fts5(name, body, tokenize='unicode61')");
const ins = db.prepare("INSERT INTO s(rowid,name,body) VALUES(?,?,?)");
items.forEach((s, i) => ins.run(i + 1, N.toIndexText(path.basename(s.file, ".md").replace(/[-_]/g, " ")), N.toIndexText(s.text)));
console.log(`${items.length} sections of ${roots.flatMap(walk).length} files read and indexed in ${(performance.now() - t).toFixed(0)} ms`);
const words = (q) => { const f = N.toFtsQuery(N.queryTerms(q)); return f ? db.prepare("SELECT rowid r FROM s WHERE s MATCH ? ORDER BY bm25(s) LIMIT 50").all(f).map((x) => x.r - 1) : []; };
const model = EMBEDDING_MODEL_CATALOG.find((m) => m.id.startsWith("granite"));
const E = new EmbeddingIndex({ rootDir: scratch, resolveModel: () => model });
const docs = items.map((s, i) => ({ id: String(i), text: `${path.basename(s.file, ".md").replace(/[-_]/g, " ")}\n${s.text}` }));
const groups = roots.map((root, g) => ({ name: `lessons-${g}`, docs: docs.filter((d) => items[Number(d.id)].file.startsWith(root + path.sep)) }));
t = performance.now(); for (const g of groups) await E.search(g.name, g.docs, "warm", { waitForReadyMs: 300000 }); console.log(`first embedding of all sections: ${(performance.now() - t).toFixed(0)} ms`);
const ids = (l) => l.sort((a, b) => b.score - a.score).map((m) => Number(m.id));
const nearest = async (q) => ids((await Promise.all(groups.map((g) => E.nearest(g.name, q, { limit: 50 })))).flatMap((r) => r.matches));
const relevant = async (q) => ids((await Promise.all(groups.map((g) => E.search(g.name, g.docs, q, { limit: 50 })))).flatMap((r) => r.matches));
const base = (i) => path.basename(items[i].file, ".md");
const distinct = (l) => { const seen = new Set(); return l.filter((i) => !seen.has(items[i].file) && seen.add(items[i].file)); };
const mix = (a, b) => { const o = []; for (let i = 0; i < 50; i++) for (const x of [a[i], b[i]]) if (x !== undefined && !o.includes(x)) o.push(x); return distinct(o); };
const arms = async (q) => { const w = distinct(words(q)), n = distinct(await nearest(q)), r = distinct(await relevant(q));
  return { words: w, nearest: n, relevant: r, "words+nearest": mix(w, n), "nearest+words": mix(n, w), "relevant+words": mix(r, w) }; };
for (const [name, set] of [["paraphrased", Q], ["exact", EXACT]]) { const score = {};
  for (const [q, want] of set) for (const [k, l] of Object.entries(await arms(q))) (score[k] ??= []).push(l.findIndex((i) => want.includes(base(i))) + 1);
  console.log(`\n${name} (${set.length} questions): expected file within the first 1 / 3 / 5`);
  for (const [k, v] of Object.entries(score)) console.log(`  ${k.padEnd(15)} ${[1, 3, 5].map((n) => v.filter((x) => x && x <= n).length).join(" / ")}   places ${v.map((x) => x || "-").join(" ")}`); }
console.log("\nunrelated questions: files returned"); for (const q of UNRELATED) { const a = await arms(q); console.log(`  ${q}: ` + Object.entries(a).map(([k, v]) => `${k} ${v.length}`).join(", ")); }
t = performance.now(); for (const [q] of Q) await relevant(q); console.log(`\nsync + relevant per question once embedded: ${((performance.now() - t) / Q.length).toFixed(0)} ms`);
process.exit(0);
