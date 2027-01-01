import { computed, onBeforeUnmount, onMounted, readonly, ref, watch, type Ref } from 'vue';
import { useKeyboardShown } from '~/composables/mobile/useKeyboardHeight';
import { isTextField } from '~/utils/textField';

const PHONE_FOLD_MAX_SIDE = 600;
const LONG_PRESS_MS = 500;
const SETTLING_MS = 500;

/** Elements that act on a tap: a tap on them, or inside them, never folds (TR-002). */
const ACTS_ON_TAP = [
  'a', 'button', 'input', 'textarea', 'select', 'summary', 'label', 'video', 'audio', 'img', 'iframe',
  '[role="button"]', '[role="link"]', '[role="switch"]', '[role="tab"]', '[role="menuitem"]', '[role="checkbox"]',
  '[role="option"]', '[tabindex]:not([tabindex="-1"])', '[contenteditable="true"]', '[contenteditable=""]',
  '.cursor-pointer', '[data-no-fold]', '[data-user-action-request]',
].join(',');

export interface PhoneComposerFoldOptions {
  /** The phone runtime (the host's `isMobileRemoteAccessRuntime()`); off it the fold never applies. */
  phoneRuntime: boolean;
  /** The host shows a message box for this run (not read-only, not owned by an application). */
  hasComposer: Ref<boolean>;
  runId: () => string;
  dictating: () => boolean;
  /** The composer target's not-delivered notice: when it appears, the box opens (TR-008). */
  notDelivered: () => unknown;
  /** The composer region element; it stays mounted while folded. */
  region: Ref<HTMLElement | null>;
  /** The box's text field. */
  field: () => HTMLTextAreaElement | null;
}

const isPhoneSize = (): boolean => {
  const shorterScreenSide = Math.min(window.screen?.width ?? Infinity, window.screen?.height ?? Infinity);
  return shorterScreenSide < PHONE_FOLD_MAX_SIDE || window.innerWidth < PHONE_FOLD_MAX_SIDE;
};

const hasTextSelection = (): boolean => {
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && selection.toString().trim());
};

export const usePhoneComposerFold = (options: PhoneComposerFoldOptions) => {
  const phoneSize = ref(false);
  const foldedState = ref(false);
  const available = computed(() => options.phoneRuntime && phoneSize.value);
  const folded = computed(() => foldedState.value && available.value && options.hasComposer.value);

  const keyboardShown = options.phoneRuntime ? useKeyboardShown() : ref(false);
  const keyboardOpen = () => keyboardShown.value && isTextField(document.activeElement);
  const buttonsAway = ref(false);
  // A tap on a request card's Send blurs its field before the keyboard is gone. Keep the buttons out of the way.
  watch(keyboardShown, (shown) => {
    buttonsAway.value = shown && folded.value && isTextField(document.activeElement);
  });

  const onResize = () => { phoneSize.value = isPhoneSize(); };
  if (options.phoneRuntime) {
    onMounted(() => {
      onResize();
      window.addEventListener('resize', onResize);
    });
    onBeforeUnmount(() => window.removeEventListener('resize', onResize));
  }

  // What was true when the tap began: a long press, a selection the tap clears, a keyboard the tap closes.
  let downAt = 0;
  let hadSelection = false;
  let keyboardWasShowing = false;
  const onFeedPointerDown = () => {
    if (!available.value || !options.hasComposer.value) return;
    downAt = Date.now();
    hadSelection = hasTextSelection();
    keyboardWasShowing = keyboardOpen();
  };

  const onFeedClick = (event: MouseEvent) => {
    if (!available.value || !options.hasComposer.value || event.defaultPrevented) return;
    // A card can redraw the tapped choice before the event reaches the feed. Its original path is still intact.
    for (const element of event.composedPath()) {
      if (element === event.currentTarget) break;
      if (element instanceof Element && element.matches(ACTS_ON_TAP)) return;
    }
    // Even when already folded, don't let Chrome cover the button with its search panel.
    event.preventDefault();
    if (hadSelection || hasTextSelection() || (downAt && Date.now() - downAt > LONG_PRESS_MS)) return;
    const active = document.activeElement;
    if (keyboardWasShowing || keyboardOpen()) {
      if (active instanceof HTMLElement && isTextField(active)) active.blur();
      return;
    }
    if (folded.value || options.dictating()) return;
    if (active instanceof HTMLElement && options.region.value?.contains(active)) active.blur();
    foldedState.value = true;
  };

  // Send may appear right under the second tap of a double tap. Leave the field focused and the box untappable.
  const settling = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onMouseDown = (event: MouseEvent) => {
    if (settling.value) event.preventDefault();
  };
  onBeforeUnmount(() => clearTimeout(timer));

  /**
   * The keyboard button: the region is shown and the field focused synchronously, inside the tap. iOS opens the
   * keyboard only for a focus made within the user's gesture, so neither waits for the next render.
   */
  const unfold = () => {
    const region = options.region.value;
    if (region) region.style.display = '';
    foldedState.value = false;
    settling.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => { settling.value = false; }, SETTLING_MS);
    options.field()?.focus();
  };

  watch(options.runId, () => { foldedState.value = false; });
  watch(available, (isAvailable) => { if (!isAvailable) foldedState.value = false; });
  watch(options.hasComposer, (hasComposer) => { if (!hasComposer) foldedState.value = false; });
  watch(options.notDelivered, (notice) => { if (notice) foldedState.value = false; });

  return { available, folded, buttonsAway: readonly(buttonsAway), settling: readonly(settling),
    onFeedPointerDown, onFeedClick, onMouseDown, unfold };
};
