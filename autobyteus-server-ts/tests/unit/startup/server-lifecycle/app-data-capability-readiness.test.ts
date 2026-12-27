import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppDataMigrationRegistry } from "../../../../src/app-data-migrations/app-data-migration-registry.js";
import { AppDataMigrationRunner } from "../../../../src/app-data-migrations/app-data-migration-runner.js";
import type {
  AppDataMigrationRecordRepositoryLike,
  AppDataMigrationRecordSnapshot,
} from "../../../../src/app-data-migrations/domain/app-data-migration-types.js";
import { applyCapabilityReadiness, markCapabilitiesPending } from "../../../../src/startup/app-data-capability-readiness.js";
import { TokenUsageRunStore } from "../../../../src/token-usage/providers/token-usage-run-store.js";

/**
 * Capability readiness end to end (autobyteus-280, REQ-006): the registered migrations' declarations, the runner's
 * answer, the one startup owner, and the features each capability holds back. Synthesized data only (TESTING.md).
 */

/** The step that history reads wait for: run records into runtime models. */
const TOKEN_USAGE_MIGRATION_ID = "20261223_token_usage_earlier_usage_rows";
/** A registered migration that declares no capability. */
const UNRELATED_MIGRATION_ID = "20261130_message_sender_marks";

class RecordedStatuses implements Pick<AppDataMigrationRecordRepositoryLike, "listRecords"> {
  readonly records: AppDataMigrationRecordSnapshot[] = [];
  succeeded(migrationId: string): void {
    this.records.push({
      migrationId, displayName: migrationId, status: "SUCCEEDED", attempts: 1, startedAt: new Date(),
      completedAt: new Date(), summary: "Scanned 0; migrated 0; skipped 0; failed 0.", errorMessage: null, logPath: null,
    });
  }
  async listRecords() { return this.records; }
}

const applyRunnerAnswer = async (statuses: RecordedStatuses) => {
  const runner = new AppDataMigrationRunner(new AppDataMigrationRegistry(), statuses as unknown as AppDataMigrationRecordRepositoryLike);
  applyCapabilityReadiness(await runner.capabilityReadiness());
};

describe("app-data capability readiness", () => {
  beforeEach(() => markCapabilitiesPending());
  afterEach(() => {
    vi.restoreAllMocks();
    applyCapabilityReadiness({ token_usage_history: true, application_storage: true, application_memory: true });
  });

  it("refuses token-usage history reads and existing-run restore with the unchanged codes while its migration is pending, and serves them once it has succeeded (AC-003)", async () => {
    const statuses = new RecordedStatuses();
    statuses.succeeded(UNRELATED_MIGRATION_ID);
    const repository = {
      listByRunIds: vi.fn(async () => []),
      listAttributionsByRunIds: vi.fn(async () => []),
    };
    const store = new TokenUsageRunStore(repository as never, {} as never, {} as never);

    await applyRunnerAnswer(statuses);
    await expect(store.listRuns(["run-1"])).rejects.toMatchObject({ code: "TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED" });
    await expect(store.assertAgentOrgRecordsReady({ orgRunId: "org-1", agentRunIds: ["run-1"] }))
      .rejects.toMatchObject({ cause: expect.objectContaining({ code: "TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED" }) });
    expect(repository.listByRunIds).not.toHaveBeenCalled();

    statuses.succeeded(TOKEN_USAGE_MIGRATION_ID);
    await applyRunnerAnswer(statuses);
    await expect(store.listRuns(["run-1"])).resolves.toEqual([]);
    await expect(store.assertAgentOrgRecordsReady({ orgRunId: "org-1", agentRunIds: ["run-1"] })).resolves.toBeUndefined();
  });
});
