import { describe, expect, it, vi } from "vitest";
import {
  isInsideSenderTeamInstances,
  messagePlacement,
  reachingAddressOf,
  resolveMessageRecipient,
  type MessageRecipientIndexPort,
  type SenderTeamInstance,
} from "../../../../src/agent-collaboration/collaborators/message-recipient-resolution.js";
import { mentionViewerOf, mentionViewerRelation } from "../../../../src/agent-collaboration/collaborators/mention-viewer.js";
import { resolveDelegationPlacement } from "../../../../src/agent-collaboration/collaborators/catalog-delegation.js";
import { CollaboratorAddError } from "../../../../src/agent-collaboration/collaborators/collaborator-errors.js";
import { CollaborationContractError } from "../../../../src/agent-collaboration/domain/collaboration-contract-error.js";
import type { AgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import type { TaskTeamExecutionSource } from "../../../../src/run-history/domain/run-execution-tree-shared-records.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

const a = (value: string) => value as AgentTeamAddress;

/** Two parallel copies of `/team` (copy-1, copy-2) and run-wide standing instances `/pm` and `/team/writer`. */
const port = (overrides: Partial<MessageRecipientIndexPort> = {}): MessageRecipientIndexPort => {
  const instances: Record<string, SenderTeamInstance[]> = {
    "copy-1-lead": [{ teamRunId: "copy-1", address: a("/team") }],
    "copy-2-lead": [{ teamRunId: "copy-2", address: a("/team") }],
  };
  const members: Record<string, Record<string, string>> = {
    "copy-1": { "/team": "copy-1-lead", "/team/lead": "copy-1-lead", "/team/writer": "copy-1-writer" },
    "copy-2": { "/team": "copy-2-lead", "/team/lead": "copy-2-lead" },
  };
  return {
    teamInstancesOf: (sender) => instances[sender] ?? [],
    memberOfInstance: (teamRunId, address) => {
      const runId = members[teamRunId]?.[address];
      return runId ? messagePlacement(address === "/team" ? "agent_team" : "agent", address, { agentRunId: runId, address }) : null;
    },
    getMessagePlacement: (address) => ["/team/writer", "/pm"].includes(address)
      ? messagePlacement("agent", address, { agentRunId: `wide${address.replaceAll("/", "-")}`, address })
      : null,
    isOwnTeamAddress: () => false,
    formerMemberAt: () => null,
    ...overrides,
  };
};

describe("MessageRecipientResolution (DS-002, CM-4)", () => {
  const resolve = (sender: string, address: string) => resolveMessageRecipient({
    port: () => port(), senderAgentRunId: sender, address: a(address),
  });

  it("resolves inside the sender's own instance first, so parallel copies never cross (REQ-007)", () => {
    expect(resolve("copy-1-lead", "/team/writer")).toMatchObject({ receiver: { agentRunId: "copy-1-writer" } });
    expect(resolve("copy-1-lead", "/team")).toMatchObject({ kind: "agent_team", receiver: { agentRunId: "copy-1-lead" } });
  });

  it("never falls through inside the instance prefix (AR-003)", () => {
    // copy-2 has no writer: the run-wide `/team/writer` must not be reached.
    expect(() => resolve("copy-2-lead", "/team/writer")).toThrow(expect.objectContaining({ code: "COLLABORATION_TARGET_NOT_FOUND" }));
  });

  it("resolves addresses outside every instance run-wide", () => {
    expect(resolve("copy-1-lead", "/pm")).toMatchObject({ receiver: { agentRunId: "wide-pm" } });
    expect(resolve("pm", "/team/writer")).toMatchObject({ receiver: { agentRunId: "wide-team-writer" } });
  });

  it("an address that is not a standing instance is not found with delegate_task guidance; nothing is created (AC-005)", () => {
    const attempt = () => resolve("pm", "/product_team");
    expect(attempt).toThrow(CollaborationContractError);
    expect(attempt).toThrow(
      "No agent or agent team you can talk with has the address /product_team. To answer a message or report your task result, use send_message_to with target_agent_run_id set to the sender run id. To have a task done by a new agent, use delegate_task.",
    );
    expect(attempt).toThrow(expect.objectContaining({ code: "COLLABORATION_TARGET_NOT_FOUND" }));
  });
});

describe("reachingAddressOf (design T-5, SR-015)", () => {
  const agent = (memberAddress: string, agentRunId: string) => ({ memberAddress: a(memberAddress), agentRunId });

  it("gives a configured agent's address when it reaches exactly that agent, run-wide (task message) and from a viewer (header)", () => {
    expect(reachingAddressOf(port(), null, agent("/pm", "wide-pm"))).toBe("/pm");
    expect(reachingAddressOf(port(), "copy-1-lead", agent("/pm", "wide-pm"))).toBe("/pm");
  });

  it("gives no address for a task agent at a configured address: the address reaches the configured agent, not it", () => {
    expect(reachingAddressOf(port(), null, agent("/pm", "pm-task-agent"))).toBeNull();
  });

  it("gives a team member's address to a teammate, but not run-wide or from outside its team", () => {
    expect(reachingAddressOf(port(), "copy-1-lead", agent("/team/writer", "copy-1-writer"))).toBe("/team/writer");
    // Run-wide `/team/writer` is another agent; from copy-2 there is no writer at all.
    expect(reachingAddressOf(port(), null, agent("/team/writer", "copy-1-writer"))).toBeNull();
    expect(reachingAddressOf(port(), "copy-2-lead", agent("/team/writer", "copy-1-writer"))).toBeNull();
    expect(reachingAddressOf(port(), "pm", agent("/team/lead", "copy-1-lead"))).toBeNull();
  });
});

describe("own-Team membership test (CM-1, DEC-008)", () => {
  const instances: SenderTeamInstance[] = [{ teamRunId: "t", address: a("/team") }];
  it("is the sender's own address, the instance's own address, and every address inside it at any depth", () => {
    expect(isInsideSenderTeamInstances(instances, "/team/lead", "/team/lead")).toBe(true);
    expect(isInsideSenderTeamInstances(instances, "/team/lead", "/team")).toBe(true);
    expect(isInsideSenderTeamInstances(instances, "/team/lead", "/team/writer")).toBe(true);
    expect(isInsideSenderTeamInstances(instances, "/team/lead", "/team/sub/deep/x")).toBe(true);
  });
  it("is not a sibling unit or a similarly named prefix", () => {
    expect(isInsideSenderTeamInstances(instances, "/team/lead", "/team_b")).toBe(false);
    expect(isInsideSenderTeamInstances(instances, "/team/lead", "/other/x")).toBe(false);
    expect(isInsideSenderTeamInstances([], "/pm", "/team")).toBe(false);
    expect(isInsideSenderTeamInstances([], "/pm", "/pm")).toBe(true);
  });
});

describe("mention viewer relation (REQ-008)", () => {
  const placements = new Map<string, unknown>([
    ["/pm", { kind: "agent", receiver: { agentRunId: "run-pm" } }],
    ["/pm/helper", { kind: "agent", receiver: { agentRunId: "run-helper" } }],
  ]);
  const index = {
    getMessagePlacement: (address: string) => (placements.get(address) ?? null) as never,
    isOwnTeamAddress: (_sender: string, address: string) => address === "/pm" || address === "/pm/helper" || address === "/team",
  };
  it("is self by the viewer's own placement identity, own_team for its own team, and other otherwise", () => {
    const relation = mentionViewerRelation(index, "run-pm");
    expect(relation(a("/pm"))).toBe("self");
    expect(relation(a("/pm/helper"))).toBe("own_team");
    expect(relation(a("/team"))).toBe("own_team");
    expect(relation(a("/catalog_unit"))).toBe("other");
  });
  it("does not treat a task agent running at a configured address as that agent (identity, not address)", () => {
    expect(mentionViewerRelation(index, "run-task-agent")(a("/pm"))).toBe("own_team");
  });
});

describe("mention viewer facts (SR-011)", () => {
  const index = {
    getMessagePlacement: () => null,
    isOwnTeamAddress: () => true,
    teamInstancesOf: (agentRunId: string) => agentRunId === "run-designer" ? [{ teamRunId: "team-1", address: a("/software_team") }] : [],
    instanceDefinitionsOf: (teamRunId: string) => teamRunId === "team-1"
      ? { teamDefinitionId: "software-team", members: [{ address: a("/software_team/designer"), definitionId: "designer" }, { address: a("/software_team/reviewer"), definitionId: "reviewer" }] }
      : null,
    agentAddressOf: (agentRunId: string) => agentRunId === "run-designer" ? a("/software_team/designer") : null,
  };
  it("carries the focused agent's own team instance by definition", () => {
    expect(mentionViewerOf(index, "run-designer").ownTeam).toEqual({
      selfAddress: "/software_team/designer", teamAddress: "/software_team", teamDefinitionId: "software-team",
      members: [{ address: "/software_team/designer", definitionId: "designer" }, { address: "/software_team/reviewer", definitionId: "reviewer" }],
    });
  });
  it("has no own team for an agent outside any team instance, or an instance that recorded no definitions", () => {
    expect(mentionViewerOf(index, "run-host").ownTeam).toBeNull();
    expect(mentionViewerOf({ ...index, instanceDefinitionsOf: () => null }, "run-designer").ownTeam).toBeNull();
  });
});

describe("catalog delegation placement (DS-001)", () => {
  const launch = { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "m", llmConfig: null, autoExecuteTools: false, workspaceRootPath: null };
  const skipped = { origin: "inherited" as const, fallbacks: [{
    layer: "agent_default" as const, runtimeKind: "codex_app_server", llmModelIdentifier: "sol-6.1", reason: "runtime_unavailable" as const, detail: "no codex",
  }] };
  const snapshot: TaskTeamExecutionSource = {
    kind: "agent_team", teamDefinitionId: "product", coordinatorAddress: a("/product_team/lead"),
    members: [{ address: a("/product_team/lead"), agentDefinitionId: "lead" }, { address: a("/product_team/designer"), agentDefinitionId: "designer", launchSource: skipped }],
    handoffs: [], defaultLaunchConfiguration: launch,
  };
  const senderAddresses: Record<string, string> = { pm: "/pm", "copy-lead": "/product_team/lead" };
  const delegationPort = {
    agentAddressOf: (agentRunId: string) => (senderAddresses[agentRunId] ?? null) as AgentTeamAddress | null,
    isOwnTeamAddress: (sender: string, address: string) => sender === "copy-lead" && address.startsWith("/product_team"),
  };
  const notFound = () => { throw new CollaborationContractError("COLLABORATION_TARGET_NOT_FOUND", "not in run"); };

  it("in-run placements win; a catalog address gets a sourced placement; no source means not found", async () => {
    expect(await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/writer"), newDelegatedRunFolder: null,
      resolveInRun: async () => ({ kind: "agent", address: a("/writer") }), catalogSource: vi.fn(),
    })).toEqual({ kind: "agent", address: "/writer" });
    expect(await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/product_team"), newDelegatedRunFolder: null, resolveInRun: notFound,
      catalogSource: async () => ({ name: "Product Team", source: snapshot, launchNotes: [] }),
    })).toEqual({ kind: "agent_team", address: "/product_team", coordinatorAddress: "/product_team/lead", source: snapshot, copiedFrom: "team_definition" });
    await expect(resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/nobody"), newDelegatedRunFolder: null, resolveInRun: notFound, catalogSource: async () => null,
    })).rejects.toThrow("not in run");
  });

  it("a new copy's folder reaches both forms; null keeps the snapshot's (autobyteus-97 AC-001, AC-002)", async () => {
    const folderOf = (launchOf: { workspaceRootPath: string | null }) => launchOf.workspaceRootPath;
    const agentSource = { kind: "agent" as const, agentDefinitionId: "writer", launchConfiguration: launch };
    const teamSource = { ...snapshot, members: snapshot.members.map((member) => ({ ...member, launchConfiguration: launch, followsTeam: true })) } as never;
    const inRun = await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/writer"), newDelegatedRunFolder: "/projects/f",
      resolveInRun: async () => ({ kind: "agent", address: a("/writer"), source: agentSource }), catalogSource: vi.fn(),
    });
    expect(inRun).toMatchObject({ kind: "agent", address: "/writer" });
    expect(folderOf((inRun as { source: typeof agentSource }).source.launchConfiguration)).toBe("/projects/f");
    expect(agentSource.launchConfiguration.workspaceRootPath).not.toBe("/projects/f");

    const inRunTeam = await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/product_team"), newDelegatedRunFolder: "/projects/f",
      resolveInRun: async () => ({ kind: "agent_team", address: a("/product_team"), coordinatorAddress: a("/product_team/lead"), source: teamSource, copiedFrom: "configured_placement" as const }), catalogSource: vi.fn(),
    }) as never as { source: { defaultLaunchConfiguration: typeof launch; members: Array<{ launchConfiguration: typeof launch }> } };
    expect([inRunTeam.source.defaultLaunchConfiguration, ...inRunTeam.source.members.map((member) => member.launchConfiguration)].map(folderOf))
      .toEqual(["/projects/f", "/projects/f", "/projects/f"]);

    const catalogSource = vi.fn(async () => ({ name: "Writer", source: agentSource, launchNotes: [] }));
    await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/writer"), newDelegatedRunFolder: "/projects/f", resolveInRun: notFound, catalogSource,
    });
    expect(catalogSource).toHaveBeenCalledWith("/projects/f", null);

    const kept = await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/writer"), newDelegatedRunFolder: null,
      resolveInRun: async () => ({ kind: "agent", address: a("/writer"), source: agentSource }), catalogSource: vi.fn(),
    });
    expect((kept as { source: unknown }).source).toBe(agentSource);
  });

  it("refuses the sender's own Team before any placement or catalog lookup (CM-1, AC-001..003)", async () => {
    const resolveInRun = vi.fn(notFound);
    const catalogSource = vi.fn(async () => null);
    const attempt = resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "copy-lead", address: a("/product_team/designer"), newDelegatedRunFolder: null, resolveInRun, catalogSource,
    });
    await expect(attempt).rejects.toMatchObject({
      code: "COLLABORATION_SELF_TARGET_REJECTED",
      message: "/product_team/designer is in your own team; you can't delegate to it. Talk with it using send_message_to.",
    });
    expect(resolveInRun).not.toHaveBeenCalled();
    expect(catalogSource).not.toHaveBeenCalled();
  });

  // autobyteus-435 REQ-013, AC-013-1: the sender's own address has its own words; a teammate and the own Team keep theirs.
  it("refuses the sender's own address with the self words, before any placement or catalog lookup; same code", async () => {
    for (const [sender, address] of [["pm", "/pm"], ["copy-lead", "/product_team/lead"]] as const) {
      const resolveInRun = vi.fn(notFound);
      const catalogSource = vi.fn(async () => null);
      await expect(resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
        port: delegationPort, senderAgentRunId: sender, address: a(address), newDelegatedRunFolder: null, resolveInRun, catalogSource,
      })).rejects.toMatchObject({
        code: "COLLABORATION_SELF_TARGET_REJECTED",
        message: `${address} is your own address; you can't delegate to yourself. Do the work yourself, or delegate it to another agent or agent team.`,
      });
      expect(resolveInRun).not.toHaveBeenCalled();
      expect(catalogSource).not.toHaveBeenCalled();
    }
    // A teammate, and the sender's own Team: the own-team words, as before.
    for (const address of ["/product_team/designer", "/product_team"]) {
      await expect(resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
        port: delegationPort, senderAgentRunId: "copy-lead", address: a(address), newDelegatedRunFolder: null, resolveInRun: notFound, catalogSource: vi.fn(),
      })).rejects.toMatchObject({
        code: "COLLABORATION_SELF_TARGET_REJECTED",
        message: `${address} is in your own team; you can't delegate to it. Talk with it using send_message_to.`,
      });
    }
  });

  it("a catalog definition that cannot run is a not-found delegation with its reason", async () => {
    await expect(resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/product_team"), newDelegatedRunFolder: null, resolveInRun: notFound,
      catalogSource: async () => { throw new CollaboratorAddError("Product Team", "no model"); },
    })).rejects.toMatchObject({ code: "COLLABORATION_TARGET_NOT_FOUND", message: "Product Team can't be delegated to: no model." });
  });

  it("a catalog copy's placement carries its admission's launch notes; empty notes add no key (REQ-008, AR-002)", async () => {
    expect(await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/product_team"), newDelegatedRunFolder: null, resolveInRun: notFound,
      catalogSource: async () => ({ name: "Product Team", source: snapshot, launchNotes: ["designer: fell back"] }),
    })).toEqual({ kind: "agent_team", address: "/product_team", coordinatorAddress: "/product_team/lead", source: snapshot, copiedFrom: "team_definition", launchNotes: ["designer: fell back"] });
    const quiet = await resolveDelegationPlacement({
      choice: null, chooseOnSnapshot: vi.fn(),
      port: delegationPort, senderAgentRunId: "pm", address: a("/product_team"), newDelegatedRunFolder: null, resolveInRun: notFound,
      catalogSource: async () => ({ name: "Product Team", source: snapshot, launchNotes: [] }),
    });
    expect("launchNotes" in quiet).toBe(false);
  });
});
