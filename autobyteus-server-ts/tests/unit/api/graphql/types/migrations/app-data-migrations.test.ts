import "reflect-metadata";
import { buildSchema } from "type-graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppDataMigrationRecoveryAction } from "../../../../../../src/app-data-migrations/domain/app-data-migration-types.js";

const runnerMock = vi.hoisted(() => ({
  listStatuses: vi.fn(),
  runMigration: vi.fn(),
  capabilityReadiness: vi.fn(),
}));
const rebuildTeamRunCatalog = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock("../../../../../../src/app-data-migrations/app-data-migration-runner.js", () => ({
  getAppDataMigrationRunner: () => runnerMock,
}));
vi.mock("../../../../../../src/run-history/services/root-run-package-readiness-index.js", () => ({
  RootRunPackageReadinessIndex: class {
    rebuild = rebuildTeamRunCatalog;
  },
}));

import { AppDataMigrationResolver } from "../../../../../../src/api/graphql/types/app-data-migrations.js";
import { TokenUsageCapability } from "../../../../../../src/token-usage/providers/token-usage-capability.js";
import { isApplicationStorageReady } from "../../../../../../src/application-storage/application-storage-capability.js";
import { applyCapabilityReadiness } from "../../../../../../src/startup/app-data-capability-readiness.js";

const PEERS_MIGRATION_ID = "20261201_peers_to_node_keys";
const retried = (migrationId: string, status: "SUCCEEDED" | "SUCCEEDED_WITH_WARNINGS" | "FAILED") => ({
  migrationId,
  displayName: `Migration ${migrationId}`,
  description: "test migration",
  status,
  requiredOnStartup: true,
  recoveryAction: AppDataMigrationRecoveryAction.MANUAL_RETRY,
  canRetry: status !== "SUCCEEDED",
  attempts: 2,
  startedAt: null,
  completedAt: null,
  summary: "Scanned 1; migrated 1; skipped 0; failed 0.",
  errorMessage: null,
  logPath: null,
});

describe("AppDataMigrationResolver", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    runnerMock.capabilityReadiness.mockResolvedValue({ token_usage_history: true, application_storage: true, application_memory: true });
  });

  it("publishes the runner-owned recovery action and derived retry capability through GraphQL", async () => {
    runnerMock.listStatuses.mockResolvedValue([{
      migrationId: "startup-only-failed",
      displayName: "Startup-only migration",
      description: "Runs during startup",
      status: "FAILED",
      requiredOnStartup: true,
      recoveryAction: AppDataMigrationRecoveryAction.RESTART_TO_RETRY,
      canRetry: false,
      attempts: 1,
      startedAt: null,
      completedAt: new Date("2026-08-20T10:00:00.000Z"),
      summary: "Scanned 1; migrated 0; skipped 0; failed 1.",
      errorMessage: "retry at startup",
      logPath: null,
    }]);
    const schema = await buildSchema({
      resolvers: [AppDataMigrationResolver],
      validate: false,
    });

    const recordType = schema.getType("AppDataMigrationRecordObject");
    expect(recordType && "getFields" in recordType
      ? recordType.getFields().recoveryAction?.type.toString()
      : null).toBe("AppDataMigrationRecoveryAction!");
    expect(recordType && "getFields" in recordType
      ? recordType.getFields().summary?.type.toString()
      : null).toBe("String");
    await expect(new AppDataMigrationResolver().getAppDataMigrations()).resolves.toMatchObject([{
      migrationId: "startup-only-failed",
      recoveryAction: AppDataMigrationRecoveryAction.RESTART_TO_RETRY,
      canRetry: false,
      summary: "Scanned 1; migrated 0; skipped 0; failed 1.",
    }]);
    expect(schema.getType("AppDataMigrationRecoveryAction")?.toString())
      .toBe("AppDataMigrationRecoveryAction");
  });

  it("rebuilds compound current-package admission before a manual migration Retry completes", async () => {
    runnerMock.runMigration.mockResolvedValue({
      migrationId: PEERS_MIGRATION_ID,
      displayName: "Store paired nodes by node key",
      description: "Rewrites the stored peers",
      status: "SUCCEEDED",
      requiredOnStartup: true,
      recoveryAction: AppDataMigrationRecoveryAction.MANUAL_RETRY,
      canRetry: false,
      attempts: 2,
      startedAt: null,
      completedAt: null,
      summary: "Scanned 1; migrated 1; skipped 0; failed 0.",
      errorMessage: null,
      logPath: null,
    });

    await expect(new AppDataMigrationResolver().runAppDataMigration(
      PEERS_MIGRATION_ID,
    )).resolves.toMatchObject({ success: true });

    expect(runnerMock.runMigration).toHaveBeenCalledWith(PEERS_MIGRATION_ID);
    expect(rebuildTeamRunCatalog).toHaveBeenCalledTimes(1);
    expect(runnerMock.runMigration.mock.invocationCallOrder[0])
      .toBeLessThan(rebuildTeamRunCatalog.mock.invocationCallOrder[0]!);
  });

  it("rebuilds admission and refreshes capabilities after a retry of any migration, so it takes effect without a restart (DS-003)", async () => {
    applyCapabilityReadiness({ token_usage_history: false, application_storage: false, application_memory: true });
    runnerMock.runMigration.mockResolvedValue(retried("20261223_token_usage_earlier_usage_rows", "SUCCEEDED_WITH_WARNINGS"));

    await expect(new AppDataMigrationResolver().runAppDataMigration("20261223_token_usage_earlier_usage_rows"))
      .resolves.toMatchObject({ success: true });

    expect(rebuildTeamRunCatalog).toHaveBeenCalledTimes(1);
    expect(runnerMock.capabilityReadiness).toHaveBeenCalledTimes(1);
    expect(rebuildTeamRunCatalog.mock.invocationCallOrder[0])
      .toBeLessThan(runnerMock.capabilityReadiness.mock.invocationCallOrder[0]!);
    expect(() => new TokenUsageCapability().assertHistoricalReadReady()).not.toThrow();
    expect(isApplicationStorageReady()).toBe(true);
  });

  it("leaves admission and capabilities untouched after a failed retry", async () => {
    applyCapabilityReadiness({ token_usage_history: false, application_storage: true, application_memory: true });
    runnerMock.runMigration.mockResolvedValue(retried("20261223_token_usage_earlier_usage_rows", "FAILED"));

    await expect(new AppDataMigrationResolver().runAppDataMigration("20261223_token_usage_earlier_usage_rows"))
      .resolves.toMatchObject({ success: false });

    expect(rebuildTeamRunCatalog).not.toHaveBeenCalled();
    expect(runnerMock.capabilityReadiness).not.toHaveBeenCalled();
    expect(() => new TokenUsageCapability().assertHistoricalReadReady()).toThrow("TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED");
    applyCapabilityReadiness({ token_usage_history: true, application_storage: true, application_memory: true });
  });
});
