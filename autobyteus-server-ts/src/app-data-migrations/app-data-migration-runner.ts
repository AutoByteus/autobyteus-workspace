import fs from "node:fs/promises";
import path from "node:path";
import { appConfigProvider } from "../config/app-config-provider.js";
import type {
  AppDataCapabilityReadiness,
  AppDataMigrationDefinition,
  AppDataMigrationRecordRepositoryLike,
  AppDataMigrationRecordSnapshot,
  AppDataMigrationStatusSnapshot,
  AppDataMigrationSummary,
} from "./domain/app-data-migration-types.js";
import {
  APP_DATA_CAPABILITIES,
  AppDataMigrationDuplicateRunError,
  AppDataMigrationPrerequisiteError,
  AppDataMigrationRecoveryAction,
  AppDataMigrationRestartRequiredError,
} from "./domain/app-data-migration-types.js";
import { formatAppDataMigrationSummary } from "./domain/app-data-migration-summary-formatter.js";
import {
  AppDataMigrationRegistry,
  getAppDataMigrationRegistry,
} from "./app-data-migration-registry.js";
import {
  AppDataMigrationRecordRepository,
  getAppDataMigrationRecordRepository,
} from "./repositories/app-data-migration-record-repository.js";

const emptySummary = (): AppDataMigrationSummary => ({
  scannedCount: 0,
  migratedCount: 0,
  skippedCount: 0,
  failedCount: 0,
  details: [],
});

/**
 * Runs the registered app-data migrations. One live server process per data root is the supported model (MP-001), so
 * `inFlight` alone says whether a migration is running: a `RUNNING` record this process is not running was left by a
 * process that is gone, and runs again at once, in its registered order, before every later migration (autobyteus-708).
 */
export class AppDataMigrationRunner {
  private readonly inFlight = new Map<string, Promise<AppDataMigrationRecordSnapshot>>();

  constructor(
    private readonly registry: AppDataMigrationRegistry = getAppDataMigrationRegistry(),
    private readonly repository: AppDataMigrationRecordRepositoryLike = getAppDataMigrationRecordRepository(),
    private readonly options: { logsDir?: string } = {},
  ) {}

  async listStatuses(): Promise<AppDataMigrationStatusSnapshot[]> {
    const records = new Map(
      (await this.repository.listRecords()).map((record) => [record.migrationId, record]),
    );
    return this.registry.listDefinitions().map((definition) => {
      const record = records.get(definition.id);
      return this.toStatusSnapshot(definition, record ?? null);
    });
  }

  /**
   * Whether each capability is ready: a capability is ready if and only if every registered migration that holds it
   * back has a terminal success status (`SUCCEEDED` / `SUCCEEDED_WITH_WARNINGS`). A capability no registered migration
   * holds back is ready.
   */
  async capabilityReadiness(): Promise<AppDataCapabilityReadiness> {
    const records = new Map(
      (await this.repository.listRecords()).map((record) => [record.migrationId, record]),
    );
    const succeeded = (migrationId: string): boolean => {
      const status = records.get(migrationId)?.status;
      return status === "SUCCEEDED" || status === "SUCCEEDED_WITH_WARNINGS";
    };
    const definitions = this.registry.listDefinitions();
    return Object.freeze(Object.fromEntries(APP_DATA_CAPABILITIES.map((capability) => [
      capability,
      definitions
        .filter((definition) => definition.holdsBackCapabilities?.includes(capability))
        .every((definition) => succeeded(definition.id)),
    ])) as Record<(typeof APP_DATA_CAPABILITIES)[number], boolean>);
  }

  async runPending(): Promise<AppDataMigrationStatusSnapshot[]> {
    const results: AppDataMigrationStatusSnapshot[] = [];
    for (const definition of this.registry.listDefinitions()) {
      if (!definition.requiredOnStartup) {
        continue;
      }
      const record = await this.repository.getRecord(definition.id);
      if (record?.status === "SUCCEEDED" || record?.status === "SUCCEEDED_WITH_WARNINGS") {
        results.push(this.toStatusSnapshot(definition, record));
        continue;
      }
      try {
        const updated = await this.runDefinition(definition);
        results.push(this.toStatusSnapshot(definition, updated));
      } catch (error) {
        const failedRecord = await this.repository.getRecord(definition.id);
        const snapshot = this.toStatusSnapshot(definition, failedRecord);
        results.push(error instanceof AppDataMigrationPrerequisiteError
          ? { ...snapshot, errorMessage: JSON.stringify(error.toJSON()) }
          : snapshot);
      }
    }
    return results;
  }

  async runMigration(migrationId: string): Promise<AppDataMigrationStatusSnapshot> {
    const definition = this.registry.getDefinition(migrationId);
    if (!definition) {
      throw new Error(`Unknown app data migration '${migrationId}'.`);
    }
    if (definition.executionPolicy === "STARTUP_ONLY") {
      throw new AppDataMigrationRestartRequiredError(definition.id);
    }
    const record = await this.runDefinition(definition);
    return this.toStatusSnapshot(definition, record);
  }

  private async runDefinition(
    definition: AppDataMigrationDefinition,
  ): Promise<AppDataMigrationRecordSnapshot> {
    if (this.inFlight.has(definition.id)) {
      throw new AppDataMigrationDuplicateRunError(definition.id);
    }

    const runPromise = this.runDefinitionWithRecordLock(definition);
    this.inFlight.set(definition.id, runPromise);
    try {
      return await runPromise;
    } finally {
      this.inFlight.delete(definition.id);
    }
  }

  private async runDefinitionWithRecordLock(
    definition: AppDataMigrationDefinition,
  ): Promise<AppDataMigrationRecordSnapshot> {
    // `runDefinition` already refused a run of this process; a RUNNING record here is an interrupted run of a gone one.
    const resumed = (await this.repository.getRecord(definition.id))?.status === "RUNNING";
    await this.assertPrerequisites(definition);

    return this.executeDefinition(definition, resumed);
  }

  private async assertPrerequisites(definition: AppDataMigrationDefinition): Promise<void> {
    const statuses = await Promise.all(
      (definition.prerequisiteMigrationIds ?? []).map(async (migrationId) => ({
        migrationId,
        status: (await this.repository.getRecord(migrationId))?.status ?? "NOT_RUN" as const,
      })),
    );
    const incomplete = statuses.filter(
      ({ status }) => status !== "SUCCEEDED" && status !== "SUCCEEDED_WITH_WARNINGS",
    );
    if (incomplete.length > 0) {
      throw new AppDataMigrationPrerequisiteError(definition.id, incomplete);
    }
  }

  private classifyRecoveryAction(
    definition: AppDataMigrationDefinition,
    record: AppDataMigrationRecordSnapshot | null,
  ): AppDataMigrationRecoveryAction {
    // Running in this process: nothing to do. A RUNNING record no run of this process holds is an interrupted run, answered
    // as a FAILED one below.
    if (record?.status === "RUNNING" && this.inFlight.has(definition.id)) {
      return AppDataMigrationRecoveryAction.NONE;
    }

    const status = record?.status ?? "NOT_RUN";
    if ((definition.executionPolicy ?? "ANYTIME") === "ANYTIME") {
      return status === "SUCCEEDED"
        ? AppDataMigrationRecoveryAction.NONE
        : AppDataMigrationRecoveryAction.MANUAL_RETRY;
    }

    if (!definition.requiredOnStartup) {
      return AppDataMigrationRecoveryAction.NONE;
    }

    return status === "NOT_RUN" || status === "FAILED" || status === "RUNNING"
      ? AppDataMigrationRecoveryAction.RESTART_TO_RETRY
      : AppDataMigrationRecoveryAction.NONE;
  }

  private async executeDefinition(
    definition: AppDataMigrationDefinition,
    resumed: boolean,
  ): Promise<AppDataMigrationRecordSnapshot> {
    await this.repository.markRunning({
      migrationId: definition.id,
      displayName: definition.displayName,
      startedAt: new Date(),
    });

    try {
      const result = await definition.execute();
      const summary = formatAppDataMigrationSummary(result.summary);
      const logPath = await this.writeLog(definition, result.summary, result.errorMessage ?? null, resumed);
      return await this.repository.complete({
        migrationId: definition.id,
        displayName: definition.displayName,
        status: result.status,
        completedAt: new Date(),
        summary,
        errorMessage: result.errorMessage ?? null,
        logPath,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const summary = emptySummary();
      const logPath = await this.writeLog(definition, summary, message, resumed);
      return await this.repository.markFailed({
        migrationId: definition.id,
        displayName: definition.displayName,
        completedAt: new Date(),
        summary: formatAppDataMigrationSummary(summary),
        errorMessage: message,
        logPath,
      });
    }
  }

  private toStatusSnapshot(
    definition: AppDataMigrationDefinition,
    record: AppDataMigrationRecordSnapshot | null,
  ): AppDataMigrationStatusSnapshot {
    const status = record?.status ?? "NOT_RUN";
    const recoveryAction = this.classifyRecoveryAction(definition, record);
    return {
      migrationId: definition.id,
      displayName: record?.displayName ?? definition.displayName,
      description: definition.description,
      requiredOnStartup: definition.requiredOnStartup,
      status,
      attempts: record?.attempts ?? 0,
      startedAt: record?.startedAt ?? null,
      completedAt: record?.completedAt ?? null,
      summary: record?.summary ?? null,
      errorMessage: record?.errorMessage ?? null,
      logPath: record?.logPath ?? null,
      recoveryAction,
      canRetry: recoveryAction === AppDataMigrationRecoveryAction.MANUAL_RETRY,
    };
  }

  private async writeLog(
    definition: AppDataMigrationDefinition,
    summary: AppDataMigrationSummary,
    errorMessage: string | null,
    resumed: boolean,
  ): Promise<string | null> {
    const logsRoot = this.options.logsDir ?? path.join(appConfigProvider.config.getLogsDir(), "app-data-migrations");
    await fs.mkdir(logsRoot, { recursive: true });
    const filePath = path.join(
      logsRoot,
      `${definition.id}-${new Date().toISOString().replace(/[:.]/g, "-")}.log`,
    );
    const lines = [
      `migrationId=${definition.id}`,
      `displayName=${definition.displayName}`,
      ...(resumed ? ["resumed=after an interrupted start"] : []),
      `statusSummary=${JSON.stringify({
        scannedCount: summary.scannedCount,
        migratedCount: summary.migratedCount,
        skippedCount: summary.skippedCount,
        failedCount: summary.failedCount,
      })}`,
      errorMessage ? `error=${errorMessage}` : "error=",
      "details=",
      ...summary.details.map((detail) => JSON.stringify(detail)),
      "",
    ];
    await fs.writeFile(filePath, lines.join("\n"), "utf-8");
    return filePath;
  }
}

let cachedAppDataMigrationRunner: AppDataMigrationRunner | null = null;

export const getAppDataMigrationRunner = (): AppDataMigrationRunner => {
  if (!cachedAppDataMigrationRunner) {
    cachedAppDataMigrationRunner = new AppDataMigrationRunner(
      getAppDataMigrationRegistry(),
      new AppDataMigrationRecordRepository(),
    );
  }
  return cachedAppDataMigrationRunner;
};
