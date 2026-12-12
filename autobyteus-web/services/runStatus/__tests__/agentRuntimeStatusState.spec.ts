import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { useAgentBackgroundTaskStore } from '~/stores/agentBackgroundTaskStore';
import {
  applyLiveAgentStatusEvent,
  applyMemberOrHistoryStatusSnapshot,
  applyOfflineOrTerminalCleanup,
} from '../agentRuntimeStatusState';

const buildContext = (status: AgentStatus = AgentStatus.Offline) => ({
  state: {
    runId: 'run-1',
    currentStatus: status,
    conversation: { messages: [], updatedAt: '' },
    pendingMessages: [],
  },
  submissionPending: false,
  requirement: '',
  contextFilePaths: [],
}) as any;

describe('agentRuntimeStatusState', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  // autobyteus-654 L2 (R-4, R-8): one owner ends a run's running background tasks when its status becomes Offline,
  // whether or not the Activity panel is open.
  describe('654-L2: a run that goes Offline ends its running background tasks', () => {
    const seed = () => {
      const store = useAgentBackgroundTaskStore();
      const base = { kind: 'shell' as const, command: 'cmd', summary: null, startedAt: '2026-11-30T10:00:00.000Z' };
      store.upsertTask('run-1', { ...base, taskId: 'bg-1', description: 'running', status: 'running', endReason: null, exitCode: null });
      store.upsertTask('run-1', { ...base, taskId: 'bg-2', description: 'done', status: 'completed', endReason: null, exitCode: 0 });
      store.upsertTask('run-2', { ...base, taskId: 'bg-3', description: 'other run', status: 'running', endReason: null, exitCode: null });
      return store;
    };
    const statuses = (store: ReturnType<typeof useAgentBackgroundTaskStore>, runId: string) =>
      store.getTasks(runId).map((task) => [task.taskId, task.status, task.endReason]);

    it('a live Offline from a live status ends them as the run\'s end; an ended task and other runs keep theirs', () => {
      const store = seed();
      applyLiveAgentStatusEvent(buildContext(AgentStatus.Running), { status: 'offline', background_tasks_running: 0, last_turn_failed: false });
      expect(statuses(store, 'run-1')).toEqual([['bg-1', 'stopped', 'run_ended'], ['bg-2', 'completed', null]]);
      expect(statuses(store, 'run-2')).toEqual([['bg-3', 'running', null]]);
    });

    it('a live Offline on a run already Offline, or a live non-Offline status, ends nothing', () => {
      const store = seed();
      applyLiveAgentStatusEvent(buildContext(AgentStatus.Offline), { status: 'offline', background_tasks_running: 0, last_turn_failed: false });
      applyLiveAgentStatusEvent(buildContext(AgentStatus.Running), { status: 'idle', background_tasks_running: 1, last_turn_failed: false });
      expect(statuses(store, 'run-1')[0]).toEqual(['bg-1', 'running', null]);
    });

    it('a snapshot moving a live member to Offline ends them; one only confirming Offline ends nothing', () => {
      const store = seed();
      applyMemberOrHistoryStatusSnapshot(buildContext(AgentStatus.Offline), AgentStatus.Offline);
      expect(statuses(store, 'run-1')[0]).toEqual(['bg-1', 'running', null]);
      applyMemberOrHistoryStatusSnapshot(buildContext(AgentStatus.Idle), AgentStatus.Offline);
      expect(statuses(store, 'run-1')[0]).toEqual(['bg-1', 'stopped', 'run_ended']);
    });

    it('a Stop, terminate or list-sweep cleanup that applies Offline ends them', () => {
      const store = seed();
      applyOfflineOrTerminalCleanup(buildContext(AgentStatus.Idle));
      expect(statuses(store, 'run-1')[0]).toEqual(['bg-1', 'stopped', 'run_ended']);
    });

    it('a failed send (cleanup with Error) leaves a running task running; a Stop then ends it', () => {
      const store = seed();
      const context = buildContext(AgentStatus.Idle);
      applyOfflineOrTerminalCleanup(context, AgentStatus.Error);
      expect(context.state.currentStatus).toBe(AgentStatus.Error);
      expect(statuses(store, 'run-1')[0]).toEqual(['bg-1', 'running', null]);
      applyOfflineOrTerminalCleanup(context);
      expect(statuses(store, 'run-1')[0]).toEqual(['bg-1', 'stopped', 'run_ended']);
    });
  });

  it('autobyteus-448: a live status carries the running background task count (a count-only change is a change); offline clears it', () => {
    const context = buildContext(AgentStatus.Idle);
    context.state.backgroundTasksRunning = 0;
    expect(applyLiveAgentStatusEvent(context, { status: 'idle', background_tasks_running: 1, last_turn_failed: false })).toBe(true);
    expect(context.state.backgroundTasksRunning).toBe(1);
    expect(applyLiveAgentStatusEvent(context, { status: 'idle', background_tasks_running: 1, last_turn_failed: false })).toBe(false);
    applyMemberOrHistoryStatusSnapshot(context, AgentStatus.Idle);
    expect(context.state.backgroundTasksRunning).toBe(1); // a history status carries no count
    applyMemberOrHistoryStatusSnapshot(context, AgentStatus.Offline);
    expect(context.state.backgroundTasksRunning).toBe(0);
  });

  it('accepts initializing as authoritative status and clears local submission pending', () => {
    const context = buildContext(AgentStatus.Running);
    context.submissionPending = true;

    applyLiveAgentStatusEvent(context, { status: 'initializing', background_tasks_running: 0, last_turn_failed: false });

    expect(context.state.currentStatus).toBe(AgentStatus.Initializing);
    expect(context.submissionPending).toBe(false);
  });

  it('recovers error only when a canonical running status event arrives', () => {
    const context = buildContext(AgentStatus.Error);

    applyLiveAgentStatusEvent(context, { status: 'running', background_tasks_running: 0, last_turn_failed: false });

    expect(context.state.currentStatus).toBe(AgentStatus.Running);
    expect(context.submissionPending).toBe(false);
  });

  it('keeps pending submission separate from canonical backend status', () => {
    const context = buildContext(AgentStatus.Offline);
    context.submissionPending = true;

    expect(context.state.currentStatus).toBe(AgentStatus.Offline);
    expect(context.submissionPending).toBe(true);

    applyLiveAgentStatusEvent(context, { status: 'initializing', background_tasks_running: 0, last_turn_failed: false });
    expect(context.state.currentStatus).toBe(AgentStatus.Initializing);
    expect(context.submissionPending).toBe(false);
  });

  it('does not let a history snapshot replace an already-live status when preservation is requested', () => {
    const context = buildContext(AgentStatus.Running);

    applyMemberOrHistoryStatusSnapshot(context, 'idle', { preserveCurrentStatus: true });

    expect(context.state.currentStatus).toBe(AgentStatus.Running);
  });
});
