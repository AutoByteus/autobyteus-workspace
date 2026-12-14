import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunInputPreface, AgentRunPreface } from "../../../../src/agent-execution/domain/agent-run-input-preface.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import type { AgentRunBackendInputDispatch } from "../../../../src/agent-execution/input/agent-run-input-contract.js";
import { postAsNotice } from "../../../../src/agent-execution/input/post-as-notice.js";
import { buildRestartNotice } from "../../../../src/restart-resume/restart-notice.js";
import { buildAgentRunMessageSenderContext } from "../../../../src/agent-communication/domain/agent-run-message-sender.js";
import { buildDirectAgentRunInputMessage } from "../../../../src/agent-communication/services/global-agent-run-message-runtime-builders.js";
import { buildInterAgentDeliveryInputMessage } from "../../../../src/agent-team-execution/services/inter-agent-message-runtime-builders.js";
import {
  buildRemoteCommunicationInputMessage,
  buildRootCommunicationInputMessage,
} from "../../../../src/agent-collaboration/execution/communication/root-communication-runtime-builder.js";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/**
 * autobyteus-688 Part B, Step 1 order gate (design-spec.md C-3 Gate): for every input kind of the C-3 table, and for each
 * way a runtime's turn start meets its dispatch, the run publishes the turn's start, then the input's row, then the
 * notice it carried, then the turn's output; and it publishes exactly one row for the input. The runtimes' real backends
 * run the same check in agent-run-input-row-order-runtimes.test.ts. Invented content only.
 */

const RUN = "receiver-run";
const NOTICE = "[Platform notice - skill updated]\n\nYour skill package `review` has been updated.";
const NOTICE_SENDER = "system.skill_update_notifier";
const TEXT = "Please review the report.";

const ROW_TYPES = new Set<string>([AgentRunEventType.USER_MESSAGE, AgentRunEventType.INTER_AGENT_MESSAGE,
  AgentRunEventType.SYSTEM_TASK_NOTIFICATION]);
/** The run's status and its input tray: neither is a row nor the turn's output. */
const NOT_THE_TURN = new Set<string>([AgentRunEventType.AGENT_STATUS, AgentRunEventType.AGENT_INPUT_STATE]);

const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent =>
  ({ eventType, runId: RUN, payload, statusHint: null });
const started = (turnId: string) => event(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId, origin: "input" });
/** A turn the runtime started on its own (autobyteus-695): no message's turn. */
const providerStarted = (turnId: string) => event(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId, origin: "provider" });
const segment = (turnId: string, id: string, delta: string): AgentRunEvent[] => [
  event(AgentRunEventType.SEGMENT_START, { id, turn_id: turnId, segment_type: "text" }),
  event(AgentRunEventType.SEGMENT_CONTENT, { id, turn_id: turnId, delta }),
  event(AgentRunEventType.SEGMENT_END, { id, turn_id: turnId }),
];
const output = (turnId: string): AgentRunEvent[] => [
  event(AgentRunEventType.SEGMENT_START, { id: `${turnId}-s`, turn_id: turnId, segment_type: "text" }),
  event(AgentRunEventType.SEGMENT_CONTENT, { id: `${turnId}-s`, turn_id: turnId, delta: "Done." }),
  event(AgentRunEventType.SEGMENT_END, { id: `${turnId}-s`, turn_id: turnId }),
  event(AgentRunEventType.TURN_COMPLETED, { turnId, turn_id: turnId }),
];

/** How a runtime's turn start meets its dispatch (design-spec.md C-3 "Per-runtime walks"). */
type Timing = Readonly<{ name: string; turnIdInResult: boolean; startsBeforeResult: boolean }>;
const TIMINGS: readonly Timing[] = [
  { name: "the turn starts during the dispatch, whose result names no turn (native, Claude, Antigravity)", turnIdInResult: false, startsBeforeResult: true },
  { name: "the turn starts before the dispatch result, which names it (Codex)", turnIdInResult: true, startsBeforeResult: true },
  { name: "the dispatch result names the turn before it starts (Codex)", turnIdInResult: true, startsBeforeResult: false },
];

/** A port holding one pending notice, which the run's `from`-th input (from 1) takes. */
const prefacePort = (from = 1): AgentRunInputPreface => {
  let pending: AgentRunPreface | null = { id: "preface-1", text: NOTICE, presentation: { senderId: NOTICE_SENDER, content: NOTICE } };
  let takes = 0;
  return {
    takePreface: vi.fn(async () => {
      takes += 1;
      if (takes < from) return null;
      const taken = pending; pending = null; return taken;
    }),
    prefaceDelivered: vi.fn(),
    prefaceReturned: vi.fn((_run: AgentRun, preface: AgentRunPreface) => { pending = preface; }),
  };
};

const createHarness = (input: Readonly<{ timing: Timing; preface?: boolean; prefaceFrom?: number; append?: boolean }>) => {
  const context = new AgentRunContext({ runId: RUN, runtimeContext: null, config: new AgentRunConfig({ runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    agentDefinitionId: "agent-def", llmModelIdentifier: "m", autoExecuteTools: false, workspaceId: null, llmConfig: null }) });
  let snapshot: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } };
  let listener: ((events: readonly AgentRunEvent[]) => void | Promise<void>) | null = null;
  let turns = 0;
  const startsAfterResult: string[] = [];
  const dispatchUserInput = vi.fn(async (dispatch: AgentRunBackendInputDispatch) => {
    if (dispatch.kind === "append_to_active_turn") return { forwarded: true, turnId: dispatch.turnId };
    turns += 1;
    const turnId = `turn-${turns}`;
    if (input.timing.startsBeforeResult) await listener?.([started(turnId)]);
    else startsAfterResult.push(turnId);
    return { forwarded: true, turnId: input.timing.turnIdInResult ? turnId : null };
  });
  const backend = {
    runId: RUN, runtimeKind: context.config.runtimeKind,
    compactionRecovery: { kind: "unsupported" } as const, backgroundTaskInspection: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: input.append ? "supported" : "unsupported" },
    getContext: () => context, getPlatformAgentRunId: () => "platform-run", isActive: () => true,
    getLifecycleSnapshot: () => snapshot,
    subscribeToSourceEventBatches: (next: typeof listener) => { listener = next; return () => { listener = null; }; },
    dispatchUserInput,
    approveToolInvocation: vi.fn(async () => ({ accepted: true })),
    interrupt: vi.fn(async () => ({ accepted: true })),
    terminate: vi.fn(async () => ({ accepted: true })),
  };
  const run = new AgentRun({ executionProfileKind: "general", providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch },
    context, backend: backend as never, inputPreface: input.preface ? prefacePort(input.prefaceFrom) : null });
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((value) => { published.push(value); });
  const emit = async (events: AgentRunEvent[]) => { await listener?.(events); };
  return {
    run, published, dispatchUserInput, emit,
    setSnapshot: (value: AgentRuntimeLifecycleSnapshot) => { snapshot = value; },
    /** Posts the input as its kind is posted; the runtime then starts its turn, as `timing` says, and answers it. */
    async enter(kind: InputKind): Promise<string> {
      const before = dispatchUserInput.mock.calls.length;
      await kind.post(run, kind.message());
      await vi.waitFor(() => expect(dispatchUserInput.mock.calls.length).toBe(before + 1));
      const turnId = `turn-${turns}`;
      if (startsAfterResult.length) {
        await vi.waitFor(() => expect(run.getInputStateSnapshot().entries.find((entry) => entry.turn_id === turnId)).toBeTruthy());
        await emit([started(startsAfterResult.shift()!)]);
      }
      await emit(output(turnId));
      await vi.waitFor(() => expect(published.some((value) => value.eventType === AgentRunEventType.TURN_COMPLETED
        && value.payload.turn_id === turnId)).toBe(true));
      return turnId;
    },
  };
};

/** The events of one turn as the run published them, from its start through its completion, without status and tray. */
const turnOf = (published: readonly AgentRunEvent[], turnId: string): AgentRunEvent[] => {
  const start = published.findIndex((value) => value.eventType === AgentRunEventType.TURN_STARTED && value.payload.turn_id === turnId);
  const end = published.findIndex((value) => value.eventType === AgentRunEventType.TURN_COMPLETED && value.payload.turn_id === turnId);
  expect(start).toBeGreaterThanOrEqual(0);
  return published.slice(start, end + 1).filter((value) => !NOT_THE_TURN.has(value.eventType));
};

type InputKind = Readonly<{
  name: string;
  message: () => AgentInputUserMessage;
  post: (run: AgentRun, message: AgentInputUserMessage) => Promise<unknown>;
  /** The rows the input publishes in its turn, each a type and the payload fields it must carry. */
  rows: (turnId: string) => ReadonlyArray<readonly [AgentRunEventType, Record<string, unknown>]>;
}>;

const postInput = (run: AgentRun, message: AgentInputUserMessage) => run.postUserMessage(message);
const agentRow = (turnId: string, fields: Record<string, unknown>) =>
  [AgentRunEventType.INTER_AGENT_MESSAGE, { turn_id: turnId, content: TEXT, ...fields }] as const;

const teamIdentity = (address: string, agentRunId: string) => ({ rootTeamRunId: "team-root", memberAddress: assertAgentTeamAddress(address), agentRunId });
const unitRoot = { rootSubjectKind: "agent" as const, rootRunId: "org-agent-unit-root" };

/** The C-3 table's input kinds, each built by the node's own builder. */
const KINDS: readonly InputKind[] = [
  {
    name: "a person's message",
    message: () => new AgentInputUserMessage("Check the build.", SenderType.USER, null, { message_id: "person-1", dedupe_key: "input:person-1" }),
    post: postInput,
    rows: (turnId) => [[AgentRunEventType.USER_MESSAGE, { turn_id: turnId, message_id: "person-1", content: "Check the build." }]],
  },
  {
    name: "a notice-only input (the restart notice)",
    message: () => buildRestartNotice({ agentRunId: RUN, resumedDelegated: [],
      facts: { restartedAt: "2026-12-01T09:00:00.000Z", interruptedTurn: false } as never }),
    post: (run, message) => run.postUserMessage(message, { onlyAsFirstInput: true }),
    rows: (turnId) => [[AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { turn_id: turnId,
      message_id: `restart-resume:2026-12-01T09:00:00.000Z:${RUN}` }]],
  },
  {
    name: "an input presented as a notice (a delegation's work packet)",
    message: () => new AgentInputUserMessage("Task packet: review the report.", SenderType.SYSTEM, null, {
      message_id: "packet-1", ...presentAsNoticeMetadata({ senderId: "system.task_delegation" }) }),
    post: (run, message) => postAsNotice((value, options) => run.postUserMessage(value, options), message),
    rows: (turnId) => [[AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { turn_id: turnId, message_id: "packet-1",
      sender_id: "system.task_delegation", content: "Task packet: review the report." }]],
  },
  {
    name: "an agent's message delivered directly (the router)",
    message: () => buildDirectAgentRunInputMessage({ sender: buildAgentRunMessageSenderContext({ senderRunId: "sender-run",
      senderName: "Reviewer", runtimeKind: "claude_agent_sdk" }), targetAgentRunId: RUN, content: TEXT, messageType: "handoff",
      referenceFiles: ["/tmp/report.md"], messageId: "direct-1" }),
    post: postInput,
    rows: (turnId) => [agentRow(turnId, { message_id: "direct-1", sender_agent_id: "sender-run", sender_agent_name: "Reviewer",
      message_type: "handoff", reference_files: ["/tmp/report.md"] })],
  },
  {
    name: "an agent's message in a Team",
    message: () => buildInterAgentDeliveryInputMessage({
      rootTeamRunId: "team-root", senderIdentity: teamIdentity("/Classroom/StudentTwo", "sender-run"),
      receiverIdentity: teamIdentity("/Classroom/StudentOne", RUN), recipientAddress: assertAgentTeamAddress("/Classroom/StudentOne"),
      sender: { participant: { kind: "agent", identity: teamIdentity("/Classroom/StudentTwo", "sender-run"), displayName: "Student Two" } },
      recipient: { participant: { kind: "agent", identity: teamIdentity("/Classroom/StudentOne", RUN), displayName: "Student One" } },
      content: TEXT, messageType: "agent_message", referenceFiles: [],
    } as never),
    post: postInput,
    rows: (turnId) => [agentRow(turnId, { sender_agent_id: "sender-run", sender_agent_name: "Student Two" })],
  },
  {
    name: "an agent's message in a standalone root or an Org's agent unit (the root's communication)",
    message: () => buildRootCommunicationInputMessage({
      delivery: { senderIdentity: { root: unitRoot, memberAddress: "/Writer", agentRunId: "sender-run" }, senderDisplayName: "Writer",
        senderAddress: "/Writer", receiverIdentity: { root: unitRoot, memberAddress: "/Editor", agentRunId: RUN },
        receiverDisplayName: "Editor", content: TEXT },
      message: { messageId: "root-message-1", senderAgentRunId: "sender-run", receiverAgentRunId: RUN, content: TEXT,
        messageType: "agent_message", referenceFiles: [], createdAt: "2026-12-01T09:00:00.000Z" },
    } as never),
    post: postInput,
    rows: (turnId) => [agentRow(turnId, { sender_agent_id: "sender-run", sender_agent_name: "Writer" })],
  },
  {
    name: "an agent's message from a run on another node",
    message: () => buildRemoteCommunicationInputMessage({ root: unitRoot, senderNodeName: "node-b",
      receiverIdentity: { root: unitRoot, memberAddress: "/Editor", agentRunId: RUN } as never,
      message: { messageId: "remote-message-1", senderAgentRunId: "remote-sender-run", receiverAgentRunId: RUN, content: TEXT,
        messageType: "agent_message", referenceFiles: [], createdAt: "2026-12-01T09:00:00.000Z" } }),
    post: postInput,
    rows: (turnId) => [agentRow(turnId, { sender_agent_id: "remote-sender-run" })],
  },
];

/** The kinds that can carry a platform preface: every kind that is not itself only a notice. */
const PREFACED = KINDS.filter((kind) => !kind.name.startsWith("a notice-only"));

const expectTurn = (published: readonly AgentRunEvent[], turnId: string, rows: ReadonlyArray<readonly [AgentRunEventType, Record<string, unknown>]>) => {
  const turn = turnOf(published, turnId);
  expect(turn.map((value) => value.eventType)).toEqual([AgentRunEventType.TURN_STARTED, ...rows.map(([type]) => type),
    AgentRunEventType.SEGMENT_START, AgentRunEventType.SEGMENT_CONTENT, AgentRunEventType.SEGMENT_END, AgentRunEventType.TURN_COMPLETED]);
  rows.forEach(([, fields], index) => expect(turn[1 + index]!.payload).toMatchObject(fields));
  // Exactly the input's rows: none before its turn, none twice, none later.
  expect(published.filter((value) => ROW_TYPES.has(value.eventType)).map((value) => value.eventType)).toEqual(rows.map(([type]) => type));
  // What the runtime read stays off the row's frame; the run event carries it for the recorder only.
  for (const value of turn) if (value.eventType === AgentRunEventType.INTER_AGENT_MESSAGE) expect(value.payload.recorded_content).toContain(TEXT);
};

describe("Step 1 order gate: an input's row in its turn (autobyteus-688 C-3)", () => {
  for (const timing of TIMINGS) {
    describe(timing.name, () => {
      it.each(KINDS.map((kind) => [kind.name, kind] as const))("%s: turn start, its row, the turn's output; one row", async (_name, kind) => {
        const harness = createHarness({ timing });
        const turnId = await harness.enter(kind);
        expectTurn(harness.published, turnId, kind.rows(turnId));
      });

      it.each(PREFACED.map((kind) => [kind.name, kind] as const))("%s with a platform preface: its row, then the preface", async (_name, kind) => {
        const harness = createHarness({ timing, preface: true });
        const turnId = await harness.enter(kind);
        // The runtime read the notice and the input as one message; the row is the input as admitted.
        expect((harness.dispatchUserInput.mock.calls[0]![0] as AgentRunBackendInputDispatch).message.content).toContain(NOTICE);
        expectTurn(harness.published, turnId, [...kind.rows(turnId),
          [AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { turn_id: turnId, message_id: "preface-1", sender_id: NOTICE_SENDER, content: NOTICE }]]);
      });
    });
  }

  it.each([KINDS[0]!, KINDS[4]!].map((kind) => [kind.name, kind] as const))(
    "%s appended to the running turn: its row at its forward, with the running turn's id, then its preface", async (_name, kind) => {
      const harness = createHarness({ timing: TIMINGS[1]!, append: true, preface: true, prefaceFrom: 2 });
      await harness.run.postUserMessage(new AgentInputUserMessage("Start.", SenderType.USER, null, { message_id: "first" }));
      await vi.waitFor(() => expect(harness.dispatchUserInput).toHaveBeenCalledOnce());
      await vi.waitFor(() => expect(harness.published.some((value) => value.eventType === AgentRunEventType.USER_MESSAGE)).toBe(true));
      harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-1" } });
      await kind.post(harness.run, kind.message());
      await vi.waitFor(() => expect(harness.dispatchUserInput).toHaveBeenCalledTimes(2));
      expect((harness.dispatchUserInput.mock.calls[1]![0] as AgentRunBackendInputDispatch).kind).toBe("append_to_active_turn");
      // The running turn's later output comes after the appended input's forward.
      const rowsAtForward = 1 + kind.rows("turn-1").length + 1;
      await vi.waitFor(() => expect(harness.published.filter((value) => ROW_TYPES.has(value.eventType))).toHaveLength(rowsAtForward), { timeout: 2000 })
        .catch(() => { throw new Error(`no appended row; published: ${harness.published.map((value) => value.eventType).join(", ")}`); });
      await harness.emit(output("turn-1"));
      await vi.waitFor(() => expect(harness.published.some((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toBe(true));
      const turn = turnOf(harness.published, "turn-1");
      const appended = [...kind.rows("turn-1"), [AgentRunEventType.SYSTEM_TASK_NOTIFICATION,
        { turn_id: "turn-1", message_id: "preface-1", content: NOTICE }] as const];
      expect(turn.map((value) => value.eventType)).toEqual([AgentRunEventType.TURN_STARTED, AgentRunEventType.USER_MESSAGE,
        ...appended.map(([type]) => type), AgentRunEventType.SEGMENT_START, AgentRunEventType.SEGMENT_CONTENT, AgentRunEventType.SEGMENT_END,
        AgentRunEventType.TURN_COMPLETED]);
      appended.forEach(([, fields], index) => expect(turn[2 + index]!.payload).toMatchObject(fields));
    });

  it("an input whose dispatch is not forwarded enters no turn and publishes no row", async () => {
    const harness = createHarness({ timing: TIMINGS[0]! });
    harness.dispatchUserInput.mockResolvedValueOnce({ forwarded: false, turnId: null, code: "RUNTIME_REJECTED", message: "rejected" } as never);
    await harness.run.postUserMessage(new AgentInputUserMessage("Check the build.", SenderType.USER, null, { message_id: "person-1" }))
      .catch(() => undefined);
    await vi.waitFor(() => expect(harness.dispatchUserInput).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(harness.run.getInputStateSnapshot().entries).toEqual([]));
    expect(harness.published.filter((value) => ROW_TYPES.has(value.eventType))).toEqual([]);
  });
});

/**
 * autobyteus-695 carried into C-3's row step: a turn the runtime started on its own (`origin: "provider"`) is no message's
 * turn. It gets no input row; the waiting message's row comes with the turn the message starts, or, when the runtime
 * joins the message to its own open turn, at the message's forward, in that turn (as an appended input's).
 */
describe("a turn the runtime starts on its own is no input's turn (autobyteus-695)", () => {
  const person = () => new AgentInputUserMessage("Check the build.", SenderType.USER, null, { message_id: "person-1", dedupe_key: "input:person-1" });
  const rows = (events: readonly AgentRunEvent[]) => events.filter((value) => ROW_TYPES.has(value.eventType));
  const completed = (published: readonly AgentRunEvent[], turnId: string) =>
    published.some((value) => value.eventType === AgentRunEventType.TURN_COMPLETED && value.payload.turn_id === turnId);

  it("a provider turn during the message's dispatch gets no row; the message's own turn shows it, right after its start", async () => {
    const harness = createHarness({ timing: TIMINGS[0]! });
    harness.dispatchUserInput.mockImplementationOnce(async () => {
      await harness.emit([providerStarted("turn-self"), ...output("turn-self")]);
      await harness.emit([started("turn-own")]);
      return { forwarded: true, turnId: null };
    });
    await harness.run.postUserMessage(person());
    await vi.waitFor(() => expect(completed(harness.published, "turn-self")).toBe(true));
    await harness.emit(output("turn-own"));
    await vi.waitFor(() => expect(completed(harness.published, "turn-own")).toBe(true));
    expect(rows(turnOf(harness.published, "turn-self"))).toEqual([]);
    const own = turnOf(harness.published, "turn-own");
    expect(own.slice(0, 2).map((value) => value.eventType)).toEqual([AgentRunEventType.TURN_STARTED, AgentRunEventType.USER_MESSAGE]);
    expect(own[1]!.payload).toMatchObject({ turn_id: "turn-own", message_id: "person-1" });
    expect(harness.published.filter((value) => value.eventType === AgentRunEventType.USER_MESSAGE)).toHaveLength(1);
  });

  it("a message the runtime joins to the turn it started itself shows its row at its forward, in that turn, after that turn's earlier output", async () => {
    const harness = createHarness({ timing: TIMINGS[0]! });
    harness.dispatchUserInput.mockImplementationOnce(async () => {
      await harness.emit([providerStarted("turn-self"), ...segment("turn-self", "self-1", "Monitoring the build.")]);
      return { forwarded: true, turnId: "turn-self" };
    });
    await harness.run.postUserMessage(person());
    await vi.waitFor(() => expect(harness.published.some((value) => value.eventType === AgentRunEventType.USER_MESSAGE)).toBe(true));
    await harness.emit([...segment("turn-self", "self-2", "The build passed."),
      event(AgentRunEventType.TURN_COMPLETED, { turnId: "turn-self", turn_id: "turn-self" })]);
    await vi.waitFor(() => expect(completed(harness.published, "turn-self")).toBe(true));
    const turn = turnOf(harness.published, "turn-self").map((value) => value.eventType === AgentRunEventType.SEGMENT_START
      ? `start:${String(value.payload.id)}` : value.eventType);
    expect(turn.indexOf(AgentRunEventType.USER_MESSAGE)).toBeGreaterThan(turn.indexOf("start:self-1"));
    expect(turn.indexOf(AgentRunEventType.USER_MESSAGE)).toBeLessThan(turn.indexOf("start:self-2"));
    const published = harness.published.filter((value) => value.eventType === AgentRunEventType.USER_MESSAGE);
    expect(published).toHaveLength(1);
    expect(published[0]!.payload).toMatchObject({ turn_id: "turn-self", message_id: "person-1" });
  });
});
