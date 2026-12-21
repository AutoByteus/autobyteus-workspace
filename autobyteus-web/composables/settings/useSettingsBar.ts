import { onBeforeUnmount, onMounted, ref, shallowRef, type Ref } from 'vue';

/**
 * Settings on narrow screens (REQ-020). Below 768 px one slim bar names the page (pages/settings.vue).
 * A page that has opened one of its own entries gives the bar that step: its names, and the way back up.
 */
export interface SettingsBarStep { parent: string; current: string; up: () => void }
const step = shallowRef<SettingsBarStep | null>(null);
export const useSettingsBar = () => ({ step });

const media = (query: string): Readonly<Ref<boolean>> => {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);
  const onChange = (event: MediaQueryListEvent): void => { matches.value = event.matches; };
  onMounted(() => list.addEventListener('change', onChange));
  onBeforeUnmount(() => list.removeEventListener('change', onChange));
  return matches;
};
/** `bar`: the slim bar is there instead of the settings menu. `stacked`: a list and its details are not side by side, so first the list, then the entry. */
export const useSettingsLayout = () => ({ bar: media('(max-width: 767.98px)'), stacked: media('(max-width: 1023.98px)') });
