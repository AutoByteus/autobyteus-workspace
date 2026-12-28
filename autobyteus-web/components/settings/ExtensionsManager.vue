<template>
  <div class="flex w-full flex-col gap-6">
    <header>
      <h2 :class="pageTitle">{{ t('settings.components.settings.ExtensionsManager.optional_capabilities') }}</h2>
      <p :class="pageText">{{ t('extensions.page.lead') }}</p>
      <p v-if="isDesktop" class="flex flex-wrap items-center gap-x-2 pt-3 text-sm text-gray-600" data-testid="extensions-node-line">
        <svg class="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="14" height="9" rx="1.5" /><path d="M7 16.5h6M10 13v3.5" stroke-linecap="round" /></svg>
        <span>{{ t('extensions.page.nodeLine') }}</span>
        <span class="font-medium text-gray-900">{{ nodeName }}</span>
        <span class="text-gray-500">· {{ windowNode.isEmbeddedWindow ? t('extensions.page.thisComputer') : nodeAddress }}</span>
      </p>
    </header>

    <div v-if="!isDesktop" class="rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-600" data-testid="extensions-browser-note">{{ t('extensions.page.browserOnly') }}</div>

    <template v-else>
      <!-- No owner credential for this window's node: its extensions are owner only (REQ-005). -->
      <div v-if="!canManage" class="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm leading-6 text-gray-700" data-testid="extensions-owner-note">
        <svg class="mt-1 h-4 w-4 flex-shrink-0 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="1.5" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>
        <p>
          {{ t('extensions.page.ownerOnly', { node: nodeName }) }}
          <NuxtLink to="/nodes?nodeTab=manage" class="font-medium text-blue-700 hover:text-blue-800">{{ t('extensions.page.ownerOnlyLink') }}</NuxtLink>
        </p>
      </div>

      <template v-else>
        <div v-if="store.list?.catalog === 'unverified'" class="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800" role="alert" data-testid="extensions-catalog-unverified">
          <svg class="mt-1 h-4 w-4 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 6.5v4M10 13.5v.01" stroke-linecap="round" /></svg>
          <p>{{ t('extensions.page.catalogUnverified') }}</p>
        </div>
        <div v-else-if="store.list?.catalog === 'unreachable'" class="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-6 text-gray-700" role="status" data-testid="extensions-catalog-offline">
          <svg class="mt-1 h-4 w-4 flex-shrink-0 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7.5a10 10 0 0 1 14 0M5.5 10.5a6.5 6.5 0 0 1 9 0M8 13.5a3 3 0 0 1 4 0M3 3l14 14" stroke-linecap="round" /></svg>
          <p>{{ t('extensions.page.catalogOffline') }}</p>
        </div>
        <div v-if="store.error" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="extensions-error">{{ store.error }}</div>
        <p v-if="!store.list && !store.error" class="flex items-center gap-2 text-sm text-gray-500" data-testid="extensions-loading">
          <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500 motion-reduce:animate-none" aria-hidden="true" />
          {{ t('extensions.page.loading') }}
        </p>

        <ExtensionCard v-for="item in otherItems" :status-in-page="item.id === 'voice-input'" :key="item.id" :item="item" :platform="store.list?.platform ?? ''" :user-desktop="store.list?.userDesktop ?? null" :on-windows="windowNode.isWindowsOwnWindow" :can-install="store.canInstall">
          <template v-if="item === windowsEngineCardFallback" #unavailable>
            {{ t('extensions.computerEngine.notAvailableYet') }}
          </template>
          <!-- Windows owns its shares and node controls even when there is no extension page. -->
          <template v-if="item.id === 'computer-engine' && windowNode.isWindowsOwnWindow" #windows-node>
            <ComputerEnginePanels :on="item.state === 'installed' && item.enabled === true" :node-name="nodeName" />
          </template>
          <template v-else-if="item.id === 'computer-engine' && item.state === 'installed'" #before-page>
            <ComputerEnginePanels :on="item.enabled === true" :node-name="nodeName" />
          </template>
          <template #notice>
            <EngineUpdateSteps
              v-if="item.provides === 'computer-engine' && item.updateFailure"
              :version="item.updateFailure.version"
            />
          </template>
          <template #after-page>
            <VoiceMicrophonePanel
              v-if="item.id === 'voice-input' && voice.dictatesOn(windowNode.entryId)"
              :enabled="item.state === 'installed' && item.enabled === true"
              :ready="item.ready === true"
            />
          </template>
        </ExtensionCard>

        <!-- autobyteus-737 (REQ-014): the private network's providers, grouped by their role (never by their id). -->
        <section v-if="providerItems.length" id="network-providers" class="flex flex-col gap-4" data-testid="extensions-network-providers">
          <h3 class="pt-2 text-sm font-semibold uppercase tracking-wide text-gray-500">{{ t('extensions.page.networkProviders') }}</h3>
          <ExtensionCard v-for="item in providerItems" :key="item.id" :item="item" :platform="store.list?.platform ?? ''" :user-desktop="store.list?.userDesktop ?? null" :on-windows="windowNode.isWindowsOwnWindow" :can-install="store.canInstall">
            <template #before-page>
              <PrivateNetworkBlockedNotice />
            </template>
          </ExtensionCard>
        </section>

        <p v-if="!windowNode.isEmbeddedWindow" class="flex items-start gap-2 text-sm leading-6 text-gray-500" data-testid="extensions-voice-note">
          <svg class="mt-1 h-4 w-4 flex-shrink-0 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 9v4.5M10 6.5v.01" stroke-linecap="round" /></svg>
          {{ store.itemOf('voice-input') ? t('extensions.page.voiceOnThisNode', { node: nodeName }) : t('extensions.page.voiceElsewhere') }}
        </p>
      </template>
    </template>

    <ExtensionDialogs :node-name="nodeName" />
    <!-- autobyteus-736 (UI/UX spec own-vpn-736): switching network providers -->
    <ProviderSwitchDialog />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import ExtensionCard from '~/components/settings/extensions/ExtensionCard.vue';
import EngineUpdateSteps from '~/components/settings/sharedFolders/EngineUpdateSteps.vue';
import ExtensionDialogs from '~/components/settings/extensions/ExtensionDialogs.vue';
import ProviderSwitchDialog from '~/components/settings/nodes/ProviderSwitchDialog.vue';
import VoiceMicrophonePanel from '~/components/settings/extensions/VoiceMicrophonePanel.vue';
import PrivateNetworkBlockedNotice from '~/components/settings/extensions/PrivateNetworkBlockedNotice.vue';
import { useFirstStartEngineInstall } from '~/composables/useFirstStartEngineInstall';
import ComputerEnginePanels from '~/components/settings/sharedFolders/ComputerEnginePanels.vue';
import { useLocalization } from '~/composables/useLocalization';
import { useVoiceInputStore } from '~/stores/voiceInputStore';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { PRIVATE_NETWORK_ROLE, type ExtensionItem } from '~/types/extensions';
import { useNodeAccessStore } from '~/stores/nodeAccessStore';
import { useNodeStore } from '~/stores/nodeStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { pageText, pageTitle } from '~/components/settings/styles/settingsStyles';

/** Settings → Extensions: the extensions of this window's node (REQ-001, REQ-011), managed with its owner credential (REQ-005). */
const { t, resolvedLocale } = useLocalization();
const store = useExtensionsStore();
const voice = useVoiceInputStore();
const nodeStore = useNodeStore();
const windowNode = useWindowNodeContextStore();
const installFirstEngine = useFirstStartEngineInstall();
const access = useNodeAccessStore();

/** Extensions are managed in the desktop app, which holds the owner credentials of its nodes. */
const isDesktop = typeof window !== 'undefined' && Boolean(window.electronAPI);
const entry = computed(() => nodeStore.getEntryById(windowNode.entryId));
const nodeName = computed(() => entry.value?.name ?? t('extensions.page.thisNode'));
const nodeAddress = computed(() => (entry.value?.baseUrl ?? '').replace(/^https?:\/\//, ''));
const needsConnecting = computed(() => !windowNode.isEmbeddedWindow && access.stateOf(windowNode.entryId) === 'needs_connecting');
const canManage = computed(() => !store.notOwner && !needsConnecting.value);
const providerItems = computed(() => store.items.filter((item) => item.provides === PRIVATE_NETWORK_ROLE));
// Presentation only. Install, Remove and first start must always see the real list.
const windowsEngineCardFallback = computed<ExtensionItem | null>(() => {
  if (!windowNode.isWindowsOwnWindow || (!store.list && !store.error) || store.itemOf('computer-engine')) return null;
  const text = { name: t('extensions.computerEngine.name'), description: t('extensions.computerEngine.summary') };
  return {
    id: 'computer-engine', provides: 'computer-engine', ...text, translations: { [resolvedLocale.value]: text },
    state: 'notAvailableHere', platforms: [], agentTools: [], agentSkills: [], requiredDesktops: [], notAvailableReason: null, networkKind: null, ownerRun: false, needsSetup: false, removeWarning: null,
    catalogVersion: null, installedVersion: null, enabled: null, ready: null, starting: false,
    progress: null, message: null, messageTranslations: null, turnOffWarning: null, failureMessage: null, update: null, updateFailure: null,
  };
});
const otherItems = computed(() => {
  const items = store.items.filter((item) => item.provides !== PRIVATE_NETWORK_ROLE);
  if (windowsEngineCardFallback.value) items.unshift(windowsEngineCardFallback.value);
  return items;
});

onMounted(async () => {
  if (!isDesktop) return;
  await access.initialize();
  if (!needsConnecting.value) {
    await store.open();
    if (windowNode.isWindowsOwnWindow) await installFirstEngine();
  }
});
onBeforeUnmount(() => store.close());

/**
 * A link with `extension=`: its card comes into view as soon as it is known. An installed one opens its settings first,
 * and one installed later opens and comes into view again (the first start on Windows). A poll in between moves nothing.
 */
const route = useRoute();
const wanted = typeof route.query.extension === 'string' ? route.query.extension : null;
/** autobyteus-951: the link opens a phone's panel on that page (`add=phone`, `renew=<device>`). */
const opensPanel = route.query.add !== undefined || route.query.renew !== undefined;
let shown = false;
let opened = false;
const wantedState = computed(() => {
  if (!wanted) return null;
  const fallback = wanted === 'computer-engine' ? windowsEngineCardFallback.value : null;
  return (store.itemOf(wanted) ?? fallback)?.state;
});
const cardOf = (id: string): Element | null | undefined => document.getElementById(`extension-title-${id}`)?.closest('section');
watch(wantedState, async (state) => {
  if (!wanted || opened || !state) return;
  if (state === 'installed') {
    store.openPages[wanted] = true;
    opened = true;
  } else if (shown) {
    return;
  }
  shown = true;
  await nextTick();
  // A share link means the Computer Engine's Shared folders, when they are on the page.
  const sharedFolders = wanted === 'computer-engine' ? document.getElementById('shared-folders') : null;
  (sharedFolders ?? cardOf(wanted))?.scrollIntoView({ block: 'start' });
  // autobyteus-951: the page of a network the owner makes tells its height a moment later, so its card is brought up
  // once more. A phone's panel brings itself into view.
  if (opened && store.itemOf(wanted)?.ownerRun && !opensPanel) {
    setTimeout(() => cardOf(wanted)?.scrollIntoView({ block: 'start' }), 500);
  }
}, { immediate: true });

/** autobyteus-945: settings that opened for a network to set up (after Install, after a switch to it) come into view. */
const openForSetup = computed(() => store.items.find((item) => item.ownerRun && item.needsSetup && store.openPages[item.id])?.id ?? null);
watch(openForSetup, async (id) => {
  if (!id) return;
  await new Promise((resolve) => setTimeout(resolve, 400)); // the page tells its height first
  cardOf(id)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}, { immediate: true });
</script>
