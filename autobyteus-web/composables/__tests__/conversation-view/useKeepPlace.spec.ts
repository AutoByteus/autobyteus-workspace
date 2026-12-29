// autobyteus-1002 REQ-004: what a person sees of a feed stays where it stands on the screen when a picture is put in, and
// a correction waits for the finger and for the glide, which iOS would drop or end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { provideKeepPlace, useKeepPlace, type KeepPlace } from '~/composables/workspace/useKeepPlace';

const VIEW_TOP = 60;
const VIEW_HEIGHT = 400;
const PICTURE_HEIGHT = 220;
const REST_MS = 150;

const rectAt = (top: number, height: number) => ({ top, bottom: top + height, height } as DOMRect);

/**
 * A feed as a browser lays it out: 2,000 px of content with pictures at the offsets given, each without a height until
 * it is put in. `browserKeepsPlace` is Chromium's own correction for content that grows above the view.
 */
const mountFeed = (options: { scrollTop: number; pictures: number[]; browserKeepsPlace?: boolean }) => {
  const feed = { height: 2_000, touched: false, correction: vi.fn() };
  let top = options.scrollTop;
  const container = document.createElement('div');
  Object.defineProperties(container, {
    scrollTop: {
      get: () => top,
      set: (value: number) => { feed.correction(); top = Math.max(0, Math.min(value, feed.height - VIEW_HEIGHT)); },
    },
  });
  container.getBoundingClientRect = () => rectAt(VIEW_TOP, VIEW_HEIGHT);
  const content = document.createElement('div');
  content.getBoundingClientRect = () => rectAt(VIEW_TOP - top, feed.height);
  document.body.append(content);

  const pictures = options.pictures.map((offset) => {
    const element = document.createElement('img');
    content.append(element);
    const picture = { element, offset, height: 0 };
    element.getBoundingClientRect = () => rectAt(VIEW_TOP - top + picture.offset, picture.height);
    return picture;
  });
  let keepPlace!: KeepPlace;
  const Child = defineComponent({ setup() { keepPlace = useKeepPlace(); return () => null; } });
  const wrapper = mount(defineComponent({
    setup() {
      provideKeepPlace({
        container: () => container,
        content: () => content,
        isAtLatest: () => feed.height - top - VIEW_HEIGHT <= 40,
        isTouched: () => feed.touched,
      });
      return () => h(Child);
    },
  }));
  return {
    feed, wrapper,
    arrive: (index: number) => {
      const picture = pictures[index]!;
      keepPlace(picture.element, () => {
        picture.height = PICTURE_HEIGHT;
        feed.height += PICTURE_HEIGHT;
        for (const later of pictures) if (later.offset > picture.offset) later.offset += PICTURE_HEIGHT;
        if (options.browserKeepsPlace && VIEW_TOP - top + picture.offset < VIEW_TOP) top += PICTURE_HEIGHT;
      });
    },
    isIn: (index: number) => pictures[index]!.height > 0,
    element: (index: number) => pictures[index]!.element,
    /** Where the content's last line stands on the screen: everything below the pictures moves with it. */
    lastLine: () => VIEW_TOP - top + feed.height,
    fromBottom: () => feed.height - top - VIEW_HEIGHT,
    /** The person's or the glide's own move. */
    scrollBy: (delta: number) => { top += delta; },
  };
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

describe('useKeepPlace', () => {
  it('at the latest message: put in at once, and the feed is at its latest message still', () => {
    const feed = mountFeed({ scrollTop: 1_600, pictures: [1_900] });
    feed.arrive(0);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.fromBottom()).toBe(0);
  });

  it('above the reader: put in when the feed rests, and their line does not move', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300] });
    const line = feed.lastLine();
    feed.arrive(0);
    expect(feed.isIn(0)).toBe(false);
    vi.advanceTimersByTime(REST_MS);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.lastLine()).toBe(line);
  });

  it.each([['on the screen', 1_000], ['below the screen', 1_700]])('%s: opens in place at once', (_where, offset) => {
    const feed = mountFeed({ scrollTop: 900, pictures: [offset] });
    feed.arrive(0);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.feed.correction).not.toHaveBeenCalled();
  });

  it('corrects nothing where the browser has done it', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300], browserKeepsPlace: true });
    const line = feed.lastLine();
    feed.arrive(0);
    vi.advanceTimersByTime(REST_MS);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.lastLine()).toBe(line);
    expect(feed.feed.correction).not.toHaveBeenCalled();
  });

  it('at the latest message with a finger on the feed: waits until the finger is up', () => {
    const feed = mountFeed({ scrollTop: 1_600, pictures: [1_900] });
    feed.feed.touched = true;
    feed.arrive(0);
    vi.advanceTimersByTime(1_000);
    expect(feed.isIn(0)).toBe(false);
    feed.feed.touched = false;
    vi.advanceTimersByTime(REST_MS);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.fromBottom()).toBe(0);
  });

  it('above the reader while a finger is on the feed, then while the page glides: waits for both', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300] });
    feed.feed.touched = true;
    feed.arrive(0);
    vi.advanceTimersByTime(1_000);
    feed.feed.touched = false;
    for (let step = 0; step < 6; step += 1) { feed.scrollBy(40); vi.advanceTimersByTime(50); }
    expect(feed.isIn(0)).toBe(false);
    const line = feed.lastLine();
    vi.advanceTimersByTime(REST_MS);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.lastLine()).toBe(line);
  });

  it('several that wait are put in together, each with its own correction', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300, 500] });
    const line = feed.lastLine();
    feed.arrive(0);
    feed.arrive(1);
    vi.advanceTimersByTime(REST_MS);
    expect([feed.isIn(0), feed.isIn(1)]).toEqual([true, true]);
    expect(feed.lastLine()).toBe(line);
  });

  it('one the reader has scrolled to while it waited opens in place', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300] });
    feed.arrive(0);
    feed.scrollBy(-700);
    vi.advanceTimersByTime(50 + REST_MS);
    expect(feed.isIn(0)).toBe(true);
    expect(feed.feed.correction).not.toHaveBeenCalled();
  });

  it('named again while it waits, a picture is put in once', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300] });
    const line = feed.lastLine();
    feed.arrive(0);
    feed.arrive(0);
    vi.advanceTimersByTime(REST_MS);
    expect(feed.feed.height).toBe(2_000 + PICTURE_HEIGHT);
    expect(feed.lastLine()).toBe(line);
  });

  it('drops one whose message was drawn again meanwhile, and all of them when the feed is gone', () => {
    const feed = mountFeed({ scrollTop: 900, pictures: [300, 500] });
    feed.arrive(0);
    feed.element(0).remove();
    vi.advanceTimersByTime(REST_MS);
    expect(feed.isIn(0)).toBe(false);

    feed.arrive(1);
    feed.wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(REST_MS);
    expect(feed.isIn(1)).toBe(false);
  });

  it('outside a feed the change is just made', () => {
    let keepPlace!: KeepPlace;
    mount(defineComponent({ setup() { keepPlace = useKeepPlace(); return () => null; } }));
    const change = vi.fn();
    keepPlace(document.createElement('img'), change);
    expect(change).toHaveBeenCalledTimes(1);
  });
});
