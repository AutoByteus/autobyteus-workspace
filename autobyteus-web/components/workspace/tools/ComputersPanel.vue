<template>
  <div class="computers-panel h-full flex flex-col bg-white">
    <div class="flex-1 overflow-auto">
      <div v-if="hasContent" class="flex flex-col gap-3 p-2">
        <template v-for="computer in computers" :key="computer.computerId">
          <DesktopTile
            v-if="computer.state === 'ready'"
            :ref="(tile) => setTile(computer.computerId, tile)"
            :target="{ kind: 'computer', computerId: computer.computerId }"
            @stream-ended="handleComputerStreamEnded"
          />
          <div
            v-else
            class="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-100 px-3 py-2"
            data-testid="computer-starting"
          >
            <div class="h-3 w-3 flex-shrink-0 rounded-full bg-yellow-500"></div>
            <div class="min-w-0">
              <div class="truncate text-sm font-medium">
                {{ $t('workspace.components.workspace.tools.DesktopTile.computer_title', { computerId: computer.computerId }) }}
              </div>
              <div class="truncate text-[0.6875rem] text-gray-500">
                {{ $t('workspace.components.workspace.tools.ComputersPanel.starting') }}
              </div>
            </div>
          </div>
        </template>
        <div
          v-if="computersStatus === 'error'"
          class="flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-500"
          data-testid="computers-error"
        >
          <span>{{ $t('workspace.components.workspace.tools.ComputersPanel.cannot_list_computers') }}</span>
          <button
            class="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            @click="refreshComputers"
          >
            {{ $t('workspace.components.workspace.tools.ComputersPanel.retry') }}
          </button>
        </div>
        <DesktopTile v-if="availability === 'available'" :target="NODE_DESKTOP_TARGET" />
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
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, watch } from 'vue';
import DesktopTile from '~/components/workspace/tools/DesktopTile.vue';
import { useComputerFocus, type ComputerFocusRequest } from '~/composables/useComputerFocus';
import { useNodeDesktopAvailability } from '~/composables/useNodeDesktopAvailability';
import { useRunComputers } from '~/composables/useRunComputers';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { NODE_DESKTOP_TARGET, type DesktopStreamEnd } from '~/utils/desktopStreamClient';

/**
 * The Computers tab (autobyteus-739 DS-004): a tile per computer of the viewed run, above the node desktop tile when
 * the node has one. The two sources are independent: a Mac node has no node desktop but its runs have computers.
 */
type TileHandle = { focus: () => void };

const activeContextStore = useActiveContextStore();
const { availability, reload: loadAvailability } = useNodeDesktopAvailability();
const { computers, status: computersStatus, refresh: refreshComputers } = useRunComputers(
  () => activeContextStore.activeAgentContext?.state.runId ?? null,
);
const { focusRequest, settleFocusRequest } = useComputerFocus();

const tiles = new Map<string, TileHandle>();
const setTile = (computerId: string, tile: unknown) => {
  if (tile) tiles.set(computerId, tile as TileHandle);
  else tiles.delete(computerId);
};

const hasContent = computed(() => computers.value.length > 0 || computersStatus.value === 'error'
  || availability.value === 'available' || availability.value === 'error');
const isChecking = computed(() => computersStatus.value === 'loading' || availability.value === 'loading');

/** A computer tile's stream ended as gone (4404) or disconnected (4502): the computer may have been removed. */
const handleComputerStreamEnded = (end: DesktopStreamEnd) => {
  if (end.state === 'gone' || end.state === 'disconnected') void refreshComputers();
};

/** The serial of the request already asked again for (a computer created a moment ago may not be listed yet). */
let reaskedFor: number | null = null;

const takeFocusRequest = async (request: ComputerFocusRequest | null) => {
  if (!request || computersStatus.value === 'loading') return;
  const computer = computers.value.find((listed) => listed.computerId === request.computerId);
  if (computer?.state === 'starting') return;
  if (computer) {
    settleFocusRequest(request);
    await nextTick();
    tiles.get(computer.computerId)?.focus();
    return;
  }
  if (reaskedFor !== request.serial) {
    reaskedFor = request.serial;
    await refreshComputers();
    return;
  }
  // Not on this node (any more): its tile cannot be shown.
  settleFocusRequest(request);
};

watch([focusRequest, computers, computersStatus], () => { void takeFocusRequest(focusRequest.value); }, { immediate: true });
</script>
