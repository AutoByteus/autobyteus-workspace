import { inject, onBeforeUnmount, provide, type InjectionKey } from 'vue';

/** Makes `change`, which gives `image` its size, and leaves what the person sees where it stands. */
export type KeepPlace = (image: Element, change: () => void) => void;

const KEEP_PLACE_KEY: InjectionKey<KeepPlace> = Symbol('keepPlace');
const REST_CHECK_MS = 50;
const REST_CHECKS = 3;

/**
 * A scrolling feed keeps its place when a picture arrives in it (autobyteus-1002): at its latest message it stays there;
 * a reader below the picture keeps their line; a picture on the screen or below it opens in place. The place is measured,
 * the picture put in and the place corrected in one step; where the browser has corrected it, nothing is left to do.
 * iOS drops a correction made under a finger and ends a glide at one, so a picture above the reader waits until the feed
 * rests, and one that arrives at the latest message until the finger is up.
 */
export const provideKeepPlace = (feed: Readonly<{
  container: () => HTMLElement | null;
  /** The element that holds the rows: how far its bottom moves is how far everything below the picture moves. */
  content: () => HTMLElement | null;
  isAtLatest: (container: HTMLElement) => boolean;
  isTouched: () => boolean;
}>): void => {
  const waiting = new Map<Element, () => void>();
  let restTimer: ReturnType<typeof setInterval> | null = null;

  const isAbove = (image: Element, container: HTMLElement): boolean =>
    image.getBoundingClientRect().top < container.getBoundingClientRect().top;
  const mustWait = (image: Element): boolean => {
    const container = feed.container();
    if (!container) return false;
    return feed.isAtLatest(container) ? feed.isTouched() : isAbove(image, container);
  };
  const put = (image: Element, change: () => void): void => {
    const container = feed.container();
    const content = feed.content();
    if (!container || !content || (!isAbove(image, container) && !feed.isAtLatest(container))) return change();
    const bottom = content.getBoundingClientRect().bottom;
    change();
    const moved = content.getBoundingClientRect().bottom - bottom;
    if (Math.abs(moved) >= 1) container.scrollTop += moved; // less is the browser's rounding
  };
  const stopWaiting = (): void => {
    if (restTimer) clearInterval(restTimer);
    restTimer = null;
    waiting.clear();
  };
  const putAtRest = (): void => {
    let top = feed.container()?.scrollTop;
    let restingChecks = 0;
    restTimer = setInterval(() => {
      const now = feed.container()?.scrollTop;
      restingChecks = !feed.isTouched() && now === top ? restingChecks + 1 : 0;
      top = now;
      if (restingChecks < REST_CHECKS) return;
      const arrived = [...waiting];
      stopWaiting();
      for (const [image, change] of arrived) if (image.isConnected) put(image, change);
    }, REST_CHECK_MS);
  };
  onBeforeUnmount(stopWaiting);

  provide(KEEP_PLACE_KEY, (image, change) => {
    if (!mustWait(image)) {
      waiting.delete(image);
      put(image, change);
      return;
    }
    waiting.set(image, change);
    if (!restTimer) putAtRest();
  });
};

/** The feed around this component; outside one a change is just made. */
export const useKeepPlace = (): KeepPlace => inject(KEEP_PLACE_KEY, (_image, change) => change());
