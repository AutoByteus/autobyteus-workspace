<template>
  <div class="computers-panel h-full flex flex-col bg-white">
    <div class="flex-1 overflow-auto">
      <div v-if="hasContent" class="flex flex-col gap-3 p-2">
        <!-- autobyteus-808 (flow 5.3): one list of this conversation's computers and the user's kept ones, each keeping the
             place it first had; an agent's computer is named after its agent and tagged Temporary. -->
        <template v-for="item in items" :key="item.computer.computerId">
          <DesktopTile
            v-if="item.computer.state === 'ready'"
            :ref="(tile) => setTile(item.computer.computerId, tile)"
            :target="{ kind: 'computer', computerId: item.computer.computerId }"
            :label="item.title"
            :tag="item.temporary ? $t('computers.temporary') : undefined"
            @stream-ended="handleComputerStreamEnded"
          />
          <StoppedComputerTile
            v-else
            :computer="item.computer"
            :title="item.title"
            :tag="item.temporary ? $t('computers.temporary') : undefined"
          />
        </template>
        <div
          v-if="store.status === 'error'"
          class="flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-500"
          data-testid="computers-error"
        >
          <span>{{ $t('workspace.components.workspace.tools.ComputersPanel.cannot_list_computers') }}</span>
          <button
            class="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            @click="store.refresh()"
          >
            {{ $t('workspace.components.workspace.tools.ComputersPanel.retry') }}
          </button>
        </div>
        <DesktopTile v-if="availability === 'available'" ref="desktop" :target="NODE_DESKTOP_TARGET"
          :label="node.isWindowsOwnWindow ? t('computers.yourAutoByteus') : undefined" />
        <div
          v-else-if="availability === 'error'"
          class="flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-500"
          data-testid="node-desktop-error"
        >
          <span>{{ $t('workspace.components.workspace.tools.ComputersPanel.cannot_reach_node') }}</span>
          <button
            class="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            @click="loadAvailability"
          >
            {{ $t('workspace.components.workspace.tools.ComputersPanel.retry') }}
          </button>
        </div>
      </div>
      <div
        v-else-if="isChecking"
        class="flex items-center justify-center h-full text-sm text-gray-500"
        data-testid="computers-loading"
      >
        {{ $t('workspace.components.workspace.tools.ComputersPanel.checking') }}
      </div>
      <div
        v-else
        class="flex items-center justify-center h-full px-6 text-center text-sm text-gray-500"
        data-testid="computers-empty"
      >
        {{ $t('workspace.components.workspace.tools.ComputersPanel.no_computers') }}
      </div>
    </div>
    <!-- autobyteus-808: the way to the Computer Engine's Shared folders and Computers (managed in the desktop app). -->
    <NuxtLink
      v-if="isDesktopApp"
      to="/settings?section=extensions&extension=computer-engine"
      class="flex flex-shrink-0 items-center gap-2 border-t border-gray-200 px-3 py-2.5 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
      data-testid="computers-shared-folders-link"
    >
      <svg class="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2.75 5.75a1.5 1.5 0 0 1 1.5-1.5h3.4l1.6 1.75h6.5a1.5 1.5 0 0 1 1.5 1.5v6.75a1.5 1.5 0 0 1-1.5 1.5H4.25a1.5 1.5 0 0 1-1.5-1.5z" stroke-linejoin="round" /></svg>
      <span class="flex-1">{{ $t('sharedFolders.computersLink') }}</span>
      <svg class="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { ref, computed, nextTick, onBeforeUnmount, watch } from 'vue';
import DesktopTile from '~/components/workspace/tools/DesktopTile.vue';
import StoppedComputerTile from '~/components/workspace/tools/StoppedComputerTile.vue';
import { useComputerFocus, type ComputerFocusRequest } from '~/composables/useComputerFocus';
import { useLocalization } from '~/composables/useLocalization';
import { useNodeDesktopAvailability } from '~/composables/useNodeDesktopAvailability';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import { computerTitleOf } from '~/utils/computerTitle';
import { changesRunComputers } from '~/utils/computerToolResult';
import type { NodeComputer } from '~/utils/computersClient';
import { NODE_DESKTOP_TARGET, type DesktopStreamEnd } from '~/utils/desktopStreamClient';

/**
 * The Computers tab (autobyteus-739 DS-004, autobyteus-808 flow 5.3): a tile per computer of the viewed run and per
 * computer the user keeps (in the desktop app), above the node desktop tile when the node has one. The node's list is
 * asked for while the tab shows, and again when one of the run's `create_computer` / `stop_computer` /
 * `destroy_computer` calls settles.
 */
type TileHandle = { focus: () => void };
type Item = { computer: NodeComputer; title: string; temporary: boolean };

const { t } = useLocalization();
const node = useWindowNodeContextStore();
const desktop = ref<TileHandle | null>(null);
const activeContextStore = useActiveContextStore();
const activityStore = useAgentActivityStore();
const store = useManagedComputersStore();
const release = store.observe();
onBeforeUnmount(release);
const { availability, reload: loadAvailability } = useNodeDesktopAvailability();
const { focusRequest, settleFocusRequest } = useComputerFocus();
/** Kept computers are the user's, managed in the desktop app. */
const isDesktopApp = typeof window !== 'undefined' && Boolean(window.electronAPI);

const runId = computed(() => activeContextStore.activeAgentContext?.state.runId ?? null);
const runComputers = computed(() => store.temporary.filter((computer) => computer.owner.kind === 'run' && computer.owner.runId === runId.value));
const yours = computed(() => (isDesktopApp ? store.kept : []));
/** Each computer keeps the place it had when it first showed (stopped after running), so Start turns it on in place. */
const firstRank = new Map<string, number>();
const items = computed<Item[]>(() => {
  const listed = [...runComputers.value.map((computer) => ({ computer, temporary: true })), ...yours.value.map((computer) => ({ computer, temporary: false }))]
    .map((entry): Item => ({ ...entry, title: computerTitleOf(entry.computer, t) }));
  for (const item of listed) if (!firstRank.has(item.computer.computerId)) firstRank.set(item.computer.computerId, Number(item.computer.state === 'stopped'));
  // Within a rank, the node's order (oldest first): a new computer comes last and none moves.
  return listed.sort((a, b) => firstRank.get(a.computer.computerId)! - firstRank.get(b.computer.computerId)!);
});

/** The run's settled calls that add, stop or remove a computer: a new one means the list may have changed. */
const settledComputerCalls = computed(() => (runId.value
  ? activityStore.getToolActivities(runId.value)
    .filter((activity) => changesRunComputers(activity.toolName) && (activity.status === 'success' || activity.status === 'error'))
    .map((activity) => activity.invocationId)
  : []));
watch(settledComputerCalls, (now, before) => {
  if (now.some((invocationId) => !before.includes(invocationId))) void store.refresh();
});

const tiles = new Map<string, TileHandle>();
const setTile = (computerId: string, tile: unknown) => {
  if (tile) tiles.set(computerId, tile as TileHandle);
  else tiles.delete(computerId);
};

const hasContent = computed(() => items.value.length > 0 || store.status === 'error'
  || availability.value === 'available' || availability.value === 'error');
const isChecking = computed(() => store.status === 'loading' || availability.value === 'loading');

/** A computer tile's stream ended as gone (4404) or disconnected (4502): the computer may have been removed or stopped. */
const handleComputerStreamEnded = (end: DesktopStreamEnd) => {
  if (end.state === 'gone' || end.state === 'disconnected') void store.refresh();
};

/** The serial of the request already asked again for (a computer created a moment ago may not be listed yet). */
let reaskedFor: number | null = null;

const takeFocusRequest = async (request: ComputerFocusRequest | null) => {
  if (!request) return;
  if (request.nodeDesktop) {
    if (!desktop.value) return;
    settleFocusRequest(request);
    await nextTick();
    desktop.value?.focus();
    return;
  }
  if (store.status === 'loading') return;
  const item = items.value.find((listed) => listed.computer.computerId === request.computerId);
  // Starting (or a kept one stopping and starting again): its screen is taken once it runs.
  if (item && item.computer.state !== 'ready' && !(item.temporary && item.computer.state === 'stopped')) return;
  if (item?.computer.state === 'ready') {
    settleFocusRequest(request);
    await nextTick();
    tiles.get(item.computer.computerId)?.focus();
    return;
  }
  if (!item && reaskedFor !== request.serial) {
    reaskedFor = request.serial;
    await store.refresh();
    return;
  }
  // Not on this node, or not in this conversation (any more): its tile cannot be shown.
  settleFocusRequest(request);
};

watch([focusRequest, desktop, items, () => store.status], () => { void takeFocusRequest(focusRequest.value); }, { immediate: true });
</script>
