<template>
  <div class="relative" :data-testid="`extension-page-${extensionId}`">
    <iframe
      ref="frame"
      :title="title"
      :src="src"
      sandbox="allow-scripts"
      allow="clipboard-write"
      referrerpolicy="no-referrer"
      class="block w-full border-0 bg-transparent"
      :style="{ height: `${height}px` }"
      @load="onLoad"
    />
    <p v-if="!sized" class="absolute inset-x-0 top-0 flex items-center gap-2 text-sm text-gray-500">
      <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500 motion-reduce:animate-none" aria-hidden="true" />
      {{ t('extensions.page.loading') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLocalization } from '~/composables/useLocalization';
import { pickFolderPath } from '~/composables/useNativeFolderDialog';
import { connectExtensionPage, type ExtensionPageOpen } from '~/services/extensions/extensionPageBridge';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { useNodeStore } from '~/stores/nodeStore';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { canUseLocalFolderPicker } from '~/utils/mobileFeatureGates';
import { saveTextFile } from '~/utils/download/saveTextFile';
import { deriveNodeEndpoints } from '~/utils/nodeEndpoints';

/**
 * An extension's own page (extension-contract.md §5), served by this window's node from the installed package with
 * the sandbox CSP, in a sandboxed frame without `allow-same-origin`: it reaches neither the node nor this page, only
 * its own extension's actions through the bridge. Its height comes from its `{ resize }` message.
 */
const props = defineProps<{ extensionId: string; title: string }>();
const { t, resolvedLocale } = useLocalization();
const store = useExtensionsStore();
const route = useRoute();
const router = useRouter();
const windowNode = useWindowNodeContextStore();
const nodeStore = useNodeStore();
/** This window is its node computer's own desktop window: the system's folder window shows that computer's folders. */
const ownComputer = () => canUseLocalFolderPicker({
  isEmbeddedWindow: windowNode.isEmbeddedWindow,
  hasElectronFolderDialog: typeof window.electronAPI?.showFolderDialog === 'function',
});
/** The folder chosen, `null` when the window was closed; a window that cannot be opened refuses the page's request. */
const pickFolder = async (): Promise<string | null> => {
  let failed = false;
  const chosen = await pickFolderPath(() => { failed = true; });
  if (failed) throw new Error('The folder window could not be opened.');
  return chosen && 'path' in chosen ? chosen.path : null;
};
/**
 * What a link from another page asked this page to open (contract 9 `open`): read once from the address and taken out of
 * it, so that reloading or going back asks for nothing again. Only the frame of the extension the link names reads it.
 */
const takeOpen = (): ExtensionPageOpen | null => {
  const { add, renew, ...query } = route.query;
  if (route.query.extension !== props.extensionId || (add !== 'phone' && typeof renew !== 'string')) return null;
  void router.replace({ query, hash: route.hash });
  return add === 'phone' ? { panel: 'addPhone' } : { panel: 'newCode', device: renew as string };
};
const frame = ref<HTMLIFrameElement | null>(null);
const height = ref(120);
const sized = ref(false);
const src = computed(() => `${deriveNodeEndpoints(windowNode.nodeBaseUrl).rest}/extensions/${encodeURIComponent(props.extensionId)}/ui/index.html`);

const bridge = connectExtensionPage({
  extensionId: props.extensionId,
  frame: () => frame.value,
  call: (action, input) => store.callAction(props.extensionId, action, input),
  resize: (next) => { height.value = next; sized.value = true; },
  // Contract §5 `openUrl` (autobyteus-661): the desktop's main process opens it; a browser window opens a new tab.
  openUrl: (url) => {
    if (window.electronAPI?.openExtensionPageUrl) void window.electronAPI.openExtensionPageUrl(props.extensionId, url);
    else window.open(url, '_blank', 'noopener');
  },
  folderPicker: () => (ownComputer() ? pickFolder : null),
  // Contract §5 `statusChanged` (autobyteus-834): the card reads now, not at its next poll.
  statusChanged: () => { void store.refresh(); },
  // Contract §5 `openPage` and `saveFile` (autobyteus-945).
  openPage: (page) => {
    void router.push(page === 'phoneSetup'
      ? { path: '/nodes', query: { nodeTab: 'phoneSetup', way: 'vpn' } }
      : { path: '/nodes', query: { nodeTab: 'manage' }, hash: '#found-on-vpn' });
  },
  saveFile: saveTextFile,
});
const onLoad = () => bridge.pageLoaded({
  locale: String(resolvedLocale.value ?? 'en'),
  ownComputer: ownComputer(),
  nodeName: nodeStore.getEntryById(windowNode.entryId)?.name ?? t('extensions.page.thisNode'),
  open: takeOpen(),
});
onBeforeUnmount(() => bridge.dispose());
</script>
