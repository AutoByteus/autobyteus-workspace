import { expect, it, vi } from "vitest";
import type { ModelInfo } from "autobyteus-ts/llm/models.js";
import { RuntimeChoiceCheck, type ChosenRuntimesReader } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice-check.js";
import { RuntimeChoiceError } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice.js";
import { matchRuntimeChoice, type ChoiceTarget } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice-matching.js";
import { LaunchUsabilityCheck } from "../../../../src/launch-preferences/launch-usability-check.js";
import { RunModelSelectionService } from "../../../../src/llm-management/services/run-model-selection-service.js";
import { modelSettingsView } from "../../../../src/llm-management/services/model-config-schema-validation.js";
import { resolveDelegationPlacement } from "../../../../src/agent-collaboration/collaborators/catalog-delegation.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";

const chooser = "manager";
const whole = { runtime: "claude_agent_sdk", model: "opus" };
const team: ChoiceTarget = { kind: "agent_team", key: {}, name: "Team",
  members: ["lead", "worker"].map(name => ({ name, key: {}, coordinator: name === "lead", configured: null })) };
const own = { name: "worker", request: { runtime: "codex_app_server", model: "gpt" } };
it("matches named > whole > no choice; rejects repeated, unknown and non-team names", () => {
  const match = (members: typeof own[], target = team) => matchRuntimeChoice(target, { chooser, whole, members });
  expect(match([own]).map(m => m.request)).toEqual([whole, whole, own.request]);
  expect(matchRuntimeChoice(team, { chooser, whole: null, members: [own] })).toHaveLength(1);
  expect(() => match([own, own])).toThrow(/worker.*twice/);
  expect(() => match([{ ...own, name: "other" }])).toThrow(/other.*lead, worker/);
  expect(() => match([own], { ...team, kind: "agent" })).toThrow(/only to a team/);
});
const opus = { model_identifier: "opus", config_schema: { properties: {
  budget: { type: "integer", minimum: 1, maximum: 10 },
  effort: { type: "string", enum: ["low", "high"], default: "low" },
} } } as unknown as ModelInfo;
const make = (reader: ChosenRuntimesReader = { read: async () => [{
  report: { checkedAt: "now", agentRuntimes: [{ runtime: "claude_agent_sdk", name: "Claude",
    limits: [{ name: "credits", remainingPercent: 0, resetsAt: null }],
    models: [{ id: "opus", name: "Opus", settings: modelSettingsView(opus) }] }] },
  signedOutRuntimes: new Set(["codex_app_server"]),
}] }) => {
  const validator = new RunModelSelectionService({
    runtimeModelSelectionCatalog: async () => ({ offeredModels: [opus], findExactCurrent: () => opus }),
  }, { loadOnDemandModel: vi.fn() });
  const usability = new LaunchUsabilityCheck({ availability: {
    getRuntimeAvailability: async runtimeKind => ({ runtimeKind, enabled: true, reason: null }),
  }, validator });
  const calls = vi.spyOn(usability, "check");
  const check = new RuntimeChoiceCheck({ reader, usability });
  return { calls, run: (request: typeof whole & { settings?: Record<string, unknown> }) => check.check({
    chooser, requests: ["/a", "/a", "/b"].map(workspaceRootPath => ({
      key: {}, request, named: true, field: "members[worker]", context: { workspaceRootPath, autoExecuteTools: true },
    })),
  }) };
};

it("checks once per context, allows 0% without a live block, and never carries an old config", async () => {
  const { calls, run } = make();
  const result = await run(whole);
  expect(calls).toHaveBeenCalledTimes(2);
  expect([...result.launches.values()].map(item => item.launch.llmConfig)).toEqual([null, null, null]);
  expect((await run({ ...whole, settings: { effort: "high" } })).launches.size).toBe(3);
});
it("V55: an explicit choice accepts exhaustion memory alone but not a reader block", async () => {
  const withReader = (blocked: boolean) => make({ read: async () => [{
    report: { checkedAt: "now", agentRuntimes: [{ runtime: "claude_agent_sdk", name: "Claude", limits: "not reported",
      models: [{ id: "opus", name: "Opus", exhausted: { until: "2026-12-15T18:00:00Z" },
        ...(blocked ? { blocked: { by: "weekly", until: null } } : {}) }] }] },
    signedOutRuntimes: new Set<string>(),
  }] });
  expect((await withReader(false).run(whole)).launches.size).toBe(3);
  await expect(withReader(true).run(whole)).rejects.toThrow(/weekly/);
});

it("names the invalid fields in a multi-setting choice, not a valid sibling", async () => {
  const { run } = make();
  const singleFailure = run({ ...whole, settings: { budget: 2, effort: "ultra" } });
  await expect(singleFailure).rejects.toThrow(/members\[worker\]\.settings\.effort:.*low, high/);
  await expect(singleFailure).rejects.not.toThrow(/settings\.budget:/);
  await expect(run({ ...whole, settings: { budget: 12, effort: "ultra" } }))
    .rejects.toThrow(/settings\.budget:[\s\S]*settings\.effort:/);
});

it("refuses Claude default even if restorable, signed out, unknown runtime and invalid or dropped settings", async () => {
  const { run } = make();
  await expect(run({ ...whole, model: "default" })).rejects.toThrow(/default.*Usable models: opus/);
  await expect(run(own.request)).rejects.toThrow(/worker.*signed out/);
  await expect(run({ ...whole, runtime: "other" })).rejects.toThrow(/not available/);
  await expect(run({ ...whole, settings: { effort: "max" } })).rejects.toThrow(/effort.*low, high/);
  await expect(run({ ...whole, settings: { effort: "high", typo: 3 } })).rejects.toThrow(/settings.typo.*effort/);
});
it("refuses a missing or failed report without exposing vendor errors", async () => {
  await expect(make({ read: async () => null }).run(whole)).rejects.toThrow(/not available on this server/);
  await expect(make({ read: async () => { throw new Error("private vendor output"); } }).run(whole))
    .rejects.toThrow(/could not be read \(runtime report failed\)/);
});
it("applies the choice after the project folder, and never tries the catalog on refusal", async () => {
  const address = assertAgentTeamAddress("/writer");
  const catalogSource = vi.fn();
  const choice = { chooser, whole, members: [] };
  const error = new RuntimeChoiceError(["wrong model"]);
  const chooseOnSnapshot = vi.fn(async () => { throw error; });
  await expect(resolveDelegationPlacement({
    senderAgentRunId: "pm", port: { agentAddressOf: () => null, isOwnTeamAddress: () => false },
    address, newDelegatedRunFolder: "/project", choice, catalogSource, chooseOnSnapshot,
    resolveInRun: async () => ({ kind: "agent", address, source: { kind: "agent", agentDefinitionId: "writer",
      launchConfiguration: { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "old", llmConfig: null, workspaceRootPath: "/old", autoExecuteTools: true } } }),
  })).rejects.toBe(error);
  expect(chooseOnSnapshot).toHaveBeenCalledWith(expect.objectContaining({ source: expect.objectContaining({
    launchConfiguration: expect.objectContaining({ workspaceRootPath: "/project" }),
  }) }));
  expect(catalogSource).not.toHaveBeenCalled();
});
