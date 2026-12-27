import path from "node:path";
import { AgentDefinitionService } from "../agent-definition/services/agent-definition-service.js";
import { AgentSemanticMemory } from "../agent-memory/services/agent-semantic-memory.js";
import { RunFolderDiscovery } from "../agent-memory/services/run-folder-discovery.js";
import { memoryHomesOf, type MemoryHome, type MemoryHomes } from "../agent-memory/store/memory-homes.js";
import { getWorkJournalService, type WorkJournalService } from "../agent-work-journal/services/work-journal-service.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { resolveActiveEmbeddingModel } from "../embeddings/catalog/embedding-model-setting.js";
import { getEmbeddingIndex, type EmbeddingIndex } from "../embeddings/embedding-index.js";
import type { MemoryIndexStatus, MemorySearchResult, SearchScope, SemanticMemorySearchResult } from "./domain/memory-search-models.js";
import { MemoryIndexPipeline } from "./pipeline/memory-index-pipeline.js";
import { MemorySearchService, type MemorySearchOutcome } from "./search/memory-search-service.js";
import { MemoryOwners } from "./semantic/memory-owners.js";
import { SemanticMemorySearch } from "./semantic/semantic-memory-search.js";
import { MEMORY_SEARCH_MAX_LIMIT, resolveMemorySearchDefaultLimit } from "./settings/memory-search-settings.js";
import { MemorySearchStore } from "./store/memory-search-store.js";

export const MEMORY_INDEX_NOT_BUILT = "Memory index not built yet: ask the user to start it on the Memory page.";
const NO_MATCHES = "No matches; try other words.";
const wordList = (words: readonly string[]): string => words.join(", ");

export type MemorySearchDependencies = Readonly<{
  appDataDir: string;
  memoryDir: string;
  journals?: WorkJournalService;
  embeddings?: () => EmbeddingIndex;
  /** The definitions that name the owners of semantic memory, read at a search. */
  definitions?: () => Pick<AgentDefinitionService, "getAgentDefinitionById" | "getAgentDefinitionsWithTeamLocal">;
  activeModelId?: () => string;
  discovery?: RunFolderDiscovery;
  quietMs?: number;
}>;

/** The run that asks: it searches the memory of the home its folder is in, and its own journals are left out. */
export type MemorySearchAsker = Readonly<{ runId: string | null; memoryDir: string }>;

/** A search of episodic memory: optionally how many runs, and which run asks. Without one, every home is searched. */
export type MemorySearchOptions = Readonly<{ limit?: number | null; asker?: MemorySearchAsker | null }>;

/**
 * The memory-search subsystem's one public boundary (tools, GraphQL, startup): the search of episodic memory (past
 * work, in the Work Journals) and of semantic memory (the documents agents wrote), the journal index's status and
 * its indexing commands. One index covers every memory home; an asking run's search is scoped to its own. For past work it resolves the default-limit setting, turns the tiers' states into the
 * coverage note, names the words no journal holds once the text index is complete, asks the pipeline for the meaning
 * sync when nothing synced the cards since the start, and owns the process lifetime. Searching past work only reads
 * the indexes.
 */
export class MemorySearch {
  private readonly store: MemorySearchStore;
  private readonly pipeline: MemoryIndexPipeline;
  private readonly searchService: MemorySearchService;
  private readonly semanticSearch: SemanticMemorySearch;
  private readonly homes: MemoryHomes;

  constructor(deps: MemorySearchDependencies) {
    this.homes = memoryHomesOf(deps.memoryDir);
    const journals = deps.journals ?? getWorkJournalService();
    const embeddings = deps.embeddings ?? getEmbeddingIndex;
    this.store = new MemorySearchStore(path.join(deps.appDataDir, "memory-search", "memory-search.sqlite"));
    this.pipeline = new MemoryIndexPipeline({
      store: this.store, journals, embeddings,
      discovery: deps.discovery ?? new RunFolderDiscovery(deps.memoryDir),
      activeModelId: deps.activeModelId ?? (() => resolveActiveEmbeddingModel().id),
      quietMs: deps.quietMs,
    });
    this.searchService = new MemorySearchService({ store: this.store, journals, embeddings });
    const folders = new AgentSemanticMemory({ memoryDir: deps.memoryDir });
    const owners = new MemoryOwners(folders, deps.definitions ?? (() => AgentDefinitionService.getInstance()));
    this.semanticSearch = new SemanticMemorySearch({ folders, owners, embeddings });
  }

  /** Server start (step 9): follow journal changes; catch up when the index was built before. Loads no model. */
  start(): void {
    this.pipeline.start();
  }

  /**
   * What has been learned: the matching parts of every agent's semantic memory, and of the global one, in the asking
   * run's memory home.
   */
  async searchSemanticMemory(query: string, options: { asker: MemorySearchAsker }): Promise<SemanticMemorySearchResult> {
    if (!query.trim()) throw new Error("Search text is required.");
    return this.semanticSearch.search(query, this.homeOf(options.asker));
  }

  async searchEpisodicMemory(query: string, options: MemorySearchOptions = {}): Promise<MemorySearchResult> {
    if (!query.trim()) throw new Error("Search text is required.");
    const limit = Math.min(MEMORY_SEARCH_MAX_LIMIT, Math.max(1, Math.floor(options.limit ?? resolveMemorySearchDefaultLimit())));
    const scope = options.asker ? this.scopeOf(options.asker) : ({ kind: "all" } as const);
    const status = this.pipeline.status();
    if (!status.textIndexHasContent) {
      return { results: [], coverage: status.state === "building" ? this.buildingCoverage(status) ?? MEMORY_INDEX_NOT_BUILT : MEMORY_INDEX_NOT_BUILT, wordsNotFound: [], note: null };
    }
    const outcome = await this.searchService.search(query, { limit, askingRunId: options.asker?.runId ?? null, scope });
    // Only when the Meaning step would embed: with another model or no model files it would skip (CR-002).
    if (outcome.meaning.collection === "notSynced" && this.pipeline.isBuilt() && !this.pipeline.isRunning() && this.pipeline.canSyncMeaning()) {
      void this.pipeline.request({ kind: "meaningSync" }).catch(() => undefined);
    }
    const coverage = this.coverage(status, outcome);
    // Absence is a fact only when the text index covers every journal file (SR-006); a queued live update does
    // not hold it back (R-13: lines from the last turn are indexed within the live debounce).
    const textComplete = status.steps.find((step) => step.step === "textIndex")?.state === "done";
    const wordsNotFound = textComplete ? outcome.wordsNotFound : [];
    return { results: outcome.results, coverage, wordsNotFound, note: this.note(outcome.results.length, outcome.terms, wordsNotFound) };
  }

  /** An asking run's memory home. A folder in no home is an error, never a search of everything. */
  private homeOf(asker: MemorySearchAsker): MemoryHome {
    const home = this.homes.ofPath(asker.memoryDir);
    if (!home) throw new Error("This run's memory folder is in no memory home, so memory cannot be searched for it.");
    return home;
  }

  private scopeOf(asker: MemorySearchAsker): SearchScope {
    const home = this.homeOf(asker);
    return home.applicationFolderName === null ? { kind: "platform" } : { kind: "application", runKeyPrefix: home.runKeyPrefix };
  }

  /** The note (SR-006), in this order: no matches; none of the search words found; some not found; else none. */
  private note(results: number, terms: readonly string[], wordsNotFound: readonly string[]): string | null {
    if (!results) return NO_MATCHES;
    if (wordsNotFound.length && wordsNotFound.length === terms.length) return `None of these words appear in episodic memory: ${wordList(wordsNotFound)}.`;
    if (wordsNotFound.length) return `Not found in episodic memory: ${wordList(wordsNotFound)}.`;
    return null;
  }

  indexStatus(): MemoryIndexStatus {
    return this.pipeline.status();
  }

  /**
   * The memory folder of a run the index knows only by its folder (`RUN_FOLDER`); null for any other key, and for
   * a key that does not resolve inside a memory home.
   */
  runFolderMemoryDir(runKey: string): string | null {
    const run = this.store.listRuns().find((entry) => entry.run.subject.kind === "RUN_FOLDER" && entry.run.runKey === runKey)?.run;
    return run ? this.homes.dirOfRunKey(run.runKey) : null;
  }

  /** Index now / Try again: a pass that resumes (finished work is skipped by fingerprints). Ignored while one runs. */
  startIndexing(): boolean {
    if (this.pipeline.isRunning()) return false;
    void this.pipeline.request({ kind: "full" }).catch(() => undefined);
    return true;
  }

  /** Drops the index, then a full pass. Ignored while a pass runs. */
  rebuild(): boolean {
    if (this.pipeline.isRunning()) return false;
    void this.pipeline.request({ kind: "rebuild" }).catch(() => undefined);
    return true;
  }

  shutdown(): void {
    this.pipeline.dispose();
    this.store.close();
  }

  private buildingCoverage(status: MemoryIndexStatus): string | null {
    const text = status.steps.find((step) => step.step === "textIndex");
    return text && text.state !== "done" && text.total ? `Indexing in progress: the text index covers ${text.done} of ${text.total} journal files.` : null;
  }

  private coverage(status: MemoryIndexStatus, outcome: MemorySearchOutcome): string | null {
    const notes: string[] = [];
    if (status.state === "building") notes.push(this.buildingCoverage(status) ?? "Indexing in progress.");
    const { collection, readiness } = outcome.meaning;
    if (status.state === "modelChanged") {
      notes.push(`The meaning index was built with ${status.meaningIndexModelId}; results are by words only until the user rebuilds the index on the Memory page.`);
    } else if (status.meaningNote) {
      notes.push(`${status.meaningNote} Results are by words only.`);
    } else if (collection === "notSynced" || (readiness.state === "preparing" && readiness.phase !== "indexing")) {
      notes.push("The meaning index is loading: these results are by words only.");
    } else if (readiness.state === "unavailable") {
      notes.push(`Meaning search is unavailable (${readiness.reason}): results are by words only.`);
    } else if (readiness.state === "preparing") {
      // The build's embedding is progress; a live update's few cards are upkeep and say nothing.
      const meaning = status.steps.find((step) => step.step === "meaningIndex");
      if (meaning?.total && meaning.done < meaning.total) notes.push(`The meaning index covers ${meaning.done} of ${meaning.total} journal files.`);
      else if (!meaning?.total) notes.push("The meaning index is being built.");
    }
    return notes.length ? notes.join(" ") : null;
  }
}

let instance: MemorySearch | null = null;

/** The process instance over `<appData>/memory-search` and this node's memory homes; constructing it does no I/O. */
export const getMemorySearch = (): MemorySearch => {
  instance ??= new MemorySearch({ appDataDir: appConfigProvider.config.getAppDataDir(), memoryDir: appConfigProvider.config.getMemoryDir() });
  return instance;
};

/** Host shutdown: stops following journals and closes the store. */
export const shutdownMemorySearch = (): void => {
  instance?.shutdown();
  instance = null;
};

/** Tests: install a process instance, or clear it. */
export const resetMemorySearchForTests = (next: MemorySearch | null = null): void => {
  instance = next;
};
