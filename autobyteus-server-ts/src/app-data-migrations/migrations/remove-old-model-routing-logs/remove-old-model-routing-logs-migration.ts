import fs from "node:fs/promises";
import path from "node:path";
import type {
  AppDataMigrationDefinition, AppDataMigrationExecutionResult, AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";

/** Only retired segments. The model-routing directory also holds the active run and request log. */
export class RemoveOldModelRoutingLogsMigration implements AppDataMigrationDefinition {
  readonly id = "20261216_remove_old_model_routing_logs";
  readonly displayName = "Remove obsolete Model Routing logs";
  readonly description = "Remove the retired usage event, decision, switch and proposal segments.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;

  constructor(private readonly appDataDir: string) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const details: AppDataMigrationItemDetail[] = [];
    await this.clean("run-events", /^events_.*\.jsonl$/, details);
    await this.clean("model-routing", /^(decisions|switches|proposals)_.*\.jsonl$/, details);
    const failedCount = details.filter(item => item.status === "FAILED").length;
    return {
      status: failedCount ? "FAILED" : "SUCCEEDED",
      summary: { scannedCount: details.length, migratedCount: details.length - failedCount,
        skippedCount: 0, failedCount, details },
      errorMessage: failedCount ? "Some obsolete logs could not be removed. Retrying at next startup." : null,
    };
  }

  private async clean(folder: string, retired: RegExp, details: AppDataMigrationItemDetail[]): Promise<void> {
    const dir = path.join(this.appDataDir, folder);
    const report = (filePath: string, error?: unknown) => details.push({
      filePath, itemId: path.relative(this.appDataDir, filePath), status: error ? "FAILED" : "MIGRATED",
      message: error ? String(error) : "Removed",
    });
    try {
      if (!(await fs.lstat(dir)).isDirectory()) return;
      for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        if (!entry.isFile() || !retired.test(entry.name)) continue;
        const file = path.join(dir, entry.name);
        try {
          await fs.unlink(file);
          report(file);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") report(file, error);
        }
      }
      if (folder === "run-events" && !(await fs.readdir(dir)).length) {
        await fs.rmdir(dir);
        report(dir);
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") report(dir, error);
    }
  }
}
