import type { CompactionActivity, RunActivity } from '~/types/activity/RunActivity';
import type { AgentCompactionStatus } from '~/types/agent/AgentRunState';
import { isActiveCompactionPhase } from '~/types/activity/compactionPhase';

export const isNativeCompactionIdentity = (value: AgentCompactionStatus): boolean => {
  const operation = value.compactionOperationId;
  return typeof operation === 'string' && operation.trim().length > 0
    && value.activityId === `compaction:operation:${operation}`
    && ![value.provider, value.sourceSurface, value.boundaryKey,
      value.providerEventId, value.providerSessionId].some(Boolean);
};

export const isNativeCompactionActivity = (activity: RunActivity): activity is CompactionActivity =>
  activity.kind === 'compaction' && isNativeCompactionIdentity(activity);

export const stopNativeCompactionActivity = (activity: CompactionActivity, at: Date): CompactionActivity =>
  isNativeCompactionIdentity(activity) && isActiveCompactionPhase(activity.phase)
    // The row keeps the node's time it was shown at; one never shown (stopped before it started) gets no viewer-clock
    // time and stays unshown (autobyteus-628 D-3).
    ? { ...activity, phase: 'stopped', message: 'Stopped', updatedAt: at,
        centerTimelineTimestamp: activity.centerTimelineTimestamp }
    : activity;
