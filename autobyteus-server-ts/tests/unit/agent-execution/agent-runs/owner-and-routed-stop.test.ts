import { StandaloneRunTransitions } from "../../../../src/agent-execution/services/standalone-run-transitions.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunService } from "../../../../src/agent-execution/services/agent-run-service.js";
import { AgentRunProvisioningService } from "../../../../src/agent-execution/services/agent-run-provisioning-service.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { TeamRunService } from "../../../../src/agent-team-execution/services/team-run-service.js";
import { RunOwnedByApplicationError, type ApplicationRunOf } from "../../../../src/runtime-management/domain/application-owned-run.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../../helpers/explicit-host-collaborators.js";
import { NO_PEER_RUNS } from "../../../helpers/run-routing-fakes.js";

/**
 * autobyteus-80 UC-011 (SR-006): one run service per process, with two Stops. The routed Stop (the studio, GraphQL, tools)
 * sends an application's run to the app's host, which records the binding's end and then calls the owner's Stop; the
 * owner's Stop (only the app's execution scope calls it) stops the run here, once, and records it.
 * autobyteus-959: an accepted Stop of a Team run or of one member also notes the failed turns it ended.
 */
const appHost = () => {
  const hostTerminate = vi.fn(async () => true);
  const applicationRunOf: ApplicationRunOf = vi.fn(async (runId: string) => {
    if (runId === "app-run") return { kind: "binding_run" as const, terminate: hostTerminate };
    if (runId === "app-member") return { kind: "member_run" as const };
    return null;
  });
  return { applicationRunOf, hostTerminate };
};

const agentRunsWith = (applicationRunOf: ApplicationRunOf) => {
  const agentRunManager = {
    getActiveRun: vi.fn(() => ({ runtimeKind: RuntimeKind.CODEX_APP_SERVER })),
    terminateAgentRun: vi.fn(async () => true),
  };
  const historyCatalogService = { recordRunTerminated: vi.fn(async () => undefined) };
  const service = new AgentRunService("/tmp/owner-and-routed-stop", {
    peerRunOf: NO_PEER_RUNS, applicationRunOf, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
    agentRunManager: agentRunManager as never, metadataService: {} as never, historyCatalogService: historyCatalogService as never,
    provisioningService: Object.create(AgentRunProvisioningService.prototype) as AgentRunProvisioningService,
    lifecycleService: Object.assign(Object.create(StandaloneAgentRunLifecycleService.prototype), {
      transitions: new StandaloneRunTransitions(), agentRunManager, historyCatalogService,
    }) as StandaloneAgentRunLifecycleService,
  });
  return { service, agentRunManager, historyCatalogService };
};

const teamRunsWith = (applicationRunOf: ApplicationRunOf) => {
  // No Team run here is a unit of an Org unless a test says so.
  const agentTeamRunManager = { terminateTeamRun: vi.fn(async () => true), getManagedTeamRun: vi.fn((_teamRunId: string): unknown => null) };
  const turnFailureStops = { record: vi.fn(async () => undefined) };
  const teamRunHistoryCatalogService = { recordTeamRunTerminated: vi.fn(async () => undefined) };
  const unused = {} as never;
  const service = new TeamRunService({
    peerRunOf: NO_PEER_RUNS, applicationRunOf, turnFailureStops,
    agentTeamRunManager: agentTeamRunManager as never, teamRunHistoryCatalogService: teamRunHistoryCatalogService as never,
    teamDefinitionService: unused, workspaceManager: unused, agentRunIdentityAllocator: unused, teamRunIdentityAllocator: unused,
    tokenUsageReadiness: unused, definitionAdmissionService: unused,
  });
  return { service, agentTeamRunManager, teamRunHistoryCatalogService, turnFailureStops };
};

describe("owner's and routed Stop (autobyteus-80 UC-011)", () => {
  it("the user's Stop of an app's agent run goes to the app's host; nothing stops it here", async () => {
    const host = appHost();
    const runs = agentRunsWith(host.applicationRunOf);

    await expect(runs.service.terminateAgentRun("app-run")).resolves.toMatchObject({ success: true });

    expect(host.hostTerminate).toHaveBeenCalledOnce();
    expect(runs.agentRunManager.terminateAgentRun).not.toHaveBeenCalled();
    expect(runs.historyCatalogService.recordRunTerminated).not.toHaveBeenCalled();
  });

  it("the user's Stop of an app team's member is refused: it stops with its team", async () => {
    const runs = agentRunsWith(appHost().applicationRunOf);
    await expect(runs.service.terminateAgentRun("app-member")).rejects.toBeInstanceOf(RunOwnedByApplicationError);
    expect(runs.agentRunManager.terminateAgentRun).not.toHaveBeenCalled();
  });

  it("the app's own Stop (the owner's) ends the run here once and records it, never routing back to the host", async () => {
    const host = appHost();
    const runs = agentRunsWith(host.applicationRunOf);

    await expect(runs.service.terminateAgentRunAsOwner("app-run")).resolves.toMatchObject({ success: true });

    expect(host.applicationRunOf).not.toHaveBeenCalled();
    expect(host.hostTerminate).not.toHaveBeenCalled();
    expect(runs.agentRunManager.terminateAgentRun).toHaveBeenCalledExactlyOnceWith("app-run", undefined);
    expect(runs.historyCatalogService.recordRunTerminated).toHaveBeenCalledExactlyOnceWith({ runId: "app-run" });
  });

  it("a user's own run stops as before: the routed Stop ends in the owner's Stop", async () => {
    const host = appHost();
    const runs = agentRunsWith(host.applicationRunOf);

    await expect(runs.service.terminateAgentRun("user-run")).resolves.toMatchObject({ success: true });

    expect(host.hostTerminate).not.toHaveBeenCalled();
    expect(runs.agentRunManager.terminateAgentRun).toHaveBeenCalledExactlyOnceWith("user-run", undefined);
    expect(runs.historyCatalogService.recordRunTerminated).toHaveBeenCalledExactlyOnceWith({ runId: "user-run" });
  });

  it("team runs: routed to the host for an app's team, refused for a member, local for the owner and for the user's team", async () => {
    const host = appHost();
    const runs = teamRunsWith(host.applicationRunOf);

    await expect(runs.service.terminateTeamRun("app-run")).resolves.toBe(true);
    expect(host.hostTerminate).toHaveBeenCalledOnce();
    expect(runs.agentTeamRunManager.terminateTeamRun).not.toHaveBeenCalled();

    await expect(runs.service.terminateTeamRun("app-member")).rejects.toBeInstanceOf(RunOwnedByApplicationError);

    vi.mocked(host.applicationRunOf).mockClear();
    await expect(runs.service.terminateTeamRunAsOwner("app-run")).resolves.toBe(true);
    expect(host.applicationRunOf).not.toHaveBeenCalled();
    expect(runs.agentTeamRunManager.terminateTeamRun).toHaveBeenCalledExactlyOnceWith("app-run");
    expect(runs.teamRunHistoryCatalogService.recordTeamRunTerminated).toHaveBeenCalledExactlyOnceWith({ teamRunId: "app-run" });

    await expect(runs.service.terminateTeamRun("user-team")).resolves.toBe(true);
    expect(runs.agentTeamRunManager.terminateTeamRun).toHaveBeenLastCalledWith("user-team");
    expect(host.hostTerminate).toHaveBeenCalledOnce();
  });

  it("autobyteus-729: a member's stop goes to its live Team's root as `stop`; an app's Team is refused, a Team not live is RUN_NOT_ACTIVE, nothing is restored", async () => {
    const host = appHost();
    const runs = teamRunsWith(host.applicationRunOf);
    const executeAgentCommand = vi.fn(async () => ({ accepted: true }));
    const getActiveTeamRun = vi.fn((teamRunId: string) => teamRunId === "user-team" ? { executeAgentCommand } : null);
    Object.assign(runs.agentTeamRunManager, { getActiveTeamRun });

    await expect(runs.service.stopTeamRunMember("app-run", "m")).rejects.toBeInstanceOf(RunOwnedByApplicationError);
    await expect(runs.service.stopTeamRunMember("app-member", "m")).rejects.toBeInstanceOf(RunOwnedByApplicationError);
    await expect(runs.service.stopTeamRunMember("stopped-team", "m")).resolves.toEqual({ accepted: false, code: "RUN_NOT_ACTIVE", message: "its team is not running" });
    await expect(runs.service.stopTeamRunMember("user-team", " b ")).resolves.toEqual({ accepted: true });

    expect(executeAgentCommand).toHaveBeenCalledExactlyOnceWith("b", { kind: "stop" });
    expect(host.hostTerminate).not.toHaveBeenCalled();
    expect(runs.agentTeamRunManager.terminateTeamRun).not.toHaveBeenCalled();
  });

  it("autobyteus-959: an accepted Stop of a Team run or of one member notes the failed turns it ended, a refused one does not", async () => {
    const runs = teamRunsWith(appHost().applicationRunOf);
    const executeAgentCommand = vi.fn(async (agentRunId: string) => ({ accepted: agentRunId === "b" }));
    Object.assign(runs.agentTeamRunManager, { getActiveTeamRun: () => ({ executeAgentCommand }) });

    await runs.service.stopTeamRunMember("user-team", "not-a-member");
    await runs.service.stopTeamRunMember("user-team", "b");
    await runs.service.terminateTeamRun("user-team");
    runs.agentTeamRunManager.terminateTeamRun.mockResolvedValueOnce(false);
    await runs.service.terminateTeamRun("did-not-stop");

    expect(runs.turnFailureStops.record.mock.calls).toEqual([
      [{ kind: "agent_team", runId: "user-team" }, "b"], [{ kind: "agent_team", runId: "user-team" }],
    ]);
  });

  it("autobyteus-959: a Team that is a unit of an Org is stopped with its Org, also at a server shutdown: the Org's Stop notes it", async () => {
    const runs = teamRunsWith(appHost().applicationRunOf);
    runs.agentTeamRunManager.getManagedTeamRun.mockReturnValue({ getExecutionTreeSnapshot: () => ({ containedIn: { orgRunId: "org" } }) });

    await expect(runs.service.terminateTeamRun("unit-team")).resolves.toBe(true);

    expect(runs.turnFailureStops.record).not.toHaveBeenCalled();
    expect(runs.teamRunHistoryCatalogService.recordTeamRunTerminated).toHaveBeenCalledExactlyOnceWith({ teamRunId: "unit-team" });
  });
});
