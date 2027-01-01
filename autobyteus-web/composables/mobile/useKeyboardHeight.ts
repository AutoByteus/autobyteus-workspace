import { onBeforeUnmount, onMounted, readonly, ref, type Ref } from 'vue';

/** The part of the screen still seen above a keyboard that lies over the page (iPhone). */
export type SeenArea = Readonly<{ height: number; top: number }>;

/** A soft keyboard takes at least this much; the bars and suggestion strips that come and go are smaller. */
const KEYBOARD_LEAST_PX = 100;

// One measurement per mounted consumer. Rotation can change the width while the keyboard is up.
function useKeyboardMeasure(report: (width: number, now: number, taken: number) => void) {
  const tallestAtWidth = new Map<number, number>();
  const measure = () => {
    const now = window.visualViewport?.height ?? window.innerHeight;
    const width = window.innerWidth;
    const tallest = Math.max(tallestAtWidth.get(width) ?? 0, now);
    tallestAtWidth.set(width, tallest);
    report(width, now, Math.round(tallest - now));
  };

  const listen = (on: boolean) => {
    const change = on ? 'addEventListener' : 'removeEventListener';
    window[change]('resize', measure);
    window.visualViewport?.[change]('resize', measure);
    window.visualViewport?.[change]('scroll', measure);
    document[change]('focusin', measure);
    document[change]('focusout', measure);
  };

  onMounted(() => {
    measure();
    listen(true);
  });
  onBeforeUnmount(() => listen(false));
}

/** Stays true during a tap that takes focus away from a field, until the keyboard actually closes. */
export function useKeyboardShown(): Readonly<Ref<boolean>> {
  const shown = ref(false);
  useKeyboardMeasure((_width, _now, taken) => { shown.value = taken >= KEYBOARD_LEAST_PX; });
  return readonly(shown);
}

/**
 * What the soft keyboard takes from the page while `field` has focus, on both phone systems: the tallest window seen at
 * this width minus the height seen now (autobyteus-986). On Android the window shrinks by itself; on the iPhone it keeps
 * its height and only the seen part shrinks, so `seen` then says where that part is, for a fixed layer to move into.
 * `onRoomGivenBack` hears of a keyboard that stops taking room while the field keeps the focus: one put away (Android's
 * Back) or switched to floating. No event says which, the window just grows back.
 */
export function useKeyboardHeight(field: Ref<HTMLElement | null>, onRoomGivenBack?: () => void) {
  const height = ref(0);
  const seen = ref<SeenArea | null>(null);
  /** The least seen at this width since the field has had the focus; null without it. */
  let least: { width: number; seen: number } | null = null;

  useKeyboardMeasure((width, now, taken) => {
    const focused = field.value !== null && document.activeElement === field.value;
    height.value = focused ? taken : 0;
    // A shrunk window needs nothing more; a covered one has a window taller than what is seen.
    const covered = height.value > 0 && window.innerHeight - now >= 1;
    seen.value = covered ? { height: now, top: window.visualViewport?.offsetTop ?? 0 } : null;

    if (!focused) {
      least = null;
    } else if (least?.width !== width || now < least.seen) {
      least = { width, seen: now };
    } else if (height.value < KEYBOARD_LEAST_PX && now - least.seen >= KEYBOARD_LEAST_PX) {
      least = { width, seen: now };
      onRoomGivenBack?.();
    }
  });

  return { height, seen };
}
