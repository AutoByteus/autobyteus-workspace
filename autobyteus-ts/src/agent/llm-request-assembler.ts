import { LLMUserMessage } from '../llm/user-message.js';
import { Message, MessageRole, leadingSystemMessages } from '../llm/utils/messages.js';
import { computeLlmRequestPrefixDigest } from './llm-request-prefix-digest.js';
import { MemoryManager } from '../memory/memory-manager.js';
import { PendingCompactionExecutor } from '../memory/compaction/pending-compaction-executor.js';
import {
  UNKNOWN_MULTIMODAL_CAPABILITIES,
  type MultimodalCapabilities,
} from '../llm/multimodal-capabilities.js';
import {
  sanitizeMediaInputMessages,
  type MediaInputDiagnostic,
} from '../llm/utils/media-input-sanitizer.js';
import type { LlmRequestRecoverySnapshot } from '../memory/llm-request-recovery.js';
import {
  getWorkingContextMessageProvenance,
  setWorkingContextMessageProvenance,
  type MediaRange,
} from '../memory/working-context-provenance.js';

export type LlmRequestAssemblyIdentity = Readonly<{
  turnId: string;
  requestId: string;
  /** Not the turn's first LLM call (a tool-result or recovery continuation): no pre-request compaction. */
  isTurnContinuation?: boolean;
  /**
   * The raw traces of this turn's input, when memory recorded them explicitly (an input carrying
   * a platform notice). Without it, the working-context entry is linked by matching content.
   */
  inputRawTraceIds?: readonly string[] | null;
  signal: AbortSignal;
}>;

export type RequestPackage = {
  canonicalMessages: Message[];
  outboundMessages: Message[];
  /** The exact tool schemas to send; they are part of the prefix the request is bound to. */
  tools: ReadonlyArray<Record<string, unknown>>;
  mediaDiagnostics: MediaInputDiagnostic[];
  didCompact: boolean;
  recoverySnapshot: LlmRequestRecoverySnapshot;
};

/**
 * The accepted input without its own media (autobyteus-83 DEC-019): what a failed call keeps. The native runtime cannot tell a
 * provider's refusal of media from a usage limit, and a refused image stays in every later request, so the run would be stuck;
 * the text stays for Continue, the media is not asked of a provider again (the raw trace still holds it for history). A message
 * merged from several inputs loses only the slice its current input added: provenance names it. Earlier media stays.
 */
export const withoutAcceptedInputMedia = (message: Message): Message => {
  const provenance = getWorkingContextMessageProvenance(message);
  const own = provenance?.kind === 'composed_user' ? provenance.constituents.at(-1) ?? null : null;
  if (provenance?.kind === 'composed_user' && (!own || own.kind !== 'retained_user' && own.kind !== 'current_user')) return message;
  const ranges = own && own.kind !== 'compacted_memory' ? own : null;
  const without = (urls: readonly string[], range: MediaRange | null): string[] =>
    range ? [...urls.slice(0, range.start), ...urls.slice(range.end)] : [];
  const kept = new Message(message.role, {
    content: message.content,
    reasoning_content: message.reasoning_content,
    image_urls: without(message.image_urls, ranges?.imageRange ?? null),
    audio_urls: without(message.audio_urls, ranges?.audioRange ?? null),
    video_urls: without(message.video_urls, ranges?.videoRange ?? null),
    tool_payload: message.tool_payload,
    metadata: message.metadata ? { ...message.metadata } : null,
  });
  if (provenance?.kind !== 'composed_user' || !ranges) return kept;
  const emptied = (range: MediaRange): MediaRange => ({ start: range.start, end: range.start });
  return setWorkingContextMessageProvenance(kept, {
    kind: 'composed_user',
    constituents: [...provenance.constituents.slice(0, -1),
      { ...ranges, imageRange: emptied(ranges.imageRange), audioRange: emptied(ranges.audioRange), videoRange: emptied(ranges.videoRange) }],
  });
};

const carriesMedia = (message: LLMUserMessage): boolean =>
  message.image_urls.length > 0 || message.audio_urls.length > 0 || message.video_urls.length > 0;

export class LLMRequestAssembler {
  constructor(
    private readonly memoryManager: MemoryManager,
    private readonly pendingCompactionExecutor: PendingCompactionExecutor | null = null,
    private readonly multimodalCapabilities: MultimodalCapabilities = UNKNOWN_MULTIMODAL_CAPABILITIES,
  ) {}

  async prepareRequest(
    additionalUserMessage: LLMUserMessage | null,
    identity: LlmRequestAssemblyIdentity,
    systemPrompt: string | null | undefined,
    requestTools: ReadonlyArray<Record<string, unknown>>,
  ): Promise<RequestPackage> {
    this.ensureSystemPrompt(systemPrompt ?? undefined);
    this.memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm({
      recoverySourceEvent: 'LLMRequestAssembler.preCompaction',
    });

    // Compaction runs only on a turn's first LLM call. Its cached summary request replays the
    // history under the current prefix, so reasoning bound to a changed prefix is removed first.
    const compactionExecutor = identity.isTurnContinuation ? null : this.pendingCompactionExecutor;
    if (compactionExecutor) this.bindRequestPrefix(requestTools);
    const didCompact = compactionExecutor
      ? await compactionExecutor.executeIfAuthorized({
          executionSite: 'before_parent_request',
          turnId: identity.turnId,
          signal: identity.signal,
        })
      : false;
    // Compaction can change the leading system run, so bind again before the checkpoint.
    this.bindRequestPrefix(requestTools);

    // The turn's input is accepted from here on, whatever this call does: a failed call keeps it (autobyteus-83 REQ-006),
    // so the user's Continue has an input to continue from. The recovery snapshot is taken after it, so a rollback
    // discards only what the call itself adds (tool-protocol repair, partial output).
    if (additionalUserMessage) {
      this.memoryManager.appendWorkingContextUserMessage(
        this.buildUserMessage(additionalUserMessage),
        identity.inputRawTraceIds
          ? { turnId: identity.turnId, rawTraceIds: [...identity.inputRawTraceIds] }
          : { turnId: identity.turnId }
      );
      this.memoryManager.persistWorkingContextSnapshot();
    }
    const recoverySnapshot = this.captureRecoverySnapshot(identity);
    // A failed call restores this snapshot: the accepted input stays there with its text and without its media (DEC-019).
    if (additionalUserMessage && carriesMedia(additionalUserMessage)) {
      const kept = recoverySnapshot.workingContext;
      const last = kept.buildMessages().length - 1;
      if (last >= 0) kept.replaceMessage(last, withoutAcceptedInputMedia(kept.buildMessages()[last]!));
    }
    try {
      this.memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm({
        recoverySourceEvent: 'LLMRequestAssembler.preRender',
      });
      const finalMessages = this.memoryManager.getWorkingContextMessages();
      return await this.buildRequestPackage(finalMessages, requestTools, didCompact, recoverySnapshot);
    } catch (error) {
      this.memoryManager.restoreLlmRequestRecoverySnapshot(recoverySnapshot, {
        reason: 'request assembly failed after the stable-base checkpoint',
        sourceEvent: 'LLMRequestAssembler.prepareRequest',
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
    didCompact: boolean,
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
      didCompact,
      recoverySnapshot,
    };
  }

  private captureRecoverySnapshot(
    identity: LlmRequestAssemblyIdentity,
  ): LlmRequestRecoverySnapshot {
    return this.memoryManager.captureLlmRequestRecoverySnapshot({
      turnId: identity.turnId,
      requestId: identity.requestId,
    });
  }

  private buildUserMessage(userMessage: LLMUserMessage): Message {
    return new Message(MessageRole.USER, {
      content: userMessage.content,
      image_urls: userMessage.image_urls,
      audio_urls: userMessage.audio_urls,
      video_urls: userMessage.video_urls
    });
  }

  private ensureSystemPrompt(systemPrompt?: string): void {
    if (!systemPrompt) {
      return;
    }
    this.memoryManager.ensureWorkingContextSystemMessage(systemPrompt);
  }
}
