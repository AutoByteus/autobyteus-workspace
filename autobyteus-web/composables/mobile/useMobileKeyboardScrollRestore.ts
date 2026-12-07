import { onBeforeUnmount, onMounted } from 'vue';

/**
 * The `/mobile` page's own scroll comes back when the keyboard closes (autobyteus-738 D-1, REQ-006). To reveal a focused
 * text field, WebKit scrolls the document, and it keeps part of that scroll after the keyboard has closed: the run
 * screen's header then sits under the status bar (measured: `scrollY` 145 after Send). When a text field takes focus
 * (from no focused text field), this notes the document's scroll; when focus has left every text field, it puts the
 * scroll back there, again at each `visualViewport` resize while the keyboard goes away, and forgets it once the visual
 * viewport is back to its height at the focus. Focus moving from one field to another keeps the first position.
 *
 * Owns the document scroll only (not the conversation's own scroll containers). Mounted once, by `MobileRemoteAccessShell`.
 */
const TEXT_INPUT_TYPES = new Set(['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number']);

const isTextField = (element: Element | null): boolean => {
  if (!element) return false;
  if (element instanceof HTMLTextAreaElement) return true;
  if (element instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(element.type.toLowerCase());
  return element instanceof HTMLElement && element.isContentEditable;
};

export const useMobileKeyboardScrollRestore = (): void => {
  /** The document's scroll and the visual viewport's height when a text field took focus; null when none is focused. */
  let remembered: { x: number; y: number; viewportHeight: number | null } | null = null;
  /** Focus has left every text field: the keyboard is going away. */
  let closing = false;
  let pendingFocusOut: ReturnType<typeof setTimeout> | null = null;

  const viewportHeight = (): number | null => window.visualViewport?.height ?? null;

  const restore = (): void => {
    if (!remembered || !closing) return;
    if (isTextField(document.activeElement)) {
      closing = false;
      return;
    }
    if (window.scrollX !== remembered.x || window.scrollY !== remembered.y) window.scrollTo(remembered.x, remembered.y);
    const height = viewportHeight();
    const keyboardGone = remembered.viewportHeight === null || height === null || height >= remembered.viewportHeight - 1;
    if (keyboardGone) {
      remembered = null;
      closing = false;
    }
  };

  const onFocusIn = (event: FocusEvent): void => {
    if (!isTextField(event.target as Element | null)) return;
    closing = false;
    if (remembered) return;
    remembered = { x: window.scrollX, y: window.scrollY, viewportHeight: viewportHeight() };
  };

  const onFocusOut = (): void => {
    if (!remembered) return;
    // The next focus lands after this event: read it once it has.
    if (pendingFocusOut !== null) clearTimeout(pendingFocusOut);
    pendingFocusOut = setTimeout(() => {
      pendingFocusOut = null;
      if (isTextField(document.activeElement)) return;
      closing = true;
      restore();
    }, 0);
  };

  onMounted(() => {
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    window.visualViewport?.addEventListener('resize', restore);
  });
  onBeforeUnmount(() => {
    document.removeEventListener('focusin', onFocusIn);
    document.removeEventListener('focusout', onFocusOut);
    window.visualViewport?.removeEventListener('resize', restore);
    if (pendingFocusOut !== null) clearTimeout(pendingFocusOut);
  });
};
