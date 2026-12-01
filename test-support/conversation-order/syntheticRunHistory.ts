import { AgentInputUserMessage } from '../../autobyteus-ts/dist/agent/message/agent-input-user-message.js';
import { SenderType } from '../../autobyteus-ts/dist/agent/sender-type.js';
import { AgentRunEventType, type AgentRunEvent } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event';
import {
  RUNTIME_HANDOVER_NOTICE_SENDER_ID,
  SKILL_UPDATE_NOTICE_SENDER_ID,
  TEAM_CHANGE_NOTICE_SENDER_ID,
} from '../../autobyteus-server-ts/src/agent-execution/domain/system-task-notification-senders';
import { buildDirectAgentRunInputMessage, buildDirectAgentRunInterAgentEvent } from '../../autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders';
import { buildAgentRunMessageSenderContext } from '../../autobyteus-server-ts/src/agent-communication/domain/agent-run-message-sender';
import { RuntimeKind } from '../../autobyteus-server-ts/src/runtime-management/runtime-kind-enum';
import { runtimeSwitchMarkerTraceId } from '../../autobyteus-server-ts/src/agent-execution/domain/runtime-switch';

/**
 * autobyteus-688 A-1: one synthetic run history, written once and read by every entry point. Invented content only.
 *
 * A history is the run's timeline as its `AgentRun` delivers it, step by step, each at its node time:
 * - `event`: a run event, after the default pipeline (segments, tools, turns, statuses, notices, compaction);
 * - `input`: an input's `forwarded` fact (the recorder writes its user trace from it) together with the run's input
 *   state at that moment (the live view's user row comes from it: no stream event carries a user message);
 * - `switch`: a runtime switch, written into the run's file at the switch's activation (`RuntimeSwitchRecorder`).
 */
export type HistoryStep =
  | Readonly<{ kind: 'event'; at: number; event: AgentRunEvent }>
  | Readonly<{ kind: 'input'; at: number; turnId: string; message: AgentInputUserMessage; sequence: number }>
  | Readonly<{ kind: 'switch'; at: number; key: string; markerText: string; markerTraceId: string }>;

export type SyntheticHistory = Readonly<{
  name: string;
  runId: string;
  steps: readonly HistoryStep[];
  /** Step indexes at which a view is opened: a turn boundary and the middle of a turn. */
  cuts: Readonly<{ boundary: number; midTurn: number }>;
}>;

const START = Date.UTC(2026, 10, 30, 18, 0, 0);

/** Builds one run's steps with a clock that moves 40 ms a step (and more between turns). */
class HistoryBuilder {
  private readonly steps: HistoryStep[] = [];
  private clock = START;
  private inputs = 0;
  private turns = 0;
  private segments = 0;
  readonly turnBoundaries: number[] = [];
  readonly midTurns: number[] = [];

  constructor(readonly runId: string) {}

  private tick(ms = 40): number { this.clock += ms; return this.clock; }

  event(eventType: AgentRunEventType, payload: Record<string, unknown>): this {
    const at = this.tick();
    this.steps.push({ kind: 'event', at, event: { eventType, runId: this.runId, payload, statusHint: null, occurredAt: at } });
    return this;
  }

  private status(status: string): this {
    return this.event(AgentRunEventType.AGENT_STATUS, { status, agent_id: this.runId });
  }

  private inputState(entries: readonly Record<string, unknown>[]): this {
    return this.event(AgentRunEventType.AGENT_INPUT_STATE, { run_instance_id: `${this.runId}-instance`, revision: ++this.inputRevision,
      entries, recoverableBlock: null });
  }

  private inputRevision = 0;

  /** The run's runtime switch: the marker the next agent reads first (the founder's hand-over shape). */
  runtimeSwitch(markerText: string): this {
    const key = `${this.runId}:switch:${this.turns}`;
    this.steps.push({ kind: 'switch', at: this.tick(1_000), key, markerText, markerTraceId: runtimeSwitchMarkerTraceId(key) });
    this.pendingHandover = markerText;
    return this;
  }

  /** The switch's notice rides on the next input as its preface (RuntimeHandoverNoticeService: the marker's text). */
  private pendingHandover: string | null = null;

  takeHandover(): Readonly<{ senderId: string; content: string }> | undefined {
    const content = this.pendingHandover;
    this.pendingHandover = null;
    return content ? { senderId: RUNTIME_HANDOVER_NOTICE_SENDER_ID, content } : undefined;
  }

  /**
   * One turn: the input (forwarded into a new turn), an optional platform notice published with it (a preface), then the
   * agent's output in order: `tools` calls (each started and succeeded) and `texts`, as `parts` lists them.
   */
  turn(input: Readonly<{
    text: string;
    sender?: Readonly<{ runId: string; name: string }>;
    /** A platform notice the input carries (`combinePreface`), published as the run's notice once forwarded. */
    preface?: Readonly<{ senderId: string; content: string }>;
    parts: readonly (Readonly<{ tool: string; command: string; result: string }> | Readonly<{ text: string }>)[];
  }>): this {
    const turnId = `turn-${++this.turns}`;
    this.tick(60_000);
    this.turnBoundaries.push(this.steps.length);
    const messageId = `message-${++this.inputs}`;
    const sequence = this.inputs;
    // An agent's message, as the router delivers it between runs (`send_message_to`): its input and its event.
    const delivery = input.sender ? { targetAgentRunId: this.runId, content: input.text, messageId, messageType: 'agent_message',
      sender: buildAgentRunMessageSenderContext({ senderRunId: input.sender.runId, senderName: input.sender.name,
        runtimeKind: RuntimeKind.CODEX_APP_SERVER, memberExecutionContext: null }) } : null;
    const message = delivery
      ? buildDirectAgentRunInputMessage(delivery)
      : new AgentInputUserMessage(input.text, SenderType.USER, null, { message_id: messageId, dedupe_key: `input:${messageId}` });
    const acceptedAt = this.tick();
    // Queued, then forwarded into its turn: the live user row (input state) and the stored user trace (forwarded fact).
    this.steps.push({ kind: 'event', at: acceptedAt, event: { eventType: AgentRunEventType.AGENT_INPUT_STATE, runId: this.runId,
      statusHint: null, occurredAt: acceptedAt, payload: { run_instance_id: `${this.runId}-instance`, revision: ++this.inputRevision,
        entries: [this.entry(sequence, message, null, 'queued', acceptedAt)], recoverableBlock: null } } });
    if (delivery) {
      // The router posts the input and publishes the delivery's event (global-agent-run-message-router.ts).
      const event = buildDirectAgentRunInterAgentEvent({ ...delivery, createdAt: new Date(this.tick()).toISOString() });
      this.steps.push({ kind: 'event', at: this.clock, event: { ...event, occurredAt: this.clock } });
    }
    this.steps.push({ kind: 'input', at: this.tick(), turnId, message, sequence });
    this.event(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId });
    this.inputState([this.entry(sequence, message, turnId, 'forwarded', acceptedAt)]);
    this.status('running');
    if (input.preface) {
      // AgentRunInputPrefaceDispatch.settle: the notice is published after the input was forwarded into its turn.
      this.event(AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { sender_id: input.preface.senderId, content: input.preface.content,
        message_id: `notice-${messageId}`, turn_id: turnId });
    }
    input.parts.forEach((part, index) => {
      if ('tool' in part) {
        const invocationId = `${turnId}-call-${index + 1}`;
        this.event(AgentRunEventType.TOOL_EXECUTION_STARTED, { turnId, turn_id: turnId, invocation_id: invocationId,
          tool_name: part.tool, arguments: { command: part.command } });
        if (index === Math.floor(input.parts.length / 2)) this.midTurns.push(this.steps.length);
        this.event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, { turnId, turn_id: turnId, invocation_id: invocationId,
          tool_name: part.tool, result: part.result });
        return;
      }
      const id = `${turnId}-segment-${++this.segments}`;
      this.event(AgentRunEventType.SEGMENT_START, { id, turn_id: turnId, segment_type: 'text' });
      this.event(AgentRunEventType.SEGMENT_CONTENT, { id, turn_id: turnId, segment_type: 'text', delta: part.text });
      if (index === Math.floor(input.parts.length / 2)) this.midTurns.push(this.steps.length);
      this.event(AgentRunEventType.SEGMENT_END, { id, turn_id: turnId });
    });
    this.event(AgentRunEventType.TURN_COMPLETED, { turnId, turn_id: turnId });
    this.inputState([]);
    this.status('idle');
    return this;
  }

  /** A notice the platform publishes on its own, outside any input (it opens no turn: the run's active turn holds it). */
  notice(content: string): this {
    return this.event(AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { sender_id: TEAM_CHANGE_NOTICE_SENDER_ID, content,
      message_id: `notice-standalone-${this.steps.length}`, turn_id: `turn-${this.turns}` });
  }

  /** A provider-owned compaction boundary reported in the run's last turn (Claude's compact boundary shape). */
  compaction(): this {
    const turnId = `turn-${this.turns}`;
    return this.event(AgentRunEventType.COMPACTION_STATUS, { kind: 'provider_compaction_boundary', semantic_compaction: false,
      rotation_eligible: false, turn_id: turnId, runtime_kind: 'claude_agent_sdk', provider: 'claude',
      source_surface: 'claude.compact_boundary', boundary_key: `claude:session-1:claude.compact_boundary:${turnId}`,
      provider_session_id: 'session-1', provider_event_id: `boundary-${turnId}`, status: 'compacted', trigger: 'auto', pre_tokens: 128_000 });
  }

  private entry(sequence: number, message: AgentInputUserMessage, turnId: string | null, state: string, acceptedAt: number) {
    return { sequence, message_id: message.metadata.message_id, dedupe_key: (message.metadata.dedupe_key as string | undefined) ?? null,
      turn_id: turnId, state, content: message.content, sender_type: message.senderType === SenderType.AGENT ? 'agent' : 'user',
      file_attachments: [], accepted_at: new Date(acceptedAt).toISOString() };
  }

  build(name: string, cuts: SyntheticHistory['cuts']): SyntheticHistory {
    return Object.freeze({ name, runId: this.runId, steps: Object.freeze([...this.steps]), cuts });
  }
}

const read = (i: number) => ({ tool: 'run_bash', command: `sed -n '${i * 1000 + 1},${(i + 1) * 1000}p' /workspace/journal.md`,
  result: `journal lines ${i * 1000 + 1}-${(i + 1) * 1000}` });
const call = (turn: number, i: number) => ({ tool: 'run_bash', command: `make step-${turn}-${i}`, result: `step ${turn}-${i} done` });
const ordinaryTurn = (b: HistoryBuilder, n: number) => b.turn({ text: `Round ${n}: continue the release notes.`, parts: [
  { text: `Looking at round ${n}.` }, call(n, 1), call(n, 2), { text: `Round ${n} is done.` },
] });

/** H-long: ordinary turns over more than three stored windows (100 events each). */
export const hLong = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-long');
  for (let n = 1; n <= 45; n += 1) ordinaryTurn(b, n);
  return b.build('H-long', { boundary: b.turnBoundaries[40]!, midTurn: b.midTurns[40]! });
};

/**
 * H-handover, the founder's shape: a runtime switch, then one turn that reads the work journal in eleven `run_bash`
 * calls and summarizes it, then later turns, enough that the stored window no longer holds the reading turn.
 */
export const hHandover = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-handover');
  ordinaryTurn(b, 1);
  b.runtimeSwitch('[Runtime switch] This run now continues on Codex (gpt-5.5). Read your work journal first.');
  b.turn({ text: 'Continue from your work journal.', preface: b.takeHandover(), parts: [
    ...Array.from({ length: 11 }, (_, i) => read(i)), { text: 'I have read the journal. Next: round 1 of the review.' },
  ] });
  // Each ordinary turn stores 7 events (its message, two texts, two calls and their results): 20 of them push the reading
  // turn out of the 100-event stored window, as in the founder's run.
  for (let n = 2; n <= 21; n += 1) ordinaryTurn(b, n);
  b.turn({ text: 'Wrap up round 1.', parts: [call(99, 1), { text: 'Summary. You are not needed until round 2.' }] });
  return b.build('H-handover', { boundary: b.turnBoundaries.at(-1)!, midTurn: b.midTurns[1]! });
};

/** H-toolheavy: one turn of 120 tool calls, more than a stored window. */
export const hToolHeavy = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-toolheavy');
  ordinaryTurn(b, 1);
  b.turn({ text: 'Check every package.', parts: [
    ...Array.from({ length: 120 }, (_, i) => call(2, i + 1)), { text: 'All 120 packages are checked.' },
  ] });
  ordinaryTurn(b, 3);
  return b.build('H-toolheavy', { boundary: b.turnBoundaries[2]!, midTurn: b.midTurns[1]! });
};

/** H-mixed: a preface notice with its input, a standalone notice, an inter-agent message and a compaction. */
export const hMixed = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-mixed');
  ordinaryTurn(b, 1);
  b.turn({ text: 'You mean the new release script?',
    preface: { senderId: SKILL_UPDATE_NOTICE_SENDER_ID, content: '[Platform notice] The skill "release" was updated.' },
    parts: [{ text: 'Yes, the new one.' }] });
  b.notice('[Platform notice] The Team changed: a reviewer joined.');
  b.turn({ text: 'Please review section 2.', sender: { runId: 'run-reviewer', name: 'Reviewer' },
    parts: [call(3, 1), { text: 'Section 2 reviewed.' }] });
  b.compaction();
  ordinaryTurn(b, 4);
  return b.build('H-mixed', { boundary: b.turnBoundaries[3]!, midTurn: b.midTurns[2]! });
};

export const HISTORIES = { hLong, hHandover, hToolHeavy, hMixed } as const;
