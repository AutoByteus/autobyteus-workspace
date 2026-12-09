import { describe, expect, it, vi } from "vitest";
import {
  ApplicationExecutionShutdownCoordinator,
} from "../../../src/application-platform/execution/application-execution-shutdown-coordinator.js";

type Kind = "general" | "application";

/** The one process manager's live runs: agent runs with their profile, team runs with or without an application binding. */
const liveRuns = (input: Readonly<{
  agents: Record<string, Kind>;
  teams: Record<string, { bound: boolean; members: string[] }>;
  failTeam?: string;
  failAgent?: string;
}>) => {
  const agents = new Map(Object.entries(input.agents));
  const teams = new Map(Object.entries(input.teams));
  const order: string[] = [];
  const agentRunReads = {
    listActiveRuns: () => [...agents.keys()],
    getActiveRun: (runId: string) => (agents.has(runId) ? { executionProfileKind: agents.get(runId) } : null),
    terminateAgentRun: vi.fn(async (runId: string) => {
      order.push(`agent:${runId}`);
      if (runId === input.failAgent) throw new Error(`agent ${runId} failed`);
      agents.delete(runId);
      return true;
    }),
  };
  const teamRunReads = {
    listActiveTeamRuns: () => [...teams.entries()].map(([teamRunId, team]) => ({
      teamRunId,
      getExecutionTreeSnapshot: () => ({ applicationBinding: team.bound ? { applicationId: "app-1", bindingId: "b-1" } : null }),
    })),
    terminateTeamRun: vi.fn(async (teamRunId: string) => {
      order.push(`team:${teamRunId}`);
      if (teamRunId === input.failTeam) throw new Error(`team ${teamRunId} failed`);
      // A team's stop stops its members.
      for (const member of teams.get(teamRunId)?.members ?? []) agents.delete(member);
      teams.delete(teamRunId);
      return true;
    }),
  };
  return { agents, teams, order, runs: { agentRunReads, teamRunReads } as never as ConstructorParameters<typeof ApplicationExecutionShutdownCoordinator>[0] };
};

describe("ApplicationExecutionShutdownCoordinator (autobyteus-80 UC-013)", () => {
  it("stops the application team runs, then the application agent runs, and leaves the user's runs live", async () => {
    const live = liveRuns({
      agents: { "app-agent": "application", "app-member": "application", "user-agent": "general", "user-member": "general" },
      teams: { "app-team": { bound: true, members: ["app-member"] }, "user-team": { bound: false, members: ["user-member"] } },
    });
    const coordinator = new ApplicationExecutionShutdownCoordinator(live.runs);

    await coordinator.stopApplicationRuns();

    // The app team's member stops with its team; it is not stopped a second time.
    expect(live.order).toEqual(["team:app-team", "agent:app-agent"]);
    expect([...live.agents.keys()]).toEqual(["user-agent", "user-member"]);
    expect([...live.teams.keys()]).toEqual(["user-team"]);
  });

  it("is idempotent: a concurrent or later stop shares the first", async () => {
    const live = liveRuns({ agents: { "app-agent": "application" }, teams: {} });
    const coordinator = new ApplicationExecutionShutdownCoordinator(live.runs);

    const first = coordinator.stopApplicationRuns();
    expect(coordinator.stopApplicationRuns()).toBe(first);
    await first;
    await coordinator.stopApplicationRuns();
    expect(live.order).toEqual(["agent:app-agent"]);
  });

  it("continues after a failure and aggregates every failure", async () => {
    const live = liveRuns({
      agents: { "app-agent": "application", "app-other": "application" },
      teams: { "app-team": { bound: true, members: [] } },
      failTeam: "app-team",
      failAgent: "app-agent",
    });
    const coordinator = new ApplicationExecutionShutdownCoordinator(live.runs);

    await expect(coordinator.stopApplicationRuns()).rejects.toMatchObject({
      name: "AggregateError",
      message: "Application execution shutdown failed.",
      errors: [expect.objectContaining({ message: "team app-team failed" }), expect.objectContaining({ message: "agent app-agent failed" })],
    });
    expect(live.order).toEqual(["team:app-team", "agent:app-agent", "agent:app-other"]);
  });
});
