import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { ActiveCollaborationRootDirectory } from "../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { AgentTeamDefinition, TeamMember } from "../../../src/agent-team-definition/domain/agent-team-definition.js";
import { TeamChangeNoticeSource } from "../../../src/agent-team-execution/membership/team-change-notice-source.js";
import { TeamDefinitionChangeListener } from "../../../src/agent-team-execution/membership/team-definition-change-listener.js";
import { TeamMembershipPlanner } from "../../../src/agent-team-execution/membership/team-membership-planner.js";
import { AgentTeamRunManager } from "../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { observeRootTeamRunLifecycle } from "../../../src/agent-team-execution/services/team-run-lifecycle-observer.js";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationAgentTargetAuthorizationService } from "../../../src/application-orchestration/services/application-agent-target-authorization-service.js";
import { ApplicationBoundRunLifecycleGateway } from "../../../src/application-orchestration/services/application-bound-run-lifecycle-gateway.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationRunOwnershipService } from "../../../src/application-orchestration/services/application-run-ownership-service.js";
import { testAgentNode, testMemberExecutionContext, testTeamRunConfig } from "../../fixtures/current-team-run-fixtures.js";
import { offeredModelSelectionValidator, realTeamFactory } from "../../fixtures/driven-team-run-fixtures.js";
import { createRunAccess, createScope } from "../../helpers/application-execution-scope-harness.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL } from "../../helpers/explicit-host-collaborators.js";
import { noDelegations, openTaskRecords } from "../../helpers/no-delegations.js";
import { testViewStreams } from "../../helpers/view-streams.js";

/**
 * A member of an application's team is still working when the user edits the team (autobyteus-87, CR-001 and CR-002).
 * It is "leaving" and finishes its turn: until then it keeps its application's tools and the page's Stop for the whole
 * team reaches it; after its turn it has neither. The real team run, binding observer, tool gate, target
 * authorization, execution scope and the host's Stop run; only the members' agent runs are stand-ins.
 */
const tempDirs: string[] = [];
afterEach(async () => { await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

const definition = (members: Array<[string, string]>) => new AgentTeamDefinition({
  id: "team-root", name: "Root Team", description: "d", instructions: "x",
  nodes: members.map(([name, ref]) => new TeamMember({ memberName: name, ref, refScope: "shared" })),
  coordinatorMemberName: "lead", handoffs: [],
});
const LAUNCHED: Array<[string, string]> = [["lead", "agent-lead"], ["writer", "agent-writer"]];

/** An application's bound team of a lead and a writer, both at work. */
const boundTeamAtWork = async () => {
  const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "application-member-leaving-"));
  tempDirs.push(memoryDir);
  let current = definition(LAUNCHED);
  const planner = new TeamMembershipPlanner({
    teamDefinitions: { getDefinitionById: async () => current, listLoadIssues: async () => [] },
    agentDefinitions: { getAgentDefinitionById: async () => null },
    usability: { check: async (input: { inherited: unknown }) => ({ verdicts: [], inherited: { usable: true, launch: input.inherited } }) } as never,
    agentRunIds: { allocateForAgentDefinition: async (id: string) => `${id}-run` },
  });
  const { factory, runs } = realTeamFactory(memoryDir);
  const manager = new AgentTeamRunManager({
    membershipPlanner: planner, changeNotices: new TeamChangeNoticeSource(),
    delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir,
    flatTeamExecutionFactory: factory,
    memberExecutionContextBuilder: { build: vi.fn(async ({ teamContext, agentNode }) => testMemberExecutionContext({
      rootTeamRunId: teamContext.rootIdentity.rootRunId, memberAddress: agentNode.address, agentRunId: agentNode.agentRunId,
    })) } as never,
    activeRootDirectory: new ActiveCollaborationRootDirectory(), modelSelectionValidator: offeredModelSelectionValidator,
    remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED,
  });
  const root = await manager.createTeamRun({ teamDefinitionName: "Root Team", config: testTeamRunConfig({
    rootTeamRunId: "team_9", rootTeamDefinitionId: "team-root", coordinatorAddress: "/lead", handoffs: [],
    children: [testAgentNode("/lead", { agentRunId: "lead_9", agentDefinitionId: "agent-lead" } as never),
      testAgentNode("/writer", { agentRunId: "writer_9", agentDefinitionId: "agent-writer" } as never)],
  }) });

  let binding = {
    applicationId: "app", bindingId: "binding", launchRequestId: "request", status: "ATTACHED",
    executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "team" },
    runtime: { subject: "TEAM_RUN", teamRunId: "team_9", definitionId: "team-root", members: [
      { memberAddress: "/lead", displayName: "lead", agentRunId: "lead_9" },
      { memberAddress: "/writer", displayName: "writer", agentRunId: "writer_9" }] },
    createdAt: "", updatedAt: "", terminatedAt: null, lastErrorMessage: null,
  } as ApplicationAgentBindingRecord;
  const bindingStore = {
    getBinding: async () => binding,
    persistBinding: async (next: ApplicationAgentBindingRecord) => { binding = next; },
  };
  const runAccess = createRunAccess();
  runAccess.access.teamRuns.getActiveTeamRun.mockReturnValue(root as never);
  runAccess.access.teamRunReads.getActiveTeamRun.mockReturnValue(root as never);
  const { teamExecution } = createScope(runAccess).scope;
  const observer = new ApplicationRunObserverService({
    lifecycleGateway: new ApplicationBoundRunLifecycleGateway({ agentExecution: {} as never, teamExecution: {
      observeTeamRunLifecycle: async (_id: string, listener: never) =>
        observeRootTeamRunLifecycle(root, (subscriber) => manager.subscribeToLifecycle(root.teamRunId, subscriber), listener),
    } as never }),
    bindingStore: bindingStore as never, lookupStore: { replaceBindingLookups: vi.fn() } as never,
    ingressService: { appendBindingLifecycleEvent: async () => undefined } as never, terminalTransitionService: {} as never,
  });
  await observer.attachBinding(binding, { awaitInitialAttached: true });
  const startupGate = { awaitReady: async () => undefined } as never;
  const gate = new ApplicationRunOwnershipService({ startupGate, lookupStore: {} as never, bindingStore: bindingStore as never, teamExecution });
  const host = new ApplicationOrchestrationHostService({
    agentTargetAuthorizationService: new ApplicationAgentTargetAuthorizationService({
      startupGate, availabilityService: { requireApplicationActive: async () => undefined } as never,
      bindingStore: bindingStore as never, lifecycleHub: {} as never,
    }),
    teamExecution,
  } as never);

  for (const agentRunId of ["lead_9", "writer_9"]) {
    await root.postMessage(new AgentInputUserMessage("work"), agentRunId);
    runs.get(agentRunId)!.setStatus("running");
  }
  return {
    runs,
    binding: () => binding.runtime,
    /** The team editor's save, as the live run and the application's binding see it. */
    editTeam: async (members: Array<[string, string]>) => {
      current = definition(members);
      await new TeamDefinitionChangeListener({ liveRuns: () => manager.listActiveTeamRuns(), planner }).definitionsChanged();
      await vi.waitFor(() => expect(binding.runtime).toMatchObject({
        formerMembers: [{ memberAddress: "/writer", displayName: "writer", agentRunId: "writer_9" }],
      }));
    },
    endTurn: async (agentRunId: string) => {
      runs.get(agentRunId)!.setStatus("idle");
      await vi.waitFor(() => expect(root.getExecutionTreeSnapshot().rootTeam.formerMembers?.some((member) => member.leaving)).toBe(false));
    },
    callTool: (agentRunId: string, memberAddress = "/writer") => gate.requireLiveApplicationToolProducer({
      applicationId: "app", bindingId: "binding",
      producer: { kind: "team_member", rootTeamRunId: "team_9", memberAddress: memberAddress as never, agentRunId },
    }).then(() => "allowed", (error: Error) => error.message),
    stop: (memberAddress: string | null) => host.interruptRun("app", { bindingId: "binding", memberAddress: memberAddress as never }),
    interrupts: (agentRunId: string) => runs.get(agentRunId)!.interrupt.mock.calls.length,
  };
};

describe("A member of an application's team that is finishing its turn after the team was edited", () => {
  it("removed: keeps the application's tools and is reached by the whole-team Stop; its address is refused", async () => {
    const team = await boundTeamAtWork();
    await team.editTeam([["lead", "agent-lead"]]);

    await expect(team.callTool("writer_9")).resolves.toBe("allowed");
    await team.stop(null);
    expect([team.interrupts("lead_9"), team.interrupts("writer_9")]).toEqual([1, 1]);
    await expect(team.stop("/writer")).rejects.toMatchObject({ code: "INVALID_TARGET" });
    expect(team.interrupts("writer_9")).toBe(1);

    await team.endTurn("writer_9");
    await expect(team.callTool("writer_9")).resolves.toContain("is not a live execution");
    await team.stop(null);
    expect([team.interrupts("lead_9"), team.interrupts("writer_9")]).toEqual([2, 1]);
  });

  it("replaced at its address: keeps the tools beside its successor; the address now means the successor", async () => {
    const team = await boundTeamAtWork();
    await team.editTeam([["lead", "agent-lead"], ["writer", "agent-writer-two"]]);
    expect(team.binding()).toMatchObject({ members: expect.arrayContaining([
      expect.objectContaining({ memberAddress: "/writer", agentRunId: "agent-writer-two-run" })]) });

    await expect(team.callTool("writer_9")).resolves.toBe("allowed");
    await expect(team.callTool("agent-writer-two-run")).resolves.toBe("allowed");
    await expect(team.callTool("writer_9", "/lead")).resolves.toContain("is not a live execution");
    await expect(team.callTool("someone-else")).resolves.toContain("is not a live execution");
    await team.stop(null);
    expect([team.interrupts("lead_9"), team.interrupts("writer_9")]).toEqual([1, 1]);
    await team.stop("/writer");
    expect(team.interrupts("writer_9")).toBe(1);

    await team.endTurn("writer_9");
    await expect(team.callTool("writer_9")).resolves.toContain("is not a live execution");
    await expect(team.callTool("agent-writer-two-run")).resolves.toBe("allowed");
  });
});
