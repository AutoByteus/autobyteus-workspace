import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import { AppDataMigrationRunner } from "../../../src/app-data-migrations/app-data-migration-runner.js";
import type {
  AppDataCapability,
  AppDataMigrationDefinition,
  AppDataMigrationRecordRepositoryLike,
  AppDataMigrationRecordSnapshot,
} from "../../../src/app-data-migrations/domain/app-data-migration-types.js";
import {
  AppDataMigrationDuplicateRunError,
  AppDataMigrationRecoveryAction,
  AppDataMigrationRestartRequiredError,
} from "../../../src/app-data-migrations/domain/app-data-migration-types.js";

class InMemoryMigrationRepository implements AppDataMigrationRecordRepositoryLike {
  records = new Map<string, AppDataMigrationRecordSnapshot>();

  async getRecord(migrationId: string) {
    return this.records.get(migrationId) ?? null;
  }

  async listRecords() {
    return Array.from(this.records.values());
  }

  async markRunning(input: { migrationId: string; displayName: string; startedAt: Date }) {
    const previous = this.records.get(input.migrationId);
    const record: AppDataMigrationRecordSnapshot = {
      migrationId: input.migrationId,
      displayName: input.displayName,
      status: "RUNNING",
      attempts: (previous?.attempts ?? 0) + 1,
      startedAt: input.startedAt,
      completedAt: null,
      summary: null,
      errorMessage: null,
      logPath: null,
    };
    this.records.set(input.migrationId, record);
    return record;
  }

  async complete(input: {
    migrationId: string;
    displayName: string;
    status: "SUCCEEDED" | "FAILED" | "SUCCEEDED_WITH_WARNINGS";
    completedAt: Date;
    summary: string;
    errorMessage: string | null;
    logPath: string | null;
  }) {
    const previous = this.records.get(input.migrationId);
    const record: AppDataMigrationRecordSnapshot = {
      migrationId: input.migrationId,
      displayName: input.displayName,
      status: input.status,
      attempts: previous?.attempts ?? 1,
      startedAt: previous?.startedAt ?? null,
      completedAt: input.completedAt,
      summary: input.summary,
      errorMessage: input.errorMessage,
      logPath: input.logPath,
    };
    this.records.set(input.migrationId, record);
    return record;
  }

  async markFailed(input: {
    migrationId: string;
    displayName: string;
    completedAt: Date;
    summary: string;
    errorMessage: string;
    logPath: string | null;
  }) {
    return this.complete({ ...input, status: "FAILED" });
  }
}

const createDefinition = (
  id: string,
  execute: AppDataMigrationDefinition["execute"],
  prerequisiteMigrationIds: readonly string[] = [],
): AppDataMigrationDefinition => ({
  id,
  displayName: `Migration ${id}`,
  description: "test migration",
  requiredOnStartup: true,
  prerequisiteMigrationIds,
  execute,
});

let tempDir: string;

const summary = {
  scannedCount: 0,
  migratedCount: 0,
  skippedCount: 0,
  failedCount: 0,
  details: [],
};
const persistedSummary = "Scanned 0; migrated 0; skipped 0; failed 0.";

describe("AppDataMigrationRunner", () => {
  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-migration-runner-"));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("rejects true duplicate concurrent retry attempts", async () => {
    let release!: () => void;
    let markStarted!: () => void;
    const blocking = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    const repository = new InMemoryMigrationRepository();
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("m1", async () => {
          markStarted();
          await blocking;
          return { status: "SUCCEEDED", summary };
        }),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const first = runner.runMigration("m1");
    await started;
    await expect(runner.runMigration("m1")).rejects.toBeInstanceOf(AppDataMigrationDuplicateRunError);
    release();
    await expect(first).resolves.toMatchObject({ status: "SUCCEEDED" });
    expect((await repository.getRecord("m1"))?.attempts).toBe(1);
  });

  // autobyteus-708 R2-a: under one live server process per data root (MP-001), a RUNNING record this process is not running
  // (no `inFlight` entry) was left by a process that is gone: it runs again at once, whenever it started.
  it("runs a RUNNING record again when no run of this process holds it, and its log names the resume", async () => {
    const repository = new InMemoryMigrationRepository();
    repository.records.set("m1", {
      migrationId: "m1",
      displayName: "Migration m1",
      status: "RUNNING",
      attempts: 1,
      startedAt: new Date(),
      completedAt: null,
      summary: null,
      errorMessage: null,
      logPath: null,
    });
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("m1", async () => ({ status: "SUCCEEDED", summary })),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const result = await runner.runMigration("m1");

    expect(result.status).toBe("SUCCEEDED");
    expect(result.attempts).toBe(2);
    expect(await fs.readFile(result.logPath!, "utf-8")).toContain("resumed=after an interrupted start");
  });

  it("resumes an interrupted migration first at start-up, in its registered order, before every later migration", async () => {
    const order: string[] = [];
    const repository = new InMemoryMigrationRepository();
    repository.records.set("interrupted", {
      migrationId: "interrupted",
      displayName: "Migration interrupted",
      status: "RUNNING",
      attempts: 1,
      startedAt: new Date(),
      completedAt: null,
      summary: null,
      errorMessage: null,
      logPath: null,
    });
    const step = (id: string) => createDefinition(id, async () => { order.push(id); return { status: "SUCCEEDED", summary }; });
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([step("earlier"), step("interrupted"), step("later")]),
      repository,
      { logsDir: tempDir },
    );
    repository.records.set("earlier", {
      migrationId: "earlier", displayName: "Migration earlier", status: "SUCCEEDED", attempts: 1,
      startedAt: new Date(), completedAt: new Date(), summary: persistedSummary, errorMessage: null, logPath: null,
    });

    await expect(runner.runPending()).resolves.toMatchObject([
      { migrationId: "earlier", status: "SUCCEEDED", attempts: 1 },
      { migrationId: "interrupted", status: "SUCCEEDED", attempts: 2, recoveryAction: AppDataMigrationRecoveryAction.NONE },
      { migrationId: "later", status: "SUCCEEDED", attempts: 1 },
    ]);
    expect(order).toEqual(["interrupted", "later"]);
  });

  it("refuses runMigration for a migration this process's start-up pass is running", async () => {
    let release!: () => void;
    let markStarted!: () => void;
    const blocking = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    const repository = new InMemoryMigrationRepository();
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("m1", async () => { markStarted(); await blocking; return { status: "SUCCEEDED", summary }; }),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const pass = runner.runPending();
    await started;
    await expect(runner.runMigration("m1")).rejects.toBeInstanceOf(AppDataMigrationDuplicateRunError);
    release();
    await expect(pass).resolves.toMatchObject([{ migrationId: "m1", status: "SUCCEEDED", attempts: 1 }]);
  });

  it("answers NONE for a migration this process is running, for either execution policy", async () => {
    for (const executionPolicy of ["ANYTIME", "STARTUP_ONLY"] as const) {
      let release!: () => void;
      let markStarted!: () => void;
      const blocking = new Promise<void>((resolve) => { release = resolve; });
      const started = new Promise<void>((resolve) => { markStarted = resolve; });
      const runner = new AppDataMigrationRunner(
        new AppDataMigrationRegistry([{
          ...createDefinition("m1", async () => { markStarted(); await blocking; return { status: "SUCCEEDED", summary }; }),
          executionPolicy,
        }]),
        new InMemoryMigrationRepository(),
        { logsDir: tempDir },
      );

      const run = executionPolicy === "ANYTIME" ? runner.runMigration("m1") : runner.runPending();
      await started;
      await expect(runner.listStatuses()).resolves.toMatchObject([{
        migrationId: "m1", status: "RUNNING", recoveryAction: AppDataMigrationRecoveryAction.NONE, canRetry: false,
      }]);
      release();
      await run;
    }
  });

  it("lists registered migrations that do not have DB records", async () => {
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("m1", async () => ({ status: "SUCCEEDED", summary })),
      ]),
      new InMemoryMigrationRepository(),
      { logsDir: tempDir },
    );

    await expect(runner.listStatuses()).resolves.toMatchObject([
      {
        migrationId: "m1",
        status: "NOT_RUN",
        attempts: 0,
        recoveryAction: AppDataMigrationRecoveryAction.MANUAL_RETRY,
        canRetry: true,
      },
    ]);
  });

  it("classifies public recovery from execution policy, scheduling and status; an interrupted RUNNING record as FAILED", async () => {
    const repository = new InMemoryMigrationRepository();
    const startedAt = new Date();
    const persist = (
      migrationId: string,
      status: AppDataMigrationRecordSnapshot["status"],
      startedAt: Date | null = null,
    ) => repository.records.set(migrationId, {
      migrationId,
      displayName: `Migration ${migrationId}`,
      status,
      attempts: 1,
      startedAt,
      completedAt: status === "RUNNING" ? null : new Date(),
      summary: null,
      errorMessage: null,
      logPath: null,
    });

    persist("anytime-failed", "FAILED");
    persist("anytime-warning", "SUCCEEDED_WITH_WARNINGS");
    persist("anytime-interrupted", "RUNNING", startedAt);
    persist("anytime-succeeded", "SUCCEEDED");
    persist("startup-failed", "FAILED");
    persist("startup-interrupted", "RUNNING", startedAt);
    persist("startup-warning", "SUCCEEDED_WITH_WARNINGS");
    persist("startup-succeeded", "SUCCEEDED");
    persist("startup-unscheduled", "FAILED");

    const definitions = [
      createDefinition("anytime-not-run", vi.fn()),
      createDefinition("anytime-failed", vi.fn()),
      createDefinition("anytime-warning", vi.fn()),
      createDefinition("anytime-interrupted", vi.fn()),
      createDefinition("anytime-succeeded", vi.fn()),
      ...[
        "startup-not-run",
        "startup-failed",
        "startup-interrupted",
        "startup-warning",
        "startup-succeeded",
      ].map((id) => ({
        ...createDefinition(id, vi.fn()),
        executionPolicy: "STARTUP_ONLY" as const,
      })),
      {
        ...createDefinition("startup-unscheduled", vi.fn()),
        requiredOnStartup: false,
        executionPolicy: "STARTUP_ONLY" as const,
      },
    ];
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry(definitions),
      repository,
      { logsDir: tempDir },
    );

    const publicRecovery = Object.fromEntries(
      (await runner.listStatuses()).map(({ migrationId, recoveryAction, canRetry }) => [
        migrationId,
        { recoveryAction, canRetry },
      ]),
    );

    const manual = {
      recoveryAction: AppDataMigrationRecoveryAction.MANUAL_RETRY,
      canRetry: true,
    };
    const restart = {
      recoveryAction: AppDataMigrationRecoveryAction.RESTART_TO_RETRY,
      canRetry: false,
    };
    const none = {
      recoveryAction: AppDataMigrationRecoveryAction.NONE,
      canRetry: false,
    };
    expect(publicRecovery).toEqual({
      "anytime-not-run": manual,
      "anytime-failed": manual,
      "anytime-warning": manual,
      "anytime-interrupted": manual,
      "anytime-succeeded": none,
      "startup-not-run": restart,
      "startup-failed": restart,
      "startup-interrupted": restart,
      "startup-warning": none,
      "startup-succeeded": none,
      "startup-unscheduled": none,
    });
  });

  it("requires restart for manual execution of a startup-only migration", async () => {
    const execute = vi.fn(async () => ({ status: "SUCCEEDED" as const, summary }));
    const definition = {
      ...createDefinition("startup-only", execute),
      executionPolicy: "STARTUP_ONLY" as const,
    };
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([definition]),
      new InMemoryMigrationRepository(),
      { logsDir: tempDir },
    );

    await expect(runner.listStatuses()).resolves.toMatchObject([{
      migrationId: "startup-only",
      status: "NOT_RUN",
      recoveryAction: AppDataMigrationRecoveryAction.RESTART_TO_RETRY,
      canRetry: false,
    }]);
    await expect(runner.runMigration("startup-only"))
      .rejects.toBeInstanceOf(AppDataMigrationRestartRequiredError);
    expect(execute).not.toHaveBeenCalled();
    await expect(runner.runPending()).resolves.toMatchObject([
      {
        migrationId: "startup-only",
        status: "SUCCEEDED",
        recoveryAction: AppDataMigrationRecoveryAction.NONE,
        canRetry: false,
      },
    ]);
  });

  it.each(["FAILED", "RUNNING"] as const)(
    "retries a startup-only %s record only through the next ordinary startup",
    async (status) => {
      const execute = vi.fn(async () => ({ status: "SUCCEEDED" as const, summary }));
      const repository = new InMemoryMigrationRepository();
      repository.records.set("startup-retry", {
        migrationId: "startup-retry",
        displayName: "Migration startup-retry",
        status,
        attempts: 1,
        startedAt: new Date(Date.now() - 10_000),
        completedAt: status === "FAILED" ? new Date() : null,
        summary: null,
        errorMessage: status === "FAILED" ? "prior startup failed" : null,
        logPath: null,
      });
      const definition = {
        ...createDefinition("startup-retry", execute),
        executionPolicy: "STARTUP_ONLY" as const,
      };
      const runner = new AppDataMigrationRunner(
        new AppDataMigrationRegistry([definition]),
        repository,
        { logsDir: tempDir },
      );

      await expect(runner.listStatuses()).resolves.toMatchObject([{
        migrationId: "startup-retry",
        status,
        attempts: 1,
        recoveryAction: AppDataMigrationRecoveryAction.RESTART_TO_RETRY,
        canRetry: false,
      }]);
      await expect(runner.runMigration("startup-retry"))
        .rejects.toBeInstanceOf(AppDataMigrationRestartRequiredError);
      await expect(runner.runPending()).resolves.toMatchObject([{
        migrationId: "startup-retry",
        status: "SUCCEEDED",
        attempts: 2,
        recoveryAction: AppDataMigrationRecoveryAction.NONE,
        canRetry: false,
      }]);
      expect(execute).toHaveBeenCalledOnce();
    },
  );

  it("keeps a startup-only warning terminal without advertising recovery", async () => {
    const execute = vi.fn();
    const repository = new InMemoryMigrationRepository();
    repository.records.set("startup-warning", {
      migrationId: "startup-warning",
      displayName: "Migration startup-warning",
      status: "SUCCEEDED_WITH_WARNINGS",
      attempts: 1,
      startedAt: new Date(),
      completedAt: new Date(),
      summary: persistedSummary,
      errorMessage: "bounded terminal warning",
      logPath: null,
    });
    const definition = {
      ...createDefinition("startup-warning", execute),
      executionPolicy: "STARTUP_ONLY" as const,
    };
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([definition]),
      repository,
      { logsDir: tempDir },
    );

    const terminalWarning = {
      migrationId: "startup-warning",
      status: "SUCCEEDED_WITH_WARNINGS",
      attempts: 1,
      recoveryAction: AppDataMigrationRecoveryAction.NONE,
      canRetry: false,
    };
    await expect(runner.listStatuses()).resolves.toMatchObject([terminalWarning]);
    await expect(runner.runPending()).resolves.toMatchObject([terminalWarning]);
    expect(execute).not.toHaveBeenCalled();
  });

  it("does not rewrite terminal missing-tree and typed-token warning details on later pending runs", async () => {
    const execute = vi.fn(async () => ({
      status: "SUCCEEDED_WITH_WARNINGS" as const,
      summary: {
        scannedCount: 2,
        migratedCount: 0,
        skippedCount: 0,
        failedCount: 2,
        details: [{
          itemId: "FAILED_MISSING_TEAM_EXECUTION_TREE",
          status: "FAILED" as const,
          message: "Count: 1. Source remains unchanged.",
        }, {
          itemId: "FAILED_TOKEN_DATA_REJECTION",
          status: "FAILED" as const,
          message: "Count: 1. Root remains locally unavailable.",
        }],
      },
      errorMessage: "Two root-local items were not migrated.",
    }));
    const repository = new InMemoryMigrationRepository();
    const definition = {
      ...createDefinition("startup-warning-transition", execute),
      executionPolicy: "STARTUP_ONLY" as const,
    };
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([definition]),
      repository,
      { logsDir: tempDir },
    );

    await expect(runner.runPending()).resolves.toMatchObject([{
      migrationId: definition.id,
      status: "SUCCEEDED_WITH_WARNINGS",
      attempts: 1,
      recoveryAction: AppDataMigrationRecoveryAction.NONE,
    }]);
    const terminalRecord = structuredClone(await repository.getRecord(definition.id));
    await expect(runner.runPending()).resolves.toMatchObject([{
      migrationId: definition.id,
      status: "SUCCEEDED_WITH_WARNINGS",
      attempts: 1,
      recoveryAction: AppDataMigrationRecoveryAction.NONE,
    }]);

    expect(execute).toHaveBeenCalledOnce();
    expect(await repository.getRecord(definition.id)).toEqual(terminalRecord);
    expect(terminalRecord).toMatchObject({
      attempts: 1,
      startedAt: expect.any(Date),
      completedAt: expect.any(Date),
      logPath: expect.any(String),
    });
  });

  it("attempts, persists, and returns every required result without an aggregate startup throw", async () => {
    const repository = new InMemoryMigrationRepository();
    const executions: string[] = [];
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("m-fail", async () => {
          executions.push("m-fail");
          return {
            status: "FAILED",
            summary: { ...summary, failedCount: 1 },
            errorMessage: "failed item",
          };
        }),
        createDefinition("m-success", async () => {
          executions.push("m-success");
          return { status: "SUCCEEDED", summary };
        }),
        createDefinition("m-throws", async () => {
          executions.push("m-throws");
          throw new Error("definition crashed");
        }),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const results = await runner.runPending();

    expect(executions).toEqual(["m-fail", "m-success", "m-throws"]);
    expect(results.map(({ migrationId, status }) => ({ migrationId, status })))
      .toEqual([
        { migrationId: "m-fail", status: "FAILED" },
        { migrationId: "m-success", status: "SUCCEEDED" },
        { migrationId: "m-throws", status: "FAILED" },
      ]);
    expect((await repository.getRecord("m-fail"))?.errorMessage).toBe("failed item");
    expect((await repository.getRecord("m-success"))?.status).toBe("SUCCEEDED");
    expect((await repository.getRecord("m-throws"))?.errorMessage).toBe("definition crashed");
  });

  it("blocks a failed dependent before attempt creation and continues independent migrations", async () => {
    const repository = new InMemoryMigrationRepository();
    const dependent = vi.fn(async () => ({ status: "SUCCEEDED" as const, summary }));
    const independent = vi.fn(async () => ({ status: "SUCCEEDED" as const, summary }));
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("prerequisite", async () => ({
          status: "FAILED",
          summary: { ...summary, failedCount: 1 },
          errorMessage: "prerequisite failed",
        })),
        createDefinition("dependent", dependent, ["prerequisite"]),
        createDefinition("independent", independent),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const results = await runner.runPending();

    expect(results).toMatchObject([
      { migrationId: "prerequisite", status: "FAILED", attempts: 1 },
      {
        migrationId: "dependent",
        status: "NOT_RUN",
        attempts: 0,
        errorMessage: expect.stringContaining("APP_DATA_MIGRATION_PREREQUISITE_INCOMPLETE"),
      },
      { migrationId: "independent", status: "SUCCEEDED", attempts: 1 },
    ]);
    expect(dependent).not.toHaveBeenCalled();
    expect(independent).toHaveBeenCalledOnce();
    expect(await repository.getRecord("dependent")).toBeNull();
  });

  it.each(["SUCCEEDED", "SUCCEEDED_WITH_WARNINGS"] as const)(
    "admits a dependent when its prerequisite is %s",
    async (status) => {
      const repository = new InMemoryMigrationRepository();
      repository.records.set("prerequisite", {
        migrationId: "prerequisite",
        displayName: "Migration prerequisite",
        status,
        attempts: 1,
        startedAt: new Date(),
        completedAt: new Date(),
        summary: persistedSummary,
        errorMessage: null,
        logPath: null,
      });
      const dependent = vi.fn(async () => ({ status: "SUCCEEDED" as const, summary }));
      const runner = new AppDataMigrationRunner(
        new AppDataMigrationRegistry([
          createDefinition("prerequisite", async () => ({ status: "SUCCEEDED", summary })),
          createDefinition("dependent", dependent, ["prerequisite"]),
        ]),
        repository,
        { logsDir: tempDir },
      );

      await expect(runner.runMigration("dependent")).resolves.toMatchObject({
        status: "SUCCEEDED",
        attempts: 1,
      });
      expect(dependent).toHaveBeenCalledOnce();
    },
  );

  it.each(["FAILED", "RUNNING", "NOT_RUN"] as const)(
    "rejects manual dependent execution when its prerequisite is %s",
    async (status) => {
      const repository = new InMemoryMigrationRepository();
      if (status !== "NOT_RUN") {
        repository.records.set("prerequisite", {
          migrationId: "prerequisite",
          displayName: "Migration prerequisite",
          status,
          attempts: 1,
          startedAt: new Date(),
          completedAt: status === "RUNNING" ? null : new Date(),
          summary: null,
          errorMessage: null,
          logPath: null,
        });
      }
      const dependent = vi.fn(async () => ({ status: "SUCCEEDED" as const, summary }));
      const runner = new AppDataMigrationRunner(
        new AppDataMigrationRegistry([
          createDefinition("prerequisite", async () => ({ status: "SUCCEEDED", summary })),
          createDefinition("dependent", dependent, ["prerequisite"]),
        ]),
        repository,
        { logsDir: tempDir },
      );

      await expect(runner.runMigration("dependent")).rejects.toMatchObject({
        name: "AppDataMigrationPrerequisiteError",
        migrationId: "dependent",
        incomplete: [{ migrationId: "prerequisite", status }],
      });
      expect(dependent).not.toHaveBeenCalled();
      expect(await repository.getRecord("dependent")).toBeNull();
    },
  );

  it("rejects invalid prerequisite topology at registry construction", () => {
    expect(() => new AppDataMigrationRegistry([
      createDefinition("dependent", async () => ({ status: "SUCCEEDED", summary }), ["later"]),
      createDefinition("later", async () => ({ status: "SUCCEEDED", summary })),
    ])).toThrow("must be registered earlier");
    expect(() => new AppDataMigrationRegistry([
      createDefinition("one", async () => ({ status: "SUCCEEDED", summary })),
      createDefinition("one", async () => ({ status: "SUCCEEDED", summary })),
    ])).toThrow("Duplicate app data migration ID");
    expect(() => new AppDataMigrationRegistry([
      createDefinition("one", async () => ({ status: "SUCCEEDED", summary })),
      createDefinition("two", async () => ({ status: "SUCCEEDED", summary }), ["one", "one"]),
    ])).toThrow("repeats prerequisite");
  });

  it("accepts persisted SUCCEEDED and SUCCEEDED_WITH_WARNINGS results without rerunning them", async () => {
    const repository = new InMemoryMigrationRepository();
    const executeSucceeded = vi.fn();
    const executeWarnings = vi.fn();
    for (const [migrationId, status] of [
      ["m-success", "SUCCEEDED"],
      ["m-warning", "SUCCEEDED_WITH_WARNINGS"],
    ] as const) {
      repository.records.set(migrationId, {
        migrationId,
        displayName: `Migration ${migrationId}`,
        status,
        attempts: 1,
        startedAt: new Date(),
        completedAt: new Date(),
        summary: persistedSummary,
        errorMessage: null,
        logPath: null,
      });
    }
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("m-success", executeSucceeded),
        createDefinition("m-warning", executeWarnings),
      ]),
      repository,
      { logsDir: tempDir },
    );

    await expect(runner.runPending()).resolves.toMatchObject([
      { migrationId: "m-success", status: "SUCCEEDED" },
      { migrationId: "m-warning", status: "SUCCEEDED_WITH_WARNINGS" },
    ]);
    expect(executeSucceeded).not.toHaveBeenCalled();
    expect(executeWarnings).not.toHaveBeenCalled();
  });

  it("answers a capability ready only when every migration holding it back has succeeded", async () => {
    const repository = new InMemoryMigrationRepository();
    const record = (migrationId: string, status: AppDataMigrationRecordSnapshot["status"]) => repository.records.set(migrationId, {
      migrationId, displayName: migrationId, status, attempts: 1, startedAt: new Date(), completedAt: new Date(),
      summary: persistedSummary, errorMessage: null, logPath: null,
    });
    const holding = (id: string, capability: AppDataCapability): AppDataMigrationDefinition =>
      ({ ...createDefinition(id, vi.fn()), holdsBackCapabilities: [capability] });
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        holding("m-history-a", "token_usage_history"),
        holding("m-history-b", "token_usage_history"),
        createDefinition("m-unrelated", vi.fn()),
      ]),
      repository,
      { logsDir: tempDir },
    );

    // Not run yet: held back. A capability no registered migration declares is ready.
    await expect(runner.capabilityReadiness()).resolves.toEqual({ token_usage_history: false, custom_llm_providers: true, node_identity: true, memory_sync: true });
    record("m-history-a", "SUCCEEDED");
    record("m-history-b", "FAILED");
    await expect(runner.capabilityReadiness()).resolves.toEqual({ token_usage_history: false, custom_llm_providers: true, node_identity: true, memory_sync: true });
    record("m-history-b", "RUNNING");
    await expect(runner.capabilityReadiness()).resolves.toEqual({ token_usage_history: false, custom_llm_providers: true, node_identity: true, memory_sync: true });
    record("m-history-b", "SUCCEEDED_WITH_WARNINGS");
    await expect(runner.capabilityReadiness()).resolves.toEqual({ token_usage_history: true, custom_llm_providers: true, node_identity: true, memory_sync: true });
  });

  it("registers the token-usage, custom-provider, node-identity and Memory Sync migrations as the holders of their capabilities", () => {
    const holders = new AppDataMigrationRegistry().listDefinitions()
      .filter((definition) => (definition.holdsBackCapabilities ?? []).length > 0)
      .map((definition) => [definition.id, definition.holdsBackCapabilities]);
    expect(holders).toEqual([
      ["20260819_token_usage_run_records_v1", ["token_usage_history"]],
      ["20260803_custom_provider_readable_identity", ["custom_llm_providers"]],
      ["20261024_node_identity_file_name", ["node_identity"]],
      ["20261024_memory_sync_source_id_names", ["memory_sync"]],
    ]);
  });

  it("exposes warning results for manual retry and records a successful retry attempt", async () => {
    let attempt = 0;
    const repository = new InMemoryMigrationRepository();
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("cleanup-warning", async () => {
          attempt += 1;
          return attempt === 1
            ? {
                status: "SUCCEEDED_WITH_WARNINGS",
                summary: { ...summary, migratedCount: 1, failedCount: 1 },
                errorMessage: "one retained file requires retry",
              }
            : { status: "SUCCEEDED", summary: { ...summary, migratedCount: 1 } };
        }),
      ]),
      repository,
      { logsDir: tempDir },
    );

    await expect(runner.runPending()).resolves.toMatchObject([
      {
        migrationId: "cleanup-warning",
        status: "SUCCEEDED_WITH_WARNINGS",
        recoveryAction: AppDataMigrationRecoveryAction.MANUAL_RETRY,
        canRetry: true,
        attempts: 1,
      },
    ]);
    await expect(runner.runMigration("cleanup-warning")).resolves.toMatchObject({
      migrationId: "cleanup-warning",
      status: "SUCCEEDED",
      canRetry: false,
      attempts: 2,
    });
  });

  it("persists only the canonical summary while preserving the full attempt log", async () => {
    const executionSummary = {
      scannedCount: 158_025,
      migratedCount: 1_283,
      skippedCount: 17,
      failedCount: 2,
      details: [
        {
          itemId: "item-1",
          filePath: "/source/item-1.json",
          status: "MIGRATED" as const,
          message: "Migrated item",
        },
        {
          itemId: "item-2",
          status: "FAILED" as const,
          message: "Could not migrate item",
          backupPath: "/backup/item-2.json",
        },
      ],
    };
    const repository = new InMemoryMigrationRepository();
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("fan-out", async () => ({
          status: "SUCCEEDED_WITH_WARNINGS",
          summary: executionSummary,
          errorMessage: "two items need review",
        })),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const result = await runner.runMigration("fan-out");
    const record = await repository.getRecord("fan-out");
    const log = await fs.readFile(result.logPath!, "utf-8");

    expect(record?.summary).toBe(
      "Scanned 158025; migrated 1283; skipped 17; failed 2.",
    );
    expect(result.summary).toBe(record?.summary);
    expect(log).toBe([
      "migrationId=fan-out",
      "displayName=Migration fan-out",
      'statusSummary={"scannedCount":158025,"migratedCount":1283,"skippedCount":17,"failedCount":2}',
      "error=two items need review",
      "details=",
      JSON.stringify(executionSummary.details[0]),
      JSON.stringify(executionSummary.details[1]),
      "",
    ].join("\n"));
  });

  it("stores and logs the canonical zero-count summary for a thrown failure", async () => {
    const repository = new InMemoryMigrationRepository();
    const runner = new AppDataMigrationRunner(
      new AppDataMigrationRegistry([
        createDefinition("throws", async () => {
          throw new Error("definition crashed");
        }),
      ]),
      repository,
      { logsDir: tempDir },
    );

    const result = await runner.runMigration("throws");
    const log = await fs.readFile(result.logPath!, "utf-8");

    expect(result).toMatchObject({
      status: "FAILED",
      summary: persistedSummary,
      errorMessage: "definition crashed",
    });
    expect(log).toBe([
      "migrationId=throws",
      "displayName=Migration throws",
      'statusSummary={"scannedCount":0,"migratedCount":0,"skippedCount":0,"failedCount":0}',
      "error=definition crashed",
      "details=",
      "",
    ].join("\n"));
  });

});
