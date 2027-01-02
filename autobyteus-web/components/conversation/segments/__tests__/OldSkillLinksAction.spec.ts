import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import ErrorSegment from '../ErrorSegment.vue';

/** The run the user can write to; `canContinueFailedTurn` is the shown-and-writable rule. */
const active = reactive({
  writable: 'member-1',
  canContinueFailedTurn(runId: string) { return this.writable === runId; },
});
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => active }));
const mutate = vi.hoisted(() => vi.fn());
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ mutate }) }));

const message = [
  'This workspace still gets 2 skills from an old location, so the agent could not start.',
  'Old location: /work/old-package',
  'New location: /data/github/owner__package',
  'Skills: alpha, beta',
  'Choose Use new location on this message in AutoByteus, or delete the old links, and send the message again.',
].join('\n');
const card = (runId: string | null = 'member-1') => mount(ErrorSegment, {
  props: { segment: { type: 'error', code: 'OLD_SKILL_LINKS', message }, ...(runId ? { runId } : {}) },
  // The card's title as the app translates it, not the setup's stand-in.
  global: { mocks: { $t: (key: string) => useLocalization().t(key as never) } },
});
const button = (wrapper: ReturnType<typeof card>) => wrapper.find('[data-testid="old-skill-links-replace"]');

beforeEach(() => {
  active.writable = 'member-1';
  mutate.mockReset();
});

describe('a start refused by old skill links', () => {
  it('says what is in the way, line by line, and offers the new location', () => {
    const wrapper = card();

    expect(wrapper.text()).toContain('Old skill links are in the way');
    const body = wrapper.get('p.mt-1');
    expect(body.element.textContent).toBe(message);
    expect(body.classes()).toEqual(expect.arrayContaining(['whitespace-pre-wrap', 'break-words']));
    expect(button(wrapper).text()).toBe('Use new location');
    expect(mutate).not.toHaveBeenCalled();
  });

  it('offers no button where the user cannot write to the run, or when the run is unknown', async () => {
    expect(button(card(null)).exists()).toBe(false);
    const wrapper = card();
    active.writable = 'another-run';
    await wrapper.vm.$nextTick();
    expect(button(wrapper).exists()).toBe(false);
    expect(wrapper.text()).toContain('Old location: /work/old-package');
  });

  it.each([2, 0])('confirms for the run and then says to send the message again (%s removed)', async (removed) => {
    let answer: (value: unknown) => void = () => undefined;
    mutate.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const wrapper = card();

    await button(wrapper).trigger('click');
    expect(mutate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ variables: { agentRunId: 'member-1' } }));
    expect(button(wrapper).attributes('disabled')).toBeDefined();
    expect(button(wrapper).text()).toBe('Replacing links…');

    answer({ data: { replaceOldSkillLinks: removed } });
    await flushPromises();
    expect(wrapper.get('[data-testid="old-skill-links-done"]').text()).toBe('Done. Send your message again.');
    expect(button(wrapper).exists()).toBe(false);
  });

  it('shows why the node replaced nothing and keeps the button', async () => {
    const reason = "The skill 'alpha' is still used from its old location by Reviewer. Stop that agent, then try again.";
    mutate.mockRejectedValueOnce(new Error(reason)).mockResolvedValueOnce({ data: { replaceOldSkillLinks: 2 } });
    const wrapper = card();

    await button(wrapper).trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="old-skill-links-error"]').text()).toBe(`Couldn’t use the new location: ${reason}`);
    expect(button(wrapper).attributes('disabled')).toBeUndefined();

    await button(wrapper).trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="old-skill-links-error"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="old-skill-links-done"]').exists()).toBe(true);
  });

  it('shows an error answer of the node as the reason', async () => {
    mutate.mockResolvedValue({ data: null, errors: [{ message: 'Not allowed.' }] });
    const wrapper = card();

    await button(wrapper).trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="old-skill-links-error"]').text()).toContain('Not allowed.');
    expect(wrapper.find('[data-testid="old-skill-links-done"]').exists()).toBe(false);
  });
});
