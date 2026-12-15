import { createToolCallIdentity, toolCallIdentityKey } from "autobyteus-ts/memory/models/tool-call-identity.js";
import { ToolInteraction, ToolInteractionStatus } from "autobyteus-ts/memory/models/tool-interaction.js";
import { buildToolInteractions } from "autobyteus-ts/memory/tool-interaction-builder.js";
import type { ToolCallContext } from "autobyteus-ts/memory/tool-trace-lifecycle-index.js";
import { NATIVE_INPUT_TRACE_SOURCE_EVENT } from "autobyteus-ts/agent/input-processor/memory-ingest-input-processor.js";
import type { MemoryTraceEvent, MemoryTurnTraceEvent } from "../../../agent-memory/domain/models.js";
import { RUNTIME_HANDOVER_NOTICE_SENDER_ID } from "../../../agent-execution/domain/system-task-notification-senders.js";
import { isInterruptedToolResult } from "../../../agent-memory/domain/tool-result-interruption.js";
import type { HistoricalReplayEvent, HistoricalReplayToolEvent } from "../historical-replay-event-types.js";
import { TurnFailureReplayPlacement } from "./turn-failure-replay-placement.js";
import {
  buildReplayTurnGroupId,
  buildToolReplayEventId,
  createLegacyOccurrenceAllocator,
  resolveTraceReplayIdentity,
} from "../historical-replay-event-identity.js";

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const asString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
const asNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
const asBoolean = (value: unknown): boolean | null => typeof value === "boolean" ? value : null;

const normalizeProviderStatusToPhase = (
  status: unknown,
): "requested" | "started" | "completed" | "failed" => {
  const normalized = asString(status)?.toLowerCase().replace(/[^a-z0-9]+/g, "_") ?? null;
  if (!normalized) return "completed";
  if (["requested", "queued", "pending", "scheduled"].includes(normalized)) return "requested";
  if (["started", "starting", "running", "in_progress", "compacting"].includes(normalized)) return "started";
  if (["failed", "failure", "error", "errored"].includes(normalized)) return "failed";
  return "completed";
};

const getCompactionMessage = (phase: "requested" | "started" | "completed" | "failed"): string => {
  if (phase === "failed") return "Provider context compaction failed";
  if (phase === "started") return "Provider context compaction started";
  if (phase === "requested") return "Provider context compaction queued";
  return "Provider context compaction boundary recorded";
};

const resolveProviderSessionId = (details: Record<string, unknown> | null): string | null =>
  asString(details?.provider_session_id) ?? asString(details?.providerSessionId) ??
  asString(details?.provider_thread_id) ?? asString(details?.providerThreadId);

const resolveCompactionActivityId = (
  trace: MemoryTurnTraceEvent,
  details: Record<string, unknown> | null,
  boundaryKey: string,
): string => {
  const providerEventId = asString(details?.provider_event_id) ?? asString(details?.providerEventId);
  if (providerEventId) {
    return `compaction:provider:${asString(details?.provider) ?? "provider"}:${resolveProviderSessionId(details) ?? "session"}:${providerEventId}:${trace.turnId || "turn"}`;
  }
  return `compaction:boundary:${boundaryKey}`;
};

const inferActivityType = (
  toolName: string | null,
  toolArgs: Record<string, unknown> | null,
): HistoricalReplayToolEvent["activityType"] => {
  if (toolName === "write_file") return "write_file";
  if (toolName === "edit_file" || typeof toolArgs?.patch === "string" || typeof toolArgs?.diff === "string") {
    return "edit_file";
  }
  if (toolName === "run_bash" || typeof toolArgs?.command === "string") return "terminal_command";
  return "tool_call";
};

const createToolEvent = (
  interaction: ToolInteraction,
  anchor: MemoryTurnTraceEvent,
  terminal: MemoryTurnTraceEvent | null,
  identity: { eventId: string; turnGroupId: string },
): HistoricalReplayToolEvent => {
  const toolName = interaction.toolName?.trim() || "tool";
  const toolArgs = interaction.arguments;
  return {
    ...identity,
    kind: "tool",
    invocationId: interaction.toolCallId,
    toolName,
    toolArgs,
    toolResult: interaction.result ?? null,
    toolError: interaction.error,
    content: terminal?.content ?? anchor.content ?? null,
    media: terminal?.media ?? anchor.media ?? null,
    ts: terminal?.ts ?? anchor.ts ?? null,
    activityType: inferActivityType(toolName, toolArgs),
    // A denied call reads back "denied" for every runtime (autobyteus-688 V-4): the recorder stores `status: "denied"` only
    // for a TOOL_DENIED. The provider_state condition was added with Antigravity's denial (d0ec1fc07c), not to exclude others.
    status: asRecord(interaction.result)?.status === "denied"
      ? "denied"
      // A stored result of a call the user stopped (autobyteus-609 D-D2): "Stopped" read back, as it reads live.
      : terminal && isInterruptedToolResult({ sourceEvent: terminal.sourceEvent, error: interaction.error })
      ? "interrupted"
      : interaction.status === ToolInteractionStatus.ERROR
      ? "error"
      : interaction.status === ToolInteractionStatus.SUCCESS ? "success" : "parsed",
    logs: [],
    detailLevel: "source_limited",
  };
};

const createCompactionEvent = (
  trace: MemoryTurnTraceEvent,
  identity: { eventId: string; turnGroupId: string },
): HistoricalReplayEvent => {
  const details = asRecord(trace.toolResult);
  const boundaryKey = asString(details?.boundary_key) ?? asString(details?.boundaryKey) ??
    trace.id?.trim() ?? `${trace.turnId}:${trace.seq}`;
  const phase = normalizeProviderStatusToPhase(details?.status);
  return {
    ...identity,
    kind: "compaction",
    activityId: resolveCompactionActivityId(trace, details, boundaryKey),
    phase,
    message: getCompactionMessage(phase),
    turnId: trace.turnId || null,
    compactionOperationId: asString(details?.compaction_operation_id) ?? asString(details?.compactionOperationId),
    requestedTurnId: asString(details?.requested_turn_id) ?? asString(details?.requestedTurnId),
    executionTurnId: asString(details?.execution_turn_id) ?? asString(details?.executionTurnId),
    provider: asString(details?.provider),
    sourceSurface: asString(details?.source_surface) ?? asString(details?.sourceSurface),
    boundaryKey,
    providerEventId: asString(details?.provider_event_id) ?? asString(details?.providerEventId),
    providerSessionId: resolveProviderSessionId(details),
    trigger: asString(details?.trigger),
    preTokens: asNumber(details?.pre_tokens) ?? asNumber(details?.preTokens),
    rawTraceCount: asNumber(details?.raw_trace_count) ?? asNumber(details?.rawTraceCount),
    semanticFactCount: asNumber(details?.semantic_fact_count) ?? asNumber(details?.semanticFactCount),
    rotationEligible: asBoolean(details?.rotation_eligible) ?? asBoolean(details?.rotationEligible),
    ts: trace.ts ?? null,
    detailLevel: "source_limited",
  };
};

/**
 * A platform notice the node delivered in front of a user's input (the preface, `agent-run-input-preface-dispatch.ts`)
 * shows right after that input, as it does live (autobyteus-628 D-2). Each writer stores the pair notice first, in one
 * turn, and the pair is recognized by what it stores:
 * - external runtimes (`RuntimeMemoryEventAccumulator`): the input is stamped when the node admitted it (SR-006) and the
 *   notice when it was delivered, after admission, so the input's time is not later than the notice's. A notice that opened its
 *   own turn (a restart or task notice) and an input appended to that turn later keep their order;
 * - native (`MemoryIngestInputProcessor`): both carry its input source event, and it writes a notice there only as a
 *   preface. Their times are two consecutive clock reads, so they cannot tell the pair apart.
 */
const isPrefaceOfInput = (notice: MemoryTraceEvent, input: MemoryTraceEvent): boolean =>
  notice.scope === "turn" && input.scope === "turn"
  && notice.traceType === "system_task_notification" && input.traceType === "user"
  && notice.turnId === input.turnId
  && (input.ts <= notice.ts
    || (notice.sourceEvent === NATIVE_INPUT_TRACE_SOURCE_EVENT && input.sourceEvent === NATIVE_INPUT_TRACE_SOURCE_EVENT));

/** The traces in replay order: each preface notice after its input. The stored traces are not changed. */
const orderPrefaceNoticesAfterTheirInput = (rawTraces: readonly MemoryTraceEvent[]): MemoryTraceEvent[] => {
  const ordered = [...rawTraces];
  for (let index = 0; index + 1 < ordered.length; index += 1) {
    const notice = ordered[index]!;
    const input = ordered[index + 1]!;
    if (!isPrefaceOfInput(notice, input)) continue;
    ordered[index] = input;
    ordered[index + 1] = notice;
    index += 1;
  }
  return ordered;
};

/**
 * A runtime hand-over's preface text that native ingest stored as its own notice before autobyteus-654 I1: the run's
 * marker (`sourceEvent: "runtime_switch"`) already is that notice's row, so this second one is left out. Native ingest
 * no longer writes it; stored files are not changed.
 */
/** The marker a runtime switch writes into the run's traces (`RuntimeSwitchRecorder`, `sourceEvent: "runtime_switch"`). */
const isRuntimeSwitchMarker = (trace: MemoryTraceEvent): boolean =>
  trace.traceType === "system_task_notification" && trace.sourceEvent === "runtime_switch";

const isStoredNativeHandoverPreface = (trace: MemoryTraceEvent): boolean =>
  trace.traceType === "system_task_notification"
  && trace.senderId === RUNTIME_HANDOVER_NOTICE_SENDER_ID
  && trace.sourceEvent === NATIVE_INPUT_TRACE_SOURCE_EVENT;

export type HistoricalReplayBuildOptions = {
  callContextByIdentity?: ReadonlyMap<string, ToolCallContext>;
};

export const buildHistoricalReplayEvents = (
  rawTraces: MemoryTraceEvent[],
  options: HistoricalReplayBuildOptions = {},
): HistoricalReplayEvent[] => {
  const turnTraces = rawTraces.filter(
    (trace): trace is MemoryTurnTraceEvent => trace.scope !== "run",
  );
  const interactionByIdentity = new Map(
    buildToolInteractions(turnTraces, options).map((interaction) => [
      toolCallIdentityKey({ turnId: interaction.turnId!, toolCallId: interaction.toolCallId }),
      interaction,
    ]),
  );
  const traceById = new Map(
    turnTraces.flatMap((trace) => trace.id ? [[trace.id, trace] as const] : []),
  );
  const emittedToolIdentities = new Set<string>();
  const events: HistoricalReplayEvent[] = [];
  const nextLegacyOccurrence = createLegacyOccurrenceAllocator();
  const failedTurns = new TurnFailureReplayPlacement();

  for (const trace of orderPrefaceNoticesAfterTheirInput(rawTraces)) {
    if (isStoredNativeHandoverPreface(trace)) continue;
    failedTurns.see(trace, events.length);
    if (trace.scope === "run") {
      events.push({
        eventId: trace.id,
        kind: "system_instruction",
        activityId: trace.id,
        content: trace.content,
        ts: trace.ts,
      });
      continue;
    }
    if (trace.traceType === "user" || trace.traceType === "assistant") {
      events.push({
        ...resolveTraceReplayIdentity(trace, nextLegacyOccurrence),
        kind: "message",
        ...(trace.traceType === "user" ? { role: "user" as const,
          ...(trace.fileAttachments?.length ? { fileAttachments: trace.fileAttachments } : {}),
          ...(trace.senderId ? { senderId: trace.senderId } : {}),
          ...(trace.messageId ? { messageId: trace.messageId } : {}),
          ...(trace.dedupeKey ? { dedupeKey: trace.dedupeKey } : {}),
          ...(trace.peerOwnerNode ? { peerOwnerNode: trace.peerOwnerNode } : {}),
          ...(trace.preface ? { preface: trace.preface } : {}),
        } : { role: "assistant" as const }),
        content: trace.content ?? null,
        media: trace.media ?? null,
        ts: trace.ts ?? null,
      });
      continue;
    }
    if (trace.traceType === "reasoning") {
      events.push({
        ...resolveTraceReplayIdentity(trace, nextLegacyOccurrence),
        kind: "reasoning",
        content: trace.content ?? null,
        media: trace.media ?? null,
        ts: trace.ts ?? null,
      });
      continue;
    }
    if (trace.traceType === "system_task_notification") {
      if (trace.content?.trim()) {
        const identity = resolveTraceReplayIdentity(trace, nextLegacyOccurrence);
        events.push({
          // A runtime switch's marker belongs to no turn of either runtime (its recorder's `runtime_switch` turn id names
          // none): it is its own unit in a window and a page, and an active run's snapshot keeps it as a stored row
          // (autobyteus-688 C-1, C-4, C-5; F-API-2).
          ...(isRuntimeSwitchMarker(trace) ? { ...identity, turnGroupId: buildReplayTurnGroupId(null, identity.eventId) } : identity),
          kind: "system_task_notification",
          senderId: trace.senderId ?? null,
          content: trace.content,
          messageId: trace.messageId ?? null,
          ...(trace.details ? { details: trace.details } : {}),
          ...(trace.preface ? { preface: trace.preface } : {}),
          ts: trace.ts ?? null,
        });
      }
      continue;
    }
    if (trace.traceType === "provider_compaction_boundary") {
      events.push(createCompactionEvent(trace, resolveTraceReplayIdentity(trace, nextLegacyOccurrence)));
      continue;
    }
    if (trace.traceType !== "tool_call" && trace.traceType !== "tool_result") continue;
    const identity = createToolCallIdentity(trace.turnId, trace.toolCallId);
    if (!identity) {
      if (trace.traceType === "tool_result") {
        events.push(createToolEvent(new ToolInteraction({
          toolCallId: `${trace.turnId}:${trace.seq}`,
          turnId: trace.turnId,
          toolName: trace.toolName?.trim() || "tool",
          arguments: trace.toolArgs ?? null,
          result: trace.toolResult ?? null,
          error: trace.toolError ?? null,
          status: trace.toolError !== null && trace.toolError !== undefined
            ? ToolInteractionStatus.ERROR
            : ToolInteractionStatus.SUCCESS,
          anchorRawTraceId: trace.id ?? null,
          terminalRawTraceId: trace.id ?? null,
          anchorTs: trace.ts ?? null,
          terminalTs: trace.ts ?? null,
        }), trace, trace, resolveTraceReplayIdentity(trace, nextLegacyOccurrence)));
      }
      continue;
    }
    const key = toolCallIdentityKey(identity);
    if (emittedToolIdentities.has(key)) continue;
    const interaction = interactionByIdentity.get(key);
    if (!interaction) continue;
    const anchor = interaction.anchorRawTraceId ? traceById.get(interaction.anchorRawTraceId) : trace;
    if (!anchor || (anchor.id && trace.id ? anchor.id !== trace.id : anchor !== trace)) continue;
    emittedToolIdentities.add(key);
    const terminal = interaction.terminalRawTraceId
      ? traceById.get(interaction.terminalRawTraceId) ?? null
      : null;
    const eventId = buildToolReplayEventId(identity.turnId, identity.toolCallId);
    events.push(createToolEvent(interaction, anchor, terminal, {
      eventId,
      turnGroupId: buildReplayTurnGroupId(identity.turnId, eventId),
    }));
  }
  return failedTurns.placeInto(events);
};
