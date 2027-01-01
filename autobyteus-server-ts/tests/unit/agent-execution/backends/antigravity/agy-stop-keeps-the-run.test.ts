// autobyteus-925 AC-016: on Antigravity a Stop ends the turn and its program, not the run. The real AgentRun, backend and
// stream converter; only the `agy` program and the opener that starts the next one are fakes.
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../../src/agent-execution/backends/antigravity/stream/agy-native-tool-arguments-reader.js", () => ({
  readAgyNativeToolArguments: vi.fn().mockResolvedValue(null),
}));
vi.mock("../../../../../src/agent-execution/backends/antigravity/stream/agy-task-exit-message-reader.js", () => ({
  scanAgyTaskExitMessages: () => ({ settledFiles: [], exits: [], problem: null }),
}));

import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { AgyAgentRunBackend, type AgyProgramOpener } from "../../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.js";
import { AgyStartupRefusedError } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-startup-refused-error.js";
import type { AgyStreamMessage } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-message.js";
import { runningBackgroundTaskCount } from "../../../../../src/agent-execution/domain/agent-background-task-count.js";
import { AgentRun } from "../../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, isAgentRunEvent, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeNotSignedInStartError } from "../../../../../src/agent-execution/domain/runtime-not-signed-in-error.js";
import { SavedRuntimeSessionMissingError } from "../../../../../src/agent-execution/errors.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { stubAgyAgentTools } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { stubAgyCapsuleSkills } from "../../../../fixtures/run-workspace-skills-fixtures.js";

const conversationId = "3d5ce362-1127-4d6b-8259-4a2c04d7d876";
const FIXED_FAILURE = "Antigravity could not accept this message.";

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
};
const waitFor = async (condition: () => boolean, what: string) => {
  for (let i = 0; i < 300; i += 1) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`not reached: ${what}`);
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

/** A scripted `agy` program: it runs from its spawn until `stop()` proves its end. */
class FakeProgram {
  spawned = false;
  alive = true;
  stopFails = false;
  sendFails = false;
  readonly sent: string[] = [];
  private listeners: Array<(message: AgyStreamMessage) => void> = [];
  private closeListeners: Array<(error: Error) => void> = [];
  private end: Promise<void> = Promise.resolve();
  private stopping: Promise<void> | null = null;

  subscribe(listener: (message: AgyStreamMessage) => void) { this.listeners.push(listener); return () => undefined; }
  onClose(listener: (error: Error) => void) { this.closeListeners.push(listener); return () => undefined; }
  async sendUserMessage(content: string) {
    if (!this.alive || this.stopping || this.sendFails) throw new Error("AGY_PROCESS_NOT_READY");
    this.sent.push(content);
  }
  /** The next stop proves the end only once the returned function is called. */
  holdEnd() { const held = deferred(); this.end = held.promise; return held.resolve; }
  stop(): Promise<void> {
    if (!this.alive) return Promise.resolve();
    return this.stopping ??= this.end.then(() => {
      this.stopping = null;
      if (this.stopFails) throw new Error("AGY_EXACT_STOP_UNCONFIRMED");
      this.alive = false;
    });
  }
  emit(message: AgyStreamMessage) { this.listeners.forEach((listener) => listener(message)); }
  close() { this.alive = false; this.closeListeners.forEach((listener) => listener(new Error("private stderr marker"))); }
  answer() { this.emit({ event: "result", result: { conversation_id: conversationId, status: "SUCCESS", response: "ok" } }); }
  daemon(stepIndex: number) {
    this.emit({ event: "step_update", step_update: { conversation_id: conversationId, step_index: stepIndex, step_type: "tool",
      state: "ACTIVE", tool_name: "run_command", tool_info: { parameters: { CommandLine: `serve ${stepIndex}` } } } });
  }
}

/** One platform notice, pending until a dispatch that carried it reached the program. */
const pendingNotice = (text: string) => {
  let pending = true;
  const counts = { delivered: 0, returned: 0 };
  return { counts, source: {
    takePrefaces: async () => {
      if (!pending) return [];
      pending = false;
      return [{ id: "notice-1", text, presentation: { senderId: "system", content: text } }];
    },
    prefaceDelivered: () => { counts.delivered += 1; },
    prefaceReturned: () => { pending = true; counts.returned += 1; },
  } };
};

const setup = (inputPreface?: ReturnType<typeof pendingNotice>["source"]) => {
  const programs = [new FakeProgram()];
  programs[0]!.spawned = true;
  /** Where a test holds an opening (before or after the spawn) or makes it fail. */
  const opening = { beforeSpawn: Promise.resolve(), afterSpawn: Promise.resolve(), error: null as Error | null, calls: 0 };
  let mostAlive = 1;
  const reopen: AgyProgramOpener = async (assertAccepting, own) => {
    opening.calls += 1;
    await opening.beforeSpawn;
    const program = new FakeProgram();
    own(program as never, { accountId: "default", signInRevision: opening.calls });
    assertAccepting();
    program.spawned = true;
    programs.push(program);
    mostAlive = Math.max(mostAlive, programs.filter((item) => item.alive).length);
    await opening.afterSpawn;
    if (opening.error) throw opening.error;
    if (!program.alive) throw new Error("AGY process exited while it started");
  };
  const context = new AgentRunContext({ runId: "run-one", config: new AgentRunConfig({ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI,
    agentDefinitionId: "def", llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true, workspaceId: null,
    llmConfig: null, memoryDir: null } as never), runtimeContext: { conversationId } as never });
  const backend = new AgyAgentRunBackend(context as never, programs[0] as never, reopen, { compactionDetection: false },
    stubAgyAgentTools("run-one"), stubAgyCapsuleSkills("run-one"), { accountId: "default", signInRevision: 0 }, "/nowhere");
  const run = new AgentRun({ executionProfileKind: "general", context, backend, inputPreface,
    providerInputNormalizer: { normalizeForProvider: (dispatch: unknown) => dispatch } } as never);
  const events: AgentRunEvent[] = [];
  run.subscribeToEvents((event) => { if (isAgentRunEvent(event)) events.push(event); });
  const failures: Array<{ text: string; kind: string; message: string }> = [];
  /** How each message ended, in order. */
  const ends: string[] = [];
  /** What each forwarded message's sender is told: did the agent get it. */
  const told: string[] = [];
  const say = (text: string) => run.postUserMessage(new AgentInputUserMessage(text, SenderType.USER, null, {}), {
    lifecycleObserver: (fact: { kind: string; message?: string; interruptedBeforeDelivery?: true }) => {
      if (fact.kind === "forwarded") told.push(`${text}: ${fact.interruptedBeforeDelivery ? "not delivered" : "delivered"}`);
      if (fact.kind === "failed") failures.push({ text, kind: fact.kind, message: fact.message ?? "" });
      if (["completed", "interrupted", "failed", "cancelled"].includes(fact.kind)) ends.push(`${text}: ${fact.kind}`);
    },
  } as never);
  const count = (type: AgentRunEventType) => events.filter((event) => event.eventType === type).length;
  const sentAll = () => programs.flatMap((program) => program.sent);
  const nothingLeft = () => programs.every((program) => !program.spawned || !program.alive);
  return { run, backend, programs, opening, events, failures, ends, told, say, count, sentAll, nothingLeft, mostAlive: () => mostAlive };
};

/** A run whose first turn is held, with a second program not yet there. */
const busy = async () => {
  const test = setup();
  await test.say("long job");
  await waitFor(() => test.programs[0]!.sent.length === 1, "the held turn");
  return test;
};

describe("AGY Stop keeps the run", () => {
  it("starts the waiting messages as turns, in order, in one new program opened after the old one has ended", async () => {
    const { run, programs, say, count, failures, opening, mostAlive } = await busy();
    await say("first");
    await say("second");
    const endFirstProgram = programs[0]!.holdEnd();

    const stop = run.interrupt();
    await waitFor(() => count(AgentRunEventType.TURN_INTERRUPTED) === 1, "the turn's end");
    await settle();
    expect(opening.calls).toBe(0);
    endFirstProgram();
    expect((await stop).accepted).toBe(true);

    await waitFor(() => programs[1]?.sent.length === 1, "the first waiting message");
    programs[1]!.answer();
    await waitFor(() => programs[1]!.sent.length === 2, "the second waiting message");
    programs[1]!.answer();
    await waitFor(() => count(AgentRunEventType.TURN_COMPLETED) === 2, "both answers");

    expect(programs[1]!.sent).toEqual(["first", "second"]);
    expect([opening.calls, mostAlive(), count(AgentRunEventType.TURN_STARTED)]).toEqual([1, 1, 3]);
    expect(failures).toEqual([]);
    expect(count(AgentRunEventType.ERROR)).toBe(0);
    expect(run.isActive()).toBe(true);
  });

  it("reads idle after a Stop with nothing waiting, and the next message opens the conversation once", async () => {
    const { run, programs, say, count, opening, backend } = await busy();

    expect((await run.interrupt()).accepted).toBe(true);
    await waitFor(() => run.getStatusSnapshot().status === "idle", "idle");
    expect([run.isActive(), programs[0]!.alive, opening.calls]).toEqual([true, false, 0]);

    await say("later");
    await waitFor(() => programs[1]?.sent.length === 1, "the next message");
    programs[1]!.answer();
    await waitFor(() => count(AgentRunEventType.TURN_COMPLETED) === 1, "its answer");
    expect(opening.calls).toBe(1);
    expect(backend.processAccount()).toMatchObject({ signInRevision: 1 });
  });

  it("ignores what the stopped program still reports", async () => {
    const { run, programs, say, count } = await busy();
    await say("first");
    await run.interrupt();
    await waitFor(() => programs[1]?.sent.length === 1, "the next turn");

    programs[0]!.answer();
    programs[0]!.close();
    await settle();

    expect([count(AgentRunEventType.TURN_COMPLETED), count(AgentRunEventType.ERROR), run.isActive()]).toEqual([0, 0, true]);
  });

  it("ends a message as interrupted, without an error, when the Stop comes before its text is written; the next follows", async () => {
    const notice = pendingNotice("A notice for the next message.");
    const { run, programs, say, count, sentAll, ends, told, failures } = setup(notice.source);
    let stopped = false;
    run.subscribeToEvents((event) => {
      if (stopped || !isAgentRunEvent(event) || event.eventType !== AgentRunEventType.TURN_STARTED) return;
      stopped = true;
      void run.interrupt();
    });

    await say("cancelled early");
    await say("behind");
    await waitFor(() => sentAll().length === 1, "the message behind");
    programs[1]!.answer();
    await waitFor(() => ends.length === 2, "both messages' end");

    // The notice never reached the first program, so the next message carries it.
    expect(sentAll()[0]).toContain("A notice for the next message.");
    expect(sentAll()[0]).toContain("behind");
    expect(sentAll()[0]).not.toContain("cancelled early");
    expect(notice.counts).toEqual({ delivered: 1, returned: 1 });
    expect(ends).toEqual(["cancelled early: interrupted", "behind: completed"]);
    // A sender that records what the agent was told (a platform notice) reads this.
    expect(told).toEqual(["cancelled early: not delivered", "behind: delivered"]);
    expect([failures.length, count(AgentRunEventType.ERROR), count(AgentRunEventType.TURN_INTERRUPTED)]).toEqual([0, 0, 1]);
    expect([run.isActive(), programs.length, run.getStatusSnapshot().status]).toEqual([true, 2, "idle"]);
  });

  it("tracks a background task that the next program reports", async () => {
    const { run, programs, say, backend } = await busy();
    programs[0]!.daemon(2);
    programs[0]!.answer();
    await waitFor(() => runningBackgroundTaskCount(backend.backgroundTaskInspection) === 1, "the first task");
    await say("another");
    await waitFor(() => programs[0]!.sent.length === 2, "the second turn");
    await run.interrupt();
    expect(runningBackgroundTaskCount(backend.backgroundTaskInspection)).toBe(0);

    await say("start it again");
    await waitFor(() => programs[1]?.sent.length === 1, "the new program's turn");
    programs[1]!.daemon(9);
    programs[1]!.answer();
    await waitFor(() => runningBackgroundTaskCount(backend.backgroundTaskInspection) === 1, "the second task");

    expect(backend.backgroundTaskInspection.current().map((task) => [task.taskId, task.status])).toEqual([
      [`${conversationId}/task-2`, "stopped"], [`${conversationId}/task-9`, "running"],
    ]);
  });
});

describe("AGY Terminate after a Stop: accepted only when no program is left", () => {
  it("ends a running turn as interrupted and leaves the run ended", async () => {
    const { run, programs, count, backend } = await busy();

    expect((await run.forceReleaseRuntime()).accepted).toBe(true);

    expect(count(AgentRunEventType.TURN_INTERRUPTED)).toBe(1);
    expect([run.isActive(), programs[0]!.alive]).toEqual([false, false]);
    expect((await backend.dispatchUserInput({ kind: "start_turn", message: { content: "after" } } as never)).forwarded).toBe(false);
    expect(programs).toHaveLength(1);
  });

  it("is accepted only after the stopped program's end, while the Stop still runs", async () => {
    const { run, programs } = await busy();
    const endFirstProgram = programs[0]!.holdEnd();
    const stop = run.interrupt();
    let released = false;
    const release = run.forceReleaseRuntime().then((result) => { released = true; return result; });

    await settle();
    expect(released).toBe(false);
    endFirstProgram();

    expect((await release).accepted).toBe(true);
    await stop;
    expect(programs[0]!.alive).toBe(false);
  });

  it("is refused while a program that a Stop could not end still lives, and accepted once it is gone", async () => {
    const { run, programs, say, failures, opening } = await busy();
    await say("waiting");
    programs[0]!.stopFails = true;
    const failEnd = programs[0]!.holdEnd();

    const stop = expect(run.interrupt()).rejects.toThrow("AGY_EXACT_STOP_UNCONFIRMED");
    // The real `stop()` gives up only after seconds: by then the waiting message has been offered.
    await settle();
    failEnd();
    await stop;
    await waitFor(() => failures.length === 1, "the waiting message's end");
    expect(failures[0]).toMatchObject({ text: "waiting", message: FIXED_FAILURE });
    expect([run.isActive(), opening.calls]).toEqual([false, 0]);
    await expect(run.forceReleaseRuntime()).rejects.toThrow("AGY_EXACT_STOP_UNCONFIRMED");

    programs[0]!.stopFails = false;
    expect((await run.forceReleaseRuntime()).accepted).toBe(true);
    expect(programs[0]!.alive).toBe(false);
  });

  it("is refused when the program being opened cannot be ended", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { run, programs, say, opening } = await busy();
    await run.interrupt();
    const held = deferred();
    opening.afterSpawn = held.promise;
    await say("opens");
    await waitFor(() => programs.length === 2, "the new program");
    programs[1]!.stopFails = true;

    const release = expect(run.forceReleaseRuntime()).rejects.toThrow("AGY_EXACT_STOP_UNCONFIRMED");
    held.resolve();
    await release;
    expect(programs[1]!.alive).toBe(true);

    programs[1]!.stopFails = false;
    expect((await run.forceReleaseRuntime()).accepted).toBe(true);
    expect(programs[1]!.alive).toBe(false);
    warn.mockRestore();
  });

  it.each(["with the Stop", "after the Stop"])("is accepted at once %s while a message waits, and nothing starts afterwards", async (when) => {
    const { run, programs, say, count, nothingLeft } = await busy();
    await say("first");
    await say("second");
    const stop = run.interrupt();
    if (when === "after the Stop") await stop;

    expect((await run.forceReleaseRuntime()).accepted).toBe(true);
    const turns = count(AgentRunEventType.TURN_STARTED);
    expect(nothingLeft()).toBe(true);
    await stop;
    await settle();

    expect([nothingLeft(), count(AgentRunEventType.TURN_STARTED), run.isActive()]).toEqual([true, turns, false]);
    expect(programs.flatMap((program) => program.sent)).not.toContain("second");
  });

  it.each(["before the new program is spawned", "after it is spawned"])("waits for the start's answer when asked %s", async (when) => {
    const { run, programs, say, failures, ends, opening, nothingLeft, count } = await busy();
    await run.interrupt();
    const held = deferred();
    if (when === "after it is spawned") opening.afterSpawn = held.promise; else opening.beforeSpawn = held.promise;
    await say("opens");
    await waitFor(() => opening.calls === 1 && (when === "before the new program is spawned" || programs.length === 2), "the opening");

    let released = false;
    const release = run.forceReleaseRuntime().then((result) => { released = true; return result; });
    await settle();
    expect(released).toBe(false);
    held.resolve();

    expect((await release).accepted).toBe(true);
    // No turn was opened for it, so it is cancelled, as what waits behind a released run is. Nothing is shown.
    expect(ends).toEqual(["long job: interrupted", "opens: cancelled"]);
    expect([failures.length, count(AgentRunEventType.ERROR)]).toEqual([0, 0]);
    expect([nothingLeft(), count(AgentRunEventType.TURN_STARTED), programs.length]).toEqual([true, 1, when === "after it is spawned" ? 2 : 1]);
  });
});

describe("AGY ending the agent while its conversation reopens", () => {
  /** `AgentRunManager.terminateAgentRun`: the fence interrupts the turn, then the run terminates. */
  const endTheAgent = async (run: AgentRun) => {
    expect((await run.fenceInputAndInterruptForRootShutdown()).accepted).toBe(true);
    return (await run.prepareTermination()).commit().finish();
  };

  it.each(["before the new program is spawned", "after it is spawned"])(
    "ends the message whose turn was starting as interrupted, without an error, when asked %s", async (when) => {
      const notice = pendingNotice("A notice for the next message.");
      const test = setup(notice.source);
      const { run, programs, say, failures, ends, opening, nothingLeft, count, sentAll } = test;
      await say("long job");
      await waitFor(() => programs[0]!.sent.length === 1, "the held turn");
      await run.interrupt();
      const held = deferred();
      if (when === "after it is spawned") opening.afterSpawn = held.promise; else opening.beforeSpawn = held.promise;
      await say("waits");
      await waitFor(() => opening.calls === 1 && (when === "before the new program is spawned" || programs.length === 2), "the opening");

      const ending = endTheAgent(run);
      await settle();
      held.resolve();
      expect((await ending).accepted).toBe(true);

      expect(ends).toEqual(["long job: interrupted", "waits: interrupted"]);
      expect([failures.length, count(AgentRunEventType.ERROR)]).toEqual([0, 0]);
      expect([count(AgentRunEventType.TURN_STARTED), count(AgentRunEventType.TURN_INTERRUPTED)]).toEqual([2, 2]);
      expect([nothingLeft(), run.isActive(), sentAll().length]).toEqual([true, false, 1]);
    });
});

describe("AGY a start that fails after its turn was published still shows its error", () => {
  const REFUSED = "Provider rejected input after publishing a canonical turn start.";

  it("when the text cannot be written", async () => {
    const { run, programs, say, failures, count } = setup();
    programs[0]!.sendFails = true;

    await say("first");
    await waitFor(() => failures.length === 1, "its failure");

    expect(failures[0]).toMatchObject({ text: "first", message: REFUSED });
    await waitFor(() => !run.isActive(), "the run's end");
    expect(count(AgentRunEventType.TURN_INTERRUPTED)).toBe(1);
  });

  it("when the program exits before the text is written", async () => {
    const { run, programs, say, failures, events } = setup();
    let closed = false;
    run.subscribeToEvents((event) => {
      if (closed || !isAgentRunEvent(event) || event.eventType !== AgentRunEventType.TURN_STARTED) return;
      closed = true;
      programs[0]!.close();
    });

    await say("first");
    await waitFor(() => failures.length === 1, "its failure");

    expect(failures[0]).toMatchObject({ text: "first" });
    await waitFor(() => events.some((event) => event.eventType === AgentRunEventType.ERROR), "the shown error");
    expect(JSON.stringify(events)).toContain("Antigravity runtime stopped unexpectedly.");
    expect(run.isActive()).toBe(false);
  });
});

describe("AGY failed reopening ends the run", () => {
  const notSignedIn = new RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, "Sign in required");
  const gone = new SavedRuntimeSessionMissingError(RuntimeKind.ANTIGRAVITY_CLI, conversationId);
  const refused = new AgyStartupRefusedError("ERROR", "model is not available");

  it.each([["not signed in", notSignedIn, notSignedIn.message], ["conversation gone", gone, gone.message],
    ["start refused", refused, refused.message],
    ["any other failure", new Error("AGY process exited (1): SECRET-FROM-STDERR"), FIXED_FAILURE]] as const)(
    "%s: the waiting messages end with it, shown without the program's stderr", async (_name, error, shown) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const { run, programs, say, failures, opening, events, nothingLeft } = await busy();
      await say("first");
      await say("second");
      opening.error = error;

      await run.interrupt();
      await waitFor(() => failures.length === 2, "both messages' end");

      expect(failures.map((item) => item.text)).toEqual(["first", "second"]);
      expect(failures[0]!.message).toBe(shown);
      expect(JSON.stringify([events, failures])).not.toContain("SECRET-FROM-STDERR");
      await waitFor(nothingLeft, "the failed program's end");
      expect([run.isActive(), programs.length]).toEqual([false, 2]);
      warn.mockRestore();
    });
});
