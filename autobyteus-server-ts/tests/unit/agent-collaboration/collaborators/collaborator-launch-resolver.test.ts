import { RuntimeChoiceCheck } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice-check.js";
import { describe, expect, it, vi } from "vitest";
import { CollaboratorLaunchResolver } from "../../../../src/agent-collaboration/collaborators/collaborator-launch-resolver.js";
import { LaunchUsabilityCheck } from "../../../../src/launch-preferences/launch-usability-check.js";
import { NO_MODEL_ROUTING } from "../../../../src/model-routing/domain/model-routing-types.js";

/** Model Routing off (these tests are today's order): the work is not read, so any stands in. */
const WORK = { text: "Do it", task: { taskId: "task-1", taskKey: null, projectId: null, title: "Do it" } };
const plansOnly = (resolver: CollaboratorLaunchResolver) => ({
  resolve: async (plans: readonly CollaboratorDefinitionPlan[], base: Parameters<CollaboratorLaunchResolver["resolve"]>[1]) =>
    (await resolver.resolve(plans, base, WORK, null)).plans,
});
import type { CollaboratorDefinitionPlan } from "../../../../src/agent-collaboration/collaborators/collaborator-entry-builder.js";
import type { DefaultLaunchConfig } from "../../../../src/launch-preferences/default-launch-config.js";
import type { RunModelSelectionValidator } from "../../../../src/llm-management/services/run-model-selection-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/**
 * DS-002: per-agent launch resolution for new collaborators and catalog copies.
 * Order agent default -> team default -> inherited root launch (REQ-001), one unit per layer
 * (REQ-002), recorded fallbacks (REQ-003), today's failure when nothing is usable (REQ-004),
 * batched availability and model evidence (QR-001).
 */
const root = {
  runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: { thinking: "on" },
  autoExecuteTools: true, workspaceRootPath: "/work",
} as const;
const sol = (llmConfig: Record<string, unknown> | null = { effort: "high" }): DefaultLaunchConfig =>
  ({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1", llmConfig });
const codexLaunch = (llmConfig: Record<string, unknown> | null = { effort: "high" }) => ({
  runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "sol-6.1", llmConfig, autoExecuteTools: true, workspaceRootPath: "/work",
});
const identity = { addedAt: "2026-10-12T00:00:00.000Z", addedViaAgentRunId: "pm" };
/** Today's base: the run root's launch (design SR-005; expectations below are unchanged). */
const inheritedBase = { kind: "inherited" as const, launch: root };

const agentPlan = (agentDefault: DefaultLaunchConfig | null, name = "Implementation Engineer"): CollaboratorDefinitionPlan => ({
  kind: "agent", name, address: "/implementation_engineer" as never, agentDefinitionId: "ie", agentDefault, ...identity,
});
const teamPlan = (
  members: Record<string, DefaultLaunchConfig | null>,
  teamDefault: DefaultLaunchConfig | null = null,
): CollaboratorDefinitionPlan => ({
  kind: "agent_team", name: "Software Engineering Team", address: "/software_engineering_team" as never,
  teamDefinitionId: "se", coordinatorAddress: "/software_engineering_team/solution_designer" as never, handoffs: [],
  members: Object.entries(members).map(([name, agentDefault]) => ({
    address: `/software_engineering_team/${name}` as never, agentDefinitionId: name, agentDefault,
  })),
  teamDefault, ...identity,
});

type Verdict = "valid" | "model_unavailable" | "model_list_unavailable" | "invalid" | "schema_unavailable";
const setup = (options: {
  unavailable?: Partial<Record<string, string>>;
  verdict?: (runtimeKind: string, model: string) => Verdict;
} = {}) => {
  const availability = {
    getRuntimeAvailability: vi.fn(async (runtimeKind: RuntimeKind) => {
      const reason = options.unavailable?.[runtimeKind];
      return { runtimeKind, enabled: !reason, reason: reason ?? null };
    }),
  };
  const validateMany = vi.fn(async (inputs: readonly { context: { runtimeKind: string }; selection: { llmModelIdentifier: string; llmConfig: unknown } }[]) =>
    inputs.map(({ context, selection }) => {
      const kind = options.verdict?.(context.runtimeKind, selection.llmModelIdentifier) ?? "valid";
      return kind === "valid" ? { kind, selection: { llmModelIdentifier: selection.llmModelIdentifier, llmConfig: selection.llmConfig } }
        : kind === "invalid" ? { kind, errors: [{ path: "effort", message: "effort must be one of low, high" }] }
          : { kind };
    }));
  const validator = { validate: vi.fn(), validateMany } as unknown as RunModelSelectionValidator;
  const usability = new LaunchUsabilityCheck({ availability, validator });
  const choiceCheck = new RuntimeChoiceCheck({ usability, reader: { read: async () => null } });
  return { availability, validateMany, resolver: plansOnly(new CollaboratorLaunchResolver({ usability, choiceCheck, router: NO_MODEL_ROUTING })) };
};

describe("CollaboratorLaunchResolver", () => {
  it("AC-001: members with a usable agent default run on it; the others and the Team inherit the root launch", async () => {
    const { resolver } = setup();
    const [plan] = await resolver.resolve([teamPlan({
      solution_designer: null, implementation_engineer: sol(), code_reviewer: sol({ effort: "low" }),
    })], inheritedBase);
    expect(plan).toMatchObject({
      kind: "agent_team", defaultLaunchConfiguration: root, defaultLaunchSource: { origin: "inherited", fallbacks: [] },
    });
    expect(plan!.kind === "agent_team" && plan!.members).toEqual([
      // D-5: every member records its complete launch and whether it follows the Team (no own default).
      { address: "/software_engineering_team/solution_designer", agentDefinitionId: "solution_designer",
        launchConfiguration: root, followsTeam: true },
      { address: "/software_engineering_team/implementation_engineer", agentDefinitionId: "implementation_engineer",
        launchConfiguration: codexLaunch(), followsTeam: false, launchSource: { origin: "agent_default", fallbacks: [] } },
      { address: "/software_engineering_team/code_reviewer", agentDefinitionId: "code_reviewer",
        launchConfiguration: codexLaunch({ effort: "low" }), followsTeam: false, launchSource: { origin: "agent_default", fallbacks: [] } },
    ]);
  });

  it("AC-002: a usable Team default beats the root; an agent default beats the Team default (DEC-001)", async () => {
    const { resolver } = setup();
    const teamDefault: DefaultLaunchConfig = { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "local-b", llmConfig: null };
    const [plan] = await resolver.resolve([teamPlan({ implementation_engineer: sol(), solution_designer: null }, teamDefault)], inheritedBase);
    if (plan!.kind !== "agent_team") throw new Error("team plan expected");
    expect(plan!.defaultLaunchConfiguration).toEqual({
      runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "local-b", llmConfig: null, autoExecuteTools: true, workspaceRootPath: "/work",
    });
    expect(plan!.defaultLaunchSource).toEqual({ origin: "team_default", fallbacks: [] });
    expect(plan!.members[0]).toMatchObject({ launchConfiguration: codexLaunch(), followsTeam: false, launchSource: { origin: "agent_default" } });
    // A member without its own default runs on the Team's launch and follows it; it records no own source.
    expect(plan!.members[1]).toEqual({ address: "/software_engineering_team/solution_designer", agentDefinitionId: "solution_designer",
      launchConfiguration: plan!.defaultLaunchConfiguration, followsTeam: true });
  });

  it("AC-003: an Agent copy runs on its own usable default, else on the root's, with root workspace and auto-approve", async () => {
    const { resolver } = setup();
    const [own, inherited] = await resolver.resolve([agentPlan(sol(null)), agentPlan(null, "Writer")], inheritedBase);
    expect(own).toMatchObject({ launchConfiguration: codexLaunch(null), launchSource: { origin: "agent_default", fallbacks: [] } });
    expect(inherited).toMatchObject({ launchConfiguration: root, launchSource: { origin: "inherited", fallbacks: [] } });
  });

  it("AC-005: every unusable reason falls back to the next layer and records what was skipped and why", async () => {
    const { resolver } = setup({
      unavailable: { [RuntimeKind.GROK_BUILD]: "Grok Build CLI 'grok' is not available." },
      verdict: (runtimeKind, model) => model === "missing" ? "model_unavailable" : model === "bad-settings" ? "invalid" : "valid",
    });
    const [plan] = await resolver.resolve([teamPlan({
      unavailable_runtime: { runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok-4", llmConfig: null },
      model_not_offered: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "missing", llmConfig: null },
      settings_invalid: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "bad-settings", llmConfig: { effort: "max" } },
      runtime_only: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: null, llmConfig: null },
      model_only: { runtimeKind: null, llmModelIdentifier: "sol-6.1", llmConfig: null },
    })], inheritedBase);
    if (plan!.kind !== "agent_team") throw new Error("team plan expected");
    const fallbacks = plan!.members.map((member) => {
      expect(member).toMatchObject({ launchConfiguration: root, followsTeam: true });
      expect(member.launchSource?.origin).toBe("inherited");
      return member.launchSource!.fallbacks;
    });
    expect(fallbacks).toEqual([
      [{ layer: "agent_default", runtimeKind: "grok_build", llmModelIdentifier: "grok-4", reason: "runtime_unavailable", detail: "Grok Build CLI 'grok' is not available." }],
      [{ layer: "agent_default", runtimeKind: "codex_app_server", llmModelIdentifier: "missing", reason: "model_unavailable", detail: "'missing' is no longer offered by Codex App Server." }],
      [{ layer: "agent_default", runtimeKind: "codex_app_server", llmModelIdentifier: "bad-settings", reason: "model_settings_invalid", detail: "Its model settings are invalid: effort must be one of low, high" }],
      [{ layer: "agent_default", runtimeKind: "codex_app_server", llmModelIdentifier: null, reason: "incomplete", detail: "It names no model." }],
      [{ layer: "agent_default", runtimeKind: null, llmModelIdentifier: "sol-6.1", reason: "incomplete", detail: "It names no runtime." }],
    ]);
  });

  it("DEC-D1: an unreadable model list is recorded with the stored reason model_unavailable and a detail that says the list could not be read, with the runtime's diagnostic", async () => {
    const availability = { getRuntimeAvailability: vi.fn(async (runtimeKind: RuntimeKind) => ({ runtimeKind, enabled: true, reason: null })) };
    const validateMany = vi.fn(async (inputs: readonly { context: { runtimeKind: string }; selection: { llmModelIdentifier: string; llmConfig: unknown } }[]) =>
      inputs.map(({ context, selection }) => context.runtimeKind === RuntimeKind.GROK_BUILD
        ? { kind: "model_list_unavailable" as const,
          catalogDiagnostic: { code: "GROK_MODEL_DISCOVERY_TIMEOUT", message: "Grok Build model discovery timed out; check the CLI and retry." } }
        : { kind: "valid" as const, selection: { llmModelIdentifier: selection.llmModelIdentifier, llmConfig: selection.llmConfig } }));
    const validator = { validate: vi.fn(), validateMany } as unknown as RunModelSelectionValidator;
    const usability = new LaunchUsabilityCheck({ availability, validator });
    const choiceCheck = new RuntimeChoiceCheck({ usability, reader: { read: async () => null } });
    const resolver = plansOnly(new CollaboratorLaunchResolver({ usability, choiceCheck, router: NO_MODEL_ROUTING }));
    const [plan] = await resolver.resolve([teamPlan({
      reviewer: { runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok-4", llmConfig: null },
    })], inheritedBase);
    if (plan!.kind !== "agent_team") throw new Error("team plan expected");
    expect(plan!.members[0]!.launchSource!.fallbacks).toEqual([{
      layer: "agent_default", runtimeKind: "grok_build", llmModelIdentifier: "grok-4", reason: "model_unavailable",
      detail: "The model list of Grok Build could not be read: Grok Build model discovery timed out; check the CLI and retry. Try again.",
    }]);
  });

  it("AC-005: an unusable Team default falls back to the root for the Team and its members, recorded on the Team", async () => {
    const { resolver } = setup({ unavailable: { [RuntimeKind.CODEX_APP_SERVER]: "Codex App Server command 'codex' is not available." } });
    const [plan] = await resolver.resolve([teamPlan({ implementation_engineer: sol(), solution_designer: null }, sol())], inheritedBase);
    if (plan!.kind !== "agent_team") throw new Error("team plan expected");
    const skipped = { runtimeKind: "codex_app_server", llmModelIdentifier: "sol-6.1", reason: "runtime_unavailable", detail: "Codex App Server command 'codex' is not available." };
    expect(plan!.defaultLaunchConfiguration).toEqual(root);
    expect(plan!.defaultLaunchSource).toEqual({ origin: "inherited", fallbacks: [{ layer: "team_default", ...skipped }] });
    // The member's own source records its own skipped layer; the Team's fallback stays on the Team.
    // AR-003: a follower whose own default was skipped keeps its own source with that fallback.
    expect(plan!.members[0]).toEqual({
      address: "/software_engineering_team/implementation_engineer", agentDefinitionId: "implementation_engineer",
      launchConfiguration: root, followsTeam: true,
      launchSource: { origin: "inherited", fallbacks: [{ layer: "agent_default", ...skipped }] },
    });
    expect(plan!.members[1]).toEqual({ address: "/software_engineering_team/solution_designer", agentDefinitionId: "solution_designer",
      launchConfiguration: root, followsTeam: true });
  });

  it("AC-006 / FU-030 (SR-015 R3, CR-500-005): an agent that needs the inherited layer, whose model can't be used, is refused with what to do next", async () => {
    const nextStep = (name: string) => `Set a model for ${name} in its settings, or change this run's model, then delegate again.`;
    const { resolver } = setup({ verdict: (runtimeKind) => runtimeKind === RuntimeKind.CLAUDE_AGENT_SDK ? "model_unavailable" : "valid" });
    await expect(resolver.resolve([agentPlan(null, "Code Reviewer")], inheritedBase)).rejects.toMatchObject({ code: "COLLABORATOR_ADD_FAILED",
      collaboratorName: "Code Reviewer", reason: "it would use this run's model 'opus', which Claude Agent SDK no longer offers",
      nextStep: nextStep("Code Reviewer") });
    await expect(resolver.resolve([teamPlan({ implementation_engineer: sol(), solution_designer: null })], inheritedBase))
      .rejects.toMatchObject({ collaboratorName: "Software Engineering Team",
        reason: "it would use this run's model 'opus', which Claude Agent SDK no longer offers", nextStep: nextStep("Software Engineering Team") });
    // Other reasons keep their own words; the next step is the same.
    const schema = setup({ verdict: () => "schema_unavailable" });
    await expect(schema.resolver.resolve([agentPlan(null)], inheritedBase)).rejects.toMatchObject({ reason: "The settings of model 'opus' could not be checked.",
      nextStep: nextStep("Implementation Engineer") });
    const invalid = setup({ verdict: () => "invalid" });
    await expect(invalid.resolver.resolve([agentPlan(null)], inheritedBase)).rejects.toMatchObject({ reason: "Its model settings are invalid: effort must be one of low, high" });
  });

  it("REQ-004 scope: an unusable root launch fails only an agent that needs it", async () => {
    const { resolver } = setup({ verdict: (runtimeKind) => runtimeKind === RuntimeKind.CLAUDE_AGENT_SDK ? "model_unavailable" : "valid" });
    const [plan] = await resolver.resolve([teamPlan({ implementation_engineer: sol(), code_reviewer: sol() })], inheritedBase);
    expect(plan!.kind === "agent_team" && plan!.members.every((member) => member.launchSource?.origin === "agent_default")).toBe(true);
  });

  it("QR-001: one availability check per distinct configured runtime and one validateMany per batch", async () => {
    const { resolver, availability, validateMany } = setup({ unavailable: { [RuntimeKind.GROK_BUILD]: "no grok" } });
    const grok: DefaultLaunchConfig = { runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok-4", llmConfig: null };
    await resolver.resolve([
      teamPlan({ a: sol(), b: sol(), c: grok, d: grok, e: null }, sol()),
      agentPlan(sol()),
      agentPlan({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: null, llmConfig: null }, "Incomplete"),
    ], inheritedBase);
    expect(availability.getRuntimeAvailability.mock.calls.map(([kind]) => kind).sort()).toEqual([RuntimeKind.CODEX_APP_SERVER, RuntimeKind.GROK_BUILD]);
    expect(validateMany).toHaveBeenCalledTimes(1);
    // The root launch plus each candidate on an available runtime (Team default, a, b, the Agent's); never Grok's or the incomplete one.
    const inputs = validateMany.mock.calls[0]![0];
    expect(inputs.map((input) => `${input.context.runtimeKind}/${input.selection.llmModelIdentifier}`)).toEqual([
      "claude_agent_sdk/opus", "codex_app_server/sol-6.1", "codex_app_server/sol-6.1", "codex_app_server/sol-6.1", "codex_app_server/sol-6.1",
    ]);
    expect(inputs.every((input) => (input.context as { workspaceRootPath: string }).workspaceRootPath === "/work")).toBe(true);
  });

  it("no configured defaults: no availability check, only today's root check", async () => {
    const { resolver, availability, validateMany } = setup();
    await resolver.resolve([agentPlan(null), teamPlan({ a: null })], inheritedBase);
    expect(availability.getRuntimeAvailability).not.toHaveBeenCalled();
    expect(validateMany.mock.calls[0]![0]).toHaveLength(1);
    expect(await resolver.resolve([], inheritedBase)).toEqual([]);
    expect(validateMany).toHaveBeenCalledTimes(1);
  });

  it("an availability check that throws counts as an unavailable runtime", async () => {
    const { resolver, availability } = setup();
    availability.getRuntimeAvailability.mockRejectedValueOnce(new Error("probe crashed"));
    const [plan] = await resolver.resolve([agentPlan(sol())], inheritedBase);
    expect(plan).toMatchObject({ launchConfiguration: root, launchSource: { origin: "inherited", fallbacks: [
      { reason: "runtime_unavailable", detail: "Codex App Server could not be checked: probe crashed" },
    ] } });
  });
});
