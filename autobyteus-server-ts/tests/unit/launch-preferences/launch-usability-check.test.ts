import { describe, expect, it, vi } from "vitest";
import { LaunchUsabilityCheck } from "../../../src/launch-preferences/launch-usability-check.js";
import { RunModelSelectionService } from "../../../src/llm-management/services/run-model-selection-service.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { NO_ON_DEMAND_MODELS } from "../../helpers/explicit-host-collaborators.js";

// claude-anthropic-effort-control SR-005 caller #7 (AC-013): every usable launch the check returns carries the
// validated, canonical model selection, so a launched copy never takes a setting its model does not declare.

const EFFORT_SCHEMA = { properties: { reasoning_effort: { type: "string", enum: ["low", "medium", "high", "xhigh", "max"] } } };
const view = (rows: { model_identifier: string; config_schema: unknown }[]) => ({ offeredModels: rows,
  findExactCurrent: (id: string) => rows.find((row) => row.model_identifier === id) ?? null });

const setup = () => {
  const catalog = { runtimeModelSelectionCatalog: vi.fn(async () => view([
    { model_identifier: "opus", config_schema: EFFORT_SCHEMA },
    { model_identifier: "plain", config_schema: null },
  ])) };
  const validator = new RunModelSelectionService(catalog as never, NO_ON_DEMAND_MODELS, { resolveMany: vi.fn() } as never);
  const availability = { getRuntimeAvailability: vi.fn(async (runtimeKind: RuntimeKind) => ({ runtimeKind, enabled: true, reason: null })) };
  return new LaunchUsabilityCheck({ availability: availability as never, validator });
};

const context = { workspaceRootPath: "/work", autoExecuteTools: true };
const inheritedLaunch = (llmConfig: Record<string, unknown> | null) => ({
  runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "opus", llmConfig, autoExecuteTools: true, workspaceRootPath: "/work",
});

describe("LaunchUsabilityCheck canonical launches", () => {
  it("returns a candidate's and the inherited launch's canonical selection, without undeclared settings", async () => {
    const result = await setup().check({
      candidates: [
        { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "opus", llmConfig: { reasoning_effort: "max", thinking_display: "omitted" } },
        { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "plain", llmConfig: { old: true } },
      ],
      context,
      inherited: inheritedLaunch({ reasoning_effort: "high", thinking_display: "summarized" }),
      facts: null, exhaustion: null,
    });
    expect(result.verdicts).toEqual([
      { usable: true, launch: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "opus",
        llmConfig: { reasoning_effort: "max" }, autoExecuteTools: true, workspaceRootPath: "/work" } },
      { usable: true, launch: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "plain",
        llmConfig: null, autoExecuteTools: true, workspaceRootPath: "/work" } },
    ]);
    expect(result.inherited).toEqual({ usable: true, launch: inheritedLaunch({ reasoning_effort: "high" }) });
  });

  it("still refuses an invalid value of a declared setting, for a candidate and for the inherited launch", async () => {
    const result = await setup().check({
      candidates: [{ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "opus", llmConfig: { reasoning_effort: "ultra", thinking_display: "omitted" } }],
      context,
      inherited: inheritedLaunch({ reasoning_effort: "ultra" }),
      facts: null, exhaustion: null,
    });
    expect(result.verdicts).toEqual([{ usable: false, reason: "model_settings_invalid",
      detail: "Its model settings are invalid: Value is not one of the supported options." }]);
    expect(result.inherited).toEqual({ usable: false, modelNoLongerOffered: false,
      detail: "Its model settings are invalid: Value is not one of the supported options." });
  });

  it("reports no inherited verdict when there is no inherited launch", async () => {
    const result = await setup().check({ candidates: [], context, inherited: null, facts: null, exhaustion: null });
    expect(result).toEqual({ verdicts: [], inherited: null });
  });
});

describe("LaunchUsabilityCheck signed-out runtimes (autobyteus-22 SR-004, DEC-010)", () => {
  const AGY_DETAIL = "Antigravity CLI isn't signed in on the node the agent would run on (sign in to Antigravity CLI in Settings → Agent Runtimes for that node).";
  const checkWith = (availabilityOf: (runtimeKind: RuntimeKind) => Record<string, unknown>) => {
    const catalog = { runtimeModelSelectionCatalog: vi.fn(async () => view([{ model_identifier: "plain", config_schema: null }])) };
    const validator = new RunModelSelectionService(catalog as never, NO_ON_DEMAND_MODELS, { resolveMany: vi.fn() } as never);
    const availability = { getRuntimeAvailability: vi.fn(async (runtimeKind: RuntimeKind) => ({ runtimeKind, ...availabilityOf(runtimeKind) })) };
    return new LaunchUsabilityCheck({ availability: availability as never, validator });
  };
  const facts = (signedOut: string[]) => ({ report: { agentRuntimes: [] }, signedOutRuntimes: new Set(signedOut) }) as never;
  const signedOutAgy = (runtimeKind: RuntimeKind) => runtimeKind === RuntimeKind.ANTIGRAVITY_CLI
    ? { enabled: false, reason: "Not signed in on this node. Run `agy` to sign in.", signedOut: true }
    : { enabled: true, reason: null };

  it("a runtime whose availability says signed out is refused as signed_out with the shared detail, with or without the node's facts", async () => {
    for (const nodeFacts of [null, facts([])]) {
      const result = await checkWith(signedOutAgy).check({
        candidates: [{ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "plain", llmConfig: null }],
        context, inherited: null, facts: nodeFacts, exhaustion: null,
      });
      expect(result.verdicts).toEqual([{ usable: false, reason: "signed_out", detail: AGY_DETAIL }]);
    }
  });

  it("a runtime-only default on a signed-out runtime is refused the same way", async () => {
    const result = await checkWith(signedOutAgy).check({
      candidates: [{ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: null, llmConfig: null }],
      context, inherited: null, facts: facts([]), exhaustion: null,
    });
    expect(result.verdicts).toEqual([{ usable: false, reason: "signed_out", detail: AGY_DETAIL }]);
  });

  it("a runtime the node's facts list as signed out gets the same detail, for any runtime", async () => {
    const result = await checkWith(() => ({ enabled: true, reason: null })).check({
      candidates: [{ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "plain", llmConfig: null }],
      context, inherited: null, facts: facts([RuntimeKind.CODEX_APP_SERVER]), exhaustion: null,
    });
    expect(result.verdicts).toEqual([{ usable: false, reason: "signed_out",
      detail: "Codex App Server isn't signed in on the node the agent would run on (sign in to Codex App Server in Settings → Agent Runtimes for that node)." }]);
  });

  it("reports the exact launch detail for each external runtime the node lists as signed out", async () => {
    const cases = [
      [RuntimeKind.CLAUDE_AGENT_SDK,
        "Claude Agent SDK isn't signed in on the node the agent would run on (sign in to Claude Agent SDK in Settings → Agent Runtimes for that node)."],
      [RuntimeKind.CODEX_APP_SERVER,
        "Codex App Server isn't signed in on the node the agent would run on (sign in to Codex App Server in Settings → Agent Runtimes for that node)."],
      [RuntimeKind.ANTIGRAVITY_CLI,
        "Antigravity CLI isn't signed in on the node the agent would run on (sign in to Antigravity CLI in Settings → Agent Runtimes for that node)."],
      [RuntimeKind.GROK_BUILD,
        "Grok Build isn't signed in on the node the agent would run on (sign in to Grok Build in Settings → Agent Runtimes for that node)."],
      [RuntimeKind.DEEPSEEK_HARNESS,
        "DeepSeek Harness isn't signed in on the node the agent would run on (sign in to DeepSeek Harness in Settings → Agent Runtimes for that node)."],
    ] as const;
    const usability = checkWith(() => ({ enabled: true, reason: null }));
    for (const [runtimeKind, detail] of cases) {
      const result = await usability.check({
        candidates: [{ runtimeKind, llmModelIdentifier: "plain", llmConfig: null }],
        context, inherited: null, facts: facts([runtimeKind]), exhaustion: null,
      });
      expect(result.verdicts, runtimeKind).toEqual([{ usable: false, reason: "signed_out", detail }]);
    }
  });

  it("an unavailable runtime that is not signed out keeps runtime_unavailable with its own reason", async () => {
    const result = await checkWith((runtimeKind) => ({ enabled: false, reason: `'${runtimeKind}' command is not available.` })).check({
      candidates: [{ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "plain", llmConfig: null }],
      context, inherited: null, facts: null, exhaustion: null,
    });
    expect(result.verdicts).toEqual([{ usable: false, reason: "runtime_unavailable", detail: "'antigravity_cli' command is not available." }]);
  });
});
