import { afterEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import type { TurnFailureRecord } from "../../../src/agent-execution/turn-failures/turn-failure-records.js";
import type { SwitchRecord } from "../../../src/model-routing/domain/runtime-switch-types.js";
import {
  MODEL_ROUTER_MODEL_SETTING_KEY, MODEL_ROUTER_RUNTIME_SETTING_KEY, MODEL_ROUTING_ENABLED_SETTING_KEY,
} from "../../../src/model-routing/model-routing-settings.js";
import { PersonSwitchRecorder } from "../../../src/model-routing/services/person-switch-recorder.js";

/** autobyteus-771 AR-009: the person's switch record, with whether the person took the proposal (contract § 7). */
const ROUTER = { [MODEL_ROUTER_RUNTIME_SETTING_KEY]: "claude_agent_sdk", [MODEL_ROUTER_MODEL_SETTING_KEY]: "sonnet" };
const settings = (values: Record<string, string | undefined>) =>
  vi.spyOn(appConfigProvider, "config", "get").mockReturnValue({ get: (key: string) => values[key] } as never);
afterEach(() => { vi.restoreAllMocks(); });

const usageLimit: TurnFailureRecord = { turnId: "turn-1", ts: 1, code: "USAGE_LIMIT", message: "limit", errorKind: "usage_limit",
  runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" } as TurnFailureRecord;
const PROPOSAL = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { thinking: "high", fast: false } };
const root = { kind: "agent", runId: "run-a" } as const;

const recorder = (options: Readonly<{ stored?: unknown; failure?: TurnFailureRecord | null; known?: boolean }> = {}) => {
  const records: SwitchRecord[] = [];
  const service = new PersonSwitchRecorder({
    log: { latestFor: async () => (options.stored === undefined
      ? { proposal: PROPOSAL, proposedBy: "model_router", reason: "r", routerFailure: null }
      : options.stored) as never },
    switchRecords: { record: async (record) => { records.push(record); } },
    failureOf: () => (options.failure === undefined ? usageLimit : options.failure),
    facts: { of: async () => (options.known === false ? null : { memoryDir: "/m", agentDefinitionId: "def-a", applicationOwned: false, workspaceRootPath: null }) },
    now: () => new Date("2026-12-15T10:00:00.000Z"),
  });
  return { service, records };
};

describe("PersonSwitchRecorder", () => {
  it("records the person's switch with the proposal it took; settings compare in any key order", async () => {
    settings({ ...ROUTER });
    const { service, records } = recorder();
    await service.record({ root, agentRunId: "run-a", turnId: "turn-1",
      to: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { fast: false, thinking: "high" } } });
    expect(records).toEqual([{
      at: "2026-12-15T10:00:00.000Z", agentRunId: "run-a", agentDefinitionId: "def-a",
      from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" },
      to: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { fast: false, thinking: "high" } },
      chosenBy: "person", reason: null, routerFailure: null, outcome: "switched", proposedBy: "model_router", accepted: true,
    }]);
  });

  it("another model or other settings is not taking it; null and {} settings are the same defaults", async () => {
    settings({ ...ROUTER });
    const other = recorder();
    await other.service.record({ root, agentRunId: "run-a", turnId: "turn-1", to: { ...PROPOSAL, llmConfig: { thinking: "low", fast: false } } });
    expect(other.records[0]).toMatchObject({ accepted: false, proposedBy: "model_router" });

    const defaults = recorder({ stored: { proposal: { ...PROPOSAL, llmConfig: null }, proposedBy: "agent_history", reason: null, routerFailure: null } });
    await defaults.service.record({ root, agentRunId: "run-a", turnId: "turn-1", to: { ...PROPOSAL, llmConfig: {} } });
    expect(defaults.records[0]).toMatchObject({ accepted: true, proposedBy: "agent_history" });
  });

  it("with no stored proposal, who proposed and whether it was taken are null (V7)", async () => {
    settings({ ...ROUTER });
    const { service, records } = recorder({ stored: null });
    await service.record({ root, agentRunId: "run-a", turnId: "turn-1", to: PROPOSAL });
    expect(records[0]).toMatchObject({ proposedBy: null, accepted: null, routerFailure: null });
  });

  it("records nothing: Model Routing effectively off, a failure that is not a usage limit, or an unknown run", async () => {
    settings({ ...ROUTER, [MODEL_ROUTING_ENABLED_SETTING_KEY]: "false" });
    const off = recorder();
    await off.service.record({ root, agentRunId: "run-a", turnId: "turn-1", to: PROPOSAL });
    expect(off.records).toEqual([]);

    settings({ ...ROUTER });
    const other = recorder({ failure: { ...usageLimit, errorKind: "other" as never } });
    await other.service.record({ root, agentRunId: "run-a", turnId: "turn-1", to: PROPOSAL });
    const unknown = recorder({ known: false });
    await unknown.service.record({ root, agentRunId: "run-a", turnId: "turn-1", to: PROPOSAL });
    expect([...other.records, ...unknown.records]).toEqual([]);
  });
});
