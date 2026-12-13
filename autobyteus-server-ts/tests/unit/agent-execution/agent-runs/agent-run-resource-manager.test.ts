import { describe, expect, it, vi } from "vitest";
import {
  AgentRunResourceAttachmentError,
  AgentRunResourceManager,
} from "../../../../src/agent-execution/services/agent-run-resource-manager.js";
import { testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

const createRun = (runId: string) => ({ runId, config: { memoryDir: undefined } });
const noMcpServers = () => ({ cleanupMcpServerInstancesForAgent: vi.fn(async () => undefined) });
const profileWith = (input: Readonly<{
  deactivateForRun?: () => number;
  relayAttach?: () => () => void;
  runReleased?: (run: unknown) => void;
  kind?: "general" | "application";
}> = {}) => testExecutionProfile({
  kind: input.kind,
  runSessions: { deactivateForRun: input.deactivateForRun ?? vi.fn(() => 0) },
  artifactRelay: { attachToRun: input.relayAttach ?? vi.fn(() => vi.fn()), relayArtifactForExecutionContext: vi.fn() },
  lifecycleObserver: { runPublished: vi.fn(), runReleased: input.runReleased ?? vi.fn() },
});
const managerWith = (mcpServerInstances: unknown, memoryDispose: () => void = vi.fn()) => new AgentRunResourceManager({
  runFileChangeService: { attachToRun: vi.fn(() => vi.fn()) },
  memoryRecorder: { attachToRun: vi.fn(() => memoryDispose) }, streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
  workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
  mcpServerInstances,
  runPasses: null,
} as never);

describe("AgentRunResourceManager", () => {
  it("attaches the memory recorder, restores the open failure read from the run's raw traces, and only then attaches the sequence (autobyteus-83)", () => {
    const order: string[] = [];
    const traces = new RunTraceFixture();
    try {
      traces.user("turn-9").failure("turn-9");
      const restoreOpenTurnFailure = vi.fn(() => order.push("restore"));
      const recorder = { attachToRun: vi.fn(() => { order.push("memory"); return vi.fn(); }), whenPersisted: vi.fn() };
      const manager = new AgentRunResourceManager({
        runFileChangeService: { attachToRun: vi.fn(() => vi.fn()) },
        memoryRecorder: recorder,
        streamSequences: { attachToRun: vi.fn((_run: unknown, sequenceRecorder: unknown) => {
          order.push("sequence");
          // the sequence confirms a turn when the memory recorder has written what it was asked to (the failure record included)
          expect(sequenceRecorder).toBe(recorder);
          return vi.fn();
        }) },
        workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
        mcpServerInstances: noMcpServers(), runPasses: null,
      } as never);
      manager.attach({ runId: "run-1", config: { memoryDir: traces.dir }, restoreOpenTurnFailure } as never, profileWith());
      expect(order).toEqual(["memory", "restore", "sequence"]);
      expect(restoreOpenTurnFailure).toHaveBeenCalledExactlyOnceWith("turn-9");
    } finally { traces.cleanup(); }
  });

  it("restores nothing on a run whose failure is not open, or that has no memory directory (autobyteus-83)", () => {
    const traces = new RunTraceFixture();
    try {
      traces.user("turn-1").failure("turn-1").user("turn-2").assistant("turn-2");
      const restoreOpenTurnFailure = vi.fn();
      const manager = managerWith({ cleanupMcpServerInstancesForAgent: vi.fn() });
      manager.attach({ runId: "run-1", config: { memoryDir: traces.dir }, restoreOpenTurnFailure } as never, profileWith());
      manager.attach({ runId: "run-2", config: { memoryDir: undefined }, restoreOpenTurnFailure } as never, profileWith());
      manager.attach({ runId: "run-3", config: { memoryDir: "  " }, restoreOpenTurnFailure } as never, profileWith());
      expect(restoreOpenTurnFailure).not.toHaveBeenCalled();
    } finally { traces.cleanup(); }
  });

  it("releases every attached category at most once", () => {
    const fileDispose = vi.fn();
    const relayDispose = vi.fn();
    const memoryDispose = vi.fn();
    const journalDispose = vi.fn();
    const deactivateForRun = vi.fn(() => 2);
    const manager = new AgentRunResourceManager({
      runFileChangeService: { attachToRun: vi.fn(() => fileDispose) },
      memoryRecorder: { attachToRun: vi.fn(() => memoryDispose) }, streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
      workJournalUpdater: { attachToRun: vi.fn(() => journalDispose) },
      mcpServerInstances: noMcpServers(), runPasses: null,
    } as never);
    const run = createRun("run-1");

    manager.attach(run as never, profileWith({ deactivateForRun, relayAttach: vi.fn(() => relayDispose) }));
    const first = manager.release("run-1", run as never);
    const second = manager.release("run-1", run as never);

    expect(first).toMatchObject({
      state: "released",
      deactivatedSessionCount: 2,
      detached: { fileChanges: true, artifactRelay: true, memoryRecorder: true, workJournal: true },
    });
    expect(second.state).toBe("already_released");
    expect(deactivateForRun).toHaveBeenCalledTimes(1);
    expect(fileDispose).toHaveBeenCalledTimes(1);
    expect(relayDispose).toHaveBeenCalledTimes(1);
    expect(memoryDispose).toHaveBeenCalledTimes(1);
    expect(journalDispose).toHaveBeenCalledTimes(1);
  });

  it("rolls back partial attachment before reporting the original failure", () => {
    const fileDispose = vi.fn();
    const deactivateForRun = vi.fn(() => 0);
    const manager = new AgentRunResourceManager({
      runFileChangeService: { attachToRun: vi.fn(() => fileDispose) },
      memoryRecorder: { attachToRun: vi.fn() }, streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
      workJournalUpdater: { attachToRun: vi.fn() },
      mcpServerInstances: noMcpServers(), runPasses: null,
    } as never);
    const run = createRun("run-partial");
    const profile = profileWith({ deactivateForRun, relayAttach: vi.fn(() => { throw new Error("relay attach failed"); }) });

    expect(() => manager.attach(run as never, profile)).toThrow(
      AgentRunResourceAttachmentError,
    );
    expect(fileDispose).toHaveBeenCalledTimes(1);
    expect(deactivateForRun).toHaveBeenCalledTimes(1);
    expect(manager.release("run-partial", run as never).state)
      .toBe("already_released");
  });

  it("retains failed independent cleanup stages until exact successful retry", () => {
    const deactivateForRun = vi.fn(() => { throw new Error("deactivate failed"); });
    const fileDispose = vi.fn(() => { throw new Error("file failed"); });
    const relayDispose = vi.fn(() => { throw new Error("relay failed"); });
    const memoryDispose = vi.fn(() => { throw new Error("memory failed"); });
    const manager = new AgentRunResourceManager({
      runFileChangeService: { attachToRun: vi.fn(() => fileDispose) },
      memoryRecorder: { attachToRun: vi.fn(() => memoryDispose) }, streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
      workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
      mcpServerInstances: noMcpServers(), runPasses: null,
    } as never);
    const run = createRun("run-errors");
    manager.attach(run as never, profileWith({ deactivateForRun, relayAttach: vi.fn(() => relayDispose) }));

    const result = manager.release(run.runId, run as never);
    expect(result.errors.map((error) => error.message)).toEqual([
      "deactivate failed",
      "file failed",
      "relay failed",
      "memory failed",
    ]);
    expect(manager.release(run.runId, run as never).state).toBe("failed");
    for (const close of [deactivateForRun, fileDispose, relayDispose, memoryDispose]) {
      expect(close).toHaveBeenCalledTimes(2); close.mockImplementation(() => undefined);
    }
    expect(manager.release(run.runId, run as never).state).toBe("released");
    expect(manager.release(run.runId, run as never).state).toBe("already_released");
    for (const close of [deactivateForRun, fileDispose, relayDispose, memoryDispose]) expect(close).toHaveBeenCalledTimes(3);
  });

  it("tells the lifecycle observer once a run's resources are released, never on a failed release", () => {
    const runReleased = vi.fn();
    const memoryDispose = vi.fn(() => { throw new Error("memory failed"); });
    const manager = new AgentRunResourceManager({
      runFileChangeService: { attachToRun: vi.fn(() => vi.fn()) },
      memoryRecorder: { attachToRun: vi.fn(() => memoryDispose) }, streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
      workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
      mcpServerInstances: noMcpServers(), runPasses: null,
    } as never);
    const run = createRun("run-observed");
    manager.attach(run as never, profileWith({ runReleased }));

    expect(manager.release(run.runId, run as never).state).toBe("failed");
    expect(runReleased).not.toHaveBeenCalled();
    memoryDispose.mockImplementation(() => undefined);
    expect(manager.release(run.runId, run as never).state).toBe("released");
    expect(manager.release(run.runId, run as never).state).toBe("already_released");
    expect(runReleased).toHaveBeenCalledExactlyOnceWith(run);
  });

  it("starts closing the run's MCP server instances exactly once, without waiting for it", () => {
    let finishClose!: () => void;
    const cleanupMcpServerInstancesForAgent = vi.fn(() => new Promise<void>((resolve) => { finishClose = resolve; }));
    const manager = managerWith({ cleanupMcpServerInstancesForAgent });
    const run = createRun("run-mcp");
    manager.attach(run as never, profileWith());

    expect(manager.release(run.runId, run as never).state).toBe("released");
    expect(cleanupMcpServerInstancesForAgent).toHaveBeenCalledExactlyOnceWith("run-mcp");
    expect(manager.release(run.runId, run as never).state).toBe("already_released");
    expect(cleanupMcpServerInstancesForAgent).toHaveBeenCalledTimes(1);
    finishClose();
  });

  it("does not ask again when a failed release is retried", () => {
    const cleanupMcpServerInstancesForAgent = vi.fn(async () => undefined);
    const memoryDispose = vi.fn(() => { throw new Error("memory failed"); });
    const manager = managerWith({ cleanupMcpServerInstancesForAgent }, memoryDispose);
    const run = createRun("run-mcp-retry");
    manager.attach(run as never, profileWith());

    expect(manager.release(run.runId, run as never).state).toBe("failed");
    memoryDispose.mockImplementation(() => undefined);
    expect(manager.release(run.runId, run as never).state).toBe("released");
    expect(cleanupMcpServerInstancesForAgent).toHaveBeenCalledExactlyOnceWith("run-mcp-retry");
  });

  it.each([
    ["rejects", () => Promise.reject(new Error("dummy close failure"))],
    ["throws", () => { throw new Error("dummy close failure"); }],
  ])("still releases the run when the MCP closer %s, and warns with the run id", async (_label, closer) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const manager = managerWith({ cleanupMcpServerInstancesForAgent: vi.fn(closer) });
    const run = createRun("run-mcp-failing");
    manager.attach(run as never, profileWith());

    expect(manager.release(run.runId, run as never)).toMatchObject({ state: "released", errors: [] });
    await vi.waitFor(() => expect(warn).toHaveBeenCalledWith(
      "Closing the MCP server instances of agent run 'run-mcp-failing' failed: Error: dummy close failure",
    ));
    warn.mockRestore();
  });

  it("releases each run with the profile it was attached with (UC-001: a General run and an application's run side by side)", () => {
    const manager = managerWith(noMcpServers());
    const general = { deactivateForRun: vi.fn(() => 1), relay: vi.fn(), runReleased: vi.fn() };
    const application = { deactivateForRun: vi.fn(() => 3), relay: vi.fn(), runReleased: vi.fn() };
    const userRun = createRun("run-user");
    const appRun = createRun("run-app");
    manager.attach(userRun as never, profileWith({ deactivateForRun: general.deactivateForRun,
      relayAttach: () => general.relay, runReleased: general.runReleased }));
    manager.attach(appRun as never, profileWith({ kind: "application", deactivateForRun: application.deactivateForRun,
      relayAttach: () => application.relay, runReleased: application.runReleased }));

    expect(manager.release(appRun.runId, appRun as never)).toMatchObject({ state: "released", deactivatedSessionCount: 3 });
    expect(application.deactivateForRun).toHaveBeenCalledExactlyOnceWith("run-app");
    expect(application.relay).toHaveBeenCalledTimes(1);
    expect(application.runReleased).toHaveBeenCalledExactlyOnceWith(appRun);
    expect(general.deactivateForRun).not.toHaveBeenCalled();
    expect(general.runReleased).not.toHaveBeenCalled();

    expect(manager.release(userRun.runId, userRun as never)).toMatchObject({ state: "released", deactivatedSessionCount: 1 });
    expect(general.deactivateForRun).toHaveBeenCalledExactlyOnceWith("run-user");
    expect(general.relay).toHaveBeenCalledTimes(1);
    expect(general.runReleased).toHaveBeenCalledExactlyOnceWith(userRun);
    expect(application.deactivateForRun).toHaveBeenCalledTimes(1);
  });
});
