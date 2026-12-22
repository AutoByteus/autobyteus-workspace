// AR-001/AR-002: item ids by line; an edit near the top; partial readiness still returns meaning matches. Deterministic fake model.
import path from "node:path"; import { pathToFileURL } from "node:url";
const [D, scratch] = process.argv.slice(2); const { EmbeddingIndex } = await import(pathToFileURL(path.join(D, "embeddings/embedding-index.js")).href);
const { EMBEDDING_MODEL_CATALOG } = await import(pathToFileURL(path.join(D, "embeddings/catalog/embedding-model-catalog.js")).href);
let docs = 0; const vec = (t) => { const v = new Float32Array(4); v[0] = 1; return v; };
const runner = { start: async () => {}, stop: async () => {}, embed: async (k, ts) => { if (k === "document") { docs += ts.length; await new Promise((r) => setTimeout(r, 50)); } return ts.map(vec); } };
const files = { hasAllFiles: () => true, ensure: async () => scratch, remove: async () => {}, removeIfEmpty: async () => {}, diskUsage: async () => 0 };
const E = new EmbeddingIndex({ rootDir: scratch, files, resolveModel: () => EMBEDDING_MODEL_CATALOG[0], createRunner: () => runner });
const body = Array.from({ length: 40 }, (_, i) => `## H${i}\n\ntext ${i}\n`); 
const byLine = (parts) => { let line = 1; return parts.map((t) => { const id = `lessons.md#${line}`; line += t.split("\n").length - 1; return { id, text: t }; }); };
const byText = (parts) => parts.map((t) => ({ id: `lessons.md#${t.length}:${t}`, text: t }));
for (const [name, ids] of [["ids by file and line", byLine], ["ids by file and text", byText]]) {
  await E.search(name, ids(body), "q", { waitForReadyMs: 10000 }); const before = docs;
  const edited = ["## New\n\none more lesson\n", ...body]; const r = await E.search(name, ids(edited), "q");
  console.log(`${name}: first search after one section was added at the top: readiness ${JSON.stringify(r.readiness)}, meaning matches ${r.matches.length}`);
  await E.search(name, ids(edited), "q", { waitForReadyMs: 10000 }); console.log(`  sections embedded again: ${docs - before} of ${edited.length}`);
}
await E.shutdown(); process.exit(0);
