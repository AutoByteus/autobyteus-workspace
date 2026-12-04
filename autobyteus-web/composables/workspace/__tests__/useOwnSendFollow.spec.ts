// DC-007 (autobyteus-279, REQ-009): only a new last message of your own follows.
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, reactive } from 'vue';
import { mount } from '@vue/test-utils';
import { useOwnSendFollow } from '../useOwnSendFollow';

const setup = (messages: Array<{ type: string }> = [{ type: 'ai' }]) => {
  const state = reactive({ messages });
  const follow = vi.fn();
  mount(defineComponent({ setup() { useOwnSendFollow(() => state.messages, follow); return () => h('div'); } }));
  return { state, follow };
};

describe('useOwnSendFollow', () => {
  it('follows a new message of your own', async () => {
    const { state, follow } = setup();
    state.messages.push({ type: 'user' });
    await nextTick();
    expect(follow).toHaveBeenCalledTimes(1);
  });

  it('does not follow a reply or a message from another agent', async () => {
    const { state, follow } = setup();
    state.messages.push({ type: 'ai' });
    await nextTick();
    expect(follow).not.toHaveBeenCalled();
  });

  it('does not move a feed when earlier rows are put before its own (autobyteus-688 C-4)', async () => {
    const { state, follow } = setup([{ type: 'user' }]);
    state.messages = [{ type: 'user' }, { type: 'ai' }, ...state.messages];
    await nextTick();
    expect(follow).not.toHaveBeenCalled();
  });
});
