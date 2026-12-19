import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  handleAgentStatus,
  handleCompactionStatus,
  handleAssistantComplete,
  handleTurnCompleted,
  handleTurnInterrupted,
  handleError
} from '../agentStatusHandler';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type {
  AgentStatusPayload,
  AssistantCompletePayload,
  CompactionStatusPayload,
  ErrorPayload,
  TurnLifecyclePayload
} from '../../protocol/messageTypes';
import {
  getStreamSegmentIdentity,
  setStreamSegmentIdentity,
} from '../segmentIdentity';
import type { CompactionActivity } from '~/types/activity/RunActivity';

const mockActivityStore = {
  updateToolActivityToolName: vi.fn(),
  updateToolActivityStatus: vi.fn(),
  setToolActivityResult: vi.fn(),
  addToolActivityLog: vi.fn(),
  getToolActivities: vi.fn(() => []),
  getCompactionActivities: vi.fn(() => []),
  upsertCompactionActivity: vi.fn((_runId: string, _activity: CompactionActivity) => true),
};

vi.mock('~/stores/agentActivityStore', () => ({
  useAgentActivityStore: () => mockActivityStore,
}));

const mockTokenUsageMeterStore = vi.hoisted(() => ({ markCompactionCompleted: vi.fn() }));
vi.mock('~/stores/tokenUsageMeterStore', () => ({
  useTokenUsageMeterStore: () => mockTokenUsageMeterStore,
}));

const { mockFindOrCreateAIMessage, mockFindSegmentById } = vi.hoisted(() => ({
  mockFindOrCreateAIMessage: vi.fn((context) => {
    const last = context.conversation.messages[context.conversation.messages.length - 1];
    if (last && last.type === 'ai') return last;
    const newMsg = { type: 'ai', segments: [], isComplete: false };
    context.conversation.messages.push(newMsg);
    return newMsg;
  }),
  mockFindSegmentById: vi.fn((context, id: string) => {
    const explicit = context.__segmentsById?.[id];
    if (explicit) {
      return explicit;
    }
    for (const message of context.conversation.messages ?? []) {
      if (message?.type !== 'ai' || !Array.isArray(message.segments)) {
        continue;
      }
      for (const segment of message.segments) {
        if ((segment as any)._streamSegmentIdentity?.id === id || (segment as any).invocationId === id) {
          return segment;
        }
      }
    }
    return null;
  }),
}));

// Mock segment handler helpers used in handleError
vi.mock('../segmentHandler', () => ({
  findOrCreateAIMessage: mockFindOrCreateAIMessage,
  findSegmentById: mockFindSegmentById,
}));

describe('agentStatusHandler', () => {
  let mockContext: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockContext = {
      state: { 
        currentStatus: AgentStatus.Idle,
        compactionStatus: null,
        runId: 'run-1',
      },
      submissionPending: true,
      conversation: {
        messages: []
      }
    };
  });

  it.each([
    'Individual quota reached for this model. Resets in 3h28m50s.',
    'Workspace service temporarily unavailable. Try again later.',
    '<script>alert("runtime")</script> Read limit reached. token=<redacted>',
  ])('a turn-terminal error adds no row of its own (the failure card carries the runtime text, autobyteus-83) and keeps prior completed work: %s', (message) => {
    const completedTool = { type: 'tool_call', invocationId: 'completed-tool', status: 'success', result: 'saved', logs: [] };
    mockContext.conversation.messages.push({ type: 'ai', segments: [completedTool], isComplete: false });
    handleError({ occurred_at: '2026-11-23T16:55:09.697Z', message, code: 'AGY_TURN_ERROR', turn_id: 'turn-1', error_scope: 'turn', error_effect: 'terminal' }, mockContext);
    expect(mockContext.conversation.messages[0].segments).toEqual([completedTool]);
    expect(completedTool).toMatchObject({ status: 'success', result: 'saved' });
    expect(mockContext.conversation.messages[0].isComplete).toBe(true);
  });

  describe('handleAgentStatus', () => {
    it('updates currentStatus', () => {
      const payload: AgentStatusPayload = { status: 'running', background_tasks_running: 0 , last_turn_failed: false};
      handleAgentStatus(payload, mockContext);
      expect(mockContext.state.currentStatus).toBe(AgentStatus.Running);
    });

    it('sets submissionPending to false when status is Idle', () => {
      const payload: AgentStatusPayload = { status: 'idle', background_tasks_running: 0 , last_turn_failed: false};
      handleAgentStatus(payload, mockContext);
      expect(mockContext.submissionPending).toBe(false);
    });

    it('marks last AI message as complete when Idle', () => {
      const aiMsg = { type: 'ai', isComplete: false };
      mockContext.conversation.messages.push(aiMsg);
      
      const payload: AgentStatusPayload = { status: 'idle', background_tasks_running: 0 , last_turn_failed: false};
      handleAgentStatus(payload, mockContext);
      
      expect(aiMsg.isComplete).toBe(true);
    });

    it.each(['idle', 'offline', 'error'] as const)(
      'makes identified live text rich-presentation eligible on terminal status %s',
      (status) => {
        const textSegment = { type: 'text', content: 'final text' } as any;
        setStreamSegmentIdentity(textSegment, 'turn-1', 'text-1', 'text');
        const aiMsg = { type: 'ai', isComplete: false, segments: [textSegment] };
        mockContext.conversation.messages.push(aiMsg);

        handleAgentStatus({ status, background_tasks_running: 0, last_turn_failed: false }, mockContext);

        expect(getStreamSegmentIdentity(textSegment)?.presentationComplete).toBe(true);
        expect(aiMsg.isComplete).toBe(true);
      },
    );
  });

  describe('handleAssistantComplete', () => {
    it('marks last AI message as complete', () => {
      const aiMsg = { type: 'ai', isComplete: false };
      mockContext.conversation.messages.push(aiMsg);

      const payload: AssistantCompletePayload = {};
      handleAssistantComplete(payload, mockContext);

      expect(aiMsg.isComplete).toBe(true);
    });
  });

  describe('handleCompactionStatus', () => {
    const compaction = (phase: CompactionStatusPayload['phase'], operationId = 'operation-1'): CompactionStatusPayload => ({
      phase, turn_id: 'turn-1', compaction_operation_id: operationId,
    } as CompactionStatusPayload);

    it('marks the run as awaiting its next reading only when a compaction completes (D-13)', () => {
      handleCompactionStatus(compaction('requested'), mockContext);
      handleCompactionStatus(compaction('started'), mockContext);
      expect(mockTokenUsageMeterStore.markCompactionCompleted).not.toHaveBeenCalled();
      handleCompactionStatus(compaction('completed'), mockContext);
      expect(mockTokenUsageMeterStore.markCompactionCompleted).toHaveBeenCalledExactlyOnceWith('run-1');
      // A repeated completion of the same operation does not mark again; a later operation does.
      handleCompactionStatus(compaction('completed'), mockContext);
      expect(mockTokenUsageMeterStore.markCompactionCompleted).toHaveBeenCalledTimes(1);
      handleCompactionStatus(compaction('completed', 'operation-2'), mockContext);
      expect(mockTokenUsageMeterStore.markCompactionCompleted).toHaveBeenCalledTimes(2);
    });

    it.each(['failed', 'stopped'] as const)('never marks a %s compaction (D-13)', (phase) => {
      handleCompactionStatus(compaction('started'), mockContext);
      handleCompactionStatus(compaction(phase), mockContext);
      expect(mockTokenUsageMeterStore.markCompactionCompleted).not.toHaveBeenCalled();
    });

    it('stores a started compaction status with a friendly message', () => {
      const payload: CompactionStatusPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        phase: 'started',
        turn_id: 'turn-1',
        selected_block_count: 3,
        compacted_block_count: 2,
        raw_trace_count: 4,
        summary_char_count: 1,
        compaction_operation_id: 'operation-1',
        requested_turn_id: 'turn-requested',
        execution_turn_id: 'turn-1',
        compaction_invocation_id: 'memory-compactor',
        summarizer_provider: 'openai',
        completion_status: 'complete',
        compaction_model_identifier: 'compaction-model',
        completion_reason: 'compaction-run-1',
        summary_token_count: 120,
      };

      handleCompactionStatus(payload, mockContext);

      expect(mockContext.state.compactionStatus).toEqual({
        activityId: 'compaction:operation:operation-1',
        phase: 'started',
        message: 'Compacting memory…',
        turnId: 'turn-1',
        compactionOperationId: 'operation-1',
        requestedTurnId: 'turn-requested',
        executionTurnId: 'turn-1',
        selectedBlockCount: 3,
        compactedBlockCount: 2,
        rawTraceCount: 4,
        summaryCharCount: 1,
        compactionInvocationId: 'memory-compactor',
        summarizerProvider: 'openai',
        completionStatus: 'complete',
        compactionModelIdentifier: 'compaction-model',
        completionReason: 'compaction-run-1',
        summaryTokenCount: 120,
        errorMessage: null,
        centerTimelineTimestamp: expect.any(Date),
      });
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenCalledWith(
        mockContext.state.runId,
        expect.objectContaining({
          kind: 'compaction',
          activityId: 'compaction:operation:operation-1',
          phase: 'started',
          completionReason: 'compaction-run-1',
          summaryTokenCount: 120,
        }),
      );
    });

    it('uses the failure error message when compaction fails', () => {
      const payload: CompactionStatusPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        phase: 'failed',
        turn_id: 'turn-2',
        error_message: 'Compaction failed hard',
      };

      handleCompactionStatus(payload, mockContext);

      expect(mockContext.state.compactionStatus).toMatchObject({
        phase: 'failed',
        message: 'Compaction failed hard',
        turnId: 'turn-2',
        errorMessage: 'Compaction failed hard',
        centerTimelineTimestamp: expect.any(Date),
      });
    });

    it('does not falsely complete the assistant block for direct compaction phases', () => {
      const aiMsg = { type: 'ai', isComplete: false, segments: [{ type: 'text', content: 'before compaction' }] };
      mockContext.conversation.messages.push(aiMsg);

      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        phase: 'requested',
        compaction_operation_id: 'operation-split-1',
        requested_turn_id: 'turn-1',
      }, mockContext);
      expect(aiMsg.isComplete).toBe(false);

      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        phase: 'started',
        compaction_operation_id: 'operation-split-1',
        requested_turn_id: 'turn-1',
        execution_turn_id: 'turn-2',
      }, mockContext);
      expect(aiMsg.isComplete).toBe(false);

      aiMsg.isComplete = false;
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        phase: 'completed',
        compaction_operation_id: 'operation-split-1',
        requested_turn_id: 'turn-1',
        execution_turn_id: 'turn-2',
      }, mockContext);
      expect(aiMsg.isComplete).toBe(false);
    });


    it('records that a compaction ended the block, also on a block that was already complete (autobyteus-60)', () => {
      // A load's synthetic turn end left the block complete; the compaction then arrives live.
      const aiMsg = { type: 'ai', isComplete: true, turnId: 'turn-1', segments: [{ type: 'text', content: 'before compaction' }] };
      mockContext.conversation.messages.push(aiMsg);

      const result = handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary', provider: 'claude', status: 'compacting', turn_id: 'turn-1',
        source_surface: 'claude.status_compacting', boundary_key: 'boundary-1', provider_event_id: 'operation-1',
      }, mockContext);

      expect(aiMsg).toMatchObject({ isComplete: true, endedAtCompaction: true });
      expect(result.conversationChanged).toBe(true);
    });

    it('normalizes provider compaction boundary status into a compaction activity', () => {
      const payload: CompactionStatusPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary',
        status: 'compacted',
        turn_id: 'turn-provider',
        provider: 'codex',
        source_surface: 'codex.thread_compacted',
        boundary_key: 'boundary-1',
      };

      handleCompactionStatus(payload, mockContext);

      expect(mockContext.state.compactionStatus).toMatchObject({
        activityId: 'compaction:boundary:boundary-1',
        phase: 'completed',
        message: 'Provider context compaction boundary recorded',
        turnId: 'turn-provider',
      });
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenCalledWith(
        mockContext.state.runId,
        expect.objectContaining({
          kind: 'compaction',
          activityId: 'compaction:boundary:boundary-1',
          phase: 'completed',
          provider: 'codex',
        }),
      );
    });

    it('uses provider operation identity across compacting and compacted boundary keys', () => {
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary',
        status: 'compacting',
        turn_id: 'turn-claude',
        provider: 'claude',
        source_surface: 'claude.status_compacting',
        boundary_key: 'claude:session-1:claude.status_compacting:operation-1:turn-claude',
        provider_session_id: 'session-1',
        provider_event_id: 'operation-1',
      }, mockContext);

      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary',
        status: 'compacted',
        turn_id: 'turn-claude',
        provider: 'claude',
        source_surface: 'claude.compact_boundary',
        boundary_key: 'claude:session-1:claude.compact_boundary:operation-1:turn-claude',
        provider_session_id: 'session-1',
        provider_event_id: 'operation-1',
        rotation_eligible: true,
      }, mockContext);

      const expectedActivityId = 'compaction:provider:claude:session-1:operation-1:turn-claude';
      expect(mockContext.state.compactionStatus).toMatchObject({
        activityId: expectedActivityId,
        phase: 'completed',
        provider: 'claude',
        providerEventId: 'operation-1',
        providerSessionId: 'session-1',
      });
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        1,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: expectedActivityId,
          phase: 'started',
          boundaryKey: 'claude:session-1:claude.status_compacting:operation-1:turn-claude',
        }),
      );
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        2,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: expectedActivityId,
          phase: 'completed',
          boundaryKey: 'claude:session-1:claude.compact_boundary:operation-1:turn-claude',
        }),
      );
    });

    it('ends a Claude compaction operation as failed with the provider error on the same row', () => {
      // Payload shapes emitted by the server's Claude compaction tracker (status → failed).
      const base = {
        kind: 'provider_compaction_boundary',
        runtime_kind: 'claude_agent_sdk',
        provider: 'claude',
        provider_session_id: 'session-1',
        provider_event_id: 'operation-2',
        provider_timestamp: null,
        turn_id: 'turn-claude',
        semantic_compaction: false,
      } as const;
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        ...base,
        status: 'compacting',
        source_surface: 'claude.status_compacting',
        boundary_key: 'claude:session-1:claude.status_compacting:operation-2:turn-claude',
        rotation_eligible: false,
      } as CompactionStatusPayload, mockContext);
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        ...base,
        status: 'failed',
        source_surface: 'claude.compaction_failed',
        boundary_key: 'claude:session-1:claude.compaction_failed:operation-2:turn-claude',
        rotation_eligible: false,
        error_message: 'API Error: Request was aborted.',
      } as CompactionStatusPayload, mockContext);

      const expectedActivityId = 'compaction:provider:claude:session-1:operation-2:turn-claude';
      expect(mockContext.state.compactionStatus).toMatchObject({
        activityId: expectedActivityId,
        phase: 'failed',
        errorMessage: 'API Error: Request was aborted.',
      });
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenCalledTimes(2);
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        1,
        mockContext.state.runId,
        expect.objectContaining({ activityId: expectedActivityId, phase: 'started' }),
      );
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        2,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: expectedActivityId,
          phase: 'failed',
          errorMessage: 'API Error: Request was aborted.',
        }),
      );
    });

    it('shows each AGY checkpoint (completed only, no started phase) as its own completed row', () => {
      // Payload shape emitted by the server's AGY checkpoint mapping (one event per compaction).
      const agyCheckpoint = (stepIndex: number, turnId: string, durationMs: number) => ({
        kind: 'provider_compaction_boundary', occurred_at: '2026-11-23T16:55:09.697Z',
        runtime_kind: 'antigravity_cli',
        provider: 'antigravity',
        source_surface: 'antigravity.checkpoint',
        boundary_key: `agy:conversation-1:checkpoint:${stepIndex}`,
        provider_session_id: 'conversation-1',
        provider_event_id: `checkpoint:${stepIndex}`,
        provider_timestamp: null,
        turn_id: turnId,
        status: 'compacted',
        trigger: 'auto',
        rotation_eligible: true,
        semantic_compaction: false,
        duration_ms: durationMs,
      }) as CompactionStatusPayload;

      handleCompactionStatus(agyCheckpoint(9, 'turn-5', 7293), mockContext);
      handleCompactionStatus(agyCheckpoint(18, 'turn-9', 6730), mockContext);

      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenCalledTimes(2);
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        1,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: 'compaction:provider:antigravity:conversation-1:checkpoint:9:turn-5',
          phase: 'completed',
          provider: 'antigravity',
          trigger: 'auto',
          rotationEligible: true,
          message: 'Provider context compaction boundary recorded',
        }),
      );
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        2,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: 'compaction:provider:antigravity:conversation-1:checkpoint:18:turn-9',
          phase: 'completed',
        }),
      );
      expect(mockContext.state.compactionStatus).toMatchObject({ phase: 'completed', providerEventId: 'checkpoint:18' });
    });

    it('ends an abandoned Codex compaction as failed on its started row', () => {
      // Payload shapes from the server's Codex projector: item/started, then the abandoned close
      // emitted when the turn ended before item/completed (interrupt).
      const base = {
        kind: 'provider_compaction_boundary',
        runtime_kind: 'codex_app_server',
        provider: 'codex',
        provider_thread_id: 'thread-1',
        provider_event_id: 'item-1',
        provider_timestamp: null,
        turn_id: 'turn-2',
        semantic_compaction: false,
        rotation_eligible: false,
      } as const;
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        ...base,
        status: 'compacting',
        source_surface: 'codex.context_compaction_started',
        boundary_key: 'codex:thread-1:item-1:started',
      } as CompactionStatusPayload, mockContext);
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        ...base,
        status: 'failed',
        source_surface: 'codex.context_compaction_abandoned',
        boundary_key: 'codex:thread-1:item-1:failed',
        error_message: 'Compaction interrupted before it completed (turn interrupted).',
      } as CompactionStatusPayload, mockContext);

      const expectedActivityId = 'compaction:provider:codex:thread-1:item-1:turn-2';
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenCalledTimes(2);
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        1,
        mockContext.state.runId,
        expect.objectContaining({ activityId: expectedActivityId, phase: 'started' }),
      );
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        2,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: expectedActivityId,
          phase: 'failed',
          errorMessage: 'Compaction interrupted before it completed (turn interrupted).',
        }),
      );
      expect(mockContext.state.compactionStatus).toMatchObject({ activityId: expectedActivityId, phase: 'failed' });
    });

    it('renders Grok automatic, abandoned and manual compactions as one row each', () => {
      // Payload shapes from the server's Grok builder (ACP converter pairs by operation id).
      const grok = (fields: Record<string, unknown>) => ({
        kind: 'provider_compaction_boundary', occurred_at: '2026-11-23T16:55:09.697Z',
        runtime_kind: 'grok_build',
        provider: 'grok',
        provider_session_id: 'session-1',
        provider_timestamp: null,
        semantic_compaction: false,
        ...fields,
      }) as CompactionStatusPayload;

      // Automatic compaction: started → completed on the same operation id.
      handleCompactionStatus(grok({ status: 'compacting', source_surface: 'grok.auto_compact_started',
        boundary_key: 'grok:session-1:started:47', provider_event_id: '47', turn_id: 'turn-2',
        rotation_eligible: false, trigger: 'auto' }), mockContext);
      handleCompactionStatus(grok({ status: 'compacted', source_surface: 'grok.auto_compact_completed',
        boundary_key: 'grok:session-1:completed:48', provider_event_id: '47', turn_id: 'turn-2',
        rotation_eligible: true, trigger: 'auto', pre_tokens: 29164, post_tokens: 12259, duration_ms: 15000 }), mockContext);
      // Interrupted automatic compaction: started → abandoned (failed) on the same id.
      handleCompactionStatus(grok({ status: 'compacting', source_surface: 'grok.auto_compact_started',
        boundary_key: 'grok:session-1:started:50', provider_event_id: '50', turn_id: 'turn-3',
        rotation_eligible: false, trigger: 'auto' }), mockContext);
      handleCompactionStatus(grok({ status: 'failed', source_surface: 'grok.compaction_abandoned',
        boundary_key: 'grok:session-1:failed:50', provider_event_id: '50', turn_id: 'turn-3',
        rotation_eligible: false, trigger: 'auto',
        error_message: 'Turn was interrupted before the compaction completed.' }), mockContext);
      // Manual /compact: completion only.
      handleCompactionStatus(grok({ status: 'compacted', source_surface: 'grok.auto_compact_completed',
        boundary_key: 'grok:session-1:completed:84', provider_event_id: '84', turn_id: 'turn-4',
        rotation_eligible: true, trigger: 'manual', pre_tokens: 32537, post_tokens: 21637 }), mockContext);

      const calls = mockActivityStore.upsertCompactionActivity.mock.calls.map((call) => call[1]);
      expect(calls.map((activity) => [activity.activityId, activity.phase])).toEqual([
        ['compaction:provider:grok:session-1:47:turn-2', 'started'],
        ['compaction:provider:grok:session-1:47:turn-2', 'completed'],
        ['compaction:provider:grok:session-1:50:turn-3', 'started'],
        ['compaction:provider:grok:session-1:50:turn-3', 'failed'],
        ['compaction:provider:grok:session-1:84:turn-4', 'completed'],
      ]);
      expect(calls[3]).toMatchObject({ errorMessage: 'Turn was interrupted before the compaction completed.' });
      expect(new Set(calls.map((activity) => activity.activityId)).size).toBe(3);
    });

    it('reuses a previous active provider row before falling back to a new boundary key', () => {
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary',
        status: 'compacting',
        turn_id: 'turn-provider-active',
        provider: 'claude',
        source_surface: 'claude.status_compacting',
        boundary_key: 'status-boundary',
      }, mockContext);

      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary',
        status: 'compacted',
        turn_id: 'turn-provider-active',
        provider: 'claude',
        source_surface: 'claude.compact_boundary',
        boundary_key: 'completed-boundary',
      }, mockContext);

      expect(mockContext.state.compactionStatus).toMatchObject({
        activityId: 'compaction:boundary:status-boundary',
        phase: 'completed',
      });
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        2,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: 'compaction:boundary:status-boundary',
          phase: 'completed',
          boundaryKey: 'completed-boundary',
        }),
      );
    });

    it('does not merge provider boundaries into an active semantic compaction row', () => {
      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        phase: 'requested',
        turn_id: 'turn-shared',
        compaction_operation_id: 'semantic-operation-1',
        requested_turn_id: 'turn-shared',
      }, mockContext);

      handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
        kind: 'provider_compaction_boundary',
        status: 'compacted',
        turn_id: 'turn-shared',
        provider: 'claude',
        source_surface: 'claude.compact_boundary',
        boundary_key: 'provider-boundary-1',
      }, mockContext);

      expect(mockContext.state.compactionStatus).toMatchObject({
        activityId: 'compaction:boundary:provider-boundary-1',
        phase: 'completed',
        provider: 'claude',
      });
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        1,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: 'compaction:operation:semantic-operation-1',
          phase: 'requested',
        }),
      );
      expect(mockActivityStore.upsertCompactionActivity).toHaveBeenNthCalledWith(
        2,
        mockContext.state.runId,
        expect.objectContaining({
          activityId: 'compaction:boundary:provider-boundary-1',
          phase: 'completed',
        }),
      );
    });
  });

  describe('handleTurnCompleted', () => {
    it('marks last AI message as complete without owning send state', () => {
      const aiMsg = { type: 'ai', isComplete: false };
      mockContext.conversation.messages.push(aiMsg);

      const payload: TurnLifecyclePayload = { turn_id: 'turn-1' };
      handleTurnCompleted(payload, mockContext);

      expect(aiMsg.isComplete).toBe(true);
    });
  });

  describe('handleTurnInterrupted', () => {
    it('terminalizes pending approval tool rows without owning send state', () => {
      const toolSegment = {
        type: 'tool_call',
        invocationId: 'inv-pending',
        toolName: 'approval_tool',
        arguments: {},
        status: 'awaiting-approval',
        logs: [],
        result: null,
        error: null,
      };
      const aiMsg = { type: 'ai', isComplete: false, segments: [toolSegment] };
      mockContext.conversation.messages.push(aiMsg);

      const payload: TurnLifecyclePayload = {
        turn_id: 'turn-1',
        reason: 'user_interrupt',
        interrupted: true,
      };
      handleTurnInterrupted(payload, mockContext);

      expect(toolSegment.status).toBe('interrupted');
      expect(toolSegment.error).toBe('user_interrupt');
      expect(aiMsg.isComplete).toBe(true);
      expect(mockActivityStore.updateToolActivityStatus).toHaveBeenCalledWith(
        mockContext.state.runId,
        'inv-pending',
        'interrupted',
      );
      expect(mockActivityStore.setToolActivityResult).toHaveBeenCalledWith(
        mockContext.state.runId,
        'inv-pending',
        null,
        'user_interrupt',
      );
    });
  });

  describe('handleError', () => {
    it('adds error segment without owning send state', () => {
      const payload: ErrorPayload = { occurred_at: '2026-11-23T16:55:09.697Z', code: 'TEST_ERR', message: 'Something went wrong', error_scope: null, error_effect: null, turn_id: null };
      handleError(payload, mockContext);

      const lastMsg = mockContext.conversation.messages[0];
      expect(lastMsg).toBeDefined();
      expect(lastMsg.segments).toHaveLength(1);
      expect(lastMsg.segments[0]).toEqual({
        type: 'error',
        code: 'TEST_ERR',
        message: 'Something went wrong'
      });
    });

    it('terminalizes an identified active segment before adding a direct error', () => {
      const textSegment = { type: 'text', content: 'partial' } as any;
      setStreamSegmentIdentity(textSegment, 'turn-1', 'text-1', 'text');
      mockContext.conversation.messages.push({
        type: 'ai',
        isComplete: false,
        segments: [textSegment],
      });

      handleError({ occurred_at: '2026-11-23T16:55:09.697Z', code: 'STREAM_ERROR', message: 'stream failed', error_scope: null, error_effect: null, turn_id: null }, mockContext);

      expect(getStreamSegmentIdentity(textSegment)?.presentationComplete).toBe(true);
      expect(mockContext.conversation.messages[0].isComplete).toBe(true);
    });

    it('suppresses error segment for tool execution errors and updates tool segment', () => {
      const toolSegment = {
        type: 'tool_call',
        invocationId: 'inv-123',
        toolName: 'read_file',
        arguments: {},
        status: 'executing',
        logs: [],
        result: null,
        error: null,
      };

      const aiMsg = { type: 'ai', isComplete: false, segments: [toolSegment] };
      mockContext.conversation.messages.push(aiMsg);
      mockContext.__segmentsById = { 'inv-123': toolSegment };

      const payload: ErrorPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        code: 'TOOL_ERROR',
        message: "Error executing tool 'read_file' (ID: inv-123): failed to read file",
        error_scope: null,
        error_effect: null,
        turn_id: null,
      };

      handleError(payload, mockContext);

      expect(aiMsg.segments).toHaveLength(1);
      expect(toolSegment.status).toBe('error');
      expect(toolSegment.error).toBe(payload.message);
      expect(mockActivityStore.updateToolActivityToolName).toHaveBeenCalledWith(
        mockContext.state.runId,
        'inv-123',
        'read_file',
      );
      expect(aiMsg.isComplete).toBe(true);
    });

    it('terminalizes open tool segments on generic stream errors', () => {
      const toolSegment = {
        type: 'tool_call',
        invocationId: 'inv-partial',
        toolName: 'search_web',
        arguments: {},
        status: 'parsing',
        logs: [],
        result: null,
        error: null,
      };

      const aiMsg = { type: 'ai', isComplete: false, segments: [toolSegment] };
      mockContext.conversation.messages.push(aiMsg);

      const payload: ErrorPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        code: 'LLM_STREAM_ERROR',
        message: 'stream exploded',
        error_scope: null,
        error_effect: null,
        turn_id: null,
      };

      handleError(payload, mockContext);

      expect(toolSegment.status).toBe('error');
      expect(toolSegment.error).toBe('stream exploded');
      expect(toolSegment.result).toBeNull();
      expect(aiMsg.segments).toHaveLength(2);
      expect(aiMsg.segments[1]).toEqual({
        type: 'error',
        code: 'LLM_STREAM_ERROR',
        message: 'stream exploded',
      });
      expect(aiMsg.isComplete).toBe(true);
      expect(mockActivityStore.updateToolActivityStatus).toHaveBeenCalledWith(
        mockContext.state.runId,
        'inv-partial',
        'error',
      );
      expect(mockActivityStore.setToolActivityResult).toHaveBeenCalledWith(
        mockContext.state.runId,
        'inv-partial',
        null,
        'stream exploded',
      );
    });
  });
});
