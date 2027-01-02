import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue';
import { useRoute } from 'vue-router';

const ROOM = 4;

/** Folded members may still be mounted. Their conversation represents them even though only the member is marked. */
function openRowBelow(rows: Element, builderRunId: string | null): DOMRect | undefined {
  const marked = rows.querySelectorAll('[aria-current], [aria-selected="true"]');
  for (const row of [...marked].reverse()) {
    const rect = row.getBoundingClientRect();
    if (rect.height > 0 && row.getAttribute('aria-hidden') !== 'true') return rect;
  }
  const conversation = builderRunId === null ? null
    : [...rows.children].find(row => row.getAttribute('data-run-id') === builderRunId);
  return (conversation ?? rows).querySelector('a, button')?.getBoundingClientRect();
}

/**
 * autobyteus-1083: the upper part of the left menu scrolls by itself. After every change of the page, the row of
 * the open page and the first row under it (or the one that is open) are in sight; what is in sight already doesn't move.
 * From his first own scroll, click or key in the menu on it stays as he left it, until the next page.
 */
export function useOpenNavRowInSight(section: Ref<HTMLElement | null>, builderRunId: Readonly<Ref<string | null>>): void {
  const route = useRoute();
  let following = true;
  /** Where the menu stood when the page changed. */
  let before = 0;
  let observer: ResizeObserver | null = null;

  const bringIntoSight = (): void => {
    const box = section.value;
    const item = box?.querySelector<HTMLElement>('[data-nav-active]');
    if (!following || !box || !item) return;
    const own = item.firstElementChild!.getBoundingClientRect();
    const rows = item.querySelector('ul');
    const last = (rows && openRowBelow(rows, builderRunId.value)) ?? own;
    const shift = box.scrollTop - box.getBoundingClientRect().top;
    const bottom = last.bottom + shift + ROOM;
    const both = bottom - (own.top + shift) + ROOM <= box.clientHeight;
    const top = (both ? own.top : last.top) + shift - ROOM;
    box.scrollTop = bottom > before + box.clientHeight ? bottom - box.clientHeight : Math.min(before, Math.max(0, top));
  };
  const release = (): void => { following = false; };
  const HIS = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const;

  onMounted(() => {
    const box = section.value;
    if (!box) return;
    HIS.forEach((name) => box.addEventListener(name, release, { passive: true }));
    // Rows come later, and the part changes its height with the window.
    bringIntoSight();
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(bringIntoSight);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
  });
  // Details within a page change only the query. A builder conversation has its own menu row.
  watch([() => route.path, builderRunId], () => {
    following = true;
    before = section.value?.scrollTop ?? 0;
    void nextTick(bringIntoSight);
  });
  onBeforeUnmount(() => {
    observer?.disconnect();
    HIS.forEach((name) => section.value?.removeEventListener(name, release));
  });
}
