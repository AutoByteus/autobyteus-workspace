import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAgentRunResumeConfig: vi.fn(),
  applicationOwnerOf: vi.fn(async (): Promise<unknown> => null),
  deleteStoredRun: vi.fn(async (): Promise<unknown> => ({ success: true, message: "deleted" })),
}));

vi.mock(
  "../../../../../../src/api/graphql/studio-application-api-services.js",
  () => ({ getStudioRunModelConfigService: () => ({
    getAgentRunResumeConfig: mocks.getAgentRunResumeConfig,
  }) }),
);
vi.mock(
  "../../../../../../src/run-history/services/agent-run-history-service.js",
  () => ({ getAgentRunHistoryService: () => ({
    applicationOwnerOf: mocks.applicationOwnerOf,
    deleteStoredRun: mocks.deleteStoredRun,
  }) }),
);
vi.mock(
  "../../../../../../src/run-history/services/agent-run-view-projection-service.js",
  () => ({ getAgentRunViewProjectionService: () => ({}) }),
);
vi.mock(
  "../../../../../../src/run-history/services/workspace-run-history-service.js",
  () => ({ getWorkspaceRunHistoryService: () => ({}) }),
);
vi.mock(
  "../../../../../../src/workspaces/workspace-manager.js",
  () => ({ getWorkspaceManager: () => ({}) }),
);

import { RunHistoryResolver } from "../../../../../../src/api/graphql/types/run-history.js";

describe("RunHistoryResolver model-config ownership routing", () => {
  beforeEach(() => mocks.getAgentRunResumeConfig.mockReset());

  it("routes the Agent resume-config query through the owner-aware Studio service", async () => {
    const canonical = {
      runId: "agent-run-1",
      isActive: true,
      metadataConfig: { runId: "agent-run-1" },
      modelConfigEditability: { editable: false, reason: "RUN_ACTIVE" },
    };
    mocks.getAgentRunResumeConfig.mockResolvedValue(canonical);

    await expect(new RunHistoryResolver().getAgentRunResumeConfig("agent-run-1"))
      .resolves.toEqual({ ...canonical, application: null });
    expect(mocks.getAgentRunResumeConfig).toHaveBeenCalledWith("agent-run-1");
  });

  it("names an application's run's owner on its run view, and refuses its delete with RUN_OWNED_BY_APPLICATION (autobyteus-732)", async () => {
    const owner = { applicationId: "bundle-app__lead", name: "Lead Radar" };
    mocks.applicationOwnerOf.mockResolvedValueOnce(owner);
    mocks.getAgentRunResumeConfig.mockResolvedValue({ runId: "agent-run-1", isActive: false });
    await expect(new RunHistoryResolver().getAgentRunResumeConfig("agent-run-1")).resolves.toMatchObject({ application: owner });

    const { RunOwnedByApplicationError } = await import("../../../../../../src/runtime-management/domain/application-owned-run.js");
    mocks.deleteStoredRun.mockRejectedValueOnce(new RunOwnedByApplicationError("agent-run-1", "This run belongs to Lead Radar."));
    await expect(new RunHistoryResolver().deleteStoredRun("agent-run-1")).resolves.toEqual({
      success: false, message: "This run belongs to Lead Radar.", code: "RUN_OWNED_BY_APPLICATION",
    });
  });
});
