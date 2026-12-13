<template>
  <!-- autobyteus-808 (flow parts 1–6): what the app adds to the Computer Engine's card, above the engine's own page:
       Shared folders, then Computers. Only in this computer's own window, with the engine on (DEC-034). -->
  <div class="mb-6 space-y-8 border-b border-gray-100 pb-8" data-testid="computer-engine-panels">
    <p v-if="!windowNode.isEmbeddedWindow" class="flex items-start gap-2 text-sm leading-6 text-slate-500" data-testid="computer-engine-elsewhere">
      <svg class="mt-1 h-4 w-4 flex-shrink-0 text-slate-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 9v4.5M10 6.5v.01" stroke-linecap="round" /></svg>
      {{ t('computerEngine.elsewhere', { node: nodeName }) }}
    </p>
    <p v-else-if="!on" class="text-sm text-slate-500" data-testid="computer-engine-off">{{ t('computerEngine.off') }}</p>
    <template v-else>
      <SharedFoldersPanel />
      <ComputersManager />
    </template>
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import SharedFoldersPanel from '~/components/settings/sharedFolders/SharedFoldersPanel.vue';
import ComputersManager from '~/components/settings/sharedFolders/ComputersManager.vue';

defineProps<{ on: boolean; nodeName: string }>();
const { t } = useLocalization();
const windowNode = useWindowNodeContextStore();
</script>
