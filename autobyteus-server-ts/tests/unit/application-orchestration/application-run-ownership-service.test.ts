import { describe, expect, it, vi } from "vitest";
import type { AgentTeamAddress } from "../../../src/agent-collaboration/domain/agent-team-address.js";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationRunOwnershipService } from "../../../src/application-orchestration/services/application-run-ownership-service.js";

const binding = (input: {
  status?: ApplicationAgentBindingRecord["status"];
  applicationId?: string;
  bindingId?: string;
  team?: boolean;
} = {}): ApplicationAgentBindingRecord => ({
  applicationId: input.applicationId ?? "app-1",
  bindingId: input.bindingId ?? "binding-1",
  launchRequestId: "launch-1",
  status: input.status ?? "ATTACHED",
  executionResourceRef: {
    source: "bundle",
    kind: input.team ? "AGENT_TEAM" : "AGENT",
    localId: input.team ? "team-1" : "agent-1",
  },
  runtime: input.team
    ? {
        subject: "TEAM_RUN",
        teamRunId: "team-run-1",
        definitionId: "team-def-1",
        members: [{
          memberAddress: "/worker",
          displayName: "Worker",
          agentRunId: "member-run-1",
        }],
      }
    : {
        subject: "AGENT_RUN",
        agentRunId: "agent-run-1",
        definitionId: "agent-def-1",
        members: [],
      },
  createdAt: "2026-08-25T10:00:00.000Z",
  updatedAt: "2026-08-25T10:00:00.000Z",
  terminatedAt: null,
  lastErrorMessage: null,
});

const harness = (input: {
  lookup?: { runId: string; applicationId: string; bindingId: string } | null;
  storedBinding?: ApplicationAgentBindingRecord | null;
  awaitReady?: () => Promise<void>;
  requireLiveTeamMember?: (identity: {
    rootTeamRunId: string;
    memberAddress: string;
    agentRunId: string;
  }) => Promise<void>;
} = {}) => {
  const getLookupByRunId = vi.fn(() => input.lookup ?? null);
  const getBinding = vi.fn(async () => input.storedBinding ?? null);
  const awaitReady = vi.fn(input.awaitReady ?? (async () => undefined));
  const requireLiveTeamMember = vi.fn(input.requireLiveTeamMember ?? (async () => undefined));
  return {
    awaitReady,
    getLookupByRunId,
    getBinding,
    requireLiveTeamMember,
    service: new ApplicationRunOwnershipService({
      startupGate: { awaitReady },
      lookupStore: { getLookupByRunId },
      bindingStore: { getBinding },
      teamExecution: { requireLiveTeamMember } as never,
    }),
  };
};

describe("ApplicationRunOwnershipService", () => {
  it("awaits startup recovery before consulting ownership evidence", async () => {
    let release!: () => void;
    const ready = new Promise<void>((resolve) => { release = resolve; });
    const { service, getLookupByRunId } = harness({ awaitReady: () => ready });

    const decision = service.hasLiveRunOwnership({ runId: "agent-run-1" });
    await Promise.resolve();
    expect(getLookupByRunId).not.toHaveBeenCalled();

    release();
    await expect(decision).resolves.toBe(false);
    expect(getLookupByRunId).toHaveBeenCalledWith("agent-run-1");
  });

  it("fails closed without reading ownership evidence when startup recovery fails", async () => {
    const startupError = new Error("startup recovery failed");
    const { service, getLookupByRunId, getBinding } = harness({
      awaitReady: async () => { throw startupError; },
    });

    await expect(service.hasLiveRunOwnership({ runId: "agent-run-1" }))
      .rejects.toBe(startupError);
    expect(getLookupByRunId).not.toHaveBeenCalled();
    expect(getBinding).not.toHaveBeenCalled();
  });

  it.each(["ATTACHED", "TERMINATING", "FAILED"] as const)(
    "keeps a verified %s binding Application-owned",
    async (status) => {
      const storedBinding = binding({ status });
      const { service, getBinding } = harness({
        lookup: { runId: "agent-run-1", applicationId: "app-1", bindingId: "binding-1" },
        storedBinding,
      });

      await expect(service.hasLiveRunOwnership({ runId: "agent-run-1" }))
        .resolves.toBe(true);
      expect(getBinding).toHaveBeenCalledWith("app-1", "binding-1");
    },
  );

  it.each(["TERMINATED", "ORPHANED"] as const)(
    "releases a verified %s binding even before lookup cleanup",
    async (status) => {
      const { service } = harness({
        lookup: { runId: "team-run-1", applicationId: "app-1", bindingId: "binding-1" },
        storedBinding: binding({ status, team: true }),
      });

      await expect(service.hasLiveRunOwnership({ runId: "team-run-1" }))
        .resolves.toBe(false);
    },
  );

  it("keeps a removed member's run as the binding's own (autobyteus-87)", async () => {
    const team = binding({ team: true });
    const { service } = harness({
      lookup: null,
      storedBinding: { ...team, runtime: { ...team.runtime, formerMembers: [
        { memberAddress: "/checker", displayName: "checker", agentRunId: "removed-run-1" }] } } as ApplicationAgentBindingRecord,
    });
    const applicationBinding = { applicationId: "app-1", bindingId: "binding-1" };

    await expect(service.hasLiveRunOwnership({ runId: "removed-run-1", applicationBinding })).resolves.toBe(true);
    await expect(service.hasLiveRunOwnership({ runId: "someone-else", applicationBinding })).rejects.toThrow("does not own run");
  });

  it("uses canonical provenance while a nonterminal Team lookup is being rebuilt", async () => {
    const { service, getBinding } = harness({
      lookup: null,
      storedBinding: binding({ team: true }),
    });

    await expect(service.hasLiveRunOwnership({
      runId: "member-run-1",
      applicationBinding: { applicationId: "app-1", bindingId: "binding-1" },
    })).resolves.toBe(true);
    expect(getBinding).toHaveBeenCalledWith("app-1", "binding-1");
  });

  it("fails closed when lookup and canonical provenance disagree", async () => {
    const { service, getBinding } = harness({
      lookup: { runId: "agent-run-1", applicationId: "other-app", bindingId: "other-binding" },
      storedBinding: binding(),
    });

    await expect(service.hasLiveRunOwnership({
      runId: "agent-run-1",
      applicationBinding: { applicationId: "app-1", bindingId: "binding-1" },
    })).rejects.toThrow("evidence disagrees");
    expect(getBinding).not.toHaveBeenCalled();
  });

  it("fails closed for a missing or identity-mismatched referenced binding", async () => {
    const missing = harness({ lookup: null, storedBinding: null });
    await expect(missing.service.hasLiveRunOwnership({
      runId: "agent-run-1",
      applicationBinding: { applicationId: "app-1", bindingId: "binding-1" },
    })).rejects.toThrow("was not found");

    const mismatch = harness({
      lookup: { runId: "unexpected-run", applicationId: "app-1", bindingId: "binding-1" },
      storedBinding: binding(),
    });
    await expect(mismatch.service.hasLiveRunOwnership({ runId: "unexpected-run" }))
      .rejects.toThrow("does not own run");
  });

  it("authorizes an exact attached standalone producer and returns immutable caller provenance", async () => {
    const { service } = harness({ storedBinding: binding() });

    const caller = await service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: { kind: "agent", agentRunId: "agent-run-1" },
    });

    expect(caller).toEqual({
      applicationId: "app-1",
      bindingId: "binding-1",
      agentRunId: "agent-run-1",
    });
    expect(Object.isFrozen(caller)).toBe(true);
  });

  it.each([
    ["wrong application", { applicationId: "other-app", bindingId: "binding-1", producer: { kind: "agent", agentRunId: "agent-run-1" } }],
    ["wrong binding", { applicationId: "app-1", bindingId: "other-binding", producer: { kind: "agent", agentRunId: "agent-run-1" } }],
    ["wrong run", { applicationId: "app-1", bindingId: "binding-1", producer: { kind: "agent", agentRunId: "other-run" } }],
  ] as const)("rejects a standalone producer with %s identity evidence", async (_label, identity) => {
    const { service } = harness({ storedBinding: binding() });
    await expect(service.requireLiveApplicationToolProducer(identity))
      .rejects.toThrow();
  });

  // autobyteus-97: `FAILED` says what happened last, not that the run has ended, so its tools stay.
  it.each(["ATTACHED", "FAILED"] as const)("admits the tool call of a %s run, standalone and Team member", async (status) => {
    await expect(harness({ storedBinding: binding({ status }) }).service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: { kind: "agent", agentRunId: "agent-run-1" },
    })).resolves.toMatchObject({ agentRunId: "agent-run-1" });

    const team = harness({ storedBinding: binding({ status, team: true }) });
    await expect(team.service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: { kind: "team_member", rootTeamRunId: "team-run-1", memberAddress: "/worker" as AgentTeamAddress, agentRunId: "member-run-1" },
    })).resolves.toMatchObject({ agentRunId: "member-run-1", memberAddress: "/worker" });
    expect(team.requireLiveTeamMember).toHaveBeenCalledOnce();
  });

  it.each(["TERMINATING", "TERMINATED", "ORPHANED"] as const)(
    "refuses the tool call of a %s run even though historical ownership remains readable",
    async (status) => {
      const { service } = harness({ storedBinding: binding({ status }) });

      await expect(service.requireLiveApplicationToolProducer({
        applicationId: "app-1",
        bindingId: "binding-1",
        producer: { kind: "agent", agentRunId: "agent-run-1" },
      })).rejects.toThrow("is not live");
    },
  );

  it("refuses a member that is not live, also while the Team run reads FAILED", async () => {
    const { service } = harness({
      storedBinding: binding({ status: "FAILED", team: true }),
      requireLiveTeamMember: async () => { throw new Error("member is not live"); },
    });

    await expect(service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: { kind: "team_member", rootTeamRunId: "team-run-1", memberAddress: "/worker" as AgentTeamAddress, agentRunId: "member-run-1" },
    })).rejects.toThrow("member is not live");
  });

  it("authorizes configured and dynamically spawned Team members through live Team topology", async () => {
    const { service, requireLiveTeamMember } = harness({ storedBinding: binding({ team: true }) });
    for (const producer of [
      {
        kind: "team_member" as const,
        rootTeamRunId: "team-run-1",
        memberAddress: "/worker" as const,
        agentRunId: "member-run-1",
      },
      {
        kind: "team_member" as const,
        rootTeamRunId: "team-run-1",
        memberAddress: "/worker/dynamic" as const,
        agentRunId: "dynamic-run-1",
      },
    ]) {
      await expect(service.requireLiveApplicationToolProducer({
        applicationId: "app-1",
        bindingId: "binding-1",
        producer,
      })).resolves.toEqual({
        applicationId: "app-1",
        bindingId: "binding-1",
        agentRunId: producer.agentRunId,
        memberAddress: producer.memberAddress,
      });
    }
    expect(requireLiveTeamMember).toHaveBeenNthCalledWith(1, {
      root: { rootSubjectKind: "agent_team", rootRunId: "team-run-1" },
      memberAddress: "/worker",
      agentRunId: "member-run-1",
    });
    expect(requireLiveTeamMember).toHaveBeenNthCalledWith(2, {
      root: { rootSubjectKind: "agent_team", rootRunId: "team-run-1" },
      memberAddress: "/worker/dynamic",
      agentRunId: "dynamic-run-1",
    });
  });

  it("rejects a producer of another root without asking, and any other as the Team run judges it", async () => {
    const { service, requireLiveTeamMember } = harness({
      storedBinding: binding({ team: true }),
      requireLiveTeamMember: async () => { throw new Error("Team member is not live."); },
    });

    await expect(service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: {
        kind: "team_member",
        rootTeamRunId: "wrong-root",
        memberAddress: "/worker",
        agentRunId: "member-run-1",
      },
    })).rejects.toThrow("does not own root Team");
    expect(requireLiveTeamMember).not.toHaveBeenCalled();

    await expect(service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: {
        kind: "team_member",
        rootTeamRunId: "team-run-1",
        memberAddress: "/worker",
        agentRunId: "wrong-member-run",
      },
    })).rejects.toThrow("Team member is not live");

    await expect(service.requireLiveApplicationToolProducer({
      applicationId: "app-1",
      bindingId: "binding-1",
      producer: {
        kind: "team_member",
        rootTeamRunId: "team-run-1",
        memberAddress: "/worker/dynamic",
        agentRunId: "stale-dynamic-run",
      },
    })).rejects.toThrow("Team member is not live");
    expect(requireLiveTeamMember).toHaveBeenCalledTimes(2);
  });
});
