import type { ContextFileReference } from "autobyteus-ts/agent/message/context-file-reference.js";
import { ContextFileType } from "autobyteus-ts/agent/message/context-file-type.js";
import { Buffer } from "node:buffer";
import { TOOL_SUMMARY_ARGUMENT_KEYS, type ToolSummaryArgumentKey } from "@autobyteus/agent-presentation-contracts";
import type { RawTraceMedia } from "autobyteus-ts/memory/models/raw-trace-item.js";
import type { EventMonitorReplayEvent, HistoricalReplayToolEvent } from "./historical-replay-event-types.js";
import type {
  EventMonitorActiveTracePage,
  EventMonitorActiveTraceAttachment,
  EventMonitorActiveTracePageEvent,
  EventMonitorActiveTracePageVisual,
  EventMonitorMediaType,
  EventMonitorToolStatusKey,
  EventMonitorToolSummaryArgs,
} from "./event-monitor-active-trace-page-types.js";

// Which argument keys summarize a call: the one list the web's summary reads too (autobyteus-609 D-E).
const ALL_SUMMARY_KEYS: readonly ToolSummaryArgumentKey[] = Object.values(TOOL_SUMMARY_ARGUMENT_KEYS).flat();

const visualId = (eventId: string, kind: string, ordinal: number): string =>
  `active-trace-visual:v1:${Buffer.from(eventId, "utf8").toString("base64url")}:${kind}:${ordinal}`;

const ownString = (record: Record<string, unknown> | null, key: string): string | null => {
  if (!record) return null;
  const descriptor = Object.getOwnPropertyDescriptor(record, key);
  if (!descriptor || !("value" in descriptor) || typeof descriptor.value !== "string") return null;
  const value = descriptor.value.trim();
  return value || null;
};

const summaryArgs = (event: HistoricalReplayToolEvent): EventMonitorToolSummaryArgs => {
  // A file write or edit travels with its file keys, a terminal command with its command keys, any other call with all.
  const allowed: readonly ToolSummaryArgumentKey[] = event.activityType === "write_file" || event.activityType === "edit_file"
    ? TOOL_SUMMARY_ARGUMENT_KEYS.file
    : event.activityType === "terminal_command"
      ? TOOL_SUMMARY_ARGUMENT_KEYS.command
      : ALL_SUMMARY_KEYS;
  const output: EventMonitorToolSummaryArgs = {};
  for (const key of allowed) {
    const value = ownString(event.toolArgs, key);
    if (value !== null) output[key] = value;
  }
  return output;
};

const statusKey = (status: HistoricalReplayToolEvent["status"]): EventMonitorToolStatusKey => {
  if (status === "parsing" || status === "executing") return "running";
  if (["success", "error", "approved", "awaiting-approval", "denied", "interrupted"].includes(status)) {
    return status as EventMonitorToolStatusKey;
  }
  return "default";
};

const normalizedMedia = (media: RawTraceMedia | null): Array<[EventMonitorMediaType, string[]]> => {
  if (!media) return [];
  return ([
    ["images", "image"], ["audio", "audio"], ["video", "video"],
  ] as const).flatMap(([sourceKey, mediaType]) => {
    const urls = media[sourceKey]?.filter((url) => url.trim().length > 0) ?? [];
    return urls.length ? [[mediaType, urls] as [EventMonitorMediaType, string[]]] : [];
  });
};

const appendMediaVisuals = (
  visuals: EventMonitorActiveTracePageVisual[],
  eventId: string,
  media: RawTraceMedia | null,
): void => {
  for (const [mediaType, urls] of normalizedMedia(media)) {
    visuals.push({
      kind: "media", visualId: visualId(eventId, `media-${mediaType}`, 0), eventId, kindOrdinal: 0,
      mediaType, urls: [...urls],
    });
  }
};

const userAttachments = (eventId: string, media: RawTraceMedia | null, files: readonly ContextFileReference[] = []): EventMonitorActiveTraceAttachment[] => {
  const attachments: EventMonitorActiveTraceAttachment[] = [];
  for (const [mediaType, urls] of normalizedMedia(media)) {
    urls.forEach((locator, ordinal) => attachments.push({
      attachmentId: `${visualId(eventId, "user", 0)}:attachment:${mediaType}:${ordinal}`,
      fileType: mediaType as ContextFileType,
      fileName: null,
      locator,
    }));
  }
  files.forEach((file, ordinal) => attachments.push({
    attachmentId: `${visualId(eventId, "user", 0)}:attachment:file:${ordinal}`,
    fileType: file.fileType, fileName: file.fileName, locator: file.uri,
  }));
  return attachments;
};

export const buildEventMonitorActiveTracePageEvent = (
  event: EventMonitorReplayEvent,
): EventMonitorActiveTracePageEvent => {
  const visuals: EventMonitorActiveTracePageVisual[] = [];
  if (event.kind === "message") {
    if (event.role === "user" && event.senderId) {
      // RD-004: the same rule as the conversation replay (an agent-to-agent delivery is not user input).
      visuals.push({
        kind: "inter_agent", visualId: visualId(event.eventId, "inter-agent", 0), eventId: event.eventId,
        kindOrdinal: 0, senderAgentRunId: event.senderId, senderAddress: null, text: event.content ?? "",
        attachments: userAttachments(event.eventId, event.media, event.fileAttachments),
      });
    } else if (event.role === "user") {
      visuals.push({
        kind: "user", visualId: visualId(event.eventId, "user", 0), eventId: event.eventId,
        kindOrdinal: 0, text: event.content ?? "", attachments: userAttachments(event.eventId, event.media, event.fileAttachments),
        peerOwnerNode: event.peerOwnerNode ?? null,
      });
    } else {
      if (event.content) visuals.push({
        kind: "assistant_text", visualId: visualId(event.eventId, "assistant-text", 0),
        eventId: event.eventId, kindOrdinal: 0, content: event.content,
      });
      appendMediaVisuals(visuals, event.eventId, event.media);
    }
  } else if (event.kind === "reasoning") {
    if (event.content) visuals.push({
      kind: "thinking", visualId: visualId(event.eventId, "thinking", 0),
      eventId: event.eventId, kindOrdinal: 0, content: event.content,
    });
    appendMediaVisuals(visuals, event.eventId, event.media);
  } else if (event.kind === "tool") {
    visuals.push({
      kind: "tool_card", visualId: visualId(event.eventId, "tool-card", 0), eventId: event.eventId,
      kindOrdinal: 0, invocationId: event.invocationId, cardKind: event.activityType,
      toolName: event.toolName, statusKey: statusKey(event.status), summaryArgs: summaryArgs(event),
      errorMessage: event.toolError, approvalTarget: null,
    });
    if (event.content) visuals.push({
      kind: "assistant_text", visualId: visualId(event.eventId, "assistant-text", 0),
      eventId: event.eventId, kindOrdinal: 0, content: event.content,
    });
    appendMediaVisuals(visuals, event.eventId, event.media);
  } else if (event.kind === "system_task_notification") {
    // The notice as the latest feed shows it, also on earlier pages (autobyteus-685 D1).
    visuals.push({
      kind: "notice", visualId: visualId(event.eventId, "notice", 0), eventId: event.eventId, kindOrdinal: 0,
      senderId: event.senderId, content: event.content, messageId: event.messageId,
    });
  } else {
    visuals.push({
      kind: "compaction", visualId: visualId(event.eventId, "compaction", 0), eventId: event.eventId,
      kindOrdinal: 0, activityId: event.activityId, phase: event.phase, message: event.message,
      turnId: event.turnId, rawTraceCount: event.rawTraceCount,
      semanticFactCount: event.semanticFactCount, provider: event.provider,
    });
  }
  return {
    eventId: event.eventId,
    turnGroupId: event.turnGroupId,
    occurredAtMs: event.ts === null ? null : event.ts * 1000,
    visuals,
  };
};

/** Fills `senderAddress` on inter-agent visuals from the root's execution index (as for the replay). */
export const resolveActiveTracePageSenderAddresses = (
  page: EventMonitorActiveTracePage,
  addressOf: (agentRunId: string) => string | null,
): EventMonitorActiveTracePage => ({
  ...page,
  events: page.events.map((event) => ({
    ...event,
    visuals: event.visuals.map((visual) => visual.kind === "inter_agent"
      ? { ...visual, senderAddress: addressOf(visual.senderAgentRunId) }
      : visual),
  })),
});

export const buildEventMonitorActiveTracePageEvents = (
  events: readonly EventMonitorReplayEvent[],
): EventMonitorActiveTracePageEvent[] => events.map(buildEventMonitorActiveTracePageEvent);
