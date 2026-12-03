import type { AgentContext } from '~/types/agent/AgentContext';
import type { RecentEventMonitorEffect } from '~/services/agentStreaming/agentStreamMutationEffects';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { buildRecentEventMonitorPresentation } from './recentEventMonitorWindow';
import { trimToHistoryWindow } from '~/services/agentStreaming/historyWindow';
import {
  areRecentEventMonitorPresentationWitnessesEqual,
  buildRecentEventMonitorPresentationWitness,
  type RecentEventMonitorPresentationWitness,
} from './recentEventMonitorPresentationWitness';

/** What a committed effect did: whether the view trimmed to its window (C-5), and whether what it shows changed. */
export interface RecentEventMonitorMutationCommitResult {
  retentionChanged: boolean;
  presentationChanged: boolean;
}

const baselineByContext = new WeakMap<AgentContext, RecentEventMonitorPresentationWitness>();

const capturePresentationWitness = (
  context: AgentContext,
): RecentEventMonitorPresentationWitness => {
  const conversation = context.conversation ?? context.state.conversation;
  const compactions = useAgentActivityStore().getCompactionActivities(
    context.state.runId ?? conversation.id,
  );
  return buildRecentEventMonitorPresentationWitness(
    buildRecentEventMonitorPresentation(conversation, compactions, context.state.pendingMessages),
  );
};

export const resetRecentEventMonitorBaseline = (context: AgentContext): void => {
  baselineByContext.delete(context);
};

export const primeRecentEventMonitorBaseline = (context: AgentContext): void => {
  baselineByContext.set(context, capturePresentationWitness(context));
};

export const commitRecentEventMonitorEffect = (
  context: AgentContext,
  effect: RecentEventMonitorEffect,
): RecentEventMonitorMutationCommitResult => {
  if (effect === 'NONE') {
    return { retentionChanged: false, presentationChanged: false };
  }

  // With no earlier page loaded, the view keeps its window by whole turns (autobyteus-688 C-5), wherever it is scrolled
  // within it, as the live trim always did; its cursor still reads before its first shown turn (DEC-015).
  const retentionChanged = effect === 'STRUCTURAL' && !context.state.earlierPagesLoaded
    && trimToHistoryWindow(context.conversation);
  const previous = baselineByContext.get(context);
  const finalWitness = capturePresentationWitness(context);
  baselineByContext.set(context, finalWitness);
  const presentationChanged = !previous
    || !areRecentEventMonitorPresentationWitnessesEqual(previous, finalWitness);
  if (presentationChanged) {
    context.state.markEventMonitorPresentationChanged();
  }
  return { retentionChanged, presentationChanged };
};
