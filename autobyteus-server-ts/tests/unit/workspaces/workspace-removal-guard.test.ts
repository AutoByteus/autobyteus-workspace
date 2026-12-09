import { describe, expect, it } from "vitest";
import { WorkspaceRemovalGuard } from "../../../src/workspaces/workspace-removal-guard.js";
import { buildFilesystemWorkspaceId } from "../../../src/workspaces/workspace-registry-store.js";
import { testAgentNode, testExecutionTree } from "../../fixtures/current-team-run-fixtures.js";
import { runMachinery, startLeadRadarRun } from "../../fixtures/application-agent-run-fixtures.js";

const workspaceRootPath = "/tmp/autobyteus-workspace-removal-guard";
const workspaceId = buildFilesystemWorkspaceId(workspaceRootPath);

describe("WorkspaceRemovalGuard", () => {
  it("blocks standalone agent runs by canonical active workspace root", async () => {
    const guard = new WorkspaceRemovalGuard(
      {
        listActiveRuns: () => ["run-1"],
        getActiveRun: () => ({ config: { workspaceId: "legacy-active-workspace-id" } }) as any,
      },
      {
        listManagedTeamRunIds: () => [],
        getManagedTeamRun: () => null,
      },
      (activeWorkspaceId) =>
        activeWorkspaceId === "legacy-active-workspace-id"
          ? `${workspaceRootPath}/.`
          : null,
    );

    const result = await guard.checkWorkspaceCanBeRemoved({
      workspaceId,
      workspaceRootPath,
    });

    expect(result.blocked).toBe(true);
    // The approved refusal copy (workspace-tree-vs-chooser REQ-004), shown as the chooser's error toast.
    expect(result.message).toBe("Stop active runs before removing this workspace.");
    expect(result.blockers).toEqual([{ kind: "agent_run", runId: "run-1" }]);
  });

  it("blocks nested team members by canonical workspace root", async () => {
    const guard = new WorkspaceRemovalGuard(
      {
        listActiveRuns: () => [],
        getActiveRun: () => null,
      },
      {
        listManagedTeamRunIds: () => ["team-1"],
        getManagedTeamRun: () => ({
          getExecutionTreeSnapshot: () => testExecutionTree({
            rootTeamRunId: "team-1",
            coordinatorAddress: "/worker",
            children: [testAgentNode("/worker", { workspaceRootPath: `${workspaceRootPath}/.` })],
          }),
        }) as any,
      },
    );

    const result = await guard.checkWorkspaceCanBeRemoved({
      workspaceId,
      workspaceRootPath,
    });

    expect(result.blocked).toBe(true);
    expect(result.blockers).toEqual([{ kind: "team_run", runId: "team-1" }]);
  });

  it("allows removal when active runs use other workspaces", async () => {
    const guard = new WorkspaceRemovalGuard(
      {
        listActiveRuns: () => ["run-1"],
        getActiveRun: () => ({ config: { workspaceId: buildFilesystemWorkspaceId("/tmp/other") } }) as any,
      },
      {
        listManagedTeamRunIds: () => ["team-1"],
        getManagedTeamRun: () => ({
          getExecutionTreeSnapshot: () => testExecutionTree({
            rootTeamRunId: "team-1",
            coordinatorAddress: "/worker",
            children: [testAgentNode("/worker", { workspaceRootPath: "/tmp/other" })],
          }),
        }) as any,
      },
    );

    const result = await guard.checkWorkspaceCanBeRemoved({
      workspaceId,
      workspaceRootPath,
    });

    expect(result).toEqual({
      blocked: false,
      message: null,
      blockers: [],
    });
  });

  // autobyteus-80 UC-019 (DS-022): an application's run lives in the node's one run manager, so it blocks removal of the
  // workspace it uses. Before, it lived in the platform's own manager, which the guard never read.
  const noTeams = { listManagedTeamRunIds: () => [], getManagedTeamRun: () => null };

  it("autobyteus-80 UC-019: blocks removal while an application's run uses the workspace", async () => {
    const node = runMachinery();
    await startLeadRadarRun(node, "run-lead-radar", workspaceId);
    const guard = new WorkspaceRemovalGuard(node.manager, noTeams);

    const result = await guard.checkWorkspaceCanBeRemoved({ workspaceId, workspaceRootPath });

    expect(result.blocked).toBe(true);
    expect(result.blockers).toEqual([{ kind: "agent_run", runId: "run-lead-radar" }]);
  });

  it("autobyteus-80 UC-019 before: an application's run in a run manager the guard does not read did not block removal", async () => {
    const platform = runMachinery();
    await startLeadRadarRun(platform, "run-lead-radar", workspaceId);
    const guard = new WorkspaceRemovalGuard(runMachinery().manager, noTeams);

    expect((await guard.checkWorkspaceCanBeRemoved({ workspaceId, workspaceRootPath })).blocked).toBe(false);
  });
});
