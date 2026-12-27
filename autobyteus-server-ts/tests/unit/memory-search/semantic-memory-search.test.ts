import fsPromises from "node:fs/promises";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentSemanticMemory } from "../../../src/agent-memory/services/agent-semantic-memory.js";
import { EmbeddingIndex } from "../../../src/embeddings/embedding-index.js";
import type { SemanticMemorySearchResult } from "../../../src/memory-search/domain/memory-search-models.js";
import { MemorySearch } from "../../../src/memory-search/memory-search.js";
import { createFakeEmbeddingIndex, fakeModel } from "../../helpers/fake-embedding-model.js";

const KEY = "sk-abcdefghijklmnopqrstuvwxyz123456";
const NOT_READY = "Documents were matched by words only: their meaning index is not ready yet.";
const NOT_AVAILABLE = "Documents were matched by words only: the embedding model is not available.";
const EVERYONE = "Everyone (shared by all agents)";
const NO_DOCUMENTS_MATCH = "No documents match; try other words.";
/** The agents' names; naming every kind of agent is proven in memory-owners.test.ts. */
const NAMES: Record<string, string> = { writer: "Article Writer", "release-engineer": "Release Engineer" };
const definitions = () => ({
  getAgentDefinitionById: async (id: string) => (NAMES[id] ? { id, name: NAMES[id] } : null),
  getAgentDefinitionsWithTeamLocal: async () => [],
}) as never;

const until = async (check: () => boolean | Promise<boolean>, ms = 5_000): Promise<void> => {
  for (const deadline = Date.now() + ms; Date.now() < deadline;) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("condition not reached");
};

describe("MemorySearch.searchSemanticMemory (every agent's semantic memory and the global one)", () => {
  let root: string, memoryDir: string, appDataDir: string, own: string, global: string, other: string;
  let fake: Awaited<ReturnType<typeof createFakeEmbeddingIndex>>;
  let embeddings: EmbeddingIndex;
  let memory: MemorySearch;

  const write = (folder: string, name: string, content: string): string => {
    const file = path.join(folder, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf-8");
    return file;
  };
  const search = (query: string) => memory.searchSemanticMemory(query, { asker: { runId: "asker", memoryDir: path.join(memoryDir, "agents", "asker") } });
  const names = (result: SemanticMemorySearchResult) => result.results.map((match) => path.basename(match.file));
  /** Searches until the meaning index covers every section. */
  const settled = async () => until(async () => (await search("anything")).coverage === null);
  const create = (index: EmbeddingIndex) => {
    memory?.shutdown();
    embeddings = index;
    memory = new MemorySearch({ appDataDir, memoryDir, embeddings: () => embeddings, activeModelId: () => "fake-model-a", definitions });
  };

  beforeEach(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "semantic-search-"));
    memoryDir = path.join(root, "memory");
    appDataDir = path.join(root, "app-data");
    const semantic = new AgentSemanticMemory({ memoryDir });
    own = semantic.folderOf("writer");
    global = semantic.globalFolder();
    other = semantic.folderOf("release-engineer");
    fake = await createFakeEmbeddingIndex({ filesPresent: true, rootDir: path.join(appDataDir, "embeddings") });
    create(fake.index);
  });
  afterEach(async () => {
    memory.shutdown();
    await fake.index.shutdown();
    fs.rmSync(root, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("returns the matching part of agents' and global documents: owner, path, lines, heading and snippet (AC-001)", async () => {
    const style = write(own, "style.md", "# Style\n\nUse plain sentences.\n\n## Length\n\nKeep every article short:\n\nunder 900 words.\n");
    const product = write(global, "product.md", "# Product\n\nThe product helps clinics with an article library.\n");
    const result = await search("article length");
    expect(result.results).toEqual(expect.arrayContaining([
      { owner: "Article Writer", file: style, lineStart: 5, lineEnd: 9, heading: "Length", snippet: "Keep every article short:\nunder 900 words." },
      { owner: EVERYONE, file: product, lineStart: 1, lineEnd: 3, heading: "Product", snippet: "The product helps clinics with an article library." },
    ]));
    expect(result.results).toHaveLength(2);
    expect(result.note).toBeNull();
  });

  it("starts a snippet at the first line holding a search word, three lines of 200 characters at most", async () => {
    write(own, "notes.md", `first line\nsecond line\nthe marmot ${"yak ".repeat(80)}\nfourth\nfifth\nsixth\n`);
    const [match] = (await search("marmot")).results;
    expect(match).toMatchObject({ heading: null, lineStart: 1, lineEnd: 6 });
    expect(match!.snippet).toBe(`${`the marmot ${"yak ".repeat(80)}`.slice(0, 200)}\nfourth\nfifth`);
  });

  it("finds a word that only another agent's document holds, and says whose it is (AC-002)", async () => {
    write(own, "vault.md", "# Vault\n\nThe porkbun account.\n");
    const plan = write(other, "release-plan.md", "# Plan\n\nThe quokka release needs a second check.\n");
    expect((await search("quokka")).results).toEqual([expect.objectContaining({ owner: "Release Engineer", file: plan })]);
  });

  it("keeps one meaning collection for every folder, each item named by its document inside the memory folder", async () => {
    // The same name and text in two agents' folders stay two documents, each with its owner.
    write(own, "rules.md", "# Rules\n\nThe wombat rule.\n");
    write(other, "rules.md", "# Rules\n\nThe wombat rule.\n");
    write(global, "deep/product.md", "# Product\n\nAn article library.\n");
    const found = vi.spyOn(embeddings, "search");
    expect((await search("wombat")).results.map((match) => match.owner).sort()).toEqual(["Article Writer", "Release Engineer"]);
    expect(found.mock.calls.map((call) => call[0])).toEqual(["semantic-memory"]);
    expect(found.mock.calls[0]![1].map((item) => item.id.replace(/#[0-9a-f]{64}$/, "")).sort()).toEqual([
      "semantic-global/deep/product.md", "semantic/release-engineer/rules.md", "semantic/writer/rules.md",
    ]);
  });

  it("reads only Markdown inside the semantic folders and follows no link, a linked agent folder included (QR-001)", async () => {
    const outside = path.join(root, "outside");
    write(outside, "secret-plan.md", "# Plan\n\nThe quokka release is private.\n");
    write(memoryDir, "agents/writer_run/work_journal/work_journal_000001.md", "# Turn\n\nThe quokka journal.\n");
    write(memoryDir, "semantic/stray.md", "# Stray\n\nA quokka file in no agent's folder.\n");
    write(own, "tool.sh", "echo zanzibar\n");
    write(own, "deep/inner/kept.md", "# Kept\n\nThe wombat rule.\n");
    fs.symlinkSync(outside, path.join(own, "linked-folder"));
    fs.symlinkSync(path.join(outside, "secret-plan.md"), path.join(own, "linked-file.md"));
    fs.symlinkSync(outside, path.join(memoryDir, "semantic", "linked-agent"));
    const readdir = vi.spyOn(fsPromises, "readdir");
    const readFile = vi.spyOn(fsPromises, "readFile");
    expect((await search("quokka")).results).toEqual([]);
    expect((await search("zanzibar")).results).toEqual([]);
    expect(names(await search("wombat"))).toEqual(["kept.md"]);
    const opened = [...readdir.mock.calls, ...readFile.mock.calls].map((call) => String(call[0]));
    const allowed = [path.join(memoryDir, "semantic"), global, path.join(appDataDir, path.sep)];
    expect(opened.length).toBeGreaterThan(0);
    expect(opened.filter((entry) => !allowed.some((folder) => entry === folder || entry.startsWith(folder)))).toEqual([]);
  });

  it("lists each document once, five at most, over all folders (AC-003)", async () => {
    write(own, "three.md", "# Numbat\n\nA numbat note.\n\n## More\n\nAnother numbat note.\n\n## Again\n\nA third numbat note.\n");
    for (let i = 0; i < 6; i++) write([own, other, global][i % 3]!, `doc${i}.md`, "# Numbat\n\nA numbat note.\n");
    const found = names(await search("numbat"));
    expect(found).toHaveLength(5);
    expect(new Set(found).size).toBe(5);
  });

  it("finds a document by its file name, and Chinese by two-character phrases", async () => {
    write(own, "axolotl-care.md", "# Care\n\nFresh water every week.\n");
    write(global, "rabbit.md", "# 规则\n\n兔子和乌龟的游戏很好。\n");
    expect(names(await search("axolotl"))).toEqual(["axolotl-care.md"]);
    expect(names(await search("兔子"))).toEqual(["rabbit.md"]);
  });

  it("cuts at headings outside code fences, and leaves a part with only a heading out", async () => {
    write(own, "guide.md", [
      "Before any heading: heron.", "", "# Capybara", "", "## Commands ##", "", "```sh", "# not a heading: ibex", "```", "", "## Later", "",
    ].join("\n"));
    expect((await search("heron")).results[0]).toMatchObject({ heading: null, lineStart: 1, lineEnd: 1 });
    expect((await search("ibex")).results[0]).toMatchObject({ heading: "Commands", lineStart: 5, lineEnd: 9, snippet: "# not a heading: ibex\n```" });
    expect((await search("capybara")).results).toEqual([]);
    expect((await search("later")).results).toEqual([]);
  });

  it("cuts a part longer than 2,000 characters into several, so that every line is searched", async () => {
    const filler = Array.from({ length: 60 }, (_, i) => `line ${i} ${"z".repeat(40)}`).join("\n");
    write(own, "long.md", `# Long\n\n${filler}\nthe okapi is here\n`);
    const [match] = (await search("okapi")).results;
    expect(match).toMatchObject({ heading: "Long", lineEnd: 63, snippet: "the okapi is here" });
    expect(match!.lineStart).toBeGreaterThan(3);
  });

  it("masks a key in a heading and in the text, also in a line cut into parts (AC-009)", async () => {
    write(own, "keys.md", `# Login ${KEY}\n\nThe marmot key ${KEY}\n`);
    // The key crosses the 2,000-character cut, and the word searched for stands in the second piece.
    write(global, "one-line.md", `${"a".repeat(1_985)} ${KEY} the ocelot\n`);
    const [marmot] = (await search("marmot")).results;
    expect(marmot).toMatchObject({ heading: "Login [masked]", snippet: "The marmot key [masked]" });
    const [ocelot] = (await search("ocelot")).results;
    expect(ocelot).toMatchObject({ lineStart: 1, lineEnd: 1 });
    expect(JSON.stringify([marmot, ocelot])).not.toMatch(/sk-/);
  });

  it("finds a document written a moment ago, and drops a removed document or folder, its vectors too", async () => {
    expect((await search("wombat")).results).toEqual([]);
    const file = write(own, "new.md", "# Wombat\n\nThe wombat rule was written just now.\n");
    expect(names(await search("wombat"))).toEqual(["new.md"]);
    fs.rmSync(file);
    expect((await search("wombat")).results).toEqual([]);

    write(other, "plan.md", "# Plan\n\nThe quokka release.\n");
    await settled();
    fs.rmSync(other, { recursive: true });
    expect((await search("quokka")).results).toEqual([]);
    const found = vi.spyOn(embeddings, "search");
    await search("quokka");
    expect(found.mock.calls[0]![1].filter((item) => item.id.startsWith("semantic/release-engineer/"))).toEqual([]);
  });

  it("answers with a note when there is no semantic document, and creates no folder (AC-008)", async () => {
    expect(await search("article")).toEqual({ results: [], coverage: null, note: NO_DOCUMENTS_MATCH });
    expect(fs.existsSync(path.join(memoryDir, "semantic"))).toBe(false);
    expect(fs.existsSync(global)).toBe(false);
    write(global, "product.md", "# Product\n\nAn article library.\n");
    expect(names(await search("article"))).toEqual(["product.md"]);
    expect(fs.existsSync(path.join(memoryDir, "semantic"))).toBe(false);
  });

  it("without the model on disk matches by words, says so, and starts no download (REQ-007, AC-008)", async () => {
    await fake.index.shutdown();
    fake = await createFakeEmbeddingIndex({ filesPresent: false, rootDir: path.join(appDataDir, "no-model") });
    create(fake.index);
    write(own, "style.md", "# Style\n\nUse plain sentences.\n");
    const result = await search("plain");
    expect(names(result)).toEqual(["style.md"]);
    expect(result.coverage).toBe(NOT_AVAILABLE);
    expect(fake.downloads).toEqual([]);
    expect(fake.runners).toEqual([]);
  });

  it("says the model is not available when it is on disk and fails to load", async () => {
    const broken = new EmbeddingIndex({
      rootDir: path.join(appDataDir, "broken"), resolveModel: () => fakeModel(), files: fake.files,
      createRunner: () => ({ start: async () => { throw new Error("broken model"); }, embed: async () => [], stop: async () => {} }),
    });
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    create(broken);
    write(own, "style.md", "# Style\n\nUse plain sentences.\n");
    expect((await search("plain")).coverage).toBe(NOT_READY);
    await until(() => !broken.activeModelOnDisk());
    const result = await search("plain");
    expect(names(result)).toEqual(["style.md"]);
    expect(result.coverage).toBe(NOT_AVAILABLE);
    await broken.shutdown();
  });

  it("matches by meaning without a shared word; words and meaning alternate, words first", async () => {
    write(other, "builds.md", "# Builds\n\nThe container on arm64 needs care.\n");
    write(own, "other.md", "# Other\n\nA zebra note.\n");
    expect((await search("docker raspberry zebra")).coverage).toBe(NOT_READY);
    await settled();
    const result = await search("docker raspberry zebra");
    expect(names(result)).toEqual(["other.md", "builds.md"]);
    expect(result).toMatchObject({ coverage: null, note: null });
  });

  it("says how much the meaning index covers while some sections are still being embedded", async () => {
    write(global, "product.md", "# Product\n\nAn article library.\n");
    await settled();
    fake.runner().holdDocuments();
    // The global section has its vector; the two sections of the new document have none yet.
    write(own, "style.md", "# Style\n\nUse plain sentences.\n\n## Length\n\nUnder 900 words.\n");
    expect((await search("plain")).coverage)
      .toBe("The meaning index covers 1 of 3 document sections; the others were matched by words only.");
    fake.runner().release();
    await settled();
  });

  it("keeps a section's vector while the document changes around it: only the changed section is embedded again", async () => {
    const topics = ["cats", "bridges", "bread", "music", "rivers"];
    const manual = (top: string) => `# Manual\n\nIntro.\n${top}${topics.map((topic) => `\n## About ${topic}\n\nWhat we know about ${topic}.\n`).join("")}`;
    write(own, "manual.md", manual(""));
    await settled();
    const embedded = fake.runner().documents.length;
    write(own, "manual.md", manual("\n## New at the top\n\nA rule about kites.\n"));
    await settled();
    expect(fake.runner().documents.slice(embedded)).toEqual(["manual\n## New at the top\n\nA rule about kites."]);
  });

  it("counts two equal sections of one document as one item, which points to the first", async () => {
    write(own, "twins.md", "# Twin\n\nThe same words.\n\n# Twin\n\nThe same words.\n");
    await settled();
    expect(fake.runner().documents).toEqual(["twins\n# Twin\n\nThe same words."]);
    expect((await search("same words")).results).toMatchObject([{ lineStart: 1, lineEnd: 3 }]);
  });

  it("refuses a blank query", async () => {
    await expect(search("  ")).rejects.toThrow("Search text is required.");
  });
});
