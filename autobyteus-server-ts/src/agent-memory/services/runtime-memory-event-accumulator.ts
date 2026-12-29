import { normalizeAcceptedInputIdentity } from "@autobyteus/agent-presentation-contracts";
import type { AgentRunEvent } from "../../agent-execution/domain/agent-run-event.js";
import { AgentRunEventType } from "../../agent-execution/domain/agent-run-event.js";
import { readTurnFailedPayload } from "../../agent-execution/domain/turn-failure-payload.js";
import type { ExternalRuntimeMemoryWriter } from "../store/external-runtime-memory-writer.js";
import type { ToolTraceLifecycleGroup } from "autobyteus-ts/memory/tool-trace-lifecycle-index.js";
import { partitionRawTraceAttachments } from "autobyteus-ts/memory/models/raw-trace-attachments.js";
import type { ContextFileType } from "autobyteus-ts/agent/message/context-file-type.js";
import { ProviderCompactionBoundaryRecorder } from "./provider-compaction-boundary-recorder.js";
import {
  asRecord,
  asString,
  extractContentDelta,
  extractTimestamp,
  extractTurnId,
} from "./runtime-memory-event-payload.js";
import { RuntimeToolTraceSequencer } from "./runtime-tool-trace-sequencer.js";
import {
  ACCOUNT_CHANGE_NOTICE_SENDER_ID,
  BACKGROUND_TASK_NOTICE_SENDER_ID,
  CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID,
  DELEGATION_NOTICE_SENDER_ID,
  FAILED_TURN_CONTINUE_SENDER_ID,
  GROK_PROVIDER_TURN_NOTICE_SENDER_ID,
  MODEL_ROUTER_REQUEST_SENDER_ID,
  RESTART_RESUME_NOTICE_SENDER_ID,
  RUNTIME_CHANGE_NOTICE_SENDER_ID,
  SKILL_UPDATE_NOTICE_SENDER_ID,
  TASK_DELEGATION_NOTICE_SENDER_ID,
  TEAM_CHANGE_NOTICE_SENDER_ID,
  TOOL_LIST_UPDATE_NOTICE_SENDER_ID,
  USAGE_LIMIT_NOTICE_SENDER_ID,
} from "../../agent-execution/domain/system-task-notification-senders.js";

/** Producers whose system notices are recorded (other producers keep their history behavior). */
const RECORDED_SYSTEM_NOTICE_SENDER_IDS: ReadonlySet<string> = new Set([
  CLAUDE_BACKGROUND_TASK_NOTICE_SENDER_ID,
  GROK_PROVIDER_TURN_NOTICE_SENDER_ID,
  SKILL_UPDATE_NOTICE_SENDER_ID,
  TOOL_LIST_UPDATE_NOTICE_SENDER_ID,
  MODEL_ROUTER_REQUEST_SENDER_ID,
  RESTART_RESUME_NOTICE_SENDER_ID,
  BACKGROUND_TASK_NOTICE_SENDER_ID,
  TEAM_CHANGE_NOTICE_SENDER_ID,
  USAGE_LIMIT_NOTICE_SENDER_ID,
  // autobyteus-83: the notice the user's Continue posts; its row is in the run's history ("Continued after an error").
  FAILED_TURN_CONTINUE_SENDER_ID,
  // autobyteus-677 S-3: a delegation's work packet, recorded as the delegated run's "New task" notice.
  TASK_DELEGATION_NOTICE_SENDER_ID,
  // autobyteus-771: what became of a delegation that waited at the delegation card (started, cancelled).
  DELEGATION_NOTICE_SENDER_ID,
  // autobyteus-959: the notice that continues a run after the account of its runtime changed.
  ACCOUNT_CHANGE_NOTICE_SENDER_ID,
  // autobyteus-98: the notice that continues a run stopped at work for a change of its runtime or model.
  RUNTIME_CHANGE_NOTICE_SENDER_ID,
]);

type SegmentState = {
  id: string;
  type: "text" | "reasoning";
  turnId: string;
  parts: string[];
  sourceEvent: string;
  ts: number | null;
};

export class RuntimeMemoryEventAccumulator {
  private activeTurnId: string | null = null;
  private readonly segments = new Map<string, SegmentState>();
  private readonly providerCompactionBoundaryRecorder: ProviderCompactionBoundaryRecorder;
  private readonly toolTraceSequencer: RuntimeToolTraceSequencer;

  constructor(
    private readonly input: {
      runId: string;
      writer: ExternalRuntimeMemoryWriter;
      toolTraceLifecycleGroups: ReadonlyMap<string, ToolTraceLifecycleGroup>;
    },
  ) {
    this.toolTraceSequencer = new RuntimeToolTraceSequencer({
      writer: input.writer,
      toolTraceLifecycleGroups: input.toolTraceLifecycleGroups,
      flushReasoningBoundary: (turnId, sourceEvent) =>
        this.flushOpenReasoningSegments(turnId, sourceEvent),
    });
    this.providerCompactionBoundaryRecorder = new ProviderCompactionBoundaryRecorder({
      writer: input.writer,
      resolveTurnId: (candidate) => this.requireTurnId(candidate),
    });
  }

  /**
   * autobyteus-688 C-3: an input's user trace, written from its row event (`USER_MESSAGE`, or `INTER_AGENT_MESSAGE` for an
   * agent's input), so the stored order is the order the run published. An input that only is a notice, or is presented
   * as one, publishes no row: it is recorded once, as its notice.
   */
  private recordInputRow(event: AgentRunEvent): void {
    const turnId = asString(event.payload.turn_id);
    if (!turnId) return;
    const agent = event.eventType === AgentRunEventType.INTER_AGENT_MESSAGE;
    const files = Array.isArray(event.payload.context_file_paths) ? event.payload.context_file_paths as Record<string, unknown>[] : [];
    const { media, fileAttachments } = partitionRawTraceAttachments(files.flatMap((file) => typeof file.uri === "string"
      ? [{ uri: file.uri, fileType: file.file_type as ContextFileType, fileName: typeof file.file_name === "string" ? file.file_name : null }] : []));
    this.input.writer.appendRawTrace({
      traceType: "user",
      turnId,
      // An agent's message is stored as the runtime read it (the platform's delivery envelope), which the journal reads.
      content: String((agent ? event.payload.recorded_content : null) ?? event.payload.content ?? ""),
      sourceEvent: event.eventType,
      media,
      fileAttachments,
      senderId: agent ? asString(event.payload.sender_agent_id) : null,
      // autobyteus-677 S-5: another node's owner wrote it; the user trace keeps whose message it is.
      peerOwnerNode: agent ? null : asString(event.payload.sender_peer_node),
      // autobyteus-83 REQ-011: the hand-over the runtime read in front of this input, kept on its trace.
      preface: asString(event.payload.preface),
      ...normalizeAcceptedInputIdentity({ messageId: event.payload.message_id, dedupeKey: event.payload.dedupe_key }),
    });
  }

  recordRunEvent(event: AgentRunEvent): void {
    switch (event.eventType) {
      case AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED:
        // The runtime handoff path persists this run-scoped evidence before publication.
        return;
      case AgentRunEventType.TURN_STARTED:
        this.activeTurnId = extractTurnId(event.payload);
        return;
      case AgentRunEventType.USER_MESSAGE:
      case AgentRunEventType.INTER_AGENT_MESSAGE:
        this.recordInputRow(event);
        return;
      case AgentRunEventType.SEGMENT_START:
        this.startSegment(event);
        return;
      case AgentRunEventType.SEGMENT_CONTENT:
        this.appendSegmentContent(event);
        return;
      case AgentRunEventType.SEGMENT_END:
        this.endSegment(event);
        return;
      case AgentRunEventType.TURN_FAILED:
        this.recordTurnFailure(event);
        return;
      case AgentRunEventType.TURN_COMPLETED:
        this.completeTurn(event);
        return;
      case AgentRunEventType.TURN_INTERRUPTED:
        this.interruptTurn(event);
        return;
      case AgentRunEventType.ASSISTANT_COMPLETE:
        this.recordAssistantComplete(event);
        return;
      case AgentRunEventType.TOOL_APPROVAL_REQUESTED:
      case AgentRunEventType.TOOL_APPROVED:
      case AgentRunEventType.TOOL_EXECUTION_STARTED:
        this.recordToolCall(event);
        return;
      case AgentRunEventType.TOOL_DENIED:
      case AgentRunEventType.TOOL_EXECUTION_SUCCEEDED:
      case AgentRunEventType.TOOL_EXECUTION_FAILED:
      case AgentRunEventType.TOOL_EXECUTION_INTERRUPTED:
        this.recordToolResult(event);
        return;
      case AgentRunEventType.COMPACTION_STATUS:
        this.providerCompactionBoundaryRecorder.record(event);
        return;
      case AgentRunEventType.SYSTEM_TASK_NOTIFICATION:
        this.recordSystemTaskNotification(event);
        return;
      default:
        return;
    }
  }

  private startSegment(event: AgentRunEvent): void {
    const turnId = asString(event.payload.turn_id);
    const type = asString(event.payload.segment_type);
    if (type !== "text" && type !== "reasoning") return;
    const id = asString(event.payload.id);
    if (!turnId || !id) return;
    const key = this.segmentKey(turnId, id);
    this.segments.set(key, {
      id: key,
      type,
      turnId,
      parts: [],
      sourceEvent: event.eventType,
      ts: extractTimestamp(event.payload),
    });
  }

  private appendSegmentContent(event: AgentRunEvent): void {
    const type = asString(event.payload.segment_type);
    if (type !== "text" && type !== "reasoning") return;
    const turnId = asString(event.payload.turn_id);
    const id = asString(event.payload.id);
    if (!turnId || !id) return;
    const key = this.segmentKey(turnId, id);
    const segment = this.segments.get(key);
    if (!segment || segment.type !== type) return;
    const delta = typeof event.payload.delta === "string" ? event.payload.delta : null;
    if (delta) {
      segment.parts.push(delta);
    }
    segment.sourceEvent = event.eventType;
    segment.ts = segment.ts ?? extractTimestamp(event.payload);
    this.segments.set(key, segment);
  }

  private endSegment(event: AgentRunEvent): void {
    const turnId = asString(event.payload.turn_id);
    const id = asString(event.payload.id);
    if (turnId && id) this.flushSegment(this.segmentKey(turnId, id), event.eventType);
  }

  /**
   * A failed turn (autobyteus-83 SR-009): the turn's open segments are written first, then its `turn_failure` record, so the
   * record follows every assistant and reasoning record of its turn (the open-failure reader relies on that order). A second
   * event of the same turn (the usage-limit classification found afterwards) appends a second record; a reader takes the
   * latest of a turn.
   */
  private recordTurnFailure(event: AgentRunEvent): void {
    const failure = readTurnFailedPayload(event);
    if (!failure) {
      console.warn(`[RuntimeMemoryEventAccumulator] run '${this.input.runId}' published an invalid TURN_FAILED event; it is not stored.`);
      return;
    }
    this.flushTurnSegments(failure.turn_id, AgentRunEventType.TURN_COMPLETED);
    this.input.writer.appendTurnFailure(failure, event.occurredAt);
  }

  private flushTurnSegments(turnId: string, sourceEvent: string): void {
    for (const segment of [...this.segments.values()]) {
      if (segment.turnId === turnId) this.flushSegment(segment.id, sourceEvent);
    }
  }

  private completeTurn(event: AgentRunEvent): void {
    const turnId = extractTurnId(event.payload);
    if (!turnId) return;
    this.flushTurnSegments(turnId, event.eventType);
    this.toolTraceSequencer.completeTurn(turnId);
    if (this.activeTurnId === turnId) this.activeTurnId = null;
  }

  private interruptTurn(event: AgentRunEvent): void {
    const turnId = extractTurnId(event.payload);
    if (!turnId) {
      console.warn("[RuntimeMemoryEventAccumulator] skipped TURN_INTERRUPTED without a turn identity.");
      return;
    }
    this.toolTraceSequencer.interruptTurn(event, turnId);
    this.completeTurn({ ...event, payload: { ...event.payload, turn_id: turnId } });
  }

  private recordAssistantComplete(event: AgentRunEvent): void {
    const content = extractContentDelta(event.payload);
    if (!content) {
      return;
    }
    const turnId = extractTurnId(event.payload);
    if (!turnId) return;
    this.writeAssistantTrace(turnId, content, event.eventType, extractTimestamp(event.payload));
  }

  private flushSegment(id: string, sourceEvent: string): void {
    const segment = this.segments.get(id);
    if (!segment) {
      return;
    }
    this.segments.delete(id);
    const content = segment.parts.join("");
    if (!content.trim()) {
      return;
    }
    if (segment.type === "reasoning") {
      this.writeReasoningTrace(segment.turnId, content, sourceEvent, segment.ts);
      return;
    }
    this.writeAssistantTrace(segment.turnId, content, sourceEvent, segment.ts);
  }

  private writeAssistantTrace(turnId: string, content: string, sourceEvent: string, ts: number | null): void {
    if (sourceEvent !== AgentRunEventType.TURN_COMPLETED) {
      this.flushOpenReasoningSegments(turnId, sourceEvent);
    }
    this.input.writer.appendRawTrace({
      traceType: "assistant",
      turnId,
      content,
      sourceEvent,
      ts,
    });
  }

  private writeReasoningTrace(turnId: string, content: string, sourceEvent: string, ts: number | null): void {
    this.input.writer.appendRawTrace({
      traceType: "reasoning",
      turnId,
      content,
      sourceEvent,
      ts,
    });
  }

  private flushOpenReasoningSegments(turnId: string, sourceEvent: string): void {
    for (const segment of [...this.segments.values()]) {
      if (segment.turnId === turnId && segment.type === "reasoning") {
        this.flushSegment(segment.id, sourceEvent);
      }
    }
  }

  /** Only the allow-listed producers' notices are recorded; other producers keep their history behavior. */
  private recordSystemTaskNotification(event: AgentRunEvent): void {
    const senderId = asString(event.payload.sender_id);
    const content = typeof event.payload.content === "string" ? event.payload.content : null;
    if (!senderId || !RECORDED_SYSTEM_NOTICE_SENDER_IDS.has(senderId) || !content?.trim()) return;
    const turnId = extractTurnId(event.payload) ?? this.activeTurnId;
    if (!turnId) return;
    this.input.writer.appendRawTrace({
      traceType: "system_task_notification",
      turnId,
      content,
      senderId,
      // The notice's one id (autobyteus-526), so the conversation shows it once beside its live copy.
      messageId: asString(event.payload.message_id) ?? undefined,
      details: asRecord(event.payload.details),
      preface: asString(event.payload.preface),
      sourceEvent: event.eventType,
      ts: extractTimestamp(event.payload),
    });
  }

  private recordToolCall(event: AgentRunEvent): void {
    const outcome = this.toolTraceSequencer.recordCallObservation(event, this.activeTurnId);
    if (outcome.resolvedTurnId) this.activeTurnId = outcome.resolvedTurnId;
  }

  private recordToolResult(event: AgentRunEvent): void {
    const outcome = this.toolTraceSequencer.recordTerminal(event, this.activeTurnId);
    if (outcome.resolvedTurnId) this.activeTurnId = outcome.resolvedTurnId;
  }

  private requireTurnId(candidate: unknown): string {
    const explicit = asString(candidate);
    if (explicit) {
      this.activeTurnId = explicit;
      return explicit;
    }
    if (this.activeTurnId) {
      return this.activeTurnId;
    }
    throw new Error("Runtime memory event is missing an exact turn identity.");
  }

  private segmentKey(turnId: string, segmentId: string): string {
    return JSON.stringify([turnId, segmentId]);
  }

}
