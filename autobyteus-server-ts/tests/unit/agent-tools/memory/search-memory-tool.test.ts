import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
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

const LESSONS: SemanticMemorySearchResult = {
  results: [
    { scope: "own", file: "/m/semantic/writer/vault.md", lineStart: 3, lineEnd: 9, heading: "Porkbun", snippet: "The Porkbun key is in the vault." },
    { scope: "global", file: "/m/semantic-global/dns.md", lineStart: 1, lineEnd: 1, heading: null, snippet: "Home DNS is at Porkbun." },
  ],
  coverage: null,
  note: null,
};
const SEMANTIC_GROUP = {
  results: [
    { scope: "own", file: "/m/semantic/writer/vault.md", lines: "3-9", heading: "Porkbun", snippet: "The Porkbun key is in the vault." },
    { scope: "global", file: "/m/semantic-global/dns.md", lines: "1-1", snippet: "Home DNS is at Porkbun." },
  ],
};

/** The active runs the tool reads the asking agent from: run id → agent definition id. */
const activeRuns = (agentByRunId: Record<string, string>) => {
  const getActiveRun = vi.fn((runId: string) =>
    (agentByRunId[runId] ? { runId, config: { agentDefinitionId: agentByRunId[runId] } } : null));
  vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({ getActiveRun } as unknown as AgentRunManager);
  return getActiveRun;
};

const native = async (args: Record<string, unknown>, runId: string) =>
  JSON.parse(await new SearchMemoryTool().execute({ agentId: runId }, args) as string);

const mcp = async (rawArguments: Record<string, unknown>) => {
  const [adapter] = new MemoryToolsMcpAdapterProvider().getAdapters();
  const session = { owner: { runId: "mcp_owner_run" } } as never;
  const { result } = await adapter!.execute({ session, rawArguments }) as { result: { structuredContent: unknown; isError?: boolean } };
  return result;
};

describe("search_memory", () => {
  let searchSemanticMemory: ReturnType<typeof vi.fn>;
  let searchEpisodicMemory: ReturnType<typeof vi.fn>;
  let getActiveRun: ReturnType<typeof activeRuns>;

  beforeEach(() => {
    searchSemanticMemory = vi.fn(async () => LESSONS);
    searchEpisodicMemory = vi.fn(async () => PAST_WORK);
    resetMemorySearchForTests({ searchSemanticMemory, searchEpisodicMemory } as unknown as MemorySearch);
    getActiveRun = activeRuns({ asking_run: "writer", mcp_owner_run: "designer" });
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

  it("searches both memories and answers in two groups, semantic first, episodic as before (AC-004, AC-005)", async () => {
    const output = await native({ query: "ddns", limit: 3 }, "asking_run");

    expect(output).toEqual({ semantic: SEMANTIC_GROUP, episodic: EPISODIC_GROUP });
    expect(Object.keys(output)).toEqual(["semantic", "episodic"]);
    expect(searchSemanticMemory).toHaveBeenCalledWith("ddns", "writer");
    expect(searchEpisodicMemory).toHaveBeenCalledWith("ddns", { limit: 3, askingRunId: "asking_run" });
  });

  it("searches only the memory that memory_type names, and refuses any other value", async () => {
    expect(await native({ query: "ddns", memory_type: "semantic" }, "asking_run")).toEqual({ semantic: SEMANTIC_GROUP });
    expect(searchEpisodicMemory).not.toHaveBeenCalled();

    searchSemanticMemory.mockClear();
    getActiveRun.mockClear();
    expect(await native({ query: "ddns", memory_type: "episodic" }, "asking_run")).toEqual({ episodic: EPISODIC_GROUP });
    expect(searchSemanticMemory).not.toHaveBeenCalled();
    // Episodic memory is not one agent's: nothing asks who the agent is.
    expect(getActiveRun).not.toHaveBeenCalled();

    await expect(native({ query: "ddns", memory_type: "everything" }, "asking_run")).rejects.toThrow("MEMORY_TOOL_ARGUMENT_INVALID");
  });

  it("keeps each group's note and coverage when it has nothing to show", async () => {
    searchSemanticMemory.mockResolvedValue({ results: [], coverage: null, note: "No documents match; try other words." });
    searchEpisodicMemory.mockResolvedValue({ results: [], coverage: "Memory search has not been set up.", wordsNotFound: [], note: null });

    expect(await native({ query: "ddns" }, "asking_run")).toEqual({
      semantic: { note: "No documents match; try other words." },
      episodic: { coverage: "Memory search has not been set up." },
    });
  });

  it("over MCP searches for the session's owner, and answers argument errors as tool errors", async () => {
    const ok = await mcp({ query: "ddns" });
    expect(ok.structuredContent).toEqual({ semantic: SEMANTIC_GROUP, episodic: EPISODIC_GROUP });
    expect(searchSemanticMemory).toHaveBeenCalledWith("ddns", "designer");
    expect(searchEpisodicMemory).toHaveBeenCalledWith("ddns", { limit: null, askingRunId: "mcp_owner_run" });

    for (const bad of [{ query: "" }, { query: "ddns", memory_type: "everything" }]) {
      const refused = await mcp(bad);
      expect(refused.isError).toBe(true);
      expect(refused.structuredContent).toMatchObject({ error: { code: "MEMORY_TOOL_ARGUMENT_INVALID" } });
    }
  });

  it("fails as a tool error when the asking run is not active or a search fails", async () => {
    await expect(native({ query: "ddns" }, "gone_run")).rejects.toThrow("Agent run 'gone_run' is not active.");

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
    expect(description).toMatch(/semantic: what was learned.*your own and the global semantic memory/);
    expect(description).toMatch(/episodic: what happened, from the Work Journals/);
    expect(description).toContain("Results are pointers, not facts: before you start the work or answer, open the files at their lines");
    // R-12 and UD-022: one wording for a meaning match; which match to open first, without grades.
    expect(description).toContain("A match without matchedWords was found by meaning");
    expect(description).toContain("open a run's first match (its newest)");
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
    activeRuns({ asking_run: "writer" });
  });
  afterEach(async () => {
    resetMemorySearchForTests();
    memory.shutdown();
    await fake.index.shutdown();
    fs.rmSync(root, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("returns the learned documents and the past work of one search, with secrets masked (AC-001, AC-009)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    const style = write(path.join(semanticMemory.folderOf("writer"), "style.md"), `# Article style ${KEY}\n\nKeep every article under 900 words; key ${KEY}.\n`);
    const product = write(path.join(semanticMemory.globalFolder(), "product.md"), "# Product\n\nThe product helps clinics with an article library.\n");

    const output = await vi.waitFor(async () => {
      const answer = await native({ query: "article" }, "asking_run");
      expect(answer.semantic.coverage).toBeUndefined();
      expect(answer.episodic.coverage).toBeUndefined();
      return answer;
    }, { timeout: 5_000 });

    expect(output.semantic.results).toHaveLength(2);
    expect(output.semantic.results).toEqual(expect.arrayContaining([
      { scope: "own", file: style, lines: "1-3", heading: "Article style [masked]", snippet: expect.stringContaining("[masked]") },
      { scope: "global", file: product, lines: "1-3", heading: "Product", snippet: "The product helps clinics with an article library." },
    ]));
    expect(output.episodic.results.map((run: { runId: string }) => run.runId)).toEqual(["writer_old"]);
    expect(output.episodic.results[0].matches[0].snippet).toContain("article");
    expect(JSON.stringify(output)).not.toContain(KEY);
  });
});
