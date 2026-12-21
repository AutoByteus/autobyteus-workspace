import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLocalization } from '~/composables/useLocalization';
import { useSettingsBar, useSettingsLayout } from './useSettingsBar';

/** Where each list was when one of its entries was opened. */
const places: Record<string, number> = {};

/**
 * The entry chosen in the list of API keys or Others. Side by side it is only remembered here. Stacked, it is a page of its own with an
 * address: the list is always the step before it, so the bar's arrow and the browser's or phone's Back both lead there.
 */
export function useVaultEntry(options: { tab: 'keys' | 'other'; param: 'provider' | 'owner'; resolve: (id: string) => string | null; first: () => string; name: (id: string) => string; element: (id: string) => string }) {
  const route = useRoute();
  const router = useRouter();
  const { t } = useLocalization();
  const { step } = useSettingsBar();
  const { bar, stacked } = useSettingsLayout();

  const asked = computed(() => { const id = route.query[options.param]; return typeof id === 'string' && id ? options.resolve(id) : null; });
  const beside = ref(asked.value ?? options.first());
  /** Chosen by the owner or by a link, not only the first one. */
  let chosen = Boolean(asked.value);
  const selected = computed(() => stacked.value ? asked.value ?? '' : beside.value);
  const opened = computed(() => stacked.value && asked.value !== null);

  const list = () => ({ path: '/settings', query: { section: 'vault', ...(options.tab === 'keys' ? {} : { tab: options.tab }) } });
  const toList = async () => { if (router.resolve(list()).fullPath !== route.fullPath) await router.replace(list()); };
  const open = async (id: string) => { await toList(); await router.push({ ...list(), query: { ...list().query, [options.param]: id }, state: { vaultList: true } }); };
  const select = (id: string) => { chosen = true; beside.value = id; if (stacked.value) void open(id); };
  /** Up to the list. */
  const up = () => { if (window.history.state?.vaultList) router.back(); else void toList(); };
  /** The entry is gone, for example a removed provider. */
  const gone = () => { chosen = false; beside.value = options.first(); if (stacked.value) up(); };
  /** This entry became another one: a saved new provider. */
  const become = (id: string) => { beside.value = id; if (stacked.value) void router.replace({ ...list(), query: { ...list().query, [options.param]: id }, state: { vaultList: true } }); };

  /** Beside the details a link can name an entry low in the list: it comes into view. */
  const entry = (id: string) => Array.from(document.querySelectorAll<HTMLElement>('#vault-panel [data-testid]'))
    .find(el => el.dataset.testid === options.element(id));
  const showLinked = async () => { await nextTick(); if (asked.value && !stacked.value) entry(asked.value)?.scrollIntoView({ block: 'nearest' }); };
  onMounted(showLinked);
  watch(asked, (id) => { if (id) { beside.value = id; chosen = true; void showLinked(); } });
  // A link straight to an entry, or a window that became narrow: puts the list before it.
  watch([asked, stacked], async ([id, now], [, was]) => {
    if (!now) return;
    if (was === false && chosen && id !== beside.value) await open(beside.value);
    else if (id && !window.history.state?.vaultList) await open(String(route.query[options.param]));
  }, { immediate: true });

  watch(opened, async (now, was) => {
    const panel = document.getElementById('vault-panel');
    if (!panel || !stacked.value) return;
    const last = was ? beside.value : '';
    if (now) places[options.tab] = panel.scrollTop;
    await nextTick();
    panel.scrollTop = now ? 0 : places[options.tab] ?? 0;
    (now ? document.getElementById('vault-entry') : entry(last))?.focus({ preventScroll: true });
  });
  watchEffect(() => { step.value = opened.value ? { parent: t('settings.vault.title'), current: options.name(selected.value), up } : null; });
  onBeforeUnmount(() => { step.value = null; });

  return { bar, stacked, opened, selected, select, gone, become };
}
