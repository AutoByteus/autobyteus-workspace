import { watch, type Ref } from 'vue';

/** Handle a change in available height before paint. Scroll events can precede the observer in the same frame. */
export function useSizeChange(element: Ref<HTMLElement | null>, enabled: () => boolean, changed: () => void) {
  let handledHeight = 0;
  watch([element, enabled], ([el, active], _, onCleanup) => {
    if (!active || !el) return;
    handledHeight = el.clientHeight;
    const observer = new ResizeObserver(() => {
      if (handledHeight === el.clientHeight) return;
      handledHeight = el.clientHeight;
      changed();
    });
    observer.observe(el);
    onCleanup(() => observer.disconnect());
  }, { flush: 'post', immediate: true });

  return { pending: () => enabled() && element.value !== null && handledHeight !== element.value.clientHeight };
}
