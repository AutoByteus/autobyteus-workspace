import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RunFolderDiscovery } from "../../../src/agent-memory/services/run-folder-discovery.js";
import { WorkJournalService } from "../../../src/agent-work-journal/services/work-journal-service.js";
import { toFtsPhrase, toFtsQuery, queryTerms } from "../../../src/memory-search/index/memory-text-normalizer.js";
import { MemorySearch, type MemorySearchAsker } from "../../../src/memory-search/memory-search.js";
import { MemorySearchStore } from "../../../src/memory-search/store/memory-search-store.js";
import { createFakeEmbeddingIndex } from "../../helpers/fake-embedding-model.js";
import { metadataStateOf, writeRun } from "../../helpers/memory-search-fixtures.js";

/**
 * A run searches the memory of the home its folder is in (autobyteus-978 REQ-004, AC-005, AC-006, AC-007): the
 * platform's runs never find an application's, and an application's runs find only their own application's.
 */
const until = async (check: () => boolean | Promise<boolean>, ms = 5_000): Promise<void> => {
  for (const deadline = Date.now() + ms; Date.now() < deadline;) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("condition not reached");
};

describe("memory search scoped to the asking run's memory home", () => {
  let dataDir: string;
  let memoryDir: string;
  let fake: Awaited<ReturnType<typeof createFakeEmbeddingIndex>>;
  let memory: MemorySearch;
  const appMemory = (app: string) => path.join(dataDir, "applications", app, "memory");
  const asker = (home: string): MemorySearchAsker => ({ runId: "asker", memoryDir: path.join(home, "agents", "asker") });
  const runIds = (result: { results: readonly { runId: string }[] }) => result.results.map((run) => run.runId).sort();
  const note = (home: string, folder: string, name: string, content: string): string => {
    const file = path.join(home, folder, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  };

  beforeEach(async () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "memory-search-homes-"));
    memoryDir = path.join(dataDir, "memory");
    writeRun(memoryDir, "agents/platform_run", [{ day: "2026-09-01", user: "Set up the lighthouse DDNS updater", agent: "The docker image is built." }]);
    writeRun(appMemory("app-a"), "agents/a_run", [{ day: "2026-09-02", user: "Set up the beacon DDNS updater", agent: "The docker image is built." }]);
    writeRun(appMemory("app-b"), "agents/b_run", [{ day: "2026-09-03", user: "Set up the foghorn DDNS updater", agent: "The docker image is built." }]);
    // A member folder no execution tree explains: the index knows it only by its folder.
    writeRun(appMemory("app-b"), "agent_teams/old_team/writer", [{ day: "2026-09-04", user: "Draft the harbour newsletter", agent: "Drafted." }]);
    fake = await createFakeEmbeddingIndex({ filesPresent: true, rootDir: path.join(dataDir, "embeddings") });
    const discovery = new RunFolderDiscovery(memoryDir, {
      teamLocations: { listAgents: async () => [] }, orgLocations: { listAgents: async () => [] },
      agentCatalog: { listCatalogRows: async () => [] },
      agentMetadata: { readMetadataState: async () => metadataStateOf(null) },
    });
    memory = new MemorySearch({ appDataDir: dataDir, memoryDir, journals: new WorkJournalService(), embeddings: () => fake.index,
      activeModelId: () => "fake-model-a", discovery, quietMs: 30 });
    memory.start();
    memory.startIndexing();
    await until(() => memory.indexStatus().state === "ready");
    await until(async () => (await fake.index.nearest("memory-journal-cards", "x", { limit: 1 })).readiness.state === "ready");
  });

  afterEach(async () => {
    memory.shutdown();
    await fake.index.shutdown();
    fs.rmSync(dataDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("finds by words only the runs of the asking run's home, both ways and between two applications (AC-005, AC-006)", async () => {
    expect(runIds(await memory.searchEpisodicMemory("DDNS updater", { asker: asker(memoryDir) }))).toEqual(["platform_run"]);
    expect(runIds(await memory.searchEpisodicMemory("DDNS updater", { asker: asker(appMemory("app-a")) }))).toEqual(["a_run"]);
    expect(runIds(await memory.searchEpisodicMemory("DDNS updater", { asker: asker(appMemory("app-b")) }))).toEqual(["b_run"]);
    // Without an asking run (the Memory page's probe), every home is searched.
    expect(runIds(await memory.searchEpisodicMemory("DDNS updater"))).toEqual(["a_run", "b_run", "platform_run"]);
  });

  it("names a word another home holds as not found: absence is a fact of the searched home only", async () => {
    const platform = await memory.searchEpisodicMemory("updater beacon", { asker: asker(memoryDir) });
    expect(platform).toMatchObject({ wordsNotFound: ["beacon"], note: "Not found in episodic memory: beacon." });
    const appA = await memory.searchEpisodicMemory("updater lighthouse foghorn", { asker: asker(appMemory("app-a")) });
    expect(appA.wordsNotFound).toEqual(["lighthouse", "foghorn"]);
    expect((await memory.searchEpisodicMemory("updater beacon", { asker: asker(appMemory("app-a")) })).wordsNotFound).toEqual([]);
  });

  it("finds by meaning only the runs of the asking run's home", async () => {
    // Words no journal holds; the meaning index matches them to "docker image".
    for (const [home, run] of [[memoryDir, "platform_run"], [appMemory("app-a"), "a_run"]] as const) {
      const result = await memory.searchEpisodicMemory("container raspberry", { asker: asker(home) });
      expect(runIds(result)).toEqual([run]);
      expect(result.results[0]!.matches.map((match) => match.matchedBy)).toEqual(["meaning"]);
    }
  });

  it("points into the application's own folder and names the run's key there (AC-005)", async () => {
    const [run] = (await memory.searchEpisodicMemory("beacon", { asker: asker(appMemory("app-a")) })).results;
    expect(run!.matches[0]!.journalFile).toBe(path.join(appMemory("app-a"), "agents", "a_run", "work_journal", "work_journal_active.md"));
    expect(run!.subject).toMatchObject({ kind: "AGENT", runId: "a_run" });

    const [folderRun] = (await memory.searchEpisodicMemory("harbour newsletter", { asker: asker(appMemory("app-b")) })).results;
    expect(folderRun!.subject).toEqual({ kind: "RUN_FOLDER", runKey: "applications/app-b/agent_teams/old_team/writer" });
    expect(memory.runFolderMemoryDir("applications/app-b/agent_teams/old_team/writer"))
      .toBe(path.join(appMemory("app-b"), "agent_teams", "old_team", "writer"));
  });

  it("searches only the knowledge of the asking run's home (AC-005, AC-006)", async () => {
    const platform = note(memoryDir, "semantic-global", "style.md", "# Article length\n\nKeep every article under 900 words.\n");
    const appA = note(appMemory("app-a"), "semantic-global", "style.md", "# Article length\n\nKeep every article under 500 words.\n");
    const appAOwn = note(appMemory("app-a"), "semantic/writer", "length.md", "# Article length\n\nShort articles.\n");
    const appB = note(appMemory("app-b"), "semantic-global", "style.md", "# Article length\n\nKeep every article under 100 words.\n");
    const files = async (home: string) => {
      await until(async () => (await memory.searchSemanticMemory("article length", { asker: asker(home) })).coverage === null);
      return (await memory.searchSemanticMemory("article length", { asker: asker(home) })).results.map((match) => match.file).sort();
    };

    expect(await files(memoryDir)).toEqual([platform]);
    expect(await files(appMemory("app-a"))).toEqual([appAOwn, appA].sort());
    expect(await files(appMemory("app-b"))).toEqual([appB]);
  });

  it("refuses to search for a run whose folder is in no memory home, rather than searching everything", async () => {
    const outside = asker(path.join(dataDir, "elsewhere"));
    const message = "This run's memory folder is in no memory home, so memory cannot be searched for it.";
    await expect(memory.searchEpisodicMemory("DDNS", { asker: outside })).rejects.toThrow(message);
    await expect(memory.searchSemanticMemory("DDNS", { asker: outside })).rejects.toThrow(message);
  });
});

describe("the scope is applied before the candidate limits (AC-007)", () => {
  let dir: string;
  let store: MemorySearchStore;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "memory-search-scope-"));
    store = new MemorySearchStore(path.join(dir, "memory-search.sqlite"));
  });
  afterEach(() => {
    store.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const index = (runKey: string, text: string) => {
    store.upsertRun({ runKey, runId: runKey.split("/").at(-1)!, memoryDir: `/m/${runKey}`, agentName: "Codex", teamName: null, memberName: null,
      orgName: null, workspace: null, runtimeKind: null, subject: { kind: "RUN_FOLDER", runKey } });
    store.replaceJournalFile({ runKey, journalFile: "work_journal_active.md", contentSha256: "s", card: { text, parts: [] },
      chunks: [{ lineStart: 1, lineEnd: 2, day: "2026-09-01", text }] });
  };

  it("returns an application's text match although better ones of the platform fill the limit", () => {
    for (let at = 0; at < 5; at += 1) index(`agents/platform_${at}`, "ddns ddns ddns");
    index("applications/app-a/agents/a_run", "a long note that mentions ddns once among many other words about the garden and the weather");
    const query = toFtsQuery(queryTerms("ddns"));

    expect(store.textCandidates(query, 3, { kind: "all" }).map((hit) => hit.runKey)).not.toContain("applications/app-a/agents/a_run");
    expect(store.textCandidates(query, 3, { kind: "application", runKeyPrefix: "applications/app-a/" }).map((hit) => hit.runKey))
      .toEqual(["applications/app-a/agents/a_run"]);
    expect(store.textCandidates(query, 3, { kind: "platform" }).map((hit) => hit.runKey)).not.toContain("applications/app-a/agents/a_run");
    expect(store.hasChunk(toFtsPhrase("garden"), { kind: "platform" })).toBe(false);
    expect(store.hasChunk(toFtsPhrase("garden"), { kind: "application", runKeyPrefix: "applications/app-a/" })).toBe(true);
    expect(store.hasChunk(toFtsPhrase("garden"), { kind: "application", runKeyPrefix: "applications/app/" })).toBe(false);
  });

  it("asks the meaning index for the nearest cards among those kept, not among all", async () => {
    const fake = await createFakeEmbeddingIndex({ filesPresent: true, rootDir: path.join(dir, "embeddings") });
    try {
      const items = [{ id: "platform-1", text: "docker image" }, { id: "platform-2", text: "container image" }, { id: "app-1", text: "the price of a docker licence" }];
      await until(() => fake.index.sync("cards", items).state === "ready");

      expect((await fake.index.nearest("cards", "docker image", { limit: 2 })).matches.map((match) => match.id)).not.toContain("app-1");
      expect((await fake.index.nearest("cards", "docker image", { limit: 2, keep: (id) => id.startsWith("app-") })).matches.map((match) => match.id))
        .toEqual(["app-1"]);
    } finally {
      await fake.index.shutdown();
    }
  });
});
