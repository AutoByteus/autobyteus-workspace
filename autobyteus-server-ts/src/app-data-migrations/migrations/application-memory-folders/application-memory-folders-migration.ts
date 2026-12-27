import fs from "node:fs";
import path from "node:path";
import type {
  AppDataCapability,
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import type { MemoryHomesInvalidation } from "../../domain/memory-homes-invalidation.js";
import { ApplicationFolderRecords, applicationsRootOf } from "../../frozen/application-folders/application-folder-records.js";
import { freeFolderName, preferredFolderName } from "../../frozen/application-folders/application-folder-naming.js";
import { definitionFolderOwners, readRunRecord } from "./memory-owner.js";
import { folderNamesIn, isFolder, isThere, RUN_FAMILIES } from "./memory-folders.js";
import { correctStoredRunPaths, type CorrectedRun } from "./stored-run-paths.js";
import { APPLICATION_MEMORY_FOLDERS_PREREQUISITES } from "./application-memory-folders-predecessors.js";

export const APPLICATION_MEMORY_FOLDERS_MIGRATION_ID = "20261227_application_memory_folders";

type DefinitionMemory = "semantic" | "episodic";
const DEFINITION_MEMORIES: readonly DefinitionMemory[] = ["semantic", "episodic"];
const EPISODIC_CATALOG_FILE_NAME = "catalog.md";

const message = (error: unknown): string => error instanceof Error ? error.message : String(error);

const rename = (source: string, target: string): void => {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.renameSync(source, target);
};

/** The path, or beside it `<name>-2.<ext>`, `-3`, … when it is taken. */
const freePath = (target: string): string => {
  const { dir, name, ext } = path.parse(target);
  let candidate = target;
  for (let suffix = 2; isThere(candidate); suffix += 1) candidate = path.join(dir, `${name}-${suffix}${ext}`);
  return candidate;
};

/** Moves every file of a folder into another; nothing there is overwritten. The emptied folders are removed. */
const moveIntoFolder = (source: string, target: string): void => {
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory() && isFolder(to)) moveIntoFolder(from, to);
    else rename(from, freePath(to));
  }
  fs.rmdirSync(source);
};

/**
 * `20261227_application_memory_folders` (autobyteus-978): the memory of an application's agents moves out of the
 * node's memory folder into the application's, `applications/<folder>/memory/`, with the same structure. Folders are
 * renamed, nothing is overwritten, and in the files only the paths a run stores about itself change.
 * - Each run folder of `memory/agents` and `memory/agent_teams` that its own record gives to an application moves. A
 *   folder without a record stays; an unreadable record leaves its folder, with a warning. `agent_orgs/` is untouched.
 * - Then each agent folder of `semantic/` and `episodic/` that is an application's moves. The definitions of every run
 *   record, in `memory/` and in the application folders, explain a shortened name; an unexplained one stays.
 * - The application's folder is record A's; an application without a row gets one.
 * - Then, in every run of every application's memory, the stored paths that name a moved folder by its old place are
 *   corrected (`stored-run-paths.ts`).
 * A folder that cannot be renamed, or a file that cannot be written, fails the attempt, the others continue; the next
 * start retries: the renames take what is still in `memory/`, the correction reads the application folders again. Holds
 * back `application_memory` until it has succeeded.
 */
export class ApplicationMemoryFoldersMigration implements AppDataMigrationDefinition {
  readonly id = APPLICATION_MEMORY_FOLDERS_MIGRATION_ID;
  readonly displayName = "Application memory folders";
  readonly description = "Moves the memory of each application's agents (runs and knowledge) into the application's own folder, "
    + "and corrects the file paths those runs store.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly holdsBackCapabilities: readonly AppDataCapability[] = ["application_memory"];
  readonly prerequisiteMigrationIds = APPLICATION_MEMORY_FOLDERS_PREREQUISITES;

  constructor(
    private readonly appDataDir: string,
    private readonly memoryDir: string,
    private readonly memoryHomes: MemoryHomesInvalidation,
  ) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const details: AppDataMigrationItemDetail[] = [];
    let records: ApplicationFolderRecords | null = null;
    const folders = new Map<string, string>();
    /** The application's memory folder; its row in record A is added when it has none. */
    const homeOf = (applicationId: string): string => {
      let folderName = folders.get(applicationId);
      if (folderName === undefined) {
        records ??= ApplicationFolderRecords.open(this.appDataDir);
        folderName = this.folderNameOf(records, applicationId);
        folders.set(applicationId, folderName);
      }
      return path.join(applicationsRootOf(this.appDataDir), folderName, "memory");
    };
    try {
      this.moveRuns(homeOf, details);
      this.moveDefinitionFolders(homeOf, details);
      this.reportCorrections(correctStoredRunPaths(this.memoryDir, this.applicationMemoryDirs()), details);
    } finally {
      (records as ApplicationFolderRecords | null)?.close();
      this.memoryHomes.memoryHomesChanged(this.memoryDir);
    }

    const failed = details.filter((detail) => detail.status === "FAILED").length;
    const warnings = details.filter((detail) => detail.status === "SKIPPED").length;
    for (const detail of details.filter((entry) => entry.status !== "MIGRATED")) {
      console.warn(`${this.id}: ${detail.itemId}: ${detail.message}`);
    }
    return {
      status: failed > 0 ? "FAILED" : warnings > 0 ? "SUCCEEDED_WITH_WARNINGS" : "SUCCEEDED",
      summary: {
        scannedCount: details.length,
        migratedCount: details.filter((detail) => detail.status === "MIGRATED").length,
        skippedCount: warnings,
        failedCount: failed,
        details,
      },
      errorMessage: failed > 0 ? `${failed} memory folder(s) or file(s) could not be moved or corrected; the next start retries them.` : null,
    };
  }

  private folderNameOf(records: ApplicationFolderRecords, applicationId: string): string {
    const rows = records.list();
    const row = rows.find((candidate) => candidate.applicationId === applicationId);
    if (row) return row.folderName;
    const recorded = new Set(rows.map((candidate) => candidate.folderName));
    const folderName = freeFolderName(preferredFolderName(applicationId),
      (name) => recorded.has(name) || isThere(path.join(applicationsRootOf(this.appDataDir), name)));
    records.insert({ applicationId, folderName });
    return folderName;
  }

  private moveRuns(homeOf: (applicationId: string) => string, details: AppDataMigrationItemDetail[]): void {
    for (const family of RUN_FAMILIES) {
      const familyRoot = path.join(this.memoryDir, family);
      for (const runId of folderNamesIn(familyRoot)) {
        const source = path.join(familyRoot, runId);
        const record = readRunRecord(source, family);
        if (record.kind === "missing") continue;
        if (record.kind === "unreadable") {
          details.push(this.stays(source, `left where it is: its record cannot be read (${record.reason})`));
          continue;
        }
        if (record.applicationId === null) continue;
        const target = path.join(homeOf(record.applicationId), family, runId);
        if (isThere(target)) {
          details.push(this.stays(source, `left where it is: ${this.itemOf(target)} already exists`));
          continue;
        }
        details.push(this.moved(source, target, () => rename(source, target)));
      }
    }
  }

  /** After the runs: the agent folders of `semantic/` and `episodic/` that are an application's. */
  private moveDefinitionFolders(homeOf: (applicationId: string) => string, details: AppDataMigrationItemDetail[]): void {
    if (!DEFINITION_MEMORIES.some((memory) => folderNamesIn(path.join(this.memoryDir, memory)).length)) return;
    const ownerOf = definitionFolderOwners(this.definitionIdsOfRuns());
    for (const memory of DEFINITION_MEMORIES) {
      const root = path.join(this.memoryDir, memory);
      for (const folderName of folderNamesIn(root)) {
        const source = path.join(root, folderName);
        const owner = ownerOf(folderName);
        if (owner.kind === "platform") continue;
        if (owner.kind === "unexplained") {
          details.push(this.stays(source, "left where it is: no run record says which agent this shortened folder name belongs to"));
          continue;
        }
        const target = path.join(homeOf(owner.applicationId), memory, folderName);
        if (!isThere(target)) details.push(this.moved(source, target, () => rename(source, target)));
        else details.push(this.join(memory, source, target));
      }
    }
  }

  /**
   * The application already has the folder: an earlier attempt failed in between, and a run after it began a new one.
   * The knowledge documents move in one by one; an episodic folder holding only its catalog is removed, since the
   * catalog is written again from the runs.
   */
  private join(memory: DefinitionMemory, source: string, target: string): AppDataMigrationItemDetail {
    if (!isFolder(target)) return this.stays(source, `left where it is: ${this.itemOf(target)} is not a folder`);
    if (memory === "semantic") return this.moved(source, target, () => moveIntoFolder(source, target));
    const entries = fs.readdirSync(source);
    if (entries.some((name) => name !== EPISODIC_CATALOG_FILE_NAME)) {
      return this.stays(source, `left where it is: ${this.itemOf(target)} already exists`);
    }
    return this.moved(source, target, () => {
      for (const name of entries) fs.unlinkSync(path.join(source, name));
      fs.rmdirSync(source);
    });
  }

  /** What the correction of stored paths left, could not write, or corrected in a run that an earlier attempt moved. */
  private reportCorrections(runs: readonly CorrectedRun[], details: AppDataMigrationItemDetail[]): void {
    const movedNow = new Set(details.filter((detail) => detail.status === "MIGRATED").map((detail) => detail.filePath));
    for (const run of runs) {
      for (const warning of run.warnings) details.push(this.stays(warning.path, warning.reason));
      if (run.failure) {
        details.push({ itemId: this.itemOf(run.failure.path), filePath: run.failure.path, status: "FAILED",
          message: `its stored paths could not be corrected: ${run.failure.reason}` });
      } else if (run.correctedFiles > 0 && !movedNow.has(run.runFolder)) {
        details.push({ itemId: this.itemOf(run.runFolder), filePath: run.runFolder, status: "MIGRATED",
          message: `stored paths corrected in ${run.correctedFiles} file(s)` });
      }
    }
  }

  private applicationMemoryDirs(): string[] {
    const applicationsRoot = applicationsRootOf(this.appDataDir);
    return folderNamesIn(applicationsRoot).map((name) => path.join(applicationsRoot, name, "memory"));
  }

  /** The definitions every run record names, in the memory folder and in every application's memory folder. */
  private definitionIdsOfRuns(): Set<string> {
    const ids = new Set<string>();
    for (const memoryFolder of [this.memoryDir, ...this.applicationMemoryDirs()]) {
      for (const family of RUN_FAMILIES) {
        for (const runId of folderNamesIn(path.join(memoryFolder, family))) {
          const record = readRunRecord(path.join(memoryFolder, family, runId), family);
          if (record.kind === "read") for (const id of record.definitionIds) ids.add(id);
        }
      }
    }
    return ids;
  }

  private itemOf(target: string): string {
    return path.relative(this.appDataDir, target).split(path.sep).join("/");
  }

  private stays(source: string, reason: string): AppDataMigrationItemDetail {
    return { itemId: this.itemOf(source), filePath: source, status: "SKIPPED", message: reason };
  }

  /** One move; what it could not do fails this item only. */
  private moved(source: string, target: string, move: () => void): AppDataMigrationItemDetail {
    try {
      move();
      return { itemId: this.itemOf(source), filePath: target, status: "MIGRATED", message: `moved to ${this.itemOf(target)}` };
    } catch (error) {
      return { itemId: this.itemOf(source), filePath: source, status: "FAILED", message: `could not be moved: ${message(error)}` };
    }
  }
}
