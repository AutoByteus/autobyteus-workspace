/**
 * The failed-turn card's fold (autobyteus-83 DS-006): a turn that ended with an error and without an answer is one card at
 * its turn, live and after a reload alike (the same frame). Its Continue has its own answer frame.
 */

import type { AgentContext } from '~/types/agent/AgentContext';
import type { AIMessage } from '~/types/conversation';
import type { TurnFailureSegment } from '~/types/segments';
import type { ContinueTurnResultPayload, ErrorPayload, TurnFailedPayload } from '../protocol/messageTypes';
import type { RecentEventMonitorEffect } from '../agentStreamMutationEffects';
import { markConversationComplete } from './conversationCompletion';
import { findOrCreateAIMessage } from './segmentHandler';

const aiMessages = (context: AgentContext): AIMessage[] =>
  context.conversation.messages.filter((message): message is AIMessage => message.type === 'ai');

/** The card of a failed turn, or null while the conversation does not hold it. */
export const turnFailureSegmentOf = (context: AgentContext, turnId: string): TurnFailureSegment | null => {
  for (const message of aiMessages(context).reverse()) {
    const found = message.segments.find((segment): segment is TurnFailureSegment => segment.type === 'turn_failure' && segment.turnId === turnId);
    if (found) return found;
  }
  return null;
};

/**
 * `TURN_FAILED`: one card per failed turn, in the turn's message. The same turn again is the failure classified later (a
 * usage limit found afterwards): it updates its card and keeps what the user already did with it. The turn's diagnostic error
 * rows with the failure's code are the card's own text (the native runtime sends one before the failure): they are removed.
 */
export function handleTurnFailed(payload: TurnFailedPayload, context: AgentContext): RecentEventMonitorEffect {
  const aiMessage = findOrCreateAIMessage(context, payload.occurred_at, payload.turn_id);
  const existing = aiMessage.segments.find((segment): segment is TurnFailureSegment => segment.type === 'turn_failure' && segment.turnId === payload.turn_id);
  if (existing) {
    existing.code = payload.code;
    existing.message = payload.message;
    existing.errorKind = payload.error_kind;
    existing.runtimeKind = payload.runtime_kind;
    existing.accountLabel = payload.account_label;
    existing.accountId = payload.account_id;
    existing.keyProblem = payload.key_problem;
    existing.llmModelIdentifier = payload.llm_model_identifier;
  } else {
    for (let index = aiMessage.segments.length - 1; index >= 0; index -= 1) {
      const segment = aiMessage.segments[index]!;
      if (segment.type === 'error' && segment.code === payload.code) aiMessage.segments.splice(index, 1);
    }
    aiMessage.segments.push({
      type: 'turn_failure', turnId: payload.turn_id, code: payload.code, message: payload.message, errorKind: payload.error_kind,
      accountLabel: payload.account_label,
      accountId: payload.account_id,
      keyProblem: payload.key_problem,
      runtimeKind: payload.runtime_kind, llmModelIdentifier: payload.llm_model_identifier, pending: null, refusal: null, continued: false,
    });
  }
  markConversationComplete(context);
  return 'STRUCTURAL';
}

/**
 * Whether a failure card already shows this terminal error: the failure frame comes before the error frame that ends the
 * turn, so the error adds no row of its own (Codex sends three).
 */
export const failureCardShowsError = (context: AgentContext, payload: ErrorPayload): boolean => {
  const last = aiMessages(context).at(-1);
  if (!last || context.conversation.messages.at(-1) !== last) return false;
  return last.segments.some((segment) => segment.type === 'turn_failure'
    && (payload.turn_id ? segment.turnId === payload.turn_id : segment.message === payload.message));
};

/**
 * `CONTINUE_TURN_RESULT`: the answer to this client's Continue. An accepted one ends the pending state and takes the
 * buttons away; an "already continued" or "no longer continuable" answer takes them away with its line; every other
 * answer is one line on the card and changes nothing (the buttons stay, and a refused switch keeps its form).
 */
export function handleContinueTurnResult(payload: ContinueTurnResultPayload, context: AgentContext): RecentEventMonitorEffect {
  const card = turnFailureSegmentOf(context, payload.turn_id);
  if (!card) return 'NONE';
  card.pending = null;
  if (payload.outcome === 'accepted') {
    card.refusal = null;
    card.continued = true;
    return 'STRUCTURAL';
  }
  card.refusal = { outcome: payload.outcome, reason: payload.reason };
  if (payload.outcome === 'already_continued' || payload.outcome === 'not_continuable') card.continued = true;
  return 'STRUCTURAL';
}
