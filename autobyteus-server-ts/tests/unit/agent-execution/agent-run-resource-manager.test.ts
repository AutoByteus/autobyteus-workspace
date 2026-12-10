import { describe, expect, it, vi } from "vitest";
import {
  AgentRunResourceAttachmentError,
  AgentRunResourceManager,
} from "../../../src/agent-execution/services/agent-run-resource-manager.js";
import { testExecutionProfile } from "../../fixtures/agent-run-execution-profile-fixtures.js";
import { NO_TURN_FAILURES } from "../../helpers/turn-failure-fakes.js";

const createRun = (runId: string) => ({ runId });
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
  turnFailureRecorder: NO_TURN_FAILURES,
  runFileChangeService: { attachToRun: vi.fn(() => vi.fn()) },
  memoryRecorder: { attachToRun: vi.fn(() => memoryDispose) }, streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
  workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
  mcpServerInstances,
  runPasses: null,
} as never);

describe("AgentRunResourceManager", () => {
  it("attaches the turn failure recorder between the memory recorder and the sequence, restores an open failure on the run, and waits for both recorders (autobyteus-83)", async () => {
    const order: string[] = [];
    const turnFailureDispose = vi.fn();
    const restoreOpenTurnFailure = vi.fn();
    let memoryDone: () => void = () => undefined;
    let failuresDone: () => void = () => undefined;
    let sequenceWhenPersisted: ((runId: string) => Promise<void>) | null = null;
    const manager = new AgentRunResourceManager({
      turnFailureRecorder: {
        attachToRun: vi.fn(() => { order.push("turnFailures"); return { detach: turnFailureDispose, openTurnId: "turn-9" }; }),
        whenPersisted: vi.fn(() => new Promise<void>((resolve) => { failuresDone = resolve; })),
      },
      runFileChangeService: { attachToRun: vi.fn(() => vi.fn()) },
      memoryRecorder: {
        attachToRun: vi.fn(() => { order.push("memory"); return vi.fn(); }),
        whenPersisted: vi.fn(() => new Promise<void>((resolve) => { memoryDone = resolve; })),
      },
      streamSequences: { attachToRun: vi.fn((_run: unknown, recorder: { whenPersisted: (runId: string) => Promise<void> }) => {
        order.push("sequence"); sequenceWhenPersisted = recorder.whenPersisted; return vi.fn();
      }) },
      workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
      mcpServerInstances: noMcpServers(), runPasses: null,
    } as never);
    const run = { runId: "run-1", restoreOpenTurnFailure };

    manager.attach(run as never, profileWith());

    expect(order).toEqual(["memory", "turnFailures", "sequence"]);
    expect(restoreOpenTurnFailure).toHaveBeenCalledExactlyOnceWith("turn-9");

    // The sequence confirms a turn only when both recorders have written what they were asked to.
    let confirmed = false;
    void sequenceWhenPersisted!("run-1").then(() => { confirmed = true; });
    memoryDone();
    await Promise.resolve();
    await Promise.resolve();
    expect(confirmed).toBe(false);
    failuresDone();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(confirmed).toBe(true);

    expect(manager.release("run-1", run as never)).toMatchObject({ state: "released", detached: { turnFailures: true } });
    expect(turnFailureDispose).toHaveBeenCalledTimes(1);
  });

  it("restores nothing on a run whose failure is not open (autobyteus-83)", () => {
    const restoreOpenTurnFailure = vi.fn();
    const manager = new AgentRunResourceManager({
      runFileChangeService: { attachToRun: vi.fn(() => vi.fn()) },
      memoryRecorder: { attachToRun: vi.fn(() => vi.fn()), whenPersisted: vi.fn() },
      turnFailureRecorder: { attachToRun: vi.fn(() => ({ detach: vi.fn(), openTurnId: null })), whenPersisted: vi.fn() },
      streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
      workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
      mcpServerInstances: noMcpServers(), runPasses: null,
    } as never);
    manager.attach({ runId: "run-1", restoreOpenTurnFailure } as never, profileWith());
    expect(restoreOpenTurnFailure).not.toHaveBeenCalled();
  });

  it("releases every attached category at most once", () => {
    const fileDispose = vi.fn();
    const relayDispose = vi.fn();
    const memoryDispose = vi.fn();
    const journalDispose = vi.fn();
    const deactivateForRun = vi.fn(() => 2);
    const manager = new AgentRunResourceManager({
  turnFailureRecorder: NO_TURN_FAILURES,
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
  turnFailureRecorder: NO_TURN_FAILURES,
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
  turnFailureRecorder: NO_TURN_FAILURES,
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
  turnFailureRecorder: NO_TURN_FAILURES,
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
