import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, reactive } from 'vue';
import { Icon } from '@iconify/vue';
import AgentConversationFeed from '../../AgentConversationFeed.vue';
import { createPinia, setActivePinia } from 'pinia';
import { applyEarlierHistoryPage } from '~/services/agentStreaming/earlierHistory';
import { foldHistory, historyFrame } from '~/test-support/historyFrames';

const emptyConversation = (id: string) => ({
  id,
  createdAt: '2026-03-07T00:00:00.000Z',
  updatedAt: '2026-03-07T00:00:00.000Z',
  messages: [],
}) as any;

/** A conversation of the person's rows, each with its own id (a row's key is its identity, autobyteus-688 C-4). */
const conversationOfUsers = (id: string, messageIds: string[]) => ({
  ...emptyConversation(id),
  messages: messageIds.map((messageId) => ({ type: 'user', text: messageId, timestamp: new Date(0), messageId })),
}) as any;

const defineFeedGeometry = (element: HTMLElement, scrollTop = 120) => {
  Object.defineProperties(element, {
    scrollHeight: { configurable: true, value: 1_000 },
    clientHeight: { configurable: true, value: 400 },
    offsetWidth: { configurable: true, value: 300 },
    clientWidth: { configurable: true, value: 280 },
    scrollTop: { configurable: true, writable: true, value: scrollTop },
  });
  element.getBoundingClientRect = () => ({
    x: 0, y: 0, left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400,
    toJSON: () => ({}),
  });
};

const dispatchTrusted = (
  element: HTMLElement,
  type: string,
  properties: Record<string, unknown> = {},
) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'isTrusted', { configurable: true, value: true });
  for (const [key, value] of Object.entries(properties)) {
    Object.defineProperty(event, key, { configurable: true, value });
  }
  element.dispatchEvent(event);
};

const iconStub = { template: '<svg data-testid="stub-icon" />' };

const sortedClasses = (element: Element): string[] => Array.from(element.classList).sort();

const computedStyles = (element: Element, properties: string[]): Record<string, string> => {
  const style = window.getComputedStyle(element);
  return Object.fromEntries(properties.map(property => [property, style.getPropertyValue(property)]));
};

const returnArrowSignature = (container: Element) => {
  const target = container.querySelector<HTMLButtonElement>('[data-testid="event-monitor-jump-to-latest"]');
  const surface = target?.querySelector<HTMLSpanElement>('span');
  const glyph = target?.querySelector<SVGElement>('svg');
  if (!target || !surface || !glyph) throw new Error('Expected complete jump-to-latest control');
  return {
    targetClasses: sortedClasses(target),
    surfaceClasses: sortedClasses(surface),
    // The glyph's own layout classes; Iconify adds its markers (`iconify`, `iconify--<prefix>`) once the icon is drawn from
    // the local bundle (autobyteus-279).
    glyphClasses: sortedClasses(glyph).filter((name) => !name.startsWith('iconify')),
    targetStyles: computedStyles(target, ['position', 'bottom', 'left', 'transform', 'width', 'height']),
    surfaceStyles: computedStyles(surface, ['width', 'height', 'background-color', 'border-color', 'box-shadow', 'color']),
    glyphStyles: computedStyles(glyph, ['width', 'height', 'color']),
    type: target.type,
    accessibleName: target.getAttribute('aria-label'),
    title: target.getAttribute('title'),
    text: target.textContent,
    glyphViewBox: glyph.getAttribute('viewBox'),
    hasTooltipOrBadge: Boolean(target.querySelector('[role="tooltip"], [data-badge], .badge')),
  };
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const mockAnimationFramesWithTimers = () => {
  const implementation = (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 16) as unknown as number;
  vi.stubGlobal('requestAnimationFrame', implementation);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(implementation);
};

describe('AgentConversationFeed', () => {
  it('keeps the latest across a resize before the observer runs, without pulling a reader down', async () => {
    let resize!: () => void;
    const disconnect = vi.fn();
    vi.stubGlobal('ResizeObserver', class {
      constructor(private callback: () => void) {}
      observe(el: HTMLElement) { if (el.classList.contains('conv-feed')) resize = this.callback; }
      disconnect = disconnect;
    });
    const wrapper = mount(AgentConversationFeed, { props: { conversation: emptyConversation('room') } });
    await nextTick();
    const feed = wrapper.get<HTMLElement>('.conv-feed');
    defineFeedGeometry(feed.element, 600);
    expect(resize).toBeUndefined();
    await wrapper.setProps({ keepLatestInView: true });
    Object.defineProperty(feed.element, 'clientHeight', { configurable: true, value: 300 });
    await feed.trigger('scroll'); // the growing box caused a scroll before the observer's turn
    resize();
    expect(feed.element.scrollTop).toBe(1000);
    feed.element.scrollTop = 100;
    await feed.trigger('scroll');
    Object.defineProperty(feed.element, 'clientHeight', { configurable: true, value: 400 });
    resize();
    expect(feed.element.scrollTop).toBe(100);
    expect(wrapper.emitted('load-earlier')).toBeUndefined();
    await wrapper.setProps({ keepLatestInView: false });
    expect(disconnect).toHaveBeenCalled();
    wrapper.unmount();
  });

  it('renders canonical user and ai message components in order', () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        conversation: {
          id: 'team-1::professor',
          createdAt: '2026-03-07T00:00:00.000Z',
          updatedAt: '2026-03-07T00:00:00.000Z',
          agentName: 'Professor',
          messages: [
            {
              type: 'user',
              text: 'cool. did you get answer?',
              timestamp: new Date('2026-03-07T00:00:00.000Z'),
            },
            {
              type: 'ai',
              text: '',
              timestamp: new Date('2026-03-07T00:00:01.000Z'),
              isComplete: false,
              segments: [
                {
                  type: 'text',
                  content: 'Based on the tool execution I have enough information to respond.',
                },
              ],
            },
          ],
        } as any,
        agentName: 'Professor',
      },
      global: {
        stubs: {
          UserMessage: {
            props: ['message'],
            template: '<div data-test="user-message">{{ message.text }}</div>',
          },
          AIMessage: {
            props: ['message'],
            template: '<div data-test="ai-message">{{ message.segments[0].content }}</div>',
          },
        },
      },
    });

    const renderedMessages = wrapper.findAll('[data-test]');
    expect(renderedMessages).toHaveLength(2);
    expect(renderedMessages[0].attributes('data-test')).toBe('user-message');
    expect(renderedMessages[1].attributes('data-test')).toBe('ai-message');
    expect(wrapper.text()).toContain('cool. did you get answer?');
    expect(wrapper.text()).toContain('Based on the tool execution I have enough information to respond.');
    expect(wrapper.get('[data-testid="agent-conversation-feed"]').classes()).toEqual(expect.arrayContaining([
      'h-full',
      'min-h-0',
      'overflow-y-auto',
    ]));
  });

  it('passes explicit run id to AI messages when it differs from conversation id', () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        runId: 'member-run-1',
        conversation: {
          id: 'team-run-1::professor',
          createdAt: '2026-03-07T00:00:00.000Z',
          updatedAt: '2026-03-07T00:00:00.000Z',
          messages: [
            {
              type: 'ai',
              text: '',
              timestamp: new Date('2026-03-07T00:00:01.000Z'),
              isComplete: true,
              segments: [{ type: 'text', content: 'hi' }],
            },
          ],
        } as any,
      },
      global: {
        stubs: {
          AIMessage: {
            props: ['runId'],
            template: '<div data-test="ai-message">{{ runId }}</div>',
          },
        },
      },
    });

    expect(wrapper.get('[data-test="ai-message"]').text()).toBe('member-run-1');
  });

  it('forwards explicit Event Monitor file actions without bypassing the recent presentation feed', async () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        enableEventMonitorFileActions: true,
        conversation: {
          id: 'run-file-action',
          createdAt: '2026-03-07T00:00:00.000Z',
          updatedAt: '2026-03-07T00:00:01.000Z',
          messages: [{
            type: 'ai',
            text: '',
            timestamp: new Date('2026-03-07T00:00:01.000Z'),
            isComplete: true,
            segments: [{ type: 'text', content: 'Open /tmp/report.md' }],
          }],
        } as any,
      },
      global: {
        stubs: {
          AIMessage: {
            name: 'AIMessage',
            props: ['enableEventMonitorFileActions'],
            emits: ['file-path-action'],
            template: '<div data-test="ai-message" />',
          },
        },
      },
    });
    const aiMessage = wrapper.findComponent({ name: 'AIMessage' });
    const action = { normalizedCandidate: '/tmp/report.md' } as any;

    expect(aiMessage.props('enableEventMonitorFileActions')).toBe(true);
    aiMessage.vm.$emit('file-path-action', action);
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('file-path-action')).toEqual([[action]]);
  });

  it('can hide token-cost and total-usage metadata for smaller tiles', () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        conversation: {
          id: 'team-1::professor',
          createdAt: '2026-03-07T00:00:00.000Z',
          updatedAt: '2026-03-07T00:00:00.000Z',
          agentName: 'Professor',
          messages: [
            {
              type: 'user',
              text: 'hello',
              timestamp: new Date('2026-03-07T00:00:00.000Z'),
              promptTokens: 12,
              promptCost: 0.0012,
            },
            {
              type: 'ai',
              text: '',
              timestamp: new Date('2026-03-07T00:00:01.000Z'),
              isComplete: true,
              completionTokens: 24,
              completionCost: 0.0034,
              segments: [
                { type: 'text', content: 'hi' },
              ],
            },
          ],
        } as any,
        showTokenCosts: false,
        showTotalUsage: false,
      },
      global: {
        stubs: {
          UserMessage: { template: '<div />' },
          AIMessage: { template: '<div />' },
        },
      },
    });

    expect(wrapper.text()).not.toContain('tokens / $');
    expect(wrapper.text()).not.toContain('Total:');
  });

  it('renders compaction status rows inside the conversation feed by timestamp', () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        conversation: {
          id: 'run-1',
          createdAt: '2026-03-07T00:00:00.000Z',
          updatedAt: '2026-03-07T00:00:00.000Z',
          messages: [
            {
              type: 'user',
              text: 'before',
              timestamp: new Date('2026-03-07T00:00:00.000Z'),
            },
            {
              type: 'ai',
              text: '',
              timestamp: new Date('2026-03-07T00:00:02.000Z'),
              isComplete: true,
              segments: [{ type: 'text', content: 'after' }],
            },
          ],
        } as any,
        compactionActivities: [
          {
            kind: 'compaction',
            activityId: 'compaction:task:1',
            phase: 'completed',
            message: 'Memory compacted',
            timestamp: new Date('2026-03-07T00:00:01.000Z'),
            updatedAt: new Date('2026-03-07T00:00:01.000Z'),
            centerTimelineTimestamp: new Date('2026-03-07T00:00:01.000Z'),
          },
        ],
      },
      global: {
        stubs: {
          UserMessage: {
            props: ['message'],
            template: '<div data-test="user-message">{{ message.text }}</div>',
          },
          AIMessage: {
            props: ['message'],
            template: '<div data-test="ai-message">{{ message.segments[0].content }}</div>',
          },
          CompactionStatusRow: {
            props: ['activity'],
            template: '<div data-test="compaction-row">{{ activity.message }}</div>',
          },
        },
      },
    });

    expect(wrapper.findAll('[data-test]').map((node) => node.attributes('data-test'))).toEqual([
      'user-message',
      'compaction-row',
      'ai-message',
    ]);
  });

  it('hides requested compaction rows and orders execution rows by center timeline timestamp', () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        conversation: {
          id: 'run-2',
          createdAt: '2026-03-07T00:00:00.000Z',
          updatedAt: '2026-03-07T00:00:05.000Z',
          messages: [
            {
              type: 'ai',
              text: '',
              timestamp: new Date('2026-03-07T00:00:02.000Z'),
              isComplete: true,
              segments: [{ type: 'text', content: 'tool result visible first' }],
            },
            {
              type: 'ai',
              text: '',
              timestamp: new Date('2026-03-07T00:00:04.000Z'),
              isComplete: false,
              segments: [{ type: 'text', content: 'post-compaction continuation' }],
            },
          ],
        } as any,
        compactionActivities: [
          {
            kind: 'compaction',
            activityId: 'compaction:operation:queued',
            phase: 'requested',
            message: 'Compaction queued',
            timestamp: new Date('2026-03-07T00:00:01.000Z'),
            updatedAt: new Date('2026-03-07T00:00:01.000Z'),
            centerTimelineTimestamp: null,
          },
          {
            kind: 'compaction',
            activityId: 'compaction:operation:executing',
            phase: 'completed',
            message: 'Memory compacted',
            timestamp: new Date('2026-03-07T00:00:00.000Z'),
            updatedAt: new Date('2026-03-07T00:00:03.000Z'),
            centerTimelineTimestamp: new Date('2026-03-07T00:00:03.000Z'),
          },
        ],
      },
      global: {
        stubs: {
          AIMessage: {
            props: ['message'],
            template: '<div data-test="ai-message">{{ message.segments[0].content }}</div>',
          },
          CompactionStatusRow: {
            props: ['activity'],
            template: '<div data-test="compaction-row">{{ activity.message }}</div>',
          },
        },
      },
    });

    expect(wrapper.findAll('[data-test]').map((node) => node.text())).toEqual([
      'tool result visible first',
      'Memory compacted',
      'post-compaction continuation',
    ]);
    expect(wrapper.text()).not.toContain('Compaction queued');
  });

  it('shows one compact non-visually-named jump action only for a post-baseline visible revision while non-pinned', async () => {
    const conversation = {
      id: 'run-scroll',
      createdAt: '2026-03-07T00:00:00.000Z',
      updatedAt: '2026-03-07T00:00:00.000Z',
      messages: [{ type: 'user', text: 'first', timestamp: new Date() }],
    } as any;
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation, presentationRevision: 0 },
      attachTo: document.body,
      global: {
        stubs: { UserMessage: { template: '<div />' }, Icon: iconStub },
        mocks: { $t: () => 'Jump to latest activity' },
      },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');
    Object.defineProperties(feed.element, {
      scrollHeight: { configurable: true, value: 1000 },
      clientHeight: { configurable: true, value: 400 },
      scrollTop: { configurable: true, writable: true, value: 100 },
    });
    await feed.trigger('scroll');

    await wrapper.setProps({ presentationRevision: 1 });
    const jump = wrapper.get('[data-testid="event-monitor-jump-to-latest"]');
    expect(jump.text()).toBe('');
    expect(jump.attributes('aria-label')).toBe('Jump to latest activity');
    expect(jump.attributes('title')).toBeUndefined();
    expect(jump.classes()).toEqual(expect.arrayContaining(['absolute', 'bottom-2', 'left-1/2', '-translate-x-1/2', 'h-11', 'w-11']));
    expect(jump.classes()).not.toContain('right-2');
    expect(jump.get('span').classes()).toEqual(expect.arrayContaining(['h-9', 'w-9']));

    await jump.trigger('click');
    expect(wrapper.find('button').exists()).toBe(false);
    expect((feed.element as HTMLElement).scrollTop).toBe(1000);

    await wrapper.setProps({ presentationRevision: 0 });
    expect(wrapper.find('button').exists()).toBe(false);
    wrapper.unmount();
  });

  // DC-007 (autobyteus-279, REQ-009): your own send moves the view to your message and follows the reply, even when you had
  // scrolled up to read; activity you did not cause still waits behind "Jump to latest".
  it('moves to your own new message from anywhere, but leaves others\' activity behind Jump to latest', async () => {
    const conversation = {
      id: 'run-own-send', createdAt: '2026-03-07T00:00:00.000Z', updatedAt: '2026-03-07T00:00:00.000Z',
      messages: [{ type: 'user', text: 'first', timestamp: new Date() }, { type: 'ai', segments: [], timestamp: new Date(), isComplete: true }],
    } as any;
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation, presentationRevision: 0 },
      attachTo: document.body,
      global: { stubs: { UserMessage: { template: '<div />' }, AIMessage: { template: '<div />' }, Icon: iconStub }, mocks: { $t: () => 'Jump to latest activity' } },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');
    Object.defineProperties(feed.element, {
      scrollHeight: { configurable: true, value: 1000 },
      clientHeight: { configurable: true, value: 400 },
      scrollTop: { configurable: true, writable: true, value: 100 },
    });
    await feed.trigger('scroll');
    await wrapper.setProps({ presentationRevision: 1 });
    expect(wrapper.find('[data-testid="event-monitor-jump-to-latest"]').exists()).toBe(true);
    expect((feed.element as HTMLElement).scrollTop).toBe(100);

    await wrapper.setProps({ conversation: { ...conversation, messages: [...conversation.messages, { type: 'user', text: 'mine', timestamp: new Date() }] } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((feed.element as HTMLElement).scrollTop).toBe(1000);
    expect(wrapper.find('[data-testid="event-monitor-jump-to-latest"]').exists()).toBe(false);
    wrapper.unmount();
  });

  // autobyteus-685 D1 (677 FU-001) carried by autobyteus-688: an earlier page is history frames folded into the one
  // conversation (C-4), so a stored notice reaches the feed as its own row, through the latest feed's notice component.
  it('shows an earlier page\'s stored notices each as its own row, labelled as the latest feed labels them (autobyteus-685 D1)', () => {
    setActivePinia(createPinia());
    const view = foldHistory('run-earlier-notices', [historyFrame.turnStarted('t-latest', 9),
      historyFrame.user({ turnId: 't-latest', messageId: 'm-latest', content: 'latest', ts: 9 })]);
    applyEarlierHistoryPage(view, { earlier: null, frames: [
      historyFrame.turnStarted('t-1', 1),
      historyFrame.notice({ turnId: 't-1', messageId: 'n-delegation', senderId: 'system.task_delegation', content: 'Synthetic work packet.', ts: 1 }),
      ...historyFrame.segment({ turnId: 't-1', id: 's-1', content: 'On it.', ts: 2 }),
      historyFrame.notice({ turnId: 't-1', messageId: 'n-background', senderId: 'system.background_task_notifier',
        content: 'Background task synthetic-1 finished.', ts: 3 }),
      historyFrame.turnCompleted('t-1', 3),
    ] });
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: view.state.conversation },
      global: { stubs: { Icon: iconStub }, mocks: { $t: (key: string) => key } },
    });
    const rows = wrapper.findAll('.conv-row');
    expect(rows.map((row) => row.attributes('data-speaker'))).toEqual(['system', 'agent', 'system', 'user']);
    const labels = wrapper.findAll('[data-testid="system-task-notification-label"]').map((label) => label.text());
    expect(labels).toEqual(['New task', 'Background tasks finished']);
    expect(rows[2]!.get('[data-testid="system-task-notification-body"]').text()).toContain('Background task synthetic-1 finished.');
    wrapper.unmount();
  });

  // autobyteus-688 DEC-006: with earlier pages loaded, the arrow returns the view to its latest edge (its window).
  it('keeps one native icon-only return action while away from the latest with earlier pages, in every read state', async () => {
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: emptyConversation('run-pages-exit'), earlierPagesLoaded: true },
      attachTo: document.body,
      global: {
        stubs: { Icon: iconStub },
        mocks: { $t: () => 'Jump to latest activity' },
      },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
    defineFeedGeometry(feed, 100);
    feed.dispatchEvent(new Event('scroll'));
    await nextTick();

    for (const state of ['idle', 'error', 'loading', 'renewing'] as const) {
      await wrapper.setProps({ historyState: state });
      const exit = wrapper.get('[data-testid="event-monitor-jump-to-latest"]');
      expect(exit.element.tagName).toBe('BUTTON');
      expect(exit.attributes('type')).toBe('button');
      expect(exit.classes()).toContain('focus-visible:ring-2');
      expect(exit.text()).toBe('');
      expect(exit.attributes('aria-label')).toBe('Jump to latest activity');
      expect(exit.attributes('title')).toBeUndefined();
    }

    const exit = wrapper.get('[data-testid="event-monitor-jump-to-latest"]');
    (exit.element as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(exit.element);
    await exit.trigger('click');
    expect(wrapper.emitted('back-to-latest')).toHaveLength(1);
    wrapper.unmount();
  });

  it('keeps one exact centered neutral arrow signature across ordinary, earlier-page and renewing states', async () => {
    const wrapper = mount(AgentConversationFeed, {
      props: {
        conversation: emptyConversation('run-arrow-signature'),
        presentationRevision: 0,
      },
      attachTo: document.body,
      global: {
        stubs: { Icon: iconStub },
        mocks: {
          $t: () => 'Jump to latest activity',
        },
      },
    });

    const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
    defineFeedGeometry(feed, 100);
    feed.dispatchEvent(new Event('scroll'));
    await wrapper.setProps({ presentationRevision: 1 });

    const targetClasses = [
      '-translate-x-1/2', 'absolute', 'bottom-2', 'flex', 'focus-visible:ring-2',
      'focus-visible:ring-indigo-500', 'focus-visible:ring-offset-2', 'focus:outline-none',
      'h-11', 'items-center', 'justify-center', 'left-1/2', 'rounded-full', 'w-11', 'z-20',
    ].sort();
    const surfaceClasses = [
      'bg-white', 'border', 'border-slate-200', 'flex', 'h-9', 'items-center',
      'justify-center', 'motion-reduce:transition-none', 'rounded-full', 'shadow-sm',
      'text-slate-700', 'transition-colors', 'w-9',
    ].sort();
    const ordinarySignature = returnArrowSignature(wrapper.element);
    expect(ordinarySignature.targetClasses).toEqual(targetClasses);
    expect(ordinarySignature.surfaceClasses).toEqual(surfaceClasses);
    expect(ordinarySignature.glyphClasses).toEqual(['h-4', 'w-4']);
    expect(ordinarySignature).toMatchObject({
      type: 'button',
      accessibleName: 'Jump to latest activity',
      title: null,
      text: '',
      // heroicons:arrow-down, drawn from the local icon bundle (24 × 24).
      glyphViewBox: '0 0 24 24',
      hasTooltipOrBadge: false,
    });
    expect(wrapper.getComponent(Icon).props('icon')).toBe('heroicons:arrow-down');

    await wrapper.setProps({ earlierPagesLoaded: true });
    expect(returnArrowSignature(wrapper.element)).toEqual(ordinarySignature);

    await wrapper.setProps({ historyState: 'renewing' });
    expect(wrapper.find('[data-testid="event-monitor-expired-return"]').exists()).toBe(false);
    expect(returnArrowSignature(wrapper.element)).toEqual(ordinarySignature);
    expect(wrapper.html()).not.toContain('amber');

    const recovery = wrapper.get('[data-testid="event-monitor-jump-to-latest"]');
    expect(recovery.classes()).toContain('focus-visible:ring-2');
    await recovery.trigger('click');
    expect(wrapper.emitted('back-to-latest')).toHaveLength(1);
    wrapper.unmount();
  });

  it('renders zero-layout paging chrome with delayed dots, compact retry, and silent terminal states', async () => {
    vi.useFakeTimers();
    mockAnimationFramesWithTimers();
    const conversation = {
      ...emptyConversation('run-zero-layout'),
      messages: [{ type: 'user', text: 'first retained event', timestamp: new Date() }],
    } as any;
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation, historyState: 'loading', canLoadEarlier: false },
      global: {
        stubs: { UserMessage: { template: '<div data-testid="first-event" />' }, Icon: iconStub },
        mocks: {
          $t: (key: string) => key.endsWith('retry_earlier') ? 'Retry' : 'Jump to latest activity',
        },
      },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');

    expect(feed.attributes('aria-busy')).toBe('true');
    expect(wrapper.find('[data-testid="event-monitor-loading-dots"]').exists()).toBe(false);
    await vi.advanceTimersByTimeAsync(149);
    expect(wrapper.find('[data-testid="event-monitor-loading-dots"]').exists()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const dots = wrapper.get('[data-testid="event-monitor-loading-dots"]');
    expect(dots.findAll('span')).toHaveLength(3);
    expect(dots.text()).toBe('');
    expect(wrapper.get('[data-testid="event-monitor-top-overlay"]').classes()).toContain('absolute');
    expect(feed.element.firstElementChild?.classList.contains('rounded-xl')).toBe(true);

    await wrapper.setProps({ historyState: 'idle' });
    expect(feed.attributes('aria-busy')).toBeUndefined();
    expect(wrapper.find('[data-testid="event-monitor-top-overlay"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Beginning');

    await wrapper.setProps({ historyState: 'error' });
    const retry = wrapper.get('[data-testid="event-monitor-retry-earlier"]');
    expect(retry.element.tagName).toBe('BUTTON');
    expect(retry.text()).toBe('');
    expect(retry.attributes('aria-label')).toBe('Retry');
    expect(retry.attributes('title')).toBeUndefined();
    expect(retry.classes()).toEqual(expect.arrayContaining(['h-11', 'w-11', 'focus-visible:ring-2']));
    await retry.trigger('click');
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);
    wrapper.unmount();
  });

  // autobyteus-688 C-4: an expired cursor makes the view take a new snapshot; the feed says it is reading, as for a page.
  it('shows the delayed loading dots while the view renews its snapshot, and no earlier request starts meanwhile', async () => {
    vi.useFakeTimers();
    mockAnimationFramesWithTimers();
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: conversationOfUsers('run-renewing', ['m-1']), historyState: 'renewing', canLoadEarlier: false },
      global: { stubs: { Icon: iconStub }, mocks: { $t: (key: string) => key } },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]');
    expect(feed.attributes('aria-busy')).toBe('true');
    await vi.advanceTimersByTimeAsync(150);
    expect(wrapper.find('[data-testid="event-monitor-loading-dots"]').exists()).toBe(true);

    await wrapper.setProps({ historyState: 'idle', canLoadEarlier: true });
    expect(feed.attributes('aria-busy')).toBeUndefined();
    expect(wrapper.find('[data-testid="event-monitor-loading-dots"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('requires a trusted direct wheel, touch, keyboard, or native-scrollbar session before a top request', async () => {
    vi.useFakeTimers();
    mockAnimationFramesWithTimers();
    const adapters = [
      (feed: HTMLElement) => dispatchTrusted(feed, 'wheel', { deltaY: -24 }),
      (feed: HTMLElement) => {
        dispatchTrusted(feed, 'touchstart', { touches: [{ clientY: 100 }] });
        dispatchTrusted(feed, 'touchmove', { touches: [{ clientY: 140 }] });
      },
      (feed: HTMLElement) => dispatchTrusted(feed, 'keydown', { key: 'PageUp', shiftKey: false }),
      (feed: HTMLElement) => dispatchTrusted(feed, 'pointerdown', { pointerId: 7, clientX: 295 }),
    ];

    for (const startDirectInput of adapters) {
      const wrapper = mount(AgentConversationFeed, {
        props: { conversation: emptyConversation(`run-input-${Math.random()}`), canLoadEarlier: true },
        global: { stubs: { Icon: iconStub }, mocks: { $t: (key: string) => key } },
      });
      const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
      defineFeedGeometry(feed);
      await nextTick();
      await vi.runAllTimersAsync();

      feed.scrollTop = 20;
      feed.dispatchEvent(new Event('scroll'));
      expect(wrapper.emitted('load-earlier')).toBeUndefined();

      feed.scrollTop = 120;
      startDirectInput(feed);
      feed.scrollTop = 20;
      feed.dispatchEvent(new Event('scroll'));
      expect(wrapper.emitted('load-earlier')).toHaveLength(1);

      feed.scrollTop = 10;
      feed.dispatchEvent(new Event('scroll'));
      expect(wrapper.emitted('load-earlier')).toHaveLength(1);
      wrapper.unmount();
    }
  });

  it('blocks queued scroll, anchor/layout changes, and continued near-top position until post-work quiet and fresh input', async () => {
    vi.useFakeTimers();
    mockAnimationFramesWithTimers();
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: conversationOfUsers('run-blocked-chain', ['m-2']), canLoadEarlier: true },
      global: {
        stubs: { Icon: iconStub },
        mocks: { $t: (key: string) => key },
      },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
    defineFeedGeometry(feed);
    await nextTick();
    await vi.runAllTimersAsync();

    dispatchTrusted(feed, 'wheel', { deltaY: -20 });
    feed.scrollTop = 20;
    feed.dispatchEvent(new Event('scroll'));
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);

    feed.scrollTop = 0;
    feed.dispatchEvent(new Event('scroll'));
    dispatchTrusted(feed, 'wheel', { deltaY: -20 });
    feed.scrollTop = 10;
    feed.dispatchEvent(new Event('scroll'));
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);

    await wrapper.setProps({ historyState: 'loading' });
    // The page is put before the view's rows, in the one conversation (DEC-006).
    await wrapper.setProps({
      historyState: 'idle',
      earlierPagesLoaded: true,
      conversation: conversationOfUsers('run-blocked-chain', ['m-1', 'm-2']),
    });
    for (let step = 0; step < 3; step += 1) {
      await nextTick();
      await vi.runAllTimersAsync();
    }

    feed.scrollTop = 120;
    feed.dispatchEvent(new Event('scroll'));
    feed.scrollTop = 20;
    feed.dispatchEvent(new Event('scroll'));
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);

    feed.scrollTop = 120;
    dispatchTrusted(feed, 'wheel', { deltaY: -20 });
    feed.scrollTop = 20;
    feed.dispatchEvent(new Event('scroll'));
    expect(wrapper.emitted('load-earlier')).toHaveLength(2);
    wrapper.unmount();
  });

  it('expires a continuous direct-input session and requires its idle boundary before fresh authority', async () => {
    vi.useFakeTimers();
    mockAnimationFramesWithTimers();
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: emptyConversation('run-max-intent'), canLoadEarlier: true },
      global: { stubs: { Icon: iconStub }, mocks: { $t: (key: string) => key } },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
    defineFeedGeometry(feed);
    await nextTick();
    await vi.runAllTimersAsync();

    for (let sample = 0; sample < 51; sample += 1) {
      dispatchTrusted(feed, 'wheel', { deltaY: -1 });
      await vi.advanceTimersByTimeAsync(100);
    }
    dispatchTrusted(feed, 'wheel', { deltaY: -1 });
    feed.scrollTop = 20;
    feed.dispatchEvent(new Event('scroll'));
    expect(wrapper.emitted('load-earlier')).toBeUndefined();

    await vi.advanceTimersByTimeAsync(251);
    feed.scrollTop = 120;
    dispatchTrusted(feed, 'wheel', { deltaY: -1 });
    feed.scrollTop = 20;
    feed.dispatchEvent(new Event('scroll'));
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);
    wrapper.unmount();
  });

  it('clears unseen on manual bottom; with earlier pages, the arrow shows while away and returns the view', async () => {
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: emptyConversation('run-manual-bottom'), presentationRevision: 0 },
      attachTo: document.body,
      global: {
        stubs: { Icon: iconStub },
        mocks: { $t: () => 'Jump to latest activity' },
      },
    });
    const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
    defineFeedGeometry(feed, 100);
    feed.dispatchEvent(new Event('scroll'));
    await wrapper.setProps({ presentationRevision: 1 });
    expect(wrapper.find('[data-testid="event-monitor-jump-to-latest"]').exists()).toBe(true);

    feed.scrollTop = 600;
    feed.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.find('[data-testid="event-monitor-jump-to-latest"]').exists()).toBe(false);

    await wrapper.setProps({ earlierPagesLoaded: true });
    expect(wrapper.find('[data-testid="event-monitor-jump-to-latest"]').exists()).toBe(false);
    feed.scrollTop = 100;
    feed.dispatchEvent(new Event('scroll'));
    await nextTick();
    const arrow = wrapper.get('[data-testid="event-monitor-jump-to-latest"]');
    expect(wrapper.emitted('back-to-latest')).toBeUndefined();
    await arrow.trigger('click');
    expect(wrapper.emitted('back-to-latest')).toHaveLength(1);
    wrapper.unmount();
  });

  it('keeps a shown row\'s component when earlier rows are put first and older rows are trimmed (C-4, C-5)', async () => {
    const StatefulUserMessage = defineComponent({
      props: { message: { type: Object, required: true } },
      data: () => ({ open: false }),
      render() {
        return h('button', {
          type: 'button',
          'data-testid': 'row-disclosure',
          onClick: () => { this.open = !this.open; },
        }, `${(this.message as { text: string }).text}:${this.open ? 'open' : 'closed'}`);
      },
    });
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation: conversationOfUsers('run-disclosure', ['m-2', 'm-3']) },
      global: { stubs: { UserMessage: StatefulUserMessage, Icon: iconStub }, mocks: { $t: (key: string) => key } },
    });

    const retained = wrapper.get('[data-event-monitor-visual-key="user:m-2"]').get('[data-testid="row-disclosure"]');
    await retained.trigger('click');
    expect(retained.text()).toBe('m-2:open');

    await wrapper.setProps({ conversation: conversationOfUsers('run-disclosure', ['m-1', 'm-2', 'm-3']) });
    const afterPrepend = wrapper.get('[data-event-monitor-visual-key="user:m-2"]').get('[data-testid="row-disclosure"]');
    expect(afterPrepend.element).toBe(retained.element);
    expect(afterPrepend.text()).toBe('m-2:open');
    expect(wrapper.findAll('[data-testid="row-disclosure"]')).toHaveLength(3);

    await wrapper.setProps({ conversation: conversationOfUsers('run-disclosure', ['m-2', 'm-3', 'm-4']) });
    const afterTrim = wrapper.get('[data-event-monitor-visual-key="user:m-2"]').get('[data-testid="row-disclosure"]');
    expect(afterTrim.element).toBe(retained.element);
    expect(afterTrim.text()).toBe('m-2:open');
    wrapper.unmount();
  });


  // autobyteus-585 AC-001, AC-007: a platform notice is its own row between the agent's rows; usage shows once.
  it('draws a wake notice as its own system row between two agent rows, with the message usage once under its last row', () => {
    const conversation = {
      id: 'run-notice',
      createdAt: '2026-11-21T00:00:00.000Z',
      updatedAt: '2026-11-21T00:00:00.000Z',
      messages: [{
        type: 'ai', text: '', timestamp: new Date(1), isComplete: true, completionTokens: 120, completionCost: 0.0012,
        segments: [
          { type: 'text', content: 'Starting the build.' },
          {
            type: 'terminal_command', invocationId: 'bash-1', toolName: 'run_bash', arguments: {}, status: 'success',
            logs: [], result: 'ok', error: null, command: 'pnpm build', description: '',
          },
          {
            type: 'system_task_notification', senderId: 'system.restart_resume', messageId: 'n1',
            content: '[Platform notice — application restarted]\n\nThe application restarted at 2026-11-21 07:32 UTC. Continue your task.',
          },
          { type: 'text', content: 'I have stopped and am waiting.' },
        ],
      }],
    } as any;
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation, agentName: 'Builder' },
      global: { stubs: { TerminalCommandSegment: { template: '<div data-test="terminal-card" />' }, Icon: iconStub } },
    });

    const rows = wrapper.findAll('.conv-row');
    expect(rows.map((row) => row.attributes('data-speaker'))).toEqual(['agent', 'system', 'agent']);
    expect(rows[0]!.text()).toContain('Starting the build.');
    expect(rows[0]!.find('[data-test="terminal-card"]').exists()).toBe(true);
    expect(rows[0]!.find('[data-testid="system-task-notification-segment"]').exists()).toBe(false);
    const notice = rows[1]!.get('[data-testid="system-task-notification-segment"]');
    expect(notice.get('[data-testid="system-task-notification-label"]').text()).toBe('Application restarted');
    expect(notice.text()).not.toContain('[Platform notice');
    expect(rows[1]!.text()).not.toContain('Builder');
    expect(rows[2]!.text()).toContain('I have stopped and am waiting.');
    expect(rows[2]!.text()).toContain('Builder');

    expect(wrapper.findAll('span').filter((span) => span.text() === '120 tokens / $0.0012')).toHaveLength(1);
    expect(rows[2]!.text()).toContain('120 tokens / $0.0012');
    expect(wrapper.text()).toContain('Total: 120 tokens / $0.0012');
  });
});

describe('opening the chat at a user request', () => {
  const id = 'ua_1234567890';
  const shown = { id, row: 'shown' } as const;
  const missing = { id, row: 'missing' } as const;
  // Row rendering is not under test. Model the card 240px into the content and the feed 60px below the viewport top.
  const open = (request: typeof shown | typeof missing) => {
    vi.useFakeTimers();
    mockAnimationFramesWithTimers();
    const row = defineComponent({
      props: ['item'],
      template: '<div />',
      mounted() {
        const content = this.$el as HTMLElement;
        const visual = content.parentElement!;
        const key = this.item.message.text;
        if (key === id) {
          content.dataset.userActionRequest = id;
          content.getBoundingClientRect = () => new DOMRect(0, 60 + 240 - feed.scrollTop, 280, 160);
        }
        visual.getBoundingClientRect = () => {
          const top = key === 'latest' ? 500 + extraHeight() : visual.previousElementSibling ? 300 : 0;
          return new DOMRect(0, 60 + top - feed.scrollTop, 280, key === 'latest' ? 500 : 300);
        };
      },
    });
    const conversation = reactive(conversationOfUsers('agent', request.row === 'shown' ? [id, 'latest'] : ['latest']));
    const wrapper = mount(AgentConversationFeed, {
      props: { conversation, canLoadEarlier: true, openRequest: request },
      global: { stubs: { EventMonitorLatestRow: row, Icon: iconStub } },
    });
    const feed = wrapper.get('.conv-feed').element as HTMLElement;
    defineFeedGeometry(feed, 600);
    feed.getBoundingClientRect = () => new DOMRect(0, 60, 300, 400);
    const extraHeight = () => (feed.querySelectorAll('.conv-row').length - 1) * 300;
    Object.defineProperty(feed, 'scrollHeight', { get: () => 1_000 + extraHeight() });
    // As in putEarlierPageFirst, keep the same objects for existing rows: a new last user row means a send.
    const prepend = (key: string) => {
      const earlier = conversationOfUsers('agent', [key]);
      conversation.messages = [...earlier.messages, ...conversation.messages];
      return wrapper.setProps({ historyState: 'idle', earlierPagesLoaded: true, openRequest: key === id ? shown : missing });
    };
    return { wrapper, feed, prepend };
  };

  it('aligns the loaded card with the top of the feed once, not again when the conversation updates', async () => {
    const { wrapper, feed } = open(shown);
    await vi.runAllTimersAsync();
    expect(feed.scrollTop).toBe(240);
    feed.scrollTop = 315;
    await wrapper.setProps({ presentationRevision: 1, openRequest: { ...shown } });
    await vi.runAllTimersAsync();
    expect(feed.scrollTop).toBe(315);
    expect(wrapper.emitted('load-earlier')).toBeUndefined();
    wrapper.unmount();
  });

  it('finds the card two pages back and jumps to latest without discarding those pages', async () => {
    const { wrapper, feed, prepend } = open(missing);
    await vi.runAllTimersAsync();
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);
    await wrapper.setProps({ historyState: 'loading' });
    await prepend('middle');
    await vi.runAllTimersAsync();
    expect(wrapper.emitted('load-earlier')).toHaveLength(2);
    await wrapper.setProps({ historyState: 'loading' });
    await prepend(id);
    await vi.runAllTimersAsync();
    expect(wrapper.emitted('load-earlier')).toHaveLength(2);
    expect(feed.scrollTop).toBe(240);

    await wrapper.get('[data-testid="event-monitor-jump-to-latest"]').trigger('click');
    await vi.runAllTimersAsync();
    expect(wrapper.emitted('back-to-latest')).toBeUndefined();
    expect(feed.scrollTop).toBe(feed.scrollHeight);
    wrapper.unmount();
  });

  it('keeps the row in place if the reader scrolled before the page with the card arrived', async () => {
    const { wrapper, feed, prepend } = open(missing);
    await vi.runAllTimersAsync();
    expect(wrapper.emitted('load-earlier')).toHaveLength(1);
    await wrapper.setProps({ historyState: 'loading' });
    dispatchTrusted(feed, 'wheel', { deltaY: -20 });
    feed.scrollTop = 410;
    feed.dispatchEvent(new Event('scroll'));
    await prepend(id);
    await vi.runAllTimersAsync();
    expect(feed.scrollTop).toBe(410 + 300); // Still looking at the same row, below the new page.
    wrapper.unmount();
  });
});

it('seeks a missing request one page at a time, pausing for an error and stopping at its row', async () => {
  const wrapper = mount(AgentConversationFeed, {
    props: { conversation: emptyConversation('agent'), canLoadEarlier: true, openRequest: { id: 'ua_1234567890', row: 'missing' } },
  });
  await nextTick();
  expect(wrapper.emitted('load-earlier')).toHaveLength(1);
  await wrapper.setProps({ historyState: 'loading' });
  await wrapper.setProps({ historyState: 'error' });
  await nextTick();
  expect(wrapper.emitted('load-earlier')).toHaveLength(1);
  await wrapper.get('[data-testid="event-monitor-retry-earlier"]').trigger('click');
  await wrapper.setProps({ historyState: 'loading' });
  await wrapper.setProps({ historyState: 'idle', openRequest: { id: 'ua_1234567890', row: 'shown' } });
  await nextTick();
  expect(wrapper.emitted('load-earlier')).toHaveLength(2);
  wrapper.unmount();
});
