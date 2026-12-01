import { describe, expect, it, vi } from "vitest";
import { noDelegations } from "../../helpers/no-delegations.js";
import { AgentOrgMemberRunViewProjectionService } from "../../../src/run-history/services/agent-org-member-run-view-projection-service.js";
import { OrgUnitMemberViews } from "../../../src/run-history/services/org-unit-member-views.js";

/**
 * autobyteus-688 C-1, C-6: an Org member's own stream names it by its root only. The Org finds it at its unit (a container
 * Org) or at its location (a released Org), and reads its stored window there; a run it does not hold is refused.
 */

const WINDOW = { replay: [], earlier: null };

const units = (unit: { kind: "agent_team" | "agent"; runId: string } | null) => {
  const teamMembers = { getHistoryWindow: vi.fn(async () => WINDOW) };
  const agentViews = { getHistoryWindowFromMetadata: vi.fn(async () => WINDOW) };
  const views = new OrgUnitMemberViews({
    directory: { containedInOf: vi.fn(), unitOfAgent: vi.fn(async () => unit
      ? { orgAddress: "/writer", run: { rootSubjectKind: unit.kind, rootRunId: unit.runId } } : null) } as never,
    isContainer: async () => true,
    teamMembers: () => teamMembers as never,
    agentViews: agentViews as never,
    metadata: { readMetadata: vi.fn(async () => ({ memoryDir: "/memory/agents/writer-unit" })) } as never,
    tree: noDelegations(),
    tokenUsage: {} as never,
    fileChanges: () => ({}) as never,
  });
  return { views, teamMembers, agentViews };
};

const service = (input: { units?: OrgUnitMemberViews; location?: unknown; agentViews?: unknown }) =>
  new AgentOrgMemberRunViewProjectionService({ tree: noDelegations(), peerRunOf: () => null, memoryDir: "/memory",
    agentRunViewProjectionService: (input.agentViews ?? { getHistoryWindowFromMetadata: vi.fn(async () => WINDOW) }) as never,
    locations: { findAgent: vi.fn(async () => input.location ?? null) } as never, tokenUsage: {} as never, units: input.units });

describe("AgentOrgMemberRunViewProjectionService, a member's own stream (autobyteus-688 C-6)", () => {
  it("a container Org's Team unit member: read through the Team member reads", async () => {
    const { views, teamMembers } = units({ kind: "agent_team", runId: "unit-team" });
    const org = service({ units: views });
    await expect(org.hasMember("org-1", "member-run")).resolves.toBe(true);
    await expect(org.getHistoryWindow("org-1", "member-run")).resolves.toEqual(WINDOW);
    expect(teamMembers.getHistoryWindow).toHaveBeenCalledWith("unit-team", "member-run");
  });

  it("a container Org's direct agent: read from its own run", async () => {
    const { views, agentViews } = units({ kind: "agent", runId: "writer-unit" });
    await expect(service({ units: views }).getHistoryWindow("org-1", "writer-unit")).resolves.toEqual(WINDOW);
    expect(agentViews.getHistoryWindowFromMetadata).toHaveBeenCalledWith(expect.objectContaining({ runId: "writer-unit" }));
  });

  it("a container Org that does not hold the run refuses it", async () => {
    await expect(service({ units: units(null).views }).hasMember("org-1", "stranger")).resolves.toBe(false);
  });

  it("a released Org reads the member at its location; a run another Org holds is not its member", async () => {
    const located = { rootRunId: "org-1", agentRunId: "member-run", memberAddress: "/writer", executionKind: "configured",
      configuredPlacement: { launchConfiguration: { runtimeKind: "autobyteus" } }, memoryDir: "/memory/orgs/org-1/member-run" };
    const agentViews = { getHistoryWindowFromMetadata: vi.fn(async () => WINDOW) };
    const released = service({ location: located, agentViews });
    await expect(released.hasMember("org-1", "member-run")).resolves.toBe(true);
    await expect(service({ location: { ...located, rootRunId: "org-2" } }).hasMember("org-1", "member-run")).resolves.toBe(false);
  });
});
