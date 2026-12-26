import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationOrchestrationRecoveryService } from "../../../src/application-orchestration/services/application-orchestration-recovery-service.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationRunOwners } from "../../../src/application-orchestration/services/application-run-owners.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import type { RunHistoryIndexRow } from "../../../src/run-history/domain/agent-run-history-index-types.js";
import { AgentRunHistoryService } from "../../../src/run-history/services/agent-run-history-service.js";
import { ApplicationRunVisibility } from "../../../src/run-history/services/application-run-visibility.js";
import { WorkspaceRunHistoryService } from "../../../src/run-history/services/workspace-run-history-service.js";
import { RunOwnedByApplicationError } from "../../../src/runtime-management/domain/application-owned-run.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";
import { noDelegations, noEpisodicCatalog, noWorkGuard } from "../../helpers/no-delegations.js";

const APP = "bundle-app__pkg__lead-radar";
const APP_RUN = "lead_radar_run_1";
const USER_RUN = "user_run_1";
const AT = "2026-12-05T09:00:00.000Z";
const LEAD_RADAR = { applicationId: APP, name: "Lead Radar" };

const appBinding = (): ApplicationAgentBindingRecord => ({
  bindingId: "binding-1",
  applicationId: APP,
  launchRequestId: "launch-1",
  status: "ATTACHED",
  executionResourceRef: { source: "bundle", kind: "AGENT", localId: "lead-radar" },
  runtime: { subject: "AGENT_RUN", agentRunId: APP_RUN, definitionId: "lead-radar", members: [] },
  createdAt: AT,
  updatedAt: AT,
  terminatedAt: null,
  lastErrorMessage: null,
});

/**
 * DS-007 with SR-008 (SCN-009): an application's run, once its binding has ended and AutoByteus restarted, stays the
 * app's: hidden from the user's run list while "Show application runs" is off, labelled while it is on, opened with
 * its owner (the read-only run view), and refused deletion. A removed application's runs are ordinary.
 */
describe("application run visibility (autobyteus-732, DS-007, SR-008)", () => {
  let tempRoot: string;
  let installed: boolean;
  let showApplicationRuns: boolean;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-run-visibility-"));
    installed = true;
    showApplicationRuns = false;
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const harness = async () => {
    const bundleService = {
      getApplicationById: vi.fn(async (id: string) => (installed && id === APP
        ? { id: APP, name: "Lead Radar", localApplicationId: "lead-radar" }
        : null)),
    };
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: bundleService as never,
    });
    const appFolder = storage.layoutOf(APP).rootPath;
    const bindingStore = new ApplicationRunBindingStore({ platformStateStore: storage.platformStateStore });

    // Before the restart: the app's run works, then its binding ends.
    const before = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    await bindingStore.persistBinding(appBinding());
    before.replaceBindingLookups(APP, "binding-1", [APP_RUN]);
    await new ApplicationRunBindingTerminalTransitionService({
      bindingStore,
      ingressService: { appendBindingLifecycleEvent: vi.fn(async () => undefined) } as never,
      lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    }).transition({ applicationId: APP, bindingId: "binding-1", status: "TERMINATED", reason: "test" });

    // The restart: recovery rebuilds the lookup from the binding records; nothing is observed again.
    const lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    const attachBinding = vi.fn(async () => true);
    await new ApplicationOrchestrationRecoveryService({
      applicationBundleService: { getCatalogSnapshot: async () => ({ applications: [{ id: APP }], diagnostics: [] }) } as never,
      platformStateStore: storage.platformStateStore,
      bindingStore,
      lookupStore,
      runObserverService: { attachBinding } as never,
      ingressService: { appendBindingLifecycleEvent: vi.fn() } as never,
      terminalTransitionService: {} as never,
      continuation: { applyAllWaitingSwitches: vi.fn(async () => undefined) },
    }).resumeApplication(APP);
    expect(attachBinding).not.toHaveBeenCalled();

    let storageReady = true;
    const visibility = new ApplicationRunVisibility({
      owners: new ApplicationRunOwners({
        lookupStore,
        folderStore: storage.folderStore,
        bundleService: bundleService as never,
        isStorageReady: () => storageReady,
      }),
      readShowApplicationRuns: () => showApplicationRuns,
    });
    const rows: RunHistoryIndexRow[] = [
      { runId: APP_RUN, agentDefinitionId: "lead-radar", agentName: "Lead Radar", workspaceRootPath: path.join(appFolder, "workspace"),
        summary: "Find leads", createdAt: AT, archivedAt: null, terminatedAt: AT },
      { runId: USER_RUN, agentDefinitionId: "writer", agentName: "Writer", workspaceRootPath: path.join(tempRoot, "notes"),
        summary: "Draft", createdAt: AT, archivedAt: null, terminatedAt: null },
    ];
    const deleteRun = vi.fn(async () => ({ success: true, message: "deleted" }));
    const agentRunHistory = new AgentRunHistoryService(path.join(tempRoot, "memory"), {
      tree: noDelegations(), workGuard: noWorkGuard(), episodicCatalog: noEpisodicCatalog(),
      catalogService: { listCatalogRows: async () => rows, deleteRun } as never,
      statusProjectionService: {
        getCatalogListStatusProjection: (runId: string) => ({
          runId, status: "offline", isActive: false, shouldConnectStream: false, statusSource: "HISTORICAL_METADATA",
          // a stored run's status carries whether its latest failure is still open (autobyteus-83)
          statusPayload: { status: "offline", last_turn_failed: false },
        }),
      } as never,
      agentRunManager: {} as never,
      metadataStore: {} as never,
      visibility: { hiddenDefinitionIds: async () => new Set<string>() },
      lastActivity: { forAgentRun: async () => AT },
      applicationRunVisibility: visibility,
    });
    const workspaceHistory = new WorkspaceRunHistoryService({
      tree: noDelegations(),
      closedDelegations: { has: () => false },
      topLevel: () => true,
      agentRunHistoryService: agentRunHistory,
      teamRunHistoryService: { listTeamRunHistory: async () => [] } as never,
      applicationRunVisibility: visibility,
    });
    const listedRunIds = async () => (await workspaceHistory.listWorkspaceRunHistory())
      .flatMap((group) => group.agentDefinitions.flatMap((agent) => agent.runs.map((run) => run.runId)));
    return {
      agentRunHistory, workspaceHistory, visibility, deleteRun, listedRunIds, appFolder,
      holdStorage: () => { storageReady = false; },
    };
  };

  it("after a restart, an ended app run stays hidden, opens with its owner and is refused deletion", async () => {
    const { agentRunHistory, deleteRun, listedRunIds } = await harness();

    expect(await listedRunIds()).toEqual([USER_RUN]);
    await expect(agentRunHistory.applicationOwnerOf(APP_RUN)).resolves.toEqual(LEAD_RADAR);
    await expect(agentRunHistory.applicationOwnerOf(USER_RUN)).resolves.toBeNull();
    await expect(agentRunHistory.deleteStoredRun(APP_RUN)).rejects.toBeInstanceOf(RunOwnedByApplicationError);
    expect(deleteRun).not.toHaveBeenCalled();
    await expect(agentRunHistory.deleteStoredRun(USER_RUN)).resolves.toMatchObject({ success: true });
  });

  it("autobyteus-80 UC-003, UC-002: the user's delete names the app and points to it; the app's own delete removes the run the same way", async () => {
    const { agentRunHistory, deleteRun } = await harness();

    await expect(agentRunHistory.deleteStoredRun(APP_RUN)).rejects.toThrow(
      "This run belongs to Lead Radar. Delete it in Lead Radar, or remove the application to delete its runs.");
    expect(deleteRun).not.toHaveBeenCalled();

    await expect(agentRunHistory.deleteApplicationRun(APP_RUN)).resolves.toEqual({ success: true, message: "deleted" });
    expect(deleteRun).toHaveBeenCalledExactlyOnceWith(APP_RUN);
  });

  it("lists the app's run and folder labelled with their app while the setting is on", async () => {
    const { workspaceHistory, listedRunIds, appFolder } = await harness();
    showApplicationRuns = true;

    expect((await listedRunIds()).sort()).toEqual([APP_RUN, USER_RUN].sort());
    const groups = await workspaceHistory.listWorkspaceRunHistory();
    const appGroup = groups.find((group) => group.workspaceRootPath === path.join(appFolder, "workspace"));
    const userGroup = groups.find((group) => group.workspaceRootPath === path.join(tempRoot, "notes"));
    expect(appGroup?.application).toEqual(LEAD_RADAR);
    expect(appGroup?.agentDefinitions[0]?.runs[0]?.application).toEqual(LEAD_RADAR);
    expect(userGroup?.application).toBeNull();
    expect(userGroup?.agentDefinitions[0]?.runs[0]?.application).toBeNull();
  });

  it("treats a removed application's runs and folders as ordinary: listed, unlabelled, deletable", async () => {
    const { agentRunHistory, visibility, listedRunIds, appFolder } = await harness();
    installed = false;

    expect((await listedRunIds()).sort()).toEqual([APP_RUN, USER_RUN].sort());
    await expect(agentRunHistory.applicationOwnerOf(APP_RUN)).resolves.toBeNull();
    await expect(visibility.folderOwner(path.join(appFolder, "workspace"))).resolves.toBeNull();
    await expect(agentRunHistory.deleteStoredRun(APP_RUN)).resolves.toMatchObject({ success: true });
  });

  it("answers no folder owner while application storage is held, and still hides the app's runs (SR-005)", async () => {
    const { visibility, listedRunIds, appFolder, holdStorage } = await harness();
    holdStorage();

    await expect(visibility.folderOwner(path.join(appFolder, "workspace"))).resolves.toBeNull();
    await expect(visibility.isFolderListed(path.join(appFolder, "workspace"))).resolves.toBe(true);
    expect(await listedRunIds()).toEqual([USER_RUN]);
  });
});
