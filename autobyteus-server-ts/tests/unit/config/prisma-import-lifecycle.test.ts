import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initializePrisma, shutdownPrisma } from "repository_prisma";

const factoryHarness = vi.hoisted(() => ({
  createConfiguredPrismaClient: vi.fn(),
}));

vi.mock("../../../src/config/prisma-client-factory.js", () => factoryHarness);

import { SqlTokenUsageRunRepository } from "../../../src/token-usage/repositories/sql/token-usage-run-repository.js";
import { TokenUsageRunStore } from "../../../src/token-usage/providers/token-usage-run-store.js";
import { AppDataMigrationRecordRepository } from "../../../src/app-data-migrations/repositories/app-data-migration-record-repository.js";

describe("Prisma import lifecycle", () => {
  beforeEach(async () => {
    await shutdownPrisma();
    factoryHarness.createConfiguredPrismaClient.mockReset();
    factoryHarness.createConfiguredPrismaClient.mockImplementation(() => {
      throw new Error("configured Prisma acquisition attempted");
    });
  });

  afterEach(async () => {
    await shutdownPrisma();
  });

  it("imports and constructs database owners without acquiring runtime configuration", () => {
    new SqlTokenUsageRunRepository();
    new TokenUsageRunStore();
    new AppDataMigrationRecordRepository();

    expect(factoryHarness.createConfiguredPrismaClient).not.toHaveBeenCalled();
  });

  it("acquires the configured client only on the migration record repository's first database operation", async () => {
    await expect(new AppDataMigrationRecordRepository().getRecord("migration-1")).rejects.toThrow("configured Prisma acquisition attempted");
    expect(factoryHarness.createConfiguredPrismaClient).toHaveBeenCalledOnce();
  });

  it("uses the explicitly initialized repository_prisma lifecycle for default token repositories and stores", async () => {
    const datasourceUrl = process.env.DATABASE_URL;
    expect(datasourceUrl).toBeTruthy();
    await initializePrisma({ datasourceUrl });

    await new SqlTokenUsageRunRepository().listByRunIds(["run-a"]);
    await new TokenUsageRunStore().listRuns(["run-b"]);
    await new TokenUsageRunStore().listTeamRuns(["run-c"]);

    expect(factoryHarness.createConfiguredPrismaClient).not.toHaveBeenCalled();
  });
});
