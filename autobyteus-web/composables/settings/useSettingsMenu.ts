import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLocalization } from '~/composables/useLocalization';
import { useSettingsBar, useSettingsLayout } from './useSettingsBar';

export type SettingsSection =
  | 'profile'
  | 'vault'
  | 'agent-runtimes'
  | 'model-routing'
  | 'token-usage'
  | 'display'
  | 'language'
  | 'extensions'
  | 'updates'
  | 'local-tools'
  | 'mcp-servers'
  | 'agent-packages'
  | 'server-settings';
export type ServerSettingsMode = 'quick' | 'embedding' | 'advanced' | 'migrations';

const SHEET: Array<{ id: SettingsSection; labelKey: string; modes?: Array<{ mode: ServerSettingsMode; labelKey: string }> }> = [
  { id: 'profile', labelKey: 'settings.page.sections.profile' },
  { id: 'vault', labelKey: 'settings.page.sections.vault' },
  { id: 'agent-runtimes', labelKey: 'settings.page.sections.agentRuntimes' },
  { id: 'model-routing', labelKey: 'settings.page.sections.modelRouting' },
  { id: 'token-usage', labelKey: 'settings.page.sections.tokenUsage' },
  { id: 'display', labelKey: 'settings.page.sections.display' },
  { id: 'language', labelKey: 'settings.page.sections.language' },
  { id: 'local-tools', labelKey: 'settings.page.sections.localTools' },
  { id: 'mcp-servers', labelKey: 'settings.page.sections.mcpServers' },
  { id: 'agent-packages', labelKey: 'settings.page.sections.agentPackages' },
  { id: 'server-settings', labelKey: 'settings.page.sections.serverSettings', modes: (['quick', 'embedding', 'advanced', 'migrations'] as const).map((mode) => ({ mode, labelKey: `settings.page.serverSettings.${mode}` })) },
  { id: 'extensions', labelKey: 'settings.page.sections.extensions' },
  { id: 'updates', labelKey: 'settings.page.sections.updates' },
];

export function useSettingsMenu(
  activeSection: Ref<SettingsSection>,
  serverSettingsMode: Ref<ServerSettingsMode>,
  narrowFocusFallbackRef: Ref<HTMLButtonElement | null>,
) {
  const route = useRoute();
  const router = useRouter();
  const { t } = useLocalization();
  const { step } = useSettingsBar();
  /** The bar shows two steps: an entry opened in a page, one of the four pages of Server Settings, or the page itself. */
  const barParent = computed(() => step.value?.parent ?? t(activeSection.value === 'server-settings' ? 'settings.page.sections.serverSettings' : 'settings.page.title'));
  const barCurrent = computed(() => step.value?.current ?? t(activeSection.value === 'server-settings' ? `settings.page.serverSettings.${serverSettingsMode.value}` : SHEET.find((entry) => entry.id === activeSection.value)!.labelKey));
  const isCurrent = (id: SettingsSection, mode?: ServerSettingsMode): boolean => activeSection.value === id && (!mode || serverSettingsMode.value === mode);
  /**
   * The open menu is a step of its own in the history, with the address of the page under it. So Back closes it in every case, also when
   * Settings was opened by a link and the step before belongs to another site. Closing it takes the step away; choosing a page replaces it.
   */
  const { bar } = useSettingsLayout();
  /** The router keeps the marks of a step that it replaces, so they are taken off. */
  const PLAIN_STEP = { settingsMenu: undefined, vaultList: undefined };
  const menuStep = (): boolean => Boolean(window.history.state?.settingsMenu);
  const sectionSheetOpen = ref(bar.value && menuStep());
  const openSectionSheet = async (): Promise<void> => {
    sectionSheetOpen.value = true;
    const { path, query, hash } = route;
    await router.push({ path, query, hash, force: true, state: { vaultList: window.history.state?.vaultList, settingsMenu: true } });
    if (!sectionSheetOpen.value) { if (menuStep()) router.back(); return; } // closed again before its step was there
    await nextTick();
    document.querySelector<HTMLElement>('#settings-section-sheet [aria-current="page"]')?.focus();
  };
  const hideSectionSheet = (): void => { sectionSheetOpen.value = false; void nextTick(() => narrowFocusFallbackRef.value?.focus()); };
  const closeSectionSheet = (): void => { if (!sectionSheetOpen.value) return; hideSectionSheet(); if (menuStep()) router.back(); };
  const followHistory = (): void => { if (menuStep() && bar.value) sectionSheetOpen.value = true; else if (sectionSheetOpen.value) hideSectionSheet(); };
  onMounted(() => window.addEventListener('popstate', followHistory));
  onBeforeUnmount(() => window.removeEventListener('popstate', followHistory));
  /** A window that becomes wide has no bar and so no menu. */
  watch(bar, (now) => { if (!now) closeSectionSheet(); });
  /** Each page is a step in the history, so the browser's or phone's Back goes through the pages that were open. */
  const chooseSection = (id: SettingsSection, mode?: ServerSettingsMode): void => {
    if (isCurrent(id, mode) && !step.value) return closeSectionSheet();
    hideSectionSheet();
    activeSection.value = id;
    if (id === 'server-settings') serverSettingsMode.value = mode ?? 'quick';
    void router.replace({ path: '/settings', query: { section: id, ...(mode ? { mode } : {}) }, state: PLAIN_STEP });
  };
  const goBackToWorkspace = async (): Promise<void> => {
    const fromMenu = sectionSheetOpen.value && menuStep();
    sectionSheetOpen.value = false;
    try {
      await (fromMenu ? router.replace({ path: '/workspace', state: PLAIN_STEP }) : router.push('/workspace'));
    } catch (error) {
      console.error('settings page back navigation error:', error);
    }
  };

  return {
    SHEET, step, barParent, barCurrent, isCurrent, sectionSheetOpen, openSectionSheet, closeSectionSheet,
    chooseSection, goBackToWorkspace,
  };
}
