import { LLMUserMessage } from '../llm/user-message.js';
import { Message, MessageRole, leadingSystemMessages } from '../llm/utils/messages.js';
import { computeLlmRequestPrefixDigest } from './llm-request-prefix-digest.js';
import { MemoryManager } from '../memory/memory-manager.js';
import {
  UNKNOWN_MULTIMODAL_CAPABILITIES,
  type MultimodalCapabilities,
} from '../llm/multimodal-capabilities.js';
import {
  sanitizeMediaInputMessages,
  type MediaInputDiagnostic,
} from '../llm/utils/media-input-sanitizer.js';
import type { LlmRequestRecoverySnapshot } from '../memory/llm-request-recovery.js';
import { acceptedInputsStart, type AcceptedInputsStart } from '../memory/accepted-input-media.js';

export type LlmRequestAssemblyIdentity = Readonly<{
  turnId: string;
  requestId: string;
}>;

/**
 * One input a request carries: the turn's input, or an input taken into the running turn. Its
 * working-context entry links to `rawTraceIds` (null: found by matching content).
 */
export type AcceptedRequestInput = Readonly<{
  message: LLMUserMessage;
  rawTraceIds: readonly string[] | null;
}>;

export type RequestPackage = {
  canonicalMessages: Message[];
  outboundMessages: Message[];
  /** The exact tool schemas to send; they are part of the prefix the request is bound to. */
  tools: ReadonlyArray<Record<string, unknown>>;
  mediaDiagnostics: MediaInputDiagnostic[];
  recoverySnapshot: LlmRequestRecoverySnapshot;
};

/** The working-context message an accepted input becomes. */
export const toWorkingContextUserMessage = (userMessage: LLMUserMessage): Message =>
  new Message(MessageRole.USER, {
    content: userMessage.content,
    image_urls: userMessage.image_urls,
    audio_urls: userMessage.audio_urls,
    video_urls: userMessage.video_urls,
  });

/**
 * The working-context steps of one request boundary (owner of the order: `LlmPhase`).
 * `prepareForRequest` settles the context a compaction would see; `assembleRequest` appends the
 * accepted inputs and renders the request.
 */
export class LLMRequestAssembler {
  constructor(
    private readonly memoryManager: MemoryManager,
    private readonly multimodalCapabilities: MultimodalCapabilities = UNKNOWN_MULTIMODAL_CAPABILITIES,
  ) {}

  /**
   * System prompt, a protocol-safe context, and the request prefix bound. A compaction's cached
   * summary request replays the history under the current prefix, so reasoning bound to a
   * changed prefix is removed first.
   */
  prepareForRequest(requestTools: ReadonlyArray<Record<string, unknown>>, systemPrompt: string | null | undefined): void {
    this.ensureSystemPrompt(systemPrompt ?? undefined);
    this.memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm({
      recoverySourceEvent: 'LLMRequestAssembler.preCompaction',
    });
    this.bindRequestPrefix(requestTools);
  }

  /**
   * Appends and persists each accepted input, in order, before the recovery snapshot, so a failed
   * call keeps them (REQ-013): the restore removes their media unless told to keep it.
   */
  async assembleRequest(
    inputs: readonly AcceptedRequestInput[],
    identity: LlmRequestAssemblyIdentity,
    requestTools: ReadonlyArray<Record<string, unknown>>,
  ): Promise<RequestPackage> {
    // A compaction can change the leading system run, so bind again before the checkpoint.
    this.bindRequestPrefix(requestTools);
    const inputsStart: AcceptedInputsStart | null = inputs.length
      ? acceptedInputsStart(this.memoryManager.getWorkingContextMessages())
      : null;
    for (const input of inputs) {
      this.memoryManager.appendWorkingContextUserMessage(
        toWorkingContextUserMessage(input.message),
        input.rawTraceIds
          ? { turnId: identity.turnId, rawTraceIds: [...input.rawTraceIds] }
          : { turnId: identity.turnId }
      );
    }
    const recoverySnapshot = this.captureRecoverySnapshot(identity, inputsStart);
    try {
      this.memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm({
        recoverySourceEvent: 'LLMRequestAssembler.preRender',
      });
      const finalMessages = this.memoryManager.getWorkingContextMessages();
      return await this.buildRequestPackage(finalMessages, requestTools, recoverySnapshot);
    } catch (error) {
      this.memoryManager.restoreLlmRequestRecoverySnapshot(recoverySnapshot, {
        reason: 'request assembly failed after the stable-base checkpoint',
        sourceEvent: 'LLMRequestAssembler.assembleRequest',
      });
      throw error;
    }
  }

  /**
   * Binds retained provider reasoning to the request prefix (leading system run + `requestTools`).
   * Runs on tool continuations too: tool definitions can change mid tool cycle. Any removal is
   * persisted immediately, so a later checkpoint restore cannot bring it back.
   */
  bindRequestPrefix(requestTools: ReadonlyArray<Record<string, unknown>>): void {
    this.memoryManager.bindRetainedReasoningToRequestPrefix(computeLlmRequestPrefixDigest({
      leadingSystem: leadingSystemMessages(this.memoryManager.getWorkingContextMessages()),
      tools: requestTools,
    }));
  }

  private async buildRequestPackage(
    canonicalMessages: Message[],
    tools: ReadonlyArray<Record<string, unknown>>,
    recoverySnapshot: LlmRequestRecoverySnapshot,
  ): Promise<RequestPackage> {
    const sanitized = await sanitizeMediaInputMessages(canonicalMessages, this.multimodalCapabilities);
    for (const diagnostic of sanitized.diagnostics) {
      console.warn(`[media-input] ${diagnostic.message}`);
    }
    return {
      canonicalMessages,
      outboundMessages: sanitized.outboundMessages,
      tools,
      mediaDiagnostics: sanitized.diagnostics,
      recoverySnapshot,
    };
  }

  private captureRecoverySnapshot(
    identity: LlmRequestAssemblyIdentity,
    inputsStart: AcceptedInputsStart | null,
  ): LlmRequestRecoverySnapshot {
    return this.memoryManager.captureLlmRequestRecoverySnapshot({
      turnId: identity.turnId,
      requestId: identity.requestId,
      acceptedInputsStart: inputsStart,
    });
  }

  private ensureSystemPrompt(systemPrompt?: string): void {
    if (!systemPrompt) {
      return;
    }
    this.memoryManager.ensureWorkingContextSystemMessage(systemPrompt);
  }
}
