import { appText, keyProblems, wrappedRefusal } from "../../helpers/key-problem-fixtures.js";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import type { ApplicationStorageLifecycleService } from "../../../src/application-storage/services/application-storage-lifecycle-service.js";
import type { ApplicationPlatformStateStore } from "../../../src/application-storage/stores/application-platform-state-store.js";
import { ApplicationOrchestrationRecoveryService } from "../../../src/application-orchestration/services/application-orchestration-recovery-service.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const applicationId = "bundle-app__pkg__brief-studio";

const buildBinding = (): ApplicationAgentBindingRecord => ({
  bindingId: "binding-1",
  applicationId,
  launchRequestId: "launch-request-1",
  status: "ATTACHED",
  executionResourceRef: {
    source: "bundle",
    kind: "AGENT_TEAM",
    localId: "brief-studio-team",
  },
  runtime: {
    subject: "TEAM_RUN",
    teamRunId: "team-run-1",
    definitionId: "bundle-team__pkg__brief-studio__brief-studio-team",
    members: [
      {
        memberAddress: "/researcher",
        displayName: "Researcher",
        agentRunId: "team-run-1::researcher",
      },
      {
        memberAddress: "/writer",
        displayName: "Writer",
        agentRunId: "team-run-1::writer",
      },
    ],
  },
  createdAt: "2026-04-19T10:00:00.000Z",
  updatedAt: "2026-04-19T10:00:00.000Z",
  terminatedAt: null,
  lastErrorMessage: null,
});

const noWaitingSwitches = () => ({ applyAllWaitingSwitches: vi.fn(async (_applicationId: string) => undefined) });

describe("ApplicationOrchestrationRecoveryService", () => {
  let tempRoot: string;
  let storageLifecycleService: ApplicationStorageLifecycleService;
  let storage: TestApplicationStorage;
  let bindingStore: ApplicationRunBindingStore;
  let lookupStore: ApplicationRunLookupStore;
  let platformStateStore: ApplicationPlatformStateStore;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-aor-recovery-"));
    appConfigProvider.resetForTests();
    appConfigProvider.initialize({ appDataDir: tempRoot });

    const fakeBundleService = {
      listApplications: vi.fn(async () => [{ id: applicationId }]),
      getCatalogSnapshot: vi.fn(async () => ({
        applications: [{ id: applicationId }],
        diagnostics: [],
      })),
      getApplicationById: vi.fn(async (requestedApplicationId: string) => (
        requestedApplicationId === applicationId
          ? ({ id: applicationId, backend: { migrationsDirPath: null } } as never)
          : null
      )),
    };

    storage = createTestApplicationStorage({
      appConfig: {
        getAppDataDir: () => tempRoot,
      } as never,
      applicationBundleService: fakeBundleService as never,
    });
    storageLifecycleService = storage.storageLifecycleService;

    platformStateStore = storage.platformStateStore;

    bindingStore = new ApplicationRunBindingStore({
      platformStateStore,
    });
    lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
  });

  afterEach(async () => {
    appConfigProvider.resetForTests();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("rebuilds global lookups and reattaches nonterminal bindings during recovery", async () => {
    const binding = buildBinding();
    await bindingStore.persistBinding(binding);

    const runObserverService = {
      attachBinding: vi.fn(async () => true),
    };
    const ingressService = {
      appendBindingLifecycleEvent: vi.fn(),
    };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore,
      ingressService: ingressService as never,
      lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    });

    const recoveryService = new ApplicationOrchestrationRecoveryService({
      continuation: noWaitingSwitches(),
      applicationBundleService: {
        getCatalogSnapshot: async () => ({
          applications: [{ id: applicationId }],
          diagnostics: [],
        }),
      } as never,
      platformStateStore,
      bindingStore,
      lookupStore,
      runObserverService: runObserverService as never,
      ingressService: ingressService as never,
      terminalTransitionService,
    });

    await recoveryService.resumeBindings();

    expect(runObserverService.attachBinding).toHaveBeenCalledWith(binding, {
      emitAttachedEvent: false,
    });
    expect(lookupStore.getLookupByRunId(binding.runtime.teamRunId)).toEqual({
      runId: binding.runtime.teamRunId,
      applicationId,
      bindingId: binding.bindingId,
    });
    expect(lookupStore.getLookupByRunId(binding.runtime.members[0]!.agentRunId)).toEqual({
      runId: binding.runtime.members[0]!.agentRunId,
      applicationId,
      bindingId: binding.bindingId,
    });
    expect(lookupStore.getLookupByRunId(binding.runtime.members[1]!.agentRunId)).toEqual({
      runId: binding.runtime.members[1]!.agentRunId,
      applicationId,
      bindingId: binding.bindingId,
    });
    expect(ingressService.appendBindingLifecycleEvent).not.toHaveBeenCalled();
  });

  it("rebuilds the lookup rows of an ended binding that are missing, and observes only the open bindings (SR-008)", async () => {
    const open = buildBinding();
    const ended: ApplicationAgentBindingRecord = {
      ...buildBinding(),
      bindingId: "binding-ended",
      launchRequestId: "launch-request-ended",
      status: "TERMINATED",
      runtime: { subject: "AGENT_RUN", agentRunId: "ended-agent-run", definitionId: "researcher", members: [] },
      terminatedAt: "2026-04-19T11:00:00.000Z",
    };
    await bindingStore.persistBinding(open);
    await bindingStore.persistBinding(ended);
    // Before SR-008 an ending deleted the binding's lookup rows: the ended run has none.
    expect(lookupStore.getLookupByRunId("ended-agent-run")).toBeNull();

    const runObserverService = { attachBinding: vi.fn(async () => true) };
    const ingressService = { appendBindingLifecycleEvent: vi.fn() };
    // Never settles: recovery does not wait for a switch, which starts a runtime.
    const continuation = { applyAllWaitingSwitches: vi.fn(() => new Promise<undefined>(() => undefined)) };
    const recoveryService = new ApplicationOrchestrationRecoveryService({
      continuation,
      applicationBundleService: {
        getCatalogSnapshot: async () => ({ applications: [{ id: applicationId }], diagnostics: [] }),
      } as never,
      platformStateStore,
      bindingStore,
      lookupStore,
      runObserverService: runObserverService as never,
      ingressService: ingressService as never,
      terminalTransitionService: new ApplicationRunBindingTerminalTransitionService({
        bindingStore,
        ingressService: ingressService as never,
        lifecycleHub: new ApplicationRunBindingLifecycleHub(),
      }),
    });

    // For a replaced application the reentry service starts the switches, after its own pass over the open conversations.
    await recoveryService.resumeApplication(applicationId);
    expect(continuation.applyAllWaitingSwitches).not.toHaveBeenCalled();
    runObserverService.attachBinding.mockClear();

    await recoveryService.resumeBindings();

    expect(continuation.applyAllWaitingSwitches).toHaveBeenCalledWith(applicationId);
    expect(continuation.applyAllWaitingSwitches.mock.invocationCallOrder[0])
      .toBeGreaterThan(runObserverService.attachBinding.mock.invocationCallOrder[0]!);
    expect(lookupStore.getLookupByRunId("ended-agent-run")).toEqual({
      runId: "ended-agent-run",
      applicationId,
      bindingId: "binding-ended",
    });
    expect(lookupStore.getLookupByRunId(open.runtime.subject === "TEAM_RUN" ? open.runtime.teamRunId : "")).toMatchObject({
      bindingId: open.bindingId,
    });
    expect(runObserverService.attachBinding).toHaveBeenCalledTimes(1);
    expect(runObserverService.attachBinding).toHaveBeenCalledWith(open, { emitAttachedEvent: false });
  });

  it("returns NO_PERSISTED_STATE without preparing a new platform database during startup recovery", async () => {
    const runObserverService = {
      attachBinding: vi.fn(async () => true),
    };
    const ingressService = {
      appendBindingLifecycleEvent: vi.fn(),
    };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore,
      ingressService: ingressService as never,
      lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    });

    const recoveryService = new ApplicationOrchestrationRecoveryService({
      continuation: noWaitingSwitches(),
      applicationBundleService: {
        getCatalogSnapshot: async () => ({
          applications: [{ id: applicationId }],
          diagnostics: [],
        }),
      } as never,
      platformStateStore,
      bindingStore,
      lookupStore,
      runObserverService: runObserverService as never,
      ingressService: ingressService as never,
      terminalTransitionService,
    });

    const outcomes = await recoveryService.resumeBindings();

    expect(outcomes).toContainEqual({
      applicationId,
      status: "NO_PERSISTED_STATE",
      detail: null,
    });
    await expect(
      storage.platformStateStore.getExistingStatePresence(applicationId),
    ).resolves.toBe("ABSENT");
    expect(runObserverService.attachBinding).not.toHaveBeenCalled();
    expect(ingressService.appendBindingLifecycleEvent).not.toHaveBeenCalled();
  });

  it.each([null, ...keyProblems])("keeps the lookup and only application text on failed reattachment (SR-008, C11): %j", async (problem) => {
    const errorMessage = problem ? appText : null;
    const binding = buildBinding();
    await bindingStore.persistBinding(binding);

    const runObserverService = {
      attachBinding: vi.fn(async () => {
        if (problem) throw wrappedRefusal(problem);
        return false;
      }),
      detachBinding: vi.fn(async () => undefined),
    };
    const ingressService = {
      appendBindingLifecycleEvent: vi.fn(async () => undefined),
    };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore,
      ingressService: ingressService as never,
      lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    });

    const recoveryService = new ApplicationOrchestrationRecoveryService({
      continuation: noWaitingSwitches(),
      applicationBundleService: {
        getCatalogSnapshot: async () => ({
          applications: [{ id: applicationId }],
          diagnostics: [],
        }),
      } as never,
      platformStateStore,
      bindingStore,
      lookupStore,
      runObserverService: runObserverService as never,
      ingressService: ingressService as never,
      terminalTransitionService,
    });

    await recoveryService.resumeBindings();

    const persisted = await bindingStore.getBinding(applicationId, binding.bindingId);
    expect(persisted).not.toBeNull();
    expect(persisted).toMatchObject({
      status: "ORPHANED", lastErrorMessage: errorMessage,
      bindingId: binding.bindingId,
      applicationId,
    });
    expect(persisted?.terminatedAt).toEqual(expect.any(String));
    // The runs stay the app's runs after the binding ends (SR-008).
    for (const runId of [binding.runtime.teamRunId, ...binding.runtime.members.map((member) => member.agentRunId)]) {
      expect(lookupStore.getLookupByRunId(runId)).toMatchObject({ applicationId, bindingId: binding.bindingId });
    }
    expect(runObserverService.detachBinding).toHaveBeenCalledWith(binding.bindingId);
    expect(ingressService.appendBindingLifecycleEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        family: "RUN_ORPHANED",
        payload: {
          reason: "recovery_unavailable",
          errorMessage,
        },
      }),
    );
  });
});
