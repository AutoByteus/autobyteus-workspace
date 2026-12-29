// autobyteus-1002 AC-014: a finger on text the agent is still writing. The growing answer replaces that text, and a touch
// ends at the element it began on, also when that is no longer on the page: the picture that waited for the finger shows.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, reactive } from 'vue';
import AgentConversationFeed from '../../AgentConversationFeed.vue';
import { RUN_VIEW_FILES_KEY } from '~/composables/remoteRuns/remoteRunFile';
import { stubImageLoading } from '~/test-support/imageLoading';

const AT_REST_MS = 200;
const ADDRESS = '/rest/node-files/content?path=chart';
const PICTURE = '![Chart](/tmp/chart.png)';

const touch = (element: Element, type: string, clientY = 100) => {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, 'isTrusted', { value: true });
  Object.defineProperty(event, 'touches', { value: type === 'touchstart' ? [{ clientY }] : [] });
  element.dispatchEvent(event);
};

/** A run view whose agent is writing an answer that is `text` so far, read from 480 px above its end or at its end. */
const mountWriting = async (text: string, reader: 'at the latest message' | 'below the picture') => {
  const answer = reactive({ type: 'text', content: text });
  const wrapper = mount(AgentConversationFeed, {
    attachTo: document.body,
    props: {
      conversation: {
        id: 'run-1', createdAt: '2026-12-29T00:00:00.000Z', updatedAt: '2026-12-29T00:00:00.000Z',
        messages: [{ type: 'ai', text: '', timestamp: new Date(0), isComplete: false, segments: [answer] }],
      } as any,
    },
    global: {
      mocks: { $t: (key: string) => key },
      provide: {
        [RUN_VIEW_FILES_KEY as symbol]: {
          refuseRemoteRunPath: () => false,
          imageResourceResolver: () => ({ kind: 'managed', fetchUrl: ADDRESS, fragment: null }),
        },
      },
    },
  });
  await flushPromises();
  const feed = wrapper.get('[data-testid="agent-conversation-feed"]').element as HTMLElement;
  Object.defineProperties(feed, {
    scrollHeight: { value: 1_000 }, clientHeight: { value: 400 },
    scrollTop: { writable: true, value: reader === 'below the picture' ? 120 : 600 },
  });
  feed.getBoundingClientRect = () => ({ top: 200, bottom: 600, height: 400 }) as DOMRect; // a picture's own top is 0: above the view
  return {
    wrapper,
    paragraph: () => wrapper.get('.markdown-body p').element,
    write: async (more: string) => { answer.content += more; await flushPromises(); },
    pictureAddress: () => wrapper.get('img[alt="Chart"]').attributes('src'),
    rest: async () => { await vi.advanceTimersByTimeAsync(AT_REST_MS); await nextTick(); },
  };
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
  stubImageLoading(() => 'load');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('AgentConversationFeed, the end of a touch', () => {
  for (const reader of ['at the latest message', 'below the picture'] as const) {
    for (const end of ['touchend', 'touchcancel']) {
      it(`${reader}: text replaced under the finger, then ${end}: the picture shows without another touch`, async () => {
        const view = await mountWriting('Here is what I', reader);
        const touched = view.paragraph();
        touch(touched, 'touchstart');
        await view.write(` found so far.\n\n${PICTURE}`);
        expect(touched.isConnected).toBe(false);
        await view.rest();
        expect(view.pictureAddress()).toBeUndefined();

        touch(touched, end);
        await view.rest();
        expect(view.pictureAddress()).toBe(ADDRESS);
        view.wrapper.unmount();
      });
    }
  }

  for (const end of ['touchend', 'touchcancel']) {
    it(`text still on the page, then ${end}: the picture is put in once`, async () => {
      const setAddress = vi.spyOn(HTMLImageElement.prototype, 'src', 'set');
      const view = await mountWriting('Here is what I found so far.', 'at the latest message');
      const row = view.wrapper.get('[data-speaker="agent"]').element;
      touch(row, 'touchstart');
      await view.write(`\n\n${PICTURE}`);
      expect(row.isConnected).toBe(true);
      await view.rest();
      expect(setAddress).not.toHaveBeenCalled();

      touch(row, end);
      await view.rest();
      expect(setAddress).toHaveBeenCalledTimes(1);
      view.wrapper.unmount();
    });
  }
});
