import fs from "node:fs";
import path from "node:path";
import type {
  AppDataCapability,
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import {
  parseReleasedCanonicalApplicationId,
  releasedApplicationStorageKey,
} from "./frozen/released-application-storage-key.js";
import {
  readReleasedApplicationIdFromDatabase,
  releasedApplicationIdOfFolder,
} from "./frozen/released-application-identity-of-folder.js";
import {
  ApplicationFolderRecords,
  applicationsRootOf,
  GLOBAL_FOLDER_NAME,
  type ApplicationFolderRow,
} from "./application-folder-records.js";
import {
  foldersMovedByRecords,
  rewriteLaunchOverrides,
  rewriteRunReferences,
  rewriteWorkspaceRegistry,
  type ReferenceOutcome,
} from "./application-folder-references.js";

export const APPLICATION_SHORT_FOLDERS_MIGRATION_ID = "20261204_application_short_folders";

/** A short folder name: the app's local ID when it is one, lower-cased; else `app`. The rule of record A's allocation. */
const SAFE_FOLDER_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const preferredFolderName = (applicationId: string): string => {
  const localId = (parseReleasedCanonicalApplicationId(applicationId)?.localApplicationId ?? applicationId).trim().toLowerCase();
  return SAFE_FOLDER_NAME.test(localId) ? localId : "app";
};

const message = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** A folder waiting for the move, with the application its released identity names. */
type Candidate = Readonly<{ folderName: string; applicationId: string }>;

/**
 * `20261204_application_short_folders` (autobyteus-732, REQ-012, REQ-013): each application's folder gets a short name
 * (`applications/<local id>[-n]/`), recorded in record A, and every stored reference into it follows. Steps, per folder
 * under `applications/` except `_global`:
 * - a folder already in A is current (AR-014): it only gets `workspace/`; the released rule never reads it;
 * - an unrecorded folder's application comes from the frozen released rule; none: skipped with a warning;
 * - its ID already in A under another name: left untouched with a warning;
 * - a folder not named by the released key (an attempt interrupted after its rename) is recorded under its own name;
 *   else the short name is chosen (taken: in A, or on disk), the folder renamed, then the row inserted; a failed
 *   rename records the long name, and the app works where it is (a warning);
 * - `workspace/` is created; then the references are rewritten from every recorded move (idempotent).
 * Holds back `application_storage` until it has succeeded; a whole-attempt failure is retried at the next start.
 */
export class ApplicationShortFoldersMigration implements AppDataMigrationDefinition {
  readonly id = APPLICATION_SHORT_FOLDERS_MIGRATION_ID;
  readonly displayName = "Short application folder names";
  readonly description = "Gives each application's folder a short name (its own ID, such as lead-radar) and updates the runs and folders that point into it.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly holdsBackCapabilities: readonly AppDataCapability[] = ["application_storage"];

  constructor(private readonly appDataDir: string, private readonly memoryDir: string) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const details: AppDataMigrationItemDetail[] = [];
    const applicationsRoot = applicationsRootOf(this.appDataDir);
    const records = ApplicationFolderRecords.open(this.appDataDir);
    let rows: ApplicationFolderRow[];
    try {
      const folders = this.listFolders();
      const recordedNames = new Set(records.list().map((row) => row.folderName));
      // Recorded folders are current (AR-014); only the rest wait for the move.
      for (const folderName of folders.filter((name) => recordedNames.has(name))) {
        this.ensureWorkspace(path.join(applicationsRoot, folderName));
      }
      const candidates = this.identify(folders.filter((name) => !recordedNames.has(name)), details);
      for (const candidate of candidates) this.move(records, candidate, details);
      rows = records.list();
    } finally {
      records.close();
    }

    const moves = foldersMovedByRecords(this.appDataDir, rows);
    const references: ReferenceOutcome[] = [
      ...await rewriteRunReferences(this.memoryDir, moves, this.id),
      ...[await rewriteWorkspaceRegistry(this.appDataDir, moves, this.id)].filter((outcome): outcome is ReferenceOutcome => outcome !== null),
      ...rewriteLaunchOverrides(this.appDataDir, rows, moves),
    ];
    for (const outcome of references) {
      details.push({ itemId: path.relative(this.appDataDir, outcome.filePath), filePath: outcome.filePath, status: outcome.status, message: outcome.message });
    }

    const failed = details.filter((detail) => detail.status === "FAILED").length;
    const warnings = details.filter((detail) => detail.status === "SKIPPED").length;
    const migrated = details.filter((detail) => detail.status === "MIGRATED").length;
    for (const detail of details.filter((entry) => entry.status !== "MIGRATED")) {
      console.warn(`${this.id}: ${detail.itemId}: ${detail.message}`);
    }
    return {
      status: failed > 0 ? "FAILED" : warnings > 0 ? "SUCCEEDED_WITH_WARNINGS" : "SUCCEEDED",
      summary: { scannedCount: details.length, migratedCount: migrated, skippedCount: warnings, failedCount: failed, details },
      errorMessage: failed > 0 ? `${failed} application folder item(s) could not be moved or updated; the next start retries them.` : null,
    };
  }

  /** Every folder under `applications/` but `_global`, by name. */
  private listFolders(): string[] {
    const applicationsRoot = applicationsRootOf(this.appDataDir);
    if (!fs.existsSync(applicationsRoot)) return [];
    return fs.readdirSync(applicationsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== GLOBAL_FOLDER_NAME)
      .map((entry) => entry.name)
      .sort();
  }

  /** The unrecorded folders the released rule identifies, in application-ID order (the order names are given in). */
  private identify(folderNames: readonly string[], details: AppDataMigrationItemDetail[]): Candidate[] {
    const candidates: Candidate[] = [];
    for (const folderName of folderNames) {
      const applicationId = releasedApplicationIdOfFolder(path.join(applicationsRootOf(this.appDataDir), folderName));
      if (applicationId) {
        candidates.push({ folderName, applicationId });
      } else {
        details.push({ itemId: folderName, status: "SKIPPED", message: "left as it is: no application could be found for this folder" });
      }
    }
    return candidates.sort((left, right) => left.applicationId.localeCompare(right.applicationId)
      || left.folderName.localeCompare(right.folderName));
  }

  private move(records: ApplicationFolderRecords, candidate: Candidate, details: AppDataMigrationItemDetail[]): void {
    const applicationsRoot = applicationsRootOf(this.appDataDir);
    const current = records.list();
    // Recorded since the folders were listed (a `config` allocating beside this start, SR-006): current, not waiting.
    if (current.some((row) => row.folderName === candidate.folderName)) return;
    const existing = current.find((row) => row.applicationId === candidate.applicationId);
    if (existing) {
      details.push({ itemId: candidate.folderName, status: "SKIPPED",
        message: `left as it is: application ${candidate.applicationId} already has the folder '${existing.folderName}'` });
      return;
    }
    const oldPath = path.join(applicationsRoot, candidate.folderName);
    let folderName = candidate.folderName;
    if (candidate.folderName === releasedApplicationStorageKey(candidate.applicationId)) {
      const recordedNames = new Set(current.map((row) => row.folderName));
      const isTaken = (name: string): boolean => name !== candidate.folderName
        && (recordedNames.has(name) || fs.existsSync(path.join(applicationsRoot, name)));
      const preferred = preferredFolderName(candidate.applicationId);
      let name = preferred;
      for (let suffix = 2; isTaken(name); suffix += 1) name = `${preferred}-${suffix}`;
      if (name !== candidate.folderName) {
        try {
          fs.renameSync(oldPath, path.join(applicationsRoot, name));
          folderName = name;
        } catch (error) {
          details.push({ itemId: candidate.folderName, status: "SKIPPED",
            message: `kept its old name: the folder could not be renamed to '${name}' (${message(error)})` });
        }
      }
    }
    records.insert({ applicationId: candidate.applicationId, folderName });
    const newPath = path.join(applicationsRoot, folderName);
    this.ensureWorkspace(newPath);
    this.validate(candidate, newPath);
    if (folderName !== candidate.folderName) {
      details.push({ itemId: candidate.folderName, filePath: newPath, status: "MIGRATED", message: `moved to applications/${folderName}` });
    }
  }

  /** The moved app's `db/platform.sqlite` opens at its new path and names no other application. */
  private validate(candidate: Candidate, folderPath: string): void {
    const databasePath = path.join(folderPath, "db", "platform.sqlite");
    if (!fs.existsSync(databasePath)) throw new Error(`${databasePath} is missing after the move`);
    const named = readReleasedApplicationIdFromDatabase(databasePath);
    if (named !== null && named !== candidate.applicationId) {
      throw new Error(`${databasePath} names ${named}, not ${candidate.applicationId}`);
    }
  }

  private ensureWorkspace(folderPath: string): void {
    fs.mkdirSync(path.join(folderPath, "workspace"), { recursive: true });
  }
}
