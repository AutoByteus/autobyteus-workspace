import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentSemanticMemory } from "../../../../src/agent-memory/services/agent-semantic-memory.js";
import { RunFolderDiscovery } from "../../../../src/agent-memory/services/run-folder-discovery.js";
import { SearchMemoryTool } from "../../../../src/agent-tools/memory/memory-native-tools.js";
import { parseSearchMemoryInput } from "../../../../src/agent-tools/memory/memory-tool-contract.js";
import { SEARCH_MEMORY_TOOL_MANIFEST } from "../../../../src/agent-tools/memory/memory-tool-manifest.js";
import { MemoryToolsMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/memory-tools-mcp-adapter-provider.js";
import { WorkJournalService } from "../../../../src/agent-work-journal/services/work-journal-service.js";
import type { MemorySearchResult, SemanticMemorySearchResult } from "../../../../src/memory-search/domain/memory-search-models.js";
import { MemorySearch, resetMemorySearchForTests } from "../../../../src/memory-search/memory-search.js";
import { createFakeEmbeddingIndex } from "../../../helpers/fake-embedding-model.js";
import { metadataStateOf, writeRun } from "../../../helpers/memory-search-fixtures.js";

const PAST_WORK: MemorySearchResult = {
  results: [{
    agent: "Codex", team: null, member: null, org: null, runId: "codex_45ce", workspace: "/w/mcps", firstDay: "2026-08-25", latestDay: "2026-08-27",
    source: "Codex · run codex_45ce · 2026-08-27 · work_journal_000004.md:812-860", subject: { kind: "AGENT", runId: "codex_45ce", agentDefinitionId: null },
    matches: [{ journalFile: "/m/agents/codex_45ce/work_journal/work_journal_000004.md", lineStart: 812, lineEnd: 860, day: "2026-08-27",
      snippet: "User: set up the DDNS updater", matchedBy: "text", matchedWords: ["ddns", "updater"], pointer: null },
    { journalFile: "/m/agents/codex_45ce/work_journal/work_journal_000001.md", lineStart: 4, lineEnd: 6, day: "2026-08-25",
      snippet: "User: home router", matchedBy: "meaning", matchedWords: [], pointer: "cardPart" }],
  }],
  coverage: null,
  wordsNotFound: ["porkbun"],
  note: "Not found in episodic memory: porkbun.",
};
const EPISODIC_GROUP = {
  results: [{
    agent: "Codex", runId: "codex_45ce", workspace: "/w/mcps", firstDay: "2026-08-25", latestDay: "2026-08-27",
    source: "Codex · run codex_45ce · 2026-08-27 · work_journal_000004.md:812-860",
    matches: [{ journalFile: "/m/agents/codex_45ce/work_journal/work_journal_000004.md", lines: "812-860", day: "2026-08-27",
      snippet: "User: set up the DDNS updater", matchedBy: "text", matchedWords: ["ddns", "updater"] },
    // A meaning match carries no words and no grade (UD-020).
    { journalFile: "/m/agents/codex_45ce/work_journal/work_journal_000001.md", lines: "4-6", day: "2026-08-25", snippet: "User: home router", matchedBy: "meaning" }],
  }],
  wordsNotFound: ["porkbun"],
  note: "Not found in episodic memory: porkbun.",
};

const EVERYONE = "Everyone (shared by all agents)";
const LESSONS: SemanticMemorySearchResult = {
  results: [
    { owner: "Writer (Content Team)", file: "/m/semantic/writer/vault.md", lineStart: 3, lineEnd: 9, heading: "Porkbun", snippet: "The Porkbun key is in the vault." },
    { owner: EVERYONE, file: "/m/semantic-global/dns.md", lineStart: 1, lineEnd: 1, heading: null, snippet: "Home DNS is at Porkbun." },
  ],
  coverage: null,
  note: null,
};
const SEMANTIC_GROUP = {
  results: [
    { owner: "Writer (Content Team)", file: "/m/semantic/writer/vault.md", lines: "3-9", heading: "Porkbun", snippet: "The Porkbun key is in the vault." },
    { owner: EVERYONE, file: "/m/semantic-global/dns.md", lines: "1-1", snippet: "Home DNS is at Porkbun." },
  ],
};

const RUN_DIR = "/m/agents/asking_run";

const native = async (args: Record<string, unknown>, runId: string, memoryDir: string | null = RUN_DIR) =>
  JSON.parse(await new SearchMemoryTool().execute({ agentId: runId, config: { memoryDir } }, args) as string);

const mcp = async (rawArguments: Record<string, unknown>) => {
  const [adapter] = new MemoryToolsMcpAdapterProvider().getAdapters();
  const session = { owner: { runId: "mcp_owner_run" }, executionContext: { memoryDir: "/m/agents/mcp_owner_run" } } as never;
  const { result } = await adapter!.execute({ session, rawArguments }) as { result: { structuredContent: unknown; isError?: boolean } };
  return result;
};

describe("search_memory", () => {
  let searchSemanticMemory: ReturnType<typeof vi.fn>;
  let searchEpisodicMemory: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    searchSemanticMemory = vi.fn(async () => LESSONS);
    searchEpisodicMemory = vi.fn(async () => PAST_WORK);
    resetMemorySearchForTests({ searchSemanticMemory, searchEpisodicMemory } as unknown as MemorySearch);
  });
  afterEach(() => {
    resetMemorySearchForTests();
    vi.restoreAllMocks();
  });

  it("accepts a non-blank query, a limit of 1–20 and a memory type, and nothing else", () => {
    expect(parseSearchMemoryInput({ query: "  ddns  " })).toEqual({ query: "ddns" });
    expect(parseSearchMemoryInput({ query: "ddns", limit: 20 })).toEqual({ query: "ddns", limit: 20 });
    expect(parseSearchMemoryInput({ query: "ddns", memory_type: "semantic" })).toEqual({ query: "ddns", memory_type: "semantic" });
    expect(parseSearchMemoryInput({ query: "ddns", memory_type: "episodic" })).toEqual({ query: "ddns", memory_type: "episodic" });
    for (const bad of [
      { query: " " }, { query: "x", limit: 0 }, { query: "x", limit: 21 }, { query: "x", limit: 2.5 }, { query: "x", since: "2026-01-01" }, null,
      { query: "x", memory_type: "both" }, { query: "x", memory_type: "Semantic" }, { query: "x", memory_type: "" },
      { query: "x", memory_type: null }, { query: "x", memory_type: undefined }, { query: "x", memoryType: "semantic" },
    ]) {
      expect(() => parseSearchMemoryInput(bad)).toThrow();
    }
  });

  it("searches both memories and answers in two groups, semantic first with each owner, episodic as before (AC-004, AC-005)", async () => {
    const output = await native({ query: "ddns", limit: 3 }, "asking_run");

    expect(output).toEqual({ semantic: SEMANTIC_GROUP, episodic: EPISODIC_GROUP });
    expect(Object.keys(output)).toEqual(["semantic", "episodic"]);
    // Both searches learn who asks and where its memory is, which decides what they may find (autobyteus-978).
    const asker = { runId: "asking_run", memoryDir: RUN_DIR };
    expect(searchSemanticMemory).toHaveBeenCalledWith("ddns", { asker });
    expect(searchEpisodicMemory).toHaveBeenCalledWith("ddns", { limit: 3, asker });
  });

  it("searches only the memory that memory_type names, and refuses any other value", async () => {
    expect(await native({ query: "ddns", memory_type: "semantic" }, "asking_run")).toEqual({ semantic: SEMANTIC_GROUP });
    expect(searchEpisodicMemory).not.toHaveBeenCalled();

    searchSemanticMemory.mockClear();
    expect(await native({ query: "ddns", memory_type: "episodic" }, "asking_run")).toEqual({ episodic: EPISODIC_GROUP });
    expect(searchSemanticMemory).not.toHaveBeenCalled();

    await expect(native({ query: "ddns", memory_type: "everything" }, "asking_run")).rejects.toThrow("MEMORY_TOOL_ARGUMENT_INVALID");
  });

  it("searches nothing for a run without a memory folder (autobyteus-978)", async () => {
    await expect(native({ query: "ddns" }, "asking_run", null)).rejects.toThrow("This run has no memory folder");
    expect(searchSemanticMemory).not.toHaveBeenCalled();
    expect(searchEpisodicMemory).not.toHaveBeenCalled();
  });

  it("keeps each group's note and coverage when it has nothing to show", async () => {
    searchSemanticMemory.mockResolvedValue({ results: [], coverage: null, note: "No documents match; try other words." });
    searchEpisodicMemory.mockResolvedValue({ results: [], coverage: "Memory search has not been set up.", wordsNotFound: [], note: null });

    expect(await native({ query: "ddns" }, "asking_run")).toEqual({
      semantic: { note: "No documents match; try other words." },
      episodic: { coverage: "Memory search has not been set up." },
    });
  });

  it("over MCP leaves the session owner's run out of past work, and answers argument errors as tool errors", async () => {
    const ok = await mcp({ query: "ddns" });
    expect(ok.structuredContent).toEqual({ semantic: SEMANTIC_GROUP, episodic: EPISODIC_GROUP });
    const asker = { runId: "mcp_owner_run", memoryDir: "/m/agents/mcp_owner_run" };
    expect(searchSemanticMemory).toHaveBeenCalledWith("ddns", { asker });
    expect(searchEpisodicMemory).toHaveBeenCalledWith("ddns", { limit: null, asker });

    for (const bad of [{ query: "" }, { query: "ddns", memory_type: "everything" }]) {
      const refused = await mcp(bad);
      expect(refused.isError).toBe(true);
      expect(refused.structuredContent).toMatchObject({ error: { code: "MEMORY_TOOL_ARGUMENT_INVALID" } });
    }
  });

  it("fails as a tool error when a search fails", async () => {
    searchEpisodicMemory.mockRejectedValue(new Error("the index is broken"));
    await expect(native({ query: "ddns" }, "asking_run")).rejects.toThrow('"code":"MEMORY_SEARCH_FAILED","message":"the index is broken"');
  });

  it("is one contract for both entry forms", () => {
    expect(SearchMemoryTool.getName()).toBe(SEARCH_MEMORY_TOOL_MANIFEST.name);
    expect(SearchMemoryTool.getDescription()).toBe(SEARCH_MEMORY_TOOL_MANIFEST.description);

    const description = SEARCH_MEMORY_TOOL_MANIFEST.description;
    // When to use it: before a job like an earlier one, and when the user refers to earlier work.
    expect(description).toMatch(/^Search memory before you start work like something done before/);
    expect(description).toMatch(/do you remember.*last time/);
    // Every agent's lessons, each with its owner, and a warning that another role's lesson may not apply (REQ-006).
    // Which memory is searched: the asking agent's own side of the application boundary (autobyteus-978).
    expect(description).toContain("It searches the memory you share: an application's agent finds its own application's, every other agent finds this node's without the applications'.");
    expect(description).toContain("semantic: rules, preferences, lessons and facts, from the semantic memory documents of every agent there and the ones everyone shares.");
    expect(description).toContain("Each result names its owner (the agent, with its team, or everyone)");
    expect(description).toContain("What another agent learned for its own role may not hold for yours.");
    expect(description).toContain("episodic: the Work Journals of the agent runs there, best run first.");
    expect(description).toContain("Before you start such work, open files from both groups");
    expect(description).toContain("Results are pointers, not facts: open the files at their lines");
    // R-12 and UD-022: one wording for a meaning match; which match to open first, without grades.
    expect(description).toContain("A match without matchedWords was found by meaning");
    expect(description).toContain("Open a run's first match (its newest)");
    expect(description).not.toMatch(/strong|weak|strength/i);

    const schema = SEARCH_MEMORY_TOOL_MANIFEST.parameterSchema.toJsonSchemaDict();
    expect(Object.keys(schema.properties as object)).toEqual(["query", "limit", "memory_type"]);
    expect((schema.properties as Record<string, { enum?: string[] }>).memory_type!.enum).toEqual(["semantic", "episodic"]);
    expect(schema.required).toEqual(["query"]);
  });
});

describe("search_memory over real documents and journals", () => {
  const KEY = "sk-abcdefghijklmnopqrstuvwxyz123456";
  let root: string, memoryDir: string;
  let fake: Awaited<ReturnType<typeof createFakeEmbeddingIndex>>;
  let memory: MemorySearch;

  const write = (file: string, content: string): string => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf-8");
    return file;
  };

  beforeEach(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "search-memory-tool-"));
    memoryDir = path.join(root, "memory");
    const appDataDir = path.join(root, "app-data");
    writeRun(memoryDir, "agents/writer_old", [
      { day: "2026-09-10", user: "Write the article about clinic onboarding", agent: `Wrote the article with 850 words, using ${KEY}.` },
    ]);
    fake = await createFakeEmbeddingIndex({ filesPresent: true, rootDir: path.join(appDataDir, "embeddings") });
    memory = new MemorySearch({
      appDataDir, memoryDir, journals: new WorkJournalService(), embeddings: () => fake.index, activeModelId: () => "fake-model-a", quietMs: 30,
      definitions: () => ({
        getAgentDefinitionById: async (id: string) => ({ writer: { id, name: "Article Writer" }, "release-engineer": { id, name: "Release Engineer" } })[id] ?? null,
        getAgentDefinitionsWithTeamLocal: async () => [],
      }) as never,
      discovery: new RunFolderDiscovery(memoryDir, {
        teamLocations: { listAgents: async () => [] }, orgLocations: { listAgents: async () => [] },
        agentCatalog: { listCatalogRows: async () => [] as never },
        agentMetadata: { readMetadataState: async () => metadataStateOf(null) },
      }),
    });
    memory.start();
    memory.startIndexing();
    await vi.waitFor(() => expect(memory.indexStatus().state).toBe("ready"), { timeout: 5_000 });
    resetMemorySearchForTests(memory);
  });
  afterEach(async () => {
    resetMemorySearchForTests();
    memory.shutdown();
    await fake.index.shutdown();
    fs.rmSync(root, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("returns every agent's lessons and the past work of one search, with secrets masked (AC-001, AC-002, AC-009)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    const style = write(path.join(semanticMemory.folderOf("writer"), "style.md"), `# Article style ${KEY}\n\nKeep every article under 900 words; key ${KEY}.\n`);
    const product = write(path.join(semanticMemory.globalFolder(), "product.md"), "# Product\n\nThe product helps clinics with an article library.\n");
    const release = write(path.join(semanticMemory.folderOf("release-engineer"), "notes.md"), "# Release notes\n\nEach release gets one article.\n");

    const output = await vi.waitFor(async () => {
      const answer = await native({ query: "article" }, "asking_run", path.join(memoryDir, "agents", "asking_run"));
      expect(answer.semantic.coverage).toBeUndefined();
      expect(answer.episodic.coverage).toBeUndefined();
      return answer;
    }, { timeout: 5_000 });

    expect(output.semantic.results).toHaveLength(3);
    expect(output.semantic.results).toEqual(expect.arrayContaining([
      { owner: "Article Writer", file: style, lines: "1-3", heading: "Article style [masked]", snippet: expect.stringContaining("[masked]") },
      { owner: EVERYONE, file: product, lines: "1-3", heading: "Product", snippet: "The product helps clinics with an article library." },
      { owner: "Release Engineer", file: release, lines: "1-3", heading: "Release notes", snippet: "Each release gets one article." },
    ]));
    expect(output.episodic.results.map((run: { runId: string }) => run.runId)).toEqual(["writer_old"]);
    expect(output.episodic.results[0].matches[0].snippet).toContain("article");
    expect(JSON.stringify(output)).not.toContain(KEY);
  });
});
