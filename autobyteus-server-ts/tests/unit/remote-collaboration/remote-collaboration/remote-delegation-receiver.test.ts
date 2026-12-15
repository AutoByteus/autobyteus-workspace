import { configureFallbackLaunch } from "../../../../src/launch-preferences/launch-fallback-ports.js";
import { NO_MODEL_ROUTING } from "../../../../src/model-routing/domain/model-routing-types.js";
import { DelegatedRunStarter } from "../../../../src/agent-collaboration/execution/delegation/delegated-run-starter.js";
import { describe, expect, it, vi } from "vitest";
import type { PeerStartedRunDecisions } from "../../../../src/remote-collaboration/inbound/peer-started-run-decisions.js";
import type { ModelRouterPort } from "../../../../src/model-routing/domain/model-routing-types.js";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { AgentTeamDefinition, TeamMember } from "../../../../src/agent-team-definition/domain/agent-team-definition.js";
import { createCollaboratorAdmission } from "../../../../src/agent-collaboration/collaborators/collaborator-definition-catalog.js";
import type { CollaboratorDefinitionCatalog } from "../../../../src/agent-collaboration/collaborators/collaborator-candidate-policy.js";
import { NodeCatalogPort } from "../../../../src/agent-collaboration/collaborators/node-catalog-port.js";
import { DAILY_ASSISTANT_AGENT_DEFINITION_ID, MODEL_ROUTER_AGENT_DEFINITION_ID } from "../../../../src/built-in-agents/built-in-agent-registry.js";
import type { RunModelSelectionValidator } from "../../../../src/llm-management/services/run-model-selection-service.js";
import { RemoteDelegationReceiver } from "../../../../src/remote-collaboration/inbound/remote-delegation-receiver.js";
import { peerRefusalText } from "../../../../src/remote-collaboration/domain/remote-refusals.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/**
 * autobyteus-245 DS-001 on node B: the target is resolved through the real `CollaboratorAdmission` with the node
 * catalog port. AC-201 (an Agent's default, accepted), AC-202 (no default), AC-203 (a default that can't run),
 * AC-204 (not found: unknown, built-in, team-local, application-owned), AC-205 (temp workspace, auto-approve on),
 * and the refusal texts on A. autobyteus-247: a shared Agent Team goes to the Team starter with its resolved source.
 */

const TEMP = "/data/temp_workspace";
const opus = { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: { thinking: "on" } };
const sol = { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1", llmConfig: null };
const agent = (id: string, name: string, defaultLaunchConfig: AgentDefinition["defaultLaunchConfig"] = null, ownershipScope: AgentDefinition["ownershipScope"] = "shared") =>
  new AgentDefinition({ id, name, description: name, instructions: "x", ownershipScope, defaultLaunchConfig });

/** B's Model Routing, on: its runtimes (Claude with opus) and a router that is not asked here (every default is usable). */
const routingOn: ModelRouterPort = {
  openDelegation: async () => ({
    facts: { report: { checkedAt: "2026-10-26T09:00:00.000Z", agentRuntimes: [
      { runtime: RuntimeKind.CLAUDE_AGENT_SDK, name: "Claude", limits: "not reported", models: [{ id: "opus", name: "Opus" }] },
      { runtime: RuntimeKind.CODEX_APP_SERVER, name: "Codex", limits: "not reported", models: [{ id: "sol-6.1", name: "Sol" }] },
    ] } as never, signedOutRuntimes: new Set<string>() },
    notActiveReason: null,
    autoApprove: true,
    route: async () => ({ kind: "failed" as const, reason: "not expected" }),
  }),
};

/**
 * autobyteus-771 SR-016: B's Model Routing on with auto-approve off; its router proposes Opus with settings for the agent
 * without a default, or fails.
 */
const routingProposes = (answer: "chosen" | "failed"): ModelRouterPort => ({
  openDelegation: async () => ({
    ...(await routingOn.openDelegation())!,
    autoApprove: false,
    route: async (request) => answer === "chosen"
      ? { kind: "chosen" as const, choices: request.agents.map((agent) => ({ address: agent.address, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
        llmModelIdentifier: "opus", llmConfig: { thinking: "on" }, taskKind: "review", reason: "Opus reviews well." })) } as never
      : { kind: "failed" as const, reason: "The Model Router did not answer in time." },
  }),
});

const setup = (options: { codexEnabled?: boolean; codexSignedOut?: boolean; prepareFails?: string; modelRouter?: ModelRouterPort; history?: boolean } = {}) => {
  const agents = [
    agent("publisher", "Publisher", opus),
    agent("reviewer", "Reviewer"),
    agent("coder", "Coder", sol),
    agent("drafter", "Drafter", { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: null, llmConfig: null }),
    agent("member-only", "Member Only", opus, "team_local"),
    agent("app-agent", "App Agent", opus, "application_owned"),
    agent(DAILY_ASSISTANT_AGENT_DEFINITION_ID, "Daily Assistant", opus),
    agent(MODEL_ROUTER_AGENT_DEFINITION_ID, "Model Router", opus),
  ];
  const teams = [new AgentTeamDefinition({
    id: "studio", name: "Studio Team", description: "Studio", instructions: "x", coordinatorMemberName: "publisher",
    nodes: [new TeamMember({ memberName: "publisher", ref: "publisher", refScope: "shared" })],
  }), new AgentTeamDefinition({
    id: "bare", name: "Bare Team", description: "Bare", instructions: "x", coordinatorMemberName: "reviewer",
    nodes: [new TeamMember({ memberName: "reviewer", ref: "reviewer", refScope: "shared" })],
  })];
  const catalog: CollaboratorDefinitionCatalog = {
    listAgentDefinitions: async () => agents,
    isAgentHidden: () => false,
    listTeamDefinitions: async () => teams,
    getAgentDefinition: async (id) => agents.find((item) => item.id === id) ?? null,
    getTeamDefinition: async (id) => teams.find((item) => item.id === id) ?? null,
  };
  const validator = {
    validate: vi.fn(),
    // A valid check returns the canonical selection; these configs declare every key, so it equals the input.
    validateMany: vi.fn(async (inputs: readonly { selection: { llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null } }[]) =>
      inputs.map(({ selection }) => ({ kind: "valid" as const, selection: { llmModelIdentifier: selection.llmModelIdentifier, llmConfig: selection.llmConfig } }))),
  } as unknown as RunModelSelectionValidator;
  const availability = {
    getRuntimeAvailability: vi.fn(async (runtimeKind: RuntimeKind) => {
      if (runtimeKind === RuntimeKind.CODEX_APP_SERVER && options.codexSignedOut) {
        return { runtimeKind, enabled: false, reason: "Codex is not signed in.", signedOut: true as const };
      }
      const off = runtimeKind === RuntimeKind.CODEX_APP_SERVER && options.codexEnabled === false;
      return { runtimeKind, enabled: !off, reason: off ? "Codex App Server command 'codex' is not available." : null };
    }),
  };
  const admission = createCollaboratorAdmission(catalog, validator, availability, options.modelRouter ?? NO_MODEL_ROUTING, { read: async () => [(await routingOn.openDelegation())!.facts] });
  const prepareAgentRun = vi.fn(async () => {
    if (options.prepareFails) throw new Error(options.prepareFails);
    return { runId: "publisher_7f3a" } as never;
  });
  const teamAnswer = { accepted: true as const, kind: "agent_team" as const, teamRunId: "studio_team_1", coordinatorAddress: "/studio_team/publisher",
    members: [{ address: "/studio_team/publisher", agentRunId: "publisher_t1" }] };
  const startTeam = vi.fn(async () => teamAnswer);
  const decisions = { hold: vi.fn<PeerStartedRunDecisions["hold"]>() };
  const receiver = new RemoteDelegationReceiver({ admission: () => admission, catalogPort: new NodeCatalogPort(TEMP), starter: new DelegatedRunStarter({ agentRuns: { prepareAgentRun }, teamRuns: {} as never }),
    teams: { start: startTeam }, decisions,
    suggestions: { fallbackLaunch: async () => (options.history ? { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1", chosenBy: "agent_history" as const } : null) } });
  const start = (address: string, launches?: unknown, answerWithinMs?: number) => receiver.start({
    answerWithinMs,
    fromNodeId: "srv_node_a", toNodeId: "srv_node_b", address, ...(launches ? { launches: launches as never } : {}),
    delegator: { agentRunId: "lead_run" }, delegatingRun: { kind: "agent_team", runId: "team_a" }, task: { text: "Publish it.", title: "Publish it.", taskKey: null, projectId: null, taskId: null },
  }, { nodeId: "srv_node_a", name: "desktop", address: "http://a", addedAt: "2026-10-21T00:00:00.000Z", paired: true, machine: null, account: null, provider: null, relation: "own" as const, computer: false });
  return { start, prepareAgentRun, startTeam, teamAnswer, decisions };
};

describe("RemoteDelegationReceiver resolves through the shared catalog admission", () => {
  it("carries the peer budget through admission to routing, including its absence from an older peer", async () => {
    const openDelegation = vi.fn(routingOn.openDelegation);
    const node = setup({ modelRouter: { openDelegation } });
    await node.start("/publisher", undefined, 40_000);
    expect(openDelegation).toHaveBeenCalledWith(40_000);
    await node.start("/publisher");
    expect(openDelegation).toHaveBeenLastCalledWith(undefined);
  });

  it("AC-201 / AC-205: prepares a run of the Agent at its catalog address with its default, the temp workspace and auto-approve on", async () => {
    const node = setup();
    await expect(node.start("/publisher")).resolves.toEqual({ accepted: true, kind: "agent", agentRunId: "publisher_7f3a",
      launches: [{ address: "/publisher", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus",
        source: { origin: "agent_default", fallbacks: [] } }] });
    expect(node.prepareAgentRun).toHaveBeenCalledExactlyOnceWith({
      agentDefinitionId: "publisher", workspaceRootPath: TEMP, autoExecuteTools: true,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: { thinking: "on" },
      // The run's own address and launch source (contract §2.2, §2.3), through DelegatedRunStarter (autobyteus-461).
      address: "/publisher", launchSource: { origin: "agent_default", fallbacks: [] },
      delegatedFrom: { delegatingRun: { kind: "agent_team", runId: "team_a" }, delegatorAgentRunId: "lead_run", nodeId: "srv_node_a" },
    });
  });

  it("autobyteus-32 CR-001: with Model Routing on, B holds the copy's records naming the delegating node only (no run ID or agent name of A)", async () => {
    const node = setup({ modelRouter: routingOn });
    await expect(node.start("/publisher")).resolves.toMatchObject({ accepted: true, agentRunId: "publisher_7f3a" });
    expect(node.decisions.hold).toHaveBeenCalledOnce();
    const [runId, records] = node.decisions.hold.mock.calls[0]!;
    expect(runId).toBe("publisher_7f3a");
    expect(records).toEqual([expect.objectContaining({ agentAddress: "/publisher", source: "agent_default", fromNode: "desktop",
      delegatingRunId: null, delegatingAgentName: null, taskTitle: "Publish it.", taskId: null })]);
  });

  it("with Model Routing off, B holds no records", async () => {
    const node = setup();
    await node.start("/publisher");
    expect(node.decisions.hold).not.toHaveBeenCalled();
  });

  it("autobyteus-455 AC-004: prepares a run of the Daily Assistant like any shared Agent", async () => {
    const node = setup();
    await expect(node.start("/daily_assistant")).resolves.toMatchObject({ accepted: true, kind: "agent", agentRunId: "publisher_7f3a" });
    expect(node.prepareAgentRun).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      agentDefinitionId: DAILY_ASSISTANT_AGENT_DEFINITION_ID, workspaceRootPath: TEMP }));
  });

  it("AC-204: refuses an address with no delegable Agent (unknown, the Model Router, team-local, application-owned) and prepares nothing", async () => {
    const node = setup();
    for (const address of ["/unknown", "/model_router", "/member_only", "/app_agent"]) {
      await expect(node.start(address), address).resolves.toEqual({ accepted: false, code: "AGENT_NOT_FOUND", message: address });
    }
    expect(node.prepareAgentRun).not.toHaveBeenCalled();
  });

  it("autobyteus-247 BEH-301: hands a shared Agent Team's resolved source to the Team starter, with the back-link; prepares no Agent run", async () => {
    const node = setup();
    await expect(node.start("/studio_team")).resolves.toEqual({ ...node.teamAnswer,
      launches: [expect.objectContaining({ address: "/studio_team/publisher", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" })] });
    expect(node.startTeam).toHaveBeenCalledExactlyOnceWith({
      address: "/studio_team", name: "Studio Team",
      delegatedFrom: { delegatingRun: { kind: "agent_team", runId: "team_a" }, delegatorAgentRunId: "lead_run", nodeId: "srv_node_a" },
      source: expect.objectContaining({ kind: "agent_team", teamDefinitionId: "studio", coordinatorAddress: "/studio_team/publisher",
        members: [expect.objectContaining({ address: "/studio_team/publisher", agentDefinitionId: "publisher",
          launchConfiguration: expect.objectContaining({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus",
            workspaceRootPath: TEMP, autoExecuteTools: true }) })] }),
    });
    expect(node.prepareAgentRun).not.toHaveBeenCalled();
  });

  it("REQ-302 / AC-302: refuses a Team with an agent covered by no default, naming the Team, before anything starts", async () => {
    const node = setup();
    await expect(node.start("/bare_team")).resolves.toEqual({ accepted: false, code: "NO_DEFAULT_RUNTIME",
      message: "There is no default runtime configured for the target agent team Bare Team", target: { kind: "agent_team", name: "Bare Team" },
      needsLaunch: [{ address: "/bare_team/reviewer", name: "Reviewer", why: "no_usable_default", detail: expect.any(String), suggestion: null }],
      modelRouting: { state: "off" } });
    expect(node.startTeam).not.toHaveBeenCalled();
  });

  it("AC-202: refuses an Agent with no default, or an incomplete one, as NO_DEFAULT_RUNTIME, and prepares nothing", async () => {
    const node = setup();
    await expect(node.start("/reviewer")).resolves.toEqual({ accepted: false, code: "NO_DEFAULT_RUNTIME",
      message: "There is no default runtime configured for the target agent Reviewer", target: { kind: "agent", name: "Reviewer" },
      needsLaunch: [{ address: "/reviewer", name: "Reviewer", why: "no_usable_default", detail: expect.any(String), suggestion: null }],
      modelRouting: { state: "off" } });
    await expect(node.start("/drafter")).resolves.toMatchObject({ accepted: false, code: "NO_DEFAULT_RUNTIME", target: { kind: "agent", name: "Drafter" } });
    expect(node.prepareAgentRun).not.toHaveBeenCalled();
  });

  it("AC-203: refuses a default that can't run here with its reason, and a run that could not be prepared", async () => {
    await expect(setup({ codexEnabled: false }).start("/coder")).resolves.toEqual({ accepted: false, code: "AGENT_CANNOT_RUN",
      message: "Codex App Server command 'codex' is not available.", target: { kind: "agent", name: "Coder" }, needsLaunch: [{ address: "/coder", name: "Coder", why: "no_usable_default", detail: expect.any(String), suggestion: null }],
      modelRouting: { state: "off" } });
    await expect(setup({ prepareFails: "The workspace is not writable." }).start("/publisher")).resolves.toEqual({ accepted: false,
      code: "AGENT_CANNOT_RUN", message: "The workspace is not writable.", target: { kind: "agent", name: "Publisher" } });
  });

  it("autobyteus-22 SR-004 (AC-B6): a default on a signed-out runtime is refused with the shared detail, which A words in full", async () => {
    const detail = "Codex App Server isn't signed in on the node the agent would run on (sign in to Codex App Server in Settings → Agent Runtimes for that node).";
    const refusal = await setup({ codexSignedOut: true }).start("/coder");
    expect(refusal).toEqual({ accepted: false, code: "AGENT_CANNOT_RUN", message: detail, target: { kind: "agent", name: "Coder" }, needsLaunch: [{ address: "/coder", name: "Coder", why: "no_usable_default", detail: expect.any(String), suggestion: null }],
      modelRouting: { state: "off" } });
    expect(peerRefusalText("beta", "AGENT_CANNOT_RUN", detail, { kind: "agent", name: "Coder" }, { modelRouting: { state: "off" } })).toBe(
      'The Agent Coder on node "beta" cannot run there: Codex App Server isn\'t signed in on the node the agent would run on'
      + ' (sign in to Codex App Server in Settings → Agent Runtimes for that node), and Model Routing is off on node "beta".');
    expect(peerRefusalText("beta", "AGENT_CANNOT_RUN", detail, { kind: "agent", name: "Coder" })).toBe(`The Agent Coder on node "beta" cannot run there: ${detail}`);
  });
});

describe("autobyteus-771 UC-007: the agents a refused start needs a launch for, and launches chosen on A", () => {
  it("a launch refusal names every agent without one, with this node's history pick (the card's preselection)", async () => {
    const refusal = await setup({ history: true }).start("/reviewer");
    expect(refusal).toMatchObject({ accepted: false, code: "NO_DEFAULT_RUNTIME", needsLaunch: [{ address: "/reviewer", name: "Reviewer",
      why: "no_usable_default", suggestion: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1", llmConfig: null,
        proposedBy: "agent_history", reason: null } }] });
    await expect(setup().start("/bare_team")).resolves.toMatchObject({ code: "NO_DEFAULT_RUNTIME",
      needsLaunch: [{ address: "/bare_team/reviewer", name: "Reviewer", why: "no_usable_default", suggestion: null }] });
  });

  it("SR-016: with auto-approve off, the router only proposes: AGENT_NEEDS_LAUNCH with its choice and settings; nothing starts, nothing is recorded", async () => {
    const node = setup({ modelRouter: routingProposes("chosen") });
    await expect(node.start("/reviewer")).resolves.toEqual({ accepted: false, code: "AGENT_NEEDS_LAUNCH",
      message: "An agent needs a launch chosen on the delegating node: auto-approve is off here.", target: { kind: "agent", name: "Reviewer" },
      needsLaunch: [{ address: "/reviewer", name: "Reviewer", why: "auto_approve_off", detail: "",
        suggestion: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: { thinking: "on" }, proposedBy: "model_router", reason: "Opus reviews well." } }] });
    expect(node.prepareAgentRun).not.toHaveBeenCalled();
    expect(node.decisions.hold).not.toHaveBeenCalled();
    // A covered target is not asked: it starts at once.
    await expect(node.start("/publisher")).resolves.toMatchObject({ accepted: true });
  });

  it("SR-016: a router that fails with auto-approve off still waits at the card, with the history pick and the router's failure", async ({ onTestFinished }) => {
    const fallback = configureFallbackLaunch({ fallbackLaunch: async () => ({ ...sol, chosenBy: "agent_history" }) });
    onTestFinished(fallback.close);
    const refusal = await setup({ modelRouter: routingProposes("failed"), history: true }).start("/reviewer");
    expect(refusal).toMatchObject({ code: "AGENT_NEEDS_LAUNCH", needsLaunch: [{ why: "auto_approve_off", detail: "The Model Router did not answer in time.",
      suggestion: { llmModelIdentifier: "sol-6.1", proposedBy: "agent_history" } }] });
  });

  it("starts with launches chosen on A (layer 1 here), and refuses one this node cannot use as AGENT_CANNOT_RUN", async () => {
    const node = setup();
    const chosen = { chooser: "the person", whole: { runtime: RuntimeKind.CLAUDE_AGENT_SDK, model: "opus" }, members: [] };
    await expect(node.start("/reviewer", chosen)).resolves.toMatchObject({ accepted: true, launches: [expect.objectContaining({ address: "/reviewer",
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" })] });
    const unusable = await setup({ codexEnabled: false }).start("/reviewer", { ...chosen, whole: { runtime: RuntimeKind.CODEX_APP_SERVER, model: "sol-6.1" } });
    expect(unusable).toMatchObject({ accepted: false, code: "AGENT_CANNOT_RUN", target: { kind: "agent", name: "reviewer" } });
    expect(unusable).not.toHaveProperty("needsLaunch");
  });
});

describe("peerRefusalText words B's refusals on A (design § Contract Between Nodes)", () => {
  it("names the node, the address or the target, with the target's kind (autobyteus-261 DEC-407)", () => {
    expect(peerRefusalText("docker", "AGENT_NOT_FOUND", "/publisher")).toBe(
      'Node "docker" has no Agent or Agent Team at /publisher that can be delegated to. If you have list_available_agents, call it with this node to see what it offers.');
    expect(peerRefusalText("docker", "NO_DEFAULT_RUNTIME", "There is no default runtime configured for the target agent team Bare Team", { kind: "agent_team", name: "Bare Team" }))
      .toBe('There is no default runtime configured for the target agent team Bare Team on node "docker".');
    expect(peerRefusalText("docker", "NO_DEFAULT_RUNTIME", "There is no default runtime configured for the target agent Reviewer", { kind: "agent", name: "Reviewer" }))
      .toBe('There is no default runtime configured for the target agent Reviewer on node "docker".');
    expect(peerRefusalText("docker", "AGENT_CANNOT_RUN", "Codex App Server command 'codex' is not available.", { kind: "agent", name: "Coder" }))
      .toBe(`The Agent Coder on node "docker" cannot run there: Codex App Server command 'codex' is not available.`);
    expect(peerRefusalText("docker", "AGENT_CANNOT_RUN", "Codex App Server command 'codex' is not available.", { kind: "agent_team", name: "Studio Team" }))
      .toBe(`The Agent Team Studio Team on node "docker" cannot run there: Codex App Server command 'codex' is not available.`);
    expect(peerRefusalText("docker", "AGENT_CANNOT_RUN", "no model")).toBe(`The Agent at that address on node "docker" cannot run there: no model`);
  });
});
