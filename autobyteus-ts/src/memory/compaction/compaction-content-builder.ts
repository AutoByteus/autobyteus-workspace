import { CompactionConversationHistoryRenderer } from './compaction-conversation-history-renderer.js';
import type { WorkingContextMessageUnit } from './working-context-message-unit.js';
import {
  providerSafeCompactionText,
  type ProviderSafeCompactionText,
} from '../presentation/unicode-safe-text.js';

export type CompactionContentBuildOptions = {
  maxItemChars?: number | null;
};

const TARGET_HISTORY_INTRODUCTION = 'Here is the conversation history of the target agent whose conversation history needs to be compacted. This conversation history is contained between the START and END separators below.';
const TARGET_HISTORY_START_SEPARATOR = '---------------- START OF TARGET AGENT CONVERSATION HISTORY ----------------';
const TARGET_HISTORY_END_SEPARATOR = '----------------- END OF TARGET AGENT CONVERSATION HISTORY -----------------';
const HISTORY_OPEN_TAG = '<target_agent_conversation_history>';
const HISTORY_CLOSE_TAG = '</target_agent_conversation_history>';

/** The fixed text a transcript request carries around the rendered history (for its size bound). */
export const TRANSCRIPT_FRAME_TEXT = [
  TARGET_HISTORY_INTRODUCTION, '', TARGET_HISTORY_START_SEPARATOR, HISTORY_OPEN_TAG, HISTORY_CLOSE_TAG,
  TARGET_HISTORY_END_SEPARATOR,
].join('\n');

type ProviderSafeTextBoundary = Pick<
  ProviderSafeCompactionText,
  'finalize' | 'isProviderSafeText'
>;

export class CompactionPromptConstructionError extends Error {
  readonly code = 'input_construction_failure' as const;

  constructor(message: string, readonly cause: unknown = null) {
    super(message);
    this.name = 'CompactionPromptConstructionError';
  }
}

export class CompactionContentBuilder {
  constructor(
    private readonly conversationRenderer = new CompactionConversationHistoryRenderer(),
    private readonly providerSafeText: ProviderSafeTextBoundary = providerSafeCompactionText,
  ) {}

  build(
    units: readonly WorkingContextMessageUnit[],
    options: CompactionContentBuildOptions = {},
  ): string {
    const renderedHistory = this.conversationRenderer.render(
      units,
      options.maxItemChars ?? null,
    );
    return this.finalizePrompt([
      TARGET_HISTORY_INTRODUCTION,
      '',
      TARGET_HISTORY_START_SEPARATOR,
      renderedHistory,
      TARGET_HISTORY_END_SEPARATOR,
    ].join('\n'));
  }

  private finalizePrompt(prompt: string): string {
    try {
      const finalized = this.providerSafeText.finalize(prompt);
      if (!this.providerSafeText.isProviderSafeText(finalized)) {
        throw new Error('Finalized prompt is not provider-safe.');
      }
      return finalized;
    } catch (error) {
      throw new CompactionPromptConstructionError(
        'Memory compaction task prompt could not be constructed as provider-safe text.',
        error,
      );
    }
  }
}
