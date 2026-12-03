export type RecentEventMonitorEffect = 'NONE' | 'PRESENTATION' | 'STRUCTURAL';

/**
 * A frame's effect on the run list's row: its status changed (`PRESENTATION`), or none. The row's time is the node's
 * (`lastActivityAt` on `/ws/run-status`, autobyteus-688 C-8), never a frame's.
 */
export type RunNavigationEffect = { kind: 'NONE' } | { kind: 'PRESENTATION' };

export interface AgentStreamMutationEffects {
  conversationChanged: boolean;
  eventMonitor: RecentEventMonitorEffect;
  navigation: RunNavigationEffect;
}

export const NO_AGENT_STREAM_MUTATION: AgentStreamMutationEffects = Object.freeze({
  conversationChanged: false,
  eventMonitor: 'NONE',
  navigation: Object.freeze({ kind: 'NONE' }),
});

const eventMonitorSeverity: Record<RecentEventMonitorEffect, number> = {
  NONE: 0,
  PRESENTATION: 1,
  STRUCTURAL: 2,
};

const mergeRunNavigationEffects = (
  left: RunNavigationEffect,
  right: RunNavigationEffect,
): RunNavigationEffect => left.kind === 'NONE' ? right : left;

export const mergeAgentStreamMutationEffects = (
  left: AgentStreamMutationEffects,
  right: AgentStreamMutationEffects,
): AgentStreamMutationEffects => ({
  conversationChanged: left.conversationChanged || right.conversationChanged,
  eventMonitor: eventMonitorSeverity[right.eventMonitor] > eventMonitorSeverity[left.eventMonitor]
    ? right.eventMonitor
    : left.eventMonitor,
  navigation: mergeRunNavigationEffects(left.navigation, right.navigation),
});

/** A conversation change: the run's view only (the run list's time is the node's, C-8). */
export const conversationMutationEffects = (
  eventMonitor: Exclude<RecentEventMonitorEffect, 'NONE'>,
): AgentStreamMutationEffects => ({
  conversationChanged: true,
  eventMonitor,
  navigation: { kind: 'NONE' },
});

export const presentationMutationEffects = (
  eventMonitor: RecentEventMonitorEffect = 'NONE',
): AgentStreamMutationEffects => ({
  conversationChanged: false,
  eventMonitor,
  navigation: { kind: 'PRESENTATION' },
});
