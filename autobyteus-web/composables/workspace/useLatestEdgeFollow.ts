import { nextTick, onBeforeUnmount, onMounted, onUpdated, ref, type Ref } from 'vue';
import { useOncePerFrame } from '~/composables/useOncePerFrame';

const NEAR_BOTTOM_THRESHOLD_PX = 40;

const isNearBottom = (el: HTMLElement): boolean =>
  el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM_THRESHOLD_PX;

/**
 * Whether a scrolling feed follows its latest message, and the move there. A feed that stands at its latest message stays
 * there when its content changes: a new row, a longer answer, or a picture that arrives after its text
 * (autobyteus-1002). Only the reader stops it, by moving up; content that grows below never does.
 */
export const useLatestEdgeFollow = (feed: Readonly<{
  container: () => HTMLElement | null;
  /** The element that holds the rows: a picture that arrives changes its height without a component update. */
  content: Readonly<Ref<HTMLElement | null>>;
  /** The feed's own guarded scroll write. */
  writeScrollTop: (write: (el: HTMLElement) => void) => void;
}>): {
  following: Readonly<Ref<boolean>>;
  readPosition: (el: HTMLElement) => void;
  scrollToLatest: () => void;
  follow: () => void;
} => {
  const following = ref(true);
  /** The scroll position at which the feed last stood at its latest message: only a position above it is the reader's. */
  let latestEdgeTop = 0;

  const readPosition = (el: HTMLElement): void => {
    if (isNearBottom(el)) {
      following.value = true;
      latestEdgeTop = el.scrollTop;
    } else if (el.scrollTop < latestEdgeTop) {
      following.value = false;
    }
  };
  const scrollToLatest = (): void => {
    feed.writeScrollTop((el) => {
      el.scrollTop = el.scrollHeight;
      latestEdgeTop = el.scrollTop;
    });
  };
  const follow = (): void => {
    following.value = true;
    void nextTick(scrollToLatest);
  };
  const stayAtLatest = (): void => {
    const el = feed.container();
    if (!el || !following.value) return;
    if (isNearBottom(el)) latestEdgeTop = el.scrollTop;
    else scrollToLatest();
  };

  onUpdated(useOncePerFrame(stayAtLatest)); // a layout read: once per frame (autobyteus-358)
  // Runs in the frame the content changed, before the browser reports the scroll it made to keep its own anchor.
  let contentHeight: ResizeObserver | null = null;
  onMounted(() => {
    if (typeof ResizeObserver === 'undefined' || !feed.content.value) return;
    contentHeight = new ResizeObserver(stayAtLatest);
    contentHeight.observe(feed.content.value);
  });
  onBeforeUnmount(() => contentHeight?.disconnect());

  return { following, readPosition, scrollToLatest, follow };
};
