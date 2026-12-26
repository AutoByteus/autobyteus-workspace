import { describe, expect, it, vi } from "vitest";
import { AgentRunActivationError } from "../../../../src/agent-execution/errors.js";
import type { InPlaceRuntimeSwitchInput, InPlaceRuntimeSwitchResult } from "../../../../src/agent-execution/services/standalone-in-place-runtime-switch.js";
import { switchQuietRunAsOwner, type QuietRunSwitchDependencies } from "../../../../src/agent-execution/services/switch-quiet-run-as-owner.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/** autobyteus-98: a bound run switches without ever being seen as ended, and goes back when the new runtime does not start. */
const INPUT: InPlaceRuntimeSwitchInput = {
  agentRunId: "run-1",
  from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-old" },
  launch: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null },
  cause: null,
};
const BEFORE = {
  runId: "run-1", runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-old", llmConfig: { effort: "low" },
  launchSource: { origin: "settings", fallbacks: [] },
} as unknown as AgentRunMetadata;
const AFTER = {
  runId: "run-1", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null,
} as unknown as AgentRunMetadata;

const harness = (options: Partial<{
  live: boolean;
  quiet: boolean;
  stopAccepted: boolean;
  terminated: boolean;
  committed: InPlaceRuntimeSwitchResult;
  startFailures: readonly Error[];
  quarantine: Error;
}> = {}) => {
  const order: string[] = [];
  let live = options.live ?? true;
  let stored: AgentRunMetadata = BEFORE;
  const startFailures = [...(options.startFailures ?? [])];
  const finish = vi.fn(async () => {
    order.push("stop");
    if (options.stopAccepted === false) return { accepted: false };
    live = false;
    return { accepted: true };
  });
  const terminateAgentRun = vi.fn(async () => {
    order.push("terminate");
    if (options.terminated) live = false;
    return Boolean(options.terminated);
  });
  const commit = vi.fn(async (): Promise<InPlaceRuntimeSwitchResult> => {
    order.push("commit");
    const result = options.committed ?? { kind: "switched" as const, metadata: AFTER };
    if (result.kind === "switched") stored = result.metadata;
    return result;
  });
  const commitRunRuntimeSwitch = vi.fn(async () => {
    order.push("go-back");
    stored = BEFORE;
    return { kind: "committed" as const, metadata: BEFORE };
  });
  const recordRunTerminated = vi.fn(async () => undefined);
  const start = vi.fn(async () => {
    order.push(`start ${stored.llmModelIdentifier}`);
    const failure = startFailures.shift();
    if (failure) throw failure;
    live = true;
  });
  const deps = {
    agentRunManager: {
      getActiveRun: () => (live ? { runId: "run-1" } : null),
      tryPrepareAgentRunTerminationIfQuiescent: async () => (options.quiet === false ? null : { commit: () => ({ finish }) }),
      terminateAgentRun,
    },
    metadataService: { readMetadata: async () => stored },
    historyCatalogService: { commitRunRuntimeSwitch, recordRunTerminated },
    inPlaceSwitch: { commit },
    quarantineOf: () => options.quarantine ?? null,
    start,
  } as unknown as QuietRunSwitchDependencies;
  return { run: () => switchQuietRunAsOwner(INPUT, deps), order, commit, commitRunRuntimeSwitch, recordRunTerminated, start };
};

const QUARANTINE = new AgentRunActivationError("AGENT_RUN_ACTIVATION_CLEANUP_FAILED", "Restart AutoByteus first.");

describe("switchQuietRunAsOwner", () => {
  it("stops the quiet run, commits the switch and starts the new runtime", async () => {
    const h = harness();
    await expect(h.run()).resolves.toEqual({ kind: "switched" });
    expect(h.order).toEqual(["stop", "commit", "start opus"]);
    expect(h.recordRunTerminated).toHaveBeenCalledWith({ runId: "run-1" });
  });

  it("switches a run that is not live without stopping one", async () => {
    const h = harness({ live: false });
    await expect(h.run()).resolves.toEqual({ kind: "switched" });
    expect(h.order).toEqual(["commit", "start opus"]);
    expect(h.recordRunTerminated).not.toHaveBeenCalled();
  });

  it("leaves a working run alone", async () => {
    const h = harness({ quiet: false });
    await expect(h.run()).resolves.toEqual({ kind: "not_quiet" });
    expect(h.order).toEqual([]);
  });

  it("refuses a run that cannot be stopped, and commits nothing", async () => {
    const h = harness({ stopAccepted: false });
    await expect(h.run()).resolves.toMatchObject({ kind: "refused", code: "stop_failed" });
    expect(h.commit).not.toHaveBeenCalled();
  });

  it("goes on when the refused stop could still be forced", async () => {
    const h = harness({ stopAccepted: false, terminated: true });
    await expect(h.run()).resolves.toEqual({ kind: "switched" });
    expect(h.order).toEqual(["stop", "terminate", "commit", "start opus"]);
  });

  it("starts the run again as it was when the switch is not committed", async () => {
    const h = harness({ committed: { kind: "refused", code: "launch_invalid", reason: "opus can't run now" } });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "launch_invalid", reason: "opus can't run now" });
    expect(h.order).toEqual(["stop", "commit", "start gpt-old"]);
    expect(h.commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("stores the launch the run had again and starts it when the new runtime does not start", async () => {
    const h = harness({ startFailures: [new Error("Claude is not signed in")] });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "start_failed", reason: "Claude is not signed in" });
    expect(h.order).toEqual(["stop", "commit", "start opus", "go-back", "start gpt-old"]);
    expect(h.commitRunRuntimeSwitch).toHaveBeenCalledWith({
      runId: "run-1",
      selection: {
        runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-old", llmConfig: { effort: "low" }, continuation: "same_session",
      },
      switchId: expect.any(String),
      launchSource: { origin: "settings", fallbacks: [] },
    });
  });

  it("goes back for a run that was not live too", async () => {
    const h = harness({ live: false, startFailures: [new Error("no runtime")] });
    await expect(h.run()).resolves.toMatchObject({ kind: "refused", code: "start_failed" });
    expect(h.order).toEqual(["commit", "start opus", "go-back", "start gpt-old"]);
  });

  it("answers the failed start even when the run does not start on its old launch either", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness({ startFailures: [new Error("new runtime broken"), new Error("old runtime broken")] });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "start_failed", reason: "new runtime broken" });
    expect(warn).toHaveBeenCalledWith("RUNTIME_SWITCH_RESTART_FAILED", { runId: "run-1", reason: "old runtime broken" });
    warn.mockRestore();
  });

  it("writes and starts nothing for a run that is quarantined until a restart", async () => {
    const before = harness({ quarantine: QUARANTINE });
    await expect(before.run()).resolves.toMatchObject({ kind: "refused", code: "start_failed" });
    expect(before.order).toEqual([]);

    const during = harness({ startFailures: [QUARANTINE] });
    await expect(during.run()).resolves.toMatchObject({ kind: "refused", code: "start_failed" });
    expect(during.order).toEqual(["stop", "commit", "start opus"]);
  });
});
