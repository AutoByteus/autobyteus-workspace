import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

export const PICTURE_MAX_ZOOM = 4;
/** Two taps closer than this in time and space are a double tap; a single tap waits this long. */
export const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DISTANCE_PX = 30;
/** A touch that moves less than this is a tap, not a drag. */
const TAP_SLOP_PX = 8;
const WHEEL_ZOOM_STEP = 0.01;

type Point = { x: number; y: number };
type ClientPoint = { clientX: number; clientY: number };
/** A place in the picture, as parts of its width and height (0 to 1): it stays the same place at any zoom. */
export type PicturePoint = Readonly<{ u: number; v: number }>;
/** A running pinch: how far apart the two fingers started, the zoom then, and the picture point between them. */
export type Pinch = Readonly<{ startDistance: number; startScale: number; contentPoint: Point }>;
/**
 * A fixed area for the picture (the phone's desktop viewer): sizes, positions and resizes are the stage's, not the
 * gesture layer's or the window's, and the zoom survives the layer's absence (Control).
 */
export type PictureArea = Readonly<{
  /** The element that holds the picture: the room that is seen. */
  stage: Ref<HTMLElement | null>;
  /** What the keyboard takes of that room: the picture stays fitted to the room it has without it. */
  keyboardHeight: () => number;
  /** The place the user touched last, to keep in sight when the keyboard opens. */
  lastTouched: () => PicturePoint | null;
}>;
/** Where a zoomed picture is: its scale and its offset in the layer (what `restore` puts back). */
export type PictureZoomState = { scale: number; x: number; y: number };
/** The fitted picture inside the layer, at scale 1. */
type Box = { left: number; top: number; width: number; height: number };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** A fitted picture can come out larger than its stage by rounding (about 1e-14 px). */
const ROUNDING_PX = 0.5;
/** A touched place this close to the edge of the room is not in sight. */
const IN_SIGHT_MARGIN_PX = 24;

/**
 * Touch zoom of one fitted picture: the phone's Computers view's node desktop (DS-S3-4, view only: a page-level
 * transform, so no input reaches the desktop) and the phone viewer's images (autobyteus-472, moved here from
 * `composables/mobile/useNodeDesktopZoom.ts`). On the gesture layer above the picture: a two-finger pinch scales (1×–4×)
 * around the pinch centre, a one-finger drag pans, a double tap toggles Fit ↔ Fill (autobyteus-432:
 * at fit the picture grows, centred and undistorted, until it covers the layer; otherwise back to
 * fit), and a single tap (after the double-tap window) calls `onSingleTap`. Ctrl+wheel (a trackpad
 * pinch in a desktop browser) zooms around the pointer. Along each axis the picture is kept covering
 * the layer when it is larger than the layer, and centred when it is smaller, so no letterbox is panned
 * into view. `picture` gives the picture's own size (noVNC's canvas: the desktop's size), which noVNC
 * fits into the layer and centres; without one the layer is the picture. A resize or rotation returns to fit. While the layer is absent (Control) the picture stays
 * fitted, so noVNC's coordinates stay correct.
 *
 * With `area` (autobyteus-986: the phone's desktop viewer) the caller gives the picture element the box `box` instead
 * of a transform, so noVNC's coordinates follow the zoom and Control zooms too (`startPinch`, `movePinch`). The picture
 * is fitted into the stage's width and the stage's height plus the keyboard's, then scaled and placed inside the stage:
 * the keyboard takes room, not size. A change of height keeps the zoom; a change of width returns to fit; the keyboard
 * opening brings the last touched place into sight.
 *
 * `onCommit` hears where the picture is after each finished gesture
 * (a pinch or a drag ends, a double tap), and `restore` puts a remembered place back (autobyteus-472 REQ-006).
 */
export function usePictureZoom(
  layer: Ref<HTMLElement | null>,
  options: {
    onSingleTap?: () => void;
    picture?: () => { width: number; height: number } | null;
    onCommit?: (state: PictureZoomState) => void;
    area?: PictureArea;
  } = {},
) {
  const scale = ref(1);
  const x = ref(0);
  const y = ref(0);
  const transform = computed(() => `translate(${x.value}px, ${y.value}px) scale(${scale.value})`);

  const pointers = new Map<number, Point>();
  let pinch: Pinch | null = null;
  let drag: { start: Point; startX: number; startY: number; moved: boolean; at: number } | null = null;
  let lastTap: { point: Point; at: number } | null = null;
  /** This touch sequence (first finger down to last finger up) had two fingers: it ends in no tap. */
  let sequenceHadPinch = false;
  /** This touch sequence moved the picture (a pinch or a drag): its end is a finished gesture (`onCommit`). */
  let sequenceMoved = false;
  let singleTapTimer: ReturnType<typeof setTimeout> | null = null;
  let attached: HTMLElement | null = null;

  /** What the picture is placed in: the fixed area's stage, or the gesture layer. */
  const room = () => (options.area ? options.area.stage.value : attached);
  const size = () => ({ width: room()?.clientWidth ?? 0, height: room()?.clientHeight ?? 0 });
  /** What the picture is fitted into: the room, and in a fixed area also what the keyboard takes of it. */
  const fitSize = () => ({ width: size().width, height: size().height + (options.area?.keyboardHeight() ?? 0) });

  /** The fitted picture's box at scale 1: the picture's size fitted into `fitSize`, centred (as noVNC places it). */
  const pictureBox = (): Box => {
    const { width, height } = fitSize();
    const picture = options.picture?.();
    if (!picture || picture.width <= 0 || picture.height <= 0) return { left: 0, top: 0, width, height };
    const fit = Math.min(width / picture.width, height / picture.height);
    const fitted = { width: picture.width * fit, height: picture.height * fit };
    return { left: (width - fitted.width) / 2, top: (height - fitted.height) / 2, ...fitted };
  };

  /** The offset along one axis: covering the layer when the scaled picture is larger, else centred. */
  const offset = (wanted: number, layerSize: number, start: number, length: number, at: number) => {
    const scaled = length * at;
    if (scaled < layerSize) return (layerSize - scaled) / 2 - start * at;
    return clamp(wanted, layerSize - (start + length) * at, -start * at);
  };

  const place = (nextScale: number, nextX: number, nextY: number) => {
    const { width, height } = size();
    const box = pictureBox();
    scale.value = clamp(nextScale, 1, PICTURE_MAX_ZOOM);
    x.value = offset(nextX, width, box.left, box.width, scale.value);
    y.value = offset(nextY, height, box.top, box.height, scale.value);
  };

  /** Back to fit (double tap, Fit, a resize, a rotation; without a fixed area also Control). */
  const reset = () => {
    scale.value = 1;
    x.value = 0;
    y.value = 0;
    pinch = null;
    drag = null;
    // A fixed area is placed again: its room may be shorter than what the picture is fitted into (the keyboard).
    if (options.area) place(1, 0, 0);
  };

  const commit = () => options.onCommit?.({ scale: scale.value, x: x.value, y: y.value });

  /** Puts a remembered place back, kept inside the layer as any gesture is. */
  const restore = (state: PictureZoomState) => place(state.scale, state.x, state.y);

  /** Fit → Fill: the smallest scale at which the picture covers the layer, centred. Otherwise → Fit. */
  const toggleFill = () => {
    if (scale.value > 1) {
      reset();
      return;
    }
    const { width, height } = size();
    const box = pictureBox();
    if (box.width <= 0 || box.height <= 0) return;
    const cover = clamp(Math.max(width / box.width, height / box.height), 1, PICTURE_MAX_ZOOM);
    place(cover, width / 2 - (box.left + box.width / 2) * cover, height / 2 - (box.top + box.height / 2) * cover);
  };

  /** Scales to `nextScale` keeping the picture point under `at` (layer coordinates) where it is. */
  const zoomAround = (at: Point, nextScale: number) => {
    const content = { x: (at.x - x.value) / scale.value, y: (at.y - y.value) / scale.value };
    const bounded = clamp(nextScale, 1, PICTURE_MAX_ZOOM);
    place(bounded, at.x - content.x * bounded, at.y - content.y * bounded);
  };

  const local = (event: ClientPoint): Point => {
    const rect = room()!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  /** A pinch of two points in the room's coordinates, and where the fingers take the picture. */
  const pinchFrom = (first: Point, second: Point): Pinch => {
    const centre = middle(first, second);
    return {
      startDistance: Math.max(distance(first, second), 1),
      startScale: scale.value,
      contentPoint: { x: (centre.x - x.value) / scale.value, y: (centre.y - y.value) / scale.value },
    };
  };
  const pinchTo = (running: Pinch, first: Point, second: Point) => {
    const centre = middle(first, second);
    const nextScale = clamp(running.startScale * (distance(first, second) / running.startDistance), 1, PICTURE_MAX_ZOOM);
    place(nextScale, centre.x - running.contentPoint.x * nextScale, centre.y - running.contentPoint.y * nextScale);
  };
  /** Control's two fingers (the caller knows they are the picture's): start and move a pinch with their client points. */
  const startPinch = (first: ClientPoint, second: ClientPoint) => pinchFrom(local(first), local(second));
  const movePinch = (running: Pinch, first: ClientPoint, second: ClientPoint) => pinchTo(running, local(first), local(second));

  /** Whether the whole picture is inside the room (nothing to move to). */
  const isPictureInside = () => {
    const box = pictureBox();
    const { width, height } = size();
    return box.width * scale.value <= width + ROUNDING_PX && box.height * scale.value <= height + ROUNDING_PX;
  };

  /** The picture's place under a client point; null before the picture has a size. */
  const pictureAt = (point: ClientPoint): PicturePoint | null => {
    const box = pictureBox();
    if (box.width <= 0 || box.height <= 0) return null;
    const at = local(point);
    return {
      u: ((at.x - x.value) / scale.value - box.left) / box.width,
      v: ((at.y - y.value) / scale.value - box.top) / box.height,
    };
  };

  const clearSingleTap = () => {
    if (singleTapTimer) clearTimeout(singleTapTimer);
    singleTapTimer = null;
  };

  const startGesture = () => {
    const [first, second] = [...pointers.values()];
    if (first && second) {
      sequenceHadPinch = true;
      pinch = pinchFrom(first, second);
      drag = null;
    } else if (first) {
      drag = { start: first, startX: x.value, startY: y.value, moved: false, at: Date.now() };
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    event.preventDefault();
    if (pointers.size === 0) {
      sequenceHadPinch = false;
      sequenceMoved = false;
    }
    attached?.setPointerCapture?.(event.pointerId);
    pointers.set(event.pointerId, local(event));
    if (pointers.size > 2) return;
    startGesture();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, local(event));
    const [first, second] = [...pointers.values()];
    if (pinch && first && second) {
      pinchTo(pinch, first, second);
      sequenceMoved = true;
      return;
    }
    if (drag && first) {
      const dx = first.x - drag.start.x;
      const dy = first.y - drag.start.y;
      if (!drag.moved && Math.hypot(dx, dy) > TAP_SLOP_PX) drag.moved = true;
      if (drag.moved) {
        place(scale.value, drag.startX + dx, drag.startY + dy);
        sequenceMoved = true;
      }
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return;
    const point = local(event);
    const tap = drag && !drag.moved && !sequenceHadPinch && pointers.size === 1 && Date.now() - drag.at < DOUBLE_TAP_MS ? point : null;
    pointers.delete(event.pointerId);
    pinch = null;
    drag = null;
    // A finger lifted from a pinch continues as a drag from where it is.
    if (pointers.size === 1) startGesture();
    if (sequenceMoved && pointers.size === 0) commit();
    if (!tap) return;
    const now = Date.now();
    if (lastTap && now - lastTap.at < DOUBLE_TAP_MS && distance(lastTap.point, tap) < DOUBLE_TAP_DISTANCE_PX) {
      lastTap = null;
      clearSingleTap();
      toggleFill();
      commit();
      return;
    }
    lastTap = { point: tap, at: now };
    clearSingleTap();
    singleTapTimer = setTimeout(() => {
      singleTapTimer = null;
      options.onSingleTap?.();
    }, DOUBLE_TAP_MS);
  };

  const onPointerCancel = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    pinch = null;
    drag = null;
  };

  const onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomAround(local(event), scale.value * Math.exp(-event.deltaY * WHEEL_ZOOM_STEP));
  };

  const attach = (element: HTMLElement | null) => {
    if (attached) {
      attached.removeEventListener('pointerdown', onPointerDown);
      attached.removeEventListener('pointermove', onPointerMove);
      attached.removeEventListener('pointerup', onPointerUp);
      attached.removeEventListener('pointercancel', onPointerCancel);
      attached.removeEventListener('wheel', onWheel);
    }
    attached = element;
    pointers.clear();
    clearSingleTap();
    // A fixed area keeps its zoom when the layer goes or comes (Control ↔ View only); a running drag or pinch ends.
    if (options.area) {
      pinch = null;
      drag = null;
    } else {
      reset();
    }
    if (!element) return;
    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerCancel);
    // Not passive: preventDefault keeps the page itself from zooming on a trackpad pinch.
    element.addEventListener('wheel', onWheel, { passive: false });
  };

  /** Brings the last touched place into the room, to its middle, when the keyboard left it out of sight. */
  const showTouched = () => {
    const touched = options.area?.lastTouched();
    if (!touched) return;
    const box = pictureBox();
    const { height } = size();
    const margin = Math.min(IN_SIGHT_MARGIN_PX, height / 4);
    const at = y.value + (box.top + touched.v * box.height) * scale.value;
    if (at < margin || at > height - margin) place(scale.value, x.value, y.value + height / 2 - at);
  };

  let stageObserver: ResizeObserver | null = null;
  let stageWidth = 0;
  let keyboardSeen = 0;
  /** The fixed area changed size. The keyboard's height is read first: it is part of what the picture is fitted into. */
  const onAreaResize = () => {
    const keyboard = options.area!.keyboardHeight();
    const { width } = size();
    if (width === 0) return;
    if (stageWidth !== 0 && width !== stageWidth) reset();
    else place(scale.value, x.value, y.value);
    if (keyboard > keyboardSeen) showTouched();
    stageWidth = width;
    keyboardSeen = keyboard;
  };

  /** The fixed area's picture element: its place in the stage and its size (noVNC fits the picture into it). */
  const box = computed(() => {
    const keyboard = options.area?.keyboardHeight() ?? 0;
    return {
      left: `${x.value}px`,
      top: `${y.value}px`,
      width: `${scale.value * 100}%`,
      height: `calc(${scale.value * 100}% + ${keyboard * scale.value}px)`,
    };
  });

  watch(layer, attach);
  onMounted(() => {
    attach(layer.value);
    if (!options.area) {
      window.addEventListener('resize', reset);
      return;
    }
    if (typeof ResizeObserver === 'undefined' || !options.area.stage.value) return;
    stageObserver = new ResizeObserver(onAreaResize);
    stageObserver.observe(options.area.stage.value);
  });
  onBeforeUnmount(() => {
    attach(null);
    stageObserver?.disconnect();
    stageObserver = null;
    window.removeEventListener('resize', reset);
  });

  return { scale, transform, reset, restore, box, startPinch, movePinch, isPictureInside, pictureAt };
}
