import type { ClaudeSessionEvent } from "../claude-runtime-shared.js";
import { asNonEmptyRawString, asObject, asString } from "../../../../runtime-management/claude/client/claude-sdk-values.js";
import { ClaudeSessionEventName } from "../events/claude-session-event-name.js";
import { resolveClaudeResultRemainder } from "./claude-session-output-events.js";

type ClaudeTextSegmentSource =
  | "full_message"
  | "generic_stream"
  | "result";

type ClaudeTextSegmentState = {
  text: string;
  started: boolean;
  completed: boolean;
};

type ClaudeTextSegmentProjectorInput = {
  turnId: string;
  getSessionId: () => string;
  emitEvent: (event: ClaudeSessionEvent) => void;
};

const resolveChunkIdentity = (payload: Record<string, unknown>): string | null =>
  asString(payload.uuid) ??
  asString(payload.id) ??
  asString(payload.message_id) ??
  asString(payload.messageId);

const extractFullContentBlockText = (blockRaw: unknown): string | null => {
  const rawText = asNonEmptyRawString(blockRaw);
  if (rawText) {
    return rawText;
  }

  const block = asObject(blockRaw);
  if (!block) {
    return null;
  }

  const blockType = asString(block.type);
  if (blockType && blockType !== "text") {
    return null;
  }

  return (
    asNonEmptyRawString(block.text) ??
    asNonEmptyRawString(block.delta) ??
    asNonEmptyRawString(block.textDelta) ??
    asNonEmptyRawString(block.text_delta)
  );
};

const extractGenericStreamDelta = (payload: Record<string, unknown>): string | null => {
  const nested = asObject(payload.message) ?? asObject(payload.content);
  return (
    asNonEmptyRawString(payload.delta) ??
    asNonEmptyRawString(payload.textDelta) ??
    asNonEmptyRawString(payload.text_delta) ??
    asNonEmptyRawString(payload.output_text_delta) ??
    asNonEmptyRawString(nested?.delta) ??
    asNonEmptyRawString(nested?.textDelta) ??
    asNonEmptyRawString(nested?.text_delta)
  );
};

export class ClaudeTextSegmentProjector {
  private assistantOutput = "";
  private hasObservedStreamingDelta = false;
  private anonymousSegmentSequence = 0;
  private resultSegmentSequence = 0;
  private activeGenericStreamSegmentId: string | null = null;
  private readonly segmentsById = new Map<string, ClaudeTextSegmentState>();

  constructor(private readonly input: ClaudeTextSegmentProjectorInput) {}

  processAssistantContentBlock(input: {
    chunk: Record<string, unknown>;
    message: Record<string, unknown>;
    block: unknown;
    contentBlockIndex: number;
  }): void {
    const text = extractFullContentBlockText(input.block);
    if (!text) {
      return;
    }

    const messageIdentity = asString(input.message.id);
    const chunkIdentity = resolveChunkIdentity(input.chunk);
    const providerIdentity = messageIdentity ?? chunkIdentity;
    let segmentId = this.buildProviderSegmentId(providerIdentity, input.contentBlockIndex);
    const existingSegment = this.segmentsById.get(segmentId);
    if (
      existingSegment?.completed &&
      existingSegment.text !== text &&
      messageIdentity &&
      chunkIdentity &&
      chunkIdentity !== messageIdentity
    ) {
      segmentId = this.buildProviderSegmentId(
        `${messageIdentity}:${chunkIdentity}`,
        input.contentBlockIndex,
      );
    }
    if (this.emitTextDelta(segmentId, text, "full_message")) {
      this.completeSegment(segmentId);
    }
  }

  processChunk(payload: Record<string, unknown>): void {
    if (asString(payload.type)?.toLowerCase() === "result") {
      this.processResultPayload(payload);
      return;
    }

    const message = asObject(payload.message);
    if (Array.isArray(message?.content)) {
      return;
    }

    const genericDelta = extractGenericStreamDelta(payload);
    if (genericDelta) {
      this.emitGenericStreamDelta(genericDelta);
    }
  }

  finishTurn(): void {
    if (this.activeGenericStreamSegmentId) {
      this.completeSegment(this.activeGenericStreamSegmentId);
      this.activeGenericStreamSegmentId = null;
    }
  }

  private processResultPayload(payload: Record<string, unknown>): void {
    const resultText =
      asNonEmptyRawString(payload.result) ??
      asNonEmptyRawString(payload.text);
    if (!resultText) {
      return;
    }

    const incrementalDelta = resolveClaudeResultRemainder({
      resultText,
      assistantOutput: this.assistantOutput,
      hasObservedStreamingDelta: this.hasObservedStreamingDelta,
    });
    if (!incrementalDelta) {
      return;
    }

    if (this.activeGenericStreamSegmentId) {
      this.emitTextDelta(this.activeGenericStreamSegmentId, incrementalDelta, "result");
      return;
    }

    const segmentId = this.buildResultSegmentId(payload);
    if (this.emitTextDelta(segmentId, incrementalDelta, "result")) {
      this.completeSegment(segmentId);
    }
  }

  private emitGenericStreamDelta(delta: string): void {
    if (!this.activeGenericStreamSegmentId) {
      this.activeGenericStreamSegmentId = this.buildAnonymousSegmentId();
    }
    this.emitTextDelta(this.activeGenericStreamSegmentId, delta, "generic_stream");
  }

  private buildProviderSegmentId(
    providerIdentity: string | null,
    contentBlockIndex: number,
  ): string {
    if (providerIdentity) {
      return `${this.input.turnId}:claude-text:${providerIdentity}:${contentBlockIndex}`;
    }
    return this.buildAnonymousSegmentId();
  }

  private buildAnonymousSegmentId(): string {
    this.anonymousSegmentSequence += 1;
    return `${this.input.turnId}:claude-text:anonymous:${this.anonymousSegmentSequence}`;
  }

  private buildResultSegmentId(payload: Record<string, unknown>): string {
    const providerIdentity = resolveChunkIdentity(payload);
    if (providerIdentity) {
      return `${this.input.turnId}:claude-text:result:${providerIdentity}`;
    }
    this.resultSegmentSequence += 1;
    return `${this.input.turnId}:claude-text:result:${this.resultSegmentSequence}`;
  }

  private emitTextDelta(
    segmentId: string,
    delta: string,
    source: ClaudeTextSegmentSource,
  ): boolean {
    const segment = this.getOrCreateSegment(segmentId);
    if (segment.completed) {
      return false;
    }

    if (!segment.started) {
      segment.started = true;
      this.input.emitEvent({
        method: ClaudeSessionEventName.ITEM_ADDED,
        params: {
          id: segmentId,
          turnId: this.input.turnId,
          sessionId: this.input.getSessionId(),
          segment_type: "text",
        },
      });
    }

    segment.text += delta;
    this.assistantOutput += delta;
    if (source === "generic_stream") {
      this.hasObservedStreamingDelta = true;
    }
    this.input.emitEvent({
      method: ClaudeSessionEventName.ITEM_OUTPUT_TEXT_DELTA,
      params: {
        id: segmentId,
        turnId: this.input.turnId,
        sessionId: this.input.getSessionId(),
        delta,
      },
    });
    return true;
  }

  private completeSegment(segmentId: string): void {
    const segment = this.segmentsById.get(segmentId);
    if (!segment) {
      return;
    }

    segment.completed = true;
    this.input.emitEvent({
      method: ClaudeSessionEventName.ITEM_OUTPUT_TEXT_COMPLETED,
      params: {
        id: segmentId,
        turnId: this.input.turnId,
        sessionId: this.input.getSessionId(),
        text: segment.text,
      },
    });
  }

  private getOrCreateSegment(segmentId: string): ClaudeTextSegmentState {
    const existing = this.segmentsById.get(segmentId);
    if (existing) {
      return existing;
    }

    const created: ClaudeTextSegmentState = {
      text: "",
      started: false,
      completed: false,
    };
    this.segmentsById.set(segmentId, created);
    return created;
  }
}
