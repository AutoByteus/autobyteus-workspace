import { onBeforeUnmount, onMounted } from 'vue';

/** Keep the Settings or run screen header on screen when the on-screen keyboard opens. Restore the viewport on exit. */
const KEY = 'interactive-widget';

export const useKeyboardResizesContent = (): void => {
  let previous: string | null = null;
  onMounted(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!meta || meta.content.includes(KEY)) return;
    previous = meta.content;
    meta.content = `${meta.content}, ${KEY}=resizes-content`;
  });
  onBeforeUnmount(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (meta && previous !== null) meta.content = previous;
  });
};
