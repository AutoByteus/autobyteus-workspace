import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationPlatformLifecycle } from "../../../src/application-platform/runtime/application-platform-lifecycle.js";
import { ApplicationProviderCredentialReadinessAdapter } from "../../../src/application-platform/launch-configuration/application-provider-credential-readiness-adapter.js";
import { AgentRuntimeSignInReader } from "../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import { createCodexAgentRuntimeStrategy } from "../../../src/runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { ApplicationAgentToolCallLifecycle } from "../../../src/application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";
import {
  ApplicationStorageNotMigratedError,
  configureApplicationStorageCapability,
} from "../../../src/application-storage/application-storage-capability.js";

const createDependencies = () => ({
  preparation: {
    prepareWorkspaceRuntime: vi.fn(async () => undefined),
    prepareAgentCustomizations: vi.fn(async () => undefined),
    toolReadiness: { registerRequiredGroups: vi.fn(async () => undefined) },
    bootstrapBuiltInAgents: vi.fn(async () => undefined),
    definitionRuntimeReadiness: {
      prepare: vi.fn(async () => undefined),
      isApplicationReady: vi.fn((_applicationId: string) => true),
      getSetupRequiredDetail: vi.fn((_applicationId: string): string | null => null),
    },
  },
  executionReadiness: { assertReady: vi.fn() },
  bundleService: {
    getCatalogSnapshot: vi.fn(async () => ({
      applications: [
        { id: "selected-app" },
        { id: "dormant-app" },
      ],
      diagnostics: [],
      refreshedAt: "2026-07-29T10:00:00.000Z",
    })),
  },
  storageLifecycleService: {
    ensureWorkingDirectoriesPrepared: vi.fn(async () => undefined),
  },
  platformStateStore: {
    listApplicationIdsWithPlatformState: vi.fn(async () => ["dormant-app", "selected-app"]),
  },
  recoveryService: {
    resumeBindings: vi.fn(async () => [{
      applicationId: "selected-app",
      status: "RECOVERED",
      detail: null,
    }]),
  },
  availabilityService: {
    reconcileCatalogSnapshotWithPlatformState: vi.fn(),
    quarantineApplication: vi.fn(),
  },
  eventDispatchService: {
    resumePendingEventsForApplication: vi.fn(async () => undefined),
    stop: vi.fn(async () => undefined),
  },
  startupGate: {
    runStartupRecovery: vi.fn(async (work: () => Promise<void>) => work()),
  },
  selectedApplicationIds: new Set(["selected-app"]),
  agentCommunicationService: { closeAll: vi.fn(async () => undefined) },
  backendGateway: { dispose: vi.fn() },
  backendWebSocketSessionService: { dispose: vi.fn() },
  notificationHub: { closeAll: vi.fn() },
  runObserverService: { dispose: vi.fn(async () => undefined) },
  artifactDeliveryService: {
    stopAccepting: vi.fn(),
    awaitDrained: vi.fn(async () => undefined),
  },
  engineLauncher: { stopAll: vi.fn(async () => undefined) },
  executionLifecycle: {
    quiesce: vi.fn(),
    close: vi.fn(async () => undefined),
  },
  streamingService: { stopAll: vi.fn(async () => undefined) },
  applicationAgentToolCatalog: {
    initializeFromBundleSnapshot: vi.fn(),
  },
  applicationAgentToolCallLifecycle: {
    open: vi.fn(),
    quiesceAndDrainAll: vi.fn(async () => undefined),
    closeAll: vi.fn(async () => undefined),
  },
  runControl: { returnToolLaneToService: vi.fn(async () => undefined) },
  applicationAgentToolCapability: { close: vi.fn() },
});

describe("ApplicationPlatformLifecycle", () => {
  beforeEach(() => {
    configureApplicationStorageCapability(true);
  });

  it("holds Applications while the folder migration is not terminal; the rest of the server still prepares and starts (autobyteus-732 SCN-008)", async () => {
    configureApplicationStorageCapability(false);
    const dependencies = createDependencies();
    const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

    await expect(lifecycle.prepareBeforeListen()).resolves.toBeUndefined();
    expect(lifecycle.getState()).toBe("held");
    expect(lifecycle.readiness()).toEqual({ state: "unavailable", reason: lifecycle.getFailure()?.message });
    // Server-wide preparation runs; nothing of an application's storage, readiness or recovery does.
    expect(dependencies.preparation.prepareWorkspaceRuntime).toHaveBeenCalledTimes(1);
    expect(dependencies.preparation.bootstrapBuiltInAgents).toHaveBeenCalledTimes(1);
    expect(dependencies.bundleService.getCatalogSnapshot).not.toHaveBeenCalled();
    expect(dependencies.storageLifecycleService.ensureWorkingDirectoriesPrepared).not.toHaveBeenCalled();
    expect(dependencies.preparation.definitionRuntimeReadiness.prepare).not.toHaveBeenCalled();

    await expect(lifecycle.recoverAfterListen()).resolves.toBeUndefined();
    expect(dependencies.recoveryService.resumeBindings).not.toHaveBeenCalled();
    expect(dependencies.runControl.returnToolLaneToService).not.toHaveBeenCalled();
    await expect(lifecycle.awaitReady()).rejects.toBeInstanceOf(ApplicationStorageNotMigratedError);
    await expect(lifecycle.stop()).resolves.toBeUndefined();
  });

  it("awaits named readiness and recovers only the selected canonical application", async () => {
    const dependencies = createDependencies();
    const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

    expect(lifecycle.readiness()).toEqual({ state: "starting" });
    const preparation = lifecycle.prepareBeforeListen();
    expect(lifecycle.readiness()).toEqual({ state: "starting" });
    await preparation;
    expect(lifecycle.getState()).toBe("waiting_for_listener");
    expect(lifecycle.readiness()).toEqual({ state: "starting" });
    expect(dependencies.preparation.prepareWorkspaceRuntime).toHaveBeenCalledBefore(
      dependencies.preparation.prepareAgentCustomizations,
    );
    expect(dependencies.preparation.prepareAgentCustomizations).toHaveBeenCalledBefore(
      dependencies.preparation.toolReadiness.registerRequiredGroups,
    );
    expect(
      dependencies.executionReadiness.assertReady,
    ).toHaveBeenCalledAfter(
      dependencies.preparation.toolReadiness.registerRequiredGroups,
    );
    expect(
      dependencies.storageLifecycleService.ensureWorkingDirectoriesPrepared,
    ).toHaveBeenCalledExactlyOnceWith("selected-app");
    expect(
      dependencies.storageLifecycleService.ensureWorkingDirectoriesPrepared,
    ).toHaveBeenCalledBefore(
      dependencies.preparation.definitionRuntimeReadiness.prepare,
    );
    expect(dependencies.preparation.definitionRuntimeReadiness.prepare).toHaveBeenCalledTimes(1);

    const recovery = lifecycle.recoverAfterListen();
    expect(lifecycle.readiness()).toEqual({ state: "starting" });
    await recovery;
    expect(lifecycle.getState()).toBe("ready");
    expect(lifecycle.readiness()).toEqual({ state: "ready" });
    expect(dependencies.recoveryService.resumeBindings).toHaveBeenCalledWith(
      expect.objectContaining({
        applications: [{ id: "selected-app" }],
      }),
      ["selected-app"],
    );
    expect(
      dependencies.eventDispatchService.resumePendingEventsForApplication,
    ).toHaveBeenCalledTimes(1);
    expect(
      dependencies.eventDispatchService.resumePendingEventsForApplication,
    ).toHaveBeenCalledWith("selected-app");
    expect(dependencies.runControl.returnToolLaneToService)
      .toHaveBeenCalledExactlyOnceWith("selected-app");
    await expect(lifecycle.awaitReady()).resolves.toBeUndefined();
  });

  it("quarantines each selected not-ready application with readiness's setup-required detail (autobyteus-296, AC-006)", async () => {
    const dependencies = createDependencies();
    const detail = "Application setup is required: selected-app/slot:draftingTeam: Codex App Server authentication is unavailable: no logged-in account.";
    const readiness = dependencies.preparation.definitionRuntimeReadiness;
    readiness.isApplicationReady.mockImplementation((applicationId: string) => applicationId !== "selected-app");
    readiness.getSetupRequiredDetail.mockImplementation((applicationId: string) =>
      applicationId === "selected-app" ? detail : null);
    const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

    await lifecycle.prepareBeforeListen();
    await lifecycle.recoverAfterListen();

    expect(dependencies.availabilityService.quarantineApplication).toHaveBeenCalledExactlyOnceWith("selected-app", detail);
    // Only the selected catalog applications are asked; the dormant one is not.
    expect(readiness.getSetupRequiredDetail).not.toHaveBeenCalledWith("dormant-app");
    expect(dependencies.eventDispatchService.resumePendingEventsForApplication).not.toHaveBeenCalled();
    expect(dependencies.runControl.returnToolLaneToService).not.toHaveBeenCalled();
  });

  it("materializes a fresh selected application runtime cwd before definition/provider readiness", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-runtime-readiness-"));
    try {
      const dependencies = createDependencies();
      const storage = createTestApplicationStorage({
        appConfig: { getAppDataDir: () => tempRoot },
        applicationBundleService: {
          getApplicationById: vi.fn(async (applicationId: string) =>
            applicationId === "selected-app" ? { id: applicationId } : null),
        } as never,
      });
      const storageLifecycleService = storage.storageLifecycleService;
      const layout = storage.layoutOf("selected-app");
      const acquire = vi.fn();
      const release = vi.fn(async () => undefined);
      const beginAcquire = vi.fn((workspaceRootPath: string) => {
        acquire.mockImplementation(async () => {
          expect(workspaceRootPath).toBe(layout.runtimeDir);
          expect((await fs.stat(workspaceRootPath)).isDirectory()).toBe(true);
          return {
            request: vi.fn(async () => ({ requiresOpenaiAuth: false })),
          };
        });
        return { acquire, release };
      });
      const credentialReadiness = new ApplicationProviderCredentialReadinessAdapter({
        llmProviderService: { getProviderCredentialSetting: vi.fn() } as never,
        signInReader: new AgentRuntimeSignInReader([
          createCodexAgentRuntimeStrategy({ codexClientManager: { beginAcquire } as never }),
        ], () => null),
      });
      dependencies.storageLifecycleService = storageLifecycleService as never;
      dependencies.preparation.definitionRuntimeReadiness.prepare = vi.fn(async () => {
        const authority = credentialReadiness.resolveAuthority({
          runtimeKind: RuntimeKind.CODEX_APP_SERVER,
          model: {} as never,
          workspaceRootPath: layout.runtimeDir,
        });
        await expect(credentialReadiness.getReadiness(authority))
          .resolves.toEqual({ configured: true, reason: null });
        await expect(fs.access(layout.platformDatabasePath)).rejects.toThrow();
        await expect(fs.access(layout.appDatabasePath)).rejects.toThrow();
      });
      const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

      await lifecycle.prepareBeforeListen();

      expect(lifecycle.getState()).toBe("waiting_for_listener");
      expect(
        dependencies.preparation.definitionRuntimeReadiness.prepare,
      ).toHaveBeenCalledTimes(1);
      expect(beginAcquire).toHaveBeenCalledExactlyOnceWith(layout.runtimeDir, {
        runtimeKind: RuntimeKind.CODEX_APP_SERVER, accountId: "default", signInRevision: 0, build: expect.any(Function),
      });
      expect(acquire).toHaveBeenCalledTimes(1);
      expect(release).toHaveBeenCalledTimes(1);
    } finally {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  });

  it("keeps full lifecycle cleanup available when runtime directory preparation fails", async () => {
    const dependencies = createDependencies();
    dependencies.storageLifecycleService.ensureWorkingDirectoriesPrepared = vi.fn(
      async () => { throw new Error("runtime directory preparation failed"); },
    );
    const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

    await expect(lifecycle.prepareBeforeListen()).rejects.toThrow(
      "runtime directory preparation failed",
    );
    expect(lifecycle.getState()).toBe("failed");
    expect(lifecycle.readiness()).toEqual({ state: "unavailable", reason: lifecycle.getFailure()?.message });
    expect(
      dependencies.preparation.definitionRuntimeReadiness.prepare,
    ).not.toHaveBeenCalled();

    await expect(lifecycle.stop()).resolves.toBeUndefined();
    expect(lifecycle.getState()).toBe("stopped");
    expect(lifecycle.readiness()).toEqual({ state: "unavailable", reason: expect.stringContaining("stopping") });
    expect(
      dependencies.executionLifecycle.quiesce,
    ).toHaveBeenCalledTimes(1);
    expect(dependencies.engineLauncher.stopAll).toHaveBeenCalledTimes(1);
    expect(dependencies.executionLifecycle.close).toHaveBeenCalledTimes(1);
  });

  it("stops all owned boundaries in order, remains idempotent, and reports cleanup failures after continuing", async () => {
    const dependencies = createDependencies();
    const order: string[] = [];
    const record = (name: string, error?: Error) => vi.fn(async () => {
      order.push(name);
      if (error) throw error;
    });
    dependencies.eventDispatchService.stop = record("events");
    dependencies.executionLifecycle.quiesce =
      vi.fn(() => order.push("execution-quiesce"));
    dependencies.applicationAgentToolCallLifecycle.quiesceAndDrainAll =
      record("application-tools-drain");
    dependencies.agentCommunicationService.closeAll = record("communication");
    dependencies.backendGateway.dispose = record("gateway") as never;
    dependencies.backendWebSocketSessionService.dispose = record(
      "backend-websockets",
      new Error("backend websocket cleanup failed"),
    ) as never;
    dependencies.notificationHub.closeAll = record("notifications") as never;
    dependencies.runObserverService.dispose = record("observers");
    dependencies.artifactDeliveryService.stopAccepting =
      vi.fn(() => order.push("artifact-intake-stop"));
    dependencies.artifactDeliveryService.awaitDrained = record("artifact-drain");
    dependencies.engineLauncher.stopAll = record("workers");
    dependencies.executionLifecycle.close = record(
      "execution-close",
      new Error("runtime run shutdown failed"),
    );
    dependencies.applicationAgentToolCallLifecycle.closeAll =
      record("application-tools-close");
    dependencies.applicationAgentToolCapability.close =
      vi.fn(() => order.push("application-tool-capability-close"));
    dependencies.streamingService.stopAll = record("streaming");
    const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

    await expect(lifecycle.stop()).rejects.toMatchObject({
      name: "AggregateError",
      message: "Application platform lifecycle cleanup failed.",
    });
    expect(order).toEqual([
      "execution-quiesce",
      "application-tools-drain",
      "events",
      "communication",
      "gateway",
      "backend-websockets",
      "notifications",
      "artifact-intake-stop",
      "artifact-drain",
      "observers",
      "workers",
      "execution-close",
      "application-tools-close",
      "application-tool-capability-close",
      "streaming",
    ]);
    expect(lifecycle.getState()).toBe("stopped");

    await expect(lifecycle.stop()).rejects.toMatchObject({
      name: "AggregateError",
    });
    expect(order).toHaveLength(15);
  });

  it("drains a real admitted application-tool call before stopping workers during shutdown", async () => {
    let release!: () => void;
    const callGate = new Promise<void>((resolve) => { release = resolve; });
    const order: string[] = [];
    const dependencies = createDependencies();
    const callLifecycle = new ApplicationAgentToolCallLifecycle();
    callLifecycle.open("selected-app");
    const drainSpy = vi.spyOn(callLifecycle, "quiesceAndDrainAll");
    dependencies.applicationAgentToolCallLifecycle = callLifecycle as never;
    dependencies.engineLauncher.stopAll = vi.fn(async () => { order.push("workers"); });
    const admitted = callLifecycle.runAdmitted("selected-app", async () => {
      order.push("call.start");
      await callGate;
      order.push("call.finish");
    });
    const lifecycle = new ApplicationPlatformLifecycle(dependencies as never);

    const stopping = lifecycle.stop();
    await vi.waitFor(() => expect(drainSpy).toHaveBeenCalledTimes(1));
    await expect(callLifecycle.runAdmitted("selected-app", async () => undefined))
      .rejects.toMatchObject({ code: "APPLICATION_TOOL_UNAVAILABLE" });
    expect(order).toEqual(["call.start"]);
    release();
    await admitted;
    await stopping;

    expect(order).toEqual(["call.start", "call.finish", "workers"]);
  });
});
