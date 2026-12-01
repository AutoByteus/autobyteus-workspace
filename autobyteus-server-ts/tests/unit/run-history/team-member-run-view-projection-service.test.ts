import { noDelegations } from "../../helpers/no-delegations.js";
import { describe, expect, it, vi } from "vitest";
import { TeamMemberRunViewProjectionService } from "../../../src/run-history/services/team-member-run-view-projection-service.js";
import { CollaborationMemberNotFoundError } from "../../../src/agent-collaboration/execution/domain/collaboration-member-not-found-error.js";
import { testAgentNode, testExecutionTree } from "../../fixtures/current-team-run-fixtures.js";

const executionTree = testExecutionTree({
  rootTeamRunId: "team-1",
  coordinatorAddress: "/professor",
  children: [testAgentNode("/professor", { agentRunId: "professor-run", workspaceRootPath: "/ws/class" })],
});
const configured = executionTree.rootTeam.members[0] as Extract<typeof executionTree.rootTeam.members[number], { agentRunId: string }>;
const location = {
  rootTeamRunId: "team-1",
  containingTeamRunId: "team-1",
  ancestorTeamRunIds: [],
  agentRunId: "professor-run",
  memberAddress: "/professor",
  configuredPlacement: configured,
  executionKind: "configured",
  memoryDir: "/memory/agent_teams/team-1/professor-run",
  tree: executionTree,
  isActive: false,
};
const projection = {
  runId: "professor-run",
  conversation: [{ id: "message-1" }],
  activities: [{ id: "activity-1" }],
  summary: "lesson",
  lastActivityAt: "2026-08-15T00:00:00.000Z",
  hasEarlierActiveTraceEvents: false,
};

const harness = (located: unknown = location) => {
  const locations = { findAgent: vi.fn(async () => located), readTree: vi.fn(async () => null) };
  const agentViews = {
    getProjectionFromMetadata: vi.fn(async () => projection),
    getActiveTracePageFromMetadata: vi.fn(async () => ({ events: [], nextCursor: null })),
    getHistoryWindowFromMetadata: vi.fn(async () => ({ replay: [], earlier: null })),
  };
  const fileChanges = {
    getLocatedCollaborationMemberProjection: vi.fn(async () => [{ path: "src/a.ts" }]),
    resolveLocatedCollaborationMemberEntry: vi.fn(async () => ({ entry: { path: "src/a.ts" }, absolutePath: "/ws/class/src/a.ts", isActiveRun: false })),
  };
  return {
    locations,
    agentViews,
    fileChanges,
    service: new TeamMemberRunViewProjectionService({ tree: noDelegations(), peerRunOf: () => null,
      locations: locations as never,
      agentRunViewProjectionService: agentViews as never,
      runFileChangeProjectionService: fileChanges as never,
    }),
  };
};

describe("TeamMemberRunViewProjectionService exact AgentRun identity", () => {
  it("resolves and projects a member by root TeamRun plus concrete AgentRun ID", async () => {
    const { service, locations, agentViews } = harness();
    await expect(service.getProjection(" team-1 ", " professor-run ")).resolves.toEqual({
      agentRunId: "professor-run",
      conversation: projection.conversation,
      activities: projection.activities,
      summary: "lesson",
      lastActivityAt: projection.lastActivityAt,
      hasEarlierActiveTraceEvents: false,
    });
    expect(locations.findAgent).toHaveBeenCalledWith({ rootTeamRunId: "team-1", agentRunId: "professor-run" });
    expect(agentViews.getProjectionFromMetadata).toHaveBeenCalledWith(expect.objectContaining({
      runId: "professor-run",
      metadata: expect.objectContaining({ runId: "professor-run", memoryDir: location.memoryDir }),
    }));
  });

  it("uses a run-scoped canonical cursor subject for active trace pages", async () => {
    const { service, agentViews } = harness();
    await service.getActiveTracePage("team-1", "professor-run", "cursor-1");
    expect(agentViews.getActiveTracePageFromMetadata).toHaveBeenCalledWith(expect.objectContaining({
      runId: "professor-run",
      beforeCursor: "cursor-1",
      canonicalSubject: "team:team-1:agent:professor-run",
    }));
  });

  it("rejects foreign-root and missing AgentRun identities without address fallback", async () => {
    const { service } = harness({ ...location, rootTeamRunId: "other-root" });
    await expect(service.getProjection("team-1", "professor-run"))
      .rejects.toThrow(new CollaborationMemberNotFoundError("AgentRun 'professor-run' was not found in root TeamRun 'team-1'."));
    await expect(harness(null).service.getProjection("team-1", "missing"))
      .rejects.toBeInstanceOf(CollaborationMemberNotFoundError);
    await expect(harness(null).service.getProjection("team-1", "missing"))
      .rejects.toThrow("AgentRun 'missing' was not found");
  });

});

describe("TeamMemberRunViewProjectionService file changes", () => {
  it("serves a member's file list and entry through the team-scoped, tagged location", async () => {
    const { service, locations, fileChanges } = harness(location);
    await expect(service.getFileChanges("team-1", "professor-run")).resolves.toEqual([{ path: "src/a.ts" }]);
    await expect(service.resolveFileChangeEntry("team-1", "professor-run", "src/a.ts")).resolves.toMatchObject({ absolutePath: "/ws/class/src/a.ts" });
    expect(locations.findAgent).toHaveBeenCalledWith({ rootTeamRunId: "team-1", agentRunId: "professor-run" });
    const tagged = expect.objectContaining({ rootSubjectKind: "agent_team", rootRunId: "team-1", agentRunId: "professor-run" });
    expect(fileChanges.getLocatedCollaborationMemberProjection).toHaveBeenCalledWith(tagged);
    expect(fileChanges.resolveLocatedCollaborationMemberEntry).toHaveBeenCalledWith(tagged, "src/a.ts");
  });

  it("does not read file changes for an agent that is not in the named team", async () => {
    const { service, fileChanges } = harness(null);
    await expect(service.getFileChanges("team-1", "other-run")).rejects.toBeInstanceOf(CollaborationMemberNotFoundError);
    await expect(service.resolveFileChangeEntry("team-1", "other-run", "src/a.ts")).rejects.toBeInstanceOf(CollaborationMemberNotFoundError);
    expect(fileChanges.getLocatedCollaborationMemberProjection).not.toHaveBeenCalled();
    expect(fileChanges.resolveLocatedCollaborationMemberEntry).not.toHaveBeenCalled();
  });

  it("a run the team delegated to is not one of its members: every member read refuses it (autobyteus-461 CR-461-014)", async () => {
    // The run is in the delegation tree as the team's child, but a child is read by its own identity, not through the team.
    const tree = { ...noDelegations(), runOfAgent: vi.fn(async () => ({ rootSubjectKind: "agent", rootRunId: "worker-child-run" })),
      parentOf: vi.fn(() => ({ delegatingRun: { rootSubjectKind: "agent_team", rootRunId: "team-1" } })) };
    const { agentViews, fileChanges, locations } = harness(null);
    const service = new TeamMemberRunViewProjectionService({ tree: tree as never, peerRunOf: () => null, locations: locations as never,
      agentRunViewProjectionService: agentViews as never, runFileChangeProjectionService: fileChanges as never });
    const refused = { name: CollaborationMemberNotFoundError.name, message: "AgentRun 'worker-child-run' was not found in root TeamRun 'team-1'." };
    await expect(service.getProjection("team-1", "worker-child-run")).rejects.toMatchObject(refused);
    await expect(service.getActiveTracePage("team-1", "worker-child-run")).rejects.toMatchObject(refused);
    await expect(service.getFileChanges("team-1", "worker-child-run")).rejects.toMatchObject(refused);
    expect(tree.runOfAgent).not.toHaveBeenCalled();
  });
});

describe("TeamMemberRunViewProjectionService, a member's own stream (autobyteus-688 C-1, C-6)", () => {
  it("finds a member through its root TeamRun, and reads its stored window at its location", async () => {
    const { service, agentViews } = harness();
    await expect(service.hasMember("team-1", "professor-run")).resolves.toBe(true);
    await expect(service.getHistoryWindow("team-1", "professor-run")).resolves.toEqual({ replay: [], earlier: null });
    expect(agentViews.getHistoryWindowFromMetadata).toHaveBeenCalledWith(expect.objectContaining({ runId: "professor-run",
      metadata: expect.objectContaining({ memoryDir: "/memory/agent_teams/team-1/professor-run" }) }));
  });

  it("a run another root holds, or none, is not its member; a peer run's member opens on its own node", async () => {
    await expect(harness({ ...location, rootTeamRunId: "team-2" }).service.hasMember("team-1", "professor-run")).resolves.toBe(false);
    await expect(harness(null).service.hasMember("team-1", "professor-run")).resolves.toBe(false);
    const peer = new TeamMemberRunViewProjectionService({ tree: noDelegations(), peerRunOf: () => ({}) as never,
      locations: { findAgent: vi.fn(async () => location) } as never });
    await expect(peer.hasMember("team-1", "professor-run")).resolves.toBe(false);
  });
});
