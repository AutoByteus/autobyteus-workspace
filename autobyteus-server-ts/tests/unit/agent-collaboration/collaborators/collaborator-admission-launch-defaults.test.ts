import { configureRuntimeExhaustion } from "../../../../src/launch-preferences/launch-fallback-ports.js";
import type { ChosenRuntimesReader } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice-check.js";
import { NO_MODEL_ROUTING } from "../../../../src/model-routing/domain/model-routing-types.js";
import { describe, expect, it, vi } from "vitest";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { AgentTeamDefinition, TeamMember } from "../../../../src/agent-team-definition/domain/agent-team-definition.js";
import { createCollaboratorAdmission } from "../../../../src/agent-collaboration/collaborators/collaborator-definition-catalog.js";
import type { CollaboratorDefinitionCatalog } from "../../../../src/agent-collaboration/collaborators/collaborator-candidate-policy.js";
import { buildInRunPlacements, type CollaboratorRootPort } from "../../../../src/agent-collaboration/collaborators/collaborator-root-port.js";
import type { RunModelSelectionValidator } from "../../../../src/llm-management/services/run-model-selection-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/**
 * Catalog copies honor definition defaults (AC-001), record per-agent values and sources (REQ-005),
 * return fallback notes from this admission only (REQ-008), and keep the recorded snapshot when a
 * definition changes later (AC-008).
 */
const sol = { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1", llmConfig: { effort: "high" } };
const agent = (id: string, name: string, defaultLaunchConfig: AgentDefinition["defaultLaunchConfig"] = null) =>
  new AgentDefinition({ id, name, description: name, instructions: "x", ownershipScope: "shared", defaultLaunchConfig });
const definitions = () => ({
  agents: [
    agent("solution_designer", "Solution Designer"),
    agent("implementation_engineer", "Implementation Engineer", sol),
    agent("code_reviewer", "Code Reviewer", sol),
    agent("writer", "Writer", sol),
  ],
  teams: [new AgentTeamDefinition({
    id: "se", name: "Software Engineering Team", description: "SE", instructions: "x", coordinatorMemberName: "solution_designer",
    nodes: ["solution_designer", "implementation_engineer", "code_reviewer"].map((name) => new TeamMember({ memberName: name, ref: name, refScope: "shared" })),
  })],
});
const root = {
  runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null,
  autoExecuteTools: false, workspaceRootPath: "/work",
};
const port = (): CollaboratorRootPort => ({
  isApplicationBound: false,
  launchBase: () => ({ kind: "inherited", launch: root }),
  ownDefinition: () => ({ kind: "agent_team", definitionId: "pm-team" }),
  inRunPlacementsByDefinition: async () => buildInRunPlacements({ configured: [], configuredStep: 1, reached: [] }),
  addressesInUse: async () => new Set(["/project_task_manager"]),
});

const setup = (codexEnabled = true, router = NO_MODEL_ROUTING, reader: ChosenRuntimesReader = { read: async () => null }) => {
  const state = definitions();
  const catalog: CollaboratorDefinitionCatalog = {
    listAgentDefinitions: async () => state.agents,
    isAgentHidden: () => false,
    listTeamDefinitions: async () => state.teams,
    getAgentDefinition: async (id) => state.agents.find((item) => item.id === id) ?? null,
    getTeamDefinition: async (id) => state.teams.find((item) => item.id === id) ?? null,
  };
  const validator = {
    validate: vi.fn(),
    validateMany: vi.fn(async (inputs: readonly { selection: { llmModelIdentifier: string; llmConfig: unknown } }[]) =>
      inputs.map(({ selection }) => ({ kind: "valid" as const, selection: { llmModelIdentifier: selection.llmModelIdentifier, llmConfig: selection.llmConfig } }))),
  } as unknown as RunModelSelectionValidator;
  const availability = {
    getRuntimeAvailability: vi.fn(async (runtimeKind: RuntimeKind) => ({
      runtimeKind, enabled: runtimeKind !== RuntimeKind.CODEX_APP_SERVER || codexEnabled,
      reason: runtimeKind === RuntimeKind.CODEX_APP_SERVER && !codexEnabled ? "Codex App Server command 'codex' is not available." : null,
    })),
  };
  return { state, validator, admission: createCollaboratorAdmission(catalog, validator, availability, router, reader) };
};
const codexLaunch = { ...sol, autoExecuteTools: false, workspaceRootPath: "/work" };

describe("admission honors definition launch defaults", () => {
  it("AC-001 / AC-015: a catalog Team copy runs its configured members on their defaults and the rest on the root's", async () => {
    const run = setup();
    const copy = await run.admission.catalogTaskSource(port(), { choice: null, work: { text: "work", task: { taskId: null, taskKey: null, projectId: null, title: "work" } }, address: "/software_engineering_team", senderRunId: "pm", workspaceRootPath: null });
    expect(copy?.launchNotes).toEqual([]);
    expect(copy?.source).toMatchObject({
      kind: "agent_team", defaultLaunchConfiguration: root, defaultLaunchSource: { origin: "inherited", fallbacks: [] },
      members: [
        { address: "/software_engineering_team/solution_designer", agentDefinitionId: "solution_designer", launchConfiguration: root, followsTeam: true },
        { address: "/software_engineering_team/implementation_engineer", launchConfiguration: codexLaunch, followsTeam: false, launchSource: { origin: "agent_default" } },
        { address: "/software_engineering_team/code_reviewer", launchConfiguration: codexLaunch, followsTeam: false, launchSource: { origin: "agent_default" } },
      ],
    });
    // A member on the Team's launch records no own source (it shares the Team's).
    expect(copy?.source.kind === "agent_team" && "launchSource" in copy.source.members[0]!).toBe(false);
  });

  it("AC-005: when the configured runtime is unavailable, the copy starts on the root's launch and returns one note per skipped agent", async () => {
    const run = setup(false);
    const copy = await run.admission.catalogTaskSource(port(), { choice: null, work: { text: "work", task: { taskId: null, taskKey: null, projectId: null, title: "work" } }, address: "/software_engineering_team", senderRunId: "pm", workspaceRootPath: null });
    expect(copy?.launchNotes).toEqual(["implementation_engineer", "code_reviewer"].map((name) =>
      `${name}: its agent default Codex App Server / sol-6.1 could not be used (Codex App Server command 'codex' is not available); it runs on Claude Agent SDK / opus (inherited from the run).`));
    expect(copy?.source.kind === "agent_team" && copy.source.members[1]).toEqual({
      address: "/software_engineering_team/implementation_engineer", agentDefinitionId: "implementation_engineer",
      launchConfiguration: root, followsTeam: true,
      launchSource: { origin: "inherited", fallbacks: [{ layer: "agent_default", runtimeKind: "codex_app_server", llmModelIdentifier: "sol-6.1",
        reason: "runtime_unavailable", detail: "Codex App Server command 'codex' is not available." }] },
    });
  });

  it("AC-008: a recorded copy keeps its values after the definition changes; a new copy uses the new default", async () => {
    const run = setup();
    const recorded = await run.admission.catalogTaskSource(port(), { choice: null, work: { text: "work", task: { taskId: null, taskKey: null, projectId: null, title: "work" } }, address: "/software_engineering_team", senderRunId: "pm", workspaceRootPath: null });
    run.state.agents.find((item) => item.id === "implementation_engineer")!.defaultLaunchConfig =
      { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "local-model", llmConfig: null };
    // The started team's source is its own snapshot: a later definition change does not reach it (AC-008).
    const member = recorded!.source.kind === "agent_team"
      ? recorded!.source.members.find((candidate) => candidate.address === "/software_engineering_team/implementation_engineer") : null;
    expect(member?.launchConfiguration).toMatchObject({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1" });
    const fresh = await run.admission.catalogTaskSource(port(), { choice: null, work: { text: "work", task: { taskId: null, taskKey: null, projectId: null, title: "work" } }, address: "/implementation_engineer", senderRunId: "pm", workspaceRootPath: null });
    expect(fresh?.source).toMatchObject({ kind: "agent", launchConfiguration: { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "local-model" } });
  });
});

describe("explicit runtime_model turns routing off for the whole delegation", () => {
  const name = "implementation_engineer";
  const address = "/software_engineering_team";
  const request = { runtime: "codex_app_server", model: "review", settings: { reasoning_effort: "high" } };
  const choice = { chooser: "manager", whole: null, members: [{ name, request }] };
  const work = { text: "Review", task: { taskId: null, projectId: null, taskKey: null, title: "Review" } };
  const input = { address, senderRunId: "pm", choice, work, workspaceRootPath: "/project" };

  it("uses live blocks, not exhaustion memory, on both paths; unnamed members keep defaults/inheritance", async () => {
    const openDelegation = vi.fn(async () => { throw new Error("routing must not be opened"); });
    let blocked = false;
    const read: ChosenRuntimesReader["read"] = async () => [{
      signedOutRuntimes: new Set<string>(),
      report: { checkedAt: "now", agentRuntimes: [{ runtime: "codex_app_server", name: "Codex", limits: "not reported",
        models: [{ id: "review", name: "Review", ...(blocked ? { blocked: { by: "Weekly", until: "2026-12-14T09:00:00Z" } } : {}) }] }] },
    }];
    const { admission } = setup(true, { openDelegation }, { read });
    const isExhausted = vi.fn(() => ({ until: "2027-01-01T00:00:00Z" }));
    const binding = configureRuntimeExhaustion({ isExhausted });
    try {
      const target = await admission.catalogChoiceTarget(port(), address);
      expect(target?.members.map(m => [m.name, m.coordinator, m.configured?.model])).toEqual([
        ["solution_designer", true, undefined], [name, false, "sol-6.1"], ["code_reviewer", false, "sol-6.1"],
      ]);
      const catalog = () => admission.catalogTaskSource(port(), input);
      const result = await catalog();
      expect(result).not.toHaveProperty("routingDecision");
      expect(result?.source).toMatchObject({ defaultLaunchSource: { origin: "inherited" }, members: [
        { followsTeam: true, launchConfiguration: { llmModelIdentifier: "opus" } },
        { followsTeam: false, launchConfiguration: { workspaceRootPath: "/project", llmModelIdentifier: "review", llmConfig: request.settings },
          launchSource: { origin: "delegator", chooser: "manager" } },
        { launchSource: { origin: "agent_default" }, launchConfiguration: { llmModelIdentifier: "sol-6.1" } },
      ] });
      const snapshot = () => admission.chooseOnSnapshot({ address, choice, source: result!.source });
      expect(await snapshot()).toMatchObject({ source: result!.source, launchNotes: [expect.stringContaining("usage not reported")] });
      const all = await admission.catalogTaskSource(port(), { ...input, choice: { ...choice, whole: { runtime: request.runtime, model: request.model } } });
      expect(all?.source).toMatchObject({ defaultLaunchConfiguration: { llmModelIdentifier: "review", llmConfig: null },
        defaultLaunchSource: { origin: "delegator", chooser: "manager", fallbacks: [] },
        members: [{ followsTeam: true }, { followsTeam: false }, { followsTeam: true }] });
      const agent = await admission.catalogTaskSource(port(), { ...input, address: "/writer", choice: { ...choice, whole: request, members: [] } });
      expect(agent?.source).toMatchObject({ launchSource: { origin: "delegator" }, launchConfiguration: { llmConfig: request.settings } });
      blocked = true;
      for (const resolve of [catalog, snapshot]) await expect(resolve()).rejects.toThrow(/members\[implementation_engineer\].model: .*blocked until 2026-12-14 09:00 UTC/);
      expect(isExhausted).not.toHaveBeenCalled();
      expect(openDelegation).not.toHaveBeenCalled();
    } finally { binding.close(); }
  });
});

describe("AC-004 four-member choice matrix", () => {
  it.each([false, true])("bypasses routing (enabled=%s) and overrides even a blocked default", async enabled => {
    const openDelegation = vi.fn(async () => { throw new Error("routing must not be opened"); });
    const read: ChosenRuntimesReader["read"] = async () => [{
      signedOutRuntimes: new Set<string>(),
      report: { checkedAt: "now", agentRuntimes: [
        { runtime: "claude_agent_sdk", name: "Claude", limits: "not reported",
          models: [{ id: "opus", name: "Opus", blocked: { by: "Weekly", until: "2027-01-01T00:00:00Z" } }] },
        { runtime: "codex_app_server", name: "Codex", limits: "not reported",
          models: ["selected", "whole"].map(id => ({ id, name: id })) },
      ] },
    }];
    const { state, admission } = setup(true, enabled ? { openDelegation } : NO_MODEL_ROUTING, { read });
    const claude = { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null };
    state.agents.push(agent("a", "A", claude), agent("b", "B"), agent("c", "C", sol), agent("d", "D"));
    state.teams.push(new AgentTeamDefinition({ id: "mix", name: "Mix", description: "Mix", instructions: "Review",
      defaultLaunchConfig: claude, coordinatorMemberName: "a", nodes: ["a", "b", "c", "d"].map(memberName =>
        new TeamMember({ memberName, ref: memberName, refScope: "shared" })) }));
    const runtime = "codex_app_server";
    const members = ["a", "b"].map(name => ({ name, request: { runtime, model: "selected" } }));
    const work = { text: "Review", task: { taskId: null, projectId: null, taskKey: null, title: "Review" } };
    for (const whole of [null, { runtime, model: "whole" }]) {
      const result = await admission.catalogTaskSource(port(), { address: "/mix", senderRunId: "pm",
        work, choice: { chooser: "manager", members, whole }, workspaceRootPath: null });
      expect(result).not.toHaveProperty("routingDecision");
      const source = result?.source;
      if (source?.kind !== "agent_team") throw new Error("Missing team");
      const launches = source.members.map(member => [member.address, member.launchConfiguration.runtimeKind,
        member.launchConfiguration.llmModelIdentifier, (member.launchSource ?? source.defaultLaunchSource)?.origin]);
      console.log("matrix:", enabled, whole?.model ?? "named only", JSON.stringify(launches));
      expect(launches).toEqual([
        ["/mix/a", runtime, "selected", "delegator"], ["/mix/b", runtime, "selected", "delegator"],
        ["/mix/c", runtime, whole ? "whole" : "sol-6.1", whole ? "delegator" : "agent_default"],
        ["/mix/d", whole ? runtime : claude.runtimeKind, whole ? "whole" : "opus", whole ? "delegator" : "team_default"],
      ]);
      expect(openDelegation).not.toHaveBeenCalled();
    }
  });
});
