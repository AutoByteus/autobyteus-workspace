import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import type { RootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { DiscoveredRun } from "../../agent-memory/domain/discovered-run.js";
import { RunFolderDiscovery } from "../../agent-memory/services/run-folder-discovery.js";
import { memoryHomesOf, type MemoryHome, type MemoryHomes } from "../../agent-memory/store/memory-homes.js";
import type { WorkJournalChange } from "../../agent-work-journal/domain/work-journal-models.js";
import type { WorkJournalService } from "../../agent-work-journal/services/work-journal-service.js";
import type { ProjectTaskService } from "../../projects/services/project-task-service.js";
import type { AgentCatalog, CatalogEntry } from "../domain/episodic-catalog-models.js";
import { renderCatalog, renderIndex } from "../rendering/catalog-markdown-renderer.js";
import { EpisodicCatalogStore } from "../store/episodic-catalog-store.js";
import { buildCatalogEntry } from "./catalog-entry-builder.js";

/** A pass starts this long after the most recent request… */
export const EPISODIC_CATALOG_QUIET_MS = 5_000;
/** …and at most this long after the oldest waiting request (contract §4). */
export const EPISODIC_CATALOG_MAX_WAIT_MS = 30_000;

type Discovery = Pick<RunFolderDiscovery, "findRuns" | "findRunsOfRoot" | "rootOf">;
type Journals = Pick<WorkJournalService, "readJournalSpans" | "onJournalChanged">;
type RunTasks = Pick<DelegationIndex, "currentTaskOf">;
type TaskTitles = Pick<ProjectTaskService, "taskTitleOf">;

export type EpisodicCatalogDependencies = Readonly<{
  homes: MemoryHomes;
  discovery: Discovery;
  journals: Journals;
  /** A run's current Task entry (any role), from the Task side (steps 1–2). */
  tasks: RunTasks;
  quietMs?: number;
  maxWaitMs?: number;
}>;

/** What a pass does to one root: read its runs again, or drop them (it was deleted). */
type RootRequest = Readonly<{ root: RootExecutionIdentity; action: "refresh" | "drop" }>;

/** One home's catalogs: each listed agent definition's entries by run folder. */
type HomeCatalogs = Readonly<{ home: MemoryHome; definitions: Map<string, Map<string, CatalogEntry>> }>;
/** The definitions whose catalog a pass changed, per home. */
type Affected = Map<HomeCatalogs, Set<string>>;

const affect = (affected: Affected, homeCatalogs: HomeCatalogs, agentDefinitionId: string): void => {
  const definitions = affected.get(homeCatalogs);
  if (definitions) definitions.add(agentDefinitionId);
  else affected.set(homeCatalogs, new Set([agentDefinitionId]));
};

const rootKey = (root: RootExecutionIdentity): string => `${root.rootSubjectKind}:${root.rootRunId}`;
const sameRoot = (a: RootExecutionIdentity, b: RootExecutionIdentity): boolean =>
  a.rootSubjectKind === b.rootSubjectKind && a.rootRunId === b.rootRunId;
const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * The episodic catalogs of this node (DS-001…DS-004): in every memory home, one Markdown catalog per agent definition
 * with runs in the home, and the home's overview `index.md`, all under its `episodic/` and nowhere else. It holds every
 * catalog's entries in memory,
 * builds them at `start` from one full run-folder discovery, follows journal changes and run deletes through a
 * debounced queue of roots, and writes only files whose content changed. One pass runs at a time, the start pass first.
 * It never renders a journal and never writes in a run folder. Its failures are logged; callers never see them.
 * Its lifecycle owner is the composition root that created it: `start` once, `runDeleted` after a committed delete,
 * `stop` at close.
 */
export class EpisodicCatalog {
  private readonly homes: MemoryHomes;
  private readonly discovery: Discovery;
  private readonly journals: Journals;
  private readonly tasks: RunTasks;
  private readonly store: EpisodicCatalogStore;
  private readonly quietMs: number;
  private readonly maxWaitMs: number;
  /** By home folder; a definition stays in its home (with no entries) when its runs there are gone. */
  private readonly homeCatalogs = new Map<string, HomeCatalogs>();
  private readonly pending = new Map<string, RootRequest>();
  /** Runs this instance has already logged as left out, by run and reason. */
  private readonly loggedLeftOut = new Set<string>();
  private taskTitles: TaskTitles | null = null;
  private unsubscribe: (() => void) | null = null;
  private timer: NodeJS.Timeout | null = null;
  private oldestRequestAt: number | null = null;
  private pass: Promise<void> | null = null;
  private stopped = false;
  /** Settles when the start pass has ended (built, failed or stopped); readers of the entries await it. */
  private readonly startPassDone: Promise<void>;
  private settleStartPass: () => void = () => undefined;

  constructor(deps: EpisodicCatalogDependencies) {
    this.discovery = deps.discovery;
    this.journals = deps.journals;
    this.tasks = deps.tasks;
    this.homes = deps.homes;
    this.store = new EpisodicCatalogStore();
    this.quietMs = deps.quietMs ?? EPISODIC_CATALOG_QUIET_MS;
    this.maxWaitMs = deps.maxWaitMs ?? EPISODIC_CATALOG_MAX_WAIT_MS;
    this.startPassDone = new Promise<void>((resolve) => { this.settleStartPass = resolve; });
  }

  /**
   * Follows journal changes and launches the start pass in the background; returns at once. Task titles come from the
   * Project Task service, which the composition creates after this owner, so they are given here, before any pass.
   */
  start(input: Readonly<{ taskTitles: TaskTitles }>): void {
    if (this.taskTitles) throw new Error("EpisodicCatalog is already started.");
    this.taskTitles = input.taskTitles;
    this.unsubscribe = this.journals.onJournalChanged((change) => this.journalChanged(change));
    this.runPass(() => this.startPass().finally(() => this.settleStartPass()));
  }

  /**
   * The agent definitions the catalogs of all homes hold (with or without entries). Read API for the Memory page
   * (autobyteus-554).
   */
  agentDefinitionIds(): readonly string[] {
    return [...new Set([...this.homeCatalogs.values()].flatMap(({ definitions }) => [...definitions.keys()]))];
  }

  /** The entries of one definition's runs on this node, from every home (any order); empty when no catalog holds it. */
  runsOf(agentDefinitionId: string): readonly CatalogEntry[] {
    return [...this.homeCatalogs.values()].flatMap(({ definitions }) => [...(definitions.get(agentDefinitionId)?.values() ?? [])]);
  }

  /** Settles when the start pass has ended; before it the entries are not yet built. Never rejects. */
  whenStartPassDone(): Promise<void> {
    return this.startPassDone;
  }

  /** After a committed delete of a root (agent, team or org run): its runs leave the catalogs in the next pass. */
  runDeleted(root: RootExecutionIdentity): void {
    this.request({ root, action: "drop" });
  }

  /** Stops following changes and waits for the running pass; waiting requests are dropped (the next start rebuilds). */
  async stop(): Promise<void> {
    this.stopped = true;
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending.clear();
    await this.pass;
    this.settleStartPass();
  }

  /**
   * A journal change refreshes the root the full pass reports its run folder under (autobyteus-703 REQ-004: an Org's unit
   * run is refreshed as its Org's member, so the refresh writes what the start pass writes). Fire-and-forget: a failure is
   * logged as a refresh failure and the change waits for the next start or change.
   */
  private journalChanged(change: WorkJournalChange): void {
    void this.discovery.rootOf(change.memoryDir)
      .then((root) => { if (root) this.request({ root, action: "refresh" }); })
      .catch((error) => console.warn("EPISODIC_CATALOG_REFRESH_FAILED", { memoryDir: change.memoryDir, error: message(error) }));
  }

  private request(request: RootRequest): void {
    if (this.stopped) return;
    this.pending.set(rootKey(request.root), request);
    this.oldestRequestAt ??= Date.now();
    this.schedule();
  }

  /** A pass 5 s after the latest request, at most 30 s after the oldest; never while a pass runs (it schedules after). */
  private schedule(): void {
    if (this.stopped || !this.taskTitles || this.pass || this.oldestRequestAt === null) return;
    const now = Date.now();
    const due = Math.min(now + this.quietMs, this.oldestRequestAt + this.maxWaitMs);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      const requests = [...this.pending.values()];
      this.pending.clear();
      this.oldestRequestAt = null;
      this.runPass(() => this.refreshPass(requests));
    }, Math.max(0, due - now));
  }

  private runPass(work: () => Promise<void>): void {
    this.pass = work()
      .catch((error) => console.warn("EPISODIC_CATALOG_PASS_FAILED", { error: message(error) }))
      .finally(() => {
        this.pass = null;
        this.schedule();
      });
  }

  /** DS-003: one full discovery, every catalog folder already on disk, then every catalog and every overview. */
  private async startPass(): Promise<void> {
    const runs = await this.discovery.findRuns();
    const existing = await Promise.all(this.homes.list().map(async (home) => ({ home, ids: await this.store.listCatalogDefinitionIds(home) })));
    const entries = await this.buildEntries(runs);
    if (this.stopped) return;
    this.homeCatalogs.clear();
    const affected: Affected = new Map();
    // The platform's overview is written even when it lists nothing.
    this.catalogsOf(this.homes.platform);
    for (const { home, ids } of existing) {
      for (const id of ids) {
        const homeCatalogs = this.catalogsOf(home);
        this.catalogOf(homeCatalogs, id);
        affect(affected, homeCatalogs, id);
      }
    }
    for (const built of entries) this.add(built, affected);
    await this.write(affected);
  }

  /** DS-004 and DS-002: each requested root's entries are replaced by its runs now, or dropped; changed files written. */
  private async refreshPass(requests: readonly RootRequest[]): Promise<void> {
    const affected: Affected = new Map();
    for (const { root, action } of requests) {
      try {
        const runs = action === "refresh" ? await this.discovery.findRunsOfRoot(root) : [];
        const entries = await this.buildEntries(runs);
        for (const homeCatalogs of this.homeCatalogs.values()) {
          for (const [id, catalog] of homeCatalogs.definitions) {
            for (const [memoryDir, entry] of catalog) {
              if (sameRoot(entry.root, root)) { catalog.delete(memoryDir); affect(affected, homeCatalogs, id); }
            }
          }
        }
        for (const built of entries) this.add(built, affected);
      } catch (error) {
        console.warn("EPISODIC_CATALOG_REFRESH_FAILED", { root: rootKey(root), error: message(error) });
      }
    }
    if (!this.stopped) await this.write(affected);
  }

  /**
   * Entries of the attributed runs (DESIGN.md rule 7 for the rest). Discovery has already logged a run whose records
   * cannot be read; a run whose journal manifest cannot be read is left out here with a warning, once per reason.
   */
  private async buildEntries(runs: readonly DiscoveredRun[]): Promise<Array<{ agentDefinitionId: string; entry: CatalogEntry }>> {
    const titles = new Map<string, Promise<string | null>>();
    const built: Array<{ agentDefinitionId: string; entry: CatalogEntry }> = [];
    for (const run of runs) {
      if (this.stopped) break;
      switch (run.attribution.kind) {
        case "unattributed":
        case "unreadable":
          continue;
        case "attributed":
          break;
      }
      const { agentDefinitionId } = run.attribution;
      try {
        const journal = await this.journals.readJournalSpans(run.memoryDir);
        if (journal.kind === "unreadable") {
          this.runLeftOut(run, journal.reason);
          continue;
        }
        const taskTitle = await this.taskTitleOf(run.root, titles);
        const spans = journal.kind === "spans" ? journal.spans : null;
        built.push({ agentDefinitionId, entry: buildCatalogEntry({ run, spans, taskTitle }) });
      } catch (error) {
        console.warn("EPISODIC_CATALOG_REFRESH_FAILED", { root: rootKey(run.root), run: run.runKey, error: message(error) });
      }
    }
    return built;
  }

  /** EPISODIC_CATALOG_RUN_LEFT_OUT, once per run and reason for this instance (a refresh does not repeat it). */
  private runLeftOut(run: DiscoveredRun, reason: string): void {
    const key = JSON.stringify([run.runKey, reason]);
    if (this.loggedLeftOut.has(key)) return;
    this.loggedLeftOut.add(key);
    console.warn("EPISODIC_CATALOG_RUN_LEFT_OUT", { root: rootKey(run.root), run: run.runKey, reason });
  }

  /** The title of the root's current Project Task (any role); org roots are not Task executions. Once per Task per pass. */
  private taskTitleOf(root: RootExecutionIdentity, titles: Map<string, Promise<string | null>>): Promise<string | null> {
    if (root.rootSubjectKind === "agent_org") return Promise.resolve(null);
    const entry = this.tasks.currentTaskOf(root.rootSubjectKind === "agent" ? { agentRunId: root.rootRunId } : { teamRunId: root.rootRunId });
    if (!entry) return Promise.resolve(null);
    let title = titles.get(entry.taskId);
    if (!title) {
      title = this.taskTitles!.taskTitleOf(entry.taskId);
      titles.set(entry.taskId, title);
    }
    return title;
  }

  /** Puts an entry into the catalog of the home its run folder is in. */
  private add({ agentDefinitionId, entry }: { agentDefinitionId: string; entry: CatalogEntry }, affected: Affected): void {
    const home = this.homes.ofPath(entry.memoryDir);
    if (!home) {
      console.warn("EPISODIC_CATALOG_REFRESH_FAILED", { root: rootKey(entry.root), error: `In no memory home: ${entry.memoryDir}` });
      return;
    }
    const homeCatalogs = this.catalogsOf(home);
    this.catalogOf(homeCatalogs, agentDefinitionId).set(entry.memoryDir, entry);
    affect(affected, homeCatalogs, agentDefinitionId);
  }

  private catalogsOf(home: MemoryHome): HomeCatalogs {
    let homeCatalogs = this.homeCatalogs.get(home.dir);
    if (!homeCatalogs) {
      homeCatalogs = { home, definitions: new Map() };
      this.homeCatalogs.set(home.dir, homeCatalogs);
    }
    return homeCatalogs;
  }

  private catalogOf({ definitions }: HomeCatalogs, agentDefinitionId: string): Map<string, CatalogEntry> {
    let catalog = definitions.get(agentDefinitionId);
    if (!catalog) {
      catalog = new Map();
      definitions.set(agentDefinitionId, catalog);
    }
    return catalog;
  }

  /** Renders the affected catalogs and every home's overview, and writes those whose content changed. */
  private async write(affected: Affected): Promise<void> {
    for (const homeCatalogs of this.homeCatalogs.values()) {
      const { home, definitions } = homeCatalogs;
      for (const agentDefinitionId of affected.get(homeCatalogs) ?? []) {
        await this.guardedWrite(agentDefinitionId, () =>
          this.store.writeCatalog(home, agentDefinitionId, renderCatalog(this.agentCatalog(homeCatalogs, agentDefinitionId))));
      }
      const all = [...definitions.keys()].map((id) => this.agentCatalog(homeCatalogs, id));
      await this.guardedWrite("index", () =>
        this.store.writeIndex(home, renderIndex(all, home.applicationFolderName === null ? "node" : "application")));
    }
  }

  private agentCatalog({ definitions }: HomeCatalogs, agentDefinitionId: string): AgentCatalog {
    return {
      agentDefinitionId,
      folderName: this.store.folderNameOf(agentDefinitionId),
      entries: [...(definitions.get(agentDefinitionId)?.values() ?? [])],
    };
  }

  private async guardedWrite(file: string, write: () => Promise<boolean>): Promise<void> {
    try {
      await write();
    } catch (error) {
      console.warn("EPISODIC_CATALOG_WRITE_FAILED", { file, error: message(error) });
    }
  }
}

/**
 * The episodic catalogs of one data folder's memory homes, as a composition root creates them: the homes and run-folder
 * discovery over its memory folder, the process journal service and the Task side's run entries passed in.
 */
export const createEpisodicCatalog = (input: Readonly<{ memoryDir: string; journals: Journals; tasks: RunTasks }>): EpisodicCatalog =>
  new EpisodicCatalog({ homes: memoryHomesOf(input.memoryDir), discovery: new RunFolderDiscovery(input.memoryDir), journals: input.journals, tasks: input.tasks });

let processCatalog: EpisodicCatalog | null = null;

/**
 * The process's catalog, for readers built per request (the Memory page's explorer service). The composition root sets
 * it right after creating the catalog, before the HTTP server serves, and releases it at close.
 */
export const setProcessEpisodicCatalog = (catalog: EpisodicCatalog): void => {
  processCatalog = catalog;
};

/** Clears the binding when it still holds this catalog (close). */
export const releaseProcessEpisodicCatalog = (catalog: EpisodicCatalog): void => {
  if (processCatalog === catalog) processCatalog = null;
};

/** The process's catalog; throws `EPISODIC_CATALOG_NOT_COMPOSED` when no composition root has set it (no fallback). */
export const getProcessEpisodicCatalog = (): EpisodicCatalog => {
  if (!processCatalog) {
    throw new Error("EPISODIC_CATALOG_NOT_COMPOSED: no composition root has set the process episodic catalog.");
  }
  return processCatalog;
};
