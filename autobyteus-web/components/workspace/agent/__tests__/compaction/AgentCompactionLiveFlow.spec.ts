import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import AgentEventMonitor from '../../AgentEventMonitor.vue';
import { handleCompactionStatus } from '~/services/agentStreaming/handlers/agentStatusHandler';
import { handleSegmentStart } from '~/services/agentStreaming/handlers/segmentHandler';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { Conversation } from '~/types/conversation';

let pinia: Pinia;

const createConversation = (id: string): Conversation => ({
  id,
  createdAt: '2026-05-31T10:00:00.000Z',
  updatedAt: '2026-05-31T10:00:00.000Z',
  messages: [
    {
      type: 'user',
      text: 'Summarize the state.',
      timestamp: new Date('2026-05-31T10:00:01.000Z'),
    },
  ],
});

const createContext = (runId: string, conversation: Conversation) => ({
  state: {
    runId,
    conversation,
    compactionStatus: null,
  },
  conversation,
  submissionPending: false,
  config: {},
});

const mountMonitor = (conversation: Conversation, runId: string) => mount(AgentEventMonitor, {
  props: {
    conversation,
    runId,
    agentName: 'Validation Agent',
    browseSubject: { kind: 'run' as const, runId },
  },
  global: {
    plugins: [pinia],
    stubs: {
      AgentUserInputForm: { template: '<div data-testid="agent-input-stub" />' },
      UserMessage: {
        props: ['message'],
        template: '<div data-testid="user-message">{{ message.text }}</div>',
      },
      AIMessage: {
        props: ['runId'],
        template: '<div data-testid="ai-message">{{ runId }}</div>',
      },
      Icon: { template: '<span data-testid="icon-stub" />' },
    },
  },
});

describe('AgentEventMonitor live compaction flow', () => {
  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
  });

  it('renders a live single-agent compaction status as an in-feed row from the streaming handler', () => {
    const conversation = createConversation('run-live-1');
    const context = createContext('run-live-1', conversation);

    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'failed',
      turn_id: 'turn-live-1',
      error_message: 'Compaction failed, so the agent continues with its full history. It will try again when the prompt reaches about 769,427 tokens. [invalid_summary] Summary requires the 9 exact headings in the approved order.',
    }, context as any);

    const wrapper = mountMonitor(conversation, 'run-live-1');
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');

    expect(feed.find('[data-testid="compaction-status-row"]').exists()).toBe(true);
    expect(feed.text()).toContain('Compaction failed, so the agent continues with its full history. It will try again when the prompt reaches about 769,427 tokens. [invalid_summary] Summary requires the 9 exact headings in the approved order.');
    expect(feed.text()).toContain('Turn: turn-live-1');
    expect(wrapper.html()).not.toContain('compaction-status-banner');
  });

  it('keeps requested compaction out of the center feed while preserving the Activity lifecycle row', () => {
    const conversation = createConversation('run-requested-hidden');
    const context = createContext('run-requested-hidden', conversation);

    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'requested',
      turn_id: 'turn-requested',
      compaction_operation_id: 'operation-requested-hidden',
      requested_turn_id: 'turn-requested',
    }, context as any);

    const store = useAgentActivityStore();
    const activities = store.getCompactionActivities('run-requested-hidden');
    expect(activities).toHaveLength(1);
    expect(activities[0]).toMatchObject({
      activityId: 'compaction:operation:operation-requested-hidden',
      phase: 'requested',
      message: 'Compaction queued',
      centerTimelineTimestamp: null,
    });

    const wrapper = mountMonitor(conversation, 'run-requested-hidden');
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');

    expect(feed.find('[data-testid="compaction-status-row"]').exists()).toBe(false);
    expect(feed.text()).not.toContain('Compaction queued');
  });

  it('uses explicit run identity so focused team-member compaction rows do not leak across conversations', () => {
    const professorConversation = createConversation('team-run-1::Professor');
    const studentConversation = createConversation('team-run-1::Student');
    const professorContext = createContext('professor-run-1', professorConversation);
    const studentContext = createContext('student-run-1', studentConversation);

    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'failed',
      turn_id: 'turn-professor',
      error_message: 'Professor compaction failed',
    }, professorContext as any);
    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'failed',
      turn_id: 'turn-student',
      error_message: 'Student compaction failed',
    }, studentContext as any);

    const wrapper = mountMonitor(professorConversation, 'professor-run-1');
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');

    expect(feed.find('[data-testid="compaction-status-row"]').exists()).toBe(true);
    expect(feed.text()).toContain('Professor compaction failed');
    expect(feed.text()).not.toContain('Student compaction failed');
  });

  it('updates one direct summary compaction row across requested, started, and failed events', () => {
    const conversation = createConversation('run-native-deferred');
    const context = createContext('run-native-deferred', conversation);

    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'requested',
      turn_id: 'turn-2',
      compaction_operation_id: 'operation-native-1',
      requested_turn_id: 'turn-2',
      selected_block_count: null,
      compacted_block_count: null,
    }, context as any);
    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'started',
      turn_id: 'turn-3',
      compaction_operation_id: 'operation-native-1',
      requested_turn_id: 'turn-2',
      execution_turn_id: 'turn-3',
      selected_block_count: 4,
      compacted_block_count: null,
      compaction_invocation_id: 'child-run-1',
      summarizer_provider: 'openai',
    }, context as any);
    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'failed',
      turn_id: 'turn-3',
      compaction_operation_id: 'operation-native-1',
      requested_turn_id: 'turn-2',
      execution_turn_id: 'turn-3',
      selected_block_count: 4,
      compacted_block_count: null,
      compaction_invocation_id: 'child-run-1',
      summarizer_provider: 'openai',
      error_message: 'Memory compaction failed before dispatch',
    }, context as any);

    const store = useAgentActivityStore();
    const activities = store.getCompactionActivities('run-native-deferred');
    expect(activities).toHaveLength(1);
    expect(activities[0]).toMatchObject({
      activityId: 'compaction:operation:operation-native-1',
      phase: 'failed',
      turnId: 'turn-3',
      compactionOperationId: 'operation-native-1',
      requestedTurnId: 'turn-2',
      executionTurnId: 'turn-3',
      compactionInvocationId: 'child-run-1',
      summarizerProvider: 'openai',
      errorMessage: 'Memory compaction failed before dispatch',
    });

    const wrapper = mountMonitor(conversation, 'run-native-deferred');
    const rows = wrapper.findAll('[data-testid="compaction-status-row"]');
    expect(rows).toHaveLength(1);
    expect(rows[0].text()).toContain('Memory compaction failed before dispatch');
    expect(rows[0].text()).toContain('Turn: turn-3');
  });

  // Since 6908ccff4 only provider-native compaction closes the block; direct memory compaction keeps it open
  // (covered in agentStatusHandler.spec.ts).
  it('closes only the current visual AI block on execution-phase provider compaction so continuation starts a new block', () => {
    const conversation = createConversation('run-split-ai-block');
    const context = createContext('run-split-ai-block', conversation);

    handleSegmentStart({ occurred_at: '2026-11-23T16:55:09.697Z',
      id: 'segment-before-compaction',
      turn_id: 'turn-1',
      segment_type: 'text',
    }, context as any);

    const firstAIMessage = conversation.messages[1];
    expect(firstAIMessage?.type).toBe('ai');
    if (firstAIMessage?.type !== 'ai') {
      throw new Error('expected first AI message');
    }
    expect(firstAIMessage.isComplete).toBe(false);

    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'requested',
      provider: 'codex',
      compaction_operation_id: 'operation-split-ai-block',
      requested_turn_id: 'turn-1',
    }, context as any);
    expect(firstAIMessage.isComplete).toBe(false);

    handleCompactionStatus({ occurred_at: '2026-11-23T16:55:09.697Z',
      phase: 'started',
      provider: 'codex',
      compaction_operation_id: 'operation-split-ai-block',
      requested_turn_id: 'turn-1',
      execution_turn_id: 'turn-2',
    }, context as any);
    expect(firstAIMessage.isComplete).toBe(true);

    handleSegmentStart({ occurred_at: '2026-11-23T16:55:09.697Z',
      id: 'segment-after-compaction',
      turn_id: 'turn-2',
      segment_type: 'text',
    }, context as any);

    expect(conversation.messages).toHaveLength(3);
    const secondAIMessage = conversation.messages[2];
    expect(secondAIMessage?.type).toBe('ai');
    if (secondAIMessage?.type !== 'ai') {
      throw new Error('expected second AI message');
    }
    expect(secondAIMessage.isComplete).toBe(false);
    expect(secondAIMessage.segments).toHaveLength(1);
  });
});
