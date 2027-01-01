import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick, reactive } from 'vue';
import PhoneFoldedComposer from '~/components/agentInput/PhoneFoldedComposer.vue';
import { AgentStatus } from '~/types/agent/AgentStatus';

/** phone-fold-composer-836: the folded message box's buttons (VIS-002…005; UC-004, UC-005). */

const mocks = vi.hoisted(() => ({ set: (_target: unknown) => {} }));
vi.mock('~/composables/agentInput/useComposerTarget', async () => {
  const { computed, shallowRef } = await import('vue');
  const current = shallowRef<unknown>(null);
  mocks.set = (value) => { current.value = value; };
  return { useComposerTarget: () => computed(() => current.value) };
});
vi.mock('~/composables/useLocalization', () => ({ useLocalization: () => ({ t: (key: string) => key }) }));

const makeContext = (overrides: Record<string, unknown> = {}) => reactive({
  requirement: '',
  contextFilePaths: [] as unknown[],
  requestedSkillNames: [] as string[],
  interruptPending: false,
  state: { currentStatus: AgentStatus.Idle },
  ...overrides,
});
const setTarget = (context: ReturnType<typeof makeContext>, access: 'live' | 'read_only' = 'live', interrupt = vi.fn()) => {
  mocks.set({ context, access, interrupt });
  return interrupt;
};
const mountButtons = () => mount(PhoneFoldedComposer, {
  props: { controls: 'run-composer-v-1' },
  global: { stubs: { Icon: { template: '<i />' } } },
});

describe('PhoneFoldedComposer', () => {
  beforeEach(() => setTarget(makeContext()));

  it('is one keyboard button that opens the box it controls (VIS-002; TR-003)', async () => {
    const wrapper = mountButtons();
    const open = wrapper.get('[data-testid="phone-folded-composer-open"]');
    expect(open.attributes('aria-label')).toBe('agents.composerFold.open');
    expect(open.attributes('aria-expanded')).toBe('false');
    expect(open.attributes('aria-controls')).toBe('run-composer-v-1');
    expect(open.classes()).toEqual(expect.arrayContaining(['h-11', 'w-11', 'rounded-full', 'bg-white', 'border-slate-200', 'shadow-md']));
    expect(wrapper.get('[data-testid="phone-folded-composer"]').classes()).toEqual(
      expect.arrayContaining(['pointer-events-none', 'absolute', 'bottom-4', 'right-3', 'z-30', 'gap-2']),
    );
    expect(wrapper.find('[data-testid="phone-folded-composer-waiting"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="phone-folded-composer-stop"]').exists()).toBe(false);
    await open.trigger('click');
    expect(wrapper.emitted('unfold')).toHaveLength(1);
  });

  it.each([
    ['typed text', { requirement: 'half a thought' }],
    ['context files', { contextFilePaths: [{ kind: 'workspace_path', locator: '/tmp/a.png' }] }],
    ['skill tags', { requestedSkillNames: ['writer'] }],
  ])('shows the dot, and says the draft is waiting, for %s (UC-005; VIS-003)', (_label, overrides) => {
    setTarget(makeContext(overrides));
    const wrapper = mountButtons();
    const dot = wrapper.get('[data-testid="phone-folded-composer-waiting"]');
    expect(dot.attributes('aria-hidden')).toBe('true');
    expect(dot.classes()).toEqual(expect.arrayContaining(['bg-blue-600', 'h-2.5', 'w-2.5', 'ring-2', 'ring-white']));
    expect(wrapper.get('[data-testid="phone-folded-composer-open"]').attributes('aria-label')).toBe('agents.composerFold.openWithDraft');
  });

  it('shows no dot for whitespace only', () => {
    setTarget(makeContext({ requirement: '  \n ' }));
    expect(mountButtons().find('[data-testid="phone-folded-composer-waiting"]').exists()).toBe(false);
  });

  it.each(['', 'draft'])('interrupts a working run with %j waiting (UC-004; VIS-004)', async (requirement) => {
    const context = makeContext({ requirement, state: { currentStatus: AgentStatus.Running } });
    const interrupt = setTarget(context);
    const wrapper = mountButtons();
    const stop = wrapper.get('[data-testid="phone-folded-composer-stop"]');
    const buttons = wrapper.findAll('button');
    expect(buttons[0].attributes('data-testid')).toBe('phone-folded-composer-stop');
    expect(buttons[1].attributes('data-testid')).toBe('phone-folded-composer-open');
    expect(stop.attributes('disabled')).toBeUndefined();
    await stop.trigger('click');
    expect(interrupt).toHaveBeenCalledTimes(1);
  });

  it('while stopping, Stop spins with "Stopping…" and sends nothing more; it goes when the run stops (VIS-005; TR-007)', async () => {
    const context = makeContext({ state: { currentStatus: AgentStatus.Running }, interruptPending: true });
    const interrupt = setTarget(context);
    const wrapper = mountButtons();
    const stop = wrapper.get('[data-testid="phone-folded-composer-stop"]');
    expect(stop.attributes('aria-busy')).toBe('true');
    expect(stop.attributes('title')).toBe('agents.interrupt.stopping');
    expect(stop.attributes('disabled')).toBeDefined();
    await stop.trigger('click');
    expect(interrupt).not.toHaveBeenCalled();

    context.state.currentStatus = AgentStatus.Idle;
    context.interruptPending = false;
    await nextTick();
    expect(wrapper.find('[data-testid="phone-folded-composer-stop"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="phone-folded-composer-open"]').exists()).toBe(true);
  });

  it('shows no Stop on a read-only target', () => {
    setTarget(makeContext({ state: { currentStatus: AgentStatus.Running } }), 'read_only');
    expect(mountButtons().find('[data-testid="phone-folded-composer-stop"]').exists()).toBe(false);
  });

  it('a failed interrupt is logged; the existing Stop feedback stays the store\'s', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    setTarget(makeContext({ state: { currentStatus: AgentStatus.Running } }), 'live', vi.fn().mockRejectedValue(new Error('offline')));
    const wrapper = mountButtons();
    await wrapper.get('[data-testid="phone-folded-composer-stop"]').trigger('click');
    await Promise.resolve();
    expect(error).toHaveBeenCalledWith('Error interrupting generation:', expect.any(Error));
    error.mockRestore();
  });
});
