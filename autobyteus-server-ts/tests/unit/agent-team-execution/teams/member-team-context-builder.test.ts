import { NOT_DELEGATED } from "../../../helpers/run-collaboration.js";
import { TeamRunMembership } from "../../../../src/agent-team-execution/domain/team-run-membership.js";
import { describe, expect, it, vi } from "vitest";
import {
  createRootExecutionPhysicalScope,
  createTeamRootExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { TeamBackendKind } from "../../../../src/agent-team-execution/domain/team-backend-kind.js";
import type { TeamRunAgentNode, TeamRunConfig } from "../../../../src/agent-team-execution/domain/team-run-config.js";
import { TeamRunContext } from "../../../../src/agent-team-execution/domain/team-run-context.js";
import {
  FlatAgentExecutionContext,
  FlatTeamExecutionContext,
} from "../../../../src/agent-team-execution/local/flat-team-execution-context.js";
import { MemberExecutionContextBuilder } from "../../../../src/agent-team-execution/services/member-team-context-builder.js";
import {
  testAgentNode,
  testMemberTaskCapability,
  testTeamRunConfig,
} from "../../../fixtures/current-team-run-fixtures.js";

const buildBuilder = (definitions: Record<string, { name?: string; instructions?: string; toolNames?: string[] }> = {}) =>
  new MemberExecutionContextBuilder({
    getDefinitionById: vi.fn(async (id: string) => definitions[id] ?? null),
  } as never, NOT_DELEGATED);

const buildContext = (config: TeamRunConfig, agents: readonly TeamRunAgentNode[]) => new TeamRunContext({
  physicalScope: createRootExecutionPhysicalScope({
    root: createTeamRootExecutionIdentity(config.rootTeam.teamRunId),
    ancestorTeamRunIds: [],
  }),
  teamRunId: config.rootTeam.teamRunId,
  teamBackendKind: TeamBackendKind.MIXED,
  membership: new TeamRunMembership({ teamNode: config.rootTeam, handoffs: config.handoffs }),
  runtimeContext: new FlatTeamExecutionContext({ configuredMemberActivationMode: "fresh" }),
});

const acceptedDelivery = vi.fn(async () => ({ accepted: true }));

describe("MemberExecutionContextBuilder", () => {
  it("builds one tagged Team-root identity and preserves filtered handoff order", async () => {
    const coordinator = testAgentNode("/coordinator", { agentRunId: "run-coordinator" });
    const reviewer = testAgentNode("/reviewer", { agentRunId: "run-reviewer" });
    const handoffs = [
      { from: "/coordinator", to: "/reviewer", rules: ["First rule.", "Second rule."] },
      { from: "/reviewer", to: "/coordinator", rules: ["Return when ready."] },
    ];
    const config = testTeamRunConfig({
      rootTeamRunId: "team-1",
      rootTeamDefinitionId: "team-def-1",
      coordinatorAddress: coordinator.address,
      children: [coordinator, reviewer],
      handoffs,
    });
    const taskCapability = testMemberTaskCapability("team-1");
    const result = await buildBuilder({
      "team-def-1": { name: "Product Team", instructions: "Coordinate carefully." },
    }).build({
      teamContext: buildContext(config, [coordinator, reviewer]),
      agentNode: coordinator,
      deliverInterAgentMessage: acceptedDelivery,
      taskCapability,
    });

    expect(result.authoredEnclosingScopeInstruction).toBe("Coordinate carefully.");
    expect(result.identity).toEqual({
      root: { rootSubjectKind: "agent_team", rootRunId: "team-1" },
      memberAddress: "/coordinator",
      agentRunId: "run-coordinator",
    });
    expect(result.collaboration.outgoingHandoffs()).toEqual([handoffs[0]]);
    expect(result.tasks.root).toEqual({ rootSubjectKind: "agent_team", rootRunId: "team-1" });
    expect(Object.keys(result.identity).sort()).toEqual(["agentRunId", "memberAddress", "root"]);
    expect(Object.isFrozen(result.identity)).toBe(true);
    expect(Object.isFrozen(result.collaboration.outgoingHandoffs())).toBe(true);
  });

  it("reads the team's text at each build, so a member that starts again is told the text of then (autobyteus-87)", async () => {
    const coordinator = testAgentNode("/coordinator", { agentRunId: "run-coordinator" });
    const config = testTeamRunConfig({ rootTeamRunId: "team-1", rootTeamDefinitionId: "team-def-1",
      coordinatorAddress: coordinator.address, children: [coordinator] });
    const definitions = { "team-def-1": { instructions: "The first text." } };
    const builder = buildBuilder(definitions);
    const build = () => builder.build({ teamContext: buildContext(config, [coordinator]), agentNode: coordinator,
      deliverInterAgentMessage: acceptedDelivery, taskCapability: testMemberTaskCapability("team-1") });

    expect((await build()).authoredEnclosingScopeInstruction).toBe("The first text.");
    definitions["team-def-1"] = { instructions: "The later text." };
    expect((await build()).authoredEnclosingScopeInstruction).toBe("The later text.");
  });

  it("delivers through the Team-private adapter with the exact sender identity", async () => {
    const coordinator = testAgentNode("/coordinator", { agentRunId: "run-coordinator" });
    const reviewer = testAgentNode("/reviewer", { agentRunId: "run-reviewer" });
    const config = testTeamRunConfig({
      rootTeamRunId: "team-1",
      coordinatorAddress: coordinator.address,
      children: [coordinator, reviewer],
    });
    const deliver = vi.fn(async () => ({ accepted: true }));
    const result = await buildBuilder().build({
      teamContext: buildContext(config, [coordinator, reviewer]),
      agentNode: coordinator,
      deliverInterAgentMessage: deliver,
      taskCapability: testMemberTaskCapability("team-1"),
    });

    await expect(result.collaboration.deliverLogicalMessage({
      recipientAddress: "/reviewer",
      content: " Please review. ",
      referenceFiles: ["/tmp/context.md"],
    })).resolves.toEqual({ accepted: true });
    expect(deliver).toHaveBeenCalledWith({
      rootTeamRunId: "team-1",
      recipientAddress: "/reviewer",
      sender: {
        participant: {
          kind: "agent",
          identity: result.identity,
          displayName: "coordinator",
        },
      },
      content: "Please review.",
      messageType: null,
      referenceFiles: ["/tmp/context.md"],
    });
  });

  it("keeps delivery enabled when no outgoing handoff is configured", async () => {
    const solo = testAgentNode("/solo", { agentRunId: "run-solo" });
    const config = testTeamRunConfig({
      rootTeamRunId: "team-solo",
      coordinatorAddress: solo.address,
      children: [solo],
    });
    const deliver = vi.fn(async () => ({ accepted: true }));
    const result = await buildBuilder().build({
      teamContext: buildContext(config, [solo]),
      agentNode: solo,
      deliverInterAgentMessage: deliver,
      taskCapability: testMemberTaskCapability("team-solo"),
    });

    expect(result.collaboration.outgoingHandoffs()).toEqual([]);
    await result.collaboration.deliverLogicalMessage({ recipientAddress: "/solo", content: "Continue." });
    expect(deliver).toHaveBeenCalledOnce();
  });

  // autobyteus-965: the Team's tools are read when they are asked for, and only a member of the Team has them.
  it("gives a member its Team's tools as the Team has them at each read, and none once the Team is gone", async () => {
    const coordinator = testAgentNode("/coordinator", { agentRunId: "run-coordinator" });
    const config = testTeamRunConfig({
      rootTeamRunId: "team-1",
      rootTeamDefinitionId: "team-def-1",
      coordinatorAddress: coordinator.address,
      children: [coordinator],
    });
    const definitions: Record<string, { instructions?: string; toolNames?: string[] }> = {
      "team-def-1": { instructions: "Coordinate.", toolNames: ["read_file"] },
    };
    const result = await buildBuilder(definitions).build({
      teamContext: buildContext(config, [coordinator]),
      agentNode: coordinator,
      deliverInterAgentMessage: acceptedDelivery,
      taskCapability: testMemberTaskCapability("team-1"),
    });

    await expect(result.teamToolNames!()).resolves.toEqual(["read_file"]);
    definitions["team-def-1"] = { instructions: "Coordinate.", toolNames: ["cmr_echo"] };
    await expect(result.teamToolNames!()).resolves.toEqual(["cmr_echo"]);
    delete definitions["team-def-1"];
    await expect(result.teamToolNames!()).resolves.toEqual([]);
  });

  it("gives a task agent at a member's address no Team tools", async () => {
    const coordinator = testAgentNode("/coordinator", { agentRunId: "run-coordinator" });
    const config = testTeamRunConfig({
      rootTeamRunId: "team-1",
      rootTeamDefinitionId: "team-def-1",
      coordinatorAddress: coordinator.address,
      children: [coordinator],
    });
    const result = await buildBuilder({ "team-def-1": { toolNames: ["read_file"] } }).build({
      teamContext: buildContext(config, [coordinator]),
      agentNode: testAgentNode("/coordinator", { agentRunId: "run-task-agent" }),
      deliverInterAgentMessage: acceptedDelivery,
      taskCapability: testMemberTaskCapability("team-1"),
    });

    expect(result.collaborationRole).toBe("task_agent");
    expect(result.teamToolNames).toBeNull();
  });

  it("rejects missing or differently rooted task command capabilities", async () => {
    const solo = testAgentNode("/solo", { agentRunId: "run-solo" });
    const config = testTeamRunConfig({
      rootTeamRunId: "team-solo",
      coordinatorAddress: solo.address,
      children: [solo],
    });
    const input = {
      teamContext: buildContext(config, [solo]),
      agentNode: solo,
      deliverInterAgentMessage: acceptedDelivery,
    };

    await expect(buildBuilder().build({ ...input, taskCapability: undefined as never }))
      .rejects.toThrow("MemberTaskCapability is required");
    await expect(buildBuilder().build({
      ...input,
      taskCapability: testMemberTaskCapability("other-team"),
    })).rejects.toThrow("same root");
  });
});
