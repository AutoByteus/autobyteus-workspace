// phone-fold-composer-836: the monitor hosts the fold on a phone (UC-001, 002, 007, 008, 009; AC-001, 002, 009). The fold's
// own rules are `usePhoneComposerFold`'s (its spec); this one proves the wiring: the region hides and stays mounted, the
// folded buttons control it, the button brings it back with its field focused, and nothing folds off the phone or
// without a box. It also guards the recorded deviation: the fold reaches the box's field as the region's only textarea.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { useVoiceInputStore } from '~/stores/voiceInputStore';
import AgentEventMonitor from '../../AgentEventMonitor.vue';
import { createWorkspaceContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';
import { defineComponent, h, nextTick, reactive } from 'vue';

const runtime = vi.hoisted(() => ({ phone: true, remote: false, target: null as unknown }));
vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => ({ get activeWorkspaceTarget() { return runtime.target; } }),
}));
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => runtime.phone }));
vi.mock('~/stores/agentActivityStore', () => ({ useAgentActivityStore: () => ({ getCompactionActivities: () => [] }) }));
vi.mock('~/composables/remoteRuns/useRemoteRun', async () => {
  const { computed } = await import('vue');
  // As the real one: the remote run's info for a run another node runs, else null.
  return { useRemoteRun: () => computed(() => (runtime.remote ? { runId: 'run-1', checking: false } : null)) };
});

enableAutoUnmount(afterEach);

/** The feed: plain text and a link, with the monitor's listeners falling through to its root (as on the real feed). */
const FeedStub = defineComponent({
  inheritAttrs: true,
  setup: () => () => h('div', { 'data-testid': 'feed' }, [
    h('p', { 'data-testid': 'feed-text' }, 'Plain conversation text'),
    h('a', { href: '#x', 'data-testid': 'feed-link' }, 'a link'),
  ]),
});

const mountMonitor = async (props: Record<string, unknown> = {}) => {
  const router = await createMobileTestRouter({ screen: 'run' });
  const wrapper = mount(AgentEventMonitor, {
    props: {
      conversation: { id: 'run-1', messages: [] } as never,
      browseSubject: { kind: 'run', runId: 'run-1' } as never,
      ...props,
    },
    attachTo: document.body,
    global: {
      plugins: [router, createPinia()],
      mocks: { $t: (key: string) => key },
      stubs: { AgentConversationFeed: FeedStub, Icon: { template: '<i />' } },
    },
  });
  await flushPromises();
  return wrapper;
};

const plainTap = async (wrapper: Awaited<ReturnType<typeof mountMonitor>>) => {
  const text = wrapper.get('[data-testid="feed-text"]').element;
  text.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await nextTick();
};

const setPhoneWindow = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'screen', { configurable: true, value: { width, height } });
};

describe('AgentEventMonitor: folding the box on a phone (phone-fold-composer-836)', () => {
  beforeEach(() => {
    runtime.target = null;
    runtime.phone = true;
    runtime.remote = false;
    setPhoneWindow(412, 915);
  });

  it('a plain tap folds the region (hidden, still mounted) into the button that controls it (UC-001, VIS-002)', async () => {
    const wrapper = await mountMonitor();
    const region = wrapper.get('[data-testid="agent-event-monitor-composer"]');
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);

    await plainTap(wrapper);
    expect((region.element as HTMLElement).style.display).toBe('none');
    expect(wrapper.find('[data-testid="agent-event-monitor-composer"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="agent-event-monitor"]').classes()).toContain('composer-folded');
    const open = wrapper.get('[data-testid="phone-folded-composer-open"]');
    expect(open.attributes('aria-controls')).toBe(region.attributes('id'));
    expect(region.attributes('id')).toMatch(/^run-composer-/);
  });

  it('a tap on a link never folds (TR-002)', async () => {
    const wrapper = await mountMonitor();
    const link = wrapper.get('[data-testid="feed-link"]').element;
    link.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await nextTick();
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
  });

  it.each([
    ['a run on this node (Context Files row, then the field)', false],
    ['a run on another node (the field only)', true],
  ])('the region holds exactly one textarea, the box\'s field, and the button focuses it in the tap: %s (UC-002)', async (_label, remote) => {
    runtime.remote = remote;
    const wrapper = await mountMonitor();
    const region = wrapper.get('[data-testid="agent-event-monitor-composer"]').element as HTMLElement;
    const fields = region.querySelectorAll('textarea');
    expect(fields).toHaveLength(1);
    // The variant is real: a run on this node has the Context Files row (an <input>, not a textarea); another node's none.
    expect(region.querySelectorAll('input').length > 0).toBe(!remote);

    await plainTap(wrapper);
    await wrapper.get('[data-testid="phone-folded-composer-open"]').trigger('click');
    expect(region.style.display).toBe('');
    expect(document.activeElement).toBe(fields[0]);
    await nextTick();
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="agent-event-monitor"]').classes()).not.toContain('composer-folded');
  });

  it('keeps the text, file and skill through the tap and reveals a returned message (AC-003, AC-014)', async () => {
    const context = reactive({
      state: { runId: 'run-1', currentStatus: 'idle' }, config: { agentDefinitionName: 'Writer' },
      requirement: 'Check the notes', requestedSkillNames: ['writer'],
      contextFilePaths: [createWorkspaceContextAttachment('notes.md')], messageNotDelivered: null as string | null,
    });
    runtime.target = { kind: 'standalone_agent', access: 'live', browse: { kind: 'run', runId: 'run-1' }, context };
    const wrapper = await mountMonitor({
      skillTagging: { skills: [{ name: 'writer', description: 'Writes' }], allInstalled: true, placeholder: 'Reply' },
    });
    const checkDraft = () => {
      expect(wrapper.get('textarea').element.value).toBe('Check the notes');
      expect(wrapper.get('[data-test="agent-input-skill-chips"]').text()).toContain('writer');
      expect(wrapper.get('[data-testid="agent-event-monitor-composer"]').text()).toContain('notes.md');
    };
    checkDraft();
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer-waiting"]').exists()).toBe(true);
    await wrapper.get('[data-testid="phone-folded-composer-open"]').trigger('click');
    checkDraft();
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(true);
    context.messageNotDelivered = 'not_sent';
    await nextTick();
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
    expect(wrapper.get('[data-test="message-not-delivered"]').isVisible()).toBe(true);
    checkDraft();
  });

  it('the form inside the region is the box\'s own, unchanged (UC-007): the folded state only hides it', async () => {
    const wrapper = await mountMonitor();
    const field = wrapper.get('textarea').element;
    await plainTap(wrapper);
    await wrapper.get('[data-testid="phone-folded-composer-open"]').trigger('click');
    await nextTick();
    expect(wrapper.get('textarea').element).toBe(field);
    expect(wrapper.get('[data-testid="agent-event-monitor-composer"]').classes()).toContain('pointer-events-none');
  });

  it.each(['isStarting', 'isRecording', 'isTranscribing'] as const)('leaves dictation visible through %s', async (phase) => {
    const wrapper = await mountMonitor();
    const voice = useVoiceInputStore();
    voice[phase] = true;
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
    voice[phase] = false;
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(true);
  });

  it('never folds on the desktop (UC-008)', async () => {
    runtime.phone = false;
    const wrapper = await mountMonitor();
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
    expect((wrapper.get('[data-testid="agent-event-monitor-composer"]').element as HTMLElement).style.display).toBe('');
  });

  it('never folds on an iPad (DEC-003, VIS-011)', async () => {
    setPhoneWindow(820, 1180);
    const wrapper = await mountMonitor();
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
  });

  it.each([
    ['read-only', { readOnly: true }],
    ['owned by an application', { owningApplication: { applicationId: 'app-1', applicationName: 'App' } }],
  ])('a run without a box shows no button (UC-009): %s', async (_label, props) => {
    const wrapper = await mountMonitor(props);
    expect(wrapper.find('[data-testid="agent-event-monitor-composer"]').exists()).toBe(false);
    await plainTap(wrapper);
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
  });

  it('opening another run opens the box (TR-010)', async () => {
    const wrapper = await mountMonitor();
    await plainTap(wrapper);
    await wrapper.setProps({ runId: 'run-2' });
    await nextTick();
    expect(wrapper.find('[data-testid="phone-folded-composer"]').exists()).toBe(false);
    expect((wrapper.get('[data-testid="agent-event-monitor-composer"]').element as HTMLElement).style.display).toBe('');
  });
});
