import { beforeEach, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAgentActivityStore } from '../../agentActivityStore';
import type { CompactionActivity } from '~/types/activity/RunActivity';
import { projectCompactionStatusToActivity } from '~/services/agentStreaming/handlers/compactionActivityProjection';
import { isRunActivityComplete } from '~/services/activity/runActivityWindowPolicy';
import { getCompactionMessage } from '~/utils/compactionActivityPresentation';

const native = (id = 'op', phase: CompactionActivity['phase'] = 'started'): CompactionActivity => ({
  kind: 'compaction', activityId: `compaction:operation:${id}`, compactionOperationId: id,
  phase, message: getCompactionMessage({ phase }), timestamp: new Date(1000), updatedAt: new Date(2000),
  centerTimelineTimestamp: new Date(2000), turnId: 'turn-7', requestedTurnId: 'turn-6', executionTurnId: 'turn-7',
  selectedBlockCount: 4, rawTraceCount: 12, summarizerProvider: 'openai', compactionModelIdentifier: 'model',
});
beforeEach(() => setActivePinia(createPinia()));
it.each(['requested', 'started'] as const)('settles exact native %s without inventing metadata, idempotently', phase => {
  const s = useAgentActivityStore(), a = native('op', phase); s.upsertCompactionActivity('run', a);
  const status = s.applyConfirmedNativeTermination('run', [a.activityId], a, new Date(3000));
  const stopped = s.getCompactionActivities('run')[0];
  expect(stopped).toEqual({ ...a, phase: 'stopped', message: 'Stopped', updatedAt: new Date(3000) });
  expect(status).toMatchObject({ phase: 'stopped', message: 'Stopped', rawTraceCount: 12 });
  expect(isRunActivityComplete(stopped)).toBe(true);
  const revision = s.getActivityContentRevision('run');
  s.applyConfirmedNativeTermination('run', [a.activityId], status, new Date(9000));
  expect(s.getActivityContentRevision('run')).toBe(revision); expect(s.getCompactionActivities('run')[0]).toEqual(stopped);
});
it.each(['completed', 'failed', 'stopped'] as const)('never overwrites known %s or creates absent cards', phase => {
  const s = useAgentActivityStore(), a = native('op', phase); s.upsertCompactionActivity('run', a);
  const revision = s.getActivityContentRevision('run');
  expect(s.applyConfirmedNativeTermination('run', [a.activityId], a)).toEqual(a);
  expect(s.getActivityContentRevision('run')).toBe(revision);
  s.applyConfirmedNativeTermination('absent', [a.activityId], a);
  expect(s.getActivities('absent')).toEqual([]);
});
it.each(['provider','sourceSurface','boundaryKey','providerEventId','providerSessionId'])('excludes external boundary metadata %s', field => {
  const s = useAgentActivityStore(), a = { ...native(), [field]: 'external' };
  s.upsertCompactionActivity('run', a); s.applyConfirmedNativeTermination('run', [a.activityId], a);
  expect(s.getNativeCompactionActivityIds('run')).toEqual([]); expect(s.getCompactionActivities('run')[0].phase).toBe('started');
});
it('requires native operation identity and exact run/id, never a latest-row or turn fallback', () => {
  const s = useAgentActivityStore(), a = { ...native(), activityId: 'compaction:turn-7', compactionOperationId: null };
  s.upsertCompactionActivity('run', a); s.upsertCompactionActivity('other', native());
  s.applyConfirmedNativeTermination('run', [a.activityId, native().activityId], a);
  expect(s.getCompactionActivities('run')[0].phase).toBe('started'); expect(s.getCompactionActivities('other')[0].phase).toBe('started');
});
it('applies the normal hundred-item window to a stopped native card, dropping its highlight with it', () => {
  const s = useAgentActivityStore(), a = native('early','stopped'); s.upsertCompactionActivity('run', a);
  s.setHighlightedActivity('run', a.activityId);
  for (let i = 0; i < 100; i += 1) s.upsertSystemInstructionActivity('run', { kind:'system_instruction', activityId:`s-${i}`, content:'saved', timestamp:new Date(4000+i) });
  expect(s.getActivities('run')).toHaveLength(100); expect(s.getHighlightedActivityId('run')).toBeNull();
  expect(s.getActivities('run')[0].activityId).toBe('s-0'); expect(s.hasAwaitingApproval('run')).toBe(false);
});
// A saved compaction reaches Activity as its history frame, by this same handler (autobyteus-688 C-1).
it('maps stopped with exact copy and existing operation identity', () => {
  const live = projectCompactionStatusToActivity({ phase:'stopped', compaction_operation_id:'op', turn_id:'turn-7', raw_trace_count:12, occurred_at:new Date(4000).toISOString() }, {runId:'run', previousStatus:null});
  expect(live.activity).toMatchObject({ activityId:native().activityId, phase:'stopped', message:'Stopped', rawTraceCount:12, centerTimelineTimestamp:new Date(4000) });
});
