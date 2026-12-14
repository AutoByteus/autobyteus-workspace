import { describe, expect, it, vi } from "vitest";
import { TeamRunMembership } from "../../../../src/agent-team-execution/domain/team-run-membership.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { TeamRunBackend } from "../../../../src/agent-team-execution/backends/team-run-backend.js";
import { TeamRun } from "../../../../src/agent-team-execution/domain/team-run.js";
import { TeamRunContext } from "../../../../src/agent-team-execution/domain/team-run-context.js";
import { createRootExecutionPhysicalScope, createTeamRootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { TeamBackendKind } from "../../../../src/agent-team-execution/domain/team-backend-kind.js";
import { testAgentNode, testTeamRunConfig } from "../../../fixtures/current-team-run-fixtures.js";

const config = testTeamRunConfig({
  rootTeamRunId: "team-run-1",
  coordinatorAddress: "/Coordinator",
  children: [testAgentNode("/Coordinator", { agentRunId: "coordinator-run-1" })],
});

const createBackend = (): TeamRunBackend => ({
  teamRunId: "team-run-1",
  teamBackendKind: TeamBackendKind.MIXED,
  getRuntimeContext: () => null,
  isActive: () => true,
  isTerminated: () => false,
  getLeafAgentStatusSnapshots: vi.fn(() => []),
  hasOpenExecutionWork: vi.fn(() => false),
  reserveDirectAgentInput: vi.fn(),
  deliverToDirectAgent: vi.fn(async () => ({ accepted: true })),
  executeDirectAgentCommand: vi.fn(async () => ({ accepted: true })),
  ensureDirectAgentReady: vi.fn(async () => ({ runId: "coordinator-run-1" }) as never),
  followMembership: vi.fn(),
  prepareTermination: vi.fn(),
  freezeForRootTermination: vi.fn(),
  terminate: vi.fn(async () => ({ accepted: true })),
});

const createRun = (backend: TeamRunBackend): TeamRun => new TeamRun(
  new TeamRunContext({
    physicalScope: createRootExecutionPhysicalScope({
      root: createTeamRootExecutionIdentity("team-run-1"),
      ancestorTeamRunIds: [],
    }),
    teamRunId: "team-run-1",
    teamBackendKind: TeamBackendKind.MIXED,
    membership: new TeamRunMembership({ teamNode: config.rootTeam, handoffs: [] }),
    runtimeContext: null,
  }),
  backend,
);

describe("TeamRun", () => {
  it("delivers input only to the exact direct AgentRun selected by the root", async () => {
    const backend = createBackend();
    const run = createRun(backend);
    const message = new AgentInputUserMessage("continue");

    await expect(run.postMessage(message, "coordinator-run-1")).resolves.toEqual({ accepted: true });
    expect(backend.deliverToDirectAgent).toHaveBeenCalledWith("coordinator-run-1", message);
  });

  it("forwards exact direct-member commands without route or address fallback", async () => {
    const backend = createBackend();
    const run = createRun(backend);
    const command = { kind: "interrupt" as const };

    await expect(run.executeDirectAgentCommand("coordinator-run-1", command)).resolves.toEqual({ accepted: true });
    expect(backend.executeDirectAgentCommand).toHaveBeenCalledWith("coordinator-run-1", command);
  });

  it("makes the exact direct AgentRun ready through the backend, without input (autobyteus-638)", async () => {
    const backend = createBackend();
    const run = createRun(backend);

    await expect(run.ensureDirectAgentReady("coordinator-run-1")).resolves.toEqual({ runId: "coordinator-run-1" });
    expect(backend.ensureDirectAgentReady).toHaveBeenCalledWith("coordinator-run-1");
    expect(backend.deliverToDirectAgent).not.toHaveBeenCalled();
  });

  it("keeps status and open work at the one local backend boundary", async () => {
    const backend = createBackend();
    const run = createRun(backend);

    expect(run.getLeafAgentStatusSnapshots()).toEqual([]);
    expect(run.hasOpenExecutionWork()).toBe(false);
  });
});
