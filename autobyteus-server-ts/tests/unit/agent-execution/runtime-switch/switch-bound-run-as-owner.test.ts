import { describe, expect, it, vi } from "vitest";
import { AgentRunActivationError } from "../../../../src/agent-execution/errors.js";
import type { InPlaceRuntimeSwitchInput, InPlaceRuntimeSwitchResult } from "../../../../src/agent-execution/services/standalone-in-place-runtime-switch.js";
import { switchBoundRunAsOwner, type BoundRunMayStop, type BoundRunSwitchDependencies } from "../../../../src/agent-execution/services/switch-bound-run-as-owner.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/** autobyteus-98: a bound run switches without ever being seen as ended; a new runtime that does not start leaves it down on the new launch. */
const INPUT: InPlaceRuntimeSwitchInput = {
  agentRunId: "run-1",
  from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-old" },
  launch: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null },
  cause: null,
};
const BEFORE = {
  runId: "run-1", runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-old", llmConfig: null,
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
  /** The live run's status as a stop of a run at work begins. */
  status: "idle" | "initializing" | "running";
  /** What the stop of a run at work does: released, refused while the run stays, or an error after the run is gone. */
  release: "released" | "refused" | "threw_and_gone";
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
  const interruptAndRelease = vi.fn(async () => {
    order.push("interrupt-and-release");
    if (options.release === "refused") return false;
    live = false;
    if (options.release === "threw_and_gone") throw new Error("release authority unavailable");
    return true;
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
      getActiveRun: () => (live ? { runId: "run-1", getStatusSnapshot: () => ({ status: options.status ?? "idle" }) } : null),
      interruptAndRelease,
      tryPrepareAgentRunTerminationIfQuiescent: async () => (options.quiet === false ? null : { commit: () => ({ finish }) }),
      terminateAgentRun,
    },
    metadataService: { readMetadata: async () => stored },
    historyCatalogService: { recordRunTerminated },
    inPlaceSwitch: { commit },
    quarantineOf: () => options.quarantine ?? null,
    start,
  } as unknown as BoundRunSwitchDependencies;
  return {
    run: (mayStop: BoundRunMayStop = "idle") => switchBoundRunAsOwner(INPUT, mayStop, deps),
    order, commit, recordRunTerminated, interruptAndRelease, start,
  };
};

const QUARANTINE = new AgentRunActivationError("AGENT_RUN_ACTIVATION_CLEANUP_FAILED", "Restart AutoByteus first.");

const STOPPED = { stopped: true, interrupted: false, notStarted: null };
const NOT_STOPPED = { stopped: false, interrupted: false, notStarted: null };

describe("switchBoundRunAsOwner, a run at rest or one that may not be stopped", () => {
  it("stops the quiet run, commits the switch and starts the new runtime", async () => {
    const h = harness();
    await expect(h.run()).resolves.toEqual({ kind: "switched", ...STOPPED });
    expect(h.order).toEqual(["stop", "commit", "start opus"]);
    expect(h.recordRunTerminated).toHaveBeenCalledWith({ runId: "run-1" });
  });

  it("switches a run that is not live without stopping one", async () => {
    const h = harness({ live: false });
    await expect(h.run()).resolves.toEqual({ kind: "switched", ...NOT_STOPPED });
    expect(h.order).toEqual(["commit", "start opus"]);
    expect(h.recordRunTerminated).not.toHaveBeenCalled();
  });

  it("leaves a working run alone", async () => {
    const h = harness({ quiet: false });
    await expect(h.run()).resolves.toEqual({ kind: "not_quiet" });
    expect(h.order).toEqual([]);
    expect(h.interruptAndRelease).not.toHaveBeenCalled();
  });

  it("refuses a run that cannot be stopped, and commits nothing", async () => {
    const h = harness({ stopAccepted: false });
    await expect(h.run()).resolves.toMatchObject({ kind: "refused", code: "stop_failed" });
    expect(h.commit).not.toHaveBeenCalled();
  });

  it("goes on when the refused stop could still be forced", async () => {
    const h = harness({ stopAccepted: false, terminated: true });
    await expect(h.run()).resolves.toEqual({ kind: "switched", ...STOPPED });
    expect(h.order).toEqual(["stop", "terminate", "commit", "start opus"]);
  });

  it("starts the run again as it was when the switch is not committed", async () => {
    const h = harness({ committed: { kind: "refused", code: "launch_invalid", reason: "opus can't run now" } });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "launch_invalid", reason: "opus can't run now", ...STOPPED });
    expect(h.order).toEqual(["stop", "commit", "start gpt-old"]);
  });

  it("answers the refused commit and why the run is down when it does not start again", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness({
      committed: { kind: "refused", code: "launch_invalid", reason: "opus can't run now" },
      startFailures: [new Error("old runtime broken")],
    });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "launch_invalid", reason: "opus can't run now",
      ...STOPPED, notStarted: { reason: "old runtime broken" } });
    expect(warn).toHaveBeenCalledWith("RUNTIME_SWITCH_RESTART_FAILED", { runId: "run-1", reason: "old runtime broken" });
    warn.mockRestore();
  });

  it("leaves the run on the new launch and down when the new runtime does not start", async () => {
    const h = harness({ startFailures: [new Error("Claude is not signed in")] });
    await expect(h.run()).resolves.toEqual({ kind: "switched", ...STOPPED, notStarted: { reason: "Claude is not signed in" } });
    expect(h.order).toEqual(["stop", "commit", "start opus"]);
  });

  it("starts a run that was not live once, whatever comes of it", async () => {
    const h = harness({ live: false, startFailures: [new Error("no runtime")] });
    await expect(h.run()).resolves.toEqual({ kind: "switched", ...NOT_STOPPED, notStarted: { reason: "no runtime" } });
    expect(h.order).toEqual(["commit", "start opus"]);
  });

  it("starts nothing for a run that was not live when the switch is not committed", async () => {
    const h = harness({ live: false, committed: { kind: "refused", code: "launch_invalid", reason: "opus can't run now" } });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "launch_invalid", reason: "opus can't run now", ...NOT_STOPPED });
    expect(h.order).toEqual(["commit"]);
  });

  it("writes and starts nothing for a run that is quarantined until a restart", async () => {
    const h = harness({ quarantine: QUARANTINE });
    await expect(h.run()).resolves.toEqual({ kind: "refused", code: "quarantined", reason: "Restart AutoByteus first.", ...NOT_STOPPED });
    expect(h.order).toEqual([]);
  });
});

describe("switchBoundRunAsOwner, a run that may be stopped at work", () => {
  it.each(["running", "initializing"] as const)("interrupts a %s run, releases it, and switches, saying it was in a turn", async (status) => {
    const h = harness({ quiet: false, status });
    await expect(h.run("all")).resolves.toEqual({ kind: "switched", ...STOPPED, interrupted: true });
    expect(h.order).toEqual(["interrupt-and-release", "commit", "start opus"]);
    expect(h.recordRunTerminated).toHaveBeenCalledWith({ runId: "run-1" });
  });

  it("stops a run at rest the same way and says it was in no turn", async () => {
    const h = harness();
    await expect(h.run("all")).resolves.toEqual({ kind: "switched", ...STOPPED });
    expect(h.order).toEqual(["interrupt-and-release", "commit", "start opus"]);
  });

  it("commits nothing when the run could not be stopped", async () => {
    const h = harness({ status: "running", release: "refused" });
    await expect(h.run("all")).resolves.toEqual({
      kind: "refused", code: "stop_failed", reason: "its run could not be stopped", ...NOT_STOPPED, interrupted: true });
    expect(h.order).toEqual(["interrupt-and-release"]);
  });

  it("goes on when the release failed and the run is gone all the same", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness({ status: "running", release: "threw_and_gone" });
    await expect(h.run("all")).resolves.toMatchObject({ kind: "switched", stopped: true, interrupted: true });
    warn.mockRestore();
  });

  it("answers that the run was stopped at work when its new runtime does not start", async () => {
    const h = harness({ status: "running", startFailures: [new Error("no runtime")] });
    await expect(h.run("all")).resolves.toEqual({
      kind: "switched", ...STOPPED, interrupted: true, notStarted: { reason: "no runtime" } });
    expect(h.order).toEqual(["interrupt-and-release", "commit", "start opus"]);
  });

  it("answers that the run was stopped when another switch got there first", async () => {
    const h = harness({ status: "running", committed: { kind: "already_switched" } });
    await expect(h.run("all")).resolves.toEqual({ kind: "already_switched", ...STOPPED, interrupted: true });
    expect(h.order).toEqual(["interrupt-and-release", "commit", "start gpt-old"]);
  });
});
