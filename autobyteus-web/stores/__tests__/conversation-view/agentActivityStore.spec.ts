import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAgentActivityStore } from '../../agentActivityStore';
import type { ToolActivity } from '~/types/activity/RunActivity';

const buildToolActivity = (overrides: Partial<ToolActivity> = {}): ToolActivity => ({
  kind: 'tool',
  activityId: '1',
  invocationId: '1',
  toolName: 'tool',
  type: 'tool_call',
  status: 'parsing',
  arguments: {},
  logs: [],
  result: null,
  error: null,
  timestamp: new Date(),
  ...overrides,
});

describe('agentActivityStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('adds an activity and retrieves it', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity({ toolName: 'my_tool' }));

    const activities = store.getToolActivities(agentId);
    expect(activities).toHaveLength(1);
    expect(activities[0].toolName).toBe('my_tool');
    expect(store.getActivities(agentId)[0]?.activityId).toBe('1');
  });

  it('updates status and awaiting flag', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity());

    store.updateToolActivityStatus(agentId, '1', 'awaiting-approval');
    expect(store.hasAwaitingApproval(agentId)).toBe(true);

    store.updateToolActivityStatus(agentId, '1', 'executing');
    expect(store.hasAwaitingApproval(agentId)).toBe(false);
  });

  it('does not regress stronger lifecycle states back to parsed', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity());

    store.updateToolActivityStatus(agentId, '1', 'awaiting-approval');
    store.updateToolActivityStatus(agentId, '1', 'parsed');

    expect(store.getToolActivities(agentId)[0]?.status).toBe('awaiting-approval');
    expect(store.hasAwaitingApproval(agentId)).toBe(true);
  });

  it('does not regress terminal states when late parsed reconciliation arrives', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity());

    store.updateToolActivityStatus(agentId, '1', 'success');
    store.updateToolActivityStatus(agentId, '1', 'parsed');

    expect(store.getToolActivities(agentId)[0]?.status).toBe('success');
  });

  it('appends logs', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity({ status: 'executing' }));

    store.addToolActivityLog(agentId, '1', 'log line 1');
    store.addToolActivityLog(agentId, '1', 'log line 2');

    const activity = store.getToolActivities(agentId)[0];
    expect(activity.logs).toHaveLength(2);
    expect(activity.logs[1]).toBe('log line 2');
  });

  it('updates placeholder tool name from lifecycle metadata', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity({ toolName: 'MISSING_TOOL_NAME' }));

    store.updateToolActivityToolName(agentId, '1', 'send_message_to');

    const activity = store.getToolActivities(agentId)[0];
    expect(activity.toolName).toBe('send_message_to');
  });

  it('updates unknown_tool placeholders from lifecycle metadata', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    store.addToolActivity(agentId, buildToolActivity({ toolName: 'unknown_tool' }));

    store.updateToolActivityToolName(agentId, '1', 'send_message_to');

    const activity = store.getToolActivities(agentId)[0];
    expect(activity.toolName).toBe('send_message_to');
  });

  it('drops malformed activity entries without invocationId', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    store.addToolActivity(agentId, buildToolActivity({
      activityId: '' as unknown as string,
      invocationId: '' as unknown as string,
      toolName: 'broken',
    }));

    expect(store.getActivities(agentId)).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('upserts compaction activities without changing Activity placement timestamp or first center timeline timestamp', () => {
    const store = useAgentActivityStore();
    const agentId = 'test-agent';
    const firstTimestamp = new Date('2026-05-31T10:00:00.000Z');
    const firstCenterTimestamp = new Date('2026-05-31T10:00:30.000Z');

    store.upsertCompactionActivity(agentId, {
      kind: 'compaction',
      activityId: 'compaction:task:1',
      phase: 'started',
      message: 'Compacting memory…',
      timestamp: firstTimestamp,
      updatedAt: firstTimestamp,
      centerTimelineTimestamp: firstCenterTimestamp,
    });
    store.upsertCompactionActivity(agentId, {
      kind: 'compaction',
      activityId: 'compaction:task:1',
      phase: 'completed',
      message: 'Memory compacted',
      timestamp: new Date('2026-05-31T10:01:00.000Z'),
      updatedAt: new Date('2026-05-31T10:01:00.000Z'),
      centerTimelineTimestamp: new Date('2026-05-31T10:01:00.000Z'),
    });

    const activity = store.getCompactionActivities(agentId)[0];
    expect(activity.phase).toBe('completed');
    expect(activity.timestamp).toBe(firstTimestamp);
    expect(activity.centerTimelineTimestamp).toBe(firstCenterTimestamp);
    expect(store.getToolActivities(agentId)).toHaveLength(0);
  });

  it('deduplicates exact system activity and rejects conflicting raw ID reuse', () => {
    const store = useAgentActivityStore();
    const runId = 'system-run';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const activity = {
      kind: 'system_instruction' as const,
      activityId: 'raw-system-id',
      content: ' exact\ncontent ',
      timestamp: new Date(12_500),
    };

    expect(store.upsertSystemInstructionActivity(runId, activity)).toBe(true);
    expect(store.upsertSystemInstructionActivity(runId, { ...activity })).toBe(false);
    expect(store.upsertSystemInstructionActivity(runId, { ...activity, content: 'conflict' })).toBe(false);

    expect(store.getActivities(runId)).toEqual([activity]);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('caps Activity at 100 by evicting completed records before older mutable records and repairs derived state', () => {
    const store = useAgentActivityStore();
    const agentId = 'bounded-agent';
    store.addToolActivity(agentId, buildToolActivity({
      activityId: 'mutable-oldest',
      invocationId: 'mutable-oldest',
      status: 'awaiting-approval',
    }));
    store.setHighlightedActivity(agentId, 'completed-0');
    for (let index = 0; index < 100; index += 1) {
      store.addToolActivity(agentId, buildToolActivity({
        activityId: `completed-${index}`,
        invocationId: `completed-${index}`,
        status: 'success',
      }));
    }

    const activities = store.getActivities(agentId);
    expect(activities).toHaveLength(100);
    expect(activities.some((activity) => activity.activityId === 'mutable-oldest')).toBe(true);
    expect(activities.some((activity) => activity.activityId === 'completed-0')).toBe(false);
    expect(store.hasAwaitingApproval(agentId)).toBe(true);
    expect(store.getHighlightedActivityId(agentId)).toBeNull();
  });

  it('advances the content revision for every successful content mutation but not UI-only or rejected operations', () => {
    const store = useAgentActivityStore();
    const runId = 'revision-run';

    expect(store.getActivityContentRevision(runId)).toBe(0);
    expect(store.addToolActivity(runId, buildToolActivity())).toBe(true);
    expect(store.getActivityContentRevision(runId)).toBe(1);
    expect(store.addToolActivity(runId, buildToolActivity())).toBe(false);
    expect(store.updateToolActivityStatus(runId, '1', 'awaiting-approval')).toBe(true);
    expect(store.addToolActivityLog(runId, '1', 'log')).toBe(true);
    expect(store.setToolActivityResult(runId, '1', { ok: true })).toBe(true);
    expect(store.updateToolActivityArguments(runId, '1', { path: 'a' })).toBe(true);
    expect(store.updateToolActivityApprovalTarget(runId, '1', { agentRunId: runId })).toBe(true);
    expect(store.getActivityContentRevision(runId)).toBe(6);

    store.setHighlightedActivity(runId, '1');
    expect(store.getActivityContentRevision(runId)).toBe(6);
    expect(store.updateToolActivityStatus(runId, '1', 'awaiting-approval')).toBe(false);
    expect(store.getActivityContentRevision(runId)).toBe(6);
  });

  it('treats clear as a monotonic invalidation boundary even for an empty run', () => {
    const store = useAgentActivityStore();
    const runId = 'clear-run';

    store.clearActivities(runId);
    expect(store.getActivityContentRevision(runId)).toBe(1);
    store.clearActivities(runId);
    expect(store.getActivityContentRevision(runId)).toBe(2);
  });

  // autobyteus-688 C-4, DEC-006: an earlier page's Activity is put first and kept until the view returns to its latest.
  it('puts an earlier page\'s Activity first, once each, and keeps it past the window until the view returns', () => {
    const store = useAgentActivityStore();
    for (let index = 0; index < 100; index += 1) {
      store.addToolActivity('run-pages', buildToolActivity({ activityId: `live-${index}`, invocationId: `live-${index}` }));
    }
    store.putEarlierActivitiesFirst('run-pages', [
      buildToolActivity({ activityId: 'early-1', invocationId: 'early-1' }),
      buildToolActivity({ activityId: 'live-0', invocationId: 'live-0' }),
    ]);
    expect(store.getActivities('run-pages')).toHaveLength(101);
    expect(store.getActivities('run-pages')[0]!.activityId).toBe('early-1');

    store.addToolActivity('run-pages', buildToolActivity({ activityId: 'live-100', invocationId: 'live-100' }));
    expect(store.getActivities('run-pages')).toHaveLength(102);

    store.returnActivitiesToWindow('run-pages');
    expect(store.getActivities('run-pages')).toHaveLength(100);
    expect(store.getActivities('run-pages')[0]!.activityId).toBe('live-1');
  });
});
