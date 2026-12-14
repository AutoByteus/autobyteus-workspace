<template>
  <!-- autobyteus-808 (flow part 5): the computers of this node, on the Computer Engine's card below Shared folders. Kept
       computers are the user's (Open, Start/Stop, Edit, Delete); agents' temporary computers can be opened and closed;
       an application's computers are listed without actions (DEC-037). -->
  <section id="managed-computers" class="scroll-mt-6" data-testid="managed-computers">
    <div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div class="min-w-0">
        <h3 class="text-base font-semibold text-gray-900">{{ t('computers.title') }}</h3>
        <p class="mt-0.5 text-sm text-gray-500">{{ t('computers.description') }}</p>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="store.status !== 'loaded' || store.keptFull || store.phase !== 'idle'"
        data-testid="computers-new"
        @click="store.newOpen = true"
      >
        <svg class="h-4 w-4 text-slate-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke-linecap="round" /></svg>
        {{ t('computers.new') }}
      </button>
    </div>
    <p v-if="store.keptFull" class="mt-2 text-sm text-slate-500" data-testid="computers-kept-full">{{ t('computers.keptFull', { max: store.limits.kept }) }}</p>

    <p v-if="store.phase === 'restarting'" class="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700" role="status" data-testid="computers-restarting">
      <span class="h-3.5 w-3.5 flex-shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />
      {{ t('computers.restarting') }}
    </p>
    <p v-if="store.status === 'error' && !store.computers.length" class="mt-4 text-sm text-red-700" role="alert" data-testid="computers-error">
      {{ t('workspace.components.workspace.tools.ComputersPanel.cannot_reach_node') }}
    </p>

    <!-- One list (flow 5.1): running first, then stopped, each by name. -->
    <ul v-if="windowNode.isWindowsOwnWindow || store.computers.length" class="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200" data-testid="computers-list">
      <li v-if="windowNode.isWindowsOwnWindow"><YourAutoByteusRow /></li>
      <ComputerRow v-for="computer in ordered" :key="computer.computerId" :computer="computer" />
    </ul>
    <div v-else-if="store.status === 'loaded' && store.phase === 'idle'" class="mt-4 rounded-xl border border-dashed border-slate-300 px-6 py-8 text-center" data-testid="computers-empty">
      <p class="mx-auto max-w-md text-sm leading-6 text-slate-600">{{ t('computers.empty') }}</p>
    </div>

    <ComputerDialogs />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useComputerFocus } from '~/composables/useComputerFocus';
import { useRightSideTabs } from '~/composables/useRightSideTabs';
import { useLocalization } from '~/composables/useLocalization';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { buildAgentRunChatRoute, resolveSelectionRoute } from '~/services/workspace/workspaceNavigationService';
import { shownStateOf, useManagedComputersStore } from '~/stores/managedComputersStore';
import { computerTitleOf } from '~/utils/computerTitle';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import YourAutoByteusRow from './YourAutoByteusRow.vue';
import ComputerRow from '~/components/settings/sharedFolders/ComputerRow.vue';
import ComputerDialogs from '~/components/settings/sharedFolders/ComputerDialogs.vue';

const { t } = useLocalization();
const windowNode = useWindowNodeContextStore();
const store = useManagedComputersStore();
const release = store.observe();
onBeforeUnmount(release);

/** Running first (starting and stopping with them), then stopped; each by name. */
const ordered = computed(() => [...store.computers].sort((a, b) =>
  Number(shownStateOf(a) === 'stopped') - Number(shownStateOf(b) === 'stopped')
  || computerTitleOf(a, t).localeCompare(computerTitleOf(b, t))));

/** Open (DEC-027): the conversation view's Computers tab with this computer selected: an agent's computer in its own
 *  conversation, a kept one in the conversation the user last had open (New chat if none). Managing stays here. */
const router = useRouter();
const { openComputer } = useComputerFocus();
const rightTabs = useRightSideTabs();
const activeContext = useActiveContextStore();
const selection = useAgentSelectionStore();
const lastConversation = () => {
  const type = selection.selectedType;
  const runId = selection.selectedRunId;
  return runId && (type === 'agent' || type === 'team') ? resolveSelectionRoute({ type, runId }) : '/chat';
};
watch(() => store.goTo?.serial, async () => {
  const target = store.goTo;
  if (!target) return;
  store.goTo = null;
  await router.push(target.runId ? buildAgentRunChatRoute(target.runId) : lastConversation());
  // The conversation opens first, so its own default tab does not replace Computers.
  for (let waited = 0; target.runId && activeContext.activeAgentContext?.state.runId !== target.runId && waited < 8000; waited += 100) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  await nextTick();
  await openComputer(target.id, (tab) => rightTabs.selectTabExplicitly(tab));
});
</script>

<style>
.computer-row.is-recent { animation: shared-folder-arrive 2.4s ease-out; }
@media (prefers-reduced-motion: reduce) { .computer-row.is-recent { animation: none; } }
</style>
