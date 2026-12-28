import { onBeforeUnmount, watch, type Ref } from 'vue';
import type { PicturePoint, Pinch, usePictureZoom } from '~/composables/usePictureZoom';
import type { useVncSession } from '~/composables/useVncSession';

/** Two fingers move this far before the gesture is decided. */
export const DECIDE_AFTER_PX = 12;

type Zoom = Pick<ReturnType<typeof usePictureZoom>, 'startPinch' | 'movePinch' | 'isPictureInside' | 'pictureAt'>;
type Input = Pick<ReturnType<typeof useVncSession>, 'cancelTouch' | 'scrollAt'>;
type Point = { x: number; y: number };

/** A two-finger gesture that is the picture's: where it started, and what it became. */
type Gesture = {
  pinch: Pinch;
  centre: Point;
  distance: number;
  kind: 'scroll' | 'move' | null;
  /** The finger movement already sent to the computer as scrolling. */
  scrolled: Point;
};

const centreOf = (a: Touch, b: Touch): Point => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
const distanceOf = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/**
 * Whose touch it is on the desktop viewer's stage in Control (autobyteus-986, DS-004): one finger is the computer's
 * (noVNC's); the moment a second one is down, the gesture is the picture's until every finger is up. noVNC would take a
 * two-finger gesture for itself and then lose the next tap, so it is made to give up the finger it was given, and no
 * later event of the gesture reaches it. Two fingers scroll the computer when the whole picture is in the stage and they
 * do not spread; otherwise they zoom and move the picture. It also keeps the place touched last (`lastTouched`), which
 * the zoom keeps in sight above the keyboard.
 *
 * It listens in the capture phase on the whole stage: noVNC's canvas is only a strip of it in portrait.
 */
export function useControlTouchGestures(
  stage: Ref<HTMLElement | null>,
  options: {
    /** Control: View only's gestures are the zoom's own. */
    active: () => boolean;
    /** The element noVNC draws into. */
    picture: Ref<HTMLElement | null>;
    zoom: () => Zoom;
    input: Input;
  },
) {
  /** The finger noVNC was told of: it fails on the end of one it never saw. */
  let given: number | null = null;
  let taken = false;
  let gesture: Gesture | null = null;
  let touched: PicturePoint | null = null;
  let attached: HTMLElement | null = null;

  /** The fingers that are on the stage (one resting on a bar is not part of the gesture). */
  const onStage = (touches: TouchList) =>
    Array.from(touches).filter((touch) => attached!.contains(touch.target as Node));

  /** Takes the gesture, or starts it again from where the fingers are (one was set down anew); it is decided once. */
  const begin = (first: Touch, second: Touch) => {
    taken = true;
    if (given !== null) options.input.cancelTouch(given);
    given = null;
    gesture = {
      pinch: options.zoom().startPinch(first, second),
      centre: centreOf(first, second),
      distance: distanceOf(first, second),
      kind: gesture?.kind ?? null,
      scrolled: { x: 0, y: 0 },
    };
  };

  const move = (current: Gesture, first: Touch, second: Touch) => {
    const centre = centreOf(first, second);
    const moved = { x: centre.x - current.centre.x, y: centre.y - current.centre.y };
    if (!current.kind) {
      const spread = Math.abs(distanceOf(first, second) - current.distance);
      const travelled = Math.hypot(moved.x, moved.y);
      if (Math.max(spread, travelled) < DECIDE_AFTER_PX) return;
      current.kind = spread <= travelled && options.zoom().isPictureInside() ? 'scroll' : 'move';
    }
    if (current.kind === 'move') {
      options.zoom().movePinch(current.pinch, first, second);
      return;
    }
    // Scrolled where the fingers came down, against their movement (the content follows the fingers).
    options.input.scrollAt(current.centre, current.scrolled.x - moved.x, current.scrolled.y - moved.y);
    current.scrolled = moved;
  };

  const touchedAt = (touch: Touch) => {
    if (options.picture.value?.contains(touch.target as Node)) touched = options.zoom().pictureAt(touch);
  };

  const onTouch = (event: TouchEvent) => {
    // The made-up fingers of `cancelTouch` pass here on their way to noVNC's canvas: they have no `touches`.
    if (!event.touches) return;
    const fingers = onStage(event.touches);
    const [first, second] = fingers;
    if (event.type === 'touchstart' && fingers.length === 1 && first) {
      // A single finger always starts afresh.
      taken = false;
      gesture = null;
      given = null;
      if (!options.active()) return;
      touchedAt(first);
      // noVNC listens on its canvas alone.
      if (first.target instanceof HTMLCanvasElement) given = first.identifier;
      return;
    }
    if (event.type === 'touchstart' && options.active() && first && second) begin(first, second);
    if (!taken) {
      if (fingers.length === 0) given = null;
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    if (event.type === 'touchmove' && gesture && first && second) move(gesture, first, second);
    if (fingers.length === 0) {
      taken = false;
      gesture = null;
    }
  };

  const EVENTS = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const;
  const attach = (element: HTMLElement | null) => {
    for (const type of EVENTS) attached?.removeEventListener(type, onTouch, { capture: true });
    attached = element;
    for (const type of EVENTS) attached?.addEventListener(type, onTouch, { capture: true, passive: false });
  };

  watch(stage, attach, { immediate: true, flush: 'post' });
  onBeforeUnmount(() => attach(null));

  return { lastTouched: (): PicturePoint | null => touched };
}
