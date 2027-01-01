import { AgentInputUserMessage } from '../../autobyteus-ts/dist/agent/message/agent-input-user-message.js';
import { SenderType } from '../../autobyteus-ts/dist/agent/sender-type.js';
import { AgentRunEventType, type AgentRunEvent } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event';
import {
  RUNTIME_HANDOVER_NOTICE_SENDER_ID,
  SKILL_UPDATE_NOTICE_SENDER_ID,
  TOOL_LIST_UPDATE_NOTICE_SENDER_ID,
  TEAM_CHANGE_NOTICE_SENDER_ID,
} from '../../autobyteus-server-ts/src/agent-execution/domain/system-task-notification-senders';
import { buildDirectAgentRunInputMessage } from '../../autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders';
import { inputRowEvents } from '../../autobyteus-server-ts/src/agent-execution/input/agent-run-input-rows';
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
  /** `text`: what a view shows for the input, the person's text or the agent's message without its delivery header. */
  | Readonly<{ kind: 'input'; at: number; turnId: string; message: AgentInputUserMessage; text: string; sequence: number }>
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
export class HistoryBuilder {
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

  /** The next input, queued while a turn's output streams (CR-688-05): its entry stays in the run's input state. */
  private queuedNext: Readonly<{ text: string; entry: Record<string, unknown> }> | null = null;

  /** The run's runtime switch: the marker the next agent reads first (the founder's hand-over shape). */
  runtimeSwitch(markerText: string): this {
    const key = `${this.runId}:switch:${this.turns}`;
    this.steps.push({ kind: 'switch', at: this.tick(1_000), key, markerText, markerTraceId: runtimeSwitchMarkerTraceId(key) });
    this.pendingHandover = markerText;
    return this;
  }

  /** The switch's notice rides on the next input as its preface (RuntimeHandoverNoticeService: the marker's text). */
  private pendingHandover: string | null = null;

  takeHandover(): readonly Readonly<{ senderId: string; content: string }>[] {
    const content = this.pendingHandover;
    this.pendingHandover = null;
    return content ? [{ senderId: RUNTIME_HANDOVER_NOTICE_SENDER_ID, content }] : [];
  }

  /**
   * One turn: the input (forwarded into a new turn), the platform notices it carried, then the
   * agent's output in order: `tools` calls (each started and succeeded) and `texts`, as `parts` lists them.
   */
  turn(input: Readonly<{
    text: string;
    sender?: Readonly<{ runId: string; name: string }>;
    notices?: readonly Readonly<{ senderId: string; content: string }>[];
    /** The turn ends in a failure with this message (autobyteus-83) instead of completing. */
    fails?: string;
    /** `queue`: the person sends the next input here, while this turn runs; it waits in the input state for its turn. */
    parts: readonly (Readonly<{ tool: string; command: string; result: string }> | Readonly<{ text: string }> | Readonly<{ queue: string }>
      /** A provider compaction inside the turn: its COMPACTION_STATUS payloads, as the runtime's own code builds them. */
      | Readonly<{ compact: (turnId: string) => readonly Record<string, unknown>[] }>)[];
  }>): this {
    const queued = this.queuedNext?.text === input.text ? this.queuedNext : null;
    this.queuedNext = null;
    const turnId = `turn-${++this.turns}`;
    this.tick(60_000);
    this.turnBoundaries.push(this.steps.length);
    const messageId = `message-${++this.inputs}`;
    const sequence = this.inputs;
    // An agent's message, as the router delivers it between runs (`send_message_to`): its input only (DEC-012).
    const delivery = input.sender ? { targetAgentRunId: this.runId, content: input.text, messageId, messageType: 'agent_message',
      sender: buildAgentRunMessageSenderContext({ senderRunId: input.sender.runId, senderName: input.sender.name,
        runtimeKind: RuntimeKind.CODEX_APP_SERVER, memberExecutionContext: null }) } : null;
    const message = delivery
      ? buildDirectAgentRunInputMessage(delivery)
      : new AgentInputUserMessage(input.text, SenderType.USER, null, { message_id: messageId, dedupe_key: `input:${messageId}` });
    // Queued (the pending tray), then forwarded into its turn: its row is the run's row event right after the turn's start.
    // An input queued during the turn before was admitted then, and is in the input state already.
    const acceptedAt = queued ? Date.parse(String(queued.entry.accepted_at)) : this.tick();
    if (!queued) this.steps.push({ kind: 'event', at: acceptedAt, event: { eventType: AgentRunEventType.AGENT_INPUT_STATE, runId: this.runId,
      statusHint: null, occurredAt: acceptedAt, payload: { run_instance_id: `${this.runId}-instance`, revision: ++this.inputRevision,
        entries: [this.entry(sequence, message, null, 'queued', acceptedAt)], recoverableBlock: null } } });
    this.steps.push({ kind: 'input', at: this.tick(), turnId, message, text: input.text, sequence });
    this.event(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId });
    this.status('running');
    // The run's row step: the input, then its notices, before any output.
    const prefaces = (input.notices ?? []).map((presentation, index) => ({
      id: `notice-${messageId}-${index}`, text: presentation.content, presentation,
    }));
    for (const row of inputRowEvents(this.runId, { message, turnId, prefaces })) this.event(row.eventType, row.payload);
    const forwarded = this.entry(sequence, message, turnId, 'forwarded', acceptedAt);
    this.inputState([forwarded]);
    input.parts.forEach((part, index) => {
      if ('queue' in part) {
        const id = `message-${this.inputs + 1}`;
        const entry = { sequence: this.inputs + 1, message_id: id, dedupe_key: `input:${id}`, turn_id: null, state: 'queued',
          content: part.queue, sender_type: 'user', file_attachments: [], accepted_at: new Date(this.tick()).toISOString() };
        this.queuedNext = { text: part.queue, entry };
        this.inputState([forwarded, entry]);
        return;
      }
      if ('compact' in part) {
        for (const payload of part.compact(turnId)) this.event(AgentRunEventType.COMPACTION_STATUS, { ...payload });
        return;
      }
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
    if (input.fails) return this.failTurn(input.fails);
    this.event(AgentRunEventType.TURN_COMPLETED, { turnId, turn_id: turnId });
    this.inputState(this.queuedNext ? [this.queuedNext.entry] : []);
    this.status('idle');
    return this;
  }

  /**
   * The run's last turn failed (autobyteus-83): the lifecycle's one `TURN_FAILED`, then the error that ends the turn, as
   * Claude's usage limit reaches the run. The turn gets no `TURN_COMPLETED`; the run is idle again, its failure open.
   */
  failTurn(message: string): this {
    const turnId = `turn-${this.turns}`;
    this.event(AgentRunEventType.TURN_FAILED, { turn_id: turnId, code: 'CLAUDE_USAGE_LIMIT', message, error_kind: 'usage_limit',
      runtime_kind: 'claude_agent_sdk', llm_model_identifier: 'sonnet' });
    this.event(AgentRunEventType.ERROR, { code: 'CLAUDE_USAGE_LIMIT', message, error_scope: 'turn', error_effect: 'terminal', turn_id: turnId });
    this.inputState(this.queuedNext ? [this.queuedNext.entry] : []);
    return this.status('idle');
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
  b.turn({ text: 'Continue from your work journal.', notices: b.takeHandover(), parts: [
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

/** H-mixed: tool and skill notices with one input, a standalone notice, an inter-agent message and a compaction. */
export const hMixed = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-mixed');
  ordinaryTurn(b, 1);
  b.turn({ text: 'You mean the new release script?',
    notices: [
      { senderId: TOOL_LIST_UPDATE_NOTICE_SENDER_ID, content: '[Platform notice] The release tool is now available.' },
      { senderId: SKILL_UPDATE_NOTICE_SENDER_ID, content: '[Platform notice] The skill "release" was updated.' },
    ],
    parts: [{ text: 'Yes, the new one.' }] });
  b.notice('[Platform notice] The Team changed: a reviewer joined.');
  b.turn({ text: 'Please review section 2.', sender: { runId: 'run-reviewer', name: 'Reviewer' },
    parts: [call(3, 1), { text: 'Section 2 reviewed.' }] });
  b.compaction();
  ordinaryTurn(b, 4);
  return b.build('H-mixed', { boundary: b.turnBoundaries[3]!, midTurn: b.midTurns[2]! });
};

/**
 * H-queued (CR-688-05): the person sends the next input while a turn's output streams. It waits in the pending tray
 * until its own turn; the running turn's output stays one block, and its row comes with its turn.
 */
export const hQueued = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-queued');
  ordinaryTurn(b, 1);
  b.turn({ text: 'Draft the summary.', parts: [
    { text: 'Summary, part one.' }, call(2, 1), { queue: 'Also list the open risks.' }, { text: 'Summary, part two.' }, call(2, 2),
    { text: 'The summary is drafted.' },
  ] });
  b.turn({ text: 'Also list the open risks.', parts: [{ text: 'The open risks are listed.' }] });
  // Opened while the queued input waits: mid-turn (after it was queued), and at its own turn's start.
  return b.build('H-queued', { boundary: b.turnBoundaries[2]!, midTurn: b.midTurns[1]! });
};

/**
 * H-failed (autobyteus-83): a turn that fails part-way (text, a tool call, then the usage limit), the person's next
 * message after it, a second failure whose turn also holds a provider compaction, and a last failure left open. Each failure
 * is one card at its turn, in every way a conversation is opened; no failed turn reads as completed.
 */
export const hFailed = (): SyntheticHistory => {
  const b = new HistoryBuilder('run-failed');
  ordinaryTurn(b, 1);
  b.turn({ text: 'Send the release notes to the pilot customers.', fails: 'You have hit your usage limit. Try again later.',
    parts: [{ text: 'Preparing the mail.' }, call(2, 1)] });
  b.turn({ text: 'Try again with the short version.', parts: [{ text: 'Sending the short version.' }, call(3, 1), { text: 'Sent.' }] });
  b.turn({ text: 'Now the changelog.', fails: 'You have hit your usage limit. Try again later.',
    parts: [{ text: 'Reading the changelog.' }, { compact: (turnId) => [{ kind: 'provider_compaction_boundary', semantic_compaction: false,
      rotation_eligible: false, turn_id: turnId, runtime_kind: 'claude_agent_sdk', provider: 'claude', source_surface: 'claude.compact_boundary',
      boundary_key: `claude:session-1:claude.compact_boundary:${turnId}`, provider_session_id: 'session-1', provider_event_id: `boundary-${turnId}`,
      status: 'compacted', trigger: 'auto', pre_tokens: 128_000 }] },
      { text: 'Writing the summary.' }] });
  b.turn({ text: 'And the migration guide.', fails: 'You have hit your usage limit. Try again later.', parts: [{ text: 'Opening the guide.' }] });
  return b.build('H-failed', { boundary: b.turnBoundaries[3]!, midTurn: b.midTurns[1]! });
};

export const HISTORIES = { hLong, hHandover, hToolHeavy, hMixed, hQueued, hFailed } as const;
