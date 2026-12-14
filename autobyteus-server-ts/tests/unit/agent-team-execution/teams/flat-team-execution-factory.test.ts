import { describe, expect, it, vi } from "vitest";
import { TeamRunMembership } from "../../../../src/agent-team-execution/domain/team-run-membership.js";
import {
  createAgentOrgRootExecutionIdentity,
  createRootExecutionPhysicalScope,
  createTeamRootExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { FlatTeamExecutionFactory } from "../../../../src/agent-team-execution/local/flat-team-execution-factory.js";
import { testAgentNode, testAgentTeamNode } from "../../../fixtures/current-team-run-fixtures.js";
import { OFFERED_MODEL_EXECUTION_FACTORY } from "../../../helpers/explicit-host-collaborators.js";

const callbacks = Object.freeze({
  buildMemberExecutionContext: vi.fn(),
  publishAgentEvent: vi.fn(),
  commitPlatformBindingChange: vi.fn(),
});

const node = (address: "/" | "/ReviewTeam", teamRunId: string) => testAgentTeamNode({
  address,
  teamRunId,
  coordinatorAddress: `${address === "/" ? "" : address}/Lead`,
  children: [testAgentNode(`${address === "/" ? "" : address}/Lead`)],
});

describe("FlatTeamExecutionFactory", () => {
  it.each([
    {
      kind: "Team root",
      root: createTeamRootExecutionIdentity("team-root-run"),
      ancestors: [] as string[],
      teamNode: node("/", "team-root-run"),
    },
    {
      kind: "Org-mounted Team",
      root: createAgentOrgRootExecutionIdentity("org-root-run"),
      ancestors: ["mounted-team-run"],
      teamNode: node("/ReviewTeam", "mounted-team-run"),
    },
  ])("materializes one Agent-only $kind without a public root aggregate or member activation", async ({ root, ancestors, teamNode }) => {
    const physicalScope = createRootExecutionPhysicalScope({ root, ancestorTeamRunIds: ancestors });
    const prepareNewAgentRun = vi.fn();
    const prepared = await new FlatTeamExecutionFactory({ executionFactory: OFFERED_MODEL_EXECUTION_FACTORY, agentRunManager: { prepareNewAgentRun } as never }).beginMaterialization({
      physicalScope,
      membership: new TeamRunMembership({ teamNode, handoffs: [] }),
      activationMode: "fresh",
      callbacks,
    }).prepare();

    expect(prepared.teamRun.teamRunId).toBe(teamNode.teamRunId);
    expect(prepared.teamRun.context.physicalScope).toEqual(physicalScope);
    expect(prepared.teamRun.context.membership.memberContexts().map((item) => item.address))
      .toEqual(teamNode.children.map((item) => item.address));
    prepared.commitAfterDurability();
    expect(prepared.teamRun.isActive()).toBe(true);
    // Scope-only: members stay Offline and no AgentRun is prepared until a member receives work.
    expect(prepared.teamRun.getLeafAgentStatusSnapshots().map((item) => item.details.status)).toEqual(["offline"]);
    expect(prepareNewAgentRun).not.toHaveBeenCalled();
    expect(callbacks.buildMemberExecutionContext).not.toHaveBeenCalled();
  });

  it("rejects an Org-mounted Team scope that omits its physical TeamRun ancestry", async () => {
    const root = createAgentOrgRootExecutionIdentity("org-root-run");
    await expect(() => new FlatTeamExecutionFactory({ executionFactory: OFFERED_MODEL_EXECUTION_FACTORY }).beginMaterialization({
      physicalScope: createRootExecutionPhysicalScope({ root, ancestorTeamRunIds: [] }),
      membership: new TeamRunMembership({ teamNode: node("/ReviewTeam", "mounted-team-run"), handoffs: [] }),
      activationMode: "fresh",
      callbacks,
    })).toThrow("contains TeamRun 'none', not 'mounted-team-run'");
  });
});
