import { SETTINGS_LAUNCH_SOURCE } from "../../../../src/agent-collaboration/domain/launch-configuration-source.js";
const settingsSave = { mayStop: "none", launchSource: SETTINGS_LAUNCH_SOURCE } as const;
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { StudioRunModelConfigService } from "../../../../src/run-history/services/studio-run-model-config-service.js";
import { testAgentNode, testExecutionTree } from "../../../fixtures/current-team-run-fixtures.js";

const applicationBinding = Object.freeze({ applicationId: "app-1", bindingId: "binding-1" });
const editable = Object.freeze({ editable: true, reason: null });
const agentResume = Object.freeze({
  runId: "agent-run-1",
  displayName: null,
  isActive: false,
  metadataConfig: {
    runId: "agent-run-1",
    agentDefinitionId: "agent-def-1",
    workspaceRootPath: "/workspace",
    memoryDir: "/memory",
    llmModelIdentifier: "model-1",
    llmConfig: { reasoning_effort: "medium" },
    autoExecuteTools: true,
    runtimeKind: RuntimeKind.AUTOBYTEUS,
    platformAgentRunId: null,
    applicationExecutionContext: {
      ...applicationBinding,
      producer: {
        agentRunId: "agent-run-1",
        displayName: "Agent",
      },
    },
    runtimeReference: {
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      sessionId: null,
      threadId: null,
      metadata: null,
    },
  },
  modelConfigEditability: editable,
});
const baseTree = testExecutionTree({
  rootTeamRunId: "team-run-1",
  rootTeamDefinitionId: "team-def-1",
  teamDefinitionName: "Team",
  coordinatorAddress: "/coordinator",
  children: [testAgentNode("/coordinator")],
});
const teamTree = Object.freeze({ ...baseTree, applicationBinding });
const teamResume = Object.freeze({
  teamRunId: "team-run-1",
  displayName: null,
  isActive: false,
  executionTree: teamTree,
  liveSequenceId: null, baseChangeSequence: 0, lastMessageChangeSequence: null,
  modelConfigEditability: editable,
});

const harness = () => {
  const hasLiveRunOwnership = vi.fn(async () => false);
  const getAgentRunResumeConfig = vi.fn(async () => agentResume);
  const getTeamRunResumeConfig = vi.fn(async () => teamResume);
  const updateStoppedSelection = vi.fn(async () => ({ subject: "agent-general", success: true }));
  const updateSelections = vi.fn(async () => ({ subject: "team-general", success: true }));
  const launchSaved = vi.fn();
  const listOptionsMany = vi.fn(async (contexts) => contexts.map((context: { currentModelIdentifier: string }) => ({ currentModelIdentifier: context.currentModelIdentifier, modelListReadable: true, currentModel: null, replacements: [], unavailableReason: null })));
  return {
    listOptionsMany,
    hasLiveRunOwnership,
    getAgentRunResumeConfig,
    getTeamRunResumeConfig,
    updateStoppedSelection,
    updateSelections,
    launchSaved,
    service: new StudioRunModelConfigService({
      launchSaved,
      modelSelectionService: { listOptions: vi.fn(), listOptionsMany },
      applicationRunOwnership: { hasLiveRunOwnership },
      agentResumeConfigService: { getAgentRunResumeConfig },
      teamResumeConfigService: { getTeamRunResumeConfig },
      agentRunService: { updateStoppedSelection } as never,
      teamRunService: { updateSelections } as never,
    }),
  };
};

describe("StudioRunModelConfigService", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("projects exactly root and direct configured Agent model-option contexts from flat Team V2", async () => {
    const h = harness();
    const options = await h.service.teamRunModelOptions("team-run-1");
    expect(options.map(({ scopeKind, scopeAddress }) => ({ scopeKind, scopeAddress }))).toEqual([
      { scopeKind: "CONFIGURED_TEAM", scopeAddress: "/" },
      { scopeKind: "CONFIGURED_AGENT", scopeAddress: "/coordinator" },
    ]);
    expect(h.listOptionsMany).toHaveBeenCalledWith([
      expect.objectContaining({ currentModelIdentifier: teamTree.rootTeam.defaultLaunchConfiguration.llmModelIdentifier }),
      expect.objectContaining({ currentModelIdentifier: teamTree.rootTeam.members[0].launchConfiguration.llmModelIdentifier }),
    ]);
  });

  it("overlays Application-owned Agent and Team reads with the existing active lock", async () => {
    const agent = harness();
    agent.hasLiveRunOwnership.mockResolvedValue(true);
    await expect(agent.service.getAgentRunResumeConfig("agent-run-1")).resolves.toEqual({
      ...agentResume,
      isActive: true,
      modelConfigEditability: { editable: false, reason: "RUN_ACTIVE" },
    });
    expect(agent.hasLiveRunOwnership).toHaveBeenCalledWith({
      runId: "agent-run-1",
      applicationBinding: agentResume.metadataConfig.applicationExecutionContext,
    });

    const team = harness();
    team.hasLiveRunOwnership.mockResolvedValue(true);
    await expect(team.service.getTeamRunResumeConfig("team-run-1")).resolves.toEqual({
      ...teamResume,
      isActive: true,
      modelConfigEditability: { editable: false, reason: "RUN_ACTIVE" },
    });
    expect(team.hasLiveRunOwnership).toHaveBeenCalledWith({
      runId: "team-run-1",
      applicationBinding,
    });
  });

  it("returns unchanged General read results after Application release", async () => {
    const { service } = harness();
    await expect(service.getAgentRunResumeConfig("agent-run-1")).resolves.toBe(agentResume);
    await expect(service.getTeamRunResumeConfig("team-run-1")).resolves.toBe(teamResume);
  });

  it("rejects Application-owned Agent and Team updates with canonical state and zero General write", async () => {
    const agent = harness();
    agent.hasLiveRunOwnership.mockResolvedValue(true);
    const agentInput = { agentRunId: "agent-run-1", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "model-1", llmConfig: { reasoning_effort: "high" } };
    await expect(agent.service.updateStoppedAgentRunSelection(agentInput)).resolves.toMatchObject({
      success: false,
      outcome: "RUN_ACTIVE",
      isActive: true,
      editability: { editable: false, reason: "RUN_ACTIVE" },
      canonical: { runId: "agent-run-1", llmConfig: { reasoning_effort: "medium" } },
    });
    expect(agent.updateStoppedSelection).not.toHaveBeenCalled();
    expect(agent.launchSaved).not.toHaveBeenCalled();

    const team = harness();
    team.hasLiveRunOwnership.mockResolvedValue(true);
    const teamInput = { ...settingsSave,
      teamRunId: "team-run-1",
      selectionPatches: [{ scopeKind: "CONFIGURED_TEAM" as const, scopeAddress: "/", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "model-1", llmConfig: null }],
    };
    await expect(team.service.updateTeamRunSelections(teamInput)).resolves.toMatchObject({
      success: false,
      outcome: "RUN_ACTIVE",
      isActive: true,
      canonical: teamTree,
    });
    expect(team.updateSelections).not.toHaveBeenCalled();
  });

  it("delegates exact updates to unchanged General facades only after release", async () => {
    const agent = harness();
    const agentInput = { agentRunId: "agent-run-1", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "model-1", llmConfig: null };
    await expect(agent.service.updateStoppedAgentRunSelection(agentInput))
      .resolves.toEqual({ subject: "agent-general", success: true });
    expect(agent.updateStoppedSelection).toHaveBeenCalledWith(agentInput);
    // SR-086 G-B1: a saved launch tells the trees that hold the run's row.
    expect(agent.launchSaved).toHaveBeenCalledWith({ rootSubjectKind: "agent", rootRunId: "agent-run-1" });

    const team = harness();
    const teamInput = { ...settingsSave,
      teamRunId: "team-run-1",
      selectionPatches: [{ scopeKind: "CONFIGURED_AGENT" as const, scopeAddress: "/coordinator", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "model-1", llmConfig: null }],
    };
    await expect(team.service.updateTeamRunSelections(teamInput))
      .resolves.toEqual({ subject: "team-general", success: true });
    expect(team.updateSelections).toHaveBeenCalledWith(teamInput);
    expect(team.launchSaved).toHaveBeenCalledWith({ rootSubjectKind: "agent_team", rootRunId: "team-run-1" });
  });

  it("fails reads closed and returns INTERNAL_ERROR/no write when ownership is unreadable", async () => {
    const reads = harness();
    reads.hasLiveRunOwnership.mockRejectedValue(new Error("binding database unavailable"));
    await expect(reads.service.getAgentRunResumeConfig("agent-run-1"))
      .rejects.toThrow("binding database unavailable");

    const agent = harness();
    agent.hasLiveRunOwnership.mockRejectedValue(new Error("binding database unavailable"));
    await expect(agent.service.updateStoppedAgentRunSelection({
      agentRunId: "agent-run-1", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "model-1",
      llmConfig: null,
    })).resolves.toMatchObject({
      success: false,
      outcome: "INTERNAL_ERROR",
      editability: { editable: false, reason: "INTERNAL_ERROR" },
      canonical: { runId: "agent-run-1" },
    });
    expect(agent.updateStoppedSelection).not.toHaveBeenCalled();

    const team = harness();
    team.hasLiveRunOwnership.mockRejectedValue(new Error("binding database unavailable"));
    await expect(team.service.updateTeamRunSelections({ ...settingsSave,
      teamRunId: "team-run-1",
      selectionPatches: [],
    })).resolves.toMatchObject({
      success: false,
      outcome: "INTERNAL_ERROR",
      canonical: teamTree,
    });
    expect(team.updateSelections).not.toHaveBeenCalled();
  });
});
