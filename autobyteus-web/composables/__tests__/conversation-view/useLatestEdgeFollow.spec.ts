// autobyteus-1002 REQ-004: a feed at its latest message stays there when its content grows, a picture that arrives late
// included; only the reader's own move up stops it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { useLatestEdgeFollow } from '~/composables/workspace/useLatestEdgeFollow';

const VIEW_HEIGHT = 400;
let contentResized: () => void;
const disconnect = vi.fn();

beforeEach(() => {
  disconnect.mockReset();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { contentResized = callback; }
    observe() {}
    disconnect = disconnect;
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

/** A feed as a browser scrolls it: its position never passes its bottom. */
const mountFeed = (contentHeight: number) => {
  let height = contentHeight;
  let top = 0;
  const el = document.createElement('div');
  Object.defineProperties(el, {
    scrollHeight: { get: () => height },
    clientHeight: { value: VIEW_HEIGHT },
    scrollTop: { get: () => top, set: (value: number) => { top = Math.max(0, Math.min(value, height - VIEW_HEIGHT)); } },
  });
  let follow!: ReturnType<typeof useLatestEdgeFollow>;
  const wrapper = mount(defineComponent({
    setup() {
      const content = ref<HTMLElement | null>(null);
      follow = useLatestEdgeFollow({ container: () => el, content, writeScrollTop: (write) => write(el) });
      return () => h('div', { ref: content });
    },
  }));
  follow.scrollToLatest();
  return {
    follow, wrapper,
    fromBottom: () => height - top - VIEW_HEIGHT,
    top: () => top,
    setHeight: (next: number) => { height = next; el.scrollTop = top; },
    scrollBy: (delta: number) => { el.scrollTop = top + delta; follow.readPosition(el); },
    scrollEvent: () => follow.readPosition(el),
  };
};

describe('useLatestEdgeFollow', () => {
  it('stays at the latest message when a picture makes the content taller', () => {
    const feed = mountFeed(1_000);
    feed.setHeight(1_490);
    contentResized();
    expect(feed.fromBottom()).toBe(0);
  });

  it('keeps following when the browser reports a scroll after the content grew and before the feed moved', () => {
    const feed = mountFeed(1_000);
    feed.setHeight(1_490);
    feed.scrollEvent();
    expect(feed.follow.following.value).toBe(true);
    contentResized();
    expect(feed.fromBottom()).toBe(0);
  });

  it('keeps following through a small shrink (the picture\'s name goes) that the browser reports after the growth', () => {
    const feed = mountFeed(1_000);
    feed.setHeight(976);
    contentResized();
    feed.setHeight(1_466);
    feed.scrollEvent();
    contentResized();
    expect(feed.fromBottom()).toBe(0);
  });

  it('leaves a reader who moved up where they are, also when more arrives, until they return', () => {
    const feed = mountFeed(2_000);
    feed.scrollBy(-500);
    expect(feed.follow.following.value).toBe(false);
    feed.setHeight(2_490);
    contentResized();
    expect(feed.top()).toBe(1_100);

    feed.scrollBy(1_000);
    expect(feed.follow.following.value).toBe(true);
    feed.setHeight(2_600);
    contentResized();
    expect(feed.fromBottom()).toBe(0);
  });

  it('follows again on request, and a shorter conversation\'s bottom replaces the old edge', async () => {
    const feed = mountFeed(5_000);
    feed.scrollBy(-500);
    feed.setHeight(1_000); // another run in the same feed
    feed.follow.follow();
    await nextTick();
    expect(feed.fromBottom()).toBe(0);
    // With the old run's edge (4,600) every position of this one would read as a move up.
    feed.setHeight(1_490);
    feed.scrollEvent();
    expect(feed.follow.following.value).toBe(true);
  });

  it('stops observing the content on unmount', () => {
    const feed = mountFeed(1_000);
    feed.wrapper.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
